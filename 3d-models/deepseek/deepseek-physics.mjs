/**
 * 딥시크짱의 뒤따르는 움직임(three.js). 머리·꼬리·귀·옷 뼈가 몸의 이동·회전과 바람에 재질마다 다르게 늦게 따라온다.
 * 동작(GLB)에는 그 동작 안의 흔들림이 이미 구워져 있다. 이 모듈은 캐릭터를 게임 안에서 옮기고 돌릴 때 생기는 몫만 더한다.
 *   const phys = createDeepseekPhysics(THREE, gltf.scene, spec)   // spec: expressions.json의 physics
 *   매 프레임: phys.restore(); mixer.update(dt); phys.update(dt); renderer.render(...)
 * 조절: phys.gain(찰랑임), phys.wind(월드 m/s), phys.baked(동작에 이미 구워진 맞바람 m/s), phys.mood(표정에 따른 귀·꼬리)
 *
 * 윗마디가 흔들리면 그 관성이 아랫마디로 넘어가 물결이 끝까지 흐르고, 이웃한 자락·다발은 여유 구간이 있는 연결로 서로 잡아 준다.
 * 연결 방식은 SPCRJointDynamics(SPARK-inc, MIT, https://github.com/SPARK-inc/SPCRJointDynamics)를 참고해 새로 짰다.
 */
export function createDeepseekPhysics(T, root, spec) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), TAU = Math.PI * 2, nodes = {}, rows = [], groups = []; root.updateMatrixWorld(true); root.traverse(o => { if (o.isBone) nodes[o.name] = o; });
  const inv = root.matrixWorld.clone().invert(), at = b => V().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv), rr0 = root.getWorldQuaternion(Q()).invert();
  for (const [n, r] of Object.entries(spec)) {
    const b = nodes[n]; if (!b) continue; const [hz, zeta, air, kind, depth, base, ...tip] = r, len = Math.hypot(...tip), L = LIM[kind], k = kind + depth, dir = V(...tip).normalize();
    const rest = dir.clone().applyQuaternion(b.getWorldQuaternion(Q()).premultiply(rr0)).multiplyScalar(len).add(at(b));   // 쉬는 자세의 끝점: 이웃과의 거리를 잰다
    const o = { b, n, w: TAU * hz, zeta, air, kind, depth, base, len, dir, rest, d: V(), v: V(), q: Q(), spin: Q(), p0: V(), pa: V(), u: V(), tip: V(), bd: V(), bv: V(), ba: V(), ph: /^(skirt|petti|apron)/.test(n) ? +n.slice(5, 7) / 16 : kind === 'hair' ? .55 * rest.x : (n.charCodeAt(n.length - 3) * 7 + n.charCodeAt(4) * 13) % 97 / 97, side: /L(_\d)?$/.test(n) ? 1 : -1, hi: len * (Array.isArray(L[0]) ? L[0][depth] : L[0]), lo: L[1] === undefined ? Infinity : len * L[1], cloth: CLOTH[kind] || 0, nw: 0, of: V() };
    rows.push(o); let g = groups[groups.length - 1]; if (!g || g.k !== k) groups.push(g = { k, kind, depth, rows: [], links: [] }); g.rows.push(o);
  }
  // 이웃 연결 [a, b, 쉬는 길이, 줄어듦 한계, 늘어남 한계, 세기, 쏠림 나누기]
  for (const g of groups) { const R = g.rows, n = R.length, add = (i, j, ...a) => { g.links.push([R[i], R[j], Math.max(R[i].rest.distanceTo(R[j].rest), .02), ...a]); R[i].nw += a[3]; R[j].nw += a[3]; };
    if ((g.kind === 'skirt' || g.kind === 'petti') && n === 16) for (let i = 0; i < 16; i++) add(i, (i + 1) % 16, .78, [1.10, 1.20, 1.32][g.kind === 'petti' ? 2 : g.depth], .5, .5);
    if (g.kind === 'hair') for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const l = R[i].rest.distanceTo(R[j].rest); if (l < .26 && R[i].side === R[j].side) add(i, j, .55, l > .08 ? 1.35 : 1.6, .16, .5 * Math.exp(-((l / .13) ** 2))); } }
  // 치마 겉면(쉬는 자세): 높이와 방향에 따른 반지름. 꼬리가 치마 속으로 들어오지 않게 한다
  const SK = [0, 1, 2].map(k => rows.filter(r => r.kind === 'skirt' && r.depth === k).map(r => r.rest)), CZ = SK.map(R => R.reduce((s, p) => s + p.z, 0) / Math.max(R.length, 1));
  function shell(p) { if (SK[2].length !== 16) return 0; const Y = SK.map(R => R[0].y), k = p.y > Y[1] ? 0 : 1, t = Math.min(Math.max((Y[k] - p.y) / (Y[k] - Y[k + 1]), 0), 1); if (p.y > Y[0] || p.y < Y[2] - .12) return 0; const at_ = q => { const g = (Math.atan2(p.x, p.z - CZ[q]) / TAU * 16 + 16) % 16, i = Math.floor(g), f = g - i, d = j => Math.hypot(SK[q][j % 16].x, SK[q][j % 16].z - CZ[q]); return d(i) * (1 - f) + d(i + 1) * f; }; return at_(k) * (1 - t) + at_(k + 1) * t; }
  const by = Object.fromEntries(rows.map(r => [r.n, r])), last = { p: V(), q: Q(), v: V(), w: V(), on: false }, a = V(), w = V(), al = V(), f = V(), u = V(), out = V(), t1 = V(), ax = V(), flow = V(), qi = Q(), pq = Q(), rq = Q(), up = V(0, 1, 0); let time = 0, held = false;
  const me = { rows, gain: 1, wind: V(), baked: 0, mood: { ear: [0, 0], ahoge: 0, tail: 0, wag: 0 }, restore, update, reset() { last.on = false; for (const r of rows) for (const k of ['d', 'v', 'bd', 'bv', 'ba']) r[k].setScalar(0); } };
  function restore() { if (held) for (const r of rows) r.b.quaternion.copy(r.q); held = false; }
  function update(dt) {
    root.updateMatrixWorld(true); const rp = V().setFromMatrixPosition(root.matrixWorld), rr = root.getWorldQuaternion(Q()), ri = rr.clone().invert(), n = Math.max(1, Math.min(8, Math.ceil(dt * 120))), h = dt / n;
    // 몸 전체의 이동·회전에서 속도와 가속도를 얻는다(캐릭터 좌표)
    a.set(0, 0, 0); al.set(0, 0, 0); if (last.on && dt > 1e-4) {
      t1.subVectors(rp, last.p).divideScalar(dt); if (t1.length() > 12) t1.setScalar(0); a.subVectors(t1, last.v).divideScalar(dt).clampLength(0, 45).applyQuaternion(ri); last.v.lerp(t1, 1 - Math.exp(-dt * 30));
      rq.copy(rr).multiply(last.q.clone().invert()); if (rq.w < 0) rq.set(-rq.x, -rq.y, -rq.z, -rq.w); t1.set(rq.x, rq.y, rq.z).multiplyScalar(2 / dt).clampLength(0, 14).applyQuaternion(ri); al.subVectors(t1, last.w).divideScalar(dt).clampLength(0, 45); last.w.lerp(t1, 1 - Math.exp(-dt * 30));
    } last.p.copy(rp); last.q.copy(rr); last.on = true; w.copy(last.w);
    flow.copy(me.wind).sub(last.v).applyQuaternion(ri); flow.z += me.baked; const W = me.wind.length(), M = me.mood; inv.copy(root.matrixWorld).invert(); time += dt;
    const share = 1 - Math.exp(-dt * 42), soft = 1 - Math.exp(-dt * 40); for (const r of rows) r.pa.setFromMatrixPosition(r.b.matrixWorld).applyMatrix4(inv);   // 흔들리기 전 자리
    for (const g of groups) {
      for (const r of g.rows) {
        const b = r.b, L = r.len; r.q.copy(b.quaternion); b.updateWorldMatrix(false, false); b.parent.getWorldQuaternion(pq).premultiply(ri);
        if (r.base && by[r.base]) b.quaternion.premultiply(qi.copy(pq).invert().multiply(by[r.base].spin).multiply(pq));   // 바탕 옷의 몫을 먼저 따른다
        r.u.copy(r.dir).applyQuaternion(b.quaternion).applyQuaternion(pq); r.p0.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv); r.tip.copy(r.p0).addScaledVector(r.u, L); const p = r.tip;
        // 윗마디가 흔들려 밑동이 밀린 만큼의 관성
        if (dt > 1e-4) { t1.subVectors(r.p0, r.pa).sub(r.bd).divideScalar(dt); r.bd.subVectors(r.p0, r.pa); ax.subVectors(t1, r.bv).divideScalar(dt).clampLength(0, 40); r.bv.copy(t1); r.ba.lerp(ax, soft); }
        f.copy(a).negate().sub(t1.crossVectors(al, p)).sub(t1.crossVectors(w, ax.crossVectors(w, p))).addScaledVector(r.ba, -.75);
        // 바람: 가닥·자락마다 조금씩 다른 때에 흔들린다. 천은 면으로 받는 바람이 결을 스치는 바람보다 세다
        const s1 = Math.sin(TAU * (.83 * time + r.ph - .13 * r.depth)) + .5 * Math.sin(TAU * (1.37 * time + r.ph * 3)), s2 = Math.sin(TAU * (1.71 * time + r.ph * 2 - .17 * r.depth));
        u.copy(flow).sub(t1.crossVectors(w, p)).addScaledVector(r.bv, -.6); u.x += W * .34 * s2; u.y += W * .12 * s2; u.z += W * .30 * s1; f.addScaledVector(u, r.air);
        if (r.cloth) { out.set(p.x, 0, p.z).normalize(); f.addScaledVector(out, r.cloth * u.dot(out)); } f.multiplyScalar(me.gain);
        // 표정에 따라 귀·더듬이·꼬리가 자리를 옮긴다: 용수철의 중심이 옮겨지므로 살짝 출렁이며 자리 잡는다
        if (r.kind === 'fin') f.addScaledVector(up, r.w * r.w * L * (r.side > 0 ? M.ear[0] : M.ear[1]) * .0175 * (r.depth ? .6 : 1));
        if (r.kind === 'ahoge') f.addScaledVector(up, r.w * r.w * L * M.ahoge * .0175); if (r.kind === 'tail') { f.addScaledVector(up, r.w * r.w * L * M.tail * .0175 * (r.depth > 0)); f.x += r.w * r.w * L * .085 * M.wag * Math.sin(TAU * (1.45 * time - .07 * r.depth)); }
        for (let i = 0; i < n; i++) { r.v.addScaledVector(f, h).addScaledVector(r.d, -r.w * r.w * h).divideScalar(1 + h * (2 * r.zeta * r.w + r.air)); r.d.addScaledVector(r.v, h); }
      }
      if (g.links.length && dt > 1e-4) {
        // 가까운 이웃의 쏠림과 속도를 나눠 갖고, 늘고 줄 수 있는 여유를 벗어난 몫만 서로 당긴다
        for (const key of ['d', 'v']) { for (const r of g.rows) r.of.setScalar(0); for (const [x, y, , , , , s] of g.links) { x.of.addScaledVector(y[key], s); y.of.addScaledVector(x[key], s); } for (const r of g.rows) if (r.nw > 0) r[key].lerp(r.of.divideScalar(r.nw), share * Math.min(.62, r.nw)); }
        for (let k = 0; k < 2; k++) for (const [x, y, L0, lo, hi, pw] of g.links) { t1.copy(y.tip).add(y.d).sub(x.tip).sub(x.d); const l = t1.length(), l0 = ax.subVectors(y.tip, x.tip).length(), H = Math.max(hi * L0, l0 * 1.04), S = Math.min(lo * L0, l0 * .96), e = l > H ? l - H : l < S ? l - S : 0; if (e) { t1.multiplyScalar(e / Math.max(l, 1e-6) * pw * .5 * soft); x.d.add(t1); y.d.sub(t1); x.v.addScaledVector(t1, .5 / dt); y.v.addScaledVector(t1, -.5 / dt); } }
      }
      if (g.kind === 'tail' && g.depth > 2 || g.kind === 'fluke') for (const r of g.rows) { const p = r.tip, R = shell(p); if (!R) continue; const cz = CZ[1], l0 = Math.hypot(p.x, p.z - cz), x = p.x + r.d.x, z = p.z + r.d.z - cz, l = Math.hypot(x, z), m = Math.min(R + .085, l0); if (l < m) { const e = m / Math.max(l, 1e-4) - 1; r.d.x += x * e; r.d.z += z * e; const vn = (r.v.x * x + r.v.z * z) / (l * l + 1e-6); if (vn < 0) { r.v.x -= vn * x; r.v.z -= vn * z; } } }
      for (const r of g.rows) {
        const b = r.b, L = r.len, dir = r.u, p = r.tip; b.parent.getWorldQuaternion(pq).premultiply(ri); r.d.addScaledVector(dir, -r.d.dot(dir)); r.v.addScaledVector(dir, -r.v.dot(dir));
        // 한계: 바깥으로는 넉넉히, 몸 쪽으로는 조금만(몸·옷을 뚫지 않게)
        const hi = r.hi; if (r.lo < hi) { out.set(p.x, 0, p.z).normalize(); out.addScaledVector(dir, -out.dot(dir)); const ol = out.length(); if (ol > .2) { out.divideScalar(ol); const o = r.d.dot(out); if (o < -r.lo) { r.d.addScaledVector(out, -r.lo - o); const vo = r.v.dot(out); if (vo < 0) r.v.addScaledVector(out, -vo); } } }
        const m = r.d.length(); if (m > 1e-6) { const m2 = hi * Math.tanh(m / hi), an = Math.atan2(m2, L); ax.crossVectors(dir, r.d).normalize(); r.spin.setFromAxisAngle(ax, an); b.quaternion.premultiply(qi.copy(pq).invert().multiply(r.spin).multiply(pq)); } else r.spin.identity();
        if (m > hi * 2.2) r.d.multiplyScalar(hi * 2.2 / m); b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix);
      }
    }
    held = true; root.updateMatrixWorld(true);
  }
  return me;
}
// [바깥 한계(마디별), 몸 쪽 한계] (뼈 길이에 대한 비율)
const LIM = { tail: [[.05, .08, .12, .16, .19, .21, .23, .24, .25]], fluke: [.44], fin: [.44], skirt: [[.15, .20, .25], .03], over: [.13, .0], petti: [.15, .05], hair: [[.26, .34, .42, .48], .05], side: [[.20, .26, .32], .03], ahoge: [.36], bow: [.36, .02], frill: [.16, .03], ribbon: [.18] };
const CLOTH = { skirt: .8, petti: 1.0, over: .8 };
