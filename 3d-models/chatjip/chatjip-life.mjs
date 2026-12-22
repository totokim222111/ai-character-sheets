/**
 * Gaze, blinks, expressions and shoulder helpers for the Chatjip high / medium /
 * original models. Three.js is passed in, nothing else is required.
 *
 *   const life = createChatjipLife(THREE, gltf.scene)      // right after loading, before playing a clip
 *   // every frame
 *   life.restore()                                         // take back last frame's additions
 *   mixer.update(dt)
 *   life.update(dt, { target })                            // world position, or omit to look where she is going
 *
 * With character-physics.mjs: physics.restore, life.restore, mixer.update,
 * life.update, physics.update.
 */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const DEG = Math.PI / 180
const soft = (x, r) => r * Math.tanh(x / r)

export function createChatjipLife(T, root, options = {}) {
  const o = Object.assign({
    gaze: true, blink: true, expression: true, shoulders: true,
    head: 0.62,              // share of the turn taken by neck and head once the eyes have led
    chest: 0.10,             // share taken by the upper chest
    maxYaw: 62, maxPitch: 34, // degrees the face may turn away from the animated pose
    giveUp: 118,             // targets further round than this are ignored
    lookAhead: 1.1,          // seconds of travel she looks ahead when there is no target
    blinkEvery: [2.2, 5.6],
    seed: 0,
  }, options)
  let s = (o.seed || 1) >>> 0
  const rnd = o.seed ? () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } : Math.random
  const V = () => new T.Vector3(), Q = () => new T.Quaternion()
  const get = (n) => root.getObjectByName(n)
  const need = (n) => { const b = get(n); if (!b) throw Error('Missing rig node: ' + n); return b }
  root.updateWorldMatrix(true, true)
  const wq = (b, q) => b.getWorldQuaternion(q)
  const rootInv = wq(root, Q()).invert()
  const head = need('J_Bip_C_Head'), neck = need('J_Bip_C_Neck'), chest = need('J_Bip_C_UpperChest'), hips = need('J_Bip_C_Hips')
  const align = (b) => rootInv.clone().multiply(wq(b, Q())).invert()   // bone frame -> upright character frame at rest
  const headFix = align(head), chestFix = align(chest)
  const eyes = ['L', 'R'].map((k) => need(`J_Adj_${k}_FaceEye`)).map((b) => ({ b, rest: b.quaternion.clone() }))
  const eyeOffset = V()
  for (const e of eyes) eyeOffset.add(e.b.getWorldPosition(V()))
  eyeOffset.multiplyScalar(0.5); head.worldToLocal(eyeOffset)

  // ---- morph access: every mesh that carries the named target
  const slots = new Map()
  root.traverse((m) => { if (m.morphTargetDictionary) for (const k in m.morphTargetDictionary) { if (!slots.has(k)) slots.set(k, []); slots.get(k).push([m, m.morphTargetDictionary[k]]) } })
  const has = (k) => slots.has(k)
  const read = (k) => { const q = slots.get(k); return q ? q[0][0].morphTargetInfluences[q[0][1]] : 0 }
  const saved = { bones: [], morphs: [] }
  const keep = (b) => saved.bones.push([b, b.quaternion.clone()])
  function put(k, v) { for (const [m, i] of slots.get(k) || []) { saved.morphs.push([m, i, m.morphTargetInfluences[i]]); m.morphTargetInfluences[i] = v } }
  function restore() {
    for (let i = saved.bones.length; i--;) saved.bones[i][0].quaternion.copy(saved.bones[i][1])
    for (let i = saved.morphs.length; i--;) { const [m, k, v] = saved.morphs[i]; m.morphTargetInfluences[k] = v }
    saved.bones.length = saved.morphs.length = 0
  }

  // ---- shoulder helpers: fixed fractions of the upper-arm rotation measured from bind
  const helpers = []
  let skel = null; root.traverse((m) => { if (m.isSkinnedMesh && !skel && m.skeleton.bones.some((b) => b.name === 'J_Bip_L_UpperArm')) skel = m.skeleton })
  const bindM = (n) => { const i = skel.bones.findIndex((b) => b.name === n); return i < 0 ? null : skel.boneInverses[i].clone().invert() }
  for (const k of ['L', 'R']) for (const [n, f] of [[1, 0.36], [2, 0.70]]) {
    const b = get(`Finish_Shoulder_${k}${n}`), src = get(`J_Bip_${k}_UpperArm`)
    if (!b || !skel) continue
    const local = bindM(src.parent.name).invert().multiply(bindM(src.name))
    helpers.push({ b, src, f, bind: Q().setFromRotationMatrix(local) })
  }

  const st = {
    eye: { x: 0, y: 0, tx: 0, ty: 0, fx: 0, fy: 0, t: 1, d: 0.05 },  // real gaze angles, degrees, relative to the face
    head: { x: 0, y: 0, vx: 0, vy: 0 }, wait: 0.2, fix: { x: 0, y: 0 }, blinkIn: 1 + rnd() * 2, blinkT: -1, twice: false,
    pos: V(), vel: V(), seen: false, weight: 0, mood: {}, goal: {}, talk: 0, talkGoal: 0, phase: 0, goalYaw: 0, goalPitch: 0, focus: V(), hold: 0,
  }
  const q1 = Q(), q2 = Q(), q3 = Q(), v1 = V(), v2 = V(), v3 = V(), e1 = new T.Euler(0, 0, 0, 'YXZ')
  const frame = (b, fix, out) => wq(b, out).multiply(fix)              // world orientation of the upright character frame carried by b
  const angles = (dir, out) => { out.x = Math.atan2(dir.x, dir.z) / DEG; out.y = Math.asin(clamp(dir.y / (dir.length() || 1), -1, 1)) / DEG; return out }
  function turn(b, fix, yaw, pitch) {                                  // additive turn in the character frame of bone b
    frame(b, fix, q1); q2.copy(q1).multiply(q3.setFromEuler(e1.set(-pitch * DEG, yaw * DEG, 0))).multiply(q1.invert())
    wq(b.parent, q1).invert(); const w = wq(b, q3); keep(b); b.quaternion.copy(q1).multiply(q2).multiply(w).normalize(); b.updateWorldMatrix(false, true)
  }
  const spring = (p, v, goal, f, dt) => { const w = 2 * Math.PI * f, a = 1 + w * dt; const nv = (v + (goal - p) * w * w * dt) / (a * a); return [p + nv * dt, nv] }
  function saccade(x, y) { const e = st.eye, d = Math.hypot(x - e.x, y - e.y); if (d < 0.35) return; e.fx = e.x; e.fy = e.y; e.tx = x; e.ty = y; e.t = 0; e.d = 0.022 + 0.0024 * d; if (o.blink && d > 22 && st.blinkT < 0 && rnd() < 0.65) st.blinkT = 0 }
  const lookAng = { x: 0, y: 0 }

  function update(dt, input = {}) {
    dt = clamp(dt, 0, 0.1)
    if (saved.bones.length || saved.morphs.length) restore()
    root.updateWorldMatrix(true, true)
    if (o.shoulders) for (const h of helpers) { keep(h.b); h.b.quaternion.copy(h.bind).slerp(h.src.quaternion, h.f) }
    // ---- where is she going?
    hips.getWorldPosition(v1)
    if (!st.seen || v1.distanceTo(st.pos) > 0.8) { st.vel.set(0, 0, 0); st.seen = true } else if (dt > 0) { v2.subVectors(v1, st.pos).multiplyScalar(1 / dt); v2.y = 0; st.vel.lerp(v2, 1 - Math.exp(-6 * dt)) }
    st.pos.copy(v1)
    if (input.velocity) st.vel.copy(input.velocity)
    if (o.gaze && dt > 0) gaze(dt, input)
    if (o.expression) express(dt, input)
    if (o.blink) blink(dt)
    root.updateWorldMatrix(false, true)
  }

  function gaze(dt, input) {
    const scale = root.getWorldScale(v3).x
    // eye point and the animated facing, before anything is added
    const eye = head.localToWorld(v1.copy(eyeOffset)), body = frame(chest, chestFix, q1), face = frame(head, headFix, q2)
    let want = 0
    if (input.target) { v2.copy(input.target.isObject3D ? input.target.getWorldPosition(v2) : input.target); want = 1 }
    else { // glance along the path; faster travel looks further out, standing still looks straight ahead
      const speed = st.vel.length() / scale
      v2.set(0, 0, 1).applyQuaternion(wq(root, q3)); if (speed > 0.25) v2.lerp(v3.copy(st.vel).normalize(), sstep(0.25, 1.6, speed)).normalize()
      v2.multiplyScalar((2.4 + speed * o.lookAhead) * scale).add(eye); v2.y -= 0.10 * scale; want = 1
    }
    const dir = v3.subVectors(v2, eye), inBody = dir.clone().applyQuaternion(q3.copy(body).invert())
    const a = angles(inBody, { x: 0, y: 0 }); if (Math.abs(a.x) > o.giveUp) want = 0
    st.weight += (want - st.weight) * (1 - Math.exp(-4 * dt))
    const n = angles(dir.clone().applyQuaternion(q3.copy(face).invert()), lookAng)            // needed turn from the animated face
    const cx = clamp(n.x, -o.maxYaw, o.maxYaw) * st.weight, cy = clamp(n.y, -o.maxPitch, o.maxPitch) * st.weight
    // neck and head follow the eyes: small offsets are left to the eyes, larger ones are shared
    const share = o.head + o.chest, dead = (x, d) => Math.sign(x) * Math.max(0, Math.abs(x) - d), gx = dead(cx, 6) * share, gy = dead(cy, 4) * share
    const h = st.head; [h.x, h.vx] = spring(h.x, h.vx, gx, 1.15, dt); [h.y, h.vy] = spring(h.y, h.vy, gy, 1.3, dt)
    const c = o.chest / share
    if (Math.abs(h.x) + Math.abs(h.y) > 0.01) { turn(chest, chestFix, h.x * c, h.y * c * 0.5); turn(neck, headFixOf(neck), h.x * (1 - c) * 0.42, h.y * (1 - c * 0.5) * 0.42); turn(head, headFix, h.x * (1 - c) * 0.58, h.y * (1 - c * 0.5) * 0.58) }
    // eyes: measured again from the turned head, so they counter-rotate while the head catches up
    const now = frame(head, headFix, q2); head.localToWorld(v1.copy(eyeOffset)); const rest = angles(v3.subVectors(v2, v1).applyQuaternion(q3.copy(now).invert()), { x: 0, y: 0 })
    const tx = clamp(rest.x, -34, 34) * st.weight, ty = clamp(rest.y, -26, 20) * st.weight, e = st.eye
    st.wait -= dt
    if (st.wait <= 0) { const big = !input.target && rnd() < 0.22; st.wait = 0.35 + rnd() * (big ? 0.8 : 1.5); st.fix.x = (rnd() - 0.5) * (big ? 15 : 3.0); st.fix.y = (rnd() - 0.5) * (big ? 6 : 1.8) }
    const ax = tx + st.fix.x, ay = ty + st.fix.y
    if (e.t >= 1) { const err = Math.hypot(ax - e.x, ay - e.y); if (err > 4.5 || (Math.abs(st.fix.x - (st.lastx || 0)) > 1e-6)) { saccade(ax, ay); st.lastx = st.fix.x } else { const k = 1 - Math.exp(-14 * dt); e.x += (ax - e.x) * k; e.y += (ay - e.y) * k } }   // smooth pursuit
    if (e.t < 1) { e.t = Math.min(1, e.t + dt / e.d); const u = sstep(0, 1, e.t); e.tx += (ax - e.tx) * u; e.ty += (ay - e.ty) * u; e.x = e.fx + (e.tx - e.fx) * u; e.y = e.fy + (e.ty - e.fy) * u }
    const yaw = soft(e.x / 3.1, 9.4), pitch = e.y > 0 ? soft(e.y / 3.1, 6) : soft(e.y / 3.1, 8)                 // iris travel on this face is one third of a real eyeball's
    for (const { b } of eyes) { q1.copy(now).multiply(q3.setFromEuler(e1.set(-pitch * DEG, yaw * DEG, 0))).multiply(q2.copy(now).invert()); const w = wq(b, Q()); keep(b); b.quaternion.copy(eyes.find((k) => k.b === b).rest); b.updateWorldMatrix(false, false); wq(b, w); b.quaternion.copy(wq(b.parent, Q()).invert().multiply(q1).multiply(w)).normalize(); b.updateWorldMatrix(false, false) }
    st.pitch = pitch
    const open = 1 - Math.max(read('blink'), read('joy'), read('eye_joy'))
    if (has('look_up')) put('look_up', clamp(pitch / 6, 0, 1) * open); if (has('look_down')) put('look_down', clamp(-pitch / 8, 0, 1) * open)
  }
  const fixes = new Map(); fixes.set(neck, align(neck)); const headFixOf = (b) => fixes.get(b)

  // ---- expressions: named weights that ease in faster than they fade
  function setMood(name, weight = 1) { for (const k in st.goal) st.goal[k] = 0; if (name && name !== 'neutral') { if (!has(name)) throw Error('No expression named ' + name); st.goal[name] = clamp(weight, 0, 1) } }
  function express(dt, input) {
    if (input.mood !== undefined) setMood(input.mood, input.moodWeight ?? 1)
    for (const k in st.goal) { const g = st.goal[k], c = st.mood[k] || 0; st.mood[k] = c + (g - c) * (1 - Math.exp(-dt * (g > c ? 9 : 4.5))) }
    const total = Math.min(1, Object.values(st.mood).reduce((a, b) => a + b, 0))
    for (const k of MOOD) if (has(k)) { const c = read(k), m = st.mood[k] || 0; if (m > 1e-3 || (c && total > 1e-3)) put(k, clamp(Math.max(m, c * (1 - total * 0.8)), 0, 1)) }
    // speech level 0..1 -> alternating vowels
    st.talk += ((input.speech ?? 0) - st.talk) * (1 - Math.exp(-22 * dt)); st.phase += dt * (6.2 + st.talk * 2.4)
    if (st.talk > 0.01) { const p = st.phase, a = st.talk; for (const [k, w] of [['aa', 0.62 * (0.55 + 0.45 * Math.sin(p * 2.1))], ['ih', 0.42 * Math.max(0, Math.sin(p * 1.37 + 1.1))], ['oh', 0.45 * Math.max(0, Math.sin(p * 0.83 + 2.6))]]) if (has(k)) put(k, clamp(read(k) + a * w, 0, 1)) }
  }
  function blink(dt) {
    if (st.blinkT < 0) { st.blinkIn -= dt; if (st.blinkIn <= 0) { st.blinkT = 0; st.twice = rnd() < 0.12 } }
    if (st.blinkT >= 0) {
      const t = (st.blinkT += dt), w = t < 0.07 ? sstep(0, 0.07, t) : 1 - sstep(0.095, 0.25, t)
      const shut = Math.max(read('joy'), read('eye_joy')); if (has('blink')) put('blink', Math.max(read('blink'), w * (1 - shut)))
      if (t > 0.25) { st.blinkT = st.twice ? 0 : -1; st.twice = false; st.blinkIn = o.blinkEvery[0] + rnd() * (o.blinkEvery[1] - o.blinkEvery[0]) }
    }
  }
  function reset() { restore(); Object.assign(st.head, { x: 0, y: 0, vx: 0, vy: 0 }); Object.assign(st.eye, { x: 0, y: 0, tx: 0, ty: 0, fx: 0, fy: 0, t: 1 }); st.seen = false; st.weight = 0; st.vel.set(0, 0, 0); st.blinkT = -1 }
  return { update, restore, reset, setMood, blinkNow: () => { st.blinkT = 0 }, options: o, state: st, expressions: [...slots.keys()] }
}
const MOOD = ['angry', 'fun', 'joy', 'sorrow', 'surprised', 'talk', 'think', 'shy', 'effort', 'pain', 'blush']
