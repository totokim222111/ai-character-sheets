// Headless numerical regression test. Loads the shipped buffers, including
// Meshopt streams. GPU texture decoding is exercised separately by the viewer.
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { createCharacterPhysics } from './character-physics.mjs'
import { createRunner, radius } from './locomotion.mjs'
import { brakingClip } from './braking.mjs'
import { showEquipment } from './jipi-motion.mjs'
import { bodyMotion } from './body-motion.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = (name) => fs.readFileSync(new URL('../' + name, import.meta.url))
const manifest = JSON.parse(read('compare/manifest.json'))
const latest = JSON.parse(read('compare/latest.json'))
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
  for (const side of ['L', 'R']) {
    const name = 'J_Sec_' + side + '_Bust'
    assert.equal(get(name + '2')?.parent, get(name + '1'))
  }
  const depths = []
  for (const hz of [30, 60, 120]) {
    const { readings } = brakingClip(T, root, id, createCharacterPhysics, hz)
    const stopped = readings.slice(hz / 3 + 1)
    const [upper, middle, lower] = [0, 1, 2].map((j) => stopped.map((row) => row[j]))
    const lowest = Math.min(...lower)
    const lag = lower.indexOf(lowest)
    const bounce = Math.max(...lower.slice(lag))
    assert(Math.max(...upper.map(Math.abs)) < 0.05, id + ' clavicle drift')
    assert(Math.min(...middle) < -0.8 && lowest < Math.min(...middle) * 2, id + ' weight gradient')
    assert(lag > middle.indexOf(Math.min(...middle)), id + ' lower layer should follow later')
    assert((lag + 1) / hz >= 0.08 && (lag + 1) / hz <= 0.14, id + ' delayed peak')
    assert(lowest < -4 && lowest > -12 && bounce > 0.75 && bounce < -lowest * 0.38, id + ' rebound')
    assert(Math.max(...lower.slice(-hz / 5).map(Math.abs)) < 0.04, id + ' persistent oscillation')
    depths.push(-lowest)
  }
  assert(Math.max(...depths) / Math.min(...depths) < 1.08, id + ' surface frame-rate response')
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
  // Quasi-static forward lean: a tilted but motionless torso must experience
  // a load in its own frame. In an upright stance the mesh already carries it.
  const probe = createCharacterPhysics(T, root, { hair: false, jacket: false, skirt: false })
  const reference = bust.position.clone()
  const offset = () => bust.position.distanceTo(reference)
  const settle = () => {
    for (let i = 0; i < 90; i++) {
      probe.restore()
      probe.update(1 / 60)
    }
  }
  const bindQ = root.quaternion.clone()
  root.rotateX(Math.PI / 6)
  settle()
  const tilted = offset()
  assert(tilted > 0.0008 && tilted < 0.007, 'missing or unbounded gravity response')
  probe.restore()
  root.quaternion.copy(bindQ)
  settle()
  assert(offset() < 0.0001, 'gravity was applied twice at rest')
  // Lower the root at constant velocity, stop it and check for a delayed
  // peak followed by recovery with no additional animation.
  const startY = root.position.y
  for (let i = 1; i <= 20; i++) {
    probe.restore()
    root.position.y = startY - 0.01 * i
    probe.update(1 / 60)
  }
  const impact = []
  for (let i = 0; i < 60; i++) {
    probe.restore()
    probe.update(1 / 60)
    impact.push(offset())
  }
  const peak = Math.max(...impact)
  const lag = impact.indexOf(peak) + 1
  assert(peak > 0.002 && peak < 0.019 && lag > 1 && lag < 13, 'braking response')
  assert(impact.at(-1) < 0.0001, 'persistent oscillation')
  probe.dispose()
  root.position.y = startY
  console.log(id, 'lean / stop mm / lag frames', (tilted * 1000).toFixed(2), (peak * 1000).toFixed(2), lag)

  console.log(id, sim.kind, '30/60/120 Hz · RMS mm', response.map((q) => q.toFixed(2)).join(' / '))
}

// Interactive controller regression. Use the actual shipped game skins, not
// proxy geometry. The same input must produce the same motion after a reset.
// Importers may open the raw scene or autoplay the first action. Neither
// path should leave Jipi with an active weapon or a two-handed grip.
function checkUnarmed(gltf) {
  const { scene, animations } = gltf
  const mixer = new T.AnimationMixer(scene)
  const prop = scene.getObjectByName('Double-ended_spear')
  const flask = scene.getObjectByName('Flask')
  const joint = (id) => at(scene.getObjectByName('J_Bip_' + id))
  const expectProps = (armed, drink) => {
    assert.equal(prop.scale.x > 0, armed, 'weapon state in native GLB')
    assert.equal(flask.scale.x > 0, drink, 'flask state in native GLB')
  }
  expectProps(false, false)
  assert.deepEqual(animations.slice(0, 3).map((c) => c.name), ['idle', 'walk', 'run'])
  assert.equal(new Set(animations.map((c) => c.name)).size, 35)
  for (const clip of [...animations, animations[0]]) {
    const armed = !['idle', 'walk', 'run'].includes(clip.name)
    assert.equal(clip.tracks.some((t) => t.name === 'spear.position'), armed)
    const action = mixer.clipAction(clip).reset().play()
    for (const u of [0, 0.25, 0.5, 0.75, 0.999]) {
      action.time = u * clip.duration
      mixer.update(0)
      scene.updateMatrixWorld(true)
      expectProps(armed, clip.name === 'drink')
      if (clip.name === 'idle') {
        const hips = joint('C_Hips')
        assert(joint('L_Hand').x > hips.x + 0.19 && joint('R_Hand').x < hips.x - 0.19)
        assert(joint('L_Hand').y < hips.y + 0.03 && joint('R_Hand').y < hips.y + 0.03)
        assert(joint('L_Foot').distanceTo(joint('R_Foot')) < 0.32)
      }
    }
    showEquipment(scene, clip)
    assert.equal(scene.getObjectByName('spear').visible, armed)
    assert.equal(flask.visible, clip.name === 'drink')
    action.stop()
    expectProps(false, false)
  }
  mixer.uncacheRoot(scene)
}
// Eyes lead a change of direction and the head follows. Standing still, she
// looks at whoever is in front, and lets go once they walk round behind her.
function checkGaze(actor) {
  const { life, state } = actor
  const total = () => life.state.head.x + life.state.eye.x
  const go = (n, x = 0, z = 0, fast = false) => {
    for (let i = 0; i < n; i++) actor.step(x, z, fast, false)
  }
  actor.reset()
  go(60, 0, 1, true)
  assert(Math.abs(life.state.head.x) < 4, 'she should face a straight run')
  go(4, 1, 0, true)
  assert(life.state.eye.x > life.state.head.x + 5, 'eyes should lead the turn')
  go(90, 1, 0, true)
  assert(Math.abs(life.state.head.x) < 4, 'the head should settle after the turn')
  actor.reset()
  state.watch = vec(2, 1.4, 2.6)
  go(20)
  assert(Math.abs(total()) < 9, 'no target yet')
  go(120)
  assert(life.state.head.x > 12 && total() > 26 && total() < 50, 'she should look at the target')
  state.watch = vec(0.4, 1.4, -3)
  go(150)
  assert(Math.abs(life.state.head.x) < 3, 'a target behind her is ignored')
  state.watch = null
}
const playable = [
  ...Array.from('jngc', (k) => [k, manifest.files[k]]),
  ...['j', 'n', 'g', 'j-medium', 'n-medium', 'g-medium'].map((k) => [k, latest.files[k]]),
]
for (const [key, meta] of playable) {
  const id = key[0]
  const gltf = await open(meta.file)
  if ('jn'.includes(id)) checkUnarmed(gltf)
  const actor = createRunner(T, id, gltf)
  const s = actor.state
  const bone = (name) => actor.root.getObjectByName(name)
  const chest = bone('J_Sec_L_Bust1'),
    hair = bone('Sway_Hair_L152_end') || bone('J_Sec_Hair_L_4') || bone('Finish_Bob_L'),
    cloth = bone('J_Sec_Skirt_02_4') || (id === 'j' && bone('Sway_Jacket_front_left_1'))
  const snap = () => [
    ...s.position.toArray(),
    s.yaw,
    ...chest.position.toArray(),
    ...hair.quaternion.toArray(),
    ...(cloth ? cloth.position.toArray() : []),
  ]
  const run = (n, x = 0, z = 0, fast = false, jump = false) => {
    for (let i = 0; i < n; i++) {
      actor.step(x, z, fast, jump && i === 0)
      assert(snap().every(Number.isFinite))
      assert(
        s.soleHeights.every((y) => y > -0.002),
        'sole penetrated ground',
      )
      assert(Math.hypot(s.position.x, s.position.z) <= radius + 1e-6)
    }
  }
  const start = snap()
  run(60, 0, 1)
  assert(Math.abs(s.speed - 1.23) < 1e-6 && s.position.z > 1)
  run(60, 1, 1, true)
  assert(Math.abs(s.speed - 4.65) < 1e-6 && Math.abs(s.velocity.x - s.velocity.z) < 1e-5)
  const motion = snap()
  actor.visibility(false)
  assert(!chest.position.equals(vec(...motion.slice(4, 7))))
  assert(!hair.quaternion.equals(new T.Quaternion(...motion.slice(7, 11))))
  actor.visibility(true)
  assert.deepEqual(snap(), motion)
  run(9, -1, -1, true)
  assert(Math.abs(s.turn) > 0.45)
  run(40, -1, -1, true)
  assert(s.velocity.z < -3 && s.velocity.x < -3)
  run(11)
  assert(s.speed < 1e-6 && s.brake > 0)
  run(50)
  run(30, 0, 0, false, true)
  assert(s.height > 0.64 && s.soleHeights.every((y) => y > 0.5))
  run(23)
  assert(s.height === 0 && s.damp > 0.25 && Math.min(...s.soleHeights) < 0.006)
  run(35)
  assert(s.jump < 0)
  run(59, 1, 0, true)
  run(30, 1, 0, true, true)
  assert(s.height > 0.64)
  run(23, 1, 0, true)
  assert(s.height === 0 && Math.min(...s.soleHeights) < 0.006)
  run(470, 1, 0, true)
  assert(s.edge)
  actor.reset()
  assert(start.every((v, i) => Math.abs(snap()[i] - v) < 1e-5))
  run(60, 0, 1)
  run(60, 1, 1, true)
  assert(motion.every((v, i) => Math.abs(snap()[i] - v) < 1e-5))
  assert.equal(!!actor.life, meta === latest.files[key])
  if (actor.life) checkGaze(actor)
  actor.dispose()
  console.log(meta.file, 'walk, run, reverse, stop, jump, landing, boundary, reset, physics A/B', actor.life ? '+ gaze' : '')
}
