// Three.js r187. Pass the gestures GLB's animations and, only after standing up,
// the avatar's UAL1_Sitting_Exit clip. No source tracks are changed.
export function gemV4Standing(THREE, gestureClips, exitClip = null) {
  const names = ['GemV4_Disagree_Loop', 'GemV4_PhoneTalk_Loop', 'GemV4_SpellFocus_Loop'];
  const src = names.map(name => gestureClips.find(c => c.name === name));
  if (!src.every(Boolean)) throw new Error('Missing Gem v4 gesture clip');
  if (exitClip && exitClip.name !== 'UAL1_Sitting_Exit') throw new Error('Wrong exit clip');
  const stance = exitClip || src[0];
  const upper = t => !/^J_Bip_C_Hips\.|Leg|_Foot\.|_ToeBase\.|^J_Sec_Skirt_|^skirt/.test(t.name);
  const freeze = (track, last = false) => {
    const n = track.getValueSize();
    const values = last ? track.values.slice(-n) : track.values.slice(0, n);
    return new track.constructor(track.name, [0], values);
  };
  function build(clip, neutral = false) {
    const lower = stance.tracks.filter(t => !upper(t)).map(t => freeze(t, !!exitClip));
    const top = clip.tracks.filter(upper).map(t => neutral ? freeze(t) : t.clone());
    return new THREE.AnimationClip(
      neutral ? 'GemV4_Neutral' : 'GemV4_FixedFeet_' + clip.name,
      neutral ? 1 : clip.duration, [...lower, ...top]
    );
  }
  return {
    neutral: build(src[0], true),
    gestures: new Map(src.map(c => [c.name, build(c)]))
  };
}

// 'from' is an active action on the same mixer. Stop it only after the blend.
export function crossGemV4(mixer, from, toClip, seconds = 0.35) {
  const next = mixer.clipAction(toClip).reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
  from.crossFadeTo(next, seconds, false);
  return next;
}
