/**
 * 젬짱 v5 실시간 보조 모듈 (three.js)
 * 시선 따라오기, 눈 깜빡임, 표정 전환, 어깨 보조 본, 팔과 몸통·치마 사이 여유를 맡는다.
 * 매 프레임 순서: life.restore() → physics.restore() → mixer.update(dt) → life.update(dt) → physics.update(dt) → render
 * 각도 단위는 도, 거리는 미터(모델 크기 1 기준). 상태는 모두 인스턴스 안에 있고 전역 값을 쓰지 않는다.
 */
const D2R = Math.PI / 180
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180

/** 표정 묶음. 값은 모프 세기(0~1). gaze는 시선을 살짝 옮기는 각도(도), tilt는 고개 기울기(도). */
export const EXPRESSIONS = {
  neutral: {},
  smile: { browFun: 0.45, eyeFun: 0.35, mouthFun: 0.55 },
  laugh: { browJoy: 0.9, eyeJoy: 1, mouthJoy: 0.85 },
  gentle: { browFun: 0.3, blink: 0.34, mouthFun: 0.45, tilt: 3 },
  wink: { browJoy: 0.55, eyeJoy_l: 1, eyeFun: 0.15, mouthJoy: 0.6, tilt: -4 },
  proud: { browAngry: 0.25, browFun: 0.3, blink: 0.22, mouthFun: 0.6, pitch: 3 },
  aside: { browSurprised: 0.25, blink: 0.1, mouthSmall: 0.35, mouthAngry: 0.25, gaze: [16, 7], tilt: 4 },
  thinking: { browSorrow: 0.3, browAngry: 0.2, mouthSmall: 0.45, gaze: [-14, 8], tilt: -5 },
  surprised: { browSurprised: 0.85, eyeSurprised: 0.75, mouthSurprised: 0.5 },
  angry: { browAngry: 0.85, eyeAngry: 0.6, mouthAngry: 0.7 },
  sad: { browSorrow: 0.9, eyeSorrow: 0.55, mouthSorrow: 0.3, gaze: [0, -9], pitch: -4 },
}

export function createCharacterLife(T, root, options = {}) {
  const set = {
    eyeOut: 14, eyeIn: 10, eyeUp: 5, eyeDown: 7, // 눈 뼈 한계각
    eyeGain: 0.5,                                 // 시선 각 1도당 눈 뼈 회전(홍채가 큰 눈이라 절반)
    headYaw: 58, headUp: 26, headDown: 32,
    headShare: 0.72, giveUp: 115,                 // 이 각도보다 뒤에 있으면 쳐다보지 않는다
    gaze: 1, blink: 1, idle: 1, arms: 1, micro: 1,
    armMin: 12.5,                                 // 위팔 최소 벌림(도)
    seed: 7,
    ...options,
  }
  let seed = set.seed >>> 0 || 1
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const range = (a, b) => a + (b - a) * rnd()
  const V = () => new T.Vector3(), Q = () => new T.Quaternion()
  const nodes = {}; let skin = null
  const faces = []
  root.traverse((o) => { if (o.name && !nodes[o.name]) nodes[o.name] = o; if (o.isSkinnedMesh) skin ||= o; if (o.morphTargetDictionary && 'blink' in o.morphTargetDictionary) faces.push(o) })
  const need = (n) => { if (!nodes[n]) throw Error('뼈가 없습니다: ' + n); return nodes[n] }
  const J = { hips: need('J_Bip_C_Hips'), chest: need('J_Bip_C_UpperChest'), neck: need('J_Bip_C_Neck'), head: need('J_Bip_C_Head'), eyeL: need('J_Adj_L_FaceEye'), eyeR: need('J_Adj_R_FaceEye') }
  const mat = new T.Matrix4()
  const readQ = (o, q) => q.setFromRotationMatrix(mat.extractRotation(o.matrixWorld))
  root.updateWorldMatrix(true, true)
  const rootInv = readQ(root, Q()).invert()
  // 처음(기본 자세)의 방향을 기준으로 삼으면 뼈 축이 어떻게 놓였든 앞 방향을 알 수 있다.
  const bindInv = {}; for (const k in J) bindInv[k] = Q().multiplyQuaternions(rootInv, readQ(J[k], Q())).invert()
  const frame = (k, out) => readQ(J[k], out).multiply(bindInv[k])

  // ---- 어깨 보조 본: 위팔이 돈 만큼을 셋으로 나눠 갖는다 ----
  const fans = []
  if (skin) { const S = skin.skeleton, inv = (b) => S.boneInverses[S.bones.indexOf(b)]
    for (const s of ['L', 'R']) for (const f of [33, 67]) { const b = nodes[`J_Adj_${s}_UpperArmFan${f}`], up = nodes[`J_Bip_${s}_UpperArm`]; if (!b || S.bones.indexOf(b) < 0) continue
      const m = new T.Matrix4().multiplyMatrices(inv(up.parent), inv(up).clone().invert()); fans.push({ b, up, rest: Q().setFromRotationMatrix(new T.Matrix4().extractRotation(m)), k: f === 33 ? 2 / 3 : 1 / 3 }) } }
  // 허벅지·무릎 보조 본: 다리 회전의 1/2과 3/4. 키가 없는 외부 동작이나 IK에서도 앉은 자세가 꺾이지 않게 한다
  const legFans = ['L', 'R'].flatMap((s) => ['UpperLeg', 'LowerLeg'].flatMap((p) => [50, 75].map((f) => ({ b: nodes[`J_Adj_${s}_${p}Fan${f}`], src: nodes[`J_Bip_${s}_${p}`], k: f / 100 })))).filter((a) => a.b && a.src).map((a) => ({ ...a, rest: a.b.quaternion.clone() }))
  const qf = Q(), id = Q()
  function solveFans() { for (const a of fans) { qf.copy(a.up.quaternion).invert().multiply(a.rest); a.b.quaternion.copy(id).slerp(qf, a.k); a.b.updateMatrixWorld(true) }
    for (const a of legFans) { a.b.quaternion.copy(a.rest).slerp(a.src.quaternion, a.k); a.b.updateMatrixWorld(true) } }

  // ---- 저장과 되돌리기 ----
  const touched = [J.chest, J.neck, J.head, J.eyeL, J.eyeR, ...['L', 'R'].flatMap((s) => ['Shoulder', 'UpperArm'].map((n) => nodes[`J_Bip_${s}_${n}`]))].filter(Boolean).map((b) => ({ b, q: Q() }))
  let applied = false
  function restore() { if (!applied) return; for (const t of touched) t.b.quaternion.copy(t.q); applied = false }
  const qa = Q(), qb = Q(), qc = Q()
  /** 월드 기준 회전 dq를 뼈에 더한다. */
  function turn(b, dq) { readQ(b.parent, qa); b.quaternion.premultiply(qb.copy(qa).invert().multiply(dq).multiply(qa)).normalize(); b.updateMatrixWorld(true) }

  // ---- 시선 ----
  let target = null, targetWeight = 1, lookW = 0
  const goal = { yaw: 0, pitch: 0 }, eye = { yaw: 0, pitch: 0, fy: 0, fp: 0, ty: 0, tp: 0, t: 1, dur: 0.05 }
  const head = { y: 0, vy: 0, p: 0, vp: 0, r: 0, vr: 0 }, wander = { yaw: 0, pitch: 0, next: 1.2 }, hop = { yaw: 0, pitch: 0, next: 0.8 }
  let latency = 0, lastGoalYaw = 0, lastGoalPitch = 0
  const follow = (s, k, x, w, dt) => { const v = 'v' + k; const a = w * w * (x - s[k]) - 2 * w * s[v]; s[v] += a * dt; s[k] += s[v] * dt }
  const p0 = V(), p1 = V(), dir = V(), axisY = V(), axisX = V(), axisZ = V(), qw = Q(), qh = Q()
  function lookAt(t, o = {}) { target = t || null; targetWeight = o.weight ?? 1; if (o.immediate) { snap = true } }
  let snap = true

  // ---- 깜빡임 ----
  const lid = { t: -1, next: 2.2, twice: false, v: 0, speed: 1 }
  function blinkNow(speed = 1) { if (lid.t < 0) { lid.t = 0; lid.speed = speed } }
  function blinkCurve(t) { const c = 0.075, h = 0.035, o = 0.17; if (t < c) return Math.sin((t / c) * Math.PI / 2); if (t < c + h) return 1; const x = (t - c - h) / o; return x >= 1 ? 0 : (1 - x) * (1 - x) * (1 + 2 * x) }

  // ---- 표정 ----
  const want = {}, now = {}, extra = { tilt: 0, pitch: 0, gy: 0, gp: 0 }, voice = {}
  let exprGoal = { tilt: 0, pitch: 0, gaze: [0, 0] }
  const rate = (k) => (k.startsWith('eye') || k.startsWith('blink') ? 15 : k.startsWith('brow') ? 9 : 11)
  function setExpression(name, weight = 1) {
    const e = typeof name === 'string' ? EXPRESSIONS[name] : name; if (!e) throw Error('없는 표정: ' + name)
    for (const k in want) want[k] = 0
    for (const k in e) if (typeof e[k] === 'number' && k !== 'tilt' && k !== 'pitch') want[k] = e[k] * weight
    exprGoal = { tilt: (e.tilt || 0) * weight, pitch: (e.pitch || 0) * weight, gaze: (e.gaze || [0, 0]).map((x) => x * weight) }
  }
  /** 말할 때 입 모양. {aa,ih,ou,ee,oh} 가운데 쓰는 것만 넘긴다. 빈 객체면 입을 다문다. */
  function say(v = {}) { for (const k of ['aa', 'ih', 'ou', 'ee', 'oh']) voice[k] = clamp(v[k] || 0, 0, 1) }
  const morph = (k, v) => { for (const f of faces) { const i = f.morphTargetDictionary[k]; if (i !== undefined) f.morphTargetInfluences[i] = v } }

  // ---- 팔 여유 ----
  const arms = ['L', 'R'].map((s) => ({ s, sign: s === 'L' ? 1 : -1, sh: nodes[`J_Bip_${s}_Shoulder`], up: nodes[`J_Bip_${s}_UpperArm`], lo: nodes[`J_Bip_${s}_LowerArm`], ha: nodes[`J_Bip_${s}_Hand`], push: 0 }))
  const qC = Q(), qCi = Q(), qH = Q(), qHi = Q(), a0 = V(), a1 = V(), a2 = V(), hp = V(), fwd = V()
  const skirtRadius = (y) => 0.128 + 0.105 * clamp((-y + 0.09) / 0.36, 0, 1) // 골반 높이 기준 치마 반지름
  function clearArms(dt, scale) {
    frame('chest', qC); qCi.copy(qC).invert(); frame('hips', qH); qHi.copy(qH).invert(); hp.setFromMatrixPosition(J.hips.matrixWorld); fwd.set(0, 0, 1).applyQuaternion(qC)
    for (const a of arms) {
      a0.setFromMatrixPosition(a.up.matrixWorld); a1.setFromMatrixPosition(a.lo.matrixWorld); a2.setFromMatrixPosition(a.ha.matrixWorld)
      const d = dir.subVectors(a1, a0).applyQuaternion(qCi).normalize(), abd = Math.atan2(d.x * a.sign, -d.y) / D2R, low = ss(0.25, 0.7, -d.y) // 팔을 내렸을 때만
      let need = Math.max(0, set.armMin - abd) * low
      // 손목에서 손바닥 가운데까지 두 점이 치마 바깥에 있어야 한다
      const L = a2.distanceTo(a0) / scale; p1.subVectors(a2, a1).normalize()
      for (const ext of [0, 0.07]) { p0.copy(a2).addScaledVector(p1, ext * scale).sub(hp).applyQuaternion(qHi).multiplyScalar(1 / scale); if (p0.y > 0.12 || p0.y < -0.34) continue
        const gap = Math.hypot(p0.x, p0.z) - skirtRadius(p0.y) - 0.026; if (gap < 0 && p0.x * a.sign > 0) need = Math.max(need, Math.min(16, (-gap / Math.max(L, 0.2)) / D2R)) }
      const k = snap ? 1 : 1 - Math.exp(-(need > a.push ? 26 : 9) * dt); a.push += (need - a.push) * k
      if (a.push > 0.05) turn(a.up, qw.setFromAxisAngle(fwd, a.sign * a.push * set.arms * D2R))
    }
  }

  let time = 0
  function update(dt = 0) {
    // restore()를 부르지 않고 믹서를 돌렸다면 지금 값이 새 자세이므로 그대로 저장한다
    for (const t of touched) t.q.copy(t.b.quaternion); applied = true
    dt = clamp(dt, 0, 0.1); time += dt
    root.updateWorldMatrix(true, true); const scale = p0.setFromMatrixScale(root.matrixWorld).x || 1
    // 표정 값
    for (const k in want) { const c = now[k] || 0; now[k] = snap ? want[k] : c + (want[k] - c) * (1 - Math.exp(-rate(k) * dt)) }
    const kk = snap ? 1 : 1 - Math.exp(-6 * dt); extra.tilt += (exprGoal.tilt - extra.tilt) * kk; extra.pitch += (exprGoal.pitch - extra.pitch) * kk

    // 1) 가고 싶은 방향: 가슴 앞을 0도로 본 좌우·상하
    frame('chest', qC); qCi.copy(qC).invert(); frame('head', qh)
    dir.set(0, 0, 1).applyQuaternion(qh).applyQuaternion(qCi); const animYaw = Math.atan2(dir.x, dir.z) / D2R, animPitch = Math.asin(clamp(dir.y, -1, 1)) / D2R
    p0.setFromMatrixPosition(J.eyeL.matrixWorld).add(p1.setFromMatrixPosition(J.eyeR.matrixWorld)).multiplyScalar(0.5)
    let on = 0
    if (target) {
      if (target.isObject3D) p1.setFromMatrixPosition(target.matrixWorld); else p1.copy(target)
      dir.subVectors(p1, p0); const far = dir.length() / scale; dir.normalize().applyQuaternion(qCi)
      const y = Math.atan2(dir.x, dir.z) / D2R, p = Math.asin(clamp(dir.y, -1, 1)) / D2R
      on = targetWeight * (1 - ss(set.giveUp - 20, set.giveUp + 10, Math.abs(y))) * ss(0.12, 0.3, far); if (on > 0.01) { goal.yaw = y; goal.pitch = p }
    }
    lookW = snap ? on : lookW + (on - lookW) * (1 - Math.exp(-5 * dt))
    wander.next -= dt; if (wander.next <= 0) { wander.next = range(1.6, 4.4); const big = rnd() < 0.3; wander.yaw = (rnd() + rnd() - 1) * (big ? 24 : 9); wander.pitch = (rnd() + rnd() - 1) * 5 - 1 }
    hop.next -= dt; if (hop.next <= 0) { hop.next = range(0.5, 1.7); hop.yaw = (rnd() - 0.5) * 3.2 * set.micro; hop.pitch = (rnd() - 0.6) * 2.4 * set.micro }
    const gy = (animYaw + wander.yaw * set.idle) * (1 - lookW) + goal.yaw * lookW + exprGoal.gaze[0] * (0.4 + 0.6 * (1 - lookW))
    const gp = (animPitch + wander.pitch * set.idle) * (1 - lookW) + goal.pitch * lookW + exprGoal.gaze[1] * (0.4 + 0.6 * (1 - lookW))

    // 2) 고개: 눈이 편한 범위를 넘는 만큼만, 조금 늦게 따라간다. 목 40%, 머리 60%, 크게 돌 때 가슴 일부
    if (snap) { lastGoalYaw = gy; lastGoalPitch = gp }
    const jump = Math.hypot(wrap(gy - lastGoalYaw), gp - lastGoalPitch); if (jump > 9) { latency = 0.09 + Math.min(0.09, jump * 0.0016); if (jump > 22 && rnd() < 0.75) blinkNow(1.1); lastGoalYaw = gy; lastGoalPitch = gp }
    latency = Math.max(0, latency - dt)
    const ey = gy - animYaw, ep = gp - animPitch, soft = (x, d) => Math.sign(x) * Math.max(0, Math.sqrt(x * x + d * d) - d)
    const hy = clamp(soft(ey, 9) * (Math.abs(ey) > 40 ? 0.86 : set.headShare + 0.14 * Math.abs(ey) / 40), -set.headYaw, set.headYaw) * set.gaze, hx = clamp(soft(ep, 6) * 0.72, -set.headDown, set.headUp) * set.gaze + extra.pitch
    const w = 7.2 - 1.6 * ss(15, 55, Math.abs(hy - head.y)), roll = extra.tilt - 0.09 * hy
    if (snap) { head.y = hy; head.p = hx; head.r = roll; head.vy = head.vp = head.vr = 0 }
    else { const n = Math.max(1, Math.ceil(dt / 0.012)); for (let i = 0; i < n; i++) { const h = dt / n; follow(head, 'y', latency > 0 ? head.y : hy, w, h); follow(head, 'p', latency > 0 ? head.p : hx, w, h); follow(head, 'r', roll, 4.2, h) } }
    const chestPart = 0.24 * ss(18, 55, Math.abs(head.y))
    axisY.set(0, 1, 0).applyQuaternion(qC); axisX.set(1, 0, 0).applyQuaternion(qC); axisZ.set(0, 0, 1).applyQuaternion(qC)
    const spin = (b, y, p, r) => { qw.setFromAxisAngle(axisY, y * D2R); qc.setFromAxisAngle(axisX, -p * D2R); qw.multiply(qc); qc.setFromAxisAngle(axisZ, r * D2R); qw.multiply(qc); turn(b, qw) }
    if (chestPart > 0) spin(J.chest, head.y * chestPart, 0, 0)
    const rest = 1 - chestPart; spin(J.neck, head.y * rest * 0.4, head.p * 0.4, head.r * 0.4); spin(J.head, head.y * rest * 0.6, head.p * 0.6, head.r * 0.6)

    // 3) 눈: 남은 오차를 도약으로 따라잡고, 고개가 따라오는 동안 반대로 풀린다
    frame('head', qh); axisY.set(0, 1, 0).applyQuaternion(qh); axisX.set(1, 0, 0).applyQuaternion(qh); qc.copy(qh).invert()
    dir.set(Math.sin(gy * D2R) * Math.cos(gp * D2R), Math.sin(gp * D2R), Math.cos(gy * D2R) * Math.cos(gp * D2R)).applyQuaternion(qC).applyQuaternion(qc)
    const ry = Math.atan2(dir.x, dir.z) / D2R, rp = Math.asin(clamp(dir.y, -1, 1)) / D2R
    const micro = 0.35 + 0.65 * lookW, ty = ry + hop.yaw * micro, tp = rp + hop.pitch * micro
    if (snap) { eye.yaw = eye.fy = eye.ty = ty; eye.pitch = eye.fp = eye.tp = tp; eye.t = 1 }
    else {
      const off = Math.hypot(ty - eye.ty, tp - eye.tp)
      if (eye.t >= 1 && off > 2.2) { eye.fy = eye.yaw; eye.fp = eye.pitch; eye.t = 0; eye.dur = 0.03 + 0.0017 * Math.min(40, off) }
      if (eye.t < 1) { eye.t = Math.min(1, eye.t + dt / eye.dur); const s = eye.t * eye.t * eye.t * (10 - 15 * eye.t + 6 * eye.t * eye.t); eye.yaw = eye.fy + (ty - eye.fy) * s; eye.pitch = eye.fp + (tp - eye.fp) * s; eye.ty = ty; eye.tp = tp }
      else { const k = 1 - Math.exp(-22 * dt); eye.yaw += (ty - eye.yaw) * k; eye.pitch += (tp - eye.pitch) * k; eye.ty += (ty - eye.ty) * k; eye.tp += (tp - eye.tp) * k } // 천천히 움직이는 대상은 미끄러지듯 따라간다
    }
    const g = set.eyeGain, near = target && lookW > 0.3 ? clamp(1.4 / Math.max(0.25, p1.distanceTo(p0) / scale), 0, 3.2) : 0
    const cap = (x, m) => m * Math.tanh(x / m), yawL = eye.yaw * g - near, yawR = eye.yaw * g + near
    const yl = cap(yawL, yawL > 0 ? set.eyeOut : set.eyeIn), yr = cap(yawR, yawR > 0 ? set.eyeIn : set.eyeOut), ep2 = cap(eye.pitch * g, eye.pitch > 0 ? set.eyeUp : set.eyeDown)
    for (const [b, y] of [[J.eyeL, yl], [J.eyeR, yr]]) { qw.setFromAxisAngle(axisY, y * D2R * set.gaze); qa.setFromAxisAngle(axisX, -ep2 * D2R * set.gaze); turn(b, qf.copy(qw).multiply(qa)) }

    // 4) 깜빡임: 표정이 이미 눈을 감기고 있으면 그만큼 줄인다
    lid.next -= dt; if (lid.next <= 0) { blinkNow(); lid.next = lid.twice ? range(2.4, 6) : (lid.twice = rnd() < 0.14) ? 0.34 : range(2.2, 5.8); if (lid.next !== 0.34) lid.twice = false }
    if (lid.t >= 0) { lid.t += dt * lid.speed; lid.v = blinkCurve(lid.t); if (lid.t > 0.29) { lid.t = -1; lid.v = 0 } }
    const joy = now.eyeJoy || 0, wl = now.eyeJoy_l || 0, wr = now.eyeJoy_r || 0, base = now.blink || 0, b = lid.v * set.blink
    const shut = (own) => { const room = clamp(1 - own, 0, 1); return base * room + (room - base * room) * b }
    for (const k in now) if (k !== 'blink') morph(k, now[k])
    const cl = shut(joy + wl), cr = shut(joy + wr); morph('blink', 0); morph('blink_l', cl); morph('blink_r', cr)
    const open = 1 - Math.max(cl, cr, joy); morph('lookUp', clamp(ep2 / set.eyeUp, 0, 1) * open); morph('lookDown', clamp(-ep2 / set.eyeDown, 0, 1) * open)
    const side = (yl + yr) / 2; morph('lookLeft', clamp(side / set.eyeIn, 0, 1) * open); morph('lookRight', clamp(-side / set.eyeIn, 0, 1) * open)
    // 눈썹은 위를 볼 때와 깜빡일 때 아주 조금 따라 움직인다
    morph('browSurprised', clamp((now.browSurprised || 0) + clamp(ep2 / set.eyeUp, 0, 1) * 0.12 + 0.02 * Math.sin(time * 0.9) * set.idle, 0, 1))
    // 5) 말하는 입은 표정의 입보다 먼저다
    let talk = 0; for (const k of ['aa', 'ih', 'ou', 'ee', 'oh']) { const c = voice['_' + k] || 0; voice['_' + k] = c + ((voice[k] || 0) - c) * (snap ? 1 : 1 - Math.exp(-24 * dt)); morph(k, voice['_' + k]); talk += voice['_' + k] }
    if (talk > 0.01) for (const k in now) if (k.startsWith('mouth')) morph(k, now[k] * (1 - 0.75 * clamp(talk, 0, 1)))

    if (set.arms > 0) clearArms(dt, scale)
    solveFans(); root.updateMatrixWorld(true); snap = false
  }
  function reset() { restore(); snap = true; seed = set.seed >>> 0 || 1; time = 0; Object.assign(wander, { yaw: 0, pitch: 0, next: 1.2 }); Object.assign(hop, { yaw: 0, pitch: 0, next: 0.8 }); Object.assign(lid, { t: -1, v: 0, next: 2.2, twice: false }); latency = 0; for (const a of arms) a.push = 0; for (const k in now) now[k] = 0; for (const f of faces) f.morphTargetInfluences.fill(0) }
  return { settings: set, lookAt, setExpression, say, blink: blinkNow, restore, update, reset, helpers: () => { solveFans(); root.updateMatrixWorld(true) }, state: { head, eye, lid, get lookWeight() { return lookW } } }
}
