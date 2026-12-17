// ================================================================ the clay realm: one world for each chapter of Theory 1
// Everything is plasticine on a tabletop, in front of coloured card. Each chapter climbs a stair of clay islands round a
// giant music landmark:
//   1 Metronome Meadow   a wooden metronome on a green hill, its arm swinging; woodblock stepping stones
//   2 Tuba Volcano       a basalt volcano whose crater is a brass tuba bell puffing smoke rings; basalt stepping stones
//   3 Drum Lagoon        a tower of stacked drums standing in a turquoise lagoon, palm trees; tom-tom stepping stones
//   4 Organ Glacier      a glacier of ice organ pipes, fir trees and penguins; ice-floe stepping stones
//   5 Piano Key Tower    a tower wrapped in a spiral of piano keys above a sea of sunset clouds; piano-key stepping stones
// CLAY_WORLDS[key] = { title, look, make(X) }; make returns the world's builders, as the chapter scenery does (SCENE_REG):
//   islet(parent, r, depth, seed), tree(parent, x, y, z, h, seed), decor(parent, i), step(x, y, z, seed) -> mesh,
//   landmark(), below(), distant(), and sign(parent, text, n) for the island's name board; and the small things the game's
//   props reuse (scene-clay.js): flower and mushroom (Meadow), lava (Volcano), drum, star and shell (Lagoon), penguin (Glacier),
//   key (Tower).
// X: { THREE, K, scene, add?, RAD, SUM, STEP, A0, DA, NS, spireA, lite }.
const CLAY_WORLDS = {};
// where each island's small decorations stand (mirrored on every other island), clear of the props, the dragon's perch at the
// front right and the stepping stones
const CLAY_SPOTS = [[4.25, -1.25], [-3.95, 0.2], [-3.7, 2.4], [-4.1, 0.6], [4.15, 0.1]];

function clayKit(X) {
  const { THREE, K, scene } = X, { mat, lumpy, part } = CLAY, lite = !!X.lite;
  const mats = {};
  // one material per colour and finish, shared by everything that uses it
  const M = (c, o = {}) => { const key = JSON.stringify([c, o]); return mats[key] || (mats[key] = mat(c, Object.assign({ lite }, o))); };
  const put = (parent, geo, m, x = 0, y = 0, z = 0, cast = true) => { const p = part(geo, m); p.position.set(x, y, z); p.castShadow = cast; parent.add(p); return p; };
  const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const geos = {}; const once = (key, f) => geos[key] || (geos[key] = f());
  const lump = (geo, amount, size, seed, dents = 0, dentSize = 0.25, dentDepth = 0.03) => lumpy(geo, { amount, size, seed, dents, dentSize, dentDepth });
  // (in lite mode small balls get fewer facets: the lumps hide them)
  const ball = (r, seed, a = 0.06, seg = lite ? (r < 0.25 ? 10 : r < 0.6 ? 14 : 18) : 18) => lump(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), r * a, r * 0.8, seed, 2, r * 0.5, r * 0.06);
  const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(1e-3, x), y)), seg);
  // several pieces of one material as one geometry (one draw instead of many): parts [[geometry, Matrix4], ...]; keeps the
  // attributes every part has
  const merge = (parts) => {
    const outs = parts.map(([g, m]) => (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m)), res = new THREE.BufferGeometry();
    for (const name of Object.keys(outs[0].attributes)) {
      if (!outs.every((o) => o.attributes[name] && o.attributes[name].itemSize === outs[0].attributes[name].itemSize)) continue;
      const arr = new Float32Array(outs.reduce((n, o) => n + o.attributes[name].array.length, 0)); let off = 0;
      for (const o of outs) { arr.set(o.attributes[name].array, off); off += o.attributes[name].array.length; }
      res.setAttribute(name, new THREE.BufferAttribute(arr, outs[0].attributes[name].itemSize));
    }
    outs.forEach((o) => o.dispose()); res.computeBoundingSphere(); return res;
  };
  // a tube through points with its radius running r0 -> r1 (stalks, trunks, snakes of clay)
  const tube = (pts, r0, r1, seed, a = 0.01, n = 16, radial = 8) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), g = new THREE.TubeGeometry(curve, n, 1, radial, false), P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i <= n; i++) { const c = curve.getPointAt(i / n), r = K.lerp(r0, r1, i / n); for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j, dx = P.getX(k) - c.x, dy = P.getY(k) - c.y, dz = P.getZ(k) - c.z, l = Math.hypot(dx, dy, dz) || 1; P.setXYZ(k, c.x + dx * r, c.y + dy * r, c.z + dz * r); N.setXYZ(k, dx / l, dy / l, dz / l); } }
    return lump(g, a, Math.max(r0, 0.1) * 3, seed);
  };
  // an island: a dumpling of clay, rounded underneath, with a layer of a second clay pressed on top that droops over the edge
  // in drips (grass, sand, snow, cloud). The top surface is at y = 0.
  function island(parent, r, depth, seed, { body, top, drip = 0.5, bodyO = {}, topO = {} }) {
    const bodyG = lathe([[0.001, -depth], [0.2 * r, -depth * 0.95], [0.44 * r, -depth * 0.78], [0.66 * r, -depth * 0.52], [0.84 * r, -depth * 0.28], [0.96 * r, -0.6], [1.0 * r, -0.25], [0.96 * r, -0.02], [0.5 * r, 0], [0.001, 0]], 30);
    put(parent, lump(bodyG, r * 0.04, r * 0.4, seed, 6, r * 0.22, r * 0.035), M(body, Object.assign({ tile: 2.2, bump: 0.012, lump: 0.05, lumpSize: 0.8 }, bodyO)), 0, -0.02, 0);
    const topG = lathe([[0.001, 0.05], [0.5 * r, 0.07], [0.88 * r, 0.04], [1.02 * r, -0.05], [1.06 * r, -0.18], [1.045 * r, -0.3], [1.0 * r, -0.34], [0.9 * r, -0.3]], 36), P = topG.attributes.position;
    const rr = K.rng(seed * 31 + 7), drips = Array.from({ length: 7 }, () => [rr() * Math.PI * 2, rr.range(0.12, 0.3), rr.range(0.25, 0.75) * drip]);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y > -0.04) continue;
      const a = Math.atan2(z, x), f = K.clamp((-y - 0.04) / 0.3); let d = 0;
      for (const [a0, w, L] of drips) { const da = Math.abs(((a - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / w; if (da < 1) d = Math.max(d, L * (1 - da * da)); }
      P.setY(i, y - f * d);
    }
    topG.computeVertexNormals();
    put(parent, lump(topG, r * 0.012, r * 0.3, seed + 3, 4, r * 0.18, 0.04), M(top, Object.assign({ tile: 1.6, bump: 0.009, lump: 0.03, lumpSize: 0.5 }, topO)));
  }
  // the card behind the world: a dome painted with the chapter's card colours (the tooth of the paper in it), rings of
  // cut-out card hills at three distances, and haze of the card's colour so far things settle into it. o: { dome: false (the game
  // draws its own sky), fog: false (the game sets its own), mat(m) (told of each card material, so the game can dim it) }
  function backdrop(look, o = {}) {
    const tex = K.canvasTex(1024, 1024, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h); look.sky.forEach(([s, c]) => g.addColorStop(s, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      const im = ctx.getImageData(0, 0, w, h), d = im.data, r = K.rng(5);
      for (let i = 0; i < d.length; i += 4) { const v = r.range(-5, 5); d[i] += v; d[i + 1] += v; d[i + 2] += v; }
      ctx.putImageData(im, 0, 0);
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
    if (o.dome !== false) scene.add(dome);
    // flats: a strip of card with a hill line cut along its top, bent round into a ring facing in
    look.flats.forEach((f, k) => {
      const ft = K.canvasTex(2048, 256, (ctx, w, h) => {
        const r = K.rng(40 + k), n = K.noise(40 + k); ctx.fillStyle = f.color; ctx.beginPath(); ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 8) { const u = x / w, y = h * (1 - f.h * (0.55 + 0.45 * (n.fbm(u * f.n, k * 3.1, 0, 3) + 0.5))); ctx.lineTo(x, y); }
        ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        ctx.globalCompositeOperation = 'source-atop'; const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.06)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        void r;
      }, { repeat: [f.repeat || 3, 1] });
      ft.wrapS = THREE.RepeatWrapping;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(f.r, f.r, f.tall, 64, 1, true), new THREE.MeshBasicMaterial({ map: ft, side: THREE.BackSide, transparent: true, alphaTest: 0.5, fog: true }));
      ring.position.y = f.y + f.tall / 2; ring.rotation.y = k * 1.3; ring.castShadow = ring.receiveShadow = false; scene.add(ring); if (o.mat) o.mat(ring.material);
    });
    if (o.fog !== false) scene.fog = new THREE.Fog(new THREE.Color(look.fog), look.fogNear || 160, look.fogFar || 1500);
    return dome;
  }
  // the island's name board: a slab of clay with fat letters pressed on it, and the island's number on a disc at its left
  function sign(parent, text, n, { slab = ['#253677', '#4467b8'], letters = ['#f3e6cd', '#eec78c'], disc = ['#f4ad08', '#ee7f14'], numC = ['#de3a26', '#f2814f'], font = '600 200px "Fredoka"', size = 0.42 } = {}) {
    const g = grp(parent), word = K.text3d(text, { font, size, depth: 0.07, bevel: 0.022, bevelSegments: lite ? 2 : 3, curveSegments: lite ? 12 : 48, detail: lite ? 160 : 320 }), w = word.userData.width;
    const W = w + 0.75, H = size * 1.35;
    put(g, lump(K.roundedBox(W, H, 0.16, 0.07, 4), 0.012, 0.4, 900 + n, 3, 0.2, 0.015), M(slab, { tile: 1.0, marbleAmount: 0.3 }), 0.2, 0, -0.06);
    put(g, lump(word, 0.006, 0.25, 910 + n), M(letters, { tile: 0.8, marbleAmount: 0.15 }), 0.2 + 0.22, -size * 0.02, 0.04);
    const dx = 0.2 - W / 2;
    put(g, lump(new THREE.CylinderGeometry(0.33, 0.33, 0.14, 24).rotateX(Math.PI / 2), 0.01, 0.3, 920 + n, 2, 0.12, 0.012), M(disc, { tile: 0.9 }), dx, 0, 0.0);
    const num = K.text3d(String(n), { font: '700 200px "Fredoka"', size: 0.42, depth: 0.06, bevel: 0.02, bevelSegments: lite ? 2 : 3, curveSegments: lite ? 12 : 48, detail: lite ? 160 : 320 });
    put(g, lump(num, 0.004, 0.2, 930 + n), M(numC, { tile: 0.8 }), dx, -0.03, 0.08);
    g.userData.width = W;
    return g;
  }
  return { THREE, K, M, put, grp, once, lump, ball, lathe, tube, island, backdrop, sign, lumpy, part, merge };
}

// ================================================================ 1. Metronome Meadow
CLAY_WORLDS.metronome = {
  title: 'Metronome Meadow',
  look: {
    sky: [[0, '#7fc3cf'], [0.42, '#a8dbd9'], [0.5, '#c8ebdf'], [0.56, '#b0d8c4'], [1, '#6aa58c']], fog: '#b9e0d8',
    flats: [{ r: 560, y: -60, tall: 170, h: 0.55, n: 5, color: '#79b86e' }, { r: 760, y: -70, tall: 260, h: 0.6, n: 4, color: '#98c98a' }, { r: 980, y: -80, tall: 380, h: 0.55, n: 3, color: '#b6dca6' }],
    key: '#fff1dc', env: { top: '#f6f2ea', horizon: '#bfe0d6', bottom: '#4f7a5e' },
    signC: { slab: ['#253677', '#4467b8'] },
  },
  make(X) {
    const k = clayKit(X), { THREE, K, M, put, grp, once, lump, ball, lathe, tube, island } = k;
    const BARK = ['#7a4a2c', '#9a6440'], LEAF = ['#4f9a3a', '#9ac84a'], BLOSSOM = ['#f29ab0', '#f8d0d8'], GRASS = ['#5fae4a', '#94c84e'], SOIL = ['#8a5a3a', '#a8744a'];
    const islet = (parent, r, depth, seed) => island(parent, r, depth, seed, { body: SOIL, top: GRASS, drip: 0.55 });
    const tree = (parent, x, y, z, h, seed) => {
      const g = grp(parent, x, y, z), bend = (K.hash(seed, 1) - 0.5) * 0.3 * h;
      put(g, tube([[0, 0, 0], [bend * 0.3, 0.3 * h, 0], [bend, 0.6 * h, 0.05 * h]], 0.07 * h, 0.045 * h, seed), M(BARK));
      put(g, ball(0.3 * h, seed + 1), M(seed % 3 === 1 ? BLOSSOM : LEAF, { marbleAmount: 0.5 }), bend, 0.76 * h, 0.05 * h);
      put(g, ball(0.18 * h, seed + 2), M(seed % 3 === 1 ? BLOSSOM : LEAF, { marbleAmount: 0.5 }), bend + 0.2 * h, 0.62 * h, 0.12 * h);
      return g;
    };
    const flower = (p, x, z, s, seed) => {
      const c = [['#de3a26', '#f2814f'], ['#f4ad08', '#ffd35a'], ['#f3e6cd', '#ffffff'], ['#7a5ad0', '#a888f0']][seed % 4];
      put(p, tube([[0, 0, 0], [0.03 * s, 0.25 * s, 0], [0, 0.45 * s, 0.02 * s]], 0.025 * s, 0.02 * s, seed), M(GRASS), x, 0, z);
      put(p, ball(0.1 * s, seed, 0.1, 12), M(c), x, 0.47 * s, z + 0.02 * s);
      put(p, ball(0.045 * s, seed + 1, 0.05, 10), M(['#f4ad08', '#ee7f14']), x, 0.5 * s, z + 0.09 * s);
    };
    const mushroom = (p, x, z, s, seed) => {
      put(p, lump(new THREE.CylinderGeometry(0.07 * s, 0.09 * s, 0.3 * s, 12), 0.01 * s, 0.2, seed), M(['#f3e6cd', '#eec78c']), x, 0.15 * s, z);
      const cap = lump(new THREE.SphereGeometry(0.2 * s, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.012 * s, 0.2, seed + 1); put(p, cap, M(['#de3a26', '#f2814f']), x, 0.27 * s, z).scale.y = 0.75;
      for (let j = 0; j < 4; j++) { const a = j * 1.7 + seed; put(p, ball(0.03 * s, seed + j, 0.05, 8), M(['#f3e6cd', '#ffffff']), x + Math.cos(a) * 0.12 * s, 0.37 * s, z + Math.sin(a) * 0.12 * s); }
    };
    const decor = (g, i) => {
      CLAY_SPOTS.forEach(([x, z], j) => {
        const sx = i % 2 ? -1 : 1, s = 1.1 + 0.3 * K.hash(i, j);
        if ((i + j) % 3 === 0) mushroom(g, sx * x, z, s, i * 7 + j); else { flower(g, sx * x, z, s, i * 7 + j); flower(g, sx * x + 0.25, z - 0.2, s * 0.8, i * 7 + j + 3); }
      });
    };
    // woodblocks: the percussion kind, a slot cut along the front
    const step = (x, y, z, seed) => {
      const g = grp(X.scene, x, y, z); g.rotation.y = seed * 1.3;
      put(g, once('wb' + seed % 3, () => lump(K.roundedBox(1.25, 0.42, 0.62, 0.12, 4), 0.02, 0.4, 200 + seed % 3, 2, 0.15, 0.02)), M(['#c8894a', '#e0a868'], { tile: 1.2 }));
      put(g, once('wbs', () => lump(K.roundedBox(0.95, 0.07, 0.1, 0.03, 2), 0.004, 0.2, 210)), M(['#4a2c1a', '#5a3a26']), 0, 0.02, 0.29, false);
      return g;
    };
    const rocklet = (a, r, y, size, seed) => { const g = grp(X.scene, r * Math.sin(a), y, r * Math.cos(a)); g.rotation.y = seed; islet(g, size, size * 1.6, seed); tree(g, 0.2 * size, 0, -0.1 * size, size * 1.1, seed); return g; };
    // the landmark: a giant wooden metronome on a green hill, its face to the stair, the arm swinging
    let arm = null;
    const landmark = () => {
      const S0 = -34, S1 = X.SUM - 1, half = (y) => K.lerp(19, 6.5, (y - S0) / (S1 - S0));
      const body = new THREE.CylinderGeometry(6.5 * Math.SQRT2, 19 * Math.SQRT2, S1 - S0, 4, 12, false); body.rotateY(Math.PI / 4); body.translate(0, (S0 + S1) / 2, 0);
      put(X.scene, lump(body, 0.5, 6, 300, 10, 3, 0.4), M(['#c98a52', '#e6ac6c'], { tile: 3, bump: 0.02, lump: 0.12, lumpSize: 2.5, marbleSize: 1.6 }), 0, 0, 0, false);
      // the face: a cream panel on the front slope (built flat, then sheared back to follow the slope), a tempo scale down it
      const fz = (y) => half(y) + 0.15, tilt = Math.atan2(19 - 6.5, S1 - S0), face = new THREE.Shape(), F0 = S0 + 8, F1 = S1 - 4;
      face.moveTo(-0.7 * half(F0), F0); face.lineTo(0.7 * half(F0), F0); face.lineTo(0.6 * half(F1), F1); face.lineTo(-0.6 * half(F1), F1); face.closePath();
      const fg = new THREE.ExtrudeGeometry(face, { depth: 0.5, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.2, bevelSegments: 2, steps: 1 });
      { const P = fg.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + fz(P.getY(i))); fg.computeVertexNormals(); }
      put(X.scene, lump(fg, 0.2, 4, 301, 6, 2, 0.2), M(['#f3e6cd', '#eec78c'], { tile: 3, bump: 0.02, lump: 0.1, lumpSize: 2 }), 0, 0, 0, false);
      for (let j = 0; j < 14; j++) { const y = S0 + 12 + j * ((S1 - S0 - 20) / 13), w = j % 2 ? 1.6 : 2.8, t = put(X.scene, lump(K.roundedBox(w, 0.45, 0.4, 0.15, 2), 0.05, 1, 310 + j), M(['#253677', '#4467b8'], { tile: 2 }), 0.42 * half(y) - (j % 2 ? 0.6 : 0), y, fz(y) + 0.75, false); t.rotation.x = -tilt; }
      // the arm: a navy rod pivoting near the foot of the face, a yellow weight on it, a red knob on top
      arm = grp(X.scene, 0, S0 + 6, fz(S0 + 6) + 2.4); arm.rotation.x = -tilt;
      put(arm, lump(new THREE.CylinderGeometry(0.55, 0.7, 56, 12, 8).translate(0, 28, 0), 0.08, 3, 320), M(['#253677', '#4467b8'], { tile: 2 }), 0, 0, 0, false);
      put(arm, lump(K.roundedBox(4.2, 3.4, 2.2, 0.6, 3), 0.15, 1.5, 321, 3, 0.8, 0.12), M(['#f4ad08', '#ee7f14'], { tile: 2 }), 0, 34, 0, false);
      put(arm, ball(1.2, 322), M(['#de3a26', '#f2814f'], { tile: 2 }), 0, 56.5, 0, false);
      put(X.scene, ball(2.2, 323), M(['#f4ad08', '#ee7f14'], { tile: 2 }), 0, S0 + 6, fz(S0 + 6) + 2.2, false);
      // a cap on top, and the summit's flat floor
      put(X.scene, lump(new THREE.CylinderGeometry(4.2 * Math.SQRT2, 6.8 * Math.SQRT2, 2.2, 4, 1).rotateY(Math.PI / 4), 0.2, 2, 330), M(['#8a4f2a', '#a86a3a'], { tile: 3, bump: 0.02 }), 0, S1 + 1.1, 0, false);
      // the hill it stands on
      put(X.scene, lump(lathe([[0.001, -30], [40, -30.5], [34, -27], [24, -22], [16, -19], [0.001, -18]], 40), 1.2, 10, 340, 8, 6, 0.6), M(GRASS, { tile: 4, bump: 0.02, lump: 0.2, lumpSize: 3 }), 0, -8, 0, false);
    };
    const below = () => {
      put(X.scene, lump(new THREE.CylinderGeometry(900, 900, 4, 64, 1).translate(0, -2, 0), 0.5, 30, 350), M(['#6aa84e', '#8cc05a'], { tile: 8, bump: 0.03, lump: 0.4, lumpSize: 12 }), 0, -40, 0, false);
      const r = K.rng(9); for (let j = 0; j < 26; j++) { const a = r() * Math.PI * 2, d = r.range(70, 400), s = r.range(16, 40); const m = put(X.scene, ball(s, 360 + j, 0.08, 14), M([['#4f9a3a', '#7ab84a'], ['#7ab84a', '#a8d060'], ['#c8a040', '#e0c060']][j % 3], { tile: 8, bump: 0.03 }), Math.sin(a) * d, -40, Math.cos(a) * d, false); m.scale.y = 0.18; }
    };
    const update = (tq) => { if (arm) arm.rotation.z = 0.22 * Math.sin(tq * Math.PI * 2 * 0.5); };
    return { islet, tree, decor, step, rocklet, landmark, below, update, sign: k.sign, backdrop: k.backdrop, kit: k, flower, mushroom };
  },
};

// ================================================================ 2. Tuba Volcano
CLAY_WORLDS.volcano = {
  title: 'Tuba Volcano',
  look: {
    sky: [[0, '#c86c5c'], [0.4, '#e89a7c'], [0.5, '#f4bc90'], [0.56, '#d88a74'], [1, '#6a3a46']], fog: '#eaa688',
    flats: [{ r: 560, y: -60, tall: 200, h: 0.6, n: 4, color: '#7a3e50' }, { r: 760, y: -70, tall: 300, h: 0.62, n: 3, color: '#9a5260' }, { r: 980, y: -80, tall: 400, h: 0.5, n: 2.5, color: '#c27470' }],
    key: '#ffe6cc', env: { top: '#f8e8dc', horizon: '#f0b494', bottom: '#5a2a2a' },
    signC: { slab: ['#3a3238', '#5a4a50'] },
  },
  make(X) {
    const k = clayKit(X), { THREE, K, M, put, grp, once, lump, ball, lathe, tube, island } = k;
    const BASALT = ['#3e3438', '#5c4a4e'], ASH = ['#6a5a54', '#8a7464'], LAVA = ['#ff6a12', '#ffb02a'], BRASS = ['#e0a020', '#f6d050'];
    const lava = M(LAVA, { params: { emissive: new THREE.Color('#ff5a00'), emissiveIntensity: 0.55 }, marbleAmount: 0.6 });
    const islet = (parent, r, depth, seed) => {
      island(parent, r, depth, seed, { body: BASALT, top: ASH, drip: 0.35 });
      // glowing cracks: snakes of lava clay pressed into the top and running over the edge
      const rr = K.rng(seed + 50);
      for (let j = 0; j < 2; j++) { const a = rr() * Math.PI * 2, pts = []; for (let q = 0; q <= 5; q++) { const u = q / 5, d = K.lerp(0.45, 1.04, u) * r, aa = a + (rr() - 0.5) * 0.25; pts.push([Math.cos(aa) * d, u < 0.85 ? 0.08 : -0.3 * (u - 0.85) / 0.15 + 0.05, Math.sin(aa) * d]); } put(parent, tube(pts, 0.09, 0.06, seed + j, 0.01, 18, 6), lava, 0, 0, 0, false); }
    };
    const tree = (parent, x, y, z, h, seed) => {
      const g = grp(parent, x, y, z);
      if (seed % 3 === 0) { // a brass steam vent
        put(g, tube([[0, 0, 0], [0, 0.35 * h, 0], [0.12 * h, 0.55 * h, 0]], 0.06 * h, 0.06 * h, seed), M(BRASS));
        put(g, lump(lathe([[0.06 * h, 0], [0.08 * h, 0.06 * h], [0.15 * h, 0.12 * h], [0.14 * h, 0.13 * h]], 16).rotateZ(-0.9), 0.004, 0.1, seed), M(BRASS), 0.12 * h, 0.55 * h, 0);
        return g;
      }
      for (let j = 0; j < 3; j++) { const s = h * (j ? 0.5 : 0.8) * (0.8 + 0.4 * K.hash(seed, j)), sp = put(g, lump(new THREE.ConeGeometry(0.16 * s, s, 6, 3), 0.02 * s, 0.4, seed + j, 1, 0.1, 0.02), M(BASALT, { tile: 1.2 }), (j - 1) * 0.22 * h, s / 2, (K.hash(seed, j + 3) - 0.5) * 0.3 * h); sp.rotation.z = (j - 1) * 0.15; }
      return g;
    };
    const decor = (g, i) => {
      CLAY_SPOTS.forEach(([x, z], j) => {
        const sx = i % 2 ? -1 : 1, s = 1 + 0.3 * K.hash(i, j);
        if ((i + j) % 2 === 0) { put(g, lump(new THREE.CylinderGeometry(0.42 * s, 0.46 * s, 0.06, 18), 0.02, 0.3, i * 9 + j), lava, sx * x, 0.04, z, false); put(g, ball(0.16 * s, i * 9 + j), M(BASALT), sx * x + 0.3, 0.06, z - 0.2).scale.y = 0.5; }
        else for (let q = 0; q < 3; q++) { const c = put(g, lump(new THREE.ConeGeometry(0.09 * s, 0.5 * s, 5, 2), 0.01, 0.2, i * 9 + j + q), M(['#3a2450', '#5a3a78'], { roughness: 0.4 }), sx * x + (q - 1) * 0.16, 0.22 * s, z + (q % 2) * 0.12); c.rotation.z = (q - 1) * 0.3; }
      });
    };
    const step = (x, y, z, seed) => {
      const g = grp(X.scene, x, y, z); g.rotation.y = seed;
      put(g, once('hex' + seed % 3, () => lump(new THREE.CylinderGeometry(0.62, 0.52, 0.42, 6, 2), 0.03, 0.4, 220 + seed % 3, 2, 0.15, 0.02)), M(BASALT));
      put(g, once('hexc', () => tube([[-0.4, 0.22, -0.1], [0, 0.23, 0.05], [0.35, 0.22, 0.15]], 0.04, 0.03, 225, 0.004, 8, 6)), lava, 0, 0, 0, false);
      return g;
    };
    const rocklet = (a, r, y, size, seed) => { const g = grp(X.scene, r * Math.sin(a), y, r * Math.cos(a)); g.rotation.y = seed; islet(g, size, size * 1.6, seed); tree(g, 0, 0, 0, size, seed); return g; };
    const rings = [];
    const landmark = () => {
      const S1 = X.SUM - 3;
      put(X.scene, lump(lathe([[0.001, -36], [34, -36], [27, -20], [20, -2], [14.5, 14], [11, S1 - 2], [9.5, S1], [0.001, S1]], 48), 0.8, 7, 400, 12, 4, 0.6), M(BASALT, { tile: 3, bump: 0.02, lump: 0.15, lumpSize: 2.5 }), 0, 0, 0, false);
      // lava rivers down its sides
      const r = K.rng(41);
      for (let j = 0; j < 9; j++) { const a = (j / 9) * Math.PI * 2 + r() * 0.3, pts = []; for (let q = 0; q <= 8; q++) { const u = q / 8, y = K.lerp(S1, -30, u), R = K.lerp(9.6, 30, Math.pow(u, 0.85)) + 0.2, aa = a + 0.12 * Math.sin(u * 7 + j); pts.push([Math.sin(aa) * R, y, Math.cos(aa) * R]); } put(X.scene, tube(pts, 0.7, 1.3, 410 + j, 0.12, 40, 8), lava, 0, 0, 0, false); }
      // the crater: a brass tuba bell, flared wide, dark inside
      put(X.scene, lump(lathe([[8.6, 0], [8.8, 2.5], [9.6, 4.6], [11.4, 6.4], [14.2, 7.6], [15.4, 8.0], [15.2, 8.5], [13.8, 8.2], [11.2, 7.0], [9.4, 5.2], [8.0, 3.0], [7.6, 0]], 56), 0.12, 2, 420, 6, 1.5, 0.15), M(BRASS, { tile: 2.5, roughness: 0.42, marbleAmount: 0.35 }), 0, S1 - 0.5, 0, false);
      put(X.scene, lump(new THREE.CylinderGeometry(7.8, 7.8, 0.4, 40), 0.1, 2, 421), M(['#2a1e22', '#3a2a2e']), 0, S1 + 2, 0, false);
      // smoke rings rising out of the bell
      for (let j = 0; j < 4; j++) { const ring = put(X.scene, lump(new THREE.TorusGeometry(6, 1.6, 12, 36), 0.4, 2.5, 430 + j, 4, 1.5, 0.3), M(['#efe6dc', '#c8bcb0'], { tile: 3 }), 0, 0, 0, false); ring.rotation.x = Math.PI / 2; rings.push(ring); }
    };
    const below = () => {
      put(X.scene, new THREE.CircleGeometry(900, 64).rotateX(-Math.PI / 2), M(LAVA, { tile: 8, params: { emissive: new THREE.Color('#ff4a00'), emissiveIntensity: 0.6 } }), 0, -40, 0, false);
      const r = K.rng(12); for (let j = 0; j < 40; j++) { const a = r() * Math.PI * 2, d = r.range(45, 420), s = r.range(8, 26); const m = put(X.scene, lump(new THREE.DodecahedronGeometry(s, 1), s * 0.06, s, 450 + j), M(BASALT, { tile: 6 }), Math.sin(a) * d, -40, Math.cos(a) * d, false); m.scale.y = 0.15; }
    };
    const update = (tq) => { const S1 = X.SUM - 3; rings.forEach((g, j) => { const u = ((tq * 0.12 + j / rings.length) % 1); g.position.set(2 * Math.sin(u * 5 + j), S1 + 6 + u * 46, 0); g.scale.setScalar(0.7 + 1.1 * u); g.visible = u < 0.95; }); };
    return { islet, tree, decor, step, rocklet, landmark, below, update, sign: k.sign, backdrop: k.backdrop, kit: k, lava };
  },
};

// ================================================================ 3. Drum Lagoon
CLAY_WORLDS.drums = {
  title: 'Drum Lagoon',
  look: {
    sky: [[0, '#4fb8c8'], [0.42, '#86d4d4'], [0.5, '#c2ecdf'], [0.55, '#7ed0c4'], [1, '#2a8a8a']], fog: '#9ee0d8',
    flats: [{ r: 560, y: -40, tall: 120, h: 0.45, n: 6, color: '#2f9a8a' }, { r: 760, y: -45, tall: 200, h: 0.5, n: 4, color: '#4fb8a4', repeat: 4 }, { r: 980, y: -50, tall: 300, h: 0.32, n: 3, color: '#f2f4ec' }],
    key: '#fff4e0', env: { top: '#f4fbf8', horizon: '#bfeee6', bottom: '#2a7a7a' },
    signC: { slab: ['#de3a26', '#f2814f'] },
  },
  make(X) {
    const k = clayKit(X), { THREE, K, M, put, grp, once, lump, ball, lathe, tube, island, merge } = k;
    const SAND = ['#f4d9a0', '#fae8c0'], ROCK = ['#d89a68', '#e8b884'], PALM = ['#3f9a4a', '#7ac04a'], TRUNK = ['#9a6a40', '#b88458'];
    const SHELLS = [['#de3a26', '#f2814f'], ['#f4ad08', '#ffd35a'], ['#12808a', '#2aa0a0'], ['#253677', '#4467b8'], ['#f3e6cd', '#ffffff']];
    const islet = (parent, r, depth, seed) => island(parent, r, depth, seed, { body: ROCK, top: SAND, drip: 0.4 });
    // (each part of a palm, starfish or drum that shares a material is merged into one piece: Drum Lagoon has dozens of each)
    const at = (geo, f) => { const d = new THREE.Object3D(); f(d); d.updateMatrix(); return [geo, d.matrix.clone()]; };
    const tree = (parent, x, y, z, h, seed) => {
      const g = grp(parent, x, y, z), lean = (K.hash(seed, 2) - 0.5) * 0.6 * h, top = [lean, 0.9 * h, 0.1 * h];
      // the trunk: a stack of beads, smaller as it rises, leaning
      put(g, merge(Array.from({ length: 7 }, (_, j) => { const u = j / 7; return at(ball(0.085 * h * (1 - 0.35 * u), seed + j, 0.05, 12), (d) => { d.position.set(lean * u * u, 0.13 * h * j + 0.05 * h, 0.1 * h * u * u); d.scale.y = 0.75; }); })), M(TRUNK));
      put(g, merge(Array.from({ length: 6 }, (_, j) => { const a = j / 6 * Math.PI * 2 + seed, f = new THREE.ConeGeometry(0.1 * h, 0.7 * h, 6, 4); f.translate(0, 0.35 * h, 0); f.scale(1, 1, 0.28); return at(lump(f, 0.01 * h, 0.3, seed + 10 + j), (d) => { d.position.set(top[0], top[1], top[2]); d.rotation.set(0, -a, 0); d.rotateZ(1.25 + 0.2 * K.hash(seed, j)); }); })), M(PALM, { marbleAmount: 0.5 }));
      put(g, merge(Array.from({ length: 3 }, (_, j) => at(ball(0.07 * h, seed + 20 + j, 0.05, 10), (d) => d.position.set(top[0] + Math.cos(j * 2.1) * 0.08 * h, top[1] - 0.06 * h, top[2] + Math.sin(j * 2.1) * 0.08 * h)))), M(['#6a4428', '#8a5a36']));
      return g;
    };
    const star = (p, x, z, s, seed) => put(p, merge(Array.from({ length: 5 }, (_, q) => { const a = q / 5 * Math.PI * 2 + seed; return at(lump(new THREE.ConeGeometry(0.07 * s, 0.24 * s, 6, 2), 0.004, 0.1, seed + q), (d) => { d.position.set(Math.cos(a) * 0.1 * s, 0.05 * s, Math.sin(a) * 0.1 * s); d.rotation.set(0, -a, -Math.PI / 2); }); })), M(SHELLS[seed % 2]), x, 0, z);
    const shell = (p, x, z, s, seed) => { const sh = put(p, lump(new THREE.SphereGeometry(0.16 * s, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.008, 0.1, seed), M(SHELLS[(seed + 2) % 5]), x, 0.0, z); sh.scale.set(1, 0.7, 0.8); sh.rotation.y = seed; };
    const decor = (g, i) => { CLAY_SPOTS.forEach(([x, z], j) => { const sx = i % 2 ? -1 : 1, s = 1.4 + 0.3 * K.hash(i, j); if ((i + j) % 2) star(g, sx * x, z, s, i * 5 + j); else { shell(g, sx * x, z, s, i * 5 + j); shell(g, sx * x + 0.3, z + 0.2, s * 0.7, i * 5 + j + 1); } }); };
    // a drum: shell in a colour, cream heads, yellow hoops, lugs round its side
    const drum = (parent, r, h, shellC, seed, x = 0, y = 0, z = 0, lugs = 8, big = false) => {
      const g = grp(parent, x, y, z), t = big ? { tile: 3, bump: 0.02, lump: 0.1, lumpSize: 2 } : { tile: 1.2 };
      put(g, lump(new THREE.CylinderGeometry(r, r, h, big ? 48 : 20, 2), r * 0.012, r * 0.4, seed, big ? 6 : 1, r * 0.2, r * 0.01), M(shellC, t), 0, 0, 0, !big);
      // the two hoops as one piece, and the lugs as one piece (drums are many: one draw each, not ten)
      put(g, once('hoops' + [r, h, big, seed], () => { const o = lump(new THREE.TorusGeometry(r * 1.01, r * 0.05, 8, big ? 64 : 24).rotateX(Math.PI / 2), r * 0.005, r * 0.2, seed); return merge([-1, 1].map((sy) => [o, new THREE.Matrix4().makeTranslation(0, sy * h / 2, 0)])); }), M(['#f4ad08', '#ee7f14'], t), 0, 0, 0, !big);
      put(g, lump(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.02 * r + 0.04, big ? 48 : 20), r * 0.004, r * 0.3, seed + 3), M(['#f3e6cd', '#fff8ec'], t), 0, h / 2 + 0.01 * r, 0, !big);
      if (lugs) put(g, once('lugs' + [r, h, lugs, seed], () => { const o = lump(K.roundedBox(r * 0.1, h * 0.38, r * 0.08, r * 0.03, 2), r * 0.004, r * 0.1, seed + 9); return merge(Array.from({ length: lugs }, (_, j) => { const a = j / lugs * Math.PI * 2; return [o, new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * r * 1.02, 0, Math.cos(a) * r * 1.02)]; })); }), M(['#e8e4dc', '#c8c4bc'], t), 0, 0, 0, !big);
      return g;
    };
    const step = (x, y, z, seed) => { const g = drum(X.scene, 0.55, 0.42, SHELLS[seed % 4], 240 + seed % 4, x, y, z, 5); g.rotation.y = seed; return g; };
    const rocklet = (a, r, y, size, seed) => { const g = grp(X.scene, r * Math.sin(a), y, r * Math.cos(a)); g.rotation.y = seed; islet(g, size, size * 1.6, seed); tree(g, 0.1 * size, 0, 0, size * 1.3, seed); return g; };
    const landmark = () => {
      // five drums stacked, the bass drum at the bottom in the water and a snare drum at the top
      const stack = [[17, -40, -10, SHELLS[0]], [15, -10, 6, SHELLS[2]], [13, 6, 18, SHELLS[1]], [11, 18, 27, SHELLS[3]], [8.5, 27, X.SUM - 0.6, SHELLS[0]]];
      stack.forEach(([r, y0, y1, c], j) => drum(X.scene, r, y1 - y0 - 0.4, c, 500 + j * 11, 0, (y0 + y1) / 2, 0, 12 + 2 * j, true));
      // white stripes round the second and fourth drums
      [[15, -2], [11, 22.5]].forEach(([r, y], j) => put(X.scene, lump(new THREE.CylinderGeometry(r * 1.004, r * 1.004, 2.2, 48, 1, true), 0.06, 2, 560 + j), M(['#f3e6cd', '#ffffff'], { tile: 3 }), 0, y, 0, false));
      // crossed drumsticks resting on top
      for (const s of [-1, 1]) { const st = put(X.scene, tube([[-6, 0, 0], [6.5, 0, 0]], 0.32, 0.22, 570 + s, 0.02, 12, 10), M(['#e0b070', '#f0c890'], { tile: 2 }), 0, X.SUM + 0.1, 0, false); st.rotation.y = s * 0.5; put(X.scene, ball(0.55, 575 + s), M(['#e0b070', '#f0c890']), 6.8 * Math.cos(s * 0.5), X.SUM + 0.1, -6.8 * Math.sin(s * 0.5), false); }
      // a palm or two on the drums' shoulders, and a sandbar round the foot
      [[0.4, 15.5, 6, 7], [2.2, 13.5, 18, 6], [-1.9, 11.5, 27, 5]].forEach(([a, r, y, h], j) => tree(X.scene, Math.sin(a) * (r - 2.5), y, Math.cos(a) * (r - 2.5), h, 580 + j));
      put(X.scene, lump(lathe([[0.001, -26.6], [30, -26.6], [24, -25.4], [18.5, -25.0], [0.001, -25.0]], 48), 0.5, 6, 590, 6, 4, 0.3), M(SAND, { tile: 4 }), 0, 0, 0, false);
    };
    const below = () => {
      put(X.scene, new THREE.CircleGeometry(900, 64).rotateX(-Math.PI / 2), M(['#2fb8b0', '#6fe0d0'], { tile: 6, roughness: 0.32, marbleAmount: 0.5, marbleSize: 8 }), 0, -26.8, 0, false);
      for (let j = 0; j < 6; j++) put(X.scene, lump(new THREE.TorusGeometry(20 + j * 5.5, 0.35, 6, 64).rotateX(Math.PI / 2), 0.15, 3, 600 + j), M(['#e8fbf6', '#ffffff']), 0, -26.7, 0, false);
      const r = K.rng(21); for (let j = 0; j < 8; j++) { const a = r() * Math.PI * 2, d = r.range(110, 380), g = grp(X.scene, Math.sin(a) * d, -26.6, Math.cos(a) * d); put(g, lump(new THREE.SphereGeometry(18, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.8, 8, 610 + j), M(SAND, { tile: 5 }), 0, -2, 0, false).scale.y = 0.35; tree(g, 0, 3, 0, 16, 620 + j); }
    };
    return { islet, tree, decor, step, rocklet, landmark, below, update: () => {}, sign: k.sign, backdrop: k.backdrop, kit: k, drum, star, shell };
  },
};

// ================================================================ 4. Organ Glacier
CLAY_WORLDS.organ = {
  title: 'Organ Glacier',
  look: {
    sky: [[0, '#8ea6dc'], [0.42, '#b4c6ec'], [0.5, '#dfe6f6'], [0.56, '#b8c8e8'], [1, '#6a80b8']], fog: '#c6d2ee',
    flats: [{ r: 560, y: -60, tall: 220, h: 0.7, n: 7, color: '#e8eef8' }, { r: 760, y: -70, tall: 320, h: 0.65, n: 5, color: '#c4d0ec' }, { r: 980, y: -80, tall: 440, h: 0.6, n: 3, color: '#a6b8e0' }],
    key: '#f4f6ff', env: { top: '#f4f8ff', horizon: '#d0dcf4', bottom: '#4a5a8a' },
    signC: { slab: ['#253677', '#4467b8'] },
  },
  make(X) {
    const k = clayKit(X), { THREE, K, M, put, grp, once, lump, ball, lathe, tube, island } = k;
    const ICE = ['#8fbfe0', '#c4e2f4'], SNOW = ['#f6f8fc', '#dfe8f6'], FIR = ['#1f6a5a', '#3a8a6a'], PIPE = [['#a8c8ee', '#e4f0fc'], ['#b8b4ec', '#e0dcfa'], ['#cfe4f4', '#ffffff']];
    const islet = (parent, r, depth, seed) => island(parent, r, depth, seed, { body: ICE, top: SNOW, drip: 0.7, bodyO: { roughness: 0.45 } });
    const tree = (parent, x, y, z, h, seed) => {
      const g = grp(parent, x, y, z);
      put(g, lump(new THREE.CylinderGeometry(0.05 * h, 0.07 * h, 0.2 * h, 8), 0.004, 0.1, seed), M(['#6a4428', '#8a5a36']), 0, 0.1 * h, 0);
      for (let j = 0; j < 3; j++) { const s = 1 - 0.25 * j, yy = (0.25 + 0.22 * j) * h; put(g, lump(new THREE.ConeGeometry(0.36 * h * s, 0.42 * h * s, 10, 3), 0.012 * h, 0.3, seed + j), M(FIR), 0, yy + 0.2 * h * s, 0); put(g, lump(new THREE.ConeGeometry(0.2 * h * s, 0.18 * h * s, 10, 2), 0.008 * h, 0.2, seed + j + 5), M(SNOW), 0, yy + 0.36 * h * s, 0); }
      return g;
    };
    const penguin = (p, x, z, s, seed) => {
      const g = grp(p, x, 0, z); g.rotation.y = (K.hash(seed, 1) - 0.5) * 1.6;
      put(g, ball(0.2 * s, seed), M(['#1d1a22', '#2e2a3a']), 0, 0.24 * s, 0).scale.set(1, 1.35, 0.95);
      put(g, ball(0.15 * s, seed + 1), M(['#f6f2ea', '#ffffff']), 0, 0.22 * s, 0.075 * s).scale.set(1, 1.35, 0.8);
      put(g, ball(0.13 * s, seed + 2), M(['#1d1a22', '#2e2a3a']), 0, 0.54 * s, 0.0);
      put(g, lump(new THREE.ConeGeometry(0.04 * s, 0.12 * s, 8), 0.002, 0.1, seed), M(['#f49a18', '#ffc04a']), 0, 0.53 * s, 0.17 * s).rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) { put(g, ball(0.026 * s, seed + 4, 0.02, 8), M(['#fbf6ec', '#ffffff']), sx * 0.05 * s, 0.58 * s, 0.1 * s); put(g, ball(0.06 * s, seed + 5, 0.03, 10), M(['#f49a18', '#ffc04a']), sx * 0.08 * s, 0.03 * s, 0.06 * s).scale.set(1, 0.4, 1.4); }
      return g;
    };
    const decor = (g, i) => { CLAY_SPOTS.forEach(([x, z], j) => { const sx = i % 2 ? -1 : 1, s = 1.2 + 0.4 * K.hash(i, j); if ((i + j) % 3 === 0) penguin(g, sx * x, z, s, i * 7 + j); else { put(g, ball(0.22 * s, i * 7 + j), M(SNOW), sx * x, 0.12 * s, z); put(g, ball(0.13 * s, i * 7 + j + 1), M(SNOW), sx * x + 0.3, 0.08 * s, z + 0.15); } }); };
    const step = (x, y, z, seed) => { const g = grp(X.scene, x, y, z); g.rotation.y = seed; put(g, once('floe' + seed % 3, () => lump(new THREE.CylinderGeometry(0.66, 0.56, 0.28, 7, 2), 0.03, 0.3, 260 + seed % 3, 2, 0.15, 0.02)), M(ICE, { roughness: 0.4 })); put(g, once('floet', () => lump(new THREE.CylinderGeometry(0.6, 0.64, 0.08, 7), 0.02, 0.3, 265)), M(SNOW), 0, 0.16, 0); return g; };
    const rocklet = (a, r, y, size, seed) => { const g = grp(X.scene, r * Math.sin(a), y, r * Math.cos(a)); g.rotation.y = seed; islet(g, size, size * 1.6, seed); tree(g, 0, 0, 0, size * 1.2, seed); return g; };
    const landmark = () => {
      // a glacier mound, and a cluster of organ pipes rising out of it, the tallest in the middle
      put(X.scene, lump(lathe([[0.001, -40], [32, -40], [26, -26], [19, -16], [13, -10], [0.001, -8]], 48), 0.8, 8, 700, 10, 5, 0.6), M(SNOW, { tile: 4, bump: 0.02, lump: 0.15, lumpSize: 3 }), 0, 0, 0, false);
      const r = K.rng(71), pipes = [[0, 0, 3.4, X.SUM + 0.5]];
      for (let j = 0; j < 7; j++) { const a = j / 7 * Math.PI * 2 + 0.2; pipes.push([Math.sin(a) * 6.4, Math.cos(a) * 6.4, 2.6, X.SUM - 3 - r() * 9]); }
      for (let j = 0; j < 11; j++) { const a = j / 11 * Math.PI * 2 + 0.5; pipes.push([Math.sin(a) * 10.6, Math.cos(a) * 10.6, 2.3, X.SUM - 14 - r() * 14]); }
      pipes.forEach(([x, z, pr, top], j) => {
        const base = -14, h = top - base, c = PIPE[j % 3];
        put(X.scene, lump(new THREE.CylinderGeometry(pr, pr, h, 28, 6, false).translate(0, h / 2, 0), 0.06, 2.5, 710 + j, 2, 1, 0.08), M(c, { tile: 2.5, roughness: 0.42, bump: 0.015 }), x, base, z, false);
        // the pipe's mouth: a dark slot with a pale lip, facing outwards; snow on the top
        const a = Math.atan2(x, z) || 0, my = base + h * 0.18 + 4, mouth = put(X.scene, lump(K.roundedBox(pr * 1.0, pr * 0.9, 0.6, 0.25, 2), 0.04, 1, 740 + j), M(['#24304e', '#34406a']), x + Math.sin(a) * (pr - 0.1), my, z + Math.cos(a) * (pr - 0.1), false); mouth.rotation.y = a;
        const lip = put(X.scene, lump(K.roundedBox(pr * 1.15, 0.5, 0.5, 0.2, 2), 0.03, 1, 760 + j), M(SNOW), x + Math.sin(a) * pr, my - pr * 0.45, z + Math.cos(a) * pr, false); lip.rotation.y = a;
        put(X.scene, lump(new THREE.SphereGeometry(pr * 1.05, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.08, 1.5, 780 + j, 2, 0.8, 0.1), M(SNOW), x, top - 0.1, z, false).scale.y = 0.4;
        // icicles under the rim of snow
        for (let q = 0; q < 4; q++) { const aa = a + (q - 1.5) * 0.5, L = 0.8 + 1.4 * r(); const ic = put(X.scene, lump(new THREE.ConeGeometry(0.22, L, 6), 0.02, 0.4, 800 + j * 4 + q), M(['#cfe8f8', '#ffffff'], { roughness: 0.35 }), x + Math.sin(aa) * pr * 1.02, top - 0.4 - L / 2, z + Math.cos(aa) * pr * 1.02, false); ic.rotation.x = Math.PI; }
      });
    };
    const below = () => {
      put(X.scene, new THREE.CircleGeometry(900, 64).rotateX(-Math.PI / 2), M(['#e8f0fa', '#c4daf2'], { tile: 8, marbleAmount: 0.5, marbleSize: 10 }), 0, -40, 0, false);
      const r = K.rng(31); for (let j = 0; j < 30; j++) { const a = r() * Math.PI * 2, d = r.range(50, 420), s = r.range(10, 34); const m = put(X.scene, lump(new THREE.ConeGeometry(s, s * r.range(1.2, 2.4), 7, 2), s * 0.05, s, 850 + j), M(j % 2 ? SNOW : ICE, { tile: 6 }), Math.sin(a) * d, -40 + s * 0.9, Math.cos(a) * d, false); m.rotation.y = j; }
    };
    return { islet, tree, decor, step, rocklet, landmark, below, update: () => {}, sign: k.sign, backdrop: k.backdrop, kit: k, penguin };
  },
};

// ================================================================ 5. Piano Key Tower
CLAY_WORLDS.piano = {
  title: 'Piano Key Tower',
  look: {
    sky: [[0, '#9a86c8'], [0.36, '#c9a2cc'], [0.47, '#f2bca6'], [0.52, '#f8d6b0'], [0.58, '#e8b0b8'], [1, '#8a6aa8']], fog: '#f0c4b4',
    flats: [{ r: 560, y: -50, tall: 140, h: 0.5, n: 8, color: '#fbe6dc' }, { r: 760, y: -55, tall: 220, h: 0.5, n: 6, color: '#f4c8c8' }, { r: 980, y: -60, tall: 320, h: 0.45, n: 4, color: '#d8acd0' }],
    key: '#ffe8d4', env: { top: '#fff0ec', horizon: '#f6c8b4', bottom: '#6a4a8a' },
    signC: { slab: ['#7a5ad0', '#a888f0'] },
  },
  make(X) {
    const k = clayKit(X), { THREE, K, M, put, grp, once, lump, ball, lathe, tube, island } = k;
    const CLOUD = ['#fbf6f2', '#f2e4ee'], UNDER = ['#c8b0e0', '#e6d4f2'], GOLD = ['#f4ad08', '#ffd35a'], WHITE = ['#f8f4ec', '#ffffff'], BLACK = ['#1d1a22', '#2e2a3a'];
    const islet = (parent, r, depth, seed) => {
      island(parent, r, depth * 0.7, seed, { body: UNDER, top: CLOUD, drip: 0.3 });
      // puffs round the rim, so the island reads as a cloud
      for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2 + seed, s = r * (0.13 + 0.06 * K.hash(seed, j)); put(parent, ball(s, seed * 13 + j, 0.08, 14), M(CLOUD), Math.cos(a) * r * 0.98, -0.25, Math.sin(a) * r * 0.98, false); }
    };
    const tree = (parent, x, y, z, h, seed) => {
      const g = grp(parent, x, y, z);
      if (seed % 3 === 2) { // a gold eighth note on a little plinth
        put(g, ball(0.16 * h, seed), M(GOLD), 0, 0.2 * h, 0).scale.set(1.3, 0.9, 0.9);
        put(g, tube([[0.18 * h, 0.22 * h, 0], [0.19 * h, 0.95 * h, 0]], 0.03 * h, 0.03 * h, seed + 1), M(GOLD));
        put(g, tube([[0.19 * h, 0.95 * h, 0], [0.32 * h, 0.78 * h, 0], [0.36 * h, 0.6 * h, 0]], 0.035 * h, 0.02 * h, seed + 2), M(GOLD));
        return g;
      }
      if (seed % 3 === 1) { // a lamp post with a warm bulb
        put(g, tube([[0, 0, 0], [0, 0.85 * h, 0], [0.08 * h, 0.95 * h, 0]], 0.03 * h, 0.025 * h, seed), M(['#253677', '#4467b8']));
        put(g, ball(0.09 * h, seed + 1, 0.03, 14), M(['#ffd890', '#fff0c0'], { params: { emissive: new THREE.Color('#ffb040'), emissiveIntensity: 0.9 } }), 0.1 * h, 0.9 * h, 0, false);
        return g;
      }
      put(g, tube([[0, 0, 0], [0, 0.5 * h, 0]], 0.035 * h, 0.03 * h, seed), M(['#7a4a2c', '#9a6440']));
      put(g, ball(0.24 * h, seed + 1), M([['#f29ab0', '#f8d0d8'], ['#f6a87a', '#fcd0a8']][seed % 2], { marbleAmount: 0.5 }), 0, 0.62 * h, 0);
      put(g, lump(new THREE.CylinderGeometry(0.12 * h, 0.09 * h, 0.14 * h, 12), 0.005, 0.1, seed), M(['#de3a26', '#f2814f']), 0, 0.07 * h, 0);
      return g;
    };
    const decor = (g, i) => { CLAY_SPOTS.forEach(([x, z], j) => { const sx = i % 2 ? -1 : 1, s = 1.2 + 0.3 * K.hash(i, j); for (let q = 0; q < 3; q++) put(g, ball(0.16 * s * (1 - 0.25 * q), i * 7 + j + q), M(CLOUD), sx * x + (q - 1) * 0.22 * s, 0.1 * s, z + (q % 2) * 0.1); }); };
    // a piano key: a white key with a black key riding on its back end
    const key = (parent, x, y, z, s, seed, cast = true) => {
      const g = grp(parent, x, y, z);
      put(g, once('pkw', () => lump(K.roundedBox(0.56, 0.3, 1.5, 0.08, X.lite ? 2 : 3), 0.012, 0.3, 280, 2, 0.12, 0.012)), M(WHITE), 0, 0, 0, cast).scale.setScalar(s);
      if (seed % 7 !== 2 && seed % 7 !== 6) { const b = put(g, once('pkb', () => lump(K.roundedBox(0.32, 0.26, 0.9, 0.07, X.lite ? 2 : 3), 0.01, 0.3, 281, 1, 0.1, 0.01)), M(BLACK), 0.28 * s, 0.24 * s, -0.3 * s, cast); b.scale.setScalar(s); }
      return g;
    };
    const step = (x, y, z, seed) => { const g = key(X.scene, x, y, z, 1, seed); g.rotation.y = seed * 0.7; return g; };
    const rocklet = (a, r, y, size, seed) => { const g = grp(X.scene, r * Math.sin(a), y, r * Math.cos(a)); g.rotation.y = seed; islet(g, size, size * 1.6, seed); tree(g, 0, 0, 0, size, seed); return g; };
    const landmark = () => {
      // the tower: cream and lilac bands, piano keys spiralling up round it, a gold dome and a finial note on top
      const T0 = -40, T1 = X.SUM - 1, R = 11;
      put(X.scene, lump(new THREE.CylinderGeometry(R * 0.9, R * 1.15, T1 - T0, 48, 12).translate(0, (T0 + T1) / 2, 0), 0.3, 4, 900, 10, 2.5, 0.3), M(['#f3e6cd', '#eec78c'], { tile: 3, bump: 0.02, lump: 0.1, lumpSize: 2 }), 0, 0, 0, false);
      for (let j = 0; j < 6; j++) { const y = T0 + 10 + j * 11, r = K.lerp(R * 1.15, R * 0.9, (y - T0) / (T1 - T0)); put(X.scene, lump(new THREE.TorusGeometry(r, 0.7, 8, 64).rotateX(Math.PI / 2), 0.06, 2, 910 + j), M(['#a888e0', '#c8b0f0'], { tile: 2.5 }), 0, y, 0, false); }
      const N = 120; for (let j = 0; j < N; j++) { const u = j / N, a = u * Math.PI * 2 * 2.4 + 0.3, y = K.lerp(-24, T1 - 2, u), r = K.lerp(R * 1.15, R * 0.9, (y - T0) / (T1 - T0)) + 2.0, g = key(X.scene, Math.sin(a) * r, y, Math.cos(a) * r, 2.6, j, false); g.rotation.y = a + Math.PI / 2; g.rotation.z = 0.0; }
      put(X.scene, lump(new THREE.SphereGeometry(R * 0.95, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), 0.3, 3, 940, 6, 2, 0.25), M(GOLD, { tile: 3, roughness: 0.45 }), 0, T1, 0, false).scale.y = 0.55;
      const tip = T1 + R * 0.95 * 0.55; put(X.scene, lump(new THREE.ConeGeometry(0.55, 3.2, 16).translate(0, 1.6, 0), 0.03, 0.5, 941), M(GOLD, { tile: 1.5, roughness: 0.45 }), 0, tip - 0.2, 0, false);
      put(X.scene, ball(0.6, 942), M(['#de3a26', '#f2814f']), 0, tip + 3.1, 0, false);
    };
    const below = () => {
      const geo = lump(new THREE.IcosahedronGeometry(1, X.lite ? 2 : 3), 0.05, 0.6, 950, 3, 0.4, 0.05), mats = [M(CLOUD, { tile: 6 }), M(['#f4d4dc', '#fbe8ee'], { tile: 6 }), M(['#dcc8ee', '#ece0f6'], { tile: 6 })];
      mats.forEach((m, q) => { const im = new THREE.InstancedMesh(geo, m, 90); im.receiveShadow = true; const r = K.rng(60 + q); for (let j = 0; j < 90; j++) { const a = r() * Math.PI * 2, d = 18 + 420 * Math.sqrt(r()), s = r.range(10, 26); K.place(im, j, [Math.sin(a) * d, -34 - q * 3 - r() * 4, Math.cos(a) * d], [0, r() * 6, 0], [s * 1.3, s * 0.6, s]); } im.instanceMatrix.needsUpdate = true; X.scene.add(im); });
    };
    return { islet, tree, decor, step, rocklet, landmark, below, update: () => {}, sign: k.sign, backdrop: k.backdrop, kit: k, key };
  },
};
window.CLAY_WORLDS = CLAY_WORLDS; window.clayKit = clayKit;
