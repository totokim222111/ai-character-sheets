import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import manifest from '../compare/manifest.json'
import latest from '../compare/latest.json'
import { createRunner, tick } from './locomotion.mjs'
import { createStage } from './terrace.mjs'
const $ = (s) => document.getElementById(s),
  canvas = $('canvas')
const params = new URLSearchParams(location.search)
let stage
try {
  stage = createStage(canvas)
} catch (e) {
  $('message').textContent = 'WebGL 2를 시작할 수 없습니다. 브라우저의 그래픽 가속 설정을 확인하세요.'
  $('retry').hidden = false
  $('retry').onclick = () => location.reload()
  throw e
}
const ktx = new KTX2Loader().detectSupport(stage.renderer).setWorkerLimit(2),
  loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx)
async function read(path) {
  let bytes
  if (OFFLINE) {
    const part = $('model-' + DATAFILES[path])
    if (!part) throw Error('HTML 파일의 모델 데이터가 누락되었습니다.')
    const b64 = part.textContent
    if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(b64).buffer
    else {
      const b = atob(b64),
        d = new Uint8Array(b.length)
      for (let i = 0; i < b.length; i++) d[i] = b.charCodeAt(i)
      bytes = d.buffer
    }
  } else {
    const base =
      location.protocol === 'file:'
        ? 'https://raw.githubusercontent.com/totokim222111/ai-character-sheets/main/3d-models/'
        : '../'
    const r = await fetch(base + path)
    if (!r.ok) throw Error(path + ' (' + r.status + ')')
    bytes = await r.arrayBuffer()
  }
  return loader.parseAsync(bytes, '')
}
const models = { ...manifest.files, ...latest.files }
// Phones and tablets get the medium Jipi and Gem builds. ?quality=high or medium overrides this.
const medium =
  !OFFLINE &&
  (params.get('quality') || (matchMedia('(pointer: coarse)').matches ? 'medium' : 'high')) === 'medium'
const fileFor = (id) => ((medium && models[id + '-medium']) || models[id]).file
const ids = 'jngc',
  names = ['지피 · 자켓 ON', '지피 · 자켓 OFF', '젬', '클로드']
const view = { angle: 0.33, pitch: 0.077, level: 0.92, dist: 3.98, lift: 0.7 }
const keys = new Set()
let runner,
  id,
  paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
  enabled = true,
  speed = 1,
  jump = false,
  heading = view.angle
let last = 0,
  elapsed = 0,
  serial = 0,
  manual = false,
  dirty = true
let stickX = 0,
  stickY = 0,
  touchRun = false
let pending = Promise.resolve()
const units = new Map()
const pressed = (button, on) => button.setAttribute('aria-pressed', String(on))
const pick = (box, k) =>
  $(box)
    .querySelectorAll('button')
    .forEach((b) => pressed(b, b.dataset.id === k))
function take(id) {
  if (units.has(id)) return units.get(id)
  // Avoid overlapping heavy decodes when switching characters rapidly.
  pending = pending
    .catch(() => {})
    .then(async () => {
      const model = await read(fileFor(id))
      const actor = createRunner(T, id, model)
      actor.state.watch = stage.camera
      actor.root.traverse((o) => {
        if (o.isMesh) o.castShadow = !o.material?.transparent || o.material.alphaTest > 0
      })
      return actor
    })
  units.set(id, pending)
  pending.catch(() => units.delete(id))
  return pending
}
function release() {
  keys.clear()
  stickX = stickY = 0
  jump = false
  $('knob').style.transform = ''
  for (const k of document.querySelectorAll('kbd')) k.classList.remove('down')
}
function full() {
  view.level = id === 'c' ? 0.944 : 0.89
  view.dist = id === 'c' ? 4.25 : 4.08
  view.lift = 0.79
  pick('focus', 'body')
  dirty = true
}
function reset() {
  release()
  runner.reset()
  view.angle = 0.33
  view.pitch = 0.077
  full()
  updateHud()
}
async function select(value) {
  if (!ids.includes(value) || value.length !== 1) return
  const token = ++serial
  release()
  window.ready = false
  $('message').textContent = names[ids.indexOf(value)] + ' 불러오는 중'
  $('shade').hidden = false
  $('retry').hidden = true
  $('bar').hidden = false
  $('retry').onclick = () => select(value)
  pick('actors', value)
  try {
    const next = await take(value)
    if (token !== serial) return
    if (runner) stage.scene.remove(runner.group)
    const first = !runner
    runner = next
    id = value
    stage.scene.add(runner.group)
    runner.reset()
    runner.visibility(enabled)
    if (first || $('focus').querySelector('[data-id="body"]').getAttribute('aria-pressed') === 'true') full()
    else focus($('focus').querySelector('[aria-pressed="true"]')?.dataset.id || 'body')
    await stage.warm(runner, view)
    if (token !== serial) return
    $('shade').hidden = true
    elapsed = 0
    last = 0
    window.ready = true
    dirty = true
    updateHud()
  } catch (e) {
    if (token !== serial) return
    $('message').textContent = names[ids.indexOf(value)] + ' 로드 실패 · ' + e.message
    $('bar').hidden = true
    $('retry').hidden = false
    console.error(e)
  }
}
function focus(which) {
  if (which === 'body') return full()
  const high = which === 'upper'
  view.level = (high ? 1.34 : 0.886) + (id === 'c' ? 0.067 : 0)
  view.dist = high ? 1.99 : 1.87
  view.lift = 1
  pick('focus', which)
  dirty = true
}
function setPaused(next) {
  paused = next
  if (paused) jump = false
  last = elapsed = 0
  $('pause').title = paused ? '계속 재생 (P)' : '일시정지 (P)'
  $('pause').setAttribute('aria-label', $('pause').title)
  $('pause').classList.toggle('paused', paused)
  $('hold').hidden = !paused
  $('step').disabled = !paused
  dirty = true
}
function switchPhysics() {
  enabled = !enabled
  pressed($('physics'), enabled)
  $('physics').textContent = enabled ? '물리 ON' : '물리 OFF'
  runner?.visibility(enabled)
  dirty = true
}
function setSpeed(v) {
  speed = Number(v)
  pick('speeds', String(speed))
}
function simulate() {
  const east = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + stickX
  const south = Number(keys.has('KeyS')) - Number(keys.has('KeyW')) + stickY
  const x = east * Math.cos(heading) + south * Math.sin(heading)
  const z = -east * Math.sin(heading) + south * Math.cos(heading)
  runner.step(x, z, touchRun || keys.has('ShiftLeft') || keys.has('ShiftRight'), jump)
  jump = false
}
function one() {
  if (!window.ready || !paused) return
  simulate()
  dirty = true
}
function updateHud() {
  if (!runner) return
  const s = runner.state
  $('speed').textContent = s.speed.toFixed(1)
  $('move').textContent = s.move
  $('pace').style.transform = 'scaleX(' + Math.min(1, s.speed / 4.65) + ')'
}
function draw() {
  stage.frame(runner, view)
  updateHud()
  dirty = false
}
function frame(now) {
  requestAnimationFrame(frame)
  if (!window.ready || document.hidden || manual) {
    last = 0
    return
  }
  if (!paused) {
    const dt = last ? Math.min(5 * tick, (now - last) / 1000) : 0
    elapsed += speed * dt
    while (elapsed + 1e-9 >= tick) {
      simulate()
      elapsed -= tick
      dirty = true
    }
  }
  last = now
  if (dirty) draw()
}
const eventId = (e) => e.target.closest('button')?.dataset.id
$('actors').onclick = (e) => {
  const k = eventId(e)
  if (k) select(k)
}
$('focus').onclick = (e) => {
  const k = eventId(e)
  if (k) focus(k)
}
$('speeds').onclick = (e) => {
  const k = eventId(e)
  if (k) setSpeed(k)
}
$('views').onclick = (e) => {
  const k = eventId(e)
  if (k && runner) {
    view.angle = runner.state.yaw + (Number(k) * Math.PI) / 180
    view.pitch = 0.075
    dirty = true
  }
}
$('pause').onclick = () => setPaused(!paused)
$('physics').onclick = switchPhysics
$('step').onclick = one
$('reset').onclick = () => {
  if (window.ready) reset()
}
const codes = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'KeyR',
  'KeyP',
  'KeyH',
  'KeyF',
  'Period',
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
]
function key(e) {
  const c = e.code,
    down = e.type === 'keydown'
  if (!codes.includes(c) || (down && (e.ctrlKey || e.metaKey || e.altKey))) return
  e.preventDefault()
  if (!down) {
    keys.delete(c)
    if (/^Key[WASD]$/.test(c)) heading = view.angle
  } else {
    if (e.repeat || keys.has(c)) return
    if (c.startsWith('Digit')) return void select(ids[Number(c.at(-1)) - 1])
    if (!window.ready) return
    keys.add(c)
    if (/^Key[WASD]$/.test(c)) heading = view.angle
    if (c === 'Space') jump = true
    if (c === 'KeyP') setPaused(!paused)
    if (c === 'Period') one()
    if (c === 'KeyR') reset()
    if (c === 'KeyH') document.body.classList.toggle('hide')
    if (c === 'KeyF') switchPhysics()
  }
  const button = document.querySelector('kbd[data-code="' + (c.startsWith('Shift') ? 'Shift' : c) + '"]')
  button?.classList.toggle(
    'down',
    c.startsWith('Shift') ? keys.has('ShiftLeft') || keys.has('ShiftRight') : down,
  )
}
addEventListener('keydown', key)
addEventListener('keyup', key)
addEventListener('blur', release)
document.addEventListener('visibilitychange', () => {
  last = elapsed = 0
  release()
})
addEventListener('resize', () => (dirty = true))
const pointers = new Map()
const limit = (x, a, b) => Math.min(Math.max(a, x), b)
function zoom(scale) {
  view.dist = limit(view.dist * scale, 0.75, 10)
  dirty = true
}
function span() {
  const [a, b] = pointers.values()
  return Math.hypot(a.x - b.x, a.y - b.y)
}
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(Math.exp(limit(e.deltaY * (e.deltaMode ? 16 : 1) * 0.0012, -0.45, 0.45)))
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button !== 0 })
}
canvas.onpointermove = (e) => {
  const p = pointers.get(e.pointerId)
  if (!p) return
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y
  const old = pointers.size === 2 ? span() : 0
  p.x = e.clientX
  p.y = e.clientY
  if (old) zoom(old / Math.max(span(), 1))
  else if (p.pan) view.level = limit(view.level + dy * view.dist * 0.0012, 0.25, 1.85)
  else {
    view.angle -= dx * 0.008
    view.pitch = limit(view.pitch + dy * 0.007, -0.9, 1.42)
  }
  dirty = true
}
canvas.onpointerup =
  canvas.onlostpointercapture =
  canvas.onpointercancel =
    (e) => pointers.delete(e.pointerId)
canvas.ondblclick = () => {
  view.pitch = 0.077
  full()
}
const pad = $('pad')
let padFinger
function drag(e) {
  if (e.pointerId !== padFinger) return
  const rect = pad.getBoundingClientRect()
  const x = e.clientX - rect.left - rect.width / 2,
    z = e.clientY - rect.top - rect.height / 2
  const r = Math.max(1, Math.hypot(x, z))
  const f = Math.min(1, r / (rect.width * 0.34))
  stickX = f > 0.15 ? x / r : 0
  stickY = f > 0.15 ? z / r : 0
  $('knob').style.transform = 'translate(' + (x / r) * f * 33 + 'px,' + (z / r) * f * 33 + 'px)'
}
pad.onpointerdown = (e) => {
  padFinger = e.pointerId
  pad.setPointerCapture(e.pointerId)
  heading = view.angle
  drag(e)
}
pad.onpointermove = drag
pad.onlostpointercapture = () => {
  padFinger = null
  stickX = stickY = 0
  $('knob').style.transform = ''
}
$('run').onclick = () => {
  touchRun = !touchRun
  pressed($('run'), touchRun)
}
$('jump').onpointerdown = () => (jump = true)
$('jump').onclick = (e) => {
  if (!e.detail) jump = true
}
window.__qaHook = {
  freeze(value) {
    manual = value
    last = elapsed = 0
  },
  render(dx = 0, dy = 0) {
    const size = stage.renderer.getDrawingBufferSize(new T.Vector2())
    if (dx || dy) stage.camera.setViewOffset(size.x, size.y, dx, dy, size.x, size.y)
    draw()
    if (dx || dy) stage.camera.clearViewOffset()
  },
}
window.review = {
  get runner() {
    return runner
  },
  view,
  select,
  draw,
  reset,
  get camera() {
    return stage.camera
  },
  freeze(v = true) {
    manual = v
    last = elapsed = 0
  },
  step(n = 1) {
    for (let i = 0; i < n; i++) simulate()
    updateHud()
  },
  get id() {
    return id
  },
}
setPaused(paused)
setSpeed(1)
requestAnimationFrame(frame)
const initial = params.get('actor')?.toLowerCase()
select(initial?.length === 1 && ids.includes(initial) ? initial : 'j')
