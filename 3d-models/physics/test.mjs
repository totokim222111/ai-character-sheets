// Headless numerical regression test. Loads the shipped buffers, including
// Meshopt streams. GPU texture decoding is exercised separately by the viewer.
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { createCharacterPhysics } from './character-physics.mjs'
import { bodyMotion } from './body-motion.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = (name) => fs.readFileSync(new URL('../' + name, import.meta.url))
const manifest = JSON.parse(read('compare/manifest.json'))
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function open(name) {
  const data = read(name),
    size = data.readUInt32LE(12)
  const doc = JSON.parse(data.subarray(20, 20 + size))
  delete doc.textures
  delete doc.images
  delete doc.samplers
  if (doc.materials) doc.materials = doc.materials.map((m) => ({ name: m.name }))
  const json = JSON.stringify(doc)
  assert(Buffer.byteLength(json) <= size)
  data.fill(32, 20, 20 + size)
  data.write(json, 20)
  return loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '')
}
const external = await open('motions/dots-verified/chatjip-v2r-run.glb')
const vec = (x, y, z) => new T.Vector3(x, y, z)
const at = (o) => o.getWorldPosition(vec())
const relative = (o, ref) => ref.worldToLocal(at(o))
function finite(o) {
  if (o.isBone) assert(o.matrixWorld.elements.every(Number.isFinite), o.name)
  if (o.morphTargetInfluences) assert(o.morphTargetInfluences.every(Number.isFinite), o.name)
}
for (const [id, meta] of Object.entries(manifest.files)) {
  const g = await open(meta.file),
    root = g.scene
  const get = (n) => root.getObjectByName(n)
  const mixer = new T.AnimationMixer(root)
  const material = external.animations.map((clip) => bodyMotion(T, clip, external.scene, root))
  for (const clip of material)
    assert(!clip.tracks.some((t) => /Bust|Skirt|Hair|Bob|morphTarget/.test(t.name)))
  const parent = new T.Group()
  parent.add(root)
  parent.rotation.y = 0.23
  parent.scale.setScalar(1.25)
  const sim = createCharacterPhysics(T, root)
  const skirt = get('J_Sec_Skirt_02_4'),
    hip = get('J_Bip_C_Hips'),
    head = get('J_Bip_C_Head')
  const bust = get('J_Sec_L_Bust1'),
    hair = get('Sway_Hair_L152_end') || get('J_Sec_Hair_L_4') || get('Finish_Bob_L')
  assert.equal(sim.counts.skirt, skirt ? 96 : 0)
  assert.equal(sim.counts.jacket > 0, 'Jj'.includes(id))
  const restBust = bust.position.clone()
  const restHead = head.quaternion.clone()
  const restHair = hair.quaternion.clone()
  const restLeg = get('J_Bip_L_UpperLeg').quaternion.clone()
  const restHem = skirt && relative(skirt, hip)
  const response = []
  for (const rate of [30, 60, 120]) {
    sim.reset()
    mixer.stopAllAction()
    const act = mixer.clipAction(material[0]).reset().play()
    const trace = []
    let rise = 0
    for (let i = 0; i < rate * 2; i++) {
      sim.restore()
      mixer.update(1 / rate)
      const src = bust.position.clone()
      const main = hip.quaternion.clone()
      sim.update(1 / rate)
      assert(hip.quaternion.equals(main))
      root.traverse(finite)
      if (i >= rate) trace.push(bust.position.distanceTo(restBust))
      if (skirt) rise = Math.max(rise, relative(skirt, hip).distanceTo(restHem))
      sim.restore()
      assert(bust.position.equals(src), 'restore altered input')
    }
    if (skirt) assert(rise > 0.07 && rise < 0.55, 'missing or unstable thigh response')
    response.push(Math.sqrt(trace.reduce((s, x) => s + x * x, 0) / trace.length) * 1000)
    assert(response.at(-1) > 1 && response.at(-1) < 24)
    act.stop()
  }
  assert(Math.max(...response) / Math.min(...response) < 1.4, 'frame-rate response')
  // No AnimationMixer here. Drive only the head, one thigh and parent transform.
  sim.reset()
  sim.update(0)
  const baseHair = relative(hair, head)
  let swing = 0,
    stretch = 0,
    displacement = 0
  const poses = []
  for (let i = 0; i < 200; i++) {
    sim.restore()
    const u = Math.min(1, i / 40)
    const phase = Math.sin(Math.PI * u) ** 2
    root.position.y = 0.18 * phase
    head.quaternion.copy(restHead)
    head.rotateY(0.7 * phase)
    const leg = get('J_Bip_L_UpperLeg')
    leg.quaternion.copy(restLeg)
    leg.rotateX(1.25 * phase)
    sim.update(1 / 60, vec(0, 0, 0))
    const angle = hair.quaternion.angleTo(restHair)
    swing = Math.max(swing, angle, relative(hair, head).distanceTo(baseHair))
    displacement = Math.max(displacement, restBust.distanceTo(bust.position))
    if (skirt) stretch = Math.max(stretch, relative(skirt, hip).distanceTo(restHem))
    root.traverse(finite)
    poses.push(relative(hair, head))
  }
  assert(swing > 0.004 && displacement > 0.001)
  assert(!skirt || stretch > 0.07)
  assert(bust.position.distanceTo(restBust) < 0.0002, 'spring failed to settle')
  assert(poses[199].distanceTo(poses[175]) < 0.002, 'hair failed to settle')
  sim.restore()
  parent.position.set(11, 9, -12)
  sim.update(1 / 60)
  assert(bust.position.distanceTo(restBust) < 1e-6, 'teleport impulse')
  sim.restore()
  sim.update(0.8)
  root.traverse(finite)
  sim.dispose()
  assert(bust.position.equals(restBust))
  // Native tracks are replaced during rendering and returned to the mixer
  // before the next sample. Morph weights and limb animation survive.
  const action = mixer.clipAction(g.animations[0]).reset().play()
  mixer.update(0.26)
  const bakedP = bust.position.clone(),
    bakedQ = bust.quaternion.clone()
  const saved = []
  root.traverse((o) => {
    if (o.morphTargetInfluences) saved.push([o, o.morphTargetInfluences.slice()])
  })
  sim.update(0)
  sim.restore()
  assert(bust.position.equals(bakedP) && bust.quaternion.equals(bakedQ))
  for (const [o, values] of saved) assert.deepEqual(o.morphTargetInfluences, values)
  action.stop()
  console.log(id, sim.kind, '30/60/120 Hz · RMS mm', response.map((q) => q.toFixed(2)).join(' / '))
}
