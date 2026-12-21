// Measure actual skinned garments in a controlled stop. A joint-only test
// cannot detect a misplaced anchor or a child with zero skin influence.
export function sampleTop(T, root, id) {
  const actor = ({ T: 'g', U: 'c' })[id] || id.toLowerCase()
  const peak = { j: 1.258, n: 1.255, g: 1.245, c: 1.336 }[actor]
  const name = 'jn'.includes(actor)
    ? (id === actor ? 'Chatjip outfit' : 'halter')
    : actor === 'g' ? 'shirt PBR' : 'vest PBR'
  root.updateWorldMatrix(true, true)
  const inverse = new T.Matrix4().copy(root.matrixWorld).invert()
  const v = new T.Vector3()
  const sections = [[], [], []]
  root.traverse((o) => {
    if (!o.isSkinnedMesh || o.material.name !== name) return
    for (const index of new Set(o.geometry.index.array)) {
      o.getVertexPosition(index, v).applyMatrix4(o.matrixWorld).applyMatrix4(inverse)
      const h = v.y - peak
      if (Math.abs(v.x) < 0.032 || Math.abs(v.x) > 0.081 || v.z < 0.012) continue
      const slot = h >= 0.081 && h < 0.102 ? 0 : h >= 0.036 && h < 0.055 ? 1 : h >= -0.018 && h <= 0.005 ? 2 : -1
      if (slot !== -1) sections[slot].push([o, index, v.y])
    }
  })
  if (!sections.every(s => s.length > 0)) throw Error(id + ' missing surface ' + sections.map(s => s.length))
  return () => {
    inverse.copy(root.matrixWorld).invert()
    return sections.map((s) => {
      let dy = 0
      for (const [mesh, index, y] of s) {
        mesh.getVertexPosition(index, v).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse)
        dy += v.y - y
      }
      return 1000 * dy / s.length
    })
  }
}

// A replayable physics test for the comparison page. Integrate each version
// separately at 60 Hz, then scrub both with a common clock. The camera tracks
// the root, so only motion relative to the torso appears on screen.
export function brakingClip(T, root, id, createPhysics, rate = 60) {
  const sim = createPhysics(T, root, { hair: false, skirt: false, jacket: false, jointFallback: false })
  const measure = sampleTop(T, root, id)
  const nodes = []
  root.traverse((node) => {
    if (/^J_Sec_[LR]_Bust[12]$/.test(node.name)) nodes.push(node)
  })
  const times = [], readings = []
  const keys = nodes.map((node) => ({ node, pos: [], rot: [] }))
  const y = root.position.y
  try {
    for (let i = -rate; i <= 4 * rate / 3; i++) {
      root.position.y = y - 0.6 * Math.min(rate / 3, Math.max(0, i)) / rate
      sim.update(1 / rate)
      if (i >= 0) {
        times.push(i / rate)
        readings.push(measure())
        for (const { node, pos, rot } of keys) {
          node.position.toArray(pos, pos.length)
          node.quaternion.toArray(rot, rot.length)
        }
      }
      sim.restore()
    }
  } finally {
    root.position.y = y
    sim.dispose()
  }
  const tracks = keys.flatMap(({ node, pos, rot }) => [
    new T.VectorKeyframeTrack(node.name + '.position', times, pos),
    new T.QuaternionKeyframeTrack(node.name + '.quaternion', times, rot),
  ])
  const clip = new T.AnimationClip('braking', times.at(-1), tracks)
  return { clip, readings }
}
