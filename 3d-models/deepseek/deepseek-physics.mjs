/**
 * 딥시크짱의 뒤따르는 움직임(three.js). 머리·꼬리·귀·옷 뼈가 몸의 이동·회전과 바람에 재질마다 다르게 늦게 따라온다.
 * 동작(GLB)에는 그 동작 안의 흔들림이 이미 구워져 있다. 이 모듈은 캐릭터를 게임 안에서 옮기고 돌릴 때 생기는 몫만 더한다.
 *   const phys = createDeepseekPhysics(THREE, gltf.scene, spec)   // spec: expressions.json의 physics
 *   매 프레임: phys.restore(); mixer.update(dt); phys.update(dt); renderer.render(...)
 * 조절: phys.gain(찰랑임), phys.wind(월드 m/s), phys.baked(동작에 이미 구워진 맞바람 m/s), phys.mood(표정에 따른 귀·꼬리)
 */
export function createDeepseekPhysics(T, root, spec) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), TAU = Math.PI * 2, nodes = {}, rows = []; root.updateMatrixWorld(true); root.traverse(o => { if (o.isBone) nodes[o.name] = o; });
  const inv = root.matrixWorld.clone().invert(), at = b => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
  for (const [n, r] of Object.entries(spec)) {
    const b = nodes[n]; if (!b) continue; const [hz, zeta, air, kind, depth, base, ...tip] = r, len = Math.hypot(...tip);
    rows.push({ b, n, w: TAU * hz, zeta, air, kind, depth, base, len, dir: V(...tip).normalize(), d: V(), v: V(), q: Q(), spin: Q(), ph: (n.charCodeAt(n.length - 3) * 7 + n.charCodeAt(4) * 13) % 97 / 97, side: /L(_\d)?$/.test(n) ? 1 : -1, lim: LIM[kind] });
  }
  // 치마와 속치마는 한 바퀴 이어진 천이다: 옆 뼈와 서로 당겨서 한 마디만 튀지 않게 한다
  const ring = rows.filter(r => /^(skirt|petti)\d\d/.test(r.n)); for (const r of ring) { const m = /^(\D+)(\d\d)(.*)$/.exec(r.n), g = k => rows.find(q => q.n === m[1] + String((+m[2] + k + 16) % 16).padStart(2, '0') + m[3]) || r; r.nb = [g(-1), g(1)]; r.nd = V(); r.nv = V(); }
  const by = Object.fromEntries(rows.map(r => [r.n, r])), last = { p: V(), q: Q(), v: V(), w: V(), on: false }, a = V(), w = V(), al = V(), p = V(), dir = V(), f = V(), u = V(), out = V(), t1 = V(), ax = V(), q0 = Q(), qi = Q(), pq = Q(), rq = Q(), up = V(0, 1, 0); let time = 0, held = false;
  const me = { rows, gain: 1, wind: V(), baked: 0, mood: { ear: [0, 0], ahoge: 0, tail: 0, wag: 0 }, restore, update, reset() { last.on = false; for (const r of rows) { r.d.setScalar(0); r.v.setScalar(0); } } };
  function restore() { if (held) for (const r of rows) r.b.quaternion.copy(r.q); held = false; }
  function update(dt) {
    root.updateMatrixWorld(true); const rp = V().setFromMatrixPosition(root.matrixWorld), rr = root.getWorldQuaternion(Q()), ri = rr.clone().invert(), n = Math.max(1, Math.min(8, Math.ceil(dt * 120))), h = dt / n;
    // 몸 전체의 이동·회전에서 속도와 가속도를 얻는다(캐릭터 좌표)
    a.set(0, 0, 0); al.set(0, 0, 0); if (last.on && dt > 1e-4) {
      t1.subVectors(rp, last.p).divideScalar(dt); if (t1.length() > 12) t1.setScalar(0); a.subVectors(t1, last.v).divideScalar(dt).clampLength(0, 45).applyQuaternion(ri); last.v.lerp(t1, 1 - Math.exp(-dt * 30));
      rq.copy(rr).multiply(last.q.clone().invert()); if (rq.w < 0) rq.set(-rq.x, -rq.y, -rq.z, -rq.w); t1.set(rq.x, rq.y, rq.z).multiplyScalar(2 / dt).clampLength(0, 14).applyQuaternion(ri); al.subVectors(t1, last.w).divideScalar(dt).clampLength(0, 45); last.w.lerp(t1, 1 - Math.exp(-dt * 30));
    } last.p.copy(rp); last.q.copy(rr); last.on = true; w.copy(last.w);
    const flow = me.wind.clone().sub(last.v).applyQuaternion(ri); flow.z += me.baked; const W = me.wind.length(), M = me.mood; inv.copy(root.matrixWorld).invert(); time += dt;
    const pull = 1 - Math.exp(-dt * 60); for (let k = 0; k < 3; k++) { for (const r of ring) { r.nd.addVectors(r.nb[0].d, r.nb[1].d).multiplyScalar(.5); r.nv.addVectors(r.nb[0].v, r.nb[1].v).multiplyScalar(.5); } for (const r of ring) { r.d.lerp(r.nd, .5 * pull); r.v.lerp(r.nv, .5 * pull); } }
    for (const r of rows) {
      const b = r.b, L = r.len, li = r.lim; r.q.copy(b.quaternion); b.updateWorldMatrix(false, false); b.parent.getWorldQuaternion(pq).premultiply(ri);
      if (r.base && by[r.base]) b.quaternion.premultiply(qi.copy(pq).invert().multiply(by[r.base].spin).multiply(pq));   // 바탕 옷의 몫을 먼저 따른다
      q0.copy(pq).multiply(b.quaternion); dir.copy(r.dir).applyQuaternion(q0); p.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv).addScaledVector(dir, L);
      // 관성힘 + 바람(실 하나하나가 조금씩 다른 때에 흔들린다)
      f.copy(a).negate().sub(t1.crossVectors(al, p)).sub(t1.crossVectors(w, ax.crossVectors(w, p)));
      const s1 = Math.sin(TAU * (.83 * time + r.ph - .13 * r.depth)) + .5 * Math.sin(TAU * (1.37 * time + r.ph * 3)), s2 = Math.sin(TAU * (1.71 * time + r.ph * 2.7 - .17 * r.depth));
      u.copy(flow).sub(t1.crossVectors(w, p)); u.x += W * .34 * s2; u.y += W * .12 * s2; u.z += W * .30 * s1; f.addScaledVector(u, r.air).multiplyScalar(me.gain);
      // 표정에 따라 귀·더듬이·꼬리가 자리를 옮긴다: 용수철의 중심이 옮겨지므로 살짝 출렁이며 자리 잡는다
      if (r.kind === 'fin') f.addScaledVector(up, r.w * r.w * L * (r.side > 0 ? M.ear[0] : M.ear[1]) * .0175 * (r.depth ? .6 : 1));
      if (r.kind === 'ahoge') f.addScaledVector(up, r.w * r.w * L * M.ahoge * .0175); if (r.kind === 'tail') { f.addScaledVector(up, r.w * r.w * L * M.tail * .0175 * (r.depth > 0)); f.x += r.w * r.w * L * .085 * M.wag * Math.sin(TAU * (1.45 * time - .07 * r.depth)); }
      for (let i = 0; i < n; i++) { r.v.addScaledVector(f, h).addScaledVector(r.d, -r.w * r.w * h).divideScalar(1 + h * (2 * r.zeta * r.w + r.air)); r.d.addScaledVector(r.v, h); }
      r.d.addScaledVector(dir, -r.d.dot(dir)); r.v.addScaledVector(dir, -r.v.dot(dir));
      // 한계: 바깥으로는 넉넉히, 몸 쪽으로는 조금만(몸·옷을 뚫지 않게)
      const hi = L * li[0], lo = L * li[1]; if (li[1] < li[0]) { out.set(p.x, 0, p.z - .0).normalize(); out.addScaledVector(dir, -out.dot(dir)); const ol = out.length(); if (ol > .2) { out.divideScalar(ol); const o = r.d.dot(out); if (o < -lo) { r.d.addScaledVector(out, -lo - o); const vo = r.v.dot(out); if (vo < 0) r.v.addScaledVector(out, -vo); } } }
      const m = r.d.length(); if (m > 1e-6) { const m2 = hi * Math.tanh(m / hi), an = Math.atan2(m2, L); ax.crossVectors(dir, r.d).normalize(); r.spin.setFromAxisAngle(ax, an); b.quaternion.premultiply(qi.copy(pq).invert().multiply(r.spin).multiply(pq)); } else r.spin.identity();
      if (m > hi * 3) r.d.multiplyScalar(hi * 3 / m); b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
    }
    held = true; root.updateMatrixWorld(true);
  }
  return me;
}
// [바깥 한계, 몸 쪽 한계] (뼈 길이에 대한 비율)
const LIM = { tail: [.17, .17], fluke: [.34, .34], fin: [.42, .42], skirt: [.24, .03], over: [.11, .0], petti: [.11, .05], hair: [.33, .05], side: [.22, .03], ahoge: [.34, .34], bow: [.36, .02], frill: [.16, .03], ribbon: [.18, .18] };
