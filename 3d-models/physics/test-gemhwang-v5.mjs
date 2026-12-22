// 젬짱 v5 수치 검사 (node test-gemhwang-v5.mjs): 네 등급의 GLB를 모두 열어 뼈·모프·클립이 같은지, 시선·깜빡임·표정·팔 여유·물리가 안정적인지 본다.
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createCharacterPhysics } from './character-physics.mjs'
import { createCharacterLife, EXPRESSIONS } from '../gemhwang/game/gemhwang-life.mjs'
import { createRunner } from './locomotion.mjs'

const here = new URL('../gemhwang/', import.meta.url), D = 180 / Math.PI
const files = ['original/gemhwang-pbr_v5.glb', 'original/gemhwang-toon_v5.glb', 'game/gemhwang-game-high_v5.glb', 'game/gemhwang-game-mid_v5.glb', 'game/gemhwang-game-mid-web_v5.glb']
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
/** 그림 해석기가 없는 node에서 열 수 있게 텍스처만 빼고 읽는다. */
async function open(name) {
  const data = fs.readFileSync(new URL(name, here)), size = data.readUInt32LE(12), doc = JSON.parse(data.subarray(20, 20 + size))
  for (const k of ['textures', 'images', 'samplers']) delete doc[k]
  doc.materials = doc.materials.map((m) => ({ name: m.name })); doc.extensionsRequired = (doc.extensionsRequired || []).filter((x) => x !== 'EXT_texture_webp'); doc.extensionsUsed = (doc.extensionsUsed || []).filter((x) => x !== 'EXT_texture_webp')
  const json = JSON.stringify(doc); data.fill(32, 20, 20 + size); data.write(json, 20)
  return loader.parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '')
}
const at = (o) => o.getWorldPosition(new T.Vector3())
const report = {}
let names = null, clipRef = null
for (const file of files) {
  const g = await open(file), root = g.scene, get = (n) => root.getObjectByName(n), row = (report[file] = {})
  const bones = new Set(), morphs = {}; root.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.bones.forEach((b) => bones.add(b.name)); for (const k in o.morphTargetDictionary || {}) (morphs[k] ||= []).push(o) } })
  row.bones = bones.size; row.clips = g.animations.length
  if (!names) names = bones; assert.deepEqual([...bones].sort(), [...names].sort(), file + ' 뼈 이름')
  for (const e in EXPRESSIONS) for (const k in EXPRESSIONS[e]) if (!['tilt', 'pitch', 'gaze'].includes(k)) assert(morphs[k], `${file} 표정 키 ${k}`)
  for (const k of ['blink', 'blink_l', 'blink_r', 'aa', 'ih', 'ou', 'ee', 'oh', 'lookUp', 'lookDown', 'lookLeft', 'lookRight', 'bust_small', 'bust_large', 'neutral'].filter((k) => k !== 'neutral')) assert(morphs[k], `${file} 키 ${k}`)

  // 1) 등급이 달라도 같은 클립은 같은 자세여야 한다
  const mixer = new T.AnimationMixer(root), probe = ['J_Bip_L_Hand', 'J_Bip_R_Hand', 'J_Bip_L_Foot', 'J_Bip_C_Head', 'J_Adj_L_UpperArmFan33'], poses = {}
  for (const clip of g.animations) { const a = mixer.clipAction(clip).play(); poses[clip.name] = [0.1, 0.45, 0.8].flatMap((u) => { mixer.setTime(0); a.time = u * clip.duration; mixer.update(0); root.updateMatrixWorld(true); return probe.map((n) => at(get(n))) }); a.stop() }
  mixer.uncacheRoot(root)
  if (!clipRef) clipRef = poses; let worst = 0; for (const k in clipRef) clipRef[k].forEach((p, i) => (worst = Math.max(worst, p.distanceTo(poses[k][i])))); row.clipDriftMm = +(worst * 1000).toFixed(2); assert(worst < 0.002, file + ' 클립 자세 차이 ' + worst)

  // 2) 시선: 정지한 대상은 1.2초 안에 바라보고, 급히 움직여도 튀지 않는다
  const fresh = (hz, seed = 7) => { const r = g.scene; r.traverse((o) => o.morphTargetInfluences?.fill(0)); return createCharacterLife(T, r, { seed, micro: 0, idle: 0, blink: 0 }) }
  const bindHead = get('J_Bip_C_Head').quaternion.clone(), eyeL = get('J_Adj_L_FaceEye'), head = get('J_Bip_C_Head')
  const facing = (o, inv) => new T.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new T.Quaternion()).multiply(inv))
  root.updateMatrixWorld(true); const invHead = head.getWorldQuaternion(new T.Quaternion()).invert(), invEye = eyeL.getWorldQuaternion(new T.Quaternion()).invert(), chest = get('J_Bip_C_UpperChest'), invChest = chest.getWorldQuaternion(new T.Quaternion()).invert()
  row.gaze = {}; const settle = {}
  for (const hz of [30, 60, 120]) {
    const life = fresh(hz); let peak = 0, prev = null, first = null, firstHead = null
    life.update(0); const eyes = at(head).add(new T.Vector3(0, 0.06, 0.07)), goal = (y, p) => new T.Vector3(Math.sin(y / D) * Math.cos(p / D), Math.sin(p / D), Math.cos(y / D) * Math.cos(p / D)).multiplyScalar(1.6).add(eyes)
    for (const [y, p] of [[0, 0], [38, 6], [-45, -8], [12, 10]]) {
      life.lookAt(goal(y, p)); first = firstHead = null; const e0 = facing(eyeL, invEye), h0 = facing(head, invHead)
      for (let i = 0; i < hz * 1.2; i++) { life.restore(); life.update(1 / hz); const h = facing(head, invHead); if (prev) peak = Math.max(peak, h.angleTo(prev) * D * hz); prev = h; if (first === null && facing(eyeL, invEye).angleTo(e0) * D > 2) first = i / hz; if (firstHead === null && h.angleTo(h0) * D > 2) firstHead = i / hz; root.traverse((o) => { if (o.isBone) assert(o.matrixWorld.elements.every(Number.isFinite), o.name) }) }
      const dir = facing(head, invHead), yaw = Math.atan2(dir.x, dir.z) * D; (settle[hz] ||= []).push(yaw)
      if (Math.abs(y) > 30) { assert(Math.abs(yaw) > Math.abs(y) * 0.45 && Math.abs(yaw) < Math.abs(y), `고개 ${yaw} / ${y}`); assert(first <= firstHead, '눈이 고개보다 먼저 움직여야 한다'); row.gaze[hz] = { eyeFirstMs: Math.round(first * 1000), headFirstMs: Math.round(firstHead * 1000) } }
    }
    row.gaze[hz].headPeakDegPerSec = Math.round(peak); assert(peak < 330, '고개 속도 ' + peak); life.restore(); life.reset()
  }
  const spread = Math.max(...settle[30].map((v, i) => Math.max(Math.abs(v - settle[60][i]), Math.abs(v - settle[120][i])))); row.gazeRateDiffDeg = +spread.toFixed(2); assert(spread < 2.5, '프레임률 차이 ' + spread)
  // 뒤에 있으면 쳐다보지 않는다
  { const life = fresh(60); life.lookAt(new T.Vector3(0, 1.5, -2)); for (let i = 0; i < 90; i++) { life.restore(); life.update(1 / 60) } assert(life.state.lookWeight < 0.05); life.restore(); life.reset() }

  // 3) 깜빡임과 표정: 값이 0~1을 지키고, 감은 눈 표정에서 겹쳐 감기지 않는다
  { const life = createCharacterLife(T, root, { seed: 3 }), face = morphs.blink[0], I = face.morphTargetInfluences, ix = face.morphTargetDictionary; let blinks = 0, was = 0
    for (let i = 0; i < 60 * 40; i++) { if (i % 240 === 0) life.setExpression(Object.keys(EXPRESSIONS)[(i / 240) % 11]); life.restore(); life.update(1 / 60); for (const v of I) assert(v >= -1e-6 && v <= 1 + 1e-6); assert(I[ix.blink_l] + I[ix.eyeJoy] + I[ix.eyeJoy_l] < 1.12, '눈이 겹쳐 감김'); const b = I[ix.blink_r]; if (b > 0.75 && was <= 0.75) blinks++; was = b }
    row.blinksPerMin = +(blinks * 1.5).toFixed(1); assert(row.blinksPerMin > 8 && row.blinksPerMin < 30); life.restore(); life.reset() }

  // 4) 클립 + 시선 + 물리를 함께 돌려도 믹서 값이 그대로 돌아오고, 손이 몸에 들어가지 않는다
  const life = createCharacterLife(T, root), sim = createCharacterPhysics(T, root), mix = new T.AnimationMixer(root), hand = get('J_Bip_L_Hand'); assert.equal(sim.kind, 'gemhwang')
  row.armOpenDeg = {}
  for (const name of ['GemV4_StandBreathe_Loop', 'GemV4_Walk_Loop', 'GemV4_Jog_Loop', 'GemV4_Sprint_Loop']) {
    const act = mix.clipAction(g.animations.find((c) => c.name === name)).reset().play(); let lo = 99, hi = 0
    for (let i = 0; i < 90; i++) { life.restore(); sim.restore(); mix.update(1 / 60); const raw = head.quaternion.clone(), up = get('J_Bip_L_UpperArm').quaternion.clone(); life.update(1 / 60); sim.update(1 / 60)
      root.traverse((o) => { if (o.isBone) assert(o.matrixWorld.elements.every(Number.isFinite), o.name) })
      for (const [s, k] of [['L', 1], ['R', -1]]) { const c = chest.getWorldQuaternion(new T.Quaternion()).multiply(invChest).invert(), d = at(get(`J_Bip_${s}_LowerArm`)).sub(at(get(`J_Bip_${s}_UpperArm`))).normalize().applyQuaternion(c), a = Math.atan2(d.x * k, Math.hypot(d.y, d.z)) * D; lo = Math.min(lo, a); hi = Math.max(hi, a) }
      sim.restore(); life.restore(); assert(head.quaternion.equals(raw) && get('J_Bip_L_UpperArm').quaternion.equals(up), 'restore가 입력을 바꿈'); life.update(0); sim.update(0) }
    row.armOpenDeg[name.split('_')[1]] = [+lo.toFixed(0), +hi.toFixed(0)]; assert(lo > 6 && hi < 34, name + ' 팔 벌림 ' + lo + '~' + hi); act.stop() }
  life.restore(); sim.restore(); sim.dispose()

  // 5) 부채 본이 없는 외부 동작(믹서 없이 위팔만 돌림)에서도 물리 모듈이 어깨를 나눠 굽힌다
  { const s2 = createCharacterPhysics(T, root), up = get('J_Bip_L_UpperArm'), q = up.quaternion.clone(), fan = get('J_Adj_L_UpperArmFan33'), f0 = fan.getWorldQuaternion(new T.Quaternion()); up.rotateZ(0.9); s2.update(1 / 60); const moved = f0.angleTo(fan.getWorldQuaternion(new T.Quaternion())) * D; row.fanShare = +(moved / (0.9 * D)).toFixed(2); assert(Math.abs(row.fanShare - 1 / 3) < 0.02, '부채 본 ' + row.fanShare); s2.restore(); up.quaternion.copy(q); s2.dispose() }
  // 다리 보조 본: 모든 동작에 키가 있고, 다리 회전의 1/2과 3/4을 갖는다. 빠지면 앉을 때 스타킹이 꺾인다
  { const m = new T.AnimationMixer(root), src = new T.Quaternion(), want = new T.Quaternion(), rest = {}; let worst = 0
    for (const s of ['L', 'R']) for (const p of ['UpperLeg', 'LowerLeg']) for (const f of [50, 75]) { const n = `J_Adj_${s}_${p}Fan${f}`; const node = g.parser.json.nodes.find((x) => x.name === n); rest[n] = new T.Quaternion(...(node.rotation || [0, 0, 0, 1])) }
    for (const clip of g.animations) { m.stopAllAction(); const act = m.clipAction(clip); act.play(); for (const n in rest) assert(clip.tracks.some((t) => t.name === n + '.quaternion'), `${clip.name} ${n} 키 없음`)
      for (const k of [0.1, 0.5, 0.9]) { act.time = clip.duration * k; m.update(0); for (const n in rest) { src.copy(get(n.replace('_Adj_', '_Bip_').replace(/Fan\d+/, '')).quaternion); want.copy(rest[n]).slerp(src, +n.slice(-2) / 100); worst = Math.max(worst, want.angleTo(get(n).quaternion) * D) } } }
    m.stopAllAction(); row.legFanMaxDiffDeg = +worst.toFixed(2); assert(worst < 1.5, '다리 보조 본 ' + worst) }
  // 6) 저장소의 이동 컨트롤러(WASD 예제)에 그대로 끼워 걷기, 달리기, 방향 전환, 점프, 착지를 돌린다
  { const actor = createRunner(T, 'g', await open(file)), s = actor.state; let sole = 9, top = 0
    const run = (n, x, z, fast, jump) => { for (let i = 0; i < n; i++) { actor.step(x, z, fast, jump && i === 0); sole = Math.min(sole, ...s.soleHeights); top = Math.max(top, s.height); assert([...s.position.toArray(), s.yaw, s.speed].every(Number.isFinite)) } }
    run(60, 0, 1, false); assert(Math.abs(s.speed - 1.23) < 1e-6); run(60, 1, 1, true); assert(Math.abs(s.speed - 4.65) < 1e-6); run(40, -1, -1, true); run(40, 0, 0, false, true); run(60, 0, 0, false)
    row.runner = { soleMinMm: +(sole * 1000).toFixed(1), jumpM: +top.toFixed(2) }; assert(sole > -0.002 && top > 0.64 && s.height === 0); actor.dispose() }
  console.log(file, JSON.stringify(row))
}
fs.writeFileSync(new URL('qa/v5-runtime.json', here), JSON.stringify(report, null, 1))
