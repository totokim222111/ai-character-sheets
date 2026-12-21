// On the historical Jipi game assets even idle and walk carried a spear.
// Match an explicitly armed clip only with its original counterpart.
import { bodyMotion } from './body-motion.mjs'

const free = ['idle', 'walk', 'run']
const armedNames = { spear_idle: '대기', spear_walk: '걷기', dash: '돌진' }

export function matchJipiPair(T, [previous, current]) {
  if (!previous.root.getObjectByName('spear') || previous.clips.some(c => c.name === 'spear_idle')) return
  for (const c of previous.clips) {
    if (c.name === 'idle' || c.name === 'walk') c.name = 'spear_' + c.name
  }
  // Old game files only have combat clips. Retarget the same unarmed body
  // movement to those rigs, without overwriting the current secondary keys.
  for (const clip of current.clips) {
    if (free.includes(clip.name)) previous.clips.push(bodyMotion(T, clip, current.root, previous.root))
  }
}

export function showEquipment(root, clip) {
  const spear = root.getObjectByName('spear')
  if (!spear) return
  // Use real equipment tracks. Bind poses, test clips and imported motion
  // have no such track. In the old GLBs props are visible at rest.
  spear.visible = !!clip?.tracks.some(t => t.name === 'spear.position')
  const flask = root.getObjectByName('Flask')
  if (flask) flask.visible = clip?.name === 'drink'
}

export function motionOptions(id, clips, names) {
  const game = id === 'j' || id === 'n'
  const jipi = game || id === 'J' || id === 'N'
  const options = []
  const armed = document.createElement('optgroup')
  armed.label = '창 전투'
  const poses = new Option(jipi ? '리깅 자세' : '기본 자세', '')
  if (!jipi) options.push(poses)
  for (const clip of clips) {
    const k = clip.name
    if (game && clip.tracks.some(t => t.name === 'spear.position')) {
      armed.append(new Option('창 · ' + (armedNames[k] || names[k] || k), k))
      continue
    }
    const label = k === 'braking' ? '수직 급정지 · 0.6 m/s' : names[k] || k
    const plain = jipi && (free.includes(k) || k.startsWith('ChatjipV1_'))
    options.push(new Option(plain ? label + ' · 맨손' : label, k))
  }
  if (jipi) options.push(poses)
  if (armed.children.length) options.push(armed)
  return options
}
