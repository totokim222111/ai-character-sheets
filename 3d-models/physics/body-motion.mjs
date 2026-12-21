// Import only humanoid motion from a compatible J_Bip rig, before playback.
// This also discards secondary animation so a comparison can use the same
// external clip, with and without live physics. Unrelated tracks are ignored.
export function bodyMotion(T, clip, source, target) {
  const tracks = [],
    a = new T.Quaternion(),
    b = new T.Quaternion()
  for (const t of clip.tracks) {
    const at = t.name.lastIndexOf('.'),
      id = t.name.slice(0, at),
      kind = t.name.slice(at + 1)
    if (!id.startsWith('J_Bip_')) continue
    const src = source.getObjectByName(id),
      dst = target.getObjectByName(id)
    if (!src || !dst) continue
    if (kind !== 'quaternion' && !(kind === 'position' && id === 'J_Bip_C_Hips')) continue
    const q = t.clone(),
      v = q.values
    if (src !== dst) {
      if (kind === 'quaternion') {
        if (v.length !== t.times.length * 4) throw Error('Expected linear quaternion tracks')
        a.copy(dst.quaternion).multiply(b.copy(src.quaternion).invert())
        for (let i = 0; i < v.length; i += 4) b.fromArray(v, i).premultiply(a).normalize().toArray(v, i)
      } else {
        const ratio = dst.position.length() / Math.max(0.01, src.position.length())
        for (let i = 0; i < v.length; i += 3) {
          v[i] = (v[i] - src.position.x) * ratio + dst.position.x
          v[i + 1] = (v[i + 1] - src.position.y) * ratio + dst.position.y
          v[i + 2] = (v[i + 2] - src.position.z) * ratio + dst.position.z
        }
      }
    }
    tracks.push(q)
    const limb = id.match(/^J_Bip_([LR])_(UpperLeg|LowerLeg|LowerArm)$/)
    if (kind === 'quaternion' && limb) {
      const [, side, part] = limb
      for (const ratio of part === 'LowerArm' ? [0.5] : [0.5, 0.75]) {
        const name =
          part === 'LowerArm' ? 'Finish_Elbow_' + side : 'J_Adj_' + side + '_' + part + 'Fan' + ratio * 100
        const helper = target.getObjectByName(name)
        if (!helper) continue
        const output = q.clone()
        output.name = name + '.quaternion'
        for (let j = 0; j < v.length; j += 4)
          b.copy(helper.quaternion).slerp(a.fromArray(v, j), ratio).normalize().toArray(output.values, j)
        tracks.push(output)
      }
    }
  }
  if (
    !tracks.some((t) => t.name === 'J_Bip_L_UpperLeg.quaternion') ||
    !tracks.some((t) => t.name === 'J_Bip_C_Hips.quaternion')
  )
    throw Error('J_Bip 골반과 다리 회전이 있는 모션이 필요합니다.')
  return new T.AnimationClip(clip.name, clip.duration, tracks)
}
