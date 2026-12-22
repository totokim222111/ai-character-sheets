// Headless check of the refined Chatjip files: every clip is played with the
// spring physics and the gaze module running together, in the documented order.
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { createCharacterPhysics } from './character-physics.mjs'
import { createChatjipLife } from '../chatjip/chatjip-life.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const base = new URL('../chatjip/', import.meta.url)
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function open(name) {
  const data = fs.readFileSync(new URL(name, base)),
    size = data.readUInt32LE(12)
  const doc = JSON.parse(data.subarray(20, 20 + size))
  delete doc.textures
  delete doc.images
  delete doc.samplers
  doc.materials = doc.materials.map((m) => ({ name: m.name }))
  data.fill(32, 20, 20 + size)
  data.write(JSON.stringify(doc), 20)
  return loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '')
}
const FILES = [
  ['original/chatjip-jacket-refined.glb', 3],
  ['original/chatjip-no-jacket-refined.glb', 3],
  ['game/chatjip-game-jacket-high.glb', 35],
  ['game/chatjip-game-no-jacket-high.glb', 35],
  ['game/chatjip-game-jacket-medium.glb', 35],
  ['game/chatjip-game-no-jacket-medium.glb', 35],
]
const MOODS = ['angry', 'fun', 'joy', 'sorrow', 'surprised', 'talk', 'think', 'shy', 'effort', 'pain']
for (const [name, clips] of FILES) {
  const g = await open(name),
    root = g.scene,
    jacket = !name.includes('no-jacket')
  assert.equal(g.animations.length, clips, name)
  const life = createChatjipLife(T, root, { seed: 3 }),
    sim = createCharacterPhysics(T, root)
  assert.equal(sim.counts.jacket > 0, jacket)
  for (const k of [...MOODS, 'blink', 'look_up', 'look_down', 'aa', 'ih', 'oh', 'blush']) assert(life.expressions.includes(k), k)
  const mixer = new T.AnimationMixer(root),
    bones = []
  root.traverse((o) => o.isBone && bones.push(o))
  const bust = root.getObjectByName('J_Sec_L_Bust1')
  let far = 0
  for (const clip of g.animations) {
    mixer.stopAllAction()
    life.reset()
    sim.reset()
    mixer.clipAction(clip).reset().play()
    for (let i = 0; i < Math.min(240, clip.duration * 60); i++) {
      sim.restore()
      life.restore()
      mixer.update(1 / 60)
      const q = bones.map((b) => b.quaternion.clone()),
        p = bust.position.clone()
      life.update(1 / 60)
      sim.update(1 / 60)
      for (const b of bones) assert(b.matrixWorld.elements.every(Number.isFinite), clip.name + ' ' + b.name)
      far = Math.max(far, bust.position.distanceTo(p))
      sim.restore()
      life.restore()
      bones.forEach((b, j) => {
        const d = Math.max(...b.quaternion.toArray().map((v, k) => Math.abs(v - q[j].toArray()[k])))
        assert(d < 1e-6, `restore altered ${b.name} by ${d} in ${clip.name}`)
      })
    }
  }
  assert(far > 0.001 && far < 0.04, 'bust travel ' + far)
  // the eyes reach a target before the head does, and both settle on it
  mixer.stopAllAction()
  life.reset()
  sim.reset()
  mixer.clipAction(g.animations[0]).reset().play()
  const target = new T.Vector3(1.5, 1.5, 1.5)
  let first = null
  for (let i = 0; i < 150; i++) {
    life.restore()
    mixer.update(1 / 60)
    life.update(1 / 60, { target })
    if (i === 14) first = { eye: life.state.eye.x, head: life.state.head.x }
  }
  assert(first.eye > first.head && life.state.head.x > 18, 'eyes should lead')
  assert(life.state.head.x + life.state.eye.x > 30 && life.state.head.x + life.state.eye.x < 52, 'gaze settles on the target')
  let tris = 0
  root.traverse((o) => o.isMesh && (tris += o.geometry.index.count / 3))
  console.log(name, tris, 'triangles', clips, 'clips', 'bust travel', (far * 1000).toFixed(1), 'mm')
}
console.log('ok')
