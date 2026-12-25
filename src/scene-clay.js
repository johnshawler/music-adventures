// ================================================================ Theory 1's scenery: the clay realm (Chapters 1-5)
// Each of the five clay worlds (clay-worlds.js) as a chapter's scenery: its islands, trees, decorations, stepping stones,
// landmark and the ground below, the card hills behind, its light and its colours for the game's props, and the spot on top
// of the landmark where the dragon lands at the summit. The game turns its own props to clay (CLAYED, below), and each
// chapter builds the props' stands, frames and platforms from its own things (clayProps, below).
// props: the clay colours of the game's props (stone, cover, leather, page, frame, face: the board's face), the Read Notes
// targets (shape, rims, face) and the metal and face of the Write Notes arrows and signets.
const CLAY_SCENES = {
  metronome: { props: { face: ['#2d5a3c', '#3f7a50'], targets: { shape: 'circle', rims: ['#f29ab0', '#f4ad08', '#a888e0'], face: '#ffe08a' }, arrow: ['#f4ad08', '#253677'] },
    summit: { r: 3.0, y: 1.2 }, caption: 'You made it to the top of the metronome! Tick, tock.' },
  volcano: { props: { stone: ['#7a6a66', '#94807a'], cover: ['#3a3238', '#5a4a50'], leather: ['#5a3a78', '#7a5a98'], frame: ['#e0a020', '#f6d050'], face: ['#2a2226', '#3a3036'],
    targets: { shape: 'circle', rims: ['#e0a020', '#e0a020', '#e0a020'], face: '#f3ece0' }, arrow: ['#e0a020', '#3e3438'] },
    summit: { r: 15.2, y: 5.0 }, caption: 'You made it to the rim of Tuba Volcano!' },
  drums: { props: { stone: ['#d89a68', '#e8b884'], cover: ['#12808a', '#2aa0a0'], face: ['#0e5a62', '#12808a'], targets: { shape: 'circle', rims: ['#f4ad08', '#f4ad08', '#f4ad08'], face: '#f3e6cd' }, arrow: ['#f4ad08', '#de3a26'] },
    summit: { r: 4.4, y: -0.6, d: 7.5 }, caption: 'You made it to the top of the drums!' },
  organ: { props: { stone: ['#a8c8ee', '#c4e2f4'], cover: ['#253677', '#4467b8'], leather: ['#7a5ad0', '#a888f0'], targets: { shape: 'hex', rims: ['#8fbfe0', '#8fbfe0', '#8fbfe0'], face: '#f6f8fc' }, arrow: ['#8fbfe0', '#253677'] },
    summit: { r: 1.2, y: 1.72 }, caption: 'You made it to the top of the tallest pipe!' },
  piano: { props: { stone: ['#c8b0e0', '#e0d0f0'], cover: ['#1d1a22', '#2e2a3a'], face: ['#3a2a4a', '#4a3a5c'], targets: { shape: 'key', rims: ['#1d1a22', '#1d1a22', '#1d1a22'], face: '#f8f4ec' }, arrow: ['#f4ad08', '#1d1a22'] },
    summit: { r: 3.4, y: 4.42 }, caption: 'You made it to the top of the Piano Key Tower!' },
};
// is this chapter in clay? (its scenery is one of the clay worlds)
const CLAYED = !!CLAY_SCENES[CH.scene];
// is it one of the Wizard theme's chapters (scene-wizard.js)?
const WIZARD = /^wizard-/.test(CH.scene);
// is there a dragon for a guide in place of the wisp? Then each island has a perch, a stair of stones to hop up, its own name
// board and platform, and the camera makes room for the dragon. CLAYED is only about the material: the clay itself, and
// everything moving on twos.
const GUIDED = CLAYED || WIZARD;
const poseT = (t) => (CLAYED ? CLAY.pose(t) : t);
// the page's fonts: Fredoka for the clay and Wizard chapters, the high-fantasy faces for the others
const FONT_TITLE = GUIDED ? '"Fredoka"' : '"Texturina"', FONT_TEXT = GUIDED ? '"Fredoka"' : '"Alegreya"', FONT_CAPS = GUIDED ? '"Fredoka"' : '"Oswald"';

function clayLook(key) {
  const L = CLAY_WORLDS[key].look, C = CLAY_SCENES[key], T = C.props.targets;
  // the props' colours: the storyboard's clay set (stone, cover, leather, page, frame, face), with each chapter's own changes
  const P = Object.assign({ stone: ['#c8a878', '#dcc094'], cover: ['#7a4a2c', '#9a6440'], leather: ['#de3a26', '#f2814f'], page: ['#f3e6cd', '#eec78c'], frame: ['#f4ad08', '#ee7f14'], face: ['#253677', '#4467b8'] }, C.props);
  const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
  return {
    clay: key, P,
    props: {
      stone: P.stone[0], stoneDark: shade(P.stone[0], 0.82), stoneLight: P.stone[1], wood: P.cover[1], woodDark: P.cover[0], gold: P.frame[0], goldSmooth: P.frame[0],
      banner: P.face[0], bannerDark: shade(P.face[0], 0.75), pale: P.page[0], frost: P.page[0], skin: P.page[0], leather: P.leather[0], parchDark: P.page[1],
      slab: P.stone[0], glass: P.face[0], shield: T.shape, shieldRims: T.rims, shieldFace: T.face, shieldMetal: 0, arrow: C.props.arrow,
      flame: ['#c85a10', '#ffb050'], rune: ['#253677', '#4467b8'],
    },
    // one soft key light from the upper left (the game's sun, which follows the camera), the card's colours as the sky light
    env: { top: L.env.top, horizon: L.env.horizon, bottom: L.env.bottom, intensity: 0.42, blur: 0.08, panels: [{ pos: [-22, 26, 40], size: [36, 26], color: '#fff2df', power: 2.2 }] },
    hemi: [L.env.top, L.env.bottom, 0.55], sun: L.key, sunPower: 2.5, fog: L.fog, fogNear: 160, fogFar: 1500,
    sky: L.sky, skyGlow: [], glowRGB: '255,255,255', stars: false, moon: false, moon2: false, peaks: false, cloudSea: false, drift: false,
    peak: '#8a8a8a', cloud: '#ffffff', shards: ['#c8a878', '#f4ad08', '#12808a', '#2aa0a0'],
  };
}

// ---------------------------------------------------------------- the game's props in each chapter's own things
// The game builds the working parts of its props (the book's pages, the board's face, the targets' faces, the answer cards)
// and asks the chapter for the rest, all in clay:
//   dais(g, i, H)             the platform a game stands on: an ellipse 6.5 x 2.3 centred at z = 0.55, its top at y = H
//   perch(g, i, P, H)         the dragon's perch on island i, standing at P, the dragon's feet at y = H
//   bookTrim(bk, x, y, z, k)  a piece on each corner of the Write Notes book (in the book's own axes, its face towards +z)
//   accent(g, x, y, z, s, seed)  a small thing beside the book
//   frame(g, o)               the frame and legs of the Read Notes board, round a PW x PH face centred at (0, PY), o: { PW, PH, PY, DAIS }
//   target(q, k, g, x, o)     the body (in q, the target's own group, face towards +z) and stand (in g, at x) of target k
//   termsStand(g, o)          the Terms board's back and the stand the answer cards lean on, with its accents; deckM: the cards' tray
function clayProps(key, X, W) {
  const { THREE, K, anims } = X, kit = W.kit, { M, put, grp, once, lump, ball, tube, lathe } = kit;
  const C = (c, o) => M(c, Object.assign({ tile: 1.2, marbleAmount: 0.3 }, o));
  const box = (w, h, d, r, seed, a = 0.012, seg = 2) => lump(K.roundedBox(w, h, d, r, seg), a, Math.max(0.25, Math.min(w, h, d)), seed, 1, 0.12, a);
  const cyl = (rt, rb, h, seg, seed, a = 0.012) => lump(new THREE.CylinderGeometry(rt, rb, h, seg, 2), a, 0.4, seed, 1, 0.12, a);
  const rrShape = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x, y); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  // a flat piece cut from a slab of clay (any outline), d thick, centred on z = 0
  const plate = (shape, d, seed, a = 0.008) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: Math.min(0.05, d / 3), bevelSize: 0.05, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -d / 2); return lump(g, a, 0.5, seed); };
  const bar = (p, a, b, r, m, seed) => put(p, tube([a, b], r, r, seed, 0.006, 4, 10), m);
  // a frame of four clay bars, t thick and d deep, round a w x h opening centred at (x, y, z)
  const frame4 = (p, w, h, t, d, m, x, y, z, seed) => {
    put(p, box(w + 2 * t, t, d, t * 0.4, seed), m, x, y + h / 2 + t / 2, z); put(p, box(w + 2 * t, t, d, t * 0.4, seed + 1), m, x, y - h / 2 - t / 2, z);
    for (const s of [-1, 1]) put(p, box(t, h, d, t * 0.4, seed + 2), m, x + s * (w / 2 + t / 2), y, z);
  };
  const icicle = (p, x, y, z, L, seed, m) => { const c = put(p, lump(new THREE.ConeGeometry(0.06, L, 6), 0.004, 0.1, seed), m, x, y - L / 2, z, false); c.rotation.x = Math.PI; return c; };
  const twos = (f) => anims.push((t) => f(CLAY.pose(t)));
  const CREAM = ['#f3e6cd', '#eec78c'], NAVY = ['#253677', '#4467b8'], YELLOW = ['#f4ad08', '#ee7f14'], RED = ['#de3a26', '#f2814f'], WHITE = ['#f8f4ec', '#ffffff'], BLACK = ['#1d1a22', '#2e2a3a'];
  const T = {};

  if (key === 'metronome') {
    // ---- Metronome Meadow: wood and bark, blossom, toadstools, a little metronome ticking beside the book
    const BARK = ['#7a4a2c', '#9a6440'], WOOD = ['#c98a52', '#e6ac6c'], CUT = ['#e6c08a', '#f0d4a4'], GRASS = ['#5fae4a', '#94c84e'], LEAF = ['#4f9a3a', '#9ac84a'], BLOSSOM = ['#f29ab0', '#f8d0d8'];
    const crown = (p, x, y, z, r, c, seed) => put(p, ball(r, seed), C(c, { marbleAmount: 0.5 }), x, y, z);
    // a wooden metronome s tall-ish, its arm ticking (on twos)
    const metronome = (p, x, y, z, s, seed) => {
      const g = grp(p, x, y, z); g.scale.setScalar(s);
      put(g, once('mbody', () => lump(new THREE.CylinderGeometry(0.17, 0.36, 0.7, 4, 2).rotateY(Math.PI / 4).translate(0, 0.35, 0), 0.008, 0.2, 970)), C(WOOD));
      put(g, once('mface', () => box(0.2, 0.42, 0.04, 0.02, 971, 0.004)), C(CREAM), 0, 0.34, 0.21).rotation.x = -0.19;
      const arm = grp(g, 0, 0.12, 0.25); arm.rotation.x = -0.19; const rod = grp(arm);
      put(rod, once('mrod', () => tube([[0, 0, 0], [0, 0.66, 0]], 0.02, 0.016, 972, 0.002, 4, 6)), C(NAVY));
      put(rod, once('mwt', () => box(0.1, 0.08, 0.05, 0.02, 973, 0.004)), C(YELLOW), 0, 0.42, 0.02);
      put(rod, once('mknob', () => ball(0.04, 974)), C(RED), 0, 0.67, 0);
      twos((tq) => { rod.rotation.z = 0.3 * Math.sin(tq * Math.PI * 1.6 + seed); });
      return g;
    };
    // a slice of a log, bark round it and the cut top showing its rings
    T.dais = (g, i, H) => {
      const d = grp(g, 0, 0, 0.55); d.scale.set(3.25, 1, 1.15);
      put(d, once('dais', () => cyl(1, 1.05, H, 28, 30, 0.01)), C(BARK, { tile: 1.6, marbleAmount: 0.45 }), 0, H / 2, 0);
      put(d, once('daisTop', () => cyl(0.96, 0.96, 0.04, 28, 31, 0.003)), C(CUT), 0, H, 0, false);
      [0.3, 0.55, 0.78].forEach((r, j) => put(d, once('dring' + j, () => new THREE.TorusGeometry(r, 0.012, 4, 36).rotateX(Math.PI / 2)), C(['#b9844e', '#c8945e'], { marbleAmount: 0 }), 0, H + 0.02, 0, false));
    };
    // a toadstool: cream stalk, red cap with cream spots
    T.perch = (g, i, P, H) => {
      const p = grp(g, P[0], 0, P[2]);
      put(p, once('pstem', () => cyl(0.24, 0.32, H - 0.15, 14, 40)), C(CREAM), 0, (H - 0.15) / 2, 0);
      put(p, once('pcap', () => lump(new THREE.SphereGeometry(0.62, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.012, 0.3, 41)), C(RED), 0, H - 0.2, 0).scale.y = 0.34;
      for (let j = 0; j < 6; j++) { const a = j * 1.047 + i, r = j % 2 ? 0.44 : 0.3, y = H - 0.2 + 0.34 * Math.sqrt(0.62 * 0.62 - r * r); put(p, once('pdot', () => ball(0.06, 42, 0.05, 10)), C(CREAM, { marbleAmount: 0 }), Math.cos(a) * r, y, Math.sin(a) * r, false).scale.y = 0.45; }
    };
    T.bookTrim = (bk, x, y, z, k) => {
      const f = grp(bk, x, y, z + 0.08);
      for (let j = 0; j < 5; j++) { const a = j / 5 * Math.PI * 2 + k; put(f, once('petal', () => ball(0.1, 43, 0.05, 10)), C(BLOSSOM, { marbleAmount: 0.4 }), Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0, false).scale.z = 0.45; }
      put(f, once('pc', () => ball(0.07, 44, 0.05, 10)), C(YELLOW), 0, 0, 0.04, false);
    };
    T.accent = (g, x, y, z, s, seed) => { metronome(g, x, y, z, s * 2.3, seed); W.flower(grp(g, x + 0.62 * s, y, z + 0.35 * s), 0, 0, 1.8 * s, seed + 1); };
    // the board in a wooden frame between two blossom trees
    T.frame = (g, o) => {
      const { PW, PH, PY, DAIS } = o, w = PW + 0.1, h = PH + 0.2, t = 0.26;
      frame4(g, w, h, t, 0.3, C(WOOD, { tile: 1.4 }), 0, PY, -0.1, 980);
      for (const s of [-1, 1]) {
        const x = s * (w / 2 + t + 0.1);
        put(g, tube([[x, DAIS - 0.05, -0.15], [x + s * 0.06, PY, -0.13], [x + s * 0.12, PY + h / 2 + 0.1, -0.12]], 0.12, 0.09, 985 + s, 0.01, 8, 8), C(BARK));
        crown(g, x + s * 0.14, PY + h / 2 + 0.25, -0.12, 0.38, s < 0 ? BLOSSOM : LEAF, 986 + s);
        crown(g, x + s * 0.4, PY + h / 2 - 0.02, 0.0, 0.24, s < 0 ? LEAF : BLOSSOM, 988 + s);
      }
    };
    // the targets are flowers: petals round the face, on a green stalk with two leaves
    const PET = [['#f29ab0', '#f8d0d8'], ['#f4ad08', '#ffd35a'], ['#a888e0', '#c8b0f0']];
    T.target = (q, k, g, x, o) => {
      for (let j = 0; j < 7; j++) { const a = j / 7 * Math.PI * 2 + 0.2; put(q, once('tpet', () => ball(0.17, 45, 0.05, 12)), C(PET[k], { marbleAmount: 0.4 }), Math.cos(a) * 0.42, Math.sin(a) * 0.42, -0.06).scale.z = 0.4; }
      put(g, tube([[x, o.DAIS - 0.02, 0.62], [x + 0.03, o.DAIS + 0.25, 0.72], [x, o.DAIS + 0.45, 0.8]], 0.05, 0.04, 46 + k, 0.004, 8, 6), C(GRASS));
      for (const s of [-1, 1]) { const l = put(g, once('tleaf', () => ball(0.14, 47, 0.04, 10)), C(LEAF), x + s * 0.17, o.DAIS + 0.14, 0.68); l.scale.set(1.3, 0.35, 0.7); l.rotation.z = s * 0.5; }
    };
    // a wooden notice board on two log posts, the cards leaning on a pile of two logs, toadstools and flowers at its feet
    T.termsStand = (g, o) => {
      const { PW, PH, PY } = o, w = PW + 0.2, h = PH + 0.2;
      put(g, box(w + 0.5, h + 0.5, 0.24, 0.1, 990), C(WOOD, { tile: 1.4 }), 0, PY, -0.2);
      frame4(g, w + 0.3, h + 0.3, 0.16, 0.34, C(BARK), 0, PY, -0.14, 991);
      for (const s of [-1, 1]) { const x = s * (w / 2 + 0.55); put(g, tube([[x, 0, -0.2], [x, PY + h / 2 - 0.1, -0.2]], 0.13, 0.11, 992 + s, 0.01, 6, 8), C(BARK)); crown(g, x, PY + h / 2 + 0.12, -0.2, 0.34, s < 0 ? LEAF : BLOSSOM, 994 + s); }
      put(g, once('tlog', () => cyl(0.42, 0.42, 5.6, 18, 995).rotateZ(Math.PI / 2)), C(BARK, { tile: 1.6 }), 0, 0.42, 0.42);
      put(g, once('tlog2', () => cyl(0.36, 0.36, 5.0, 16, 996).rotateZ(Math.PI / 2)), C(BARK, { tile: 1.6 }), 0, 1.05, 0.05);
      for (const s of [-1, 1]) { put(g, once('tlogEnd', () => cyl(0.38, 0.38, 0.04, 18, 997, 0.003).rotateZ(Math.PI / 2)), C(CUT), s * 2.8, 0.42, 0.42, false); put(g, once('tlogEnd2', () => cyl(0.32, 0.32, 0.04, 16, 998, 0.003).rotateZ(Math.PI / 2)), C(CUT), s * 2.5, 1.05, 0.05, false); }
      W.mushroom(grp(g, -3.2, 0, 0.7), 0, 0, 1.6, 7); W.flower(grp(g, -3.5, 0, 0.25), 0, 0, 1.4, 8); W.flower(grp(g, -2.95, 0, 1.15), 0, 0, 1.1, 5);
      W.mushroom(grp(g, 3.45, 0, 0.2), 0, 0, 1.2, 10); W.flower(grp(g, 3.05, 0, 0.0), 0, 0, 1.3, 9);
    };
    T.deckM = C(BARK);
  }

  if (key === 'volcano') {
    // ---- Tuba Volcano: basalt with glowing cracks, brass tubing, valve buttons and a tuba's bell
    const BASALT = ['#3e3438', '#5c4a4e'], ASH = ['#6a5a54', '#8a7464'], BRASS = ['#e0a020', '#f6d050'], PEARL = ['#f3ece0', '#ffffff'], OBS = ['#3a2450', '#5a3a78'];
    const lava = W.lava, brass = C(BRASS, { roughness: 0.42, marbleAmount: 0.35 }), basalt = C(BASALT, { tile: 1.6 });
    const crack = (p, pts, r, seed) => put(p, tube(pts, r, r * 0.7, seed, 0.004, 10, 6), lava, 0, 0, 0, false);
    const crystals = (p, x, y, z, s, seed) => { for (let q = 0; q < 3; q++) { const c = put(p, lump(new THREE.ConeGeometry(0.09 * s, 0.5 * s, 5, 2), 0.01, 0.2, seed + q), C(OBS, { roughness: 0.4 }), x + (q - 1) * 0.16 * s, y + 0.22 * s, z + (q % 2) * 0.12 * s); c.rotation.z = (q - 1) * 0.3; } };
    // a slab of basalt column, ash on top and a crack of lava across it
    T.dais = (g, i, H) => {
      const d = grp(g, 0, 0, 0.55); d.scale.set(3.25, 1, 1.15);
      put(d, once('dais', () => cyl(1, 1.06, H, 6, 30, 0.015).rotateY(Math.PI / 6)), basalt, 0, H / 2, 0);
      put(d, once('daisTop', () => cyl(0.96, 0.96, 0.04, 6, 31, 0.004).rotateY(Math.PI / 6)), C(ASH), 0, H, 0, false);
      crack(d, [[-0.72, H + 0.02, 0.18], [-0.35, H + 0.02, 0.34], [0.05, H + 0.02, 0.24], [0.45, H + 0.02, 0.44], [0.78, H + 0.02, 0.36]], 0.035, 32 + i);
    };
    // a brass valve: a piston on a basalt foot, a pearl button on top
    T.perch = (g, i, P, H) => {
      const p = grp(g, P[0], 0, P[2]);
      put(p, once('pbase', () => cyl(0.42, 0.5, 0.24, 6, 40).rotateY(Math.PI / 6)), basalt, 0, 0.12, 0);
      put(p, once('pstem', () => cyl(0.2, 0.22, H - 0.3, 16, 41)), brass, 0, 0.18 + (H - 0.3) / 2, 0);
      put(p, once('pcol', () => new THREE.TorusGeometry(0.27, 0.06, 8, 20).rotateX(Math.PI / 2)), brass, 0, H - 0.16, 0);
      put(p, once('pcap', () => cyl(0.4, 0.4, 0.14, 22, 42, 0.004)), C(PEARL, { marbleAmount: 0.2 }), 0, H - 0.07, 0);
    };
    T.bookTrim = (bk, x, y, z) => { put(bk, once('rivet', () => ball(0.13, 50)), brass, x, y, z + 0.06).scale.z = 0.45; put(bk, once('rivetP', () => ball(0.07, 51, 0.03, 10)), C(PEARL), x, y, z + 0.11).scale.z = 0.5; };
    T.accent = (g, x, y, z, s, seed) => { crystals(g, x, y, z, 2.2 * s, seed); put(g, lump(new THREE.CylinderGeometry(0.3 * s, 0.34 * s, 0.04, 14), 0.01, 0.2, seed + 9), lava, x + 0.5 * s, y + 0.02, z + 0.3 * s, false); };
    // the board in a loop of brass tubing on a basalt back, a tuba's bell flaring from the top right corner, its mouthpiece at the top left
    T.frame = (g, o) => {
      const { PW, PH, PY, DAIS } = o, x1 = PW / 2 + 0.22, y0 = PY - PH / 2 - 0.22, y1 = PY + PH / 2 + 0.22, z = -0.08, r = 0.11;
      put(g, box(PW + 0.44, PH + 0.44, 0.16, 0.06, 1000), basalt, 0, PY, -0.2);
      bar(g, [-x1, y1, z], [x1, y1, z], r, brass, 1001); bar(g, [-x1, y0, z], [x1, y0, z], r, brass, 1002);
      for (const s of [-1, 1]) { bar(g, [s * x1, DAIS - 0.05, z], [s * x1, y1, z], r, brass, 1003 + s); for (const y of [y0, y1]) put(g, once('elbow', () => ball(0.16, 1005)), brass, s * x1, y, z); }
      const bell = grp(g, x1 + 0.08, y1 + 0.02, z); bell.rotation.z = -1.25;
      put(bell, once('bell', () => lathe([[0.1, 0], [0.11, 0.2], [0.16, 0.38], [0.28, 0.52], [0.42, 0.6], [0.4, 0.64], [0.26, 0.57], [0.14, 0.42], [0.08, 0.22], [0.07, 0]], 24)), brass);
      put(bell, once('bellIn', () => new THREE.CircleGeometry(0.27, 20).rotateX(-Math.PI / 2)), C(['#2a1e22', '#3a2a2e']), 0, 0.5, 0, false);
      const mp = grp(g, -x1 - 0.06, y1 + 0.02, z); mp.rotation.z = 1.3;
      put(mp, once('mouth', () => lathe([[0.05, 0], [0.05, 0.14], [0.1, 0.22], [0.09, 0.25], [0.04, 0.2]], 14)), brass);
    };
    // the targets are valve buttons: a pearl face in a brass collar, a brass piston behind, on a brass pipe
    T.target = (q, k, g, x, o) => {
      put(q, once('tvalve', () => cyl(0.3, 0.3, 0.36, 18, 1020).rotateX(Math.PI / 2)), brass, 0, 0, -0.24);
      put(q, once('tcollar', () => new THREE.TorusGeometry(0.47, 0.06, 8, 28)), brass, 0, 0, 0.0);
      bar(g, [x, o.DAIS - 0.02, 0.58], [x, o.DAIS + 0.4, 0.74], 0.06, brass, 1021 + k);
    };
    // a basalt slab with lava in its cracks; the cards lean on a basalt step with a seam of lava along its front
    T.termsStand = (g, o) => {
      const { PW, PH, PY } = o, w = PW + 0.7, h = PH + 0.7;
      put(g, box(w, h, 0.4, 0.16, 1030, 0.03), basalt, 0, PY, -0.25);
      crack(g, [[-w / 2 + 0.1, PY - 0.7, 0.0], [-w / 2 + 0.2, PY - 0.2, -0.02], [-w / 2 + 0.12, PY + 0.3, 0.0], [-w / 2 + 0.24, PY + h / 2 - 0.1, -0.02]], 0.05, 1031);
      crack(g, [[w / 2 - 0.12, PY + 0.7, 0.0], [w / 2 - 0.22, PY + 0.1, -0.02], [w / 2 - 0.14, PY - h / 2 + 0.1, 0.0]], 0.05, 1032);
      put(g, box(5.3, 0.6, 1.4, 0.1, 1033, 0.025), basalt, 0, 0.3, 0.3);
      put(g, box(5.0, 1.0, 0.6, 0.1, 1034, 0.025), basalt, 0, 0.7, -0.05);
      crack(g, [[-2.6, 0.3, 1.02], [-1.3, 0.36, 1.03], [0.1, 0.28, 1.02], [1.4, 0.35, 1.03], [2.6, 0.3, 1.02]], 0.045, 1035);
      crystals(g, -3.1, 0, 0.5, 1.6, 1036); W.tree(g, 3.35, 0, 0.0, 1.6, 0);
    };
    T.deckM = basalt;
  }

  if (key === 'drums') {
    // ---- Drum Lagoon: drums, bamboo, a surfboard, starfish and shells
    const SHELLS = [['#de3a26', '#f2814f'], ['#f4ad08', '#ffd35a'], ['#12808a', '#2aa0a0'], ['#253677', '#4467b8']], BAMBOO = ['#c8a860', '#e0c888'], NODE = ['#8a7040', '#a08850'], TRUNK = ['#9a6a40', '#b88458'], PALM = ['#3f9a4a', '#7ac04a'], ROPE = ['#7a5a3a', '#9a7450'];
    // a cane of bamboo from a to b (along x or along y), ringed at its joints
    const bamboo = (p, a, b, r, seed, vert) => {
      bar(p, a, b, r, C(BAMBOO, { marbleAmount: 0.2 }), seed);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.floor(L / 0.6));
      for (let j = 1; j <= n; j++) { const u = j / (n + 1), m = put(p, once('bnode', () => new THREE.TorusGeometry(1, 0.14, 5, 14)), C(NODE), a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, false); m.scale.setScalar(r * 1.02); if (vert) m.rotation.x = Math.PI / 2; else m.rotation.y = Math.PI / 2; }
    };
    // a big drum lying on the sand: a teal shell, a white stripe, yellow hoops and a cream head
    T.dais = (g, i, H) => {
      const d = grp(g, 0, 0, 0.55); d.scale.set(3.25, 1, 1.15);
      put(d, once('dais', () => cyl(1, 1, H, 32, 30, 0.006)), C(SHELLS[2], { tile: 1.6 }), 0, H / 2, 0);
      for (const y of [0.05, H - 0.04]) put(d, once('dhoop', () => new THREE.CylinderGeometry(1.02, 1.02, 0.09, 40, 1, true)), C(SHELLS[1]), 0, y, 0, false);
      put(d, once('dstripe', () => new THREE.CylinderGeometry(1.006, 1.006, 0.12, 40, 1, true)), C(WHITE), 0, H / 2, 0, false);
      put(d, once('dskin', () => cyl(0.98, 0.98, 0.03, 32, 31, 0.002)), C(CREAM, { marbleAmount: 0.1 }), 0, H, 0, false);
    };
    // a bongo
    T.perch = (g, i, P, H) => { W.drum(g, 0.4, H, SHELLS[i % 2 ? 3 : 0], 130 + (i % 3), P[0], H / 2, P[2], 6); };
    T.bookTrim = (bk, x, y, z, k) => { const f = grp(bk, x, y, z + 0.04); f.rotation.x = Math.PI / 2; W.star(f, 0, 0, 0.9, k); };
    T.accent = (g, x, y, z, s, seed) => { W.drum(g, 0.56 * s, 0.84 * s, SHELLS[0], seed, x, y + 0.42 * s, z, 5); W.drum(g, 0.46 * s, 0.74 * s, SHELLS[1], seed + 1, x + 0.95 * s, y + 0.37 * s, z + 0.1 * s, 5); W.star(grp(g, 0, y, 0), x + 0.5 * s, z + 0.75 * s, 2.6 * s, seed); };
    // the board lashed into a frame of bamboo, palm fronds sprouting from the top of the right-hand cane
    T.frame = (g, o) => {
      const { PW, PH, PY, DAIS } = o, x1 = PW / 2 + 0.2, y0 = PY - PH / 2 - 0.2, y1 = PY + PH / 2 + 0.2, z = -0.08;
      put(g, box(PW + 0.4, PH + 0.4, 0.12, 0.05, 1100), C(TRUNK), 0, PY, -0.2);
      bamboo(g, [-x1 - 0.3, y1, z], [x1 + 0.3, y1, z], 0.1, 1101, false); bamboo(g, [-x1 - 0.3, y0, z], [x1 + 0.3, y0, z], 0.1, 1102, false);
      for (const s of [-1, 1]) { bamboo(g, [s * x1, DAIS - 0.05, z], [s * x1, y1 + 0.35, z], 0.12, 1103 + s, true); for (const y of [y0, y1]) put(g, once('lash', () => new THREE.TorusGeometry(0.16, 0.035, 5, 14).rotateY(Math.PI / 4)), C(ROPE), s * x1, y, z, false); }
      for (let j = 0; j < 4; j++) { const f = new THREE.ConeGeometry(0.1, 0.9, 6, 3); f.translate(0, 0.45, 0); f.scale(1, 1, 0.28); const fr = put(g, lump(f, 0.01, 0.3, 1110 + j), C(PALM, { marbleAmount: 0.5 }), x1, y1 + 0.35, z); fr.rotation.set(0, Math.PI + (j - 1.5) * 0.55, 0); fr.rotateZ(1.15 + 0.18 * (j % 2)); }
    };
    // the targets are drums: a coloured shell behind the face and a yellow hoop round it, on a driftwood stick
    T.target = (q, k, g, x, o) => {
      put(q, once('tshell', () => cyl(0.44, 0.4, 0.34, 20, 1120).rotateX(Math.PI / 2)), C(SHELLS[[0, 3, 2][k]]), 0, 0, -0.24);
      put(q, once('thoop', () => new THREE.TorusGeometry(0.47, 0.05, 8, 28)), C(SHELLS[1]), 0, 0, 0.0);
      bar(g, [x, o.DAIS - 0.02, 0.58], [x, o.DAIS + 0.4, 0.74], 0.05, C(TRUNK), 1121 + k);
    };
    // a surfboard behind the board; the cards lean on three drums, a driftwood plank across their fronts
    T.termsStand = (g, o) => {
      const { PW, PH, PY } = o, w = PW + 1.3, h = PH + 0.9;
      put(g, once('surf', () => plate(rrShape(w, h, h / 2 - 0.02), 0.2, 1130)), C(SHELLS[2], { tile: 1.4 }), 0, PY, -0.24);
      put(g, once('surfS', () => plate(rrShape(4.5, 0.16, 0.08), 0.04, 1131)), C(SHELLS[0]), 0, PY + h / 2 - 0.28, -0.12, false);
      put(g, once('surfS2', () => plate(rrShape(4.5, 0.12, 0.06), 0.04, 1132)), C(SHELLS[1]), 0, PY - h / 2 + 0.28, -0.12, false);
      [-1.85, 0, 1.85].forEach((x, j) => W.drum(g, 0.62, 1.05, SHELLS[[0, 3, 1][j]], 1135 + j, x, 0.52, 0.05, 8));
      put(g, box(5.4, 0.14, 0.42, 0.06, 1138), C(TRUNK), 0, 0.5, 0.82);
      W.star(g, -3.25, 0.6, 2.0, 3); W.shell(g, -3.0, 1.1, 1.7, 4); W.shell(g, -3.5, 0.1, 1.4, 6);
      W.drum(g, 0.3, 0.5, SHELLS[1], 1140, 3.4, 0.25, 0.1, 5); W.shell(g, 3.0, 0.4, 1.5, 5);
    };
    T.deckM = C(TRUNK);
  }

  if (key === 'organ') {
    // ---- Organ Glacier: ice and snow, organ pipes capped with snow, icicles, penguins
    const ICE = ['#8fbfe0', '#c4e2f4'], SNOW = ['#f6f8fc', '#dfe8f6'], PIPE = [['#a8c8ee', '#e4f0fc'], ['#b8b4ec', '#e0dcfa'], ['#cfe4f4', '#ffffff']], MOUTH = ['#24304e', '#34406a'];
    const ice = C(ICE, { roughness: 0.42 }), snow = C(SNOW), icic = C(['#cfe8f8', '#ffffff'], { roughness: 0.35, marbleAmount: 0 });
    // an organ pipe standing on y: a dark mouth on its front, a cap of snow on top
    const pipe = (p, x, y, z, r, h, c, seed) => {
      put(p, cyl(r, r, h, 14, seed, 0.006).translate(0, h / 2, 0), C(c, { roughness: 0.42 }), x, y, z);
      put(p, box(r * 1.1, r, r * 0.6, r * 0.25, seed + 1, 0.004), C(MOUTH), x, y + Math.min(h * 0.25, 0.5), z + r * 0.8, false);
      put(p, lump(new THREE.SphereGeometry(r * 1.12, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0.004, 0.2, seed + 2), snow, x, y + h - 0.02, z, false).scale.y = 0.45;
    };
    // an ice floe with snow on top, icicles along its front
    T.dais = (g, i, H) => {
      const d = grp(g, 0, 0, 0.55); d.scale.set(3.25, 1, 1.15);
      put(d, once('dais', () => cyl(1, 0.92, H - 0.08, 9, 30, 0.012)), ice, 0, (H - 0.08) / 2, 0);
      put(d, once('daisTop', () => cyl(1.03, 1.0, 0.12, 9, 31, 0.01)), snow, 0, H - 0.04, 0);
      for (let j = 0; j < 6; j++) { const a = (j - 2.5) * 0.3; icicle(g, 3.3 * Math.sin(a), H - 0.12, 0.55 + 1.17 * Math.cos(a), 0.2 + 0.12 * K.hash(i, j), 33 + j, icic); }
    };
    // a short organ pipe, snow on its top
    T.perch = (g, i, P, H) => pipe(g, P[0], 0, P[2], 0.36, H - 0.14, PIPE[i % 3], 40 + (i % 3) * 3);
    T.bookTrim = (bk, x, y, z, k) => { put(bk, once('sb', () => ball(0.13, 50)), snow, x, y, z + 0.07); if (y < 0) icicle(bk, x + 0.08, y - 0.05, z + 0.05, 0.28, 52 + k, icic); };
    T.accent = (g, x, y, z, s, seed) => { W.penguin(grp(g, x, y, z), 0, 0, 2.6 * s, seed); put(g, ball(0.2 * s, seed + 3), snow, x + 0.6 * s, y + 0.12 * s, z + 0.3 * s); put(g, ball(0.13 * s, seed + 4), snow, x + 0.85 * s, y + 0.08 * s, z + 0.1 * s); };
    // the board in a frame of ice, snow along its top, icicles under it, organ pipes rising behind at both sides
    T.frame = (g, o) => {
      const { PW, PH, PY, DAIS } = o, w = PW + 0.1, h = PH + 0.2, t = 0.26;
      frame4(g, w, h, t, 0.32, ice, 0, PY, -0.1, 1200);
      for (let j = 0; j < 9; j++) put(g, ball(0.2 + 0.06 * K.hash(j, 1), 1202 + j), snow, (j - 4) * (w + 2 * t) / 9, PY + h / 2 + t + 0.02, -0.1).scale.set(1.4, 0.55, 1.1);
      for (let j = 0; j < 7; j++) icicle(g, (j - 3) * 0.75 + 0.2 * K.hash(j, 2), PY - h / 2 - t, 0.0, 0.2 + 0.18 * K.hash(j, 3), 1212 + j, icic);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) pipe(g, s * (w / 2 - 0.1 + j * 0.34), DAIS, -0.5 - 0.05 * j, 0.16, 4.0 + 0.25 * j - DAIS, PIPE[j], 1220 + j + (s > 0 ? 3 : 0));
      for (const s of [-1, 1]) { const b = PY - h / 2 - t, hh = b - DAIS + 0.05; put(g, box(0.45, hh, 0.4, 0.1, 1230 + s), ice, s * (w / 2 - 0.3), DAIS + hh / 2 - 0.05, -0.1); }
    };
    // the targets are ice plaques, each with a cap of snow, on posts of ice
    T.target = (q, k, g, x, o) => {
      put(q, once('tsnow', () => ball(0.22, 1250)), snow, 0, 0.43, -0.02).scale.set(1.6, 0.5, 0.9);
      bar(g, [x, o.DAIS - 0.02, 0.58], [x, o.DAIS + 0.4, 0.74], 0.07, ice, 1251 + k);
    };
    // a wall of glacier ice with snow on top and organ pipes behind it; the cards lean on a bank of snow; penguins
    T.termsStand = (g, o) => {
      const { PW, PH, PY } = o, w = PW + 0.7, h = PH + 0.7;
      put(g, box(w, h, 0.4, 0.18, 1260, 0.03), ice, 0, PY, -0.25);
      for (let j = 0; j < 10; j++) put(g, ball(0.24 + 0.08 * K.hash(j, 4), 1261 + j), snow, (j - 4.5) * w / 10, PY + h / 2 - 0.02, -0.2).scale.set(1.3, 0.55, 1.2);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) pipe(g, s * (w / 2 + 0.1 + j * 0.34), 0, -0.45 - 0.05 * j, 0.16, 3.9 + 0.25 * j, PIPE[j], 1272 + j + (s > 0 ? 3 : 0));
      put(g, box(5.4, 0.62, 1.5, 0.28, 1280, 0.05), snow, 0, 0.3, 0.3);
      put(g, box(5.0, 1.1, 0.6, 0.26, 1281, 0.05), snow, 0, 0.62, -0.05);
      W.penguin(grp(g, -3.2, 0, 0.6), 0, 0, 2.2, 3); put(g, ball(0.3, 1282), snow, -3.4, 0.16, 1.2); W.penguin(grp(g, 3.4, 0, 0.0), 0, 0, 1.8, 7);
    };
    T.deckM = ice;
  }

  if (key === 'piano') {
    // ---- Piano Key Tower: black lacquer, white and black keys, gold
    const GOLD = ['#f4ad08', '#ffd35a'], CLOUD = ['#fbf6f2', '#f2e4ee'];
    const white = C(WHITE, { marbleAmount: 0.1 }), black = C(BLACK, { roughness: 0.4, marbleAmount: 0.15 }), gold = C(GOLD, { roughness: 0.45 });
    // a platform of white keys side by side, black keys on their back halves
    T.dais = (g, i, H) => {
      const n = 11, kw = 6.5 / n, wk = once('dkw', () => box(kw - 0.03, H, 2.3, 0.08, 30, 0.006, 1)), bk = once('dkb', () => box(kw * 0.56, 0.2, 1.2, 0.06, 31, 0.004, 1));
      for (let j = 0; j < n; j++) { const x = (j - (n - 1) / 2) * kw; put(g, wk, white, x, H / 2, 0.55); if (j < n - 1 && [0, 1, 3, 4, 5].includes(j % 7)) put(g, bk, black, x + kw / 2, H + 0.08, 0.0); }
    };
    // a piano stool: a round black cushion on a gold column
    T.perch = (g, i, P, H) => {
      const p = grp(g, P[0], 0, P[2]);
      put(p, once('pfoot', () => cyl(0.3, 0.38, 0.1, 18, 40)), gold, 0, 0.05, 0);
      put(p, once('pcol', () => cyl(0.08, 0.1, H - 0.24, 10, 41)), gold, 0, 0.1 + (H - 0.24) / 2, 0);
      put(p, once('pring', () => new THREE.TorusGeometry(0.4, 0.04, 6, 24).rotateX(Math.PI / 2)), gold, 0, H - 0.17, 0);
      put(p, once('pseat', () => cyl(0.44, 0.42, 0.18, 22, 42, 0.006)), black, 0, H - 0.09, 0);
    };
    // gold eighth notes on the book's corners
    T.bookTrim = (bk, x, y, z) => {
      const n = grp(bk, x - 0.05, y - 0.08, z + 0.07);
      put(n, once('nh', () => ball(0.08, 50, 0.03, 10)), gold).scale.set(1.3, 0.9, 0.6);
      put(n, once('ns', () => tube([[0.09, 0.02, 0], [0.09, 0.3, 0]], 0.02, 0.02, 51, 0.002, 4, 6)), gold);
      put(n, once('nf', () => tube([[0.09, 0.3, 0], [0.18, 0.22, 0], [0.2, 0.12, 0]], 0.022, 0.014, 52, 0.002, 6, 6)), gold);
    };
    T.accent = (g, x, y, z, s, seed) => { W.tree(g, x, y, z, 2.4 * s, 2); for (let q = 0; q < 3; q++) put(g, ball(0.32 * s * (1 - 0.25 * q), seed + q), C(CLOUD), x + (q - 0.5) * 0.4 * s, y + 0.15 * s, z + 0.35 * s + (q % 2) * 0.15 * s); };
    // the board in black lacquer, beaded in gold, on turned gold legs
    T.frame = (g, o) => {
      const { PW, PH, PY, DAIS } = o, w = PW + 0.1, h = PH + 0.2, t = 0.28, b = PY - h / 2 - t;
      frame4(g, w, h, t, 0.36, black, 0, PY, -0.12, 1300);
      frame4(g, w, h, 0.045, 0.06, gold, 0, PY, 0.07, 1302);
      const leg = once('pleg', () => lathe([[0.001, 0], [0.12, 0], [0.13, 0.05], [0.07, 0.12], [0.09, 0.3], [0.06, 0.5], [0.1, 0.6], [0.11, 0.66], [0.001, 0.68]], 14));
      for (const s of [-1, 1]) put(g, leg, gold, s * (w / 2 - 0.25), DAIS, -0.12).scale.y = (b - DAIS + 0.02) / 0.68;
    };
    // the targets are white keys edged in black, on gold posts
    T.target = (q, k, g, x, o) => { bar(g, [x, o.DAIS - 0.02, 0.58], [x, o.DAIS + 0.4, 0.74], 0.05, gold, 1320 + k); };
    // the lid of a grand piano propped up behind the board; the cards lean on the piano's body, its keys along the front
    T.termsStand = (g, o) => {
      const { PW, PH, PY } = o, w = PW + 0.8, h = PH + 0.8, s = new THREE.Shape(), x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, r = 0.25;
      s.moveTo(x0 + r, y0); s.lineTo(x1 - 0.9, y0); s.quadraticCurveTo(x1 + 0.35, y0, x1 + 0.25, 0); s.quadraticCurveTo(x1 + 0.1, y1, x1 - 1.4, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
      put(g, once('lid', () => plate(s, 0.16, 1330)), black, 0, PY, -0.24);
      frame4(g, PW + 0.08, PH + 0.08, 0.04, 0.05, gold, 0, PY, -0.13, 1331);
      put(g, box(5.4, 0.62, 1.5, 0.08, 1332, 0.006), black, 0, 0.31, 0.3);
      put(g, box(5.0, 1.1, 0.6, 0.08, 1333, 0.006), black, 0, 0.62, -0.05);
      const wk = once('tkw', () => box(0.3, 0.36, 0.08, 0.04, 1334, 0.003, 1)), bk = once('tkb', () => box(0.17, 0.22, 0.1, 0.03, 1335, 0.003, 1));
      for (let j = 0; j < 16; j++) { const x = (j - 7.5) * 0.33; put(g, wk, white, x, 0.3, 1.06, false); if (j < 15 && [0, 1, 3, 4, 5].includes(j % 7)) put(g, bk, black, x + 0.165, 0.38, 1.1, false); }
      W.tree(g, -3.3, 0, 0.5, 1.6, 2); W.tree(g, 3.4, 0, 0.0, 1.3, 5);
      for (let q = 0; q < 3; q++) put(g, ball(0.3 * (1 - 0.2 * q), 1340 + q), C(CLOUD), -3.0 + q * 0.35, 0.14, 1.15 - (q % 2) * 0.2);
    };
    T.deckM = black;
  }
  return T;
}

function sceneClay(key) {
  return (X) => {
    const { THREE, K, scene, anims, SIG, SUM, A0, DA, NS } = X, C = CLAY_SCENES[key], look = CLAY_WORLDS[key].look;
    const W = CLAY_WORLDS[key].make({ THREE, K, scene, RAD: X.RAD, SUM, STEP: X.STEP, A0, DA, NS, spireA: X.spireA, lite: true }), kit = W.kit;
    anims.push((t) => W.update(CLAY.pose(t)));
    // small islets floating by: the far ones smaller than the game's own, all bobbing on twos
    const rocklet = (a, r, y, size, seed) => { const g = W.rocklet(a, r, y, size > 2 ? size * 0.6 : size, seed); anims.push((t) => { g.position.y = y + 0.25 * Math.sin(CLAY.pose(t) * 0.5 + seed); }); return g; };
    const landmark = () => { W.backdrop(look, { dome: false, fog: false, mat: X.dim }); W.landmark(); W.below(); };
    // the summit: the dragon lands on top of the landmark, a little round from the stair's last island, and cheers
    const out = A0 + (NS - 1) * DA - 0.15;
    // (the next level's world, round the five again; the last chapter has none)
    const next = CHAPTERS.find((c) => c.n === CH.n + 1);
    SIG.summit = { dur: 8, caption: C.caption + (next ? ` Next stop: ${next.title}, level ${next.n}.` : ' You have finished the climb!'), dist: C.summit.d, spot: [Math.sin(out) * C.summit.r, SUM + C.summit.y, Math.cos(out) * C.summit.r], out, cam: () => ({ pos: [0, SUM + 20, 60], aim: [0, SUM, 0] }) };
    return Object.assign({ islet: W.islet, tree: W.tree, decor: W.decor, step: W.step, rocklet, landmark, distant: () => {}, sign: (p, text, n) => W.sign(p, text, n, look.signC), W, kit }, clayProps(key, X, W));
  };
}
for (const key of Object.keys(CLAY_SCENES)) SCENE_REG[key] = { look: clayLook(key), make: sceneClay(key) };
