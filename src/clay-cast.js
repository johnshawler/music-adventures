// ================================================================ the dragon: a little green clay dragon, the player's guide
// It takes the wisp's place: it hops from island to island over the stepping stones, and flutters over to whatever the
// player touches. Modelled on the baby dragon of the fantasy soft-clay reel: it stands upright on two orange feet, a cream
// belly patch, stubby arms, a round head with a wide snout and big googly eyes, a crown of yellow spikes, orange cheek
// fins, angular orange bat wings and a curling tail with a yellow tip.
// makeDragon({ lite }) -> { g, pose(p), parts, mats }. It faces +z with its feet on y = 0, about 1.35 tall to the spike tips
// and 0.8 wide (scale g to fit). pose() sets every moving part from a few numbers, all optional:
//   squash  > 0 stretched up, < 0 pressed flat (about -0.35 .. 0.3)   pitch  leaning forward (+) or back (-), radians
//   wing    wings up (+) or down (-) from their rest angle, radians   spread 0 folded back along the body .. 1 held out
//   tuck    feet drawn up under the body (0 .. 1)                     head   [yaw, pitch], radians
//   tail    tail swing, radians                                       blink  eyelids 0 open .. 1 shut
//   cheer   both arms up (0 .. 1)                                     reach  the right arm held out forward (0 .. 1)
//   puff    a puff of clay smoke at the snout (0 .. 1)
function makeDragon(o = {}) {
  const THREE = window.THREE, K = window.K, { mat, lumpy, part } = CLAY, lite = !!o.lite;
  const C = {
    body: ['#2b9a6e', '#45b585'], belly: ['#f1e3c4', '#e6cfa2'], spike: ['#f4b324', '#f8cf5a'], wing: ['#ef621d', '#f78a3a'], foot: ['#f2a21e', '#f7be4a'],
    eye: ['#f8f6f1', '#ffffff'], rim: ['#c6ccd2', '#dde1e4'], ink: ['#1d1a22', '#2e2836'], puff: ['#f3efe9', '#ffffff'],
  };
  const mats = {}; for (const k in C) mats[k] = mat(C[k], { lite, tile: 0.7, bump: 0.004, lump: 0.006, lumpSize: 0.12, marbleSize: 0.18, marbleAmount: k === 'eye' || k === 'ink' || k === 'rim' ? 0 : 0.4 });
  const g = new THREE.Group();
  const grp = (parent, x = 0, y = 0, z = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); parent.add(q); return q; };
  const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const p = part(geo, m); p.position.set(x, y, z); parent.add(p); return p; };
  let seed = 1;
  const blob = (rx, ry, rz, a = 0.01, seg = 24) => { const s = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)); s.scale(rx, ry, rz); return lumpy(s, { amount: a, size: 0.22, seed: seed++ }); };
  const cone = (r, h, a = 0.005) => { const c = new THREE.ConeGeometry(r, h, 12, 3); c.translate(0, h / 2, 0); return lumpy(c, { amount: a, size: 0.12, seed: seed++ }); };
  // a tube through points, its radius running from r0 to r1, with rounded ends (an arm, the tail)
  const taper = (pts, r0, r1, a = 0.006, n = 24) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), geo = new THREE.TubeGeometry(curve, n, 1, 12, false), P = geo.attributes.position, N = geo.attributes.normal;
    for (let i = 0; i <= n; i++) {
      const c = curve.getPointAt(i / n), r = K.lerp(r0, r1, i / n);
      for (let j = 0; j <= 12; j++) { const k = i * 13 + j, dx = P.getX(k) - c.x, dy = P.getY(k) - c.y, dz = P.getZ(k) - c.z, l = Math.hypot(dx, dy, dz) || 1; P.setXYZ(k, c.x + dx * r, c.y + dy * r, c.z + dz * r); N.setXYZ(k, dx / l, dy / l, dz / l); }
    }
    const end = (u, r) => { const s = new THREE.SphereGeometry(r, 14, 10), c = curve.getPointAt(u); s.translate(c.x, c.y, c.z); return lumpy(s, { amount: a * 0.5, size: 0.2, seed: seed++ }); };
    return { geos: [lumpy(geo, { amount: a, size: 0.2, seed: seed++ }), end(0, r0), end(1, r1)], curve };
  };
  const addAll = (parent, geos, m) => geos.map((geo) => add(parent, geo, m));

  const dragon = grp(g);                       // squash and stretch about the feet
  const body = grp(dragon, 0, 0.3, 0);         // leans about the middle of the body
  const B = grp(body, 0, -0.3, 0);             // (so the parts below use the dragon's own coordinates)
  // a pear of a body, the cream belly patch pressed on the front
  add(B, blob(0.36, 0.38, 0.32), mats.body, 0, 0.42, -0.02);
  add(B, blob(0.4, 0.25, 0.35), mats.body, 0, 0.27, 0);
  add(B, blob(0.25, 0.27, 0.11, 0.006), mats.belly, 0, 0.33, 0.245).rotation.x = -0.12;
  // feet (they draw up when it hops)
  const feet = [-1, 1].map((sx) => { const F = grp(B, sx * 0.17, 0.12, 0.0); add(F, blob(0.11, 0.055, 0.15, 0.006, 16), mats.foot, 0, -0.075, 0.1); return F; });
  // stubby arms
  const arms = [-1, 1].map((sx) => { const A = grp(B, sx * 0.31, 0.5, 0.08); addAll(A, taper([[0, 0, 0], [sx * 0.06, -0.1, 0.07], [sx * 0.02, -0.18, 0.13]], 0.07, 0.055, 0.004, 12).geos, mats.body); return A; });
  // the tail: back and round to its right, curling up, a yellow spade of a tip
  const tail = grp(B, -0.05, 0.16, -0.24);
  { const t = taper([[0, 0, 0], [-0.15, -0.07, -0.16], [-0.37, -0.07, -0.21], [-0.54, 0.05, -0.13], [-0.59, 0.19, -0.04]], 0.1, 0.035, 0.005, 28); addAll(tail, t.geos, mats.body);
    const end = t.curve.getPointAt(1), dir = t.curve.getTangentAt(1), tip = add(tail, cone(0.06, 0.14), mats.spike, end.x, end.y, end.z);
    tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); }
  // wings: flat, angular, three points, on the upper back; they fold back along the body or stand out to the sides
  const wings = [-1, 1].map((sx) => {
    const W = grp(B, sx * 0.17, 0.58, -0.18), mirror = grp(W); mirror.scale.x = sx;
    const hinge = grp(mirror); hinge.rotation.order = 'YZX';
    const s = new THREE.Shape([[0, 0.02], [0.12, 0.3], [0.3, 0.52], [0.33, 0.27], [0.5, 0.31], [0.44, 0.07], [0.54, -0.1], [0.3, -0.07], [0.1, -0.12]].map(([x, y]) => new THREE.Vector2(x * 1.4, y * 1.35)));
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 1 }); geo.translate(0, 0, -0.012);
    add(hinge, lumpy(geo, { amount: 0.004, size: 0.1, seed: seed++ }), mats.wing);
    return { W, hinge };
  });
  // the head: round, a wide snout, googly eyes in pale rims, a crown of spikes, orange fins at the cheeks
  const head = grp(B, 0, 0.62, 0.0);
  add(head, blob(0.37, 0.32, 0.33), mats.body, 0, 0.25, 0.03);
  add(head, blob(0.215, 0.13, 0.155), mats.body, 0, 0.14, 0.3);
  for (const sx of [-1, 1]) add(head, blob(0.026, 0.02, 0.012, 0.002, 10), mats.ink, sx * 0.065, 0.175, 0.452);
  { const smile = add(head, new THREE.TorusGeometry(0.075, 0.009, 6, 18, Math.PI * 0.6), mats.ink, 0, 0.12, 0.44); smile.rotation.set(-0.35, 0, Math.PI * 1.2); }
  const lids = [], pupils = [];
  for (const sx of [-1, 1]) {
    const E = grp(head, sx * 0.155, 0.35, 0.235); E.rotation.y = sx * 0.28;
    add(E, blob(0.13, 0.13, 0.115, 0.002, 20), mats.eye);
    add(E, lumpy(new THREE.TorusGeometry(0.132, 0.024, 8, 28), { amount: 0.002, size: 0.08, seed: seed++ }), mats.rim, 0, 0, 0.02);
    pupils.push(add(E, blob(0.058, 0.062, 0.03, 0.002, 14), mats.ink, -sx * 0.014, -0.012, 0.106));
    const L = grp(E); add(L, new THREE.SphereGeometry(0.14, 20, 10, 0, Math.PI * 2, 0, 1.3), mats.body); lids.push(L);
  }
  // spikes: two tall at the sides, two small between, one behind
  [[-0.13, 0.5, 0.02, 0.055, 0.17, 0.35], [0.13, 0.5, 0.02, 0.055, 0.17, -0.35], [-0.045, 0.555, -0.02, 0.04, 0.1, 0.12], [0.045, 0.555, -0.02, 0.04, 0.11, -0.12], [0, 0.52, -0.15, 0.045, 0.12, 0]]
    .forEach(([x, y, z, r, h, rz]) => { const c = add(head, cone(r, h), mats.spike, x, y, z); c.rotation.set(-0.25, 0, rz); });
  for (const sx of [-1, 1]) { const f = add(head, cone(0.05, 0.13), mats.wing, sx * 0.33, 0.24, 0.06); f.rotation.set(0, 0, -sx * 1.25); }
  // a puff of smoke at the snout
  const puff = grp(head, 0, 0.16, 0.56);
  [[0, 0, 0, 0.07], [0.06, 0.04, 0.04, 0.05], [-0.05, 0.05, 0.05, 0.045]].forEach(([x, y, z, r]) => add(puff, blob(r, r, r, 0.006, 14), mats.puff, x, y, z));

  // ---------------------------------------------------------------- posing
  const pose = (p = {}) => {
    const sq = K.clamp(p.squash || 0, -0.45, 0.4);
    dragon.scale.set(1 - 0.5 * sq, 1 + sq, 1 - 0.4 * sq);
    body.rotation.x = p.pitch || 0;
    const spread = p.spread == null ? 0.3 : p.spread, wing = p.wing || 0;
    wings.forEach(({ hinge }) => hinge.rotation.set(0, K.lerp(1.25, 0.3, spread), 0.3 + wing));
    const tuck = K.clamp(p.tuck || 0); feet.forEach((F) => { F.position.y = 0.12 + 0.07 * tuck; F.rotation.x = 0.6 * tuck; });
    const hd = p.head || [0, 0]; head.rotation.set(-hd[1], hd[0], 0);
    tail.rotation.set(p.tailLift || 0, p.tail || 0, 0);
    const bl = K.clamp(p.blink || 0); lids.forEach((L) => { L.rotation.x = K.lerp(-1.9, 1.4, bl); });
    const ch = K.clamp(p.cheer || 0), re = K.clamp(p.reach || 0);
    arms.forEach((A, k) => { const sx = k ? 1 : -1; A.rotation.set(k ? -1.3 * re : 0, 0, sx * 2.5 * ch); });
    const pf = K.clamp(p.puff || 0); puff.visible = pf > 0.02; puff.scale.setScalar(Math.max(0.01, pf)); puff.position.z = 0.5 + 0.12 * pf;
  };
  pose();
  return { g, pose, parts: { dragon, body, head, wings, feet, arms, tail, puff, lids, pupils }, mats };
}
window.makeDragon = makeDragon;
