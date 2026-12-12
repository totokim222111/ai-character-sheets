// Three.js · Gemhwang v4 polished · floor corrections for the included UAL1 chair clips
// Compensates only pelvis Y (millimetres, +Y up). Keep the original scene's scale.
const liftMM = {
  UAL1_Sitting_Enter: [
    8.86669, 8.78408, 8.70028, 8.61531, 8.52915, 8.3031, 8.06791, 7.82361, 7.57026, 7.2453, 6.89985, 6.53406,
    6.14806, 5.74609, 5.31253, 4.84763, 4.35164, 3.90662, 3.42194, 2.89795, 2.33501, 1.86798, 1.35697, 0.80241,
    0.20469, -0.2501, -0.7492, -1.29222, -1.87881, -2.29972, -2.76283, -3.26786, -3.81452, -4.15846, -4.54111, -4.96227,
    -5.42176, -5.66948, -5.95389, -6.27488, -6.63232, -6.73557, -6.87632, -7.05442, -7.26974, -7.23937, -7.25653, -7.32095,
    -7.43236, -7.29894, -7.22679, -7.21533, -7.26396, -7.00332, -6.81235, -6.69011, -6.63564, -6.25721, -5.95275, -5.72092,
    -5.56033, -5.05226, -4.61876, -4.2581, -3.96853, -3.33057, -2.76571, -2.27195, -1.84726, -1.10222, -0.42803, 0.17744,
    0.71638, 1.5379, 2.29108, 2.97806, 3.601, 4.49225, 5.3181, 6.0805, 6.78141, 7.69866, 8.55412, 9.34945,
    10.08632, 11.08965, 12.03791, 12.93238, 13.77431, 14.87603, 15.93241, 16.94429, 17.91255, 19.02496, 20.10265, 21.14612,
    22.1559, 23.21104, 24.24256, 25.25069, 26.23567, 27.1768, 28.1047, 29.01943, 29.92103, 30.69516, 31.46395, 32.22732,
    32.98523, 33.52528, 34.0632, 34.59893, 35.13238, 35.2938, 35.45361, 35.6118, 35.76837, 35.81118, 35.85323, 35.89452,
    35.93505, 35.94309, 35.95074, 35.95798, 35.96481, 35.95503, 35.94508, 35.93495, 35.92464, 35.90366, 35.88263, 35.86158,
    35.84048, 35.81229, 35.78411, 35.75594, 35.72779, 35.69607, 35.66435, 35.63263, 35.60091, 35.56978, 35.53866, 35.50753,
    35.47641, 35.44855, 35.42069, 35.39283, 35.36498, 35.34393, 35.32288, 35.30183, 35.28078, 35.27197, 35.26316, 35.25435,
    35.24553,
  ],
  UAL1_Sitting_Idle_Loop: [
    35.24553, 35.24553,
  ],
  UAL1_Sitting_Exit: [
    35.24553, 35.12056, 34.99561, 34.8707, 34.74582, 34.40036, 34.05513, 33.71014, 33.3654, 32.84184, 32.31876, 31.7962,
    31.27419, 30.61835, 29.96321, 29.30885, 28.65532, 27.9182, 27.18123, 26.44451, 25.70813, 24.94827, 24.18738, 23.42557,
    22.66295, 21.94548, 21.22615, 20.50503, 19.78219, 19.17503, 18.56532, 17.95308, 17.33832, 16.91026, 16.47881, 16.04391,
    15.6055, 15.34672, 15.07822, 14.79981, 14.5113, 14.30733, 14.07453, 13.8124, 13.52046, 13.2713, 12.97268, 12.6237,
    12.22344, 11.83203, 11.37515, 10.85139, 10.25934, 9.64068, 8.94733, 8.1774, 7.329, 6.5974, 5.78573, 4.89167,
    3.91289, 3.23798, 2.47858, 1.63204, 0.69573, 0.1245, -0.53344, -1.28084, -2.12044, -2.55023, -3.06784, -3.67587,
    -4.37686, -4.66101, -5.03236, -5.49307, -6.04525, -6.16528, -6.36973, -6.66018, -7.03818, -7.01462, -7.06852, -7.20086,
    -7.4126, -7.27809, -7.20913, -7.2062, -7.26977, -6.97271, -6.73065, -6.54385, -6.41255, -5.91731, -5.47694, -5.09172,
    -4.76191, -4.11466, -3.52751, -3.00088, -2.53524, -1.81216, -1.15341, -0.55966, -0.03157, 0.71452, 1.39642, 2.01343,
    2.5648, 3.25739, 3.89405, 4.47415, 4.99707, 5.55412, 6.0719, 6.55006, 6.98823, 7.36151, 7.71602, 8.05164,
    8.36824, 8.4967, 8.6226, 8.74593, 8.86669,
  ],
};
const restHair = [0.1532089442, 0.0907895881, 0.968458433, -0.1742771749];
const liftHair = [0.1608867055, 0.1325616467, 0.9639481737, -0.1653686676];
const skirtDelta = [
  [4.13121e-05, 1.63295e-05, -0.0004980227, 6.4091e-06, 0.0009744377, 3.24821e-05],
  [-6.98306e-05, 1.69533e-05, -0.0004948093, 6.4091e-06, 0.0009744377, 3.24821e-05],
  [-0.0001827124, 1.67061e-05, -0.0004651205, 6.4091e-06, 0.0009744377, 3.24821e-05],
  [-0.000287749, 1.55132e-05, -0.0004086072, 6.4091e-06, 0.0009744377, 3.24821e-05],
  [-0.0003839729, 1.31919e-05, -0.0003199856, 6.4091e-06, 0.0009744377, 3.24821e-05],
  [-0.0003852556, 8.2734e-06, -0.0001721814, 5.4101e-06, 0.0008225474, 2.74189e-05],
  [-7.77407e-05, 8.801e-07, -1.10624e-05, 1.0066e-06, 0.0001530427, 5.1015e-06],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [7.44171e-05, -1.522e-07, -1.0118e-05, 9.627e-07, 0.0001463644, 4.8789e-06],
  [0.0003518423, 2.338e-06, -0.0001395611, 4.8519e-06, 0.0007376843, 2.45901e-05],
  [0.0004110676, 6.7821e-06, -0.0002845653, 6.4091e-06, 0.0009744377, 3.24821e-05],
  [0.0003372941, 1.00805e-05, -0.0003689594, 6.4091e-06, 0.0009744377, 3.24821e-05],
  [0.0002495325, 1.27956e-05, -0.0004330933, 6.4091e-06, 0.0009744377, 3.24821e-05],
  [0.000150151, 1.49025e-05, -0.0004766892, 6.4091e-06, 0.0009744377, 3.24821e-05],
];

// Make a new clip for each chair segment. The model and all original clips stay intact.
function grounded(THREE, src) {
  const curve = liftMM[src.name];
  const dst = src.clone();
  const track = dst.tracks.findIndex(t => t.name === 'J_Bip_C_Hips.position');
  if (!curve || track < 0) throw new Error('Expected Gem v4 polished chair animation');
  const reader = dst.tracks[track].createInterpolant();
  // Also retain the pelvis's own key times on the idle loop.
  const times = new Set(dst.tracks[track].times);
  for (let k = 0; k < curve.length; k++) times.add(Math.fround(k * src.duration / (curve.length - 1)));
  const grid = [...times].sort((u,v) => u-v), values = [];
  for (const t of grid) {
    const p = reader.evaluate(t);
    const phase = Math.min(curve.length-1, t / src.duration * (curve.length-1));
    const a = Math.floor(phase), b = Math.ceil(phase);
    const lift = curve[a] + (phase - a) * (curve[b] - curve[a]);
    values.push(p[0], p[1] + 0.001*lift, p[2]);
  }
  dst.tracks[track] = new THREE.VectorKeyframeTrack('J_Bip_C_Hips.position', grid, values);
  return dst;
}

// The original idle is relaxed by ~3.6° at the head. Ease into/out of this small
// difference instead of jumping 12.5 mm at a chair boundary. The source stays untouched.
function settle(THREE, chair, idle, tail) {
  const targets = new Map(idle.tracks.map(t => [t.name, t]));
  for (const dst of chair.tracks) {
    const src = targets.get(dst.name);
    if (!src || dst.name === 'J_Bip_C_Hips.position') continue;
    const w = dst.getValueSize();
    if (!(dst.name.endsWith('.quaternion') || dst.name.endsWith('.position'))) continue;
    const target = tail ? 0 : src.values.length-w, boundary = tail ? dst.values.length-w : 0;
    const delta = w === 4 ?
      new THREE.Quaternion().fromArray(src.values,target).multiply(
        new THREE.Quaternion().fromArray(dst.values,boundary).invert()).normalize() :
      [0,1,2].map(k => src.values[target+k] - dst.values[boundary+k]);
    for (let j = 0; j < dst.times.length; j++) {
      const d = tail ? chair.duration - dst.times[j] : dst.times[j];
      if (d > .24) continue;
      const z = Math.max(0, d/.24);
      const u = 1-z*z*(3-2*z), off = w*j;
      if (w === 4) {
        new THREE.Quaternion().slerp(delta,u).multiply(
          new THREE.Quaternion().fromArray(dst.values,off)).normalize().toArray(dst.values,off);
      } else {
        for (let k = 0; k < w; k++) dst.values[off+k] += u * delta[k];
      }
    }
  }
}

// Use the avatar GLB's animations for seats. Use gemhwang-v4-gait.glb for all other clips.
// Call this once when loading. The returned sample(seconds) is an absolute, seekable
// timeline: seat idle -> get up -> take two steps -> keep walking. It requires its own mixer.
export function gemV4ChairWalk(THREE, mixer, avatarClips, gaitClips, hold = 0) {
  if (!Number.isFinite(hold) || hold < 0) throw new Error('Expected nonnegative hold time');
  const clip = (set,name) => {
    const found = set.find(c => c.name === name);
    if (!found) throw new Error('Missing animation: ' + name);
    return found;
  };
  const [enter, seated, exit] = Object.keys(liftMM).map(n => grounded(THREE, clip(avatarClips, n)));
  settle(THREE, enter, seated, true);
  settle(THREE, exit, seated, false);
  for (const action of [enter, seated, exit]) chairClearance(THREE, action);
  const bridge = clip(gaitClips,'GemV4_ExitToWalk').clone();
  const walk = clip(gaitClips,'GemV4_Walk_Loop');
  chairHandClearance(THREE, [enter, seated, exit, bridge], walk);
  const startBridge = hold + exit.duration;
  const startWalk = startBridge + bridge.duration;
  let active;
  function sample(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) throw new Error('Expected nonnegative seconds');
    let c, t;
    if (seconds < hold) {
      c = seated;
      // End the hold on the authored exit pose, even if hold is not a whole loop.
      t = (hold - seconds) % c.duration;
      t = (c.duration - t) % c.duration;
    } else if (seconds < startBridge) {
      c = exit; t = seconds - hold;
    } else if (seconds < startWalk) {
      c = bridge; t = seconds - startBridge;
    } else {
      c = walk; t = (seconds - startWalk) % c.duration;
    }
    if (!active || active.getClip() !== c) {
      if (active) active.stop();
      active = mixer.clipAction(c).reset().setEffectiveWeight(1).play();
      active.paused = true;
    }
    active.time = t;
    mixer.update(0);
    return c.name;
  }
  function stop() { if (active) active.stop(); active = null; }
  return {enter, seated, exit, bridge, walk, startBridge, startWalk, sample, stop};
}

// In the chair clips, clear the right pigtail from the cuff and let only the front
// pleats lift 0.975 mm at rest, with brief extra clearance during transitions. Directions are in bind-local hip space.
function chairClearance(THREE, clip) {
  function ease(u) {
    u = Math.max(0,Math.min(1,u));
    return u*u*(3-2*u);
  }
  function weights(u) {
    if (clip.name.endsWith('Enter')) return [ease((u-.48)/.34),ease(u/.05) * (5 - 4*ease((u-.14)/.3)),ease((u-.15)/.5) * (1 + 1.05*(1 - ease((u-.88)/.065)))];
    if (clip.name.endsWith('Exit')) {
      const v = 1-ease((u-.61)/.33);
      return [1-ease((u-.585)/.36),v,v * (1+.75*ease(u/.12))];
    }
    return [1,1,1];
  }
  const ref = clip.tracks.find(t => t.name === 'J_Bip_C_Hips.quaternion');
  const move = [];
  for (const t of ref.times) {
    const [k] = weights(t/clip.duration);
    new THREE.Quaternion().fromArray(restHair).slerp(
      new THREE.Quaternion().fromArray(liftHair),k
    ).normalize().toArray(move,move.length);
  }
  clip.tracks.push(new THREE.QuaternionKeyframeTrack('J_Sec_Hair_R_1.quaternion', ref.times.slice(), move));
  for (const track of clip.tracks) {
    const m = /^J_Sec_Skirt_([0-9]+)_1[.]position$/.exec(track.name);
    if (!m) continue;
    const vec = skirtDelta[Number(m[1])];
    for (let i=0;i<track.times.length;i++) {
      const [,out,up] = weights(track.times[i]/clip.duration);
      for (let k=0;k<3;k++) track.values[3*i+k] += out*vec[k] + up*vec[k+3];
    }
  }
}

// Gem v4's native UAL1 finger fan puts the ring and little finger into
// each other. Temper only the affected joints on the cloned chair clips
// and the cloned bridge, using this pack's first walking hand as target.
// The same local operation at both sides of a join keeps it continuous.
function chairHandClearance(THREE, chairSequence, walk) {
  // When the left hand settles on the skirt the fingertips must open,
  // rather than press through the front pleats. Degrees in local YZX.
  const seatAngles = {
    Little1:[12.15,11,1.8], Little2:[-2.65,12,0], Little3:[-2,5,0],
    Ring1:[4,12,3.2], Ring2:[-.5,9,0], Ring3:[0,3,0]
  };
  const hand = new THREE.Quaternion(), ease = x => {
    x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x);
  };
  const target = new Map(walk.tracks.map(t => [t.name, t.values]));
  const q = new THREE.Quaternion(), b = new THREE.Quaternion();
  for (const clip of chairSequence) {
    for (const t of clip.tracks) {
      const m = /^J_Bip_[LR]_(Little[123]|Ring[123]|Thumb1)\.quaternion$/.exec(t.name);
      if (!m) continue;
      const ref = target.get(t.name);
      if (!ref) throw new Error('Missing reference joint: '+t.name);
      const weight = m[1] === 'Thumb1' ? 0.6 : (m[1].endsWith('1') ? 1.0 : 0.94);
      b.fromArray(ref).normalize();
      const seat = t.name.startsWith('J_Bip_L_') && seatAngles[m[1]];
      if (seat) hand.setFromEuler(new THREE.Euler(...[seat[2],seat[0],seat[1]].map(a=>a*Math.PI/180), 'YZX'));
      for (let i=0; i<t.values.length; i+=4) {
        q.fromArray(t.values,i).normalize().slerp(b,weight);
        if (seat) {
          const u = t.times[i/4]/clip.duration;
          const k = clip.name.endsWith('Enter') ? ease((u-.12)/.35)
            : clip.name.endsWith('Exit') ? 1-ease((u-.20)/.44)
            : clip.name.endsWith('Idle_Loop') ? 1 : 0;
          q.slerp(hand,k);
        }
        q.normalize().toArray(t.values,i);
      }
    }
  }
}
