/**
 * Claude v4 / Three.js: shoulder fans, clavicle rhythm and arm-driven garment shapes.
 *
 *   const body = createBody(THREE, gltf.scene)
 *   each frame:  body.restore(); mixer.update(dt); ik?.(); body.update()
 *
 * The 18 embedded clips already contain these values, so a clip-only player does not
 * need this module. Use it whenever an arm is moved by IK, blending or another clip.
 * `clavicle` adds the shoulder-blade share of a raised arm for sources that key the
 * upper arm only. Leave it at 0 for the embedded clips.
 */
export function createBody(T, root, options = {}) {
  const V = () => new T.Vector3(), Q = () => new T.Quaternion(), find = (n) => root.getObjectByName(n)
  const settings = Object.assign({ clavicle: 0, shapes: 1 }, options)
  const meshes = []
  root.traverse((o) => { if (o.isMesh && o.morphTargetDictionary && 'armUp_L' in o.morphTargetDictionary) meshes.push(o) })
  const arms = ['L', 'R'].map((side) => {
    const fans = [1, 2, 3].map((i) => find(`Fan_Arm_${side}_${i}`)), d = fans[0]?.userData.armFan
    if (!d) return null
    const v = (k) => new T.Vector3(...d[k])
    return { side, sign: side === 'L' ? 1 : -1, fans, mix: d.mix, q: d.q.map((x) => new T.Quaternion(...x)), clav: find(`J_Bip_${side}_Shoulder`), upper: find(`J_Bip_${side}_UpperArm`),
      p0C: v('p0C'), n0C: v('n0C'), e0C: v('e0C'), p0K: v('p0K'), n0K: v('n0K'), e0K: v('e0K'), p1: v('p1'), n1: v('n1'), e1: v('e1'), up: v('up'), fwd: v('fwd'), out: v('out'), rest: v('restDir'),
      saveClav: Q(), saveUpper: Q(), pos: [V(), V(), V()], quat: [Q(), Q(), Q()], shape: { up: 0, fwd: 0, back: 0 } }
  }).filter(Boolean)
  if (!arms.length) throw Error('Claude v4 arm fans not found')
  const ci = Q(), cp = V(), P0 = V(), N0 = V(), E = V(), P1 = V(), N1 = V(), a = V(), b = V(), t0 = V(), t1 = V(), side = V(), q = Q(), m = new T.Matrix4(), dir = V()
  const clamp = T.MathUtils.clamp, smooth = T.MathUtils.smoothstep
  let applied = false
  // Direction of the upper arm in the frame of the chest.
  function direction(A) { return dir.copy(A.n1).applyQuaternion(A.upper.quaternion).applyQuaternion(A.clav.quaternion) }
  /** Shares of the arm direction used by the garment shapes. Same formula as the baked weights. */
  function shares(A) {
    direction(A)
    const up = dir.dot(A.up), fwd = dir.dot(A.fwd), out = dir.dot(A.out), elev = Math.acos(clamp(-up, -1, 1)) * 57.29578
    return { elev, up: smooth(elev, 38, 150), fwd: smooth(elev, 18, 85) * smooth(fwd, 0.1, 0.95) * (1 - 0.65 * smooth(elev, 95, 160)), back: smooth(-fwd, 0.12, 0.85), out }
  }
  function rhythm(A, gain) {
    const s = shares(A), fwd = dir.dot(A.fwd)
    // About one third of the elevation above 35 degrees belongs to the shoulder girdle.
    const lift = gain * (24 * smooth(s.elev, 35, 150)), turn = gain * (10 * smooth(s.elev, 10, 60)) * fwd
    if (Math.abs(lift) + Math.abs(turn) < 1e-4) return
    // Rotate in the chest frame, then undo the turn on the arm so its aim is kept.
    q.setFromAxisAngle(A.fwd, A.sign * lift / 57.29578).multiply(new T.Quaternion().setFromAxisAngle(A.up, -A.sign * turn / 57.29578))
    const old = A.clav.quaternion.clone(); A.clav.quaternion.premultiply(q)
    A.upper.quaternion.premultiply(old.premultiply(A.clav.quaternion.clone().invert()))
  }
  function bend(A) {
    // Everything is solved in the clavicle frame, so world transforms and scale do not matter.
    ci.copy(A.clav.quaternion).invert(); cp.copy(A.clav.position).negate().applyQuaternion(ci)
    P0.copy(A.p0C).applyQuaternion(ci).add(cp).lerp(A.p0K, A.mix)
    N0.copy(A.n0C).applyQuaternion(ci).lerp(A.n0K, A.mix).normalize()
    E.copy(A.e0C).applyQuaternion(ci).lerp(A.e0K, A.mix); E.addScaledVector(N0, -E.dot(N0)).normalize()
    P1.copy(A.p1).applyQuaternion(A.upper.quaternion).add(A.upper.position); N1.copy(A.n1).applyQuaternion(A.upper.quaternion)
    const len = P1.distanceTo(P0), basis = []
    t0.copy(N0)
    for (let i = 1; i <= 4; i++) {
      const u = i / 4, u2 = u * u, u3 = u2 * u
      a.copy(P0).multiplyScalar(2 * u3 - 3 * u2 + 1).addScaledVector(N0, (u3 - 2 * u2 + u) * len).addScaledVector(P1, 3 * u2 - 2 * u3).addScaledVector(N1, (u3 - u2) * len)
      t1.copy(P0).multiplyScalar(6 * u2 - 6 * u).addScaledVector(N0, (3 * u2 - 4 * u + 1) * len).addScaledVector(P1, 6 * u - 6 * u2).addScaledVector(N1, (3 * u2 - 2 * u) * len).normalize()
      E.applyQuaternion(q.setFromUnitVectors(t0, t1)); E.addScaledVector(t1, -E.dot(t1)).normalize(); t0.copy(t1)
      basis.push({ p: a.clone(), e: E.clone(), t: t1.clone() })
    }
    b.copy(A.e1).applyQuaternion(A.upper.quaternion); const z = basis[3]; side.crossVectors(z.t, z.e); const twist = Math.atan2(b.dot(side), b.dot(z.e))
    for (let i = 0; i < 3; i++) {
      const u = (i + 1) / 4, w = twist * u * u * (3 - 2 * u), { p, e, t } = basis[i]
      side.crossVectors(t, e); a.copy(e).multiplyScalar(Math.cos(w)).addScaledVector(side, Math.sin(w)); side.crossVectors(t, a); m.makeBasis(a, side, t)
      A.fans[i].position.copy(p); A.fans[i].quaternion.setFromRotationMatrix(m).multiply(A.q[i])
    }
  }
  function restore() {
    if (!applied) return
    for (const A of arms) { A.clav.quaternion.copy(A.saveClav); A.upper.quaternion.copy(A.saveUpper); A.fans.forEach((f, i) => { f.position.copy(A.pos[i]); f.quaternion.copy(A.quat[i]) }) }
    for (const o of meshes) for (const [i, v] of o.userData.armSaved) o.morphTargetInfluences[i] = v
    applied = false
  }
  function update() {
    if (applied) restore()
    applied = true
    for (const A of arms) {
      A.saveClav.copy(A.clav.quaternion); A.saveUpper.copy(A.upper.quaternion); A.fans.forEach((f, i) => { A.pos[i].copy(f.position); A.quat[i].copy(f.quaternion) })
      if (settings.clavicle > 0) rhythm(A, settings.clavicle)
      bend(A); A.shape = shares(A)
    }
    for (const o of meshes) {
      const map = o.morphTargetDictionary, w = o.morphTargetInfluences, saved = (o.userData.armSaved = [])
      for (const A of arms) for (const k of ['Up', 'Fwd', 'Back']) { const i = map[`arm${k}_${A.side}`]; if (i === undefined) continue; saved.push([i, w[i]]); w[i] = A.shape[k.toLowerCase()] * settings.shapes }
    }
  }
  return { update, restore, arms, settings, shares }
}
