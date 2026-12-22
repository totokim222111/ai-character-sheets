/**
 * Claude v4 / Three.js: gaze that follows a target, blinking and blended expressions.
 *
 *   const face = createFace(THREE, gltf.scene)
 *   face.lookAt(camera)                      // Object3D, Vector3 (world) or null
 *   face.setMood('smile', { amount: 0.8 })
 *   each frame:
 *     physics.restore(); body.restore(); face.restore()
 *     mixer.update(dt); ik?.()
 *     face.update(dt); body.update(); physics.update(dt)
 *
 * The eyes jump first, the neck and head follow, and the eyes settle back while the head
 * arrives. The clip underneath keeps playing: every value is added to it and undone by restore().
 */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const sat = (x) => clamp(x, 0, 1)
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const jerk = (t) => { t = sat(t); return t * t * t * (10 - 15 * t + 6 * t * t) }
const DEG = 180 / Math.PI
const soft = (x, r) => r * Math.tanh(x / r)

/** Twelve moods of the character sheet, built from single keys so that they mix. */
export const MOODS = {
  neutral: {},
  smile: { mouthSmileLeft: 0.8, mouthSmileRight: 0.66, browUpLeft: 0.22, browUpRight: 0.16, eyeSquint: 0.16 },
  laugh: { eyeHappy: 1, mouthLaugh: 0.92, mouthSmileLeft: 0.3, mouthSmileRight: 0.3, browUpLeft: 0.4, browUpRight: 0.4 },
  scold: { browDownLeft: 0.95, browDownRight: 0.95, mouthSmall: 0.5, aa: 0.42, eyeWide: 0.14 },
  stern: { browDownLeft: 0.72, browDownRight: 0.72, eyeSquint: 0.4, mouthFrown: 0.3 },
  wince: { blink: 0.94, browWorry: 0.9, mouthTense: 0.85 },
  surprise: { eyeWide: 1, browUpLeft: 0.9, browUpRight: 0.9, mouthSmall: 0.62 },
  worry: { browWorry: 1, eyeSquint: 0.3, mouthFrown: 0.42, lookDown: 0.12 },
  annoyed: { browDownLeft: 1, browDownRight: 1, mouthTense: 0.95, eyeSquint: 0.18 },
  shy: { browWorry: 0.62, mouthFrown: 0.12, mouthSmall: 0.08, eyeSquint: 0.12, lookDown: 0.15 },
  sleepy: { blink: 0.5, browUpLeft: 0.2, browUpRight: 0.14, mouthSmall: 0.2 },
  explain: { browUpLeft: 0.5, browUpRight: 0.24, mouthSmileLeft: 0.3, mouthSmileRight: 0.22, aa: 0.3 },
}
// Seconds to reach about 63 % when a key rises and when it falls. Brows lead, the mouth follows.
const PACE = { brow: [0.075, 0.2], eye: [0.045, 0.09], mouth: [0.11, 0.17], speech: [0.045, 0.06] }
const regionOf = (k) => k.startsWith('brow') ? 'brow' : /^(eye|blink|look)/.test(k) ? 'eye' : 'mouth'
// Share of the mouth opening that each key uses. The total is kept at one.
const OPEN = { aa: 1, oh: 0.8, ou: 0.4, ih: 0.35, ee: 0.45, mouthLaugh: 1, mouthSmall: 0.8, mouthTense: 0.35, joy: 1, surprise: 0.8, angry: 0.35 }
const SPEECH = ['aa', 'ih', 'ou', 'ee', 'oh']

export function createFace(T, root, options = {}) {
  const S = Object.assign({
    gain: 0.5,            // eye turn per degree of real gaze. The painted iris sits on a large, flat eye
    outward: 10.5, inward: 13, up: 4.6, down: 5.4, // reach of the eye bones in degrees
    headShare: 0.72, headFree: 6, headYaw: 52, headPitch: 24, headTime: 0.19, chestShare: 0.16,
    latency: 0.12, lose: 105, regain: 85,
    autoBlink: true, blinkEvery: 4.2, micro: 1, moodNoise: 1, seed: 7,
  }, options)
  let seed = S.seed >>> 0
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), find = (n) => root.getObjectByName(n)
  const head = find('J_Bip_C_Head'), neck = find('J_Bip_C_Neck'), chest = find('J_Bip_C_UpperChest')
  const eyeBones = ['L', 'R'].map((s) => find(`J_Adj_${s}_FaceEye`))
  let skeleton = null
  const faces = []
  root.traverse((o) => {
    if (o.isSkinnedMesh && !skeleton && o.skeleton.bones.includes(eyeBones[0])) skeleton = o.skeleton
    if (o.isMesh && o.morphTargetDictionary && 'blink' in o.morphTargetDictionary) faces.push(o)
  })
  if (!head || !skeleton || !faces.length) throw Error('Claude face rig not found')
  // Bind-pose axes. "Canonical" means +X character left, +Y up, +Z forward.
  const bindQ = (b) => { const m = new T.Matrix4().copy(skeleton.boneInverses[skeleton.bones.indexOf(b)]).invert(), q = Q(); m.decompose(V(), q, V()); return q }
  const headBind = bindQ(head), headBindInv = headBind.clone().invert()
  const eyes = eyeBones.map((bone, i) => ({ bone, side: i ? -1 : 1, rest: headBindInv.clone().multiply(bindQ(bone)), save: Q(), yaw: 0, pitch: 0 }))
  const dict = faces[0].morphTargetDictionary, names = Object.keys(dict)
  const saved = faces.map((o) => new Float32Array(o.morphTargetInfluences.length))
  const bones = [chest, neck, head].map((bone) => ({ bone, save: Q() }))
  let applied = false, time = 0

  // ---------------------------------------------------------------- gaze state
  let target = null, weightGoal = 0, weight = 0, headGain = 1, lost = false
  const err = { x: 0, y: 0 }, from = { x: 0, y: 0 }, last = { x: 0, y: 0, ok: false }
  let wait = 0, jump = -1, jumpTime = 0.05
  const turn = { x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, roll: 0 }
  const fix = { x: 0, y: 0, gx: 0, gy: 0, next: 0.8 }
  const avert = { x: 0, y: 0 }
  function lookAt(t, o = {}) { target = t ?? null; weightGoal = target ? o.weight ?? 1 : 0; headGain = o.head ?? 1; avert.x = o.avert?.[0] ?? 0; avert.y = o.avert?.[1] ?? 0 }

  // ---------------------------------------------------------------- blink state
  let blinkT = -1, blinkLen = 1, nextBlink = 1.2 + rnd() * 2, again = false, clipBlink = 0
  function blink(speed = 1) { if (blinkT < 0) { blinkT = 0; blinkLen = 1 / speed } }
  // Fast to close, a short hold, slower to open. Total 0.26 s.
  const lid = (t) => (t < 0.075 ? jerk(t / 0.075) : t < 0.105 ? 1 : 1 - jerk((t - 0.105) / 0.155))

  // ---------------------------------------------------------------- expression state
  let mood = {}, moodAmount = 1, speech = {}, hold = 0
  const now = Object.fromEntries(names.map((k) => [k, 0])), said = Object.fromEntries(SPEECH.map((k) => [k, 0]))
  /** name: a mood, a morph key, a { key: value } object, or null for the clip's own face. */
  function setMood(name, o = {}) {
    mood = !name || name === 'auto' ? null : typeof name === 'object' ? name : MOODS[name] ?? (name in dict ? { [name]: 1 } : {})
    moodAmount = clamp(o.amount ?? 1, 0, 1)
  }
  /** Lip-sync weights, for example { aa: 0.6, ee: 0.2 }. Call each time the sound changes. */
  function speak(v) { speech = v ?? {} }
  setMood(null)

  function restore() {
    if (!applied) return
    for (const b of bones) b.bone.quaternion.copy(b.save)
    for (const e of eyes) e.bone.quaternion.copy(e.save)
    faces.forEach((o, i) => { for (let j = 0; j < saved[i].length; j++) o.morphTargetInfluences[j] = saved[i][j] })
    applied = false
  }
  const pos = V(), dir = V(), hq = Q(), pq = Q(), R = Q(), part = Q(), eul = new T.Euler(0, 0, 0, 'YXZ'), I = Q(), qa = Q()
  // Direction from a world point to the target, as angles in the canonical head frame.
  function angles(origin, goal, headQ) {
    dir.subVectors(goal, origin).applyQuaternion(qa.copy(headQ).invert()).applyQuaternion(headBind)
    return { x: Math.atan2(dir.x, dir.z) * DEG, y: Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) * DEG, d: dir.length() }
  }
  function spin(bone, world, share) {
    bone.parent.getWorldQuaternion(pq)
    part.slerpQuaternions(I, world, share)
    bone.quaternion.premultiply(qa.copy(pq).invert().multiply(part).multiply(pq))
    bone.updateMatrixWorld(true)
  }
  const goal = V(), mid = V(), eyePos = [V(), V()]
  function gaze(dt) {
    weight += (weightGoal * (lost ? 0 : 1) - weight) * (1 - Math.exp(-dt / 0.16))
    if (!target && weight < 1e-3) { last.ok = false; turn.x *= Math.exp(-dt / 0.2); turn.y *= Math.exp(-dt / 0.2) }
    if (target) { if (target.isObject3D) target.getWorldPosition(goal); else goal.copy(target) }
    if (weight < 1e-3 && Math.abs(turn.x) + Math.abs(turn.y) < 0.02 && !target) return null
    root.updateMatrixWorld(true)
    head.getWorldQuaternion(hq)
    eyes.forEach((e, i) => e.bone.getWorldPosition(eyePos[i])); mid.addVectors(eyePos[0], eyePos[1]).multiplyScalar(0.5)
    // Keep a very near target from crossing the eyes.
    dir.subVectors(goal, mid); if (dir.length() < 0.35) goal.copy(mid).addScaledVector(dir.normalize(), 0.35)
    // Small shifts of the fixation point: eye, other eye, mouth.
    fix.next -= dt
    if (fix.next <= 0) { fix.next = 0.7 + rnd() * 1.9; fix.gx = (rnd() - 0.5) * 2.6 * S.micro; fix.gy = (rnd() - 0.6) * 1.8 * S.micro }
    const fk = 1 - Math.exp(-dt / 0.018); fix.x += (fix.gx - fix.x) * fk; fix.y += (fix.gy - fix.y) * fk

    const a = angles(mid, goal, hq); a.x += avert.x; a.y += avert.y
    if (target) { const off = Math.abs(a.x); lost = lost ? off > S.regain : off > S.lose }
    // Head: a dead zone, then a share, with a soft end. Two lags give the late start.
    const share = (v, free, k, lim) => soft(Math.sign(v) * Math.max(0, Math.abs(v) - free) * k + v * 0.12, lim)
    const on = target && !lost ? headGain * weightGoal : 0
    const lagIn = 1 - Math.exp(-dt / 0.07)
    turn.gx += (share(a.x, S.headFree, S.headShare, S.headYaw) * on - turn.gx) * lagIn
    turn.gy += (share(a.y, 4, 0.6, S.headPitch) * on - turn.gy) * lagIn
    const w = 1 / S.headTime, step = Math.min(dt, 0.05)
    for (let t = step; t > 1e-9; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120)
      turn.vx += (w * w * (turn.gx - turn.x) - 2 * w * turn.vx) * h; turn.x += turn.vx * h
      turn.vy += (w * w * (turn.gy - turn.y) - 2 * w * turn.vy) * h; turn.y += turn.vy * h
    }
    if (Math.abs(turn.x) + Math.abs(turn.y) > 0.01) {
      // Rotation in the canonical head frame, taken to world space. A little roll toward the target side.
      R.setFromEuler(eul.set(-turn.y / DEG, turn.x / DEG, -turn.x * 0.07 / DEG, 'YXZ'))
      R.premultiply(headBindInv).multiply(headBind); R.premultiply(hq).multiply(qa.copy(hq).invert())
      const far = smooth(18, 48, Math.abs(turn.x)) * S.chestShare, W = R.clone()
      spin(chest, W, far); spin(neck, W, 0.4 * (1 - far)); spin(head, W, 0.6 * (1 - far))
      head.getWorldQuaternion(hq); eyes.forEach((e, i) => e.bone.getWorldPosition(eyePos[i])); mid.addVectors(eyePos[0], eyePos[1]).multiplyScalar(0.5)
    }
    if (!target) return null

    // Eyes. "err" is how far the eyes still are from the target. It is removed by one quick jump.
    const d = angles(mid, goal, hq); d.x += avert.x; d.y += avert.y
    const dx = last.ok ? d.x - last.x : 0, dy = last.ok ? d.y - last.y : 0
    if (!last.ok) { err.x = -d.x * 0.6; err.y = -d.y * 0.6; wait = 0 }
    else if (dt > 0 && Math.hypot(dx, dy) / dt > 90) { err.x -= dx; err.y -= dy }   // too fast to track
    last.x = d.x; last.y = d.y; last.ok = true
    const miss = Math.hypot(err.x, err.y)
    if (jump >= 0) {
      jump += dt; const k = jerk(jump / jumpTime); err.x = from.x * (1 - k); err.y = from.y * (1 - k)
      if (jump >= jumpTime) { jump = -1; wait = 0 }
    } else if (miss > 2) {
      wait += dt
      if (wait >= S.latency) {
        jump = 0; from.x = err.x; from.y = err.y; jumpTime = clamp(0.03 + miss * 0.0016, 0.035, 0.09)
        if (S.autoBlink && miss > 16 && rnd() < 0.7) blink(1.1)
      }
    } else { const k = Math.exp(-dt / 0.12); err.x *= k; err.y *= k }

    let lift = 0
    for (const [i, e] of eyes.entries()) {
      const own = angles(eyePos[i], goal, hq)
      const x = (own.x + avert.x + err.x + fix.x) * S.gain, y = (own.y + avert.y + err.y + fix.y) * S.gain
      e.yaw = soft(x, x * e.side > 0 ? S.outward : S.inward); e.pitch = soft(y, y > 0 ? S.up : S.down)
      part.setFromEuler(eul.set(-e.pitch / DEG, e.yaw / DEG, 0, 'YXZ'))
      qa.copy(headBindInv).multiply(part).multiply(headBind).multiply(e.rest)
      e.bone.quaternion.slerp(qa, weight); lift += e.pitch / 2
    }
    return lift
  }

  const approach = (x, g, up, down, dt) => x + (g - x) * (1 - Math.exp(-dt / (Math.abs(g) > Math.abs(x) ? up : down)))
  function update(dt = 0) {
    if (applied) restore()
    dt = clamp(dt, 0, 0.1); time += dt
    for (const b of bones) b.save.copy(b.bone.quaternion)
    for (const e of eyes) e.save.copy(e.bone.quaternion)
    faces.forEach((o, i) => saved[i].set(o.morphTargetInfluences))
    applied = true
    const clip = {}; for (const k of names) clip[k] = saved[0][dict[k]]
    const lift = gaze(dt)

    // Expression layer. "hold" is 1 while a mood replaces the face of the clip.
    hold = approach(hold, mood ? 1 : 0, 0.09, 0.14, dt)
    const goalKeys = mood ?? {}, v = {}
    for (const k of names) {
      let g = (goalKeys[k] ?? 0) * moodAmount
      // Half-closed smiling eyes read as sleepy: close them late and quickly, squint before that.
      if (k === 'eyeHappy') g = smooth(0.45, 0.75, g)
      if (k === 'eyeSquint' && goalKeys.eyeHappy) g = Math.max(g, 0.6 * smooth(0.05, 0.4, goalKeys.eyeHappy * moodAmount) * (1 - smooth(0.45, 0.75, goalKeys.eyeHappy * moodAmount)))
      const p = PACE[regionOf(k)], lagSide = k.endsWith('Right') ? 1.25 : 1
      now[k] = approach(now[k], g, p[0] * lagSide, p[1] * lagSide, dt)
      v[k] = clip[k] * (1 - hold) + now[k]
    }
    if (hold > 0.01 && S.moodNoise > 0) {
      const n = (f, p) => Math.sin(time * f + p) * 0.6 + Math.sin(time * f * 1.73 + p * 2.1) * 0.4, a = 0.045 * hold * S.moodNoise
      v.browUpLeft += a * n(0.83, 0.4); v.browUpRight += a * n(0.71, 2.2)
      for (const k of ['mouthSmileLeft', 'mouthSmileRight']) if (now[k] > 0.1) v[k] += a * n(0.57, k.length)
    }

    // Lip sync on top. The mood keeps its corners and brows but gives the opening to the voice.
    let talk = 0
    for (const k of SPEECH) { said[k] = approach(said[k], clamp(speech[k] ?? 0, 0, 1), PACE.speech[0], PACE.speech[1], dt); talk += said[k] * OPEN[k] }
    talk = sat(talk * 1.4)
    if (talk > 0.001) {
      for (const k of Object.keys(OPEN)) v[k] = (v[k] ?? 0) * (1 - 0.85 * talk)
      for (const k of ['mouthSmileLeft', 'mouthSmileRight', 'mouthFrown']) v[k] *= 1 - 0.35 * talk
      for (const k of SPEECH) v[k] += said[k]
    }
    let open = 0; for (const k in OPEN) open += Math.max(0, v[k] ?? 0) * OPEN[k]
    if (open > 1) for (const k in OPEN) if (v[k] !== undefined) v[k] /= open

    // Lids: the vertical gaze, then the blink inside whatever closure the expression has left.
    const base = clip.lookUp * 4 - clip.lookDown * 5, deg = lift === null ? base : base * (1 - weight) + lift * weight
    v.lookUp = sat(deg / 4) + now.lookUp; v.lookDown = sat(-deg / 5) + now.lookDown
    if (clip.blink > 0.08) { clipBlink = 1.4 } else clipBlink = Math.max(0, clipBlink - dt)
    if (blinkT >= 0) { blinkT += dt; if (blinkT >= 0.26 * blinkLen) { blinkT = -1; if (again) { again = false; blinkT = 0 } } }
    else if (S.autoBlink) {
      nextBlink -= dt * (talk > 0.1 ? 1.35 : 1)
      if (nextBlink <= 0) { nextBlink = S.blinkEvery * (0.45 + 1.1 * rnd()); if (clipBlink <= 0) { again = rnd() < 0.12; blink() } }
    }
    const shut = blinkT >= 0 ? lid(blinkT / blinkLen) : 0
    const used = sat(v.eyeHappy + (v.joy ?? 0)), room = 1 - used
    const want = Math.max(clip.blink, now.blink, shut)
    v.lookDown *= room * (1 - 0.85 * want); v.lookUp *= room * (1 - want); v.eyeWide *= 1 - want; v.eyeSquint *= 1 - 0.8 * want
    v.blink = Math.min(want, 1 - 0.3 * v.lookDown) * room; v.blink_l *= room * (1 - want); v.blink_r *= room * (1 - want)
    for (const o of faces) for (const k of names) o.morphTargetInfluences[o.morphTargetDictionary[k]] = sat(v[k])
    root.updateMatrixWorld(true)
  }
  /** Clear every state, for a teleport or a cut. */
  function reset() { restore(); last.ok = false; weight = 0; jump = -1; wait = 0; blinkT = -1; for (const k in turn) turn[k] = 0; for (const k of names) now[k] = 0; hold = 0 }
  return { update, restore, reset, lookAt, setMood, speak, blink, settings: S, moods: MOODS, state: () => ({ weight, lost, head: { ...turn }, eyes: eyes.map((e) => [e.yaw, e.pitch]), miss: Math.hypot(err.x, err.y), jumping: jump >= 0, blinking: blinkT >= 0 }) }
}
