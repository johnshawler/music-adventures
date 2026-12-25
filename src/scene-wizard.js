// ================================================================ the Wizard theme's scenery, and its guide
// Floating meadows in an open sky, from the "Sky Isles" Band Essentials film: round green islands on tapering rock with crystals
// underneath, rounded trees, mushrooms and lanterns, parchment boards in wooden frames with gold tips, and a young wizard in an
// orange robe on a small green dragon, who is the player's guide. Everything is smooth and matt, like painted toys; only the
// rock is faceted. Orange belongs to the student (the robe, and what they get right), so nothing in the scenery is orange.
// A chapter has a scene here once it is in WIZARD_WORLDS (chapters.js):
//   school   Chapter 1, the Wizard School: a red-roofed hall and purple towers on top of three tiers of floating meadow
// The still scenery is merged into one mesh per group, coloured by vertex, so that an island costs a few draws, not hundreds.
const WIZ = {
  grass: '#74b35c', grassDark: '#629f4d', rock: '#948b7e', rockDark: '#7c7468', crystal: '#7fd6e8', leaf: ['#4f9a54', '#3f8650', '#6fb061'], trunk: '#5d3d29',
  stone: '#bdb6a8', stoneDark: '#8f897d', wood: '#86583a', woodDark: '#5d3d29', gold: '#e2b84c', card: '#f5e9cc', ink: '#2e2218', cream: '#efe6d2',
  royal: '#4b4496', crimson: '#a5343f', robe: '#f47a17', skin: '#f2c8a2', dragon: '#3f9d7a', belly: '#eadcae', wing: '#8fd4b4', window: '#ffd9a0',
};

// Collects coloured pieces, then makes one mesh of them. add(geo, colour, [x, y, z], [rx, ry, rz], scale | [sx, sy, sz])
function wizardMerge() {
  const THREE = window.THREE, parts = [], O = new THREE.Object3D();
  const add = (geo, color, p = [0, 0, 0], r, s) => {
    O.position.set(...p); O.rotation.set(...(r || [0, 0, 0])); if (s == null) O.scale.set(1, 1, 1); else if (typeof s === 'number') O.scale.setScalar(s); else O.scale.set(...s); O.updateMatrix();
    parts.push([(geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(O.matrix), new THREE.Color(color)]); return api;
  };
  const geometry = () => {
    const n = parts.reduce((a, [g]) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
    for (const [g, c] of parts) { const k = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); for (let i = 0; i < k; i++) C.set([c.r, c.g, c.b], (o + i) * 3); o += k; g.dispose(); }
    const res = new THREE.BufferGeometry(); res.setAttribute('position', new THREE.BufferAttribute(P, 3)); res.setAttribute('normal', new THREE.BufferAttribute(N, 3)); res.setAttribute('color', new THREE.BufferAttribute(C, 3)); res.computeBoundingSphere(); return res;
  };
  const api = { add, geometry }; return api;
}
const wizardGeo = () => {
  const THREE = window.THREE, HPI = Math.PI / 2;
  return {
    HPI, cyl: (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), ball: (r, n = 14) => new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.7))), cone: (r, h, n = 14) => new THREE.ConeGeometry(r, h, n),
    dome: (r, n = 14) => new THREE.SphereGeometry(r, n, 6, 0, Math.PI * 2, 0, HPI), box: (w, h, d, r = 0.05) => window.K.roundedBox(w, h, d, Math.min(r, Math.min(w, h, d) * 0.3), 2),
    lathe: (pts, n = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n),
    // a gable roof: a triangle w wide and h high, d deep, its ridge along z
    gable: (w, h, d) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); },
  };
};

// ---------------------------------------------------------------- the guide: the young wizard on the little green dragon
// makeWizard({ tall }) -> { g, pose(p), size, look }, the same terms as makeDragon (clay-cast.js), so the game drives either: it faces +z with
// its feet on y = 0. size: the scale it is shown at; look: how far it turns towards the game from its perch, radians; hover: where
// it waits beside a touched thing (it is wide, so it draws in, faces out and keeps below it, clear of the letters and notes).
// Of pose()'s numbers, cheer lifts the wand and bounces the wizard in the saddle, and reach points the wand forward.
function makeWizard(o = {}) {
  const THREE = window.THREE, K = window.K, G = wizardGeo(), { HPI } = G;
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const g = new THREE.Group(), turn = new THREE.Group(), body = new THREE.Group(); turn.rotation.y = -HPI; g.add(turn); turn.add(body);   // (modelled facing +x)
  const grp = (p, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); p.add(q); return q; };
  const mesh = (p, M) => { const m = new THREE.Mesh(M.geometry(), paint); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const M0 = wizardMerge();
  M0.add(G.ball(0.34, 22), WIZ.dragon, [0, 0.44, 0], null, [1.5, 0.95, 1]).add(G.ball(0.3, 18), WIZ.belly, [0.04, 0.38, 0], null, [1.4, 0.88, 0.92]).add(G.cyl(0.13, 0.2, 0.52, 14), WIZ.dragon, [0.5, 0.74, 0], [0, 0, -0.7]);
  for (const x of [-0.5, -0.34]) M0.add(G.cone(0.05, 0.14, 8), WIZ.gold, [x, 0.8 - Math.abs(x) * 0.12, 0]);
  M0.add(G.ball(0.2, 16), WIZ.crimson, [-0.04, 0.7, 0], null, [1.1, 0.5, 1.05]);   // the saddle cloth
  mesh(body, M0);
  const legs = [-0.25, 0.26].flatMap((x) => [-0.2, 0.2].map((z) => { const L = grp(body, x, 0, z); mesh(L, wizardMerge().add(G.cyl(0.07, 0.09, 0.24, 10), WIZ.dragon, [0, 0.12, 0]).add(G.ball(0.085, 10), WIZ.dragon, [0.05, 0.06, 0])); return L; }));
  const head = grp(body, 0.72, 1.0, 0), H = wizardMerge();
  H.add(G.ball(0.2, 18), WIZ.dragon, [0, 0, 0], null, [1.15, 0.95, 0.95]).add(G.ball(0.13, 14), WIZ.dragon, [0.2, -0.04, 0], null, [1.3, 0.8, 0.95]);
  for (const z of [-1, 1]) H.add(G.cone(0.04, 0.18, 8), WIZ.gold, [-0.1, 0.2, z * 0.09], [0, 0, 0.5]).add(G.ball(0.016, 6), WIZ.ink, [0.345, 0, z * 0.05]);
  mesh(head, H);
  const eyes = [-1, 1].map((z) => { const e = grp(head, 0.09, 0.08, z * 0.14); mesh(e, wizardMerge().add(G.ball(0.055, 12), '#ffffff').add(G.ball(0.03, 8), WIZ.ink, [0.036, 0.005, z * 0.03])); return e; });
  const puff = grp(head, 0.5, 0, 0); mesh(puff, wizardMerge().add(G.ball(0.08, 10), '#ffffff').add(G.ball(0.06, 10), '#ffffff', [0.07, 0.05, 0.03]).add(G.ball(0.05, 10), '#ffffff', [-0.02, 0.07, -0.05]));
  const tail = Array.from({ length: 7 }, (_, i) => { const q = grp(body, i < 6 ? -0.5 - i * 0.2 : -1.72, 0.38 - i * 0.02, 0); mesh(q, i < 6 ? wizardMerge().add(G.ball(0.2 - i * 0.028, 12), WIZ.dragon) : wizardMerge().add(G.cone(0.09, 0.22, 4), WIZ.gold, [0, 0, 0], [0, 0, HPI])); return q; });
  const wing = new THREE.Shape([[0, 0], [0.26, 0.78], [-0.12, 0.62], [-0.52, 0.84], [-0.48, 0.34], [-0.76, 0.28], [-0.34, 0]].map(([x, y]) => new THREE.Vector2(x, y))), wingG = new THREE.ExtrudeGeometry(wing, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
  const wings = [-1, 1].map((z) => { const W = grp(body, 0.1, 0.64, z * 0.2); mesh(W, wizardMerge().add(wingG, WIZ.wing, [0, 0, 0], [z * HPI, 0, 0]).add(G.cyl(0.022, 0.03, 0.82, 6), WIZ.dragon, [0.13, 0, z * 0.39], [z * HPI, 0, 0.32 * z])); return { W, z }; });
  // the wizard, facing the way the dragon does
  const seat = grp(body, -0.04, 0.68, 0), wiz = grp(seat, 0, 0, 0); wiz.rotation.y = HPI; wiz.scale.setScalar(0.86);
  const W0 = wizardMerge();
  W0.add(G.lathe([[0.001, 0], [0.17, 0], [0.19, 0.04], [0.15, 0.3], [0.11, 0.42], [0.001, 0.45]], 20), WIZ.robe).add(G.ball(0.15, 18), WIZ.skin, [0, 0.57, 0])
    .add(G.cyl(0.24, 0.24, 0.025, 24), WIZ.robe, [0, 0.67, 0]).add(G.cone(0.15, 0.42, 20), WIZ.robe, [0, 0.89, 0]).add(G.cyl(0.152, 0.158, 0.05, 20), WIZ.gold, [0, 0.71, 0]);
  for (const x of [-0.055, 0.055]) W0.add(G.ball(0.022, 8), WIZ.ink, [x, 0.585, 0.138]);
  mesh(wiz, W0);
  const wand = grp(wiz, 0.17, 0.3, 0.08); mesh(wand, wizardMerge().add(G.ball(0.055, 10), WIZ.robe).add(G.cyl(0.014, 0.018, 0.4, 6), WIZ.woodDark, [0, 0.2, 0]));
  const tip = new THREE.Mesh(G.ball(0.045, 10), new THREE.MeshStandardMaterial({ color: '#ffe9b0', emissive: '#ffd070', emissiveIntensity: 1.6 })); tip.position.y = 0.42; wand.add(tip);

  const pose = (p = {}) => {
    const sq = K.clamp(p.squash || 0, -0.45, 0.4), spread = p.spread == null ? 0.3 : p.spread, hd = p.head || [0, 0], tuck = K.clamp(p.tuck || 0), ch = K.clamp(p.cheer || 0), re = K.clamp(p.reach || 0), pf = K.clamp(p.puff || 0);
    body.scale.set(1 - 0.4 * sq, 1 + 0.7 * sq, 1 - 0.4 * sq); body.rotation.z = -0.8 * (p.pitch || 0);
    const flap = K.lerp(-0.7, 0.2, spread) + 1.2 * (p.wing || 0) * K.smooth(0.2, 0.8, spread); wings.forEach(({ W, z }) => { W.rotation.x = -z * flap; });
    legs.forEach((L, i) => { L.position.y = 0.1 * tuck; L.rotation.z = -0.7 * tuck * (i < 2 ? 1 : 0.7); });
    head.rotation.set(0, hd[0], hd[1]); eyes.forEach((e) => { e.scale.y = 1 - 0.88 * K.clamp(p.blink || 0); });
    tail.forEach((q, i) => { q.position.z = 0.05 * i * (p.tail || 0) * 2.4; });
    puff.visible = pf > 0.02; puff.scale.setScalar(Math.max(0.01, 1.3 * pf)); puff.position.x = 0.42 + 0.15 * pf;
    wiz.position.y = 0.1 * ch * Math.max(0, 0.5 + 4 * sq); wand.rotation.set(1.1 * re, 0, K.lerp(-0.6, 0.1, Math.max(ch, re)) + 0.25 * ch * Math.sin(sq * 40)); wand.position.y = 0.3 + 0.14 * ch; tip.scale.setScalar(1 + 0.8 * ch + 0.5 * re);
  };
  pose();
  // (on a tall screen the perch is close to the edge, so it is smaller there and faces nearly straight out)
  return { g, pose, size: o.tall ? 0.62 : 0.8, look: o.tall ? 0.35 : 0.95, hover: { at: [0.66, -0.72, 0.5], yaw: 0.3, size: 0.6 } };
}

// ---------------------------------------------------------------- the look: light, sky and the props' colours
const WIZARD_LOOK = {
  props: {
    stone: WIZ.stone, stoneDark: WIZ.stoneDark, stoneLight: '#d3ccbe', wood: WIZ.wood, woodDark: WIZ.woodDark, gold: WIZ.gold, goldSmooth: WIZ.gold, banner: WIZ.royal, bannerDark: '#383272',
    pale: WIZ.cream, frost: WIZ.card, skin: WIZ.card, leather: WIZ.crimson, parchDark: '#dcc79c', slab: WIZ.stone, glass: '#3a3578', shieldRims: [WIZ.gold, WIZ.gold, WIZ.gold], shieldFace: WIZ.cream, shieldMetal: 0.1,
  },
  env: { top: '#cfe0f4', horizon: '#f4ecd8', bottom: '#8fa08a', intensity: 0.5, blur: 0.06, panels: [{ pos: [-22, 26, 40], size: [36, 26], color: '#fff3dc', power: 2.2 }, { pos: [34, 10, 22], size: [14, 22], color: '#ffe2bd', power: 1.2 }] },
  hemi: ['#dbe8fa', '#a9b48e', 0.75], sun: '#fff1d8', sunPower: 2.3, fog: '#bcd3ee', fogNear: 110, fogFar: 1100,
  sky: [[0, '#7fa9de'], [0.3, '#94b9e6'], [0.45, '#adcaee'], [0.5, '#c6dbf4'], [0.56, '#b7d1f0'], [1, '#93b6e2']], skyGlow: [[0.84, 0.18, 0.2]], glowRGB: '255,244,220', stars: false, moon: false, moon2: false, peaks: false, cloudSea: false, drift: false,
  peak: '#8a96b0', cloud: '#ffffff', shards: ['#5fb8d0', WIZ.crystal, '#5fb8d0', WIZ.crystal],
};

// ---------------------------------------------------------------- what every Wizard chapter is built from
function wizardKit(X) {
  const { THREE, K, scene, add, group, lum, std, anims, RAD } = X, G = wizardGeo(), { HPI } = G;
  const paint = std('#ffffff', 0, 0.82, { vertexColors: true }), rockM = std('#ffffff', 0, 0.95, { vertexColors: true, flatShading: true });
  const crystalM = lum('#5fb8d0', WIZ.crystal, 0.55, { facet: true, rough: 0.3 }), windowM = lum('#c9924a', WIZ.window, 0.9, { rough: 0.6 });
  crystalM.userData.keep = true;
  const mesh = (parent, M, o = {}) => { const m = add(parent, M.geometry(), o.mat || paint, 0, 0, 0, { cast: o.cast !== false }); return m; };
  const once = {}, memo = (k, f) => once[k] || (once[k] = f());

  // a floating meadow: a round lawn with a soft edge on craggy rock that tapers to a point, with crystals growing underneath
  const PROF = [[0.001, 1], [0.08, 0.93], [0.27, 0.76], [0.5, 0.57], [0.74, 0.37], [0.93, 0.2], [0.985, 0.09]];
  function rock(r, depth, seed, seg = 16) {
    const g = G.lathe(PROF.map(([x, y]) => [x * r, -y * depth]), seg), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = ((Math.round(Math.atan2(z, x) / (Math.PI * 2) * seg) % seg) + seg) % seg, k = 1 + 0.34 * (K.hash(a + seed * 7.3, Math.round(y / depth * 14)) - 0.5) * K.smooth(-0.1, -0.28, y / depth); p.setX(i, x * k); p.setZ(i, z * k); }
    const f = g.toNonIndexed(), n = f.attributes.position.count, C = new Float32Array(n * 3), c0 = new THREE.Color(WIZ.rock), c1 = new THREE.Color(WIZ.rockDark), c = new THREE.Color();
    for (let i = 0; i < n; i += 3) { c.copy(c0).lerp(c1, 0.7 * K.hash(i, seed)); for (let v = 0; v < 3; v++) C.set([c.r, c.g, c.b], (i + v) * 3); }
    f.setAttribute('color', new THREE.BufferAttribute(C, 3)); f.computeVertexNormals(); return f;
  }
  const lawn = (r, th = 0.5, e = 0.22) => G.lathe([[r * 0.94, -th - 0.12], [r, -th], [r, -e], [r - e * 0.29, -e * 0.29], [r - e, 0], [0.001, 0]], 40);
  function islet(parent, r, depth, seed) {
    add(parent, rock(r, depth, seed), rockM); mesh(parent, wizardMerge().add(lawn(r, r > 2 ? 0.5 : 0.24, r > 2 ? 0.22 : 0.1), seed % 2 ? WIZ.grass : '#7cba62'));
    const C = wizardMerge(), n = r > 2 ? 4 : 2; for (let i = 0; i < n; i++) { const a = K.hash(seed, i) * 6.283, y = 0.3 + 0.13 * i, q = r * K.lerp(0.8, 0.34, (y - 0.3) / 0.4); C.add(memo('oct', () => new THREE.OctahedronGeometry(1)), '#ffffff', [Math.cos(a) * q, -y * depth - 0.2, Math.sin(a) * q], [0.3 * Math.cos(a), 0, 0.3], [0.06 * r, 0.16 * r, 0.06 * r]); }
    mesh(parent, C, { mat: crystalM, cast: false });
  }
  // two kinds of tree, each 1 high: rounded crowns, and layered firs
  const TREES = [0, 1, 2].map((k) => {
    const M = wizardMerge(), s = 1 / 1.95;
    if (k === 2) { M.add(G.cyl(0.07, 0.1, 0.5, 7), WIZ.trunk, [0, 0.25 * s, 0], null, s); for (let i = 0; i < 3; i++) M.add(G.cone(0.52 - i * 0.12, 0.72, 12), WIZ.leaf[1], [0, (0.75 + i * 0.42) * s, 0], null, s); return M.geometry(); }
    M.add(G.cyl(0.09, 0.13, 0.9, 8), WIZ.trunk, [0, 0.45 * s, 0], null, s);
    for (const [x, y, z, r, c] of [[0, 1.25, 0, 0.55, 0], [-0.35, 1.0, 0.1, 0.4, 2], [0.36, 1.05, -0.05, 0.42, 1], [0.05, 1.6, 0.05, 0.36, 2]]) M.add(G.ball(r, 12), WIZ.leaf[(c + k) % 3], [x * s, y * s, z * s], null, s);
    return M.geometry();
  });
  const tree = (parent, x, y, z, h, seed = 0) => { const m = add(parent, TREES[Math.abs(Math.round(seed * 5 + 2)) % 3], paint, x, y, z); m.scale.setScalar(h * 0.72); m.rotation.y = seed * 1.7; return m; };
  const mushroom = (M, x, y, z, s, color) => { M.add(G.cyl(0.06, 0.08, 0.26, 8), WIZ.cream, [x, y + 0.13 * s, z], null, s).add(G.dome(0.2, 14), color, [x, y + 0.24 * s, z], null, [s, 0.85 * s, s]); for (const [a, r] of [[0.4, 0.11], [2.3, 0.12], [4.2, 0.1], [0, 0]]) M.add(G.ball(0.03, 6), WIZ.cream, [x + Math.cos(a) * r * s, y + (0.24 + 0.165 * Math.sqrt(1 - (r / 0.2) ** 2)) * s, z + Math.sin(a) * r * s], null, s); };
  const flowers = (M, x, z, seed) => { for (let k = 0; k < 4; k++) M.add(G.ball(0.055, 7), ['#ffffff', '#ffe27a', '#f6b6c8'][(k + seed) % 3], [x + (K.hash(seed, k) - 0.5) * 0.7, 0.06, z + (K.hash(seed, k + 4) - 0.5) * 0.5]); };
  const bush = (M, x, z, s, k) => M.add(G.ball(0.24, 10), WIZ.leaf[k % 3], [x, 0.1 * s, z], null, [1.2 * s, 0.75 * s, s]).add(G.ball(0.18, 10), WIZ.leaf[(k + 1) % 3], [x + 0.2 * s, 0.09 * s, z + 0.06], null, [s, 0.75 * s, s]);
  const lampM = lum('#e0b060', '#ffdf9a', 1.1, { rough: 0.5 });
  const lantern = (parent, M, x, z, h = 1.5) => { M.add(G.cyl(0.04, 0.055, h, 8), WIZ.woodDark, [x, h / 2, z]).add(G.box(0.24, 0.05, 0.24, 0.01), WIZ.gold, [x, h, z]).add(G.cone(0.2, 0.16, 4), WIZ.woodDark, [x, h + 0.36, z], [0, Math.PI / 4, 0]); add(parent, memo('lampG', () => G.ball(0.12, 12)), lampM, x, h + 0.15, z, { cast: false }); };
  // round the island's edge, clear of the props, the perch and the count-in stones in front (mirrored on every other island)
  const decor = (parent, i) => {
    const M = wizardMerge(), f = i % 2 ? -1 : 1;
    lantern(parent, M, -4.0 * f, 0.9); mushroom(M, 4.05 * f, 0, 0.35, 1.7, WIZ.crimson); mushroom(M, 3.75 * f, 0, 0.0, 1.1, WIZ.royal); mushroom(M, -3.6 * f, 0, 1.9, 1.0, WIZ.crimson);
    bush(M, -4.05 * f, 0.1, 1.1, i); bush(M, 3.2 * f, -0.9, 1.2, i + 1); flowers(M, -3.3 * f, 2.6, i); flowers(M, 1.8 * f, 3.6, i + 1); flowers(M, -1.2 * f, 3.9, i + 2);
    mesh(parent, M);
  };
  // stepping stones: a stone disc on a little rock of its own
  const STEP = (() => { const M = wizardMerge(); M.add(G.lathe([[0.42, -0.2], [0.62, -0.1], [0.62, 0.02], [0.56, 0.08], [0.001, 0.08]], 24), WIZ.stone).add(G.cone(0.42, 0.6, 9), WIZ.rock, [0, -0.46, 0], [Math.PI, 0, 0]); return M.geometry(); })();
  const step = (x, y, z, seed) => { const m = add(scene, STEP, paint, x, y, z); m.rotation.y = seed; return m; };
  // a small far-off meadow, bobbing
  const rocklet = (a, r, y, size, seed, n = 2) => {
    const g = group(scene, r * Math.sin(a), y, r * Math.cos(a)); g.rotation.y = seed; islet(g, size, size * 1.6, seed);
    for (let k = 0; k < n; k++) tree(g, (K.hash(seed, k) - 0.5) * size, 0, (K.hash(seed, k + 4) - 0.5) * size, size * (0.6 + 0.4 * K.hash(seed, k + 8)), k + seed);
    anims.push((t) => { g.position.y = y + 0.25 * Math.sin(t * 0.5 + seed); }); return g;
  };
  // clouds: soft clusters, thick below the stair and scattered behind the landmark, drifting very slowly
  function clouds() {
    const L = []; for (let c = 0; c < 26; c++) { const a = K.hash(c, 21) * Math.PI * 2, r = 24 + 80 * Math.sqrt(K.hash(c, 22)); L.push([a, r, -16 - 9 * K.hash(c, 23), 6 + 6 * K.hash(c, 24)]); }
    for (let c = 0; c < 12; c++) L.push([Math.PI + (K.hash(c, 31) - 0.5) * 2.8, 75 + 130 * K.hash(c, 32), -2 + 50 * K.hash(c, 33), 6 + 6 * K.hash(c, 34)]);
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), std('#ffffff', 0, 1, { emissive: '#c4d6ee', emissiveIntensity: 0.28 }), L.length * 5); m.castShadow = m.receiveShadow = false; m.frustumCulled = false; scene.add(m);
    const at = (t) => { L.forEach(([a, r, y, s], c) => { const b = a + t * 0.0016, cx = Math.sin(b) * r, cz = Math.cos(b) * r; for (let j = 0; j < 5; j++) { const q = 1 - 0.16 * Math.abs(j - 2); K.place(m, c * 5 + j, [cx + (j - 2) * 0.85 * s * Math.cos(b), y + 0.22 * s * Math.sin(j * 2.1 + c), cz - (j - 2) * 0.85 * s * Math.sin(b)], null, [s * q, s * 0.62 * q, s * 0.85 * q]); } }); m.instanceMatrix.needsUpdate = true; };
    at(0); let last = 0; anims.push((t) => { if (t - last > 0.2 || t < last) { last = t; at(t); } });
  }

  // ---- the game's props
  // the name board: parchment in a wooden frame, the island's number on a dark disc with a gold ring at its left
  function sign(parent, text, n) {
    const g = group(parent), PX = 200, cap = 0.3, font = `600 ${Math.round(cap / 0.7 * PX)}px "Fredoka"`, m = document.createElement('canvas').getContext('2d'); m.font = font;
    const w = m.measureText(text).width / PX, W = w + 0.95, H = 0.62, x0 = 0.2;
    const tex = K.canvasTex(Math.ceil(W * PX), Math.ceil(H * PX), (c, a, b) => { c.fillStyle = WIZ.card; c.fillRect(0, 0, a, b); c.fillStyle = WIZ.ink; c.font = font; c.textBaseline = 'alphabetic'; c.fillText(text, 0.62 * PX, b / 2 + cap * PX / 2); });
    const M = wizardMerge(); M.add(G.box(W + 0.12, H + 0.12, 0.1, 0.05), WIZ.wood, [x0, 0, -0.06]).add(G.cyl(0.42, 0.42, 0.12, 28), WIZ.gold, [x0 - W / 2, 0, -0.01], [HPI, 0, 0]); mesh(g, M);
    const face = add(g, K.roundedRect(W, H, 0.04), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), x0, 0, 0.0, { cast: false }); face.userData.isLabel = true;
    const num = K.canvasTex(160, 160, (c) => { c.fillStyle = WIZ.ink; c.fillRect(0, 0, 160, 160); c.fillStyle = WIZ.card; c.font = `700 ${n > 9 ? 88 : 106}px "Fredoka"`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(String(n), 80, 80 + (n > 9 ? 31 : 37)); });
    add(g, new THREE.CircleGeometry(0.36, 28), new THREE.MeshStandardMaterial({ map: num, roughness: 0.8 }), x0 - W / 2, 0, 0.055, { cast: false }).userData.isLabel = true;
    g.userData.width = W; return g;
  }
  // the platform a game stands on: a round stone step with a lighter top
  const dais = (g, i, H) => { mesh(g, wizardMerge().add(G.lathe([[1.06, 0], [1.05, H - 0.1], [1, H - 0.03], [0.96, H], [0.001, H]], 40), i % 2 ? WIZ.stone : '#c6bfb1', [0, 0, 0.55], null, [3.25, 1, 1.15]).add(G.cyl(1.1, 1.13, 0.16, 40), WIZ.stoneDark, [0, 0.08, 0.55], null, [3.25, 1, 1.15])); };
  // the dragon's landing stone, on a pillar of rock
  const perch = (g, i, P, H) => { mesh(g, wizardMerge().add(G.lathe([[0.5, H - 0.24], [0.78, H - 0.14], [0.78, H - 0.04], [0.73, H], [0.001, H]], 28), WIZ.stone, [P[0], 0, P[2]]).add(G.lathe([[0.62, 0], [0.5, H * 0.35], [0.46, H * 0.6], [0.56, H - 0.2]], 9), WIZ.rock, [P[0], 0, P[2]]).add(G.ball(0.2, 10), WIZ.leaf[2], [P[0] - 0.5, 0.06, P[2] + 0.35], null, [1.2, 0.6, 1])); };
  // two posts with gold tips, either side of a board
  const posts = (M, x, top, z) => { for (const s of [-1, 1]) M.add(G.cyl(0.085, 0.11, top, 10), WIZ.woodDark, [s * x, top / 2, z]).add(G.cone(0.13, 0.24, 10), WIZ.gold, [s * x, top + 0.12, z]); };
  // Read Notes: the magic mirror, a gold frame with a ball at each corner, between two posts
  function frame(g, { PW, PH, PY }) {
    const M = wizardMerge(), w = PW + 0.2, h = PH + 0.26, t = 0.2;
    for (const s of [-1, 1]) M.add(G.box(w + 2 * t, t, 0.24, 0.06), WIZ.gold, [0, PY + s * (h / 2 + t / 2), -0.08]).add(G.box(t, h, 0.24, 0.06), WIZ.gold, [s * (w / 2 + t / 2), PY, -0.08]);
    for (const s of [-1, 1]) for (const q of [-1, 1]) M.add(G.ball(0.19, 14), WIZ.gold, [s * (w / 2 + t / 2), PY + q * (h / 2 + t / 2), -0.04]);
    M.add(G.box(w, h, 0.1), WIZ.woodDark, [0, PY, -0.16]); posts(M, w / 2 + 0.36, PY + PH / 2 + 0.5, -0.2); mesh(g, M);
  }
  // Terms & Symbols: the quest board, on posts, with a wooden bench for the cards and a little hoard beside it
  function termsStand(g, { PW, PH, PY }) {
    const M = wizardMerge(); M.add(G.box(PW + 0.5, PH + 0.46, 0.2, 0.06), WIZ.wood, [0, PY, -0.14]); posts(M, PW / 2 + 0.4, PY + PH / 2 + 0.5, -0.2);
    M.add(G.box(5.3, 0.5, 1.5, 0.06), WIZ.woodDark, [0, 0.25, 0.3]).add(G.box(5.0, 0.8, 0.5, 0.05), WIZ.wood, [0, 0.72, -0.05]);
    M.add(G.box(0.62, 0.34, 0.42, 0.04), WIZ.wood, [-3.15, 0.17, 1.25], [0, 0.4, 0]).add(G.box(0.66, 0.09, 0.46, 0.03), WIZ.gold, [-3.15, 0.37, 1.25], [0, 0.4, 0]);
    for (let k = 0; k < 8; k++) M.add(G.cyl(0.07, 0.07, 0.025, 10), WIZ.gold, [-2.75 + 0.2 * Math.cos(k * 2.4) * (k % 3), 0.02 + 0.022 * (k % 3), 1.75 + 0.2 * Math.sin(k * 2.4)]);
    mesh(g, M);
  }
  const accent = (g, x, y, z, s, seed) => { const M = wizardMerge(); mushroom(M, x, y, z, 1.7 * s, seed % 2 ? WIZ.crimson : WIZ.royal); mushroom(M, x + 0.36 * s, y, z + 0.2 * s, 1.0 * s, WIZ.crimson); mesh(g, M, { cast: false }); };
  // gold tips on the props' posts, and a tuft of moss on top of the Fingering Trainer's stone
  const dress = (A) => A.top.forEach(([p, x, y, z], k) => { const M = wizardMerge(); if (k === 2 || k === 3) M.add(G.ball(0.2, 10), WIZ.leaf[2], [x, y, z], null, [1.2, 0.5, 1]).add(G.ball(0.14, 10), WIZ.leaf[0], [x + 0.2, y, z + 0.05], null, [1.2, 0.5, 1]); else M.add(G.ball(0.1, 12), WIZ.gold, [x, y + 0.02, z]).add(G.cone(0.1, 0.24, 10), WIZ.gold, [x, y + 0.18, z]); mesh(p, M, { cast: false }); });
  const deckM = std(WIZ.woodDark, 0, 0.8);
  return { G, mesh, paint, windowM, crystalM, rock, rockM, lawn, islet, tree, mushroom, bush, flowers, lantern, decor, step, rocklet, clouds, sign, dais, perch, posts, frame, termsStand, accent, dress, deckM };
}

// ---------------------------------------------------------------- the scenes, one per chapter: what stands in the middle of the stair
const WIZARD_SCENES = {
  // Chapter 1, the Wizard School. Three tiers of floating meadow, one above another, with cottages and trees on the lower two; the
  // school stands on the top one: a stone hall with a red roof, and round towers with pointed purple ones.
  school(X, W) {
    const { THREE, K, scene, add, group, SUM, SIG, A0, DA, NS, CH, anims } = X, { G, mesh, windowM } = W;
    const TIERS = [[SUM * 0.1, 11.5, 26], [SUM * 0.52, 8.6, 9], [SUM - 1, 9.2, 10]];   // [height, radius, depth of rock under it]
    const landmark = () => {
      W.clouds();
      const wins = wizardMerge(), win = (x, y, z, ry, s = 1) => wins.add(G.box(0.5, 0.8, 0.1, 0.04), '#ffffff', [x, y, z], [0, ry, 0], s).add(G.cyl(0.25, 0.25, 0.1, 14), '#ffffff', [x, y + 0.4 * s, z], [Math.PI / 2, 0, -ry], s);
      const tiers = TIERS.map(([y, r, d], k) => {
        const g = group(scene, 0, y, 0); add(g, W.rock(r, d, 90 + k, 22), W.rockM, 0, 0, 0, { cast: false }); mesh(g, wizardMerge().add(W.lawn(r, 1.1, 0.5), WIZ.grass), { cast: false }); return g;
      });
      // a stone pillar joins the tiers, so that the mountain reads as one
      for (let k = 0; k < 2; k++) { const y0 = TIERS[k][0], y1 = TIERS[k + 1][0] - TIERS[k + 1][2] * 0.72; if (y1 > y0) mesh(scene, wizardMerge().add(G.lathe([[3.8, y0 - 0.5], [2.6, y0 + 1.5], [2.1, (y0 + y1) / 2], [2.6, y1 + 1]], 12), WIZ.rock), { cast: false }); }
      // cottages and trees on the lower two
      tiers.slice(0, 2).forEach((g, k) => {
        const r = TIERS[k][1], M = wizardMerge(), W2 = wizardMerge();
        for (let j = 0; j < 7; j++) {
          const a = j / 7 * Math.PI * 2 + k * 0.4, q = r * 0.72, x = Math.sin(a) * q, z = Math.cos(a) * q, s = 1.15 + 0.35 * K.hash(j, k + 50), roof = (j + k) % 2 ? WIZ.crimson : WIZ.royal;
          if (j % 3 === 2) { M.add(G.cyl(0.95, 1.05, 3.4, 16), WIZ.stone, [x, 1.7 * s, z], null, s).add(G.cone(1.35, 2.1, 18), roof, [x, 4.4 * s, z], null, s).add(G.ball(0.12, 8), WIZ.gold, [x, 5.5 * s, z]); W2.add(G.box(0.36, 0.6, 0.1), '#ffffff', [x + Math.sin(a) * 0.98 * s, 2.2 * s, z + Math.cos(a) * 0.98 * s], [0, a, 0], s); }
          else { M.add(G.box(2.1, 1.5, 1.7), WIZ.cream, [x, 0.75 * s, z], [0, a, 0], s).add(G.gable(2.6, 1.2, 2.0), roof, [x, 1.5 * s, z], [0, a, 0], s); for (const o of [-0.55, 0.55]) W2.add(G.box(0.36, 0.5, 0.08), '#ffffff', [x + (Math.sin(a) * 0.86 + Math.cos(a) * o) * s, 0.8 * s, z + (Math.cos(a) * 0.86 - Math.sin(a) * o) * s], [0, a, 0], s); }
          W.tree(g, Math.sin(a + 0.45) * r * 0.82, 0, Math.cos(a + 0.45) * r * 0.82, 3 + K.hash(j, k + 60), j + k); if (j % 2) W.tree(g, Math.sin(a + 0.3) * r * 0.45, 0, Math.cos(a + 0.3) * r * 0.45, 3.6, j);
        }
        mesh(g, M, { cast: false }); mesh(g, W2, { mat: windowM, cast: false });
      });
      // the school, its door towards the top of the stair
      const out = A0 + (NS - 1) * DA - 0.15, s = group(tiers[2], 0, 0, 0); s.rotation.y = out; s.scale.setScalar(0.84);
      const M = wizardMerge(), tower = (x, z, r, h, roof) => { M.add(G.cyl(r * 0.94, r, h, 20), WIZ.stone, [x, h / 2, z]).add(G.cyl(r * 1.12, r * 0.98, 0.5, 20), '#cdc6b8', [x, h, z]).add(G.cone(r * 1.38, r * 2.5, 22), roof, [x, h + 0.2 + r * 1.25, z]).add(G.ball(0.2, 10), WIZ.gold, [x, h + 0.3 + r * 2.5, z]); for (let k = 0; k < Math.floor(h / 3); k++) win(x + (k % 2 ? 0.5 : -0.4) * r * 0.5, 2.2 + k * 2.9, z + r * 0.93, 0, 0.95); };
      M.add(G.box(8.6, 5, 5.4, 0.08), WIZ.stone, [0, 2.5, -2.6]).add(G.gable(9.8, 4.2, 6.4), WIZ.crimson, [0, 5, -2.6]).add(G.box(3.2, 3.6, 1.6, 0.06), '#cdc6b8', [0, 1.8, 0.5]).add(G.gable(3.9, 1.8, 2.2), WIZ.crimson, [0, 3.6, 0.5]);
      M.add(G.box(1.5, 2.1, 0.1, 0.03), WIZ.woodDark, [0, 1.05, 1.32]).add(G.cyl(0.75, 0.75, 0.1, 24), WIZ.woodDark, [0, 2.1, 1.32], [Math.PI / 2, 0, 0]).add(G.ball(0.09, 8), WIZ.gold, [0.45, 1.1, 1.42]);
      for (const x of [-3.3, 3.3]) { win(x, 2.0, 0.14, 0, 1.2); win(x * 0.72, 4.0, 0.14, 0, 0.9); } win(0, 6.6, 0.64, 0, 1.4);
      tower(-5.4, -2.2, 1.7, 10, WIZ.royal); tower(5.5, -2.6, 2.0, 14.5, WIZ.royal); tower(0.6, -6.4, 2.3, 19, WIZ.royal); tower(-3.2, -5.8, 1.2, 14, WIZ.crimson);
      for (const x of [-1.5, 1.5]) W.lantern(s, M, x, 2.4, 1.9);
      for (let k = 0; k < 16; k++) { const a = -1.5 + k * 0.2, q = 7.2 + 2.6 * K.hash(k, 71); W.flowers(M, Math.sin(a) * q, Math.cos(a) * q, k); if (k % 4 === 1) W.bush(M, Math.sin(a) * 9.6, Math.cos(a) * 9.6, 2, k); if (k % 5 === 2) W.mushroom(M, Math.sin(a) * 9, 0, Math.cos(a) * 9, 2.2, k % 2 ? WIZ.crimson : WIZ.royal); }
      for (let k = 0; k < 5; k++) M.add(G.cyl(0.62 - 0.03 * k, 0.62, 0.05, 18), WIZ.stone, [0.25 * (k % 2 ? 1 : -1), 0.02, 2.3 + k * 1.35]);
      mesh(s, M, { cast: false }); mesh(s, wins, { mat: windowM, cast: false });
      [[-8, 1.6, 4], [8.3, 1.4, 4.4], [-7.4, 4.4, 3], [6.8, 4.8, 3.2]].forEach(([x, z, h], k) => W.tree(s, x, 0, z, h, k));
      // two pennants on the tallest towers, moving in the wind
      const cloth = [[0.6, 24.9, -6.4], [5.5, 19.7, -2.6]].map(([x, y, z], k) => { const f = add(s, new THREE.PlaneGeometry(2.2, 1.0, 8, 1).translate(1.1, 0, 0), new THREE.MeshStandardMaterial({ color: k ? WIZ.crimson : WIZ.gold, roughness: 0.8, side: THREE.DoubleSide }), x, y + 0.6, z, { cast: false }), p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - p.getX(i) / 2.3)); mesh(s, wizardMerge().add(G.cyl(0.04, 0.04, 1.8, 6), WIZ.woodDark, [x, y + 0.4, z]), { cast: false }); return p; });
      anims.push((t) => cloth.forEach((p, k) => { for (let i = 0; i < p.count; i++) p.setZ(i, 0.16 * p.getX(i) * Math.sin(t * 4 - p.getX(i) * 2.2 + k)); p.needsUpdate = true; }));
    };
    // the summit: the dragon flies up to the lawn before the school's door, and the wizard cheers
    const out = A0 + (NS - 1) * DA - 0.15, next = CHAPTERS.find((c) => c.n === CH.n + 1), R = 5.2;
    SIG.summit = { dur: 8, caption: 'You made it to the Wizard School!' + (next ? ` Next stop: ${next.title}, level ${next.n}.` : ''), dist: 8.6, spot: [Math.sin(out) * R, SUM - 1, Math.cos(out) * R], out, cam: () => ({ pos: [0, SUM + 20, 60], aim: [0, SUM, 0] }) };
    return { landmark, distant: () => {} };
  },
};
for (const key of Object.keys(WIZARD_SCENES)) SCENE_REG['wizard-' + key] = { look: WIZARD_LOOK, make: (X) => { const W = wizardKit(X); return Object.assign({}, W, WIZARD_SCENES[key](X, W)); } };
