function sleeveDriver(T, root, id) {
  if (id !== "claude" || root.getObjectByName("WorkoutTop")) return null;
  const get = (k) => root.getObjectByName(k), arms = [], saved = [];
  for (const side of ["L", "R"]) {
    const upper = get("J_Bip_" + side + "_UpperArm"), lower = get("J_Bip_" + side + "_LowerArm");
    const elbow = get("Finish_Elbow_" + side), fans = [1, 2, 3].map((i) => get("Fan_Arm_" + side + "_" + i));
    if (!upper || !lower || !fans.every((b) => b && b.parent === upper.parent)) continue;
    const inverse = upper.quaternion.clone().invert();
    const outward = new T.Vector3(side === "L" ? 1 : -1, 0, 0).applyQuaternion(root.getWorldQuaternion(new T.Quaternion())).applyQuaternion(upper.parent.getWorldQuaternion(new T.Quaternion()).invert());
    const guides = fans.map((b, i) => {
      saved.push([b.position, b.position.clone()], [b.quaternion, b.quaternion.clone()]);
      return { b, fraction: [0.81, 0.96, 1][i], clearance: [0.042, 0.022, 6e-3][i], offset: b.position.clone().sub(upper.position).applyQuaternion(inverse), rotation: inverse.clone().multiply(b.quaternion) };
    });
    if (elbow) saved.push([elbow.quaternion, elbow.quaternion.clone()]);
    arms.push({ upper, lower, elbow, guides, outward, bind: upper.quaternion.clone(), rot: new T.Quaternion(), rest: lower.quaternion.clone() });
  }
  if (!arms.length) return null;
  let active = false;
  function restore() {
    if (!active) return;
    for (const [slot, copy] of saved) slot.copy(copy);
    active = false;
  }
  function apply() {
    if (!active) for (const [slot, copy] of saved) copy.copy(slot);
    active = true;
    for (const { upper, lower, elbow, guides, outward, bind, rot, rest } of arms) {
      const spread = Math.min(1, bind.angleTo(upper.quaternion) / 0.68);
      for (const { b, offset, rotation, clearance, fraction } of guides) {
        rot.copy(bind).slerp(upper.quaternion, fraction);
        b.position.copy(offset).applyQuaternion(rot).add(upper.position).addScaledVector(outward, spread * clearance);
        b.quaternion.copy(rot).multiply(rotation);
      }
      if (elbow) elbow.quaternion.copy(rest).slerp(lower.quaternion, 0.5);
    }
  }
  return { apply, restore };
}


var clamp = (x) => Math.min(1, Math.max(0, x));
function armContact(T, root, chest, lookup, sides) {
  const fit = chest.userData.armFit;
  if (!fit) return null;
  const surfaces = [], points = fit.surface, rad = fit.radii, origin = fit.origin;
  root.traverse((o) => {
    const i = o.morphTargetDictionary?.ArmPress_L;
    if (i != null) surfaces.push({ o, i, old: new Float32Array(4) });
  });
  if (!surfaces.length) return null;
  const pose = [0, 1].map((i) => {
    const side = i ? "R" : "L";
    return {
      arm: lookup("UpperArm", side),
      elbow: lookup("LowerArm", side),
      hand: lookup("Hand", side),
      a: new T.Vector3(),
      b: new T.Vector3(),
      c: new T.Vector3(),
      side: 0,
      front: 0,
      s: 0,
      f: 0
    };
  });
  const base = new T.Vector3();
  const offset = (v, b, q, s) => v.setFromMatrixPosition(b.matrixWorld).sub(base).applyQuaternion(q).multiplyScalar(s);
  let checks = 0;
  function segment(k, a, b, r0, r1, sign, dy, dz) {
    const minZ = Math.min(a.z, b.z), maxZ = Math.max(a.z, b.z);
    const R = Math.max(r0, r1) + 4;
    if (maxZ + R < -10 || minZ - R > origin[2] + 127 || Math.min(a.x * sign, b.x * sign) > origin[0] + 93 + R || Math.max(a.y, b.y) < origin[1] - 80 - R || Math.min(a.y, b.y) > origin[1] + 80 + R) return;
    const x = a.x * sign, y = a.y, z = a.z, vx = (b.x - a.x) * sign, vy = b.y - a.y, vz = b.z - a.z;
    const invLength = 1 / (vx * vx + vy * vy + vz * vz + 1e-8);
    for (let i = 0; i < points.length; i++) {
      const sample = points[i], sx = sample[0], sy = sample[1] + dy, sz = sample[2] + dz;
      const t = clamp(((sx - x) * vx + (sy - y) * vy + (sz - z) * vz) * invLength);
      const dx = x + t * vx - sx, ey = y + t * vy - sy, ez = z + t * vz - sz;
      const d2 = dx * dx + ey * ey + ez * ez, r = r0 + (r1 - r0) * t + 3.3;
      if (d2 > r * r) continue;
      checks++;
      const gap = Math.sqrt(d2), overlap = r - gap;
      const ax = Math.max(0, dx), az = Math.max(0, ez);
      const dot = Math.sqrt(ax * ax + az * az);
      if (dot < 1.5) continue;
      const nx = ax / dot, nz = az / dot;
      const depth = overlap * overlap / (overlap + 1.3);
      const side = sample[3] * nx, front = sample[4] * nz;
      const denom = side * side + front * front + 9;
      k.s = Math.max(k.s, depth * side / denom);
      k.f = Math.max(k.f, depth * front / denom);
    }
  }
  function update(dt, scale, snap, gain) {
    base.setFromMatrixPosition(chest.matrixWorld);
    const inv = sides[0].probe.inv;
    const release = snap ? 0 : Math.exp(-dt * 21.5);
    checks = 0;
    for (let i = 0; i < 2; i++) {
      const k = pose[i], sign = i ? -1 : 1, factor = 1e3 / scale;
      offset(k.a, k.arm, inv, factor);
      offset(k.b, k.elbow, inv, factor);
      offset(k.c, k.hand, inv, factor);
      const dy = sides[i].low.y * 735, dz = sides[i].low.z * 740;
      k.s = 0;
      k.f = 0;
      segment(k, k.a, k.b, rad[0], rad[1], sign, dy, dz);
      segment(k, k.b, k.c, rad[1], rad[2], sign, dy, dz);
      const ns = clamp(k.s * gain), nf = clamp(k.f * gain);
      k.side = ns + Math.max(0, k.side - ns) * release;
      k.front = nf + Math.max(0, k.front - nf) * release;
      if (k.side < 1e-4) k.side = 0;
      if (k.front < 1e-4) k.front = 0;
    }
    for (let j = 0; j < surfaces.length; j++) {
      const e = surfaces[j], i = e.i, w = e.o.morphTargetInfluences;
      for (let a = 0; a < 4; a++) e.old[a] = w[i + a];
      w[i] = pose[0].side;
      w[i + 1] = pose[1].side;
      w[i + 2] = pose[0].front;
      w[i + 3] = pose[1].front;
    }
  }
  function restore() {
    for (let j = 0; j < surfaces.length; j++) {
      const e = surfaces[j], w = e.o.morphTargetInfluences;
      for (let k = 0; k < 4; k++) w[e.i + k] = e.old[k];
    }
  }
  function reset() {
    for (const k of pose) {
      k.side = k.front = k.s = k.f = 0;
    }
  }
  return { restore, reset, update, pose, count: points.length, checks: () => checks };
}


function longDress(T, root, hips) {
  const v = () => new T.Vector3(), q = () => new T.Quaternion(), find = (n) => root.getObjectByName(n);
  const feet = ["leftFoot", "rightFoot"].map(find), knees = ["leftLowerLeg", "rightLowerLeg"].map(find);
  const rows = [];
  for (let i = 0; i < 16; i++) {
    const name = i.toString().padStart(2, "0"), j = Math.min(i, 16 - i), a = i * Math.PI / 8;
    const bones = ["skirt" + name + "_1", "skirt" + name + "_2", "skirt" + name + "_3", "apron" + name, "petti" + name].map(find);
    if (!bones[0]) continue;
    const save = bones.map((b) => b && [b.position.clone(), b.quaternion.clone()]);
    rows.push({ j, a, bones, save });
  }
  const x = v().set(1, 0, 0), d = v(), u = v(), temp = q(), dir = v();
  let active = false;
  const clamp5 = (a) => Math.min(1, Math.max(0, a));
  return {
    restore() {
      if (active) for (const { bones, save } of rows) for (let k = 0; k < bones.length; k++) {
        const b = bones[k];
        if (b) {
          b.position.copy(save[k][0]);
          b.quaternion.copy(save[k][1]);
        }
      }
      active = false;
    },
    update() {
      if (!rows.length) return;
      const inv = root.matrixWorld.clone().invert(), at = (b) => v().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
      const hip = at(hips), K = knees.map(at), F = feet.map(at);
      const t = clamp5((0.785 - hip.y + Math.min(...F.map((o) => o.y))) / 0.374);
      const bend = clamp5((Math.min(...K.map((o) => o.z)) - hip.z - 0.075) / 0.117);
      if (t * bend < 1e-5) return;
      active = true;
      for (const { j, a, bones, save } of rows) {
        const p = t ** 0.74 * bend;
        const delta = clamp5((K[a > Math.PI ? 1 : 0].z - hip.z - 0.19) * 4);
        const front = [1, 1, 1, 0.74, 0.065, 0, 0, 0, 0][j];
        const contact = clamp5((t - 0.29) / 0.71) * bend;
        const tilt = [91, 94, 93, 71, 8, 2, 0, 0, 0][j] * p;
        const drop = [19, 22, 24, 20, 8, 0, 0, 0, 0][j] * p;
        const base = [3, 4, 7, 8, 2, 0, 0, 0, 0][j] * p;
        const fan = [0, 0, 2, 8, 24, 31, 32, 31, 29][j] * contact;
        dir.set(-Math.cos(a), 0, Math.sin(a));
        const rad = Math.PI / 180;
        for (let k = 0; k < bones.length; k++) {
          const b = bones[k];
          if (!b) continue;
          save[k][0].copy(b.position);
          save[k][1].copy(b.quaternion);
          const first = k === 0, upper = k === 1 || k === 3;
          const rot = first ? -tilt : upper ? tilt - drop : drop - base;
          const spread = fan * (first ? 0.62 : upper ? 0.46 : 0.21);
          b.quaternion.premultiply(temp.setFromAxisAngle(x, rot * rad)).premultiply(temp.setFromAxisAngle(dir, spread * rad));
          if (first) {
            b.position.y += 0.031 * front * p;
            b.position.z += 0.025 * front * p * (0.68 + delta * 0.48);
          }
        }
      }
    }
  };
}


var clamp2 = (x, a, b) => Math.max(a, Math.min(x, b));
var sat = (x) => clamp2(x, 0, 1);
var smooth = (a, b, x) => {
  const t = sat((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
var limit = (x, r) => x / Math.sqrt(1 + (x / r) ** 2);
var tau = Math.PI * 2;
var restScalar = () => ({ x: 0, v: 0 });
function spring(s, goal, force, freq, damping, dt) {
  const w = tau * freq;
  s.v += ((goal - s.x) * w * w + force) * dt;
  s.v /= 1 + 2 * w * damping * dt;
  s.x += s.v * dt;
}
function constrain(s, lo, hi) {
  if (s.x < lo) {
    s.x = lo;
    s.v = Math.max(0, s.v);
  }
  if (s.x > hi) {
    s.x = hi;
    s.v = Math.min(0, s.v);
  }
}
function createCharacterPhysics(T, root, options = {}) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
  const nodes = /* @__PURE__ */ new Map();
  root.traverse((o) => {
    if (o.name) nodes.set(o.name, o);
  });
  const find = (k) => nodes.get(k);
  function bone(k) {
    const b = find(k);
    if (!b) throw Error("Missing rig node: " + k);
    return b;
  }
  const hips = bone("J_Bip_C_Hips"), chest = bone("J_Bip_C_UpperChest"), head = bone("J_Bip_C_Head");
  const claude = !!find("Sway_Hair_B180_1"), gem = !!find("J_Sec_Hair_L_1");
  const jacketBone = find("Sway_Jacket_front_left_1");
  let jacket = false;
  if (jacketBone)
    root.traverse((o) => {
      if (!o.isSkinnedMesh || jacket) return;
      const ix = o.skeleton.bones.indexOf(jacketBone);
      if (ix < 0) return;
      const { skinIndex, skinWeight } = o.geometry.attributes;
      for (let j = 0; j < skinIndex.count && !jacket; j++)
        for (let c = 0; c < 4; c++)
          if (skinIndex.getComponent(j, c) === ix && skinWeight.getComponent(j, c) > 0) {
            jacket = true;
            break;
          }
    });
  const kind = claude ? "claude" : gem ? "gemhwang" : jacket ? "chatjip-jacket" : "chatjip-no-jacket";
  const settings = Object.assign(
    {
      jointFallback: true,
      hair: true,
      skirt: true,
      bust: true,
      jacket: true,
      air: 1,
      hairGain: 1,
      bustGain: 1,
      hemGain: 1,
      clearance: 0,
      teleport: 0.55
    },
    options
  );
  const wind = V(), temp = V(), tmp = V(), rot = Q(), inv = Q();
  const world = (b, v) => v.setFromMatrixPosition(b.matrixWorld);
  const readQ = (b, q) => q.setFromRotationMatrix(mat.extractRotation(b.matrixWorld));
  const mat = new T.Matrix4();
  root.updateWorldMatrix(true, true);
  let scale = root.getWorldScale(V()).x;
  if (!(scale > 1e-6)) throw Error("Use positive uniform scale");
  const initialRoot = root.getWorldQuaternion(Q()).invert();
  const refQ = (b) => Q().multiplyQuaternions(initialRoot, readQ(b, Q()));
  function ref(b) {
    return { b, position: V(), q: Q(), inverse: Q(), bindInv: refQ(b).invert() };
  }
  const H = ref(hips), C = ref(chest), D = ref(head);
  function sample(f) {
    world(f.b, f.position);
    readQ(f.b, f.q).multiply(f.bindInv);
    f.inverse.copy(f.q).invert();
  }
  for (const f of [H, C, D]) sample(f);
  function local(f, p, out) {
    return out.subVectors(p, f.position).multiplyScalar(1 / scale).applyQuaternion(f.inverse);
  }
  function from(f, p, out) {
    return out.copy(p).applyQuaternion(f.q).multiplyScalar(scale).add(f.position);
  }
  function rel(f, b) {
    return local(f, world(b, V()), V());
  }
  function write(a, position, q) {
    const b = a.b, par = b.parent;
    readQ(par, inv).invert();
    b.position.subVectors(position, world(par, tmp)).multiplyScalar(1 / scale).applyQuaternion(inv);
    b.quaternion.multiplyQuaternions(inv, q).normalize();
    b.updateWorldMatrix(false, false);
  }
  const owned = [], morphs = [];
  function own(name, part) {
    const b = bone(name);
    const a = {
      b,
      part,
      p: b.position.clone(),
      q: b.quaternion.clone(),
      bind: refQ(b),
      saveP: V(),
      saveQ: Q()
    };
    owned.push(a);
    return a;
  }
  function trackMorph(o, name, index) {
    const i = o.morphTargetDictionary?.[name];
    if (i !== void 0) morphs.push({ o, i, index, old: 0 });
  }
  const keys = ["Pleat_front_L", "Pleat_front_R", "Pleat_back_L", "Pleat_back_R"];
  root.traverse((o) => {
    if (!o.morphTargetDictionary || o.morphTargetDictionary.Pleat_front_L === void 0) return;
    keys.forEach((key, j) => trackMorph(o, key, j));
    if (claude) trackMorph(o, "waistOut", -2);
    for (const name of ["FabricDrape_Native", "FabricDrape_UAL"]) trackMorph(o, name, -1);
  });
  let applied = false, fresh = true, oldScale = scale, frame = 0;
  const lastPos = V(), lastQ = Q(), oldSwitches = {};
  function restore() {
    if (!applied) return;
    for (const a of owned) {
      a.b.position.copy(a.saveP);
      a.b.quaternion.copy(a.saveQ);
    }
    for (const a of morphs) a.o.morphTargetInfluences[a.i] = a.old;
    applied = false;
  }
  function reset() {
    restore();
    fresh = true;
    frame = 0;
  }
  function save() {
    for (const a of owned) {
      a.saveP.copy(a.b.position);
      a.saveQ.copy(a.b.quaternion);
      if (settings[a.part]) {
        a.b.position.copy(a.p);
        a.b.quaternion.copy(a.q);
      }
    }
    for (const a of morphs) a.old = a.o.morphTargetInfluences[a.i];
    applied = true;
  }
  const helpers = [];
  for (const side of ["L", "R"]) {
    for (const part of ["UpperLeg", "LowerLeg", "LowerArm"]) {
      const src = bone("J_Bip_" + side + "_" + part);
      for (const fraction of part === "LowerArm" ? [0.5] : [0.5, 0.75]) {
        const name = part === "LowerArm" ? "Finish_Elbow_" + side : "J_Adj_" + side + "_" + part + "Fan" + fraction * 100;
        if (find(name)) helpers.push({ a: own(name, "helper"), src, fraction });
      }
    }
    const upper2 = bone("J_Bip_" + side + "_UpperArm");
    for (const [suffix, fraction] of [["33", 2 / 3], ["67", 1 / 3]]) {
      const name = "J_Adj_" + side + "_UpperArmFan" + suffix;
      if (find(name)) helpers.push({ a: own(name, "helper"), src: upper2, fraction, rest: upper2.quaternion.clone() });
    }
  }
  function supportJoints() {
    for (const { a, src, fraction, rest } of helpers) {
      if (Math.abs(a.b.quaternion.dot(a.q)) > 1 - 1e-8) {
        if (rest) {
          rot.copy(src.quaternion).invert().multiply(rest);
          a.b.quaternion.identity().slerp(rot, fraction).multiply(a.q).normalize();
        } else a.b.quaternion.copy(a.q).slerp(src.quaternion, fraction).normalize();
      }
    }
  }
  const sensors = [];
  function sensor2(f, offset) {
    const s = { f, offset, now: V(), last: V(), vel: V(), acc: V(), delta: V(), local: V() };
    sensors.push(s);
    return s;
  }
  function sense(s, dt, snap) {
    from(s.f, s.offset, s.now);
    if (snap) {
      s.vel.setScalar(0);
      s.acc.setScalar(0);
    } else if (dt > 0) {
      const v = s.delta.subVectors(s.now, s.last).multiplyScalar(1 / (scale * dt)).clampLength(0, 14);
      temp.subVectors(v, s.vel).multiplyScalar(1 / dt).clampLength(0, 140);
      s.acc.lerp(temp, 1 - Math.exp(-42 * dt));
      s.vel.copy(v);
    }
    s.last.copy(s.now);
    s.local.copy(s.acc).applyQuaternion(s.f.inverse);
  }
  const pelvis = sensor2(H, V(0, -0.105, 0)), sternum = sensor2(C, V(0, 0, 0.096));
  const torso = [], cloth = [], legs = [], arms = [];
  const load = V();
  const supportHz = claude ? 5.45 : jacket ? 5.25 : gem ? 4.96 : 4.75;
  const settleHz = claude ? 4.15 : jacket ? 4.02 : gem ? 3.83 : 3.65;
  const damping = claude ? 0.53 : jacket ? 0.5 : gem ? 0.46 : 0.42;
  const amplitude2 = claude ? 0.014 : jacket ? 0.0155 : gem ? 0.017 : 0.019;
  const compliance = claude ? 0.72 : jacket ? 0.77 : gem ? 0.81 : 0.86;
  for (const [side, sign] of [
    ["L", 1],
    ["R", -1]
  ]) {
    const key = "J_Sec_" + side + "_Bust", main = own(key + "1", "bust");
    const follow2 = find(key + "2") ? own(key + "2", "bust") : null;
    torso.push({
      main,
      follow: follow2,
      sign,
      s: sensor2(C, V(sign * 0.061, gem ? -0.034 : -0.012, gem ? 0.119 : 0.098)),
      x: restScalar(),
      y: restScalar(),
      z: restScalar(),
      bend: restScalar(),
      tip: restScalar(),
      side: restScalar(),
      depth: restScalar()
    });
    const limb = (name) => bone("J_Bip_" + side + "_" + name);
    legs.push({ top: limb("UpperLeg"), knee: limb("LowerLeg"), u: V(), v: V(), dir: V(), sign });
    arms.push({ top: limb("UpperArm"), mid: limb("LowerArm"), end: limb("Hand"), u: V(), v: V(), w: V() });
    if (jacket) {
      const suffix = sign > 0 ? "left" : "right";
      for (const [name, gain] of [
        ["front_" + suffix + "_1", 0.4],
        ["front_" + suffix + "_2", 0.6],
        ["back_" + suffix + "_1", 0.82],
        ["edge_" + suffix + "_1", 0.58]
      ]) {
        const key2 = "Sway_Jacket_" + name;
        if (find(key2))
          cloth.push({
            a: own(key2, "jacket"),
            leg: legs[legs.length - 1],
            gain,
            back: name.startsWith("back"),
            side: name.startsWith("edge"),
            s: restScalar()
          });
      }
    }
  }
  function softTissue(dt, snap) {
    for (const b of torso) {
      const a = b.s.local, c = sternum.local;
      if (snap) {
        for (const s of [b.x, b.y, b.z, b.bend, b.tip, b.side, b.depth]) s.x = s.v = 0;
      }
      const ay = 0.54 * c.y + 0.46 * a.y - load.y;
      const az = 0.54 * c.z + 0.46 * a.z - load.z;
      const ax = a.x - load.x;
      const drive = -compliance * (ay + 0.1 * az);
      spring(b.x, 0, -0.36 * ax, supportHz + 0.7, 0.8, dt);
      spring(b.y, 0, drive, supportHz, 0.72, dt);
      spring(b.z, 0, -0.39 * az + 0.08 * ay, supportHz + 0.6, 0.77, dt);
      spring(b.tip, 1.46 * b.y.x, 0.34 * drive, settleHz, damping, dt);
      spring(b.side, 1.24 * b.x.x, -0.105 * ax, settleHz + 0.72, 0.64, dt);
      spring(b.depth, 1.23 * b.z.x - 0.13 * b.tip.x, -0.15 * az, settleHz + 0.65, 0.64, dt);
      spring(b.bend, b.tip.x * 2.5, 0, 9, 0.86, dt);
    }
  }
  const euler = new T.Euler();
  const lower = V(), upper = V();
  function writeTorso() {
    const gain = clamp2(settings.bustGain, 0, 1.6);
    for (const b of torso) {
      const a = b.main;
      const y = b.tip.x * gain;
      lower.set(
        limit(b.side.x * gain, 65e-4),
        limit(y, y < 0 ? amplitude2 : 0.87 * amplitude2),
        limit(b.depth.x * gain, 75e-4)
      );
      upper.set(
        limit(b.x.x * gain, 4e-3),
        limit(b.y.x * gain, amplitude2 * 0.52),
        limit(b.z.x * gain, 45e-4)
      );
      if (!b.follow) upper.lerp(lower, 0.72);
      a.b.position.copy(a.p).add(temp.copy(upper).applyQuaternion(C.bindInv));
      euler.set(-limit(b.bend.x * gain, 0.042), upper.x * 2.4, b.sign * upper.y * 0.68);
      rot.setFromEuler(euler);
      a.b.quaternion.copy(C.bindInv).multiply(rot).multiply(a.bind);
      a.b.updateWorldMatrix(false, false);
      if (b.follow) {
        temp.subVectors(lower, upper).applyQuaternion(C.q).applyQuaternion(readQ(a.b, inv).invert());
        b.follow.b.position.copy(b.follow.p).add(temp);
      }
    }
  }
  function coat(dt, snap) {
    for (const c of cloth) {
      const l = c.leg;
      const lift = smooth(0.035, 0.355, l.v.z - l.u.z);
      if (snap) c.s.x = c.s.v = 0;
      spring(c.s, 0, -pelvis.local.z * 0.56 + 0.5 * airH.z, 3.7, 0.65, dt);
      const swing2 = limit(c.s.x, 0.012);
      const direction = c.back ? -1 : 1;
      temp.set(
        l.sign * (6e-3 * lift + 0.32 * Math.abs(swing2)),
        (c.back ? 6e-3 : 0.038) * lift + Math.abs(swing2) * 0.35,
        direction * (c.side ? 6e-3 : 0.017) * lift + swing2
      ).multiplyScalar(c.gain);
      temp.applyQuaternion(H.q).applyQuaternion(readQ(c.a.b.parent, inv).invert());
      c.a.b.position.copy(c.a.p).add(temp);
    }
  }
  const hair = [];
  const neck = bone("J_Bip_C_Neck");
  const headAt = V(), neckAt = V(), chestAt = V(), backAt = V(), lowAt = V();
  function lock(names, f, style) {
    const roots = names.filter(find).map((name) => own(name, "hair"));
    if (!roots.length) return;
    const bob = style === "bob", short = style === "fringe", front = style === "front";
    const pts = roots.map((a) => rel(f, a.b));
    if (bob || short || style === "tail")
      pts.push(
        pts[pts.length - 1].clone().add(V(0, bob ? -0.132 : short ? -0.042 : -0.065, bob ? -0.012 : 0))
      );
    const parts2 = [];
    for (let j = 0; j < pts.length; j++) {
      const rest = pts[j], delta = j ? rest.clone().sub(pts[j - 1]) : V();
      parts2.push({
        a: roots[j],
        p: V(),
        rest,
        delta,
        length: delta.length(),
        sensor: sensor2(f, rest),
        offset: V(),
        vel: V(),
        travel: V(),
        anchor: V(),
        dir: V(),
        target: V()
      });
    }
    const baseHz = bob ? 4.5 : short ? 6.1 : front ? 4.45 : style === "tail" ? 3.9 : 3.4;
    const range = bob ? 0.027 : short ? 8e-3 : front ? 0.031 : style === "tail" ? 0.072 : 0.154;
    hair.push({ f, parts: parts2, bob, short, front, baseHz, range, gravity: V(), air: V(), turn: V(), bend: Q() });
  }
  if (claude) {
    for (const id of ["B180", "L152", "R152", "L124", "R124", "L96", "R96", "L42", "R42"]) {
      lock(
        [1, 2, 3, 4, "end"].map((i) => "Sway_Hair_" + id + "_" + i),
        C,
        id.endsWith("42") ? "front" : "back"
      );
    }
  } else if (gem) {
    for (const s of ["L", "R"]) {
      lock(
        [1, 2, 3, 4].map((i) => "J_Sec_Hair_" + s + "_" + i),
        D,
        "tail"
      );
      lock(
        [1, 2, 3].map((i) => "J_Sec_Side_" + s + "_" + i),
        D,
        "fringe"
      );
    }
    for (const s of ["L", "C", "R"])
      lock(
        [1, 2].map((i) => "J_Sec_Bang_" + s + "_" + i),
        D,
        "fringe"
      );
  } else for (const id of ["L", "R", "Back"]) lock(["Finish_Bob_" + id], D, "bob");
  const seg = V(), sep = V();
  function outside(p, a, b, r) {
    seg.subVectors(b, a);
    sep.subVectors(p, a);
    sep.addScaledVector(seg, -sat(sep.dot(seg) / Math.max(1e-10, seg.lengthSq())));
    const len = sep.length(), radius = r * scale;
    if (len < radius && len > 1e-7) p.addScaledVector(sep, radius / len - 1);
  }
  const turn = Q(), swing = Q(), follow = Q(), current = V();
  function hairForces(dt, snap) {
    for (const g of hair) {
      const f = g.f, parts2 = g.parts;
      if (f === C) {
        follow.copy(C.inverse).multiply(D.q);
        g.bend.identity().slerp(follow, g.front ? 0.22 : 0.31);
      } else g.bend.identity();
      g.air.copy(wind).applyQuaternion(f.inverse).multiplyScalar(settings.air);
      g.gravity.set(0, -9.81, 0).applyQuaternion(f.inverse);
      g.gravity.y += 9.81;
      for (let j = 0; j < parts2.length; j++) {
        const b = parts2[j], r = j / (parts2.length - 1);
        const stiff = tau * (g.baseHz - (g.short ? 0.5 : 1.05) * r);
        const prev = parts2[j - 1], s = b.sensor;
        if (snap) {
          b.offset.setScalar(0);
          b.vel.setScalar(0);
        }
        if (f === C) {
          g.turn.subVectors(b.rest, parts2[0].rest).applyQuaternion(g.bend).sub(b.rest).add(parts2[0].rest);
          g.turn.clampLength(0, g.front ? 0.013 : 0.057);
        } else g.turn.setScalar(0);
        if (j) {
          const force = b.travel.copy(s.local).multiplyScalar(-(0.38 + 0.44 * r));
          force.addScaledVector(g.gravity, 0.78).addScaledVector(g.air, (g.short ? 0.42 : 1.8) * r);
          force.multiplyScalar(clamp2(settings.hairGain, 0, 1.8));
          force.addScaledVector(b.offset, -stiff * stiff).addScaledVector(prev.offset, stiff * stiff * 0.48);
          b.vel.addScaledVector(force, dt).multiplyScalar(1 / (1 + dt * stiff * (g.short ? 1.45 : 1.03)));
          b.offset.addScaledVector(b.vel, dt).clampLength(0, g.range * (0.14 + 0.86 * r));
        }
        b.anchor.copy(b.rest).add(g.turn).add(b.offset);
        from(f, b.anchor, b.p);
        if (!prev) continue;
        const len = b.length * scale;
        if (len < 1e-6) continue;
        for (let rep = 0; rep < 3; rep++) {
          b.dir.subVectors(b.p, prev.p).normalize();
          b.p.copy(prev.p).addScaledVector(b.dir, len);
          if (g.short || g.bob) continue;
          if (f === D) outside(b.p, headAt, neckAt, 0.107);
          outside(b.p, neckAt, chestAt, g.front ? 0.1 : 0.117);
          outside(b.p, chestAt, backAt, g.front ? 0.138 : 0.151);
          outside(b.p, backAt, lowAt, 0.148);
          for (const arm of arms) {
            outside(b.p, arm.u, arm.v, g.front ? 0.064 : 0.079);
            outside(b.p, arm.v, arm.w, 0.062);
          }
        }
        b.dir.subVectors(b.p, prev.p).normalize();
        b.p.copy(prev.p).addScaledVector(b.dir, len);
        local(f, b.p, current).sub(b.rest).sub(g.turn);
        if (dt > 0 && !snap)
          b.vel.addScaledVector(temp.subVectors(current, b.offset), 0.42 / dt).clampLength(0, 3.5);
        b.offset.copy(current).clampLength(0, g.range * (0.2 + 0.95 * r));
      }
    }
  }
  function writeHair() {
    for (const g of hair) {
      const rows = g.parts, f = g.f;
      swing.identity();
      for (let j = 0; j < rows.length; j++) {
        const b = rows[j], child = rows[j + 1];
        if (!b.a) continue;
        if (child && child.length > 1e-6) {
          temp.copy(child.delta).normalize().applyQuaternion(f.q);
          current.subVectors(child.p, b.p).normalize();
          swing.setFromUnitVectors(temp, current);
          const mx = g.short ? 0.135 : g.bob ? 0.21 : g.front ? 0.36 : 0.65;
          const angle = 2 * Math.acos(clamp2(swing.w, -1, 1));
          if (angle > mx) swing.slerp(turn.identity(), 1 - mx / angle);
        }
        rot.copy(swing).multiply(f.q).multiply(b.a.bind);
        write(b.a, b.p, rot);
      }
    }
  }
  const rings = [[], [], [], []], panels = [], pleats = keys.map(restScalar);
  const airH = V(), gravity = V(), wave = new Float64Array(96);
  if (find("J_Sec_Skirt_00_1")) {
    for (let i = 0; i < 24; i++) {
      const title = String(i).padStart(2, "0");
      const cells = [];
      for (let j = 0; j < 4; j++) {
        const a = own("J_Sec_Skirt_" + title + "_" + (j + 1), "skirt"), p = rel(H, a.b);
        const cell = { a, p, j, s: restScalar(), floor: 0, angle: 0, point: V(), pos: V(), bindDir: V() };
        rings[j].push(cell);
        cells.push(cell);
      }
      const hem = "Hem_" + title;
      if (find(hem)) own(hem, "skirt");
      const low = cells[3].p, high = cells[0].p;
      const e = V(low.x * 0.64, 0, (low.z - 9e-3) * 1.23).normalize();
      const side = V(-e.z, 0, e.x);
      const pivot = V(high.x - e.x * 0.029, high.y + 0.071, high.z - e.z * 0.029);
      for (const b of cells) {
        b.height = pivot.y - b.p.y;
        b.lever = temp.subVectors(b.p, pivot).dot(e);
        b.bindDir.subVectors(cells[Math.min(b.j + 1, 3)].p, cells[Math.max(b.j - 1, 0)].p).normalize();
      }
      panels.push({ cells, e, side, pivot, i, twist: restScalar() });
    }
  }
  function place(panel, b, phi, out) {
    const co = Math.cos(phi), si = Math.sin(phi);
    const radial = b.height * si + b.lever * (co - 1);
    out.copy(b.p).addScaledVector(panel.e, radial);
    out.y += b.height * (1 - co) + b.lever * si;
    return out;
  }
  function legPlane(l) {
    local(H, world(l.top, temp), l.u);
    local(H, world(l.knee, temp), l.v);
    l.dir.subVectors(l.v, l.u);
    l.len = Math.max(0.05, l.dir.length());
    l.dir.multiplyScalar(1 / l.len);
    l.h = Math.hypot(l.dir.x, l.dir.z);
    l.x = l.dir.x / (l.h || 1);
    l.z = l.dir.z / (l.h || 1);
    l.c = -l.dir.y;
  }
  function gap(p, l) {
    const x = p.x - l.u.x, y = p.y - l.u.y, z = p.z - l.u.z;
    const along = x * l.x + z * l.z;
    const axial = l.h * along - l.c * y;
    const lateral = x * l.z - z * l.x;
    const radius = (gem ? 0.119 : 0.132) - (gem ? 0.029 : 0.023) * sat(axial / l.len) + clamp2(settings.clearance, -8e-3, 0.025);
    const height = l.h * y + l.c * along;
    const edge = Math.max(0, -axial, axial - l.len);
    const d = Math.hypot(lateral, edge);
    if (height >= 0) return Math.hypot(d, height) - radius;
    return d - radius + height * smooth(radius + 0.078, radius - 0.026, d);
  }
  const probe = V();
  function barrier(b, col, l) {
    const align = col.e.x * l.x + col.e.z * l.z;
    if (l.h < 0.035 || align < 0.03) return 0;
    if (gap(b.p, l) >= 0) return 0;
    let lo = 0, hi = 1.66;
    for (let j = 0; j < 8; j++) {
      const x = (lo + hi) * 0.5;
      if (gap(place(col, b, x, probe), l) < 0) lo = x;
      else hi = x;
    }
    return hi * smooth(0.03, 0.51, align) * smooth(0.025, 0.51, l.h);
  }
  function support() {
    for (const col of panels) {
      let peak = 0;
      for (const b of col.cells) {
        b.floor = Math.max(barrier(b, col, legs[0]), barrier(b, col, legs[1]));
        if (b.j === 0) b.floor *= 0.22 + 0.78 * smooth(0.59, 0.98, Math.max(legs[0].h, legs[1].h));
        peak = Math.max(peak, b.floor);
      }
      for (const b of col.cells) b.floor = Math.max(b.floor, peak * (0.4 + 0.155 * b.j));
    }
    for (let k = 0; k < 5; k++) {
      for (const b of rings)
        for (let i = 0; i < 24; i++) {
          const a = b[i], L = b[(i + 23) % 24], R = b[(i + 1) % 24];
          const x = Math.max(L.floor, R.floor);
          a.floor = Math.max(a.floor, x - (0.16 + 0.035 * a.j));
        }
    }
    for (const col of panels) {
      const e = col.e;
      col.acc = pelvis.local.dot(e);
      col.flow = airH.dot(e);
      col.gravity = gravity.dot(e);
      col.shear = airH.dot(col.side) - pelvis.local.dot(col.side) * 0.36;
    }
  }
  function solveSkirt(dt, snap) {
    const softness = gem ? 1.09 : 0.95, gain = clamp2(settings.hemGain, 0, 1.75);
    for (const col of panels) {
      const i = col.i;
      if (snap) col.twist.x = col.twist.v = 0;
      spring(col.twist, 0, col.shear * 0.8, gem ? 3.05 : 3.65, 0.61, dt);
      constrain(col.twist, -0.022, 0.022);
      for (const b of col.cells) {
        const j = b.j, r = (j + 1) * 0.25, ring = rings[j];
        if (snap) {
          b.s.x = b.floor;
          b.s.v = 0;
        }
        const left = ring[(i + 23) % 24], right = ring[(i + 1) % 24];
        const down = col.cells[Math.min(j + 1, 3)], above = col.cells[Math.max(j - 1, 0)];
        const bend = left.s.x + right.s.x - 2 * b.s.x;
        const seam = above.s.x + down.s.x - 2 * b.s.x;
        const impulse = (col.gravity * 0.67 - col.acc * 0.64 + col.flow * 1.65 + 0.3 * pelvis.local.y) * r * r;
        wave[j * 24 + i] = bend * 192 + seam * 230 + gain * impulse / Math.max(0.13, b.height);
      }
    }
    for (const col of panels)
      for (const b of col.cells) {
        const j = b.j, r = (j + 1) * 0.25;
        const hz = (5.3 - 0.75 * j) / softness;
        const tension = Math.max(0, b.floor - 0.026);
        const prev = b.s.x;
        spring(b.s, tension, wave[j * 24 + col.i], hz, 0.63 - 0.075 * j, dt);
        if (b.s.x < b.floor && dt > 0) {
          b.s.v = Math.max(b.s.v, Math.min(4.7, Math.max(0, (b.floor - prev) / dt) * r * 0.6));
          b.s.x = b.floor;
        }
        constrain(b.s, b.floor > 0 ? b.floor : -0.047 * r, 1.74);
        b.s.v = clamp2(b.s.v, -9, 9);
        b.angle = b.s.x;
      }
    for (let i = 0; i < 4; i++) {
      const l = legs[i % 2], sign = i < 2 ? 1 : -1;
      let localPress = 0;
      for (const col of panels) {
        const d = col.cells[3];
        const x = smooth(-0.05, 0.12, d.p.x * l.sign) * smooth(-0.02, 0.14, d.p.z * sign);
        localPress = Math.max(localPress, (d.floor * 0.95 + Math.abs(d.s.v) * 0.061) * x);
      }
      const s = pleats[i], target = sat(localPress + 0.18 * Math.max(0, l.dir.z * sign));
      if (snap) {
        s.x = target;
        s.v = 0;
      }
      spring(s, target, 0, 5.2, 0.6, dt);
      constrain(s, 0, 1);
    }
  }
  const aim = V();
  function writeSkirt() {
    for (const col of panels) {
      const cells = col.cells;
      for (const b of cells) {
        const r = (b.j + 1) * 0.25;
        const ring = rings[b.j];
        const adj = ring[(col.i + 1) % 24].angle + ring[(col.i + 23) % 24].angle;
        const a = Math.max(b.floor, b.angle * 0.61 + adj * 0.195);
        place(col, b, a, b.pos);
        b.pos.addScaledVector(col.side, col.twist.x * r * r * (1 - 0.64 * sat(b.floor)));
        from(H, b.pos, b.point);
      }
      for (const b of cells) {
        const n = b.j;
        aim.subVectors(cells[Math.min(n + 1, 3)].pos, cells[Math.max(n - 1, 0)].pos).normalize();
        swing.setFromUnitVectors(b.bindDir, aim);
        rot.copy(H.q).multiply(swing).multiply(b.a.bind);
        write(b.a, b.point, rot);
      }
    }
    for (const m of morphs)
      m.o.morphTargetInfluences[m.i] = m.index === -2 ? m.old + Math.max(0, 1 - m.old) * 0.34 : m.index < 0 ? 0 : pleats[m.index].x;
  }
  const parts = ["hair", "bust", "skirt", "jacket"];
  function update(dt, windVelocity) {
    if (!(Number.isFinite(dt) && dt >= 0)) throw Error("dt must be elapsed seconds");
    if (applied) throw Error("Call physics.restore() before mixer/IK, then physics.update(dt)");
    if (windVelocity) wind.copy(windVelocity);
    save();
    if (settings.jointFallback) supportJoints();
    root.updateWorldMatrix(true, true);
    scale = temp.setFromMatrixScale(root.matrixWorld).x;
    if (!Number.isFinite(scale) || scale < 1e-6) {
      restore();
      fresh = true;
      return;
    }
    for (const f of [H, C, D]) sample(f);
    let snap = fresh || dt > 0.125 || lastPos.distanceTo(H.position) > settings.teleport * scale || lastQ.angleTo(H.q) > 1.7 || Math.abs(scale / oldScale - 1) > 0.05;
    for (const p of parts) {
      if (oldSwitches[p] !== settings[p]) snap = true;
      oldSwitches[p] = settings[p];
    }
    lastPos.copy(H.position);
    lastQ.copy(H.q);
    oldScale = scale;
    fresh = false;
    const elapsed = snap ? 0 : dt;
    for (const s of sensors) sense(s, elapsed, snap);
    world(head, headAt);
    world(neck, neckAt);
    world(chest, chestAt);
    from(C, temp.set(0, -0.135, -0.021), backAt);
    from(H, temp.set(0, 0.032, -0.015), lowAt);
    for (const l of legs) legPlane(l);
    for (const a of arms) {
      world(a.top, a.u);
      world(a.mid, a.v);
      world(a.end, a.w);
    }
    airH.copy(wind).applyQuaternion(H.inverse).multiplyScalar(settings.air);
    gravity.set(0, -9.81, 0).applyQuaternion(H.inverse);
    load.set(0, -9.81, 0).applyQuaternion(C.inverse);
    load.y += 9.81;
    load.clampLength(0, 9.81);
    if (settings.skirt && panels.length) support();
    const steps = Math.max(1, Math.ceil(elapsed * 120 - 1e-6)), h = elapsed / steps;
    for (let j = 0; j < steps; j++) {
      if (settings.bust) softTissue(h, snap);
      if (settings.hair) hairForces(h, snap);
      if (settings.jacket && jacket) coat(h, snap);
      if (settings.skirt && panels.length) solveSkirt(h, snap);
    }
    if (settings.bust) writeTorso();
    if (settings.hair) writeHair();
    if (settings.skirt && panels.length) {
      writeSkirt();
      if (settings.authoredSeat) {
        const mix = 0.84 * smooth(0.51, 0.88, Math.min(legs[0].dir.z, legs[1].dir.z));
        if (mix > 0) {
          for (const a of owned) if (a.part === "skirt") {
            a.b.position.lerp(a.saveP, mix);
            a.b.quaternion.slerp(a.saveQ, mix);
          }
          for (const m of morphs) {
            const v = m.o.morphTargetInfluences;
            v[m.i] += mix * (m.old - v[m.i]);
          }
        }
      }
    }
    root.updateMatrixWorld(true);
    frame++;
  }
  function dispose() {
    reset();
    root.updateMatrixWorld(true);
  }
  return {
    kind,
    settings,
    wind,
    restore,
    reset,
    update,
    dispose,
    get frame() {
      return frame;
    },
    counts: { hair: hair.length, skirt: panels.length * 4, bust: torso.length, jacket: cloth.length }
  };
}


function createDeepseekPhysics(T, root, spec) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), TAU3 = Math.PI * 2, nodes = {}, rows = [], groups = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.isBone) nodes[o.name] = o;
  });
  const inv = root.matrixWorld.clone().invert(), at = (b) => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv), rr0 = root.getWorldQuaternion(Q()).invert();
  for (const [n, r] of Object.entries(spec)) {
    const b = nodes[n];
    if (!b) continue;
    const [hz, zeta, air, kind, depth, base, ...tip] = r, len = Math.hypot(...tip), L = LIM[kind], k = kind + depth, dir = V(...tip).normalize();
    const rest = dir.clone().applyQuaternion(b.getWorldQuaternion(Q()).premultiply(rr0)).multiplyScalar(len).add(at(b));
    const o = { b, n, w: TAU3 * hz, zeta, air, kind, depth, base, len, dir, rest, d: V(), v: V(), q: Q(), spin: Q(), p0: V(), pa: V(), u: V(), tip: V(), bd: V(), bv: V(), ba: V(), ph: /^(skirt|petti|apron)/.test(n) ? +n.slice(5, 7) / 16 : kind === "hair" ? 0.55 * rest.x : (n.charCodeAt(n.length - 3) * 7 + n.charCodeAt(4) * 13) % 97 / 97, side: /L(_\d)?$/.test(n) ? 1 : -1, hi: len * (Array.isArray(L[0]) ? L[0][depth] : L[0]), lo: L[1] === void 0 ? Infinity : len * L[1], cloth: CLOTH[kind] || 0, nw: 0, of: V() };
    rows.push(o);
    let g = groups[groups.length - 1];
    if (!g || g.k !== k) groups.push(g = { k, kind, depth, rows: [], links: [] });
    g.rows.push(o);
  }
  for (const g of groups) {
    const R = g.rows, n = R.length, add = (i, j, ...a2) => {
      g.links.push([R[i], R[j], Math.max(R[i].rest.distanceTo(R[j].rest), 0.02), ...a2]);
      R[i].nw += a2[3];
      R[j].nw += a2[3];
    };
    if ((g.kind === "skirt" || g.kind === "petti") && n === 16) for (let i = 0; i < 16; i++) add(i, (i + 1) % 16, 0.78, [1.1, 1.2, 1.32][g.kind === "petti" ? 2 : g.depth], 0.5, 0.5);
    if (g.kind === "hair") for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const l = R[i].rest.distanceTo(R[j].rest);
      if (l < 0.26 && R[i].side === R[j].side) add(i, j, 0.55, l > 0.08 ? 1.35 : 1.6, 0.16, 0.5 * Math.exp(-((l / 0.13) ** 2)));
    }
  }
  const SK = [0, 1, 2].map((k) => rows.filter((r) => r.kind === "skirt" && r.depth === k).map((r) => r.rest)), CZ = SK.map((R) => R.reduce((s, p) => s + p.z, 0) / Math.max(R.length, 1));
  function shell(p) {
    if (SK[2].length !== 16) return 0;
    const Y = SK.map((R) => R[0].y), k = p.y > Y[1] ? 0 : 1, t = Math.min(Math.max((Y[k] - p.y) / (Y[k] - Y[k + 1]), 0), 1);
    if (p.y > Y[0] || p.y < Y[2] - 0.12) return 0;
    const at_ = (q) => {
      const g = (Math.atan2(p.x, p.z - CZ[q]) / TAU3 * 16 + 16) % 16, i = Math.floor(g), f2 = g - i, d = (j) => Math.hypot(SK[q][j % 16].x, SK[q][j % 16].z - CZ[q]);
      return d(i) * (1 - f2) + d(i + 1) * f2;
    };
    return at_(k) * (1 - t) + at_(k + 1) * t;
  }
  const by = Object.fromEntries(rows.map((r) => [r.n, r])), last = { p: V(), q: Q(), v: V(), w: V(), on: false }, a = V(), w = V(), al = V(), f = V(), u = V(), out = V(), t1 = V(), ax = V(), flow = V(), qi = Q(), pq = Q(), rq = Q(), up = V(0, 1, 0);
  let time = 0, held = false;
  const me = { rows, gain: 1, wind: V(), baked: 0, mood: { ear: [0, 0], ahoge: 0, tail: 0, wag: 0 }, restore, update, reset() {
    last.on = false;
    for (const r of rows) for (const k of ["d", "v", "bd", "bv", "ba"]) r[k].setScalar(0);
  } };
  function restore() {
    if (held) for (const r of rows) r.b.quaternion.copy(r.q);
    held = false;
  }
  function update(dt) {
    root.updateMatrixWorld(true);
    const rp = V().setFromMatrixPosition(root.matrixWorld), rr = root.getWorldQuaternion(Q()), ri = rr.clone().invert(), n = Math.max(1, Math.min(8, Math.ceil(dt * 120))), h = dt / n;
    a.set(0, 0, 0);
    al.set(0, 0, 0);
    if (last.on && dt > 1e-4) {
      t1.subVectors(rp, last.p).divideScalar(dt);
      if (t1.length() > 12) t1.setScalar(0);
      a.subVectors(t1, last.v).divideScalar(dt).clampLength(0, 45).applyQuaternion(ri);
      last.v.lerp(t1, 1 - Math.exp(-dt * 30));
      rq.copy(rr).multiply(last.q.clone().invert());
      if (rq.w < 0) rq.set(-rq.x, -rq.y, -rq.z, -rq.w);
      t1.set(rq.x, rq.y, rq.z).multiplyScalar(2 / dt).clampLength(0, 14).applyQuaternion(ri);
      al.subVectors(t1, last.w).divideScalar(dt).clampLength(0, 45);
      last.w.lerp(t1, 1 - Math.exp(-dt * 30));
    }
    last.p.copy(rp);
    last.q.copy(rr);
    last.on = true;
    w.copy(last.w);
    flow.copy(me.wind).sub(last.v).applyQuaternion(ri);
    flow.z += me.baked;
    const W = me.wind.length(), M = me.mood;
    inv.copy(root.matrixWorld).invert();
    time += dt;
    const share = 1 - Math.exp(-dt * 42), soft = 1 - Math.exp(-dt * 40);
    for (const r of rows) r.pa.setFromMatrixPosition(r.b.matrixWorld).applyMatrix4(inv);
    for (const g of groups) {
      for (const r of g.rows) {
        const b = r.b, L = r.len;
        r.q.copy(b.quaternion);
        b.updateWorldMatrix(false, false);
        b.parent.getWorldQuaternion(pq).premultiply(ri);
        if (r.base && by[r.base]) b.quaternion.premultiply(qi.copy(pq).invert().multiply(by[r.base].spin).multiply(pq));
        r.u.copy(r.dir).applyQuaternion(b.quaternion).applyQuaternion(pq);
        r.p0.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
        r.tip.copy(r.p0).addScaledVector(r.u, L);
        const p = r.tip;
        if (dt > 1e-4) {
          t1.subVectors(r.p0, r.pa).sub(r.bd).divideScalar(dt);
          r.bd.subVectors(r.p0, r.pa);
          ax.subVectors(t1, r.bv).divideScalar(dt).clampLength(0, 40);
          r.bv.copy(t1);
          r.ba.lerp(ax, soft);
        }
        f.copy(a).negate().sub(t1.crossVectors(al, p)).sub(t1.crossVectors(w, ax.crossVectors(w, p))).addScaledVector(r.ba, -0.75);
        const s1 = Math.sin(TAU3 * (0.83 * time + r.ph - 0.13 * r.depth)) + 0.5 * Math.sin(TAU3 * (1.37 * time + r.ph * 3)), s2 = Math.sin(TAU3 * (1.71 * time + r.ph * 2 - 0.17 * r.depth));
        u.copy(flow).sub(t1.crossVectors(w, p)).addScaledVector(r.bv, -0.6);
        u.x += W * 0.34 * s2;
        u.y += W * 0.12 * s2;
        u.z += W * 0.3 * s1;
        f.addScaledVector(u, r.air);
        if (r.cloth) {
          out.set(p.x, 0, p.z).normalize();
          f.addScaledVector(out, r.cloth * u.dot(out));
        }
        f.multiplyScalar(me.gain);
        if (r.kind === "fin") f.addScaledVector(up, r.w * r.w * L * (r.side > 0 ? M.ear[0] : M.ear[1]) * 0.0175 * (r.depth ? 0.6 : 1));
        if (r.kind === "ahoge") f.addScaledVector(up, r.w * r.w * L * M.ahoge * 0.0175);
        if (r.kind === "tail") {
          f.addScaledVector(up, r.w * r.w * L * M.tail * 0.0175 * (r.depth > 0));
          f.x += r.w * r.w * L * 0.085 * M.wag * Math.sin(TAU3 * (1.45 * time - 0.07 * r.depth));
        }
        for (let i = 0; i < n; i++) {
          r.v.addScaledVector(f, h).addScaledVector(r.d, -r.w * r.w * h).divideScalar(1 + h * (2 * r.zeta * r.w + r.air));
          r.d.addScaledVector(r.v, h);
        }
      }
      if (g.links.length && dt > 1e-4) {
        for (const key of ["d", "v"]) {
          for (const r of g.rows) r.of.setScalar(0);
          for (const [x, y, , , , , s] of g.links) {
            x.of.addScaledVector(y[key], s);
            y.of.addScaledVector(x[key], s);
          }
          for (const r of g.rows) if (r.nw > 0) r[key].lerp(r.of.divideScalar(r.nw), share * Math.min(0.62, r.nw));
        }
        for (let k = 0; k < 2; k++) for (const [x, y, L0, lo, hi, pw] of g.links) {
          t1.copy(y.tip).add(y.d).sub(x.tip).sub(x.d);
          const l = t1.length(), l0 = ax.subVectors(y.tip, x.tip).length(), H = Math.max(hi * L0, l0 * 1.04), S = Math.min(lo * L0, l0 * 0.96), e = l > H ? l - H : l < S ? l - S : 0;
          if (e) {
            t1.multiplyScalar(e / Math.max(l, 1e-6) * pw * 0.5 * soft);
            x.d.add(t1);
            y.d.sub(t1);
            x.v.addScaledVector(t1, 0.5 / dt);
            y.v.addScaledVector(t1, -0.5 / dt);
          }
        }
      }
      if (g.kind === "tail" && g.depth > 2 || g.kind === "fluke") for (const r of g.rows) {
        const p = r.tip, R = shell(p);
        if (!R) continue;
        const cz = CZ[1], l0 = Math.hypot(p.x, p.z - cz), x = p.x + r.d.x, z = p.z + r.d.z - cz, l = Math.hypot(x, z), m = Math.min(R + 0.085, l0);
        if (l < m) {
          const e = m / Math.max(l, 1e-4) - 1;
          r.d.x += x * e;
          r.d.z += z * e;
          const vn = (r.v.x * x + r.v.z * z) / (l * l + 1e-6);
          if (vn < 0) {
            r.v.x -= vn * x;
            r.v.z -= vn * z;
          }
        }
      }
      for (const r of g.rows) {
        const b = r.b, L = r.len, dir = r.u, p = r.tip;
        b.parent.getWorldQuaternion(pq).premultiply(ri);
        r.d.addScaledVector(dir, -r.d.dot(dir));
        r.v.addScaledVector(dir, -r.v.dot(dir));
        const hi = r.hi;
        if (r.lo < hi) {
          out.set(p.x, 0, p.z).normalize();
          out.addScaledVector(dir, -out.dot(dir));
          const ol = out.length();
          if (ol > 0.2) {
            out.divideScalar(ol);
            const o = r.d.dot(out);
            if (o < -r.lo) {
              r.d.addScaledVector(out, -r.lo - o);
              const vo = r.v.dot(out);
              if (vo < 0) r.v.addScaledVector(out, -vo);
            }
          }
        }
        const m = r.d.length();
        if (m > 1e-6) {
          const m2 = hi * Math.tanh(m / hi), an = Math.atan2(m2, L);
          ax.crossVectors(dir, r.d).normalize();
          r.spin.setFromAxisAngle(ax, an);
          b.quaternion.premultiply(qi.copy(pq).invert().multiply(r.spin).multiply(pq));
        } else r.spin.identity();
        if (m > hi * 2.2) r.d.multiplyScalar(hi * 2.2 / m);
        b.updateMatrix();
        b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
      }
    }
    held = true;
    root.updateMatrixWorld(true);
  }
  return me;
}
var LIM = { tail: [[0.05, 0.08, 0.12, 0.16, 0.19, 0.21, 0.23, 0.24, 0.25]], fluke: [0.44], fin: [0.44], skirt: [[0.15, 0.2, 0.25], 0.03], over: [0.13, 0], petti: [0.15, 0.05], hair: [[0.26, 0.34, 0.42, 0.48], 0.05], side: [[0.2, 0.26, 0.32], 0.03], ahoge: [0.36], bow: [0.36, 0.02], frill: [0.16, 0.03], ribbon: [0.18] };
var CLOTH = { skirt: 0.8, petti: 1, over: 0.8 };


var deep_default = { expressions: { question: { name: "\uAC38\uC6C3", w: { smallO: 1, browUp: 0.45, wide: 0.15 } }, gentle: { name: "\uC628\uD654", w: { smile: 0.95, browJoy: 0.2 } }, smile: { name: "\uD65C\uC9DD", w: { joyL: 1, joyR: 1, laugh: 1, browJoy: 0.7 } }, anger: { name: "\uBC84\uB7ED", w: { shout: 1, browAngry: 1, lidAngry: 0.55 } }, resolve: { name: "\uB2E8\uD638", w: { browAngry: 0.9, frown: 0.8, pout: 0.6, lidAngry: 0.6 } }, wince: { name: "\uACE4\uB780", w: { blinkL: 0.2, joyL: 0.8, blinkR: 0.2, joyR: 0.8, grit: 1, frown: 0.25, browSad: 1 } }, surprise: { name: "\uB180\uB78C", w: { oh: 1, browUp: 1, wide: 1, irisSmall: 0.6 } }, worry: { name: "\uAC71\uC815", w: { browSad: 1, lidSad: 0.5, lidDown: 0.85, frown: 0.9, pout: 0.55, lookR: 0.35, lookDown: 0.3 } }, annoyed: { name: "\uC9DC\uC99D", w: { browAngry: 1, grit: 1, frown: 0.3, lidAngry: 0.65, lowerUp: 0.25 } }, shy: { name: "\uC218\uC90D\uC74C", w: { browSad: 0.75, lidSad: 0.35, lookR: 0.6, lookDown: 0.25, frown: 0.6, pout: 0.9, blush: 1 } }, idea: { name: "\uBC88\uB729", w: { oh: 0.95, aa: 0.2, browUp: 1, wide: 0.8, irisSmall: 0.25 } }, sideglance: { name: "\uACC1\uB208\uC9C8", w: { lookR: 1, lookDown: 0.2, smallO: 0.2, pout: 0.7, frown: 0.35, browUp: 0.35, lidDown: 0.15 } } }, animations: { curtsy: { name: "\uBB34\uB98E \uC778\uC0AC(\uCE58\uB9C8 \uB4E4\uAE30)", seconds: 4, loop: false }, explain: { name: "\uC124\uBA85", seconds: 3.2, loop: false }, glance: { name: "\uACC1\uB208\uC9C8", seconds: 3.5, loop: false }, greet: { name: "\uACF5\uC190\uD55C \uC778\uC0AC", seconds: 3.5, loop: false }, happy: { name: "\uAE30\uC068(\uAF2C\uB9AC \uD754\uB4E4\uAE30)", seconds: 1.6, loop: true }, idea: { name: "\uBC88\uB729", seconds: 2.8, loop: false }, idle: { name: "\uB300\uAE30", seconds: 4, loop: true }, run: { name: "\uB2EC\uB9AC\uAE30", seconds: 0.733, loop: true }, shy: { name: "\uC218\uC90D\uC74C", seconds: 4, loop: false }, stand: { name: "\uC6D0\uD654 \uD3EC\uC988", seconds: 4, loop: true }, surprise: { name: "\uAE5C\uC9DD \uB180\uB78C", seconds: 2.6, loop: false }, talk: { name: "\uB9D0\uD558\uAE30", seconds: 2.5, loop: true }, twirl: { name: "\uD55C \uBC14\uD034 \uB3CC\uAE30", seconds: 3, loop: false }, walk: { name: "\uAC77\uAE30", seconds: 1.067, loop: true }, wave: { name: "\uC190 \uD754\uB4E4\uAE30", seconds: 2.8, loop: false } }, morphs: ["blinkL", "blinkR", "joyL", "joyR", "lidDown", "lidAngry", "lidSad", "wide", "lowerUp", "lookL", "lookR", "lookUp", "lookDown", "irisSmall", "irisBig", "browUp", "browDown", "browSad", "browAngry", "browJoy", "browUpL", "browUpR", "aa", "ih", "ou", "ee", "oh", "smile", "grin", "frown", "pout", "smallO", "grit", "laugh", "shout", "blush"], rules: ["L\xB7R\uC740 \uCE90\uB9AD\uD130 \uAE30\uC900(L=\uCE90\uB9AD\uD130\uC758 \uC67C\uCABD)", "\uD55C\uCABD \uB208\uC5D0\uC11C blink\uC640 joy\uC758 \uD569\uC774 1\uC744 \uB118\uC9C0 \uC54A\uAC8C \uD55C\uB2E4(\uBC18\uBC18\uC774\uBA74 \uACE7\uC740 \uC120\uC73C\uB85C \uAC10\uAE34\uB2E4)", "\uB208\uC744 \uAC10\uC744\uC218\uB85D wide\xB7lidDown\xB7lidAngry\xB7lidSad\xB7lowerUp\uC744 0\uC73C\uB85C \uC904\uC778\uB2E4", "\uC785 \uC5F4\uAE30 \uD0A4(aa ih ou ee oh grin smallO grit)\uB294 \uD569\uC774 1.4\uB97C \uB118\uC9C0 \uC54A\uAC8C \uD55C\uB2E4. smile\xB7frown\uC740 \uB354\uD574 \uC4F4\uB2E4", "lookL/R/Up/Down 1\uC740 \uB208\uB3D9\uC790\uAC00 \uD770\uC790 \uC548\uC5D0\uC11C \uC6C0\uC9C1\uC774\uB294 \uB05D\uC774\uB2E4"], physics: { tail_1: [8.5, 0.95, 0.9, "tail", 0, null, -1e-4, -0.0484, -0.1523], tail_2: [6.6, 0.88, 0.9, "tail", 1, null, 16e-4, -0.0985, -0.1262], tail_3: [5.2, 0.8, 0.9, "tail", 2, null, -0.0135, -0.1339, -0.0863], tail_4: [4.2, 0.72, 0.9, "tail", 3, null, 0.0342, -0.1289, -0.084], tail_5: [3.5, 0.65, 0.9, "tail", 4, null, 0.1008, -0.0776, -0.0967], tail_6: [3, 0.59, 0.9, "tail", 5, null, 0.13, -0.0203, -0.0902], tail_7: [2.65, 0.54, 0.9, "tail", 6, null, 0.1339, 0.044, -0.0745], tail_8: [2.4, 0.5, 0.9, "tail", 7, null, 0.1015, 0.111, -0.0497], tail_9: [2.2, 0.46, 0.9, "tail", 8, null, 0.0295, 0.1177, -92e-4], flukeL: [2.3, 0.38, 2.6, "fluke", 0, null, 0.1509, 0.149, -0.1209], flukeR: [2.3, 0.38, 2.6, "fluke", 0, null, -0.1402, 0.1616, 0.0911], finL_1: [4.4, 0.36, 1.8, "fin", 0, null, 0.0555, -0.0232, -0.0665], finL_2: [3.1, 0.3, 1.8, "fin", 1, null, 0.0635, -0.0229, -0.0909], finR_1: [4.4, 0.36, 1.8, "fin", 0, null, -0.0557, -0.0254, -0.067], finR_2: [3.1, 0.3, 1.8, "fin", 1, null, -0.0634, -0.0217, -0.0906], skirt00_1: [2.5, 0.38, 1.8, "skirt", 0, null, 0, -0.24, 0.1013], skirt01_1: [2.5, 0.38, 1.8, "skirt", 0, null, 0.0505, -0.24, 0.0997], skirt02_1: [2.7, 0.44, 1.1, "skirt", 0, null, 0.1086, -0.24, 0.0864], skirt03_1: [2.7, 0.44, 1.1, "skirt", 0, null, 0.1593, -0.24, 0.0437], skirt04_1: [2.7, 0.44, 1.1, "skirt", 0, null, 0.177, -0.24, -0.0222], skirt05_1: [2.7, 0.44, 1.1, "skirt", 0, null, 0.156, -0.24, -0.0869], skirt06_1: [2.7, 0.44, 1.1, "skirt", 0, null, 0.1037, -0.24, -0.126], skirt07_1: [6.5, 0.75, 0.4, "skirt", 0, null, 0.0488, -0.24, -0.1401], skirt08_1: [6.5, 0.75, 0.4, "skirt", 0, null, 0, -0.24, -0.1474], skirt09_1: [6.5, 0.75, 0.4, "skirt", 0, null, -0.0488, -0.24, -0.14], skirt10_1: [2.7, 0.44, 1.1, "skirt", 0, null, -0.1027, -0.24, -0.1249], skirt11_1: [2.7, 0.44, 1.1, "skirt", 0, null, -0.1551, -0.24, -0.0865], skirt12_1: [2.7, 0.44, 1.1, "skirt", 0, null, -0.1792, -0.24, -0.0222], skirt13_1: [2.7, 0.44, 1.1, "skirt", 0, null, -0.1589, -0.24, 0.0436], skirt14_1: [2.7, 0.44, 1.1, "skirt", 0, null, -0.1066, -0.24, 0.0844], skirt15_1: [2.5, 0.38, 1.8, "skirt", 0, null, -0.0503, -0.24, 0.0992], skirt00_2: [1.6, 0.28, 1.8, "skirt", 1, null, 0, -0.26, 0.086], skirt01_2: [1.6, 0.28, 1.8, "skirt", 1, null, 0.0406, -0.26, 0.0827], skirt02_2: [1.8, 0.33, 1.1, "skirt", 1, null, 0.0841, -0.26, 0.0687], skirt03_2: [1.8, 0.33, 1.1, "skirt", 1, null, 0.1252, -0.26, 0.0365], skirt04_2: [1.8, 0.33, 1.1, "skirt", 1, null, 0.1416, -0.26, -0.0154], skirt05_2: [1.8, 0.33, 1.1, "skirt", 1, null, 0.1226, -0.26, -0.0662], skirt06_2: [1.8, 0.33, 1.1, "skirt", 1, null, 0.079, -0.26, -0.0944], skirt07_2: [5.5, 0.7, 0.4, "skirt", 1, null, 0.0384, -0.26, -0.108], skirt08_2: [5.5, 0.7, 0.4, "skirt", 1, null, 0, -0.26, -0.1099], skirt09_2: [5.5, 0.7, 0.4, "skirt", 1, null, -0.037, -0.26, -0.1047], skirt10_2: [1.8, 0.33, 1.1, "skirt", 1, null, -0.0761, -0.26, -0.0915], skirt11_2: [1.8, 0.33, 1.1, "skirt", 1, null, -0.1178, -0.26, -0.0642], skirt12_2: [1.8, 0.33, 1.1, "skirt", 1, null, -0.1471, -0.26, -0.0154], skirt13_2: [1.8, 0.33, 1.1, "skirt", 1, null, -0.122, -0.26, 0.0351], skirt14_2: [1.8, 0.33, 1.1, "skirt", 1, null, -0.0811, -0.26, 0.0657], skirt15_2: [1.6, 0.28, 1.8, "skirt", 1, null, -0.0405, -0.26, 0.0824], skirt00_3: [1.18, 0.22, 1.8, "skirt", 2, null, 0, -0.26, 0.061], skirt01_3: [1.18, 0.22, 1.8, "skirt", 2, null, 0.0266, -0.26, 0.0581], skirt02_3: [1.32, 0.26, 1.1, "skirt", 2, null, 0.0526, -0.26, 0.0464], skirt03_3: [1.32, 0.26, 1.1, "skirt", 2, null, 0.0738, -0.26, 0.0244], skirt04_3: [1.32, 0.26, 1.1, "skirt", 2, null, 0.0835, -0.26, -62e-4], skirt05_3: [1.32, 0.26, 1.1, "skirt", 2, null, 0.0525, -0.26, -0.0279], skirt06_3: [1.32, 0.26, 1.1, "skirt", 2, null, 0.0588, -0.26, -0.0649], skirt07_3: [5, 0.65, 0.4, "skirt", 2, null, 0.0294, -0.26, -0.0771], skirt08_3: [5, 0.65, 0.4, "skirt", 2, null, 0, -0.26, -0.0782], skirt09_3: [5, 0.65, 0.4, "skirt", 2, null, -0.0275, -0.26, -0.0724], skirt10_3: [1.32, 0.26, 1.1, "skirt", 2, null, -0.0543, -0.26, -0.0605], skirt11_3: [1.32, 0.26, 1.1, "skirt", 2, null, -0.0635, -0.26, -0.0325], skirt12_3: [1.32, 0.26, 1.1, "skirt", 2, null, -0.0925, -0.26, -62e-4], skirt13_3: [1.32, 0.26, 1.1, "skirt", 2, null, -0.0728, -0.26, 0.024], skirt14_3: [1.32, 0.26, 1.1, "skirt", 2, null, -0.0514, -0.26, 0.0452], skirt15_3: [1.18, 0.22, 1.8, "skirt", 2, null, -0.0266, -0.26, 0.0582], petti00: [2.05, 0.2, 2.8, "petti", 0, "skirt00_3", 0, -0.26, 0.061], petti01: [2.05, 0.2, 2.8, "petti", 0, "skirt01_3", 0.0266, -0.26, 0.0581], petti02: [2.05, 0.2, 2.8, "petti", 0, "skirt02_3", 0.0526, -0.26, 0.0464], petti03: [2.05, 0.2, 2.8, "petti", 0, "skirt03_3", 0.0738, -0.26, 0.0244], petti04: [2.05, 0.2, 2.8, "petti", 0, "skirt04_3", 0.0835, -0.26, -62e-4], petti05: [2.05, 0.2, 2.8, "petti", 0, "skirt05_3", 0.0525, -0.26, -0.0279], petti06: [2.05, 0.2, 2.8, "petti", 0, "skirt06_3", 0.0588, -0.26, -0.0649], petti07: [2.05, 0.2, 2.8, "petti", 0, "skirt07_3", 0.0294, -0.26, -0.0771], petti08: [2.05, 0.2, 2.8, "petti", 0, "skirt08_3", 0, -0.26, -0.0782], petti09: [2.05, 0.2, 2.8, "petti", 0, "skirt09_3", -0.0275, -0.26, -0.0724], petti10: [2.05, 0.2, 2.8, "petti", 0, "skirt10_3", -0.0543, -0.26, -0.0605], petti11: [2.05, 0.2, 2.8, "petti", 0, "skirt11_3", -0.0635, -0.26, -0.0325], petti12: [2.05, 0.2, 2.8, "petti", 0, "skirt12_3", -0.0925, -0.26, -62e-4], petti13: [2.05, 0.2, 2.8, "petti", 0, "skirt13_3", -0.0728, -0.26, 0.024], petti14: [2.05, 0.2, 2.8, "petti", 0, "skirt14_3", -0.0514, -0.26, 0.0452], petti15: [2.05, 0.2, 2.8, "petti", 0, "skirt15_3", -0.0266, -0.26, 0.0582], apron14: [2.35, 0.28, 2.1, "over", 0, "skirt14_2", -0.0811, -0.26, 0.0657], apron15: [2.35, 0.28, 2.1, "over", 0, "skirt15_2", -0.0405, -0.26, 0.0824], apron00: [2.35, 0.28, 2.1, "over", 0, "skirt00_2", 0, -0.26, 0.086], apron01: [2.35, 0.28, 2.1, "over", 0, "skirt01_2", 0.0406, -0.26, 0.0827], apron02: [2.35, 0.28, 2.1, "over", 0, "skirt02_2", 0.0841, -0.26, 0.0687], sash06_1: [2.2, 0.3, 2.4, "over", 0, "skirt06_1", 0.1037, -0.24, -0.126], sash07_1: [2.2, 0.3, 2.4, "over", 0, "skirt07_1", 0.0488, -0.24, -0.1401], sash09_1: [2.2, 0.3, 2.4, "over", 0, "skirt09_1", -0.0488, -0.24, -0.14], sash10_1: [2.2, 0.3, 2.4, "over", 0, "skirt10_1", -0.1027, -0.24, -0.1249], sash06_2: [1.55, 0.24, 2.4, "over", 1, "skirt06_2", 0.079, -0.26, -0.0944], sash07_2: [1.55, 0.24, 2.4, "over", 1, "skirt07_2", 0.0384, -0.26, -0.108], sash09_2: [1.55, 0.24, 2.4, "over", 1, "skirt09_2", -0.037, -0.26, -0.1047], sash10_2: [1.55, 0.24, 2.4, "over", 1, "skirt10_2", -0.0761, -0.26, -0.0915], hair00L_1: [2.52, 0.58, 1.25, "hair", 0, null, 0.0419, -0.1968, -0.047], hair00R_1: [2.52, 0.58, 1.25, "hair", 0, null, -0.0395, -0.1961, -0.0468], hair01L_1: [3.17, 0.58, 1.25, "hair", 0, null, 0.0224, -0.0962, -85e-4], hair01R_1: [3.17, 0.58, 1.25, "hair", 0, null, -0.0235, -0.0969, -0.0109], hair02L_1: [3.02, 0.58, 1.25, "hair", 0, null, 0.0554, -0.0994, -0.0348], hair02R_1: [3, 0.58, 1.25, "hair", 0, null, -0.0593, -0.0978, -0.0362], hair03L_1: [2.49, 0.58, 1.25, "hair", 0, null, 0.0781, -0.1648, -0.0532], hair03R_1: [2.48, 0.58, 1.25, "hair", 0, null, -0.0797, -0.1652, -0.0533], hair04L_1: [2.42, 0.58, 1.25, "hair", 0, null, 0.0784, -0.2047, -0.0538], hair04R_1: [2.42, 0.58, 1.25, "hair", 0, null, -0.0804, -0.2041, -0.0542], hair05L_1: [2.65, 0.58, 1.25, "hair", 0, null, 0.0364, -0.1639, -0.0718], hair05R_1: [2.66, 0.58, 1.25, "hair", 0, null, -0.0373, -0.1642, -0.0721], hair06L_1: [2.45, 0.58, 1.25, "hair", 0, null, 0.0713, -0.1865, -0.0504], hair06R_1: [2.46, 0.58, 1.25, "hair", 0, null, -0.07, -0.1849, -0.0509], hair07L_1: [2.46, 0.58, 1.25, "hair", 0, null, 0.0414, -0.2103, -0.0396], hair07R_1: [2.45, 0.58, 1.25, "hair", 0, null, -0.0413, -0.2102, -0.0415], hair08L_1: [2.73, 0.58, 1.25, "hair", 0, null, 0.0101, -0.1526, 0.0164], hair08R_1: [2.71, 0.58, 1.25, "hair", 0, null, -9e-3, -0.1548, 0.0147], hair09L_1: [3.14, 0.58, 1.25, "hair", 0, null, 0.0511, -0.0832, -0.0511], hair09R_1: [3.12, 0.58, 1.25, "hair", 0, null, -0.0551, -0.0817, -0.0512], hair10L_1: [2.75, 0.58, 1.25, "hair", 0, null, 0.0465, -0.1301, -0.0454], hair10R_1: [2.75, 0.58, 1.25, "hair", 0, null, -0.0474, -0.1304, -0.0463], hair00L_2: [1.89, 0.5, 1.25, "hair", 1, null, 0.1402, -0.123, -0.115], hair00R_2: [1.89, 0.5, 1.25, "hair", 1, null, -0.1384, -0.122, -0.1165], hair01L_2: [2.38, 0.5, 1.25, "hair", 1, null, 0.0606, -0.0661, -0.0466], hair01R_2: [2.38, 0.5, 1.25, "hair", 1, null, -0.0623, -0.0661, -0.0464], hair02L_2: [2.26, 0.5, 1.25, "hair", 1, null, 0.0944, -0.049, -0.0789], hair02R_2: [2.25, 0.5, 1.25, "hair", 1, null, -0.0956, -0.0481, -0.0791], hair03L_2: [1.87, 0.5, 1.25, "hair", 1, null, 0.134, -0.0953, -0.1253], hair03R_2: [1.86, 0.5, 1.25, "hair", 1, null, -0.1337, -0.0976, -0.1252], hair04L_2: [1.82, 0.5, 1.25, "hair", 1, null, 0.0925, -0.1859, -0.1274], hair04R_2: [1.81, 0.5, 1.25, "hair", 1, null, -0.0937, -0.1862, -0.1268], hair05L_2: [1.99, 0.5, 1.25, "hair", 1, null, 0.1051, -0.1646, 31e-4], hair05R_2: [1.99, 0.5, 1.25, "hair", 1, null, -0.1032, -0.1662, 29e-4], hair06L_2: [1.84, 0.5, 1.25, "hair", 1, null, 0.1117, -0.1617, -0.1039], hair06R_2: [1.84, 0.5, 1.25, "hair", 1, null, -0.1093, -0.1602, -0.1044], hair07L_2: [1.84, 0.5, 1.25, "hair", 1, null, 0.0999, -0.185, -0.0692], hair07R_2: [1.84, 0.5, 1.25, "hair", 1, null, -0.0977, -0.1858, -0.0705], hair08L_2: [2.04, 0.5, 1.25, "hair", 1, null, 0.0807, -0.1294, -0.0362], hair08R_2: [2.03, 0.5, 1.25, "hair", 1, null, -0.0819, -0.1309, -0.0361], hair09L_2: [2.35, 0.5, 1.25, "hair", 1, null, 0.0887, -0.064, -0.0376], hair09R_2: [2.34, 0.5, 1.25, "hair", 1, null, -0.0905, -0.0636, -0.0392], hair10L_2: [2.06, 0.5, 1.25, "hair", 1, null, 0.1052, -0.1078, -0.038], hair10R_2: [2.06, 0.5, 1.25, "hair", 1, null, -0.1041, -0.1094, -0.0359], hair00L_3: [1.45, 0.43, 1.25, "hair", 2, null, -0.0301, -0.1946, -81e-4], hair00R_3: [1.45, 0.43, 1.25, "hair", 2, null, 0.0325, -0.1937, -64e-4], hair01L_3: [1.83, 0.43, 1.25, "hair", 2, null, 0.0541, -0.0724, -0.0425], hair01R_3: [1.83, 0.43, 1.25, "hair", 2, null, -0.0544, -0.0735, -0.0427], hair02L_3: [1.74, 0.43, 1.25, "hair", 2, null, 0.0907, -0.0355, -0.0917], hair02R_3: [1.73, 0.43, 1.25, "hair", 2, null, -0.0889, -0.0386, -0.0924], hair03L_3: [1.44, 0.43, 1.25, "hair", 2, null, 0.1266, -0.0843, -0.1368], hair03R_3: [1.43, 0.43, 1.25, "hair", 2, null, -0.1232, -0.0866, -0.1394], hair04L_3: [1.4, 0.43, 1.25, "hair", 2, null, 0.0182, -0.2031, 0.0753], hair04R_3: [1.4, 0.43, 1.25, "hair", 2, null, -0.0157, -0.2057, 0.0737], hair05L_3: [1.53, 0.43, 1.25, "hair", 2, null, 0.0297, -0.1646, -0.0152], hair05R_3: [1.53, 0.43, 1.25, "hair", 2, null, -0.0278, -0.1645, -0.0174], hair06L_3: [1.41, 0.43, 1.25, "hair", 2, null, 0.1112, -0.1656, -0.0846], hair06R_3: [1.42, 0.43, 1.25, "hair", 2, null, -0.1094, -0.1636, -0.0855], hair07L_3: [1.42, 0.43, 1.25, "hair", 2, null, -0.0162, -0.2098, -0.0567], hair07R_3: [1.41, 0.43, 1.25, "hair", 2, null, 0.0181, -0.2109, -0.0547], hair08L_3: [1.57, 0.43, 1.25, "hair", 2, null, 0.0863, -0.1273, -0.0271], hair08R_3: [1.57, 0.43, 1.25, "hair", 2, null, -0.0883, -0.1281, -0.0288], hair09L_3: [1.81, 0.43, 1.25, "hair", 2, null, 0.0882, -0.0506, -0.0631], hair09R_3: [1.8, 0.43, 1.25, "hair", 2, null, -0.0866, -0.0544, -0.0639], hair10L_3: [1.58, 0.43, 1.25, "hair", 2, null, 0.1085, -0.076, -0.1004], hair10R_3: [1.58, 0.43, 1.25, "hair", 2, null, -0.1054, -0.0778, -0.1027], hair00L_4: [1.16, 0.38, 1.25, "hair", 3, null, 0.1146, -0.0753, -72e-4], hair00R_4: [1.16, 0.38, 1.25, "hair", 3, null, -0.118, -0.072, -73e-4], hair01L_4: [1.46, 0.38, 1.25, "hair", 3, null, -0.0316, -0.0939, -0.0173], hair01R_4: [1.46, 0.38, 1.25, "hair", 3, null, 0.0279, -0.0959, -0.0186], hair02L_4: [1.39, 0.38, 1.25, "hair", 3, null, -0.0177, -0.0951, 0.0127], hair02R_4: [1.39, 0.38, 1.25, "hair", 3, null, 0.0244, -0.0972, 0.0123], hair03L_4: [1.15, 0.38, 1.25, "hair", 3, null, -0.0815, -0.1485, 0.0596], hair03R_4: [1.15, 0.38, 1.25, "hair", 3, null, 0.0858, -0.1474, 0.0593], hair04L_4: [1.12, 0.38, 1.25, "hair", 3, null, 0.1032, -0.0895, -0.0625], hair04R_4: [1.12, 0.38, 1.25, "hair", 3, null, -0.0975, -0.0939, -0.0641], hair05L_4: [1.22, 0.38, 1.25, "hair", 3, null, 0.0407, -0.1118, -0.0158], hair05R_4: [1.23, 0.38, 1.25, "hair", 3, null, -0.0377, -0.1087, -0.0149], hair06L_4: [1.13, 0.38, 1.25, "hair", 3, null, -0.1053, -0.1127, 0.0679], hair06R_4: [1.13, 0.38, 1.25, "hair", 3, null, 0.1012, -0.1131, 0.068], hair07L_4: [1.13, 0.38, 1.25, "hair", 3, null, 0.1044, -0.1015, -0.0379], hair07R_4: [1.13, 0.38, 1.25, "hair", 3, null, -0.1107, -0.1007, -0.04], hair08L_4: [1.26, 0.38, 1.25, "hair", 3, null, 0.0552, -0.1422, -0.0276], hair08R_4: [1.25, 0.38, 1.25, "hair", 3, null, -0.0594, -0.1424, -0.0283], hair09L_4: [1.45, 0.38, 1.25, "hair", 3, null, -0.0248, -0.0866, -0.0154], hair09R_4: [1.44, 0.38, 1.25, "hair", 3, null, 0.0328, -0.0884, -0.0159], hair10L_4: [1.27, 0.38, 1.25, "hair", 3, null, -11e-4, -0.1382, -0.0374], hair10R_4: [1.27, 0.38, 1.25, "hair", 3, null, 4e-3, -0.1372, -0.0389], sideHairL_1: [2.9, 0.46, 1.3, "side", 0, null, -0.0203, -0.0477, 0.064], sideHairL_2: [2.2, 0.38, 1.3, "side", 1, null, 0.0195, -0.0524, 0.0579], sideHairL_3: [1.7, 0.32, 1.3, "side", 2, null, -88e-4, -0.0524, 0.0493], sideHairR_1: [2.9, 0.46, 1.3, "side", 0, null, 0.0208, -0.0522, 0.06], sideHairR_2: [2.2, 0.38, 1.3, "side", 1, null, -0.0204, -0.0461, 0.0636], sideHairR_3: [1.7, 0.32, 1.3, "side", 2, null, 9e-3, -0.0521, 0.0501], ahoge_1: [6.2, 0.17, 0.35, "ahoge", 0, null, -0.0457, 0.0582, 0.0402], ahoge_2: [5.4, 0.15, 0.35, "ahoge", 1, null, -0.061, -0.0431, 0.0679], ahoge_3: [4.6, 0.14, 0.35, "ahoge", 2, null, 7e-4, -0.0707, -84e-4], neckBowL: [3.4, 0.3, 1.3, "bow", 0, null, 0.02, -0.06, 0.054], frillL: [4.6, 0.24, 1.6, "frill", 0, null, 0.06, -0.035, -0], ribL: [4.2, 0.26, 1.5, "ribbon", 0, null, 0.049, -3e-3, -2e-3], neckBowR: [3.4, 0.3, 1.3, "bow", 0, null, -0.02, -0.06, 0.054], frillR: [4.6, 0.24, 1.6, "frill", 0, null, -0.06, -0.035, -0], ribR: [4.2, 0.26, 1.5, "ribbon", 0, null, -0.049, -3e-3, -2e-3] } };


var TAU = 2 * Math.PI;
var clamp3 = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
var amplitude = {
  hair: [0.095, 0.135, 0.164, 0.195],
  side: [0.046, 0.078, 0.117],
  tail: [0.028, 0.044, 0.061, 0.075, 0.085, 0.094, 0.103, 0.119, 0.142],
  fluke: [0.24],
  skirt: [0.142, 0.163, 0.136],
  over: [0.059, 0.085],
  petti: [0.07],
  fin: [0.2, 0.25],
  ahoge: [0.24, 0.27, 0.31],
  bow: [0.13],
  frill: [0.105],
  ribbon: [0.145]
};
function createTide(T, root, id, options = {}, makeBase) {
  const base = makeBase?.(T, root, id, { ...options, __tide2: true });
  if (options.bake && base) return base;
  const settings = base?.settings ?? { hair: 1, cloth: 1, bust: 1, ...options };
  settings.tail ??= 1;
  const V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion(), M = () => new T.Matrix4();
  const nodes = /* @__PURE__ */ new Map(), by = (n) => nodes.get(n);
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    if (o.name) nodes.set(o.name, o);
  });
  const inv = M().copy(root.matrixWorld).invert(), mat = M();
  const local = (b, out) => out.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
  const orient = (b, out) => out.setFromRotationMatrix(mat.multiplyMatrices(inv, b.matrixWorld)).normalize();
  const hips = by("hips"), head = by("head");
  const drape9 = hips?.userData?.TideDrape === 9;
  const waves = by("HairBack")?.userData?.TideWave === 1;
  const upper = by("upperChest");
  const down = V(0, -1, 0), fall = V(), axisRef = waves ? down.clone().applyQuaternion(orient(upper, Q()).invert()) : null;
  if (!hips || !head) throw new Error("Tide2 requires the Deepseek humanoid rig");
  const r0 = V(), lastPos = V(), q0 = Q(), lastRot = Q(), iq = Q(), scale = V();
  const x = V(), y = V(), z = V(), pa = Q(), rot = Q();
  const hipInv = M(), hipQ = Q();
  const body = [], legs = [], arms = [], trunk = [], points = /* @__PURE__ */ new Map();
  function landmark(n) {
    if (!points.has(n)) points.set(n, { b: by(n), p: V() });
    return points.get(n).p;
  }
  function add(list, a, b, r, s) {
    if (!by(a) || !by(b)) return;
    const c = { a: landmark(a), b: landmark(b), d: V(), r, s: s - r, inv: 0 };
    list.push(c);
    body.push(c);
  }
  for (const k of ["left", "right"]) {
    add(legs, k + "UpperLeg", k + "LowerLeg", 0.089, 0.059);
    add(legs, k + "LowerLeg", k + "Foot", 0.056, 0.04);
    add(arms, k + "UpperArm", k + "LowerArm", 0.06, 0.046);
    add(arms, k + "LowerArm", k + "Hand", 0.043, 0.051);
    add(arms, k + "Hand", k + "MiddleIntermediate", 0.041, 0.025);
    add(trunk, "neck", k + "UpperArm", 0.068, 0.065);
  }
  add(trunk, "hips", "spine", 0.121, 0.113);
  add(trunk, "spine", "chest", 0.106, 0.116);
  add(trunk, "chest", "upperChest", 0.118, 0.11);
  add(trunk, "upperChest", "neck", 0.099, 0.06);
  function syncBody() {
    for (const p of points.values()) local(p.b, p.p);
    for (const c of body) {
      c.d.subVectors(c.b, c.a);
      c.inv = 1 / Math.max(1e-9, c.d.lengthSq());
    }
    hipInv.copy(hips.matrixWorld).invert().multiply(root.matrixWorld);
    orient(hips, hipQ);
  }
  syncBody();
  const garment = [...legs, ...arms], hairColliders = [...arms, ...trunk, ...legs];
  const rows = [], lookup = /* @__PURE__ */ new Map(), sections = [], hair = [], tail = [], other = [], layers = [];
  const ring = Array.from({ length: 3 }, () => []);
  function probe(anchor, rest) {
    const p = rest.clone().applyMatrix4(root.matrixWorld).applyMatrix4(mat.copy(anchor.matrixWorld).invert());
    return { anchor, p, rest, old: V(), v: V(), acc: V(), now: V(), air: V() };
  }
  const edge = Array.from({ length: 16 }, () => V(0, Infinity, 0));
  const edgeWidth = new Float64Array(16);
  const hem = by("Skirt");
  hem?.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const attr = mesh.geometry.attributes.position;
    mat.multiplyMatrices(inv, mesh.matrixWorld);
    for (let i = 0; i < attr.count; i++) {
      x.fromBufferAttribute(attr, i).applyMatrix4(mat);
      const j = Math.round(Math.atan2(x.x / 0.282, x.z / 0.234) * 16 / TAU + 16) % 16;
      if (x.y < edge[j].y && x.y > 0.58) edge[j].copy(x);
      edgeWidth[j] = Math.max(edgeWidth[j], Math.hypot(x.x, x.z));
    }
  });
  for (const [name, spec] of Object.entries(deep_default.physics)) {
    const b = by(name);
    if (!b) continue;
    const [hz, damping, air, kind, depth, link, dx, dy, dz] = spec;
    const cloth = kind === "skirt", locks2 = kind === "hair" || kind === "side", fin = kind === "tail" || kind === "fluke";
    if (!hem && !locks2 && !fin && !["fin", "ahoge", "ribbon"].includes(kind)) continue;
    const index = cloth ? Number(name.slice(5, 7)) : 0, angle = index * TAU / 16;
    const category = locks2 || kind === "ahoge" || kind === "fin" || kind === "ribbon" ? "hair" : fin ? "tail" : "cloth";
    const off = V(dx, dy, dz);
    const start = local(b, V());
    const q = orient(b, Q()), rest = off.clone().applyQuaternion(q).add(start);
    if (cloth && depth === 0 && Number.isFinite(edge[index].y)) {
      rest.set(Math.sin(angle) * edgeWidth[index], edge[index].y, Math.cos(angle) * edgeWidth[index]);
      off.subVectors(rest, start).applyQuaternion(q.clone().invert());
    }
    const length = off.length(), anchor = category === "hair" ? head : hips;
    const phase = (locks2 ? rest.x * 2 : cloth ? angle : rest.z) + 0.39 * depth;
    const freq = cloth ? [3.25, 2.76, 2.3][depth] : locks2 ? hz * 1.22 : fin ? hz * 1.02 : hz;
    const row = {
      b,
      name,
      kind,
      depth,
      category,
      index,
      link,
      off,
      length,
      q: Q(),
      start: V(),
      axis: V(),
      tip: V(),
      shift: V(),
      speed: V(),
      load: V(),
      spin: Q(),
      normal: V(),
      target: V(),
      correction: V(),
      rest,
      probe: probe(anchor, rest),
      phase,
      air,
      gain: cloth ? [0.82, 0.6, 0.3][depth] : locks2 ? 0.43 : fin ? 0.42 : 0.24,
      frequency: TAU * freq,
      damp: Math.max(locks2 ? 0.53 : fin ? 0.52 : 0.46, damping),
      limit: amplitude[kind]?.[depth] ?? 0.1,
      radius: kind === "side" ? 0.014 : locks2 ? 0.027 : kind === "fluke" ? 0.053 : fin ? 0.061 : 0.014,
      contacts: [],
      neighbours: [],
      power: 0
    };
    if (drape9 && kind === "hair") {
      const lane = Number(name.slice(4, 6)), side = rest.x < 0 ? -1 : 1;
      const spread = Math.sin(lane * 2.19 + 0.63 * side);
      row.frequency *= ([1.09, 0.94, 0.86, 0.83][depth] || 1) * (1 + 0.058 * spread);
      row.phase += 0.67 * lane + 0.54 * side;
      row.gain = [0.24, 0.44, 0.52, 0.59][depth] || 0.46;
      row.damp = Math.max(0.56, damping * (depth === 0 ? 1.1 : 0.97));
      row.limit *= [0.55, 0.84, 1, 1.05][depth] || 1;
      if (waves) {
        row.weighted = depth > 0;
        row.frequency *= [1, 0.88, 0.79, 0.77][depth];
        row.damp = Math.max(row.damp, [0.73, 0.68, 0.65, 0.63][depth]);
        row.air *= [1, 0.86, 0.75, 0.68][depth];
        row.gain *= [1, 0.94, 0.87, 0.84][depth];
        row.limit *= [1, 0.93, 0.9, 0.86][depth];
      }
    }
    rows.push(row);
    lookup.set(name, row);
    if (cloth) {
      ring[depth][index] = row;
      sections.push(row);
    } else if (locks2) hair.push(row);
    else if (fin) tail.push(row);
    else if (link) layers.push(row);
    else other.push(row);
    const colliders = cloth && depth === 0 ? garment : locks2 ? hairColliders : fin ? legs : null;
    if (colliders) {
      for (const t of cloth ? [0.57, 0.82, 1, 1.17, 1.31] : [0.55, 1]) {
        const pos = V().lerpVectors(start, rest, t);
        const sample = { t, limits: [], p: V() };
        for (const c of colliders) {
          const along = clamp3(x.subVectors(pos, c.a).dot(c.d) * c.inv, 0, 1);
          const dist = x.addScaledVector(c.d, -along).length();
          sample.limits.push({ c, cap: Math.max(0, dist - 2e-4), arm: arms.includes(c) });
        }
        row.contacts.push(sample);
      }
    }
  }
  const order = (a, b) => a.depth - b.depth;
  sections.sort(order);
  hair.sort(order);
  tail.sort((a, b) => (a.kind === "fluke" ? 10 : a.depth) - (b.kind === "fluke" ? 10 : b.depth));
  for (const row of rows) row.link = lookup.get(row.link);
  for (const level of ring) for (let i = 0; i < 16; i++) if (level[i]) level[i].neighbours.push(level[(i + 15) % 16], level[(i + 1) % 16]);
  for (const r of hair) {
    const near = hair.filter((s) => s !== r && s.kind === r.kind && s.depth === r.depth && r.rest.x * s.rest.x > 0 && s.rest.distanceToSquared(r.rest) < 0.045);
    near.sort((a, b) => a.rest.distanceToSquared(r.rest) - b.rest.distanceToSquared(r.rest));
    r.neighbours = near.slice(0, 3);
  }
  const stats = { samples: 0, skirt: 0, hair: 0, tail: 0, arm: 0, maxContact: 0 };
  const surface = [];
  function bindPoint(o, j) {
    const { position, skinWeight, skinIndex } = o.geometry.attributes;
    const parts = [];
    x.fromBufferAttribute(position, j).applyMatrix4(o.bindMatrix);
    for (let k = 0; k < 4; k++) {
      const weight = skinWeight.getComponent(j, k);
      if (!weight) continue;
      const index = skinIndex.getComponent(j, k);
      const p = x.clone().applyMatrix4(o.skeleton.boneInverses[index]).multiplyScalar(weight);
      parts.push({ x: p.x, y: p.y, z: p.z, w: weight, m: o.skeleton.bones[index].matrixWorld.elements });
    }
    return { parts, p: V() };
  }
  function readPoint({ parts, p }) {
    let px = 0, py = 0, pz = 0;
    for (const { m, x: x2, y: y2, z: z2, w } of parts) {
      px += m[0] * x2 + m[4] * y2 + m[8] * z2 + m[12] * w;
      py += m[1] * x2 + m[5] * y2 + m[9] * z2 + m[13] * w;
      pz += m[2] * x2 + m[6] * y2 + m[10] * z2 + m[14] * w;
    }
    return p.set(px, py, pz).applyMatrix4(inv);
  }
  for (const key of ["Skirt", "PetticoatRuffle"]) by(key)?.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const { position } = o.geometry.attributes;
    const bins = /* @__PURE__ */ new Map();
    mat.multiplyMatrices(inv, o.matrixWorld);
    for (let j = 0; j < position.count; j++) {
      x.fromBufferAttribute(position, j).applyMatrix4(mat);
      if (x.y > 1.06) continue;
      const i = Math.round(Math.atan2(x.x, x.z) * 80 / TAU + 80) % 80;
      const slot = i + 80 * Math.floor(x.y / 0.028);
      const width = x.x * x.x + x.z * x.z;
      if (width > (bins.get(slot)?.width ?? 0)) bins.set(slot, { j, width });
    }
    for (const { j } of bins.values()) surface.push(bindPoint(o, j));
  });
  const under = [], hinges = ring[0].map((r, j) => {
    const a = (j > 8 ? j - 16 : j) * TAU / 16;
    const axis = V(-Math.cos(a * 0.68), 0, Math.sin(a * 0.68));
    return { r, axis, localAxis: axis.clone(), load: 0, stored: 0 };
  });
  for (const key of ["PetticoatRuffle", "Apron"]) by(key)?.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const { position } = o.geometry.attributes;
    mat.multiplyMatrices(inv, o.matrixWorld);
    const bins = /* @__PURE__ */ new Map();
    for (let j = 0; j < position.count; j++) {
      x.fromBufferAttribute(position, j).applyMatrix4(mat);
      if (x.y > 0.93 || x.z < 0.074) continue;
      const f = Math.atan2(x.x / 0.298, x.z / 0.239) / TAU * 16, slot = Math.round(f * 8) + 128 * Math.round(x.y / 0.016);
      const d = x.z * x.z + x.x * x.x;
      if (d < (bins.get(slot)?.d ?? Infinity)) bins.set(slot, { j, d, f });
    }
    for (const { j, f } of bins.values()) {
      const i = Math.floor(f), frac = f - i;
      under.push({ point: bindPoint(o, j), a: hinges[(i + 16) % 16], b: hinges[(i + 17) % 16], frac });
    }
  });
  const radius = V(), outTangent = V();
  function liftHem(dt, snap) {
    for (const h of hinges) {
      h.load = 0;
      h.axis.copy(h.localAxis).applyQuaternion(hipQ);
      if (snap || !settings.cloth) h.stored = 0;
    }
    if (!settings.cloth) return;
    let any = false;
    for (const { point, a, b, frac } of under) {
      const p = readPoint(point);
      for (const c of legs) {
        const u = clamp3(x.subVectors(p, c.a).dot(c.d) * c.inv, 0, 1);
        x.addScaledVector(c.d, -u);
        const safe = c.r + u * c.s - 8e-3;
        if (x.lengthSq() >= safe * safe) continue;
        const d = Math.max(1e-5, x.length());
        x.divideScalar(d);
        const alongA = outTangent.crossVectors(a.axis, radius.subVectors(p, a.r.start)).dot(x);
        const alongB = outTangent.crossVectors(b.axis, radius.subVectors(p, b.r.start)).dot(x);
        const room = alongA + frac * (alongB - alongA);
        if (room < 0.044) continue;
        const lift = Math.min(0.183, (safe - d) * 1.08 / Math.max(0.112, room));
        a.load = Math.max(a.load, lift * Math.min(1, (1 - frac) * 2 + 0.26));
        b.load = Math.max(b.load, lift * Math.min(1, frac * 2 + 0.26));
        any = true;
      }
    }
    const exp = Math.exp(-dt * 23);
    for (let i = 0; i < 16; i++) {
      const h = hinges[i];
      if (!any && h.stored < 5e-5) continue;
      const next = Math.max(h.load, hinges[(i + 15) % 16].load * 0.57, hinges[(i + 1) % 16].load * 0.57);
      h.stored = snap || next >= h.stored ? next : next + (h.stored - next) * exp;
      if (h.stored < 5e-5) continue;
      const bone = h.r.b;
      bone.quaternion.premultiply(rot.setFromAxisAngle(h.localAxis, h.stored)).normalize();
      bone.updateMatrixWorld(true);
    }
  }
  const locks = ["L", "R"].map((side) => ({ row: lookup.get("sideHair" + side + "_1"), points: [], torque: V(), last: V() }));
  by("HairSide")?.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const attr = o.geometry.attributes.position;
    mat.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < attr.count; i += Math.max(1, Math.floor(attr.count / 480))) {
      x.fromBufferAttribute(attr, i).applyMatrix4(mat);
      if (x.y < 1.42) locks[x.x > 0 ? 0 : 1].points.push(bindPoint(o, i));
    }
  });
  const wisps = [], nearby = [...arms, ...trunk.slice(0, 2)].map((c, i) => {
    const [r, s] = [[0.049, 0.037], [0.036, 0.035], [0.031, 0.021]][i % 3];
    return { c, r: i < 6 ? r : 0.06, s: i < 6 ? s - r : -7e-3 };
  });
  by("HairSide")?.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const src = o.geometry, attr = src.attributes.position;
    const pts = [], drivers = /* @__PURE__ */ new Map();
    for (let j = 0; j < attr.count; j++) if (attr.getY(j) < 1.465) {
      const pt = bindPoint(o, j);
      pt.j = j;
      let col = 0;
      for (const part of pt.parts) {
        while (!src.attributes.skinWeight.getComponent(j, col)) col++;
        const index = src.attributes.skinIndex.getComponent(j, col++);
        if (!drivers.has(index)) drivers.set(index, { bone: o.skeleton.bones[index], bind: M().multiplyMatrices(o.skeleton.boneInverses[index], o.bindMatrix), map: new T.Matrix3() });
        part.basis = drivers.get(index).map.elements;
      }
      pts.push(pt);
    }
    wisps.push({ o, src, attr, pts, drivers: Array.from(drivers.values()), copy: null, dirty: false });
  });
  const away = V(), delt = V(), headInv = Q(), gradient = new T.Matrix3();
  function moveLocal(point) {
    const m = gradient.elements;
    for (let k = 0; k < 9; k++) m[k] = 0;
    for (const src of point.parts) for (let k = 0; k < 9; k++) m[k] += src.w * src.basis[k];
    if (Math.abs(gradient.determinant()) < 0.025) delt.applyQuaternion(headInv);
    else delt.applyMatrix3(gradient.invert());
    delt.clampLength(0, 0.042);
  }
  function clearWisps() {
    if (!settings.hair) return;
    orient(head, headInv).invert();
    for (const w of wisps) {
      for (const driver of w.drivers) driver.map.setFromMatrix4(mat.multiplyMatrices(inv, driver.bone.matrixWorld).multiply(driver.bind));
      for (const point of w.pts) {
        const p = readPoint(point);
        delt.setScalar(0);
        for (const { c, r, s } of nearby) {
          const u = clamp3(away.subVectors(p, c.a).dot(c.d) * c.inv, 0, 1);
          away.addScaledVector(c.d, -u);
          const radius2 = r + s * u;
          if (away.lengthSq() > (radius2 + 9e-3) ** 2) continue;
          const dist = Math.max(1e-7, away.length()), gap = radius2 - dist;
          const amount = gap > 9e-3 ? gap : (gap + 9e-3) ** 2 / 0.036;
          away.multiplyScalar(amount / dist);
          p.add(away);
          delt.add(away);
        }
        if (delt.lengthSq() < 1e-12) continue;
        if (!w.copy) {
          w.copy = w.src.clone();
          w.o.geometry = w.copy;
        }
        const j = point.j;
        moveLocal(point);
        w.copy.attributes.position.setXYZ(j, w.attr.getX(j) + delt.x, w.attr.getY(j) + delt.y, w.attr.getZ(j) + delt.z);
        w.dirty = true;
      }
      if (w.dirty) w.copy.attributes.position.needsUpdate = true;
    }
  }
  const upperLocks = /* @__PURE__ */ new Map();
  by("HairBack")?.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const { position, skinWeight, skinIndex } = o.geometry.attributes;
    const bins = /* @__PURE__ */ new Map();
    mat.multiplyMatrices(inv, o.matrixWorld);
    for (let j = 0; j < position.count; j++) {
      x.fromBufferAttribute(position, j).applyMatrix4(mat);
      if (x.y < 1.24 || x.y > 1.43 || x.z < -0.21 || Math.abs(x.x) < 0.071) continue;
      let name = "", weight = 0.12;
      for (let k = 0; k < 4; k++) {
        const v = skinWeight.getComponent(j, k);
        if (v <= weight) continue;
        const n = o.skeleton.bones[skinIndex.getComponent(j, k)].name;
        if (!/^hair\d+[LR]_1$/.test(n)) continue;
        weight = v;
        name = n;
      }
      if (!name) continue;
      const bin = name + "_" + Math.floor(x.y / 0.016) + "_" + Math.floor(x.x / 0.036);
      if (x.z > (bins.get(bin)?.z ?? -Infinity)) bins.set(bin, { name, z: x.z, j, weight });
    }
    for (const { name, j, weight } of bins.values()) {
      if (!upperLocks.has(name)) {
        const l = { row: lookup.get(name), points: [], torque: V(), last: V(), back: true };
        upperLocks.set(name, l);
        locks.push(l);
      }
      const pt = bindPoint(o, j);
      pt.weight = weight;
      upperLocks.get(name).points.push(pt);
    }
  });
  function strandContact(dt, snap) {
    if (!settings.hair) return;
    for (const l of locks) {
      const r = l.row;
      if (!r) continue;
      l.torque.setScalar(0);
      for (const point of l.points) readPoint(point);
      for (const c of arms) {
        if (Math.max(c.a.y, c.b.y) < r.start.y - 0.29) continue;
        x.subVectors(r.start, c.a);
        if (x.addScaledVector(c.d, -clamp3(x.dot(c.d) * c.inv, 0, 1)).lengthSq() > 0.098) continue;
        for (const point of l.points) {
          const p = point.p;
          const u = clamp3(x.subVectors(p, c.a).dot(c.d) * c.inv, 0, 1);
          const radius2 = c.r + u * c.s - (l.back ? 5e-3 : 6e-3);
          x.addScaledVector(c.d, -u);
          if (x.lengthSq() >= radius2 * radius2) continue;
          const dist = Math.max(1e-5, x.length());
          z.crossVectors(y.subVectors(p, r.start), x.divideScalar(dist));
          const leverage = Math.max(0.06, z.length());
          z.multiplyScalar((radius2 - dist) / (leverage * leverage * Math.max(0.4, point.weight ?? 1)));
          if (z.lengthSq() > l.torque.lengthSq()) l.torque.copy(z);
        }
      }
      l.torque.clampLength(0, l.back ? 0.123 : 0.133);
      if (l.back && l.torque.lengthSq() === 0 && l.last.lengthSq() < 1e-10) continue;
      if (snap) l.last.copy(l.torque);
      else l.last.lerp(l.torque, 1 - Math.exp(-dt * (l.last.lengthSq() < l.torque.lengthSq() ? 104 : 39)));
      const angle = l.last.length();
      if (angle < 1e-6) continue;
      orient(r.b.parent, pa).invert();
      x.copy(l.last).divideScalar(angle).applyQuaternion(pa);
      r.b.quaternion.premultiply(rot.setFromAxisAngle(x, angle)).normalize();
      r.b.updateMatrixWorld(true);
    }
  }
  const hands = ["left", "right"].map((s, i) => ({
    upper: by(s + "UpperArm"),
    lower: by(s + "LowerArm"),
    hand: by(s + "Hand"),
    sign: i ? -1 : 1,
    q1: Q(),
    q2: Q(),
    dir: V(),
    shift: 0,
    reach: 0,
    cuff: arms[3 * i + 1],
    palm: arms[3 * i + 2]
  }));
  const armQ = Q();
  function aim(b, target, offset, reach) {
    local(b, x);
    local(target, y).sub(x);
    z.copy(y).addScaledVector(offset, reach).normalize();
    orient(b.parent, pa);
    rot.setFromUnitVectors(y.normalize(), z);
    b.quaternion.premultiply(armQ.copy(pa).invert().multiply(rot).multiply(pa)).normalize();
  }
  const sternum = by("upperChest"), bindChest = M().multiplyMatrices(inv, sternum.matrixWorld);
  const unpose = M(), forward = V(), wrist = V();
  const ramp = (a, b, v) => {
    const u = clamp3((v - a) / (b - a), 0, 1);
    return u * u * (3 - 2 * u);
  };
  function sleevesByFace() {
    if (!settings.hair || settings.handClearance === false) return;
    unpose.copy(sternum.matrixWorld).invert().multiply(root.matrixWorld).premultiply(bindChest);
    forward.set(0, 0, 1).transformDirection(mat.copy(unpose).invert());
    let moved = false;
    for (const h of hands) {
      wrist.copy(h.palm.a).applyMatrix4(unpose);
      const high = ramp(1.17, 1.245, wrist.y) * ramp(0.2, 0.106, Math.abs(wrist.x)) * ramp(0.098, 0.162, wrist.z);
      const space = high * clamp3(0.3 - wrist.z, 0, 0.11);
      if (space < 5e-5) continue;
      aim(h.upper, h.lower, forward, space * 1.45);
      h.upper.updateMatrixWorld(true);
      local(h.hand, x);
      h.dir.subVectors(h.palm.a, x).addScaledVector(forward, space);
      aim(h.lower, h.hand, h.dir, 1);
      h.lower.updateMatrixWorld(true);
      moved = true;
    }
    if (moved) syncBody();
  }
  function armsAgainstHem(dt, snap) {
    for (const h of hands) {
      h.q1.copy(h.upper.quaternion);
      h.q2.copy(h.lower.quaternion);
      h.dir.copy(h.palm.a).applyMatrix4(hipInv);
      h.dir.y = 0;
      h.dir.x = h.sign * Math.max(0.13, h.sign * h.dir.x);
      h.dir.normalize().applyQuaternion(hipQ);
      h.reach = 0;
    }
    if (!settings.cloth || settings.handClearance === false) return;
    for (const point of surface) {
      const p = readPoint(point);
      for (const h of hands) {
        if (p.distanceToSquared(h.palm.a) > 0.041) continue;
        for (let j = 0; j < 2; j++) {
          const c = j ? h.palm : h.cuff;
          const u = clamp3(x.subVectors(p, c.a).dot(c.d) * c.inv, 0, 1);
          if (!j && u < 0.48) continue;
          x.addScaledVector(c.d, -u);
          const height = x.dot(h.dir);
          const radius2 = j ? 0.048 - 0.012 * u : 0.05;
          if (height < -radius2 || height > 0.064) continue;
          const chord = radius2 * radius2 - x.lengthSq() + height * height;
          if (chord <= 0) continue;
          const push = height + Math.sqrt(chord);
          h.reach = Math.max(h.reach, push);
        }
      }
    }
    let changed = false;
    for (const h of hands) {
      const reach = Math.min(0.064, h.reach);
      h.shift = snap ? reach : h.shift + (reach - h.shift) * (1 - Math.exp(-dt * (reach > h.shift ? 36 : 20)));
      if (h.shift < 5e-5) continue;
      aim(h.upper, h.hand, h.dir, h.shift * 0.55);
      h.upper.updateMatrixWorld(true);
      aim(h.lower, h.hand, h.dir, h.shift * 0.52);
      h.lower.updateMatrixWorld(true);
      changed = true;
    }
    if (changed) syncBody();
  }
  const gain = options.external ? 1 : 0.32;
  let held = false, fresh = true, elapsed = 0;
  const pressure = [], folds = [];
  const spine = by("spine"), chest = by("chest");
  by("HairBack")?.traverse((o) => {
    if (!o.isSkinnedMesh || o.morphTargetDictionary?.ShoulderClearanceL == null) return;
    const attr = o.geometry.attributes.position;
    const fold = o.morphTargetDictionary.BowEase;
    if (fold != null) folds.push({ o, key: fold, input: 0, value: 0 });
    for (let i = 0; i < 2; i++) {
      const key = o.morphTargetDictionary[i ? "ShoulderClearanceR" : "ShoulderClearanceL"];
      const samples = /* @__PURE__ */ new Map();
      for (let j = 0; j < attr.count; j++) {
        const xx = attr.getX(j) * (i ? -1 : 1), yy = attr.getY(j), zz = attr.getZ(j);
        if (xx < 6e-3 || xx > 0.2 || yy > 1.473 || yy < 1.33 || zz < -0.137) continue;
        const sector = Math.floor(xx / 0.019) * 64 + Math.floor((yy - 1.32) / 0.013);
        if (zz > (samples.get(sector)?.zz ?? -1)) samples.set(sector, { zz, j });
      }
      pressure.push({
        o,
        key,
        caps: [trunk[i], arms[i * 3]],
        input: o.morphTargetInfluences[key],
        value: 0,
        checks: [...samples.values()].map((a) => bindPoint(o, a.j))
      });
    }
  });
  function yieldAtShoulder(dt, snap) {
    for (const f of folds) {
      f.input = f.o.morphTargetInfluences[f.key];
      const bend = clamp3((spine.quaternion.x + chest.quaternion.x - 0.07) / 0.087, 0, 1);
      const amount = settings.hair > 0 ? bend * bend * (3 - 2 * bend) : 0;
      f.value = snap || !settings.hair ? amount : f.value + (amount - f.value) * (1 - Math.exp(-dt * (amount > f.value ? 48 : 13)));
      f.o.morphTargetInfluences[f.key] = Math.max(f.value, f.input);
    }
    for (const row of pressure) {
      const { o, key } = row;
      row.input = o.morphTargetInfluences[key];
      let load = 0;
      if (settings.hair > 0) for (const pt of row.checks) {
        const p = readPoint(pt);
        for (const c of row.caps) {
          const u = clamp3(x.subVectors(p, c.a).dot(c.d) * c.inv, 0, 1);
          const r = c.r + c.s * u;
          const gap = x.addScaledVector(c.d, -u).length() - r;
          load = Math.max(load, clamp3((0.012 - gap) / 0.039, 0, 1));
        }
      }
      load = load * load * (3 - 2 * load);
      const rate = load > row.value ? drape9 ? 64 : 104 : drape9 ? 13 : 18;
      row.value = snap || !settings.hair ? load : row.value + (load - row.value) * (1 - Math.exp(-dt * rate));
      o.morphTargetInfluences[key] = Math.max(row.input, row.value);
    }
  }
  function restore() {
    if (held) {
      for (const f of folds) f.o.morphTargetInfluences[f.key] = f.input;
      for (const row of pressure) row.o.morphTargetInfluences[row.key] = row.input;
      for (const w of wisps) if (w.dirty) {
        const attr = w.copy.attributes.position;
        attr.array.set(w.attr.array);
        attr.needsUpdate = true;
        w.dirty = false;
      }
      for (const r of rows) r.b.quaternion.copy(r.q);
      for (const h of hands) {
        h.upper.quaternion.copy(h.q1);
        h.lower.quaternion.copy(h.q2);
      }
    }
    held = false;
    base?.restore();
  }
  function reset() {
    restore();
    base?.reset();
    fresh = true;
    elapsed = 0;
  }
  function drive(r, dt, h, steps, snap, air) {
    const p = r.probe;
    p.now.copy(p.p).applyMatrix4(p.anchor.matrixWorld);
    if (gain < 1) p.now.lerp(x.copy(p.rest).applyMatrix4(root.matrixWorld), 1 - gain);
    if (snap) {
      p.v.setScalar(0);
      p.acc.setScalar(0);
      r.shift.setScalar(0);
      r.speed.setScalar(0);
    } else {
      x.subVectors(p.now, p.old).multiplyScalar(1 / (dt * scale.x)).clampLength(0, 14);
      p.acc.lerp(y.subVectors(x, p.v).divideScalar(dt), 1 - Math.exp(-dt * 34)).clampLength(0, 142);
      p.v.copy(x);
    }
    p.old.copy(p.now);
    const force = r.load.copy(p.acc).negate().applyQuaternion(iq);
    p.air.copy(air).addScaledVector(p.v, -0.72).applyQuaternion(iq);
    const wind = p.air.length();
    force.addScaledVector(p.air, r.air);
    if (wind > 2e-3) {
      const pulse = Math.sin(5.3 * elapsed + r.phase);
      force.x += wind * 0.41 * pulse;
      force.z += wind * 0.29 * Math.sin(8.24 * elapsed - r.phase);
    }
    if (r.kind === "skirt") {
      x.set(Math.sin(r.index * TAU / 16), 0, Math.cos(r.index * TAU / 16)).applyQuaternion(hipQ);
      const lift = wind * (0.68 + 0.31 * Math.sin(5.1 * elapsed - r.phase));
      force.addScaledVector(x, lift + 0.76 * p.air.dot(x));
      force.y += lift * 0.4;
    }
    if (drape9 && r.kind === "hair" && r.depth > 0) {
      const swirl = Math.min(5, wind) * (0.39 + 0.26 * r.depth) * (r.weighted ? 0.44 : 1);
      force.x += swirl * Math.sin(4.11 * elapsed + r.phase * 0.72);
      force.z += swirl * 0.64 * Math.sin(4.95 * elapsed - r.phase);
    }
    if (r.kind === "tail") force.y += 0.18 * wind;
    force.multiplyScalar(r.gain);
    if (r.weighted) force.addScaledVector(fall, 2.5 + r.depth * 0.78);
    const k = r.frequency * r.frequency, drag = 1 + h * (2 * r.damp * r.frequency + r.air * 0.31);
    for (let i = 0; i < steps; i++) {
      r.speed.addScaledVector(force, h).addScaledVector(r.shift, -k * h).divideScalar(drag);
      r.shift.addScaledVector(r.speed, h);
    }
    r.shift.clampLength(0, r.length * r.limit * 1.7);
    r.q.copy(r.b.quaternion);
    r.spin.identity();
  }
  function couple(group, dt, strength) {
    const blend = 1 - Math.exp(-dt * strength);
    for (const r of group) {
      if (!r.neighbours.length) continue;
      r.load.setScalar(0);
      r.correction.setScalar(0);
      let n = 0;
      for (const other2 of r.neighbours) if (other2) {
        r.load.add(other2.shift);
        r.correction.add(other2.speed);
        n++;
      }
      if (n) {
        r.load.divideScalar(n);
        r.correction.divideScalar(n);
      }
    }
    for (const r of group) if (r.neighbours.length) {
      const weight = r.weighted ? 1 - (1 - blend) * (1 - blend) : blend;
      r.shift.lerp(r.load, weight);
      r.speed.lerp(r.correction, weight);
    }
  }
  function contact(r, delta) {
    const cloth = r.kind === "skirt", locked = r.category === "hair";
    const tip = r.tip, d = r.axis;
    for (const sample of r.contacts) {
      const p = sample.p.copy(tip).add(delta).sub(r.start).multiplyScalar(sample.t).add(r.start);
      for (const { c, cap, arm } of sample.limits) {
        const along = clamp3(x.subVectors(p, c.a).dot(c.d) * c.inv, 0, 1);
        const h = Math.min(cap, c.r + c.s * along + r.radius);
        x.addScaledVector(c.d, -along);
        if (x.lengthSq() >= h * h) continue;
        const dist = Math.max(1e-5, x.length()), overlap = h - dist;
        x.divideScalar(dist);
        if (cloth) {
          const radial = arm ? -1 : 1;
          if (x.dot(r.normal) * radial < 0.25) x.lerp(y.copy(r.normal).multiplyScalar(radial), 0.66);
          if (!arm) x.y += 0.28;
        }
        x.addScaledVector(d, -d.dot(x));
        const room = x.length();
        if (room < 0.1) continue;
        x.divideScalar(room);
        const amount = Math.min(0.044, overlap / (sample.t * Math.max(0.58, room)));
        delta.addScaledVector(x, amount);
        p.addScaledVector(x, amount * sample.t);
        const speed = r.speed.dot(x);
        if (speed < 0) r.speed.addScaledVector(x, -speed);
        if (cloth) stats.skirt++;
        else if (locked) stats.hair++;
        else stats.tail++;
        if (arm) stats.arm++;
        stats.maxContact = Math.max(stats.maxContact, overlap);
      }
    }
    if (r.category === "tail") {
      if (r.depth >= 1 || r.kind === "fluke") {
        y.copy(tip).add(delta).applyMatrix4(hipInv);
        const rear = ring[0][8];
        if (rear && y.y < 0.06 && y.y > -0.285 && y.z < 0 && Math.abs(y.x) < 0.33) {
          const back = z.copy(rear.target).applyMatrix4(hipInv);
          const envelope = clamp3((-y.y + 0.05) / 0.215, 0, 1);
          const radius2 = 0.107 + (Math.max(0.191, -back.z) - 0.107) * envelope + 0.058;
          const distance = Math.hypot(y.x, y.z);
          if (distance < radius2 && distance > 1e-3) {
            z.set(y.x / distance, 0, y.z / distance).applyQuaternion(hipQ);
            delta.addScaledVector(z, Math.min(0.055, radius2 - distance));
            stats.tail++;
          }
        }
      }
      const floor = r.kind === "fluke" ? 0.055 : 0.066;
      if (tip.y + delta.y < floor) delta.y = floor - tip.y;
    }
  }
  function solve(r) {
    const b = r.b, power = clamp3(Number(settings[r.category] ?? 1), 0, 2);
    if (drape9 && r.kind === "hair" && r.depth === 0 && power > 0) {
      if (b.quaternion.x > 0.012) {
        b.quaternion.x = 0.012 + 0.061 * Math.tanh((b.quaternion.x - 0.012) / 0.094);
        b.quaternion.normalize();
      }
    }
    orient(b.parent, pa);
    r.start.copy(b.position).applyQuaternion(pa).add(local(b.parent, y));
    r.axis.copy(r.off).applyQuaternion(b.quaternion).applyQuaternion(pa).normalize();
    if (r.link) r.axis.applyQuaternion(r.link.spin);
    r.tip.copy(r.start).addScaledVector(r.axis, r.length);
    r.normal.copy(r.tip).applyMatrix4(hipInv);
    r.normal.y = 0;
    r.normal.normalize().applyQuaternion(hipQ);
    const delta = r.correction.copy(r.shift);
    delta.addScaledVector(r.axis, -delta.dot(r.axis));
    const len = delta.length(), cap = r.length * r.limit;
    if (len > 1e-8) delta.multiplyScalar(cap * Math.tanh(len / cap) / len);
    delta.multiplyScalar(power);
    if (r.kind === "skirt") {
      const inward = delta.dot(r.normal);
      if (inward < -0.014) delta.addScaledVector(r.normal, -0.014 - inward);
    }
    if (power > 0 && r.contacts.length) contact(r, delta);
    if (power > 0 && r.kind === "skirt" && r.depth === 0) {
      const index = Math.min(r.index, 16 - r.index);
      if (index >= 3 && index <= 5) {
        const h = hands[r.index < 8 ? 0 : 1];
        x.copy(h.palm.a).applyMatrix4(hipInv);
        const press = clamp3((0.293 - Math.abs(x.x)) / 0.09, 0, 1) * clamp3((0.124 - Math.abs(x.z)) / 0.085, 0, 1) * clamp3((0.09 - x.y) / 0.11, 0, 1);
        delta.addScaledVector(r.normal, -press * (index === 4 ? 0.037 : 0.02));
      }
      if (index === 2 || index === 3) {
        const side = r.index < 8 ? 1 : -1;
        x.copy(legs[side === 1 ? 0 : 2].b).applyMatrix4(hipInv);
        const load = clamp3((x.y + 0.125) / 0.19, 0, 1) * clamp3((side * x.x - 0.076) / 0.089, 0, 1);
        y.set(side, 0.42, 0).applyQuaternion(hipQ);
        delta.addScaledVector(y, load * (index === 2 ? 0.013 : 8e-3));
      }
    }
    delta.addScaledVector(r.axis, -delta.dot(r.axis));
    delta.clampLength(0, cap * (r.contacts.length ? 2.55 : 1.12));
    r.target.copy(r.axis).multiplyScalar(r.length).add(delta).normalize();
    if (power > 0 && (delta.lengthSq() > 1e-14 || r.link)) {
      r.spin.setFromUnitVectors(r.axis, r.target);
      if (r.link) r.spin.multiply(r.link.spin);
      rot.copy(pa).invert().multiply(r.spin).multiply(pa);
      b.quaternion.premultiply(rot).normalize();
    }
    r.target.multiplyScalar(r.length).add(r.start);
    b.updateMatrix();
    b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
  }
  const zero = V();
  function update(dt, air = zero) {
    if (held) throw Error("Call restore() before updating animation.");
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    if (!air) air = zero;
    if (base) base.update(dt, air);
    else root.updateWorldMatrix(true, true);
    root.matrixWorld.decompose(r0, q0, scale);
    inv.copy(root.matrixWorld).invert();
    iq.copy(q0).invert();
    const snap = fresh || dt < 1e-5 || dt > 0.125 || lastPos.distanceToSquared(r0) > 0.3025 * scale.x * scale.x || lastRot.angleTo(q0) > 1.55;
    lastPos.copy(r0);
    lastRot.copy(q0);
    fresh = false;
    if (snap) dt = 0;
    elapsed += dt;
    syncBody();
    if (waves) {
      fall.copy(down).applyQuaternion(iq).sub(x.copy(axisRef).applyQuaternion(orient(upper, pa)));
    }
    const steps = Math.max(1, Math.ceil(dt * 180 - 1e-6)), h = dt / steps;
    for (const r of rows) drive(r, dt, h, steps, snap, air);
    couple(sections, dt, 31);
    couple(hair, dt, drape9 ? 13 : 19);
    for (const r of sections) solve(r);
    for (const r of layers) solve(r);
    if (hem) liftHem(dt, snap);
    armsAgainstHem(dt, snap);
    sleevesByFace();
    for (const r of hair) solve(r);
    strandContact(dt, snap);
    clearWisps();
    yieldAtShoulder(dt, snap);
    for (const r of tail) solve(r);
    for (const r of other) solve(r);
    stats.samples++;
    held = true;
  }
  function dispose() {
    reset();
    for (const w of wisps) if (w.copy) {
      w.o.geometry = w.src;
      w.copy.dispose();
    }
    base?.dispose?.();
  }
  return { ...base, settings, update, restore, reset, dispose, tide: { rows, stats, edge, ring, hands } };
}


var TAU2 = 2 * Math.PI;
var sat2 = (x, cap) => cap * Math.tanh(x / cap);
var profile = {
  jipi: [6.48, 4.17, 0.42, 0.865, 0.0145],
  jacket: [6.64, 4.28, 0.5, 0.885, 0.0147],
  gem: [6.65, 4.35, 0.56, 0.91, 0.0135],
  claude: [5.96, 3.5, 0.49, 0.96, 0.018],
  grok: [5.45, 2.86, 0.4, 1.04, 0.0235],
  deepseek: [5.74, 3.21, 0.455, 0.96, 0.019]
};
var sportProfile = {
  jipi: [6.77, 4.46, 0.48, 0.905, 0.0136],
  gem: [6.91, 4.6, 0.59, 0.97, 0.014],
  claude: [6.1, 3.65, 0.5, 0.99, 0.0175],
  grok: [5.74, 3.02, 0.45, 1.07, 0.0225],
  deepseek: [6, 3.49, 0.494, 0.99, 0.0185]
};
function joint(root, id, part, side = "C") {
  let name = "J_Bip_" + side + "_" + part;
  if (id === "deepseek") name = side === "C" ? part[0].toLowerCase() + part.slice(1) : (side === "L" ? "left" : "right") + part;
  return root.getObjectByName(name);
}
var Osc = class {
  constructor() {
    this.reset();
  }
  reset() {
    this.x = this.v = 0;
  }
  advance(force, hz, z, h, target = 0) {
    const w = hz * TAU2;
    this.v += (force + (target - this.x) * w * w) * h;
    this.v /= 1 + 2 * z * w * h;
    this.x += this.v * h;
  }
};
function sensor(T, root, node, off, reference) {
  const last = new T.Vector3(), v = last.clone(), lastV = v.clone(), a = v.clone(), vel = v.clone(), now = v.clone(), local = v.clone();
  const start = node.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(new T.Quaternion()));
  const orient = new T.Quaternion(), inv = orient.clone(), delta = orient.clone(), grav = v.clone(), rest = off.clone();
  if (reference) rest.add(reference);
  return { local, orient, inv, vel, grav, read(dt, snap, scale) {
    orient.setFromRotationMatrix(new T.Matrix4().extractRotation(node.matrixWorld)).multiply(start);
    inv.copy(orient).invert();
    now.copy(rest).multiplyScalar(scale).applyQuaternion(orient).add(v.setFromMatrixPosition(node.matrixWorld));
    if (snap) {
      lastV.setScalar(0);
      a.setScalar(0);
    } else if (dt > 1e-6) {
      v.subVectors(now, last).multiplyScalar(1 / (scale * dt)).clampLength(0, 16);
      a.lerp(local.subVectors(v, lastV).multiplyScalar(1 / dt).clampLength(0, 100), 1 - Math.exp(-dt * 38));
      lastV.copy(v);
    }
    last.copy(now);
    local.copy(a).applyQuaternion(inv);
    vel.copy(lastV).applyQuaternion(inv);
    grav.set(0, -9.81, 0).applyQuaternion(inv);
    grav.y += 9.81;
  } };
}
// Cache the bind-space vectors shared by the two views. Only vertices in
// the seam and fitted upper dress need to evaluate the original skin again.
function localSkin(T,o,map) {
 const {geometry:g,skeleton:s,bindMatrix:bind}=o
 if(!o.isSkinnedMesh||!g.morphTargetsRelative&&g.morphAttributes.position?.length)return null
 const active=[],A=g.attributes,targets=g.morphAttributes.position||[]
 const v=new T.Vector3(),basis=new T.Matrix3().setFromMatrix4(bind)
 const xyz=[],bones=[],weights=[],morphs=targets.map(()=>({indices:[],deltas:[]}))
 const ids=new T.Vector4(),ws=new T.Vector4()
 for(let j=0;j<map.length/8;j++){

   active.push(j*3)
   v.fromBufferAttribute(A.position,j).applyMatrix4(bind).toArray(xyz,xyz.length)
   ids.fromBufferAttribute(A.skinIndex,j);ws.fromBufferAttribute(A.skinWeight,j)
   for(let i=0;i<4;i++){bones.push(ids.getComponent(i)*16);weights.push(ws.getComponent(i))}
   for(let h=0;h<targets.length;h++){
     v.fromBufferAttribute(targets[h],j)
     if(!v.lengthSq())continue
     const m=morphs[h];m.indices.push(xyz.length-3);v.applyMatrix3(basis).toArray(m.deltas,m.deltas.length)
   }
 }
 const rest=Float64Array.from(xyz),p=rest.slice(),M=new Float64Array(s.bones.length*16),inv=new T.Matrix4(),q=new T.Matrix4()
 return function apply(arr,inverse,all){
  inv.multiplyMatrices(o.matrixWorld,o.bindMatrixInverse).premultiply(inverse)
  for(let h=0;h<s.bones.length;h++)
    q.multiplyMatrices(inv,s.bones[h].matrixWorld).multiply(s.boneInverses[h]).toArray(M,h*16)
  p.set(rest)
  for(let i=0;i<morphs.length;i++){
    const w=o.morphTargetInfluences[i]
    if(!w)continue
    const {indices,deltas}=morphs[i]
    for(let j=0;j<indices.length;j++){
     const off=indices[j]
     p[off]+=deltas[j*3]*w;p[off+1]+=deltas[j*3+1]*w;p[off+2]+=deltas[j*3+2]*w
    }
  }
  for(let j=0;j<active.length;j++){
    if(!all && map[8*j+4]===1)continue
    const x=p[j*3],y=p[j*3+1],z=p[j*3+2]
    let a=0,b=0,c=0
    for(let i=4*j;i<4*j+4;i++){
      const w=weights[i];if(!w)continue
      const h=bones[i]
      a+=(M[h]*x+M[h+4]*y+M[h+8]*z+M[h+12])*w
      b+=(M[h+1]*x+M[h+5]*y+M[h+9]*z+M[h+13])*w
      c+=(M[h+2]*x+M[h+6]*y+M[h+10]*z+M[h+14])*w
    }
    const h=active[j];arr[h]=a;arr[h+1]=b;arr[h+2]=c
  }
 }
}


// Embedded NeDO clip playback. The four mixer tracks carry (weight, weighted phase, 0).
// Cage samples are int16 in hip space, one unit = 20 micrometres.
function attachNeDO(T,root,rigId,motion,options){
 const spec=root.userData?.nedoSkirt
 if(!spec||spec.v!==1||options.bake||options.nedo===false)return motion
 const k=spec.id,stride=spec.count*3,N=spec.ring
 const inv=new T.Matrix4(),local=new T.Matrix4(),hip=joint(root,rigId,'Hips')
 const vec=()=>new T.Vector3(),temp=vec(),dir=vec(),normal=vec(),across=vec(),p=vec()
 const legs=['L','R'].map(side=>({
   top:joint(root,rigId,'UpperLeg',side),knee:joint(root,rigId,'LowerLeg',side),
   a:vec(),d:vec(),invLen:0
 }))
 function array(type,str,length){
   let b
   if(Uint8Array.fromBase64)b=Uint8Array.fromBase64(str)
   else{const raw=atob(str);b=new Uint8Array(raw.length);for(let i=0;i<b.length;i++)b[i]=raw.charCodeAt(i)}
   if(b.length!==length*type.BYTES_PER_ELEMENT)throw Error('NeDO clip data length')
   return new type(b.buffer,b.byteOffset,length)
 }
 const clips=spec.clips.map(c=>({name:c.name,marker:root.getObjectByName(c.marker),max:c.count-1,data:array(Int16Array,c.points,stride*c.count)}))
 if(clips.some(c=>!c.marker)||!hip)return motion
 const shell=new T.Group();shell.name='NeDO_Playback';shell.visible=false
 const parts=spec.patches.map(b=>{
   const o=root.getObjectByName(b.mesh)
   if(!o||!o.isSkinnedMesh)throw Error('Missing NeDO mesh '+b.mesh)
   const g=o.geometry,n=g.attributes.position.count,geo=new T.BufferGeometry()
   const map=array(Float32Array,b.bind,n*8),skin=localSkin(T,o,map)
   const pos=new Float32Array(3*n),norm=new Float32Array(pos.length)
   const dyn=a=>new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage)
   for(const [key,z]of Object.entries(g.attributes))if(!['skinWeight','skinIndex','position','normal','tangent'].includes(key))geo.setAttribute(key,z)
   geo.setIndex(g.index);geo.setAttribute('position',dyn(pos));geo.setAttribute('normal',dyn(norm))
   const out=new T.Mesh(geo,o.material)
   out.name='NeDO_'+o.name;out.frustumCulled=false;out.renderOrder=o.renderOrder
   shell.add(out)
   return {o,map,skin,pos,norm,geo,out,vis:o.visible}
 })
 root.add(shell)
 const faces=[],points=new Float32Array(stride),normals=new Float32Array(stride)
 for(let j=1;j<spec.count/N;j++)for(let i=0;i<N;i++){
   const c=(j-1)*N+i,d=(j-1)*N+(i+1)%N
   if((i+j)%2)faces.push(c,c+N,d,d,c+N,d+N)
   else faces.push(c,c+N,d+N,c,d+N,d)
 }
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x))
 function recalc(index,v,n){
   n.fill(0)
   for(let t=0;t<index.length;t+=3){
     const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3
     const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2]
     const X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2]
     const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X
     n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
   }
   for(let i=0;i<n.length;i+=3){
     const x=n[i],y=n[i+1],z=n[i+2],s=1/(Math.sqrt(x*x+y*y+z*z)||1)
     n[i]=x*s;n[i+1]=y*s;n[i+2]=z*s
   }
 }
 const radius=k==='deepseek'?.081:k==='claude'?.085:.084
 function transfer(part,blend){
   const {map,pos,norm,geo,o,out,skin}=part,A=points,B=normals,row=N*3
   if(skin)skin(pos,inv,blend<1)
   else{
     local.multiplyMatrices(inv,o.matrixWorld)
     for(let i=0;i<pos.length;i+=3)o.getVertexPosition(i/3,p).applyMatrix4(local).toArray(pos,i)
   }
   for(let t=0,h=0;t<map.length;t+=8,h+=3){
     const gain=map[t+4]
     if(!gain)continue
     const a=map[t],b=map[t+1],c=a+row,d=b+row,u=map[t+2],s=1-u,f=map[t+3],q=clamp(f),r=1-q
     for(let axis=0;axis<3;axis++){
       const i=a+axis,j=b+axis,l=c+axis,m=d+axis
       const x=s*A[i]+u*A[j],y=s*A[l]+u*A[m]
       p.setComponent(axis,x+(y-x)*f)
       dir.setComponent(axis,x-y)
       across.setComponent(axis,(A[j]-A[i])*r+(A[m]-A[l])*q)
       normal.setComponent(axis,(s*B[i]+u*B[j])*r+(s*B[l]+u*B[m])*q)
     }
     p.addScaledVector(normal.normalize(),map[t+5]).addScaledVector(dir.normalize(),map[t+6]).addScaledVector(across.normalize(),map[t+7])
     if(gain!==1)p.lerp(temp.fromArray(pos,h),1-gain)
     for(let z=0;z<2;z++){
       const leg=legs[z],v=clamp(temp.subVectors(p,leg.a).dot(leg.d)*leg.invLen)
       temp.addScaledVector(leg.d,-v)
       const reach=k==='grok'?Math.max(.099-.03*smooth((v-.22)/.5),.0935-.028*clamp((v-.18)/.82)):radius*(1.068-.32*smooth((v-.16)/.88))+.004+(k==='claude'?.0185*smooth((.69-v)/.21):0)
       const ds=temp.lengthSq()
       if(ds<reach*reach&&ds>1e-12)p.addScaledVector(temp,gain*(reach/Math.sqrt(ds)-1))
     }
     if(blend<1)p.lerp(temp.fromArray(pos,h),1-blend)
     p.toArray(pos,h)
   }
   recalc(geo.index.array,pos,norm)
   geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true
   out.material=o.material;out.castShadow=o.castShadow;out.receiveShadow=o.receiveShadow
   out.layers.mask=o.layers.mask;out.visible=part.vis
 }
 function hide(){
   if(!shell.visible)return
   shell.visible=false
   for(const t of parts)t.o.visible=t.vis
 }
 const state={shell,active:false,weight:0,clip:null}
 function apply(){
   let total=0,top=0;state.clip=null
   if(motion.settings.nedo!==false)for(const clip of clips){
     const {x,y}=clip.marker.position
     const w=clamp(x*1000)
     if(w<=1e-6)continue
     if(!total)points.fill(0)
     if(w>top){state.clip=clip.name;top=w}
     const at=clamp(y/x)*clip.max,i=Math.floor(at),f=at-i
     const a=i*stride,b=Math.min(i+1,clip.max)*stride,D=clip.data
     for(let j=0;j<stride;j++)points[j]+=w*(D[a+j]+f*(D[b+j]-D[a+j]))
     total+=w
   }
   state.active=total>1e-6;state.weight=Math.min(1,total)
   if(!state.active){hide();return}
   inv.copy(root.matrixWorld).invert()
   local.multiplyMatrices(inv,hip.matrixWorld)
   const scale=1/(50000*total)
   for(let i=0;i<stride;i+=3)p.fromArray(points,i).multiplyScalar(scale).applyMatrix4(local).toArray(points,i)
   recalc(faces,points,normals)
   for(const leg of legs){
     leg.a.setFromMatrixPosition(leg.top.matrixWorld).applyMatrix4(inv)
     leg.d.setFromMatrixPosition(leg.knee.matrixWorld).applyMatrix4(inv).sub(leg.a)
     leg.invLen=1/Math.max(1e-9,leg.d.lengthSq())
   }
   for(const t of parts){
     if(!shell.visible)t.vis=t.o.visible
     transfer(t,total>.99999?1:total)
     t.o.visible=false
   }
   shell.visible=true
 }
 // A time seek must not be interpreted as several metres of motion in one tick.
 let lastMarker=null,previousTime=0
 function syncClock(dt){
   let weight=.0009,active=null,at=0
   for(const c of clips){
     const {x,y}=c.marker.position
     if(x>weight){weight=x;active=c.marker;at=c.max*clamp(y/x)/spec.hz}
   }
   if(active&&lastMarker===active&&Math.abs(at-previousTime)>Math.max(.10,4*dt))motion.reset()
   lastMarker=active;previousTime=at
 }
 motion.settings.nedo=true
 return {...motion,nedo:state,
   restore(){hide();motion.restore()},
   update(dt,air){syncClock(dt);motion.update(dt,air);apply()},
   reset(){hide();lastMarker=null;state.clip=null;state.weight=0;state.active=false;motion.reset()},
   dispose(){hide();shell.removeFromParent();for(const t of parts)t.geo.dispose();motion.dispose?.()}
 }
}

function createMotion(T, root, id, options = {}) {
  const motion = createBaseMotion(T,root,id,options)
  return attachNeDO(T,root,id,motion,options)
}
function createBaseMotion(T,root,id,options) {
  if (id === "deepseek" && !options.bake && (root.userData?.Tide2 || root.getObjectByName("hips")?.userData?.Tide2))
    return createTide(T, root, id, options, createMotionBase);
  return createMotionBase(T, root, id, options);
}
function createMotionBase(T, root, id, options = {}) {
  id = id.replace(/sport$/, "");
  if (!profile[id]) throw Error("Unknown rig " + id);
  const V = (...a) => new T.Vector3(...a), Q = () => new T.Quaternion(), by = (k) => root.getObjectByName(k);
  const reactive = !!joint(root, id, "UpperChest").userData.armFit && !!by("WorkoutTop") && (id === "gem" || id === "jipi");
  const [support, lag, zeta, drive, limit2] = reactive ? id === "jipi" ? [7.08, 3.82, 0.415, 0.955, 0.0152] : [7.12, 4.04, 0.475, 0.992, 0.0148] : by("WorkoutTop") && sportProfile[id] || profile[id];
  const c = joint(root, id, "UpperChest"), head = joint(root, id, "Head"), hips = joint(root, id, "Hips");
  const bake = !!options.bake, ext = !!options.external, live = !ext && !bake;
  const sleeve = ext ? sleeveDriver(T, root, id) : null;
  const deep = id === "deepseek", grok = id === "grok", basic = !deep && !grok;
  root.updateWorldMatrix(true, true);
  const bindRoot = root.getWorldQuaternion(Q()), Cinv = c.getWorldQuaternion(Q()).invert().multiply(bindRoot);
  const settings = { hair: 1, cloth: 1, bust: 1, ...options };
  const sport = !!by("WorkoutTop");
  const coupled = deep && sport && !!by("upperChest")?.userData.linkedPanel;
  const common = V();
  const pleats = live && (id === "gem" || id === "claude" && !sport);
  const aux = pleats ? createCharacterPhysics(T, root, { bust: false, hair: false, jacket: false, jointFallback: false, authoredSeat: true, clearance: id === "claude" ? 0.012 : 0, hemGain: 1.16, air: 1.24 }) : ext && basic ? createCharacterPhysics(T, root, { bust: false, hairGain: 1.08, clearance: id === "claude" ? 0.012 : 0, hemGain: 1.12, air: 1.1 }) : null;
  const drape = !options.__tide2 && deep && ext && !sport ? longDress(T, root, hips) : null;
  const tide = !options.__tide2 && deep && !bake ? createDeepseekPhysics(T, root, deep_default.physics) : null;
  const lookup = /* @__PURE__ */ new Map(), joints = [], shapes = [], hems = [];
  function own(b, path, kind) {
    if (!b) return;
    let row = { b, path, kind, initial: b[path].clone(), old: b[path].clone() };
    joints.push(row);
    return row;
  }
  root.traverse((o) => {
    if (o.name) lookup.set(o.name, o);
    const j = o.morphTargetDictionary?.HemRise;
    if (j != null) hems.push({ o, j, old: [0, 0], y: new Osc(), x: new Osc(), probe: sensor(T, root, hips, V(0, 0.105, 0.044)) });
    const i = o.morphTargetDictionary?.DrapeLift_L;
    if (i != null) shapes.push({ o, i, old: Array(o.morphTargetDictionary.DrapeSupport != null ? 5 : 4).fill(0) });
  });
  const rib = joint(root, id, "Chest") || c, baseOrigin = c.getWorldPosition(V()), baseScale = root.getWorldScale(V()).x;
  const [height, reach, clearance] = {
    grok: sport ? [-0.142, 0.11, 37e-4] : [-0.108, 0.113, 31e-4],
    gem: sport ? [-0.104, 0.084, 46e-4] : [-0.111, 0.087, 49e-4],
    jipi: [sport ? -0.07 : -0.065, sport ? 0.082 : 0.077, sport ? 44e-4 : 49e-4],
    jacket: [-0.068, 0.082, 56e-4],
    claude: [-0.082, 0.078, sport ? 4e-3 : 43e-4],
    deepseek: [-0.066, sport ? 0.086 : 0.091, sport ? 4e-3 : 36e-4]
  }[id];
  const origin = V(), relative = V();
  const patch = (sign, lateral, rise, slope) => {
    const off = V(sign * lateral, height + rise, reach - rise * 0.56);
    const bind = rib.worldToLocal(off.clone().multiplyScalar(baseScale).applyQuaternion(bindRoot).add(baseOrigin));
    const normal = V(sign * (lateral - 0.035) * 4, slope, 1).normalize();
    return { off, bind, normal, shift: 0 };
  };
  const sides = [1, -1].map((sign) => {
    const k = "J_Sec_" + (sign === 1 ? "L" : "R") + "_Bust", p = by(k + "1"), f = by(k + "2");
    return {
      sign,
      contact: 0,
      pads: [patch(sign, 0.036, 3e-3, 0.83), patch(sign, 0.061, 0, 1.16), patch(sign, 0.088, 6e-3, 0.91)],
      probe: sensor(T, root, c, V(0.061 * sign, id === "jipi" ? sport ? -7e-3 : -3e-3 : id === "jacket" ? -6e-3 : -0.023, grok ? 0.119 : 0.105)),
      base: own(p, "position", "bust"),
      rotation: own(p, "quaternion", "bust"),
      tip: own(f, "position", "bust"),
      x: new Osc(),
      y: new Osc(),
      z: new Osc(),
      down: new Osc(),
      slide: new Osc(),
      depth: new Osc(),
      low: V(),
      up: V()
    };
  });
  const contact = armContact(T, root, c, (part, side) => joint(root, id, part, side), sides);
  const kneeFans = [];
  if (deep) for (const s of ["L", "R"]) {
    const shin = joint(root, id, "LowerLeg", s);
    for (const pct of [50, 75]) {
      const fan = by("J_Adj_" + s + "_LowerLegFan" + pct);
      if (shin && fan) kneeFans.push({ shin, inv: shin.quaternion.clone().invert(), j: own(fan, "quaternion", "leg"), t: pct / 100 });
    }
  }
  const rows = [], anchors = /* @__PURE__ */ new Map();
  function chain(b, domain, index, count, amplitude2, freq, damp, side = 0, hem = false, bob = false) {
    if (pleats && hem) return;
    const pivot = domain === "hair" ? head : hips;
    const key = domain + ":" + side;
    if (!anchors.has(key)) {
      const start = live ? root : pivot;
      const height2 = live ? domain === "hair" ? 1.49 : 0.94 : 0;
      anchors.set(key, sensor(T, root, start, V(side * (domain === "hair" ? 0.076 : 0.105), height2, domain === "hair" ? -0.059 : 0.038)));
    }
    const cell = own(b, bob ? "position" : "quaternion", domain);
    const d = index / count;
    rows.push({
      b,
      cell,
      probe: anchors.get(key),
      x: new Osc(),
      z: new Osc(),
      side,
      hem,
      bob,
      domain,
      reach: amplitude2 * (0.35 + 0.65 * d),
      hz: freq * (1.27 - 0.42 * d),
      damp,
      depth: d
    });
  }
  if (!options.__tide2 && (!aux || pleats) && !(live && deep)) {
    for (const [n, b] of lookup) {
      let m;
      if (m = /^Finish_Bob_(L|R|Back)$/.exec(n)) chain(b, "hair", 1, 1, 0.012, 4.12, 0.57, m[1] === "Back" ? 0 : m[1] === "L" ? 1 : -1, false, true);
      else if ((m = /^Sway_Hair_([LRB])(\d+)_(\d)$/.exec(n)) && +m[3] > 1) chain(b, "hair", +m[3], 4, m[2] === "42" ? 0.024 : 0.052, 2.89, 0.5, m[1] === "B" ? 0 : m[1] === "L" ? 1 : -1);
      else if (m = /^J_Sec_(Hair|Side)_([LR])_(\d)$/.exec(n)) chain(b, "hair", +m[3], 4, m[1] === "Hair" ? 0.083 : 0.029, 3.39, 0.5, m[2] === "L" ? 1 : -1);
      else if (m = /^J_Sec_([LR])_(Tail[ABC]?|Side)(\d)/.exec(n)) chain(b, "hair", +m[3], m[2] === "Tail" ? 7 : 5, m[2] === "Tail" ? 0.048 : m[2] === "Side" ? 0.017 : 0.028, m[2] === "Side" ? 4.55 : 3.13, 0.55, m[1] === "L" ? 1 : -1);
      else if (m = /^hair\d+([LR])_(\d)/.exec(n)) chain(b, "hair", +m[2], 4, 0.044, 2.84, 0.55, m[1] === "L" ? 1 : -1);
      else if (m = /^Sway_Jacket_(front|back|edge)_(left|right)_(\d)$/.exec(n)) chain(b, "cloth", +m[3], 2, m[1] === "edge" ? 0.022 : 0.078, 3.55, 0.59, m[2] === "left" ? 1 : -1);
      else if (m = /^J_Sec_Jacket_([LR])([ABCD])([12])$/.exec(n)) chain(b, "cloth", +m[3], 2, 0.072, 3.05, 0.53, m[1] === "L" ? 1 : -1);
      else if (m = /^J_Sec_([LR])_(Sleeve|Strap|Ribbon)(\d)$/.exec(n)) chain(b, "cloth", +m[3], 2, 0.041, 3.39, 0.61, m[1] === "L" ? 1 : -1);
      else if (m = /^Sway_Ribbon_(\d)_(\d)$/.exec(n)) chain(b, "cloth", +m[2], 2, 0.085, 3.95, 0.53, +m[1] ? 1 : -1);
      else if (m = /^J_Sec_Skirt_(\d+)_(3|4)$/.exec(n)) chain(b, "cloth", +m[2] - 2, 2, +m[2] === 3 ? 0.018 : 0.044, 2.85, 0.5, Math.sin(+m[1] * TAU2 / 24), true);
      else if (m = /^skirt(\d+)_(3)$/.exec(n)) chain(b, "cloth", 1, 1, 0.029, 2.68, 0.54, Math.sin(+m[1] * TAU2 / 16), true);
      else if (m = /^neckBow([LR])$/.exec(n)) chain(b, "cloth", 1, 1, 0.053, 4.04, 0.53, m[1] === "L" ? 1 : -1);
    }
  }
  let fresh = true, held = false;
  const acc = V(), v = V(), vec = V(), tmp = V(), rot = Q(), q = Q(), parent = Q(), r0 = Q(), pos = V(), oldPos = V(), oldQ = Q(), wind = V();
  function restore() {
    if (!held) return;
    for (const k of joints) k.b[k.path].copy(k.old);
    for (const { o, i, old } of shapes) for (let j = 0; j < old.length; j++) o.morphTargetInfluences[i + j] = old[j];
    for (const { o, j, old } of hems) {
      o.morphTargetInfluences[j] = old[0];
      o.morphTargetInfluences[j + 1] = old[1];
    }
    sleeve?.restore();
    contact?.restore();
    drape?.restore();
    aux?.restore();
    tide?.restore();
    held = false;
  }
  function reset() {
    restore();
    fresh = true;
    contact?.reset();
    aux?.reset();
    tide?.reset();
  }
  function update(dt, air) {
    if (held) throw Error("Call restore() before updating animation.");
    sleeve?.apply();
    root.updateWorldMatrix(true, true);
    const scale = root.getWorldScale(tmp).x;
    pos.setFromMatrixPosition(root.matrixWorld);
    root.getWorldQuaternion(r0);
    let snap = fresh || !(dt > 1e-7) || dt > 0.125 || oldPos.distanceTo(pos) > 0.55 * scale || r0.angleTo(oldQ) > 1.55;
    oldPos.copy(pos);
    oldQ.copy(r0);
    fresh = false;
    if (snap) dt = 0;
    const steps = Math.max(1, Math.ceil(dt * 120 - 1e-5)), h = dt / steps;
    if (air) wind.copy(air);
    else wind.setScalar(0);
    if (aux) {
      aux.settings.skirt = !!settings.cloth;
      aux.settings.jacket = !pleats && !!settings.cloth;
      aux.settings.hair = !pleats && !!settings.hair;
      aux.update(dt, wind);
    }
    if (tide) {
      if (snap) tide.reset();
      tide.wind.copy(wind);
      tide.gain = 0.77;
      tide.update(dt);
      for (const r2 of tide.rows) if (!(r2.kind === "hair" || r2.kind === "side" ? settings.hair : settings.cloth)) r2.b.quaternion.copy(r2.q);
    }
    drape?.update();
    for (const k of joints) k.old.copy(k.b[k.path]);
    for (const { o, i, old } of shapes) for (let j = 0; j < old.length; j++) old[j] = o.morphTargetInfluences[i + j];
    for (const { shin, inv, j, t } of kneeFans) {
      rot.copy(shin.quaternion).multiply(inv);
      j.b.quaternion.identity().slerp(rot, t).multiply(j.initial).normalize();
    }
    held = true;
    origin.setFromMatrixPosition(c.matrixWorld);
    const sharedDrop = (sides[0].down.x + sides[1].down.x) * 0.5;
    for (const s of sides) s.probe.read(dt, snap, scale);
    if (coupled) common.addVectors(sides[0].probe.local, sides[1].probe.local).multiplyScalar(0.5);
    for (const s of sides) {
      const { x, y, z, down, slide, depth, probe: p, up, low } = s;
      if (snap) for (const t of [x, y, z, down, slide, depth]) t.reset();
      acc.copy(p.grav).sub(p.local);
      if (coupled) acc.addScaledVector(p.local, 0.78).addScaledVector(common, -0.78);
      for (const pad of s.pads) {
        relative.copy(pad.bind).applyMatrix4(rib.matrixWorld).sub(origin).multiplyScalar(1 / scale).applyQuaternion(p.inv).sub(pad.off);
        pad.shift = sat2(relative.dot(pad.normal), 0.012);
      }
      for (let i = 0; i < steps; i++) {
        y.advance(drive * (acc.y + 0.055 * acc.z), support, 0.82, h);
        x.advance(0.41 * acc.x, support + 0.68, 0.77, h);
        z.advance(0.46 * acc.z - 0.084 * acc.y, support + 0.56, 0.79, h);
        const slack = Math.min(1, Math.abs(down.x) / limit2);
        const tension = (sport ? 0.16 : 0.11) * slack ** 2;
        let fy = 0, fz = 0, fx = 0;
        s.contact = 0;
        for (const pad of s.pads) {
          const n = pad.normal;
          const overlap = pad.shift - clearance - (n.y * down.x + n.z * depth.x + n.x * slide.x);
          if (overlap <= 0) continue;
          const speed = n.y * down.v + n.z * depth.v + n.x * slide.v;
          const area = overlap / (overlap + 28e-4);
          const response = area * (overlap * (sport ? 985 : 820) - Math.min(speed, 0) * 12) / s.pads.length;
          s.contact += area / s.pads.length;
          fy += n.y * response;
          fz += n.z * response;
          fx += n.x * response;
        }
        down.advance(fy + drive * ((grok ? 0.558 : reactive ? 0.575 : 0.49) * acc.y + 0.048 * acc.z), lag * (1 + tension), zeta + 0.056 * slack, h, 1.12 * y.x + 0.12 * sharedDrop);
        slide.advance(fx + (reactive ? 0.258 : 0.21) * acc.x, lag + 0.66, 0.56, h, 1.2 * x.x);
        depth.advance(fz + 0.215 * acc.z, lag + 0.56, 0.56, h, 1.22 * z.x - 0.164 * down.x);
      }
      let gain = settings.bust;
      low.set(sat2(slide.x, 88e-4), sat2(down.x, down.x < 0 ? limit2 : 0.84 * limit2), sat2(depth.x, 72e-4)).multiplyScalar(gain);
      up.set(sat2(x.x, 36e-4), sat2(y.x, limit2 * 0.43), sat2(z.x, 4e-3)).multiplyScalar(gain * (reactive ? 0.56 : 0.68));
      if (s.base) {
        s.base.b.position.copy(s.base.initial).add(v.copy(up).applyQuaternion(Cinv));
        rot.setFromEuler(new T.Euler(-low.y * 1.28, up.x * 1.2, s.sign * up.y * 0.54));
        q.copy(Cinv).multiply(rot).multiply(parent.copy(Cinv).invert());
        s.rotation.b.quaternion.copy(q).multiply(s.rotation.initial);
        s.base.b.updateWorldMatrix(false, false);
        if (s.tip) {
          s.base.b.getWorldQuaternion(parent).invert();
          v.subVectors(low, up);
          v.x += s.sign * sat2(-low.y * 0.082, 18e-4);
          v.applyQuaternion(p.orient).applyQuaternion(parent);
          s.tip.b.position.copy(s.tip.initial).add(v);
        }
      }
    }
    for (const { o, j, old, x, y, probe: p } of hems) {
      const w = o.morphTargetInfluences;
      old[0] = w[j];
      old[1] = w[j + 1];
      p.read(dt, snap, scale);
      if (snap) {
        x.reset();
        y.reset();
      }
      vec.copy(wind).applyQuaternion(p.inv).addScaledVector(p.vel, -0.55);
      for (let i = 0; i < steps; i++) {
        y.advance(-0.68 * p.local.y - 0.19 * p.local.z + 0.87 * Math.abs(vec.z), 4.42, 0.52, h);
        x.advance(-0.52 * p.local.x + 0.99 * vec.x, 3.86, 0.56, h);
      }
      w[j] = sat2(92 * y.x, 1) * settings.cloth;
      w[j + 1] = sat2(90 * x.x, 1) * settings.cloth;
    }
    const [l, r] = sides;
    for (const { o, i } of shapes) {
      const w = o.morphTargetInfluences;
      w[i] = l.low.y / 0.018;
      w[i + 1] = r.low.y / 0.018;
      w[i + 2] = (l.low.x + r.low.x) / 0.016;
      w[i + 3] = (l.low.z + r.low.z) / 0.018;
      if (o.morphTargetDictionary.DrapeSupport != null) w[i + 4] = (l.up.y + r.up.y) / 0.02;
    }
    for (const a of anchors.values()) a.read(dt, snap, scale);
    for (const row of rows) {
      const { b, probe: p, cell, x, z, hz, damp, reach: reach2, depth: d, hem, bob, side } = row;
      if (snap) {
        x.reset();
        z.reset();
      }
      const factor = live ? 1 : ext ? 0.94 : 0.58;
      vec.copy(wind).applyQuaternion(p.inv).addScaledVector(p.vel, live ? -0.65 : -0.18);
      const fx = -p.local.x + 0.16 * side * p.local.y + vec.x * 2.6;
      const fz = -p.local.z + (0.19 + 0.18 * d) * p.local.y + vec.z * 2.2;
      for (let i = 0; i < steps; i++) {
        x.advance(factor * fx, hz, damp, h);
        z.advance(factor * fz, hz, damp, h);
      }
      const mul = settings[row.domain] * (hem ? 0.78 : 1);
      b.parent.getWorldQuaternion(parent).invert();
      if (bob) {
        tmp.set(sat2(x.x, 0.012), sat2(-0.3 * z.x, 4e-3), sat2(z.x, 0.012)).multiplyScalar(mul);
        b.position.copy(cell.old).add(tmp.applyQuaternion(p.orient).applyQuaternion(parent));
      } else {
        const angleX = sat2(-z.x * 3.9, reach2) * mul, angleZ = sat2(x.x * 3.9, reach2) * mul;
        rot.setFromEuler(new T.Euler(angleX, hem ? angleZ * 0.33 : 0, angleZ));
        parent.multiply(p.orient);
        q.copy(parent).multiply(rot).multiply(parent.invert());
        b.quaternion.copy(q).multiply(cell.old).normalize();
      }
    }
    root.updateMatrixWorld(true);
    contact?.update(dt, scale, snap, settings.pressure ?? 1);
  }
  return { contact, restore, reset, update, settings, joints, shapes, hems, sides, rows, dispose: reset };
}


var clamp4 = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x));
function legSolver(T) {
  const V = () => new T.Vector3(), Q = () => new T.Quaternion();
  const a = V(), b = V(), c = V(), to = V(), axis = V(), pole = V(), knee = V(), v = V(), w = V();
  const footQ = Q(), rot = Q(), parent = Q(), local = Q();
  function aim(bone, from, goal) {
    bone.parent.getWorldQuaternion(parent);
    rot.setFromUnitVectors(from.normalize(), goal.normalize());
    bone.quaternion.premultiply(local.copy(parent).invert().multiply(rot).multiply(parent));
    bone.updateMatrixWorld(true);
  }
  return ({ top, mid, foot }, offset) => {
    if (offset.lengthSq() < 1e-10) return;
    a.setFromMatrixPosition(top.matrixWorld);
    b.setFromMatrixPosition(mid.matrixWorld);
    c.setFromMatrixPosition(foot.matrixWorld);
    foot.getWorldQuaternion(footQ);
    axis.subVectors(c, a).normalize();
    pole.subVectors(b, a);
    pole.addScaledVector(axis, -pole.dot(axis));
    const bend = pole.length();
    const forward = new T.Vector3(0, 0, 1);
    let hip = top;
    while (hip.parent && !hip.parent.isScene) hip = hip.parent;
    forward.applyQuaternion(hip.quaternion);
    forward.addScaledVector(axis, -forward.dot(axis)).normalize();
    if (bend < 0.012 || pole.dot(forward) < 0) pole.copy(forward);
    else pole.normalize().lerp(forward, 0.33).normalize();
    const u = b.distanceTo(a), l = c.distanceTo(b);
    to.copy(c).addScaledVector(offset, 1);
    axis.subVectors(to, a);
    const d = clamp4(axis.length(), Math.abs(l - u) + 5e-3, u + l - 2e-4);
    axis.normalize();
    pole.addScaledVector(axis, -pole.dot(axis)).normalize();
    const h = (u * u - l * l + d * d) / (2 * d);
    knee.copy(a).addScaledVector(axis, h).addScaledVector(pole, Math.sqrt(Math.max(0, u * u - h * h)));
    to.copy(a).addScaledVector(axis, d);
    aim(top, v.subVectors(b, a), w.subVectors(knee, a));
    b.setFromMatrixPosition(mid.matrixWorld);
    c.setFromMatrixPosition(foot.matrixWorld);
    aim(mid, v.subVectors(c, b), w.subVectors(to, b));
    foot.quaternion.copy(mid.getWorldQuaternion(parent).invert()).multiply(footQ);
    foot.updateMatrixWorld(true);
  };
}


function createBoxer(T, root, id, { previous = false } = {}) {
  const v = (...p) => new T.Vector3(...p), q = () => new T.Quaternion(), pos = (b) => v().setFromMatrixPosition(b.matrixWorld);
  const get = (n, s) => joint(root, id, n, s), mat = () => new T.Matrix4();
  const sat3 = (x) => Math.max(0, Math.min(1, x)), smooth2 = (x) => sat3(x) ** 2 * (3 - 2 * sat3(x));
  const hips = get("Hips"), chest = get("UpperChest"), spine = get("Spine"), ribs = get("Chest"), neck = get("Neck"), ik = legSolver(T);
  const sport = !!root.getObjectByName("WorkoutTop");
  const clearance = { jacket: 0.52, gem: sport ? 0.44 : 0, jipi: sport ? 0.052 : 0, claude: sport ? previous ? 0.62 : 0.72 : previous ? 0.02 : 0.21, deepseek: sport ? 0.27 : 0.5, grok: sport || previous ? 0 : 0.7 }[id];
  const sleeve = previous ? null : sleeveDriver(T, root, id);
  const bones = /* @__PURE__ */ new Set([hips, spine, ribs, chest, neck]);
  root.updateMatrixWorld(true);
  const define = (d, up) => {
    const z = d.clone().normalize(), x = v().crossVectors(up, z).normalize(), y = v().crossVectors(z, x);
    return q().setFromRotationMatrix(mat().makeBasis(x, y, z));
  };
  const arms = ["L", "R"].map((s, i) => {
    const sign = i ? -1 : 1, upper = get("UpperArm", s), lower = get("LowerArm", s), hand = get("Hand", s), shoulder = get("Shoulder", s);
    const leg = { top: get("UpperLeg", s), mid: get("LowerLeg", s), foot: get("Foot", s) };
    for (const b of [upper, lower, hand, shoulder, ...Object.values(leg)]) bones.add(b);
    const finger = (key, j) => get(key + (id === "deepseek" ? (key === "Thumb" ? ["Metacarpal", "Proximal", "Distal"] : ["Proximal", "Intermediate", "Distal"])[j] : j + 1), s);
    const radial = pos(finger("Index", 0)).sub(pos(finger("Little", 0))).normalize();
    const d = pos(finger("Middle", 0)).sub(pos(hand)).normalize();
    const palm = define(d, radial).invert().multiply(hand.getWorldQuaternion(q()));
    const curl = [];
    for (const [index, key] of ["Index", "Middle", "Ring", "Little", "Thumb"].entries()) {
      for (let j = 0; j < 3; j++) {
        const b = finger(key, j);
        if (!b) continue;
        bones.add(b);
        const axis = (index === 4 ? radial.clone().multiplyScalar(0.72).addScaledVector(d, -0.7).normalize() : radial.clone()).applyQuaternion(b.getWorldQuaternion(q()).invert());
        const theta = index === 4 ? [0.32, 0.6, 0.62][j] : [1.14 + index * 0.043, 1.43, 1.04][j];
        curl.push([b, b.quaternion.clone().multiply(q().setFromAxisAngle(axis, -sign * theta))]);
      }
    }
    return { thumb: [0, 1, 2].map((j) => finger("Thumb", j)), index: finger("Index", 1), sign, upper, lower, hand, shoulder, palm, curl, leg, plant: pos(leg.foot).sub(pos(hips)), footRot: leg.foot.getWorldQuaternion(q()) };
  });
  const keep = [hips.position, ...Array.from(bones, (b) => b.quaternion)].map((x) => [x, x.clone()]);
  const saved = keep.map(([x]) => [x, x.clone()]);
  let active = false;
  function restore() {
    if (active) {
      sleeve?.restore();
      for (const [x, y] of saved) x.copy(y);
      active = false;
    }
  }
  function globalRotation(b, turn) {
    const parent = b.parent.getWorldQuaternion(q());
    b.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
    b.updateMatrixWorld(true);
  }
  const rotate = (bone, pitch, yaw, roll) => globalRotation(bone, q().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")));
  const align = (bone, child, target) => globalRotation(bone, q().setFromUnitVectors(pos(child).sub(pos(bone)).normalize(), target.normalize()));
  const pulse = (t, peak, a, b) => smooth2((t - peak + a) / a) * smooth2((peak + b - t) / b);
  function apply(seconds) {
    restore();
    for (const [x, y] of saved) y.copy(x);
    active = true;
    for (const [x, y] of keep) x.copy(y);
    root.updateMatrixWorld(true);
    const t = seconds % 4;
    const L = (dt) => pulse(t + dt, 0.62, 0.22, 0.265) + pulse(t + dt, 2.28, 0.185, 0.22) + pulse(t + dt, 2.71, 0.19, 0.215);
    const R = (dt) => pulse(t + dt, 1.065, 0.25, 0.31) + pulse(t + dt, 3.14, 0.23, 0.325);
    const slip = pulse(t, 1.69, 0.39, 0.41) + 0.66 * pulse(t, 3.64, 0.3, 0.32);
    const bob = Math.cos(4 * Math.PI * (t - 0.036)), rock = Math.sin(2 * Math.PI * t);
    const shift = v(0.013 * rock - 0.036 * slip + 0.036 * R(0.083) - 0.023 * L(0.084), -0.067 + 0.013 * bob - 0.049 * slip + 0.012 * R(0.042), 6e-3 + 0.012 * rock + 0.017 * L(0.08) + 0.023 * R(0.08));
    const zero = pos(hips);
    const twist = -0.27 - 0.21 * L(0.052) + 0.66 * R(0.05) + 0.066 * slip;
    const pelvis = -0.16 - 0.09 * L(0.094) + 0.32 * R(0.096);
    hips.position.copy(hips.parent.worldToLocal(zero.clone().add(shift)));
    rotate(hips, 0, pelvis, 0);
    const upright = id === "claude" && sport && !previous;
    rotate(spine, (upright ? 0.014 : 0.068) + slip * 0.072, (twist - pelvis) * 0.54, 0.07 * slip);
    rotate(ribs, (upright ? 4e-3 : 0.024) + slip * 0.055, (twist - pelvis) * 0.46, -0.028 * L(0) + 0.044 * R(0) + 0.076 * slip);
    rotate(neck, upright ? -0.023 : 0.025, -twist * 0.86, -slip * 0.096);
    for (const [i, a] of arms.entries()) {
      const { sign, upper, lower, shoulder, leg, hand, curl, palm } = a;
      const j = i ? R(0) : L(0), advance = i ? R(0.03) : L(0.03), opp = i ? L(0) : R(0);
      const plant = zero.clone().add(a.plant);
      plant.x = zero.x + sign * Math.max(0.148, Math.abs(a.plant.x));
      plant.z += i ? -0.161 : 0.163;
      ik(leg, plant.sub(pos(leg.foot)));
      leg.foot.quaternion.copy(leg.mid.getWorldQuaternion(q()).invert()).multiply(q().setFromAxisAngle(v(0, 1, 0), i ? -0.29 : 0.075)).multiply(a.footRot);
      rotate(shoulder, 0, -sign * (0.085 + 0.21 * advance), sign * (0.035 + 0.116 * advance));
      const A = pos(upper), u = A.distanceTo(pos(lower)), l = pos(lower).distanceTo(pos(hand)), span = l + u;
      const guard = pos(chest).add(v(sign * ((i ? 0.139 : 0.144) + 0.012 * clearance + 0.018 * opp), 0.15 + 0.022 * opp + (i ? 0.011 : 0), (i ? 0.17 : 0.211) + 0.065 * clearance + 0.025 * opp));
      const target = A.clone().addScaledVector(v(-sign * (i ? 0.21 : 0.17), id === "deepseek" ? 0.216 : 0.16, 0.977).normalize(), span * (id === "deepseek" ? 0.968 : 0.988));
      const axis = guard.lerp(target, j).sub(A);
      const distance = Math.min(span * 0.988, Math.max(span * 0.355, axis.length()));
      axis.normalize();
      const pole = v(sign * (0.52 + clearance * (1 + 0.36 * opp + 1.2 * j * (1 - j)) + (upright ? 0.46 : 0.28) * opp + 0.24 * j), -1, -0.17);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const h = (u * u - l * l + distance * distance) / (2 * distance);
      const bend = axis.clone().multiplyScalar(h).addScaledVector(pole, Math.sqrt(Math.max(0, u * u - h * h)));
      align(upper, lower, bend.clone());
      const fore = axis.clone().multiplyScalar(distance).sub(bend).normalize();
      align(lower, hand, fore.clone());
      const fingers = fore.clone().lerp(v(0, 0.96, 0.3), 0.25 * (1 - j)).normalize();
      const thumbEdge = v(-sign * (0.32 + j * 0.73), 0.17 + 0.38 * j, -0.96 * (1 - j));
      hand.quaternion.copy(lower.getWorldQuaternion(q()).invert()).multiply(define(fingers, thumbEdge)).multiply(palm);
      for (const [b, rotation] of curl) b.quaternion.copy(rotation);
      hand.updateMatrixWorld(true);
      const inward = v(-sign, 0, 0).applyQuaternion(define(fingers, thumbEdge));
      const tip = pos(a.index).addScaledVector(inward, 0.013).addScaledVector(fingers, -0.015);
      align(a.thumb[0], a.thumb[1], tip.clone().sub(pos(a.thumb[0])));
      align(a.thumb[1], a.thumb[2], tip.sub(pos(a.thumb[1])));
    }
    sleeve?.apply();
    root.updateMatrixWorld(true);
  }
  return { apply, restore, duration: 4 };
}


function showEquipment(root, clip) {
  const spear = root.getObjectByName("spear");
  if (!spear) return;
  spear.visible = !!clip?.tracks.some((t) => t.name === "spear.position");
  const flask = root.getObjectByName("Flask");
  if (flask) flask.visible = clip?.name === "drink";
}


function applySkin(root, k = 1) {
  const done = /* @__PURE__ */ new Set();
  root.traverse((o) => {
    for (const m of [o.material].flat()) {
      if (m && !done.has(m) && m.name === "Stocking") {
        done.add(m);
        sheer(m);
      }
      if (!m || done.has(m) || !/^(Skin|FaceSkin)$/.test(m.name)) continue;
      done.add(m);
      m.shadowSide = 0;
      const f = m.name === "FaceSkin";
      m.onBeforeCompile = (s) => {
        s.uniforms.uSss = { value: k };
        s.uniforms.uSh = { value: f ? [0.6, 0.47, 0.47] : [0.32, 0.21, 0.205] };
        s.fragmentShader = "uniform float uSss;\nuniform vec3 uSh;\n" + s.fragmentShader.replace("#include <lights_physical_pars_fragment>", THREE_CHUNK()).replace("#include <lights_fragment_begin>", SHADOW()).replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= mix( vec3( 1. ), vec3( 1.20, 1.15, 1.19 ), uSss );");
      };
      m.customProgramCacheKey = () => "skin" + k + f;
      m.needsUpdate = true;
    }
  });
}
var sheer = (m) => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "diffuseColor.rgb *= mix( vec3( .60, .54, .58 ), vec3( 1.24, 1.16, 1.17 ), smoothstep( .05, .95, saturate( dot( normal, normalize( vViewPosition ) ) ) ) );\n#include <lights_physical_fragment>");
  };
  m.customProgramCacheKey = () => "sheer";
  m.needsUpdate = true;
};
var CH;
var setChunk = (c) => {
  CH = c;
};
var SHADOW = () => CH.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/, "directLight.color *= mix( uSh * uSss, vec3( 1. ), $1 );");
var THREE_CHUNK = () => CH.lights_physical_pars_fragment.replace("vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );", `vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material ) * mix( .06, 1., smoothstep( .04, .42, dot( geometryNormal, geometryViewDir ) ) ) * mix( .10, 1., smoothstep( -.75, .15, dot( directLight.direction, geometryViewDir ) ) ) * clamp( dotNL / max( sc_, .02 ), 0., 1. );   // \uBC88\uC9C4 \uBE5B\uC740 \uC815\uBC18\uC0AC\uC5D0 \uC4F0\uC9C0 \uC54A\uB294\uB2E4(\uBE44\uAEF4\uAC04 \uC790\uB9AC\uC5D0\uC11C \uAC12\uC774 \uD284\uB2E4). \uB4B7\uBE5B\uC774 \uC0B4\uC5D0\uC11C \uD558\uC597\uAC8C \uD280\uC9C0 \uC54A\uAC8C`).replace("vec3 irradiance = dotNL * directLight.color;", `
  float nl_ = dot( geometryNormal, directLight.direction );
  float w_ = .16 * uSss;                                                                    // \uACBD\uACC4 \uB108\uBA38\uAE4C\uC9C0 \uBC88\uC9C0\uB294 \uD3ED
  float sc_ = smoothstep( 0., 1., clamp( ( nl_ + w_ ) / ( 1. + w_ ) * 1.6, 0., 1. ) ) * .35 + clamp( ( nl_ + w_ ) / ( 1. + w_ ), 0., 1. ) * .65;
  vec3 tn_ = mix( vec3( 1.04, .90, .92 ), vec3( 1., 1.055, 1.15 ), smoothstep( -.08, .50, nl_ ) );       // \uACBD\uACC4\uB9CC \uBD89\uC740 \uAE30. \uBC1D\uAE30\uB294 \uC0C9\uACFC \uB530\uB85C \uB2E4\uB904 \uC6D0\uC0C9 \uBE68\uAC15\uC774 \uB098\uC624\uC9C0 \uC54A\uB294\uB2E4
  float bk_ = smoothstep( -.75, .15, dot( directLight.direction, geometryViewDir ) );       // \uB4B7\uBE5B\uC740 \uC724\uACFD\uC120\uC5D0\uC11C \uC904\uC778\uB2E4
  vec3 irradiance = sc_ * mix( vec3( 1. ), tn_, uSss ) * mix( mix( .10, 1., smoothstep( .12, .80, dot( geometryNormal, geometryViewDir ) ) ), 1., bk_ ) * directLight.color;`);
export {
  applySkin,
  createBoxer,
  createMotion,
  joint,
  setChunk,
  showEquipment
};
