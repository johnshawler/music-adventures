// ================================================================ the chapter finishes
// When a climb ends the world goes dark and the chapter's own finish plays in front of the camera: a picture built from
// light, in the chapter's theme, with its title under it. makeFinish(X) builds the finish for the chapter being played and
// returns { update(s, camera), overlay(ctx, s, W, H, sum), launch(points), sound(snd, t), IGN }. s is seconds since the
// finish began (below zero: hidden). Everything is drawn unlit and without depth, back to front in the order it is made,
// on a stage that is locked to the camera: one stage unit is half the picture's height, x right, y up.
function makeFinish(X) {
  const { THREE, K, scene, CH, aspect, tanV } = X;
  const E = K.ease, seg = K.seg, H = K.hash, TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, abs = Math.abs;
  const IGN = 1.4;                       // the eight cards' lights reach the middle and the picture ignites
  const D = 10, root = new THREE.Group(), stage = new THREE.Group(); root.visible = false; scene.add(root); root.add(stage);
  stage.position.z = -D; stage.scale.setScalar(D * tanV);
  const ES = 0.9, AX = aspect / ES, CY = 0.4, FW = AX * 2 + 0.1;   // the emblem's scale; the picture's half-width in its units; its centre's height; the picture's full width
  let order = 2000;
  const col = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k), cols = (list, k = 1) => list.map((h) => col(h, k));
  const ADD = { blending: THREE.AdditiveBlending };
  const mat = (o = {}) => new THREE.MeshBasicMaterial(Object.assign({ transparent: true, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide }, o));
  const put = (parent, geo, m) => { const o = new THREE.Mesh(geo, m); o.renderOrder = order++; o.frustumCulled = false; (parent || stage).add(o); return o; };
  const grp = (parent, x = 0, y = 0) => { const g = new THREE.Group(); g.position.set(x, y, 0); (parent || stage).add(g); return g; };
  const QUAD = new THREE.PlaneGeometry(1, 1);

  // ---------------------------------------------------------------- shapes
  // a filled outline, shaded from `top` (at its highest point) to `bot` (at its lowest); k above 1 makes it glow
  const fill = (parent, pts, top, bot = top, k = 1, o = {}) => {
    const sh = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ShapeGeometry(sh, 20), p = g.attributes.position; g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, a = col(top, k), b = col(bot, k), c = new Float32Array(p.count * 3), q = new THREE.Color();
    for (let i = 0; i < p.count; i++) { q.copy(b).lerp(a, (p.getY(i) - y0) / (y1 - y0 || 1)); c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return put(parent, g, mat(Object.assign({ vertexColors: true }, o)));
  };
  const rect = (parent, x0, y0, x1, y1, top, bot, k, o) => fill(parent, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], top, bot, k, o);
  const circ = (x, y, r, n = 40, sy = 1) => Array.from({ length: n }, (_, i) => [x + r * cos(i / n * TAU), y + r * sy * sin(i / n * TAU)]);
  const arc = (x, y, r, a0, a1, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = K.lerp(a0, a1, i / n); return [x + r * cos(a), y + r * sin(a)]; });
  const bez = (p0, p1, p2, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [m * m * p0[0] + 2 * m * t * p1[0] + t * t * p2[0], m * m * p0[1] + 2 * m * t * p1[1] + t * t * p2[1]]; });
  // a line of width w along points; line.reveal(u) draws the first part of it
  const stroke = (parent, pts, w, c, k = 1, o = {}) => {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[max(0, i - 1)], b = pts[min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1, nx = -ty / l * w / 2, ny = tx / l * w / 2;
      L.push([pts[i][0] + nx, pts[i][1] + ny]); R.push([pts[i][0] - nx, pts[i][1] - ny]);
    }
    const pos = new Float32Array((n - 1) * 18);
    for (let i = 0; i < n - 1; i++) [L[i], R[i], L[i + 1], R[i], R[i + 1], L[i + 1]].forEach((v, j) => { pos[i * 18 + j * 3] = v[0]; pos[i * 18 + j * 3 + 1] = v[1]; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = put(parent, g, mat(Object.assign({ color: col(c, k) }, o))); m.reveal = (u) => g.setDrawRange(0, Math.round(K.clamp(u) * (n - 1)) * 6); return m;
  };
  // light: a soft round glow, a fan of rays, and a wedge that is bright at its root and gone at its far end
  const soft = (c, w, stops) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([s, a]) => g.addColorStop(s, `rgba(255,255,255,${a})`)); c.fillStyle = g; c.fillRect(0, 0, w, w); };
  const DOT = K.canvasTex(64, 64, (c, w) => soft(c, w, [[0, 1], [0.3, 0.55], [1, 0]]));
  const GLOW = K.canvasTex(256, 256, (c, w) => soft(c, w, [[0, 1], [0.2, 0.5], [0.55, 0.13], [1, 0]]));
  const SPARK = K.canvasTex(128, 128, (c, w) => {
    soft(c, w, [[0, 1], [0.16, 0.45], [0.5, 0]]); c.translate(w / 2, w / 2); c.fillStyle = '#fff';
    for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, -w * 0.03); c.quadraticCurveTo(w * 0.08, 0, w * 0.48, 0); c.quadraticCurveTo(w * 0.08, 0, 0, w * 0.03); c.fill(); }
  });
  const glow = (parent, r, c, k = 1) => { const m = put(parent, QUAD, mat(Object.assign({ map: GLOW, color: col(c, k) }, ADD))); m.scale.setScalar(r * 2); m.r = r * 2; return m; };
  const tris = (parent, pos, cl) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); return put(parent, g, mat(Object.assign({ vertexColors: true }, ADD))); };
  const rays = (parent, n, r0, r1, c, k = 1, wd = 0.5, seed = 1) => {
    const pos = [], cl = [], q = col(c, k);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.4 * H(i, seed)) / n * TAU, h = wd * Math.PI / n * (0.5 + H(i, seed + 1)), r = r1 * (0.55 + 0.45 * H(i, seed + 2));
      pos.push(cos(a - h) * r0, sin(a - h) * r0, 0, cos(a + h) * r0, sin(a + h) * r0, 0, cos(a) * r, sin(a) * r, 0); cl.push(q.r, q.g, q.b, q.r, q.g, q.b, 0, 0, 0);
    }
    return tris(parent, pos, cl);
  };
  const wedge = (parent, len, w0, w1, c, k = 1, n = 12) => {
    const q = col(c, k), pos = [], cl = [], at = (f) => [len * f, K.lerp(w0, w1, f), Math.pow(1 - f, 2.6)];   // light falls away faster than a straight fade looks
    for (let i = 0; i < n; i++) { const [x0, h0, a0] = at(i / n), [x1, h1, a1] = at((i + 1) / n); [[x0, h0, a0], [x0, -h0, a0], [x1, -h1, a1], [x0, h0, a0], [x1, -h1, a1], [x1, h1, a1]].forEach(([x, y, a]) => { pos.push(x, y, 0); cl.push(q.r * a, q.g * a, q.b * a); }); }
    return tris(parent, pos, cl);
  };
  // many small things at once: sw.put(i, x, y, size, colour, alpha, turn, height) then sw.done()
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), ZA = new THREE.Vector3(0, 0, 1);
  const swarm = (parent, n, map, o = {}) => {
    const solid = !!o.solid, mo = Object.assign({ map }, solid ? {} : ADD, o); delete mo.solid;
    const im = new THREE.InstancedMesh(QUAD, mat(mo), n); im.renderOrder = order++; im.frustumCulled = false; (parent || stage).add(im);
    im.put = (i, x, y, s, c, a = 1, turn = 0, sy = s) => {
      const k = a <= 0 ? 0 : solid ? min(1, a) : 1; _q.setFromAxisAngle(ZA, turn);
      im.setMatrixAt(i, _m.compose(_p.set(x, y, 0), _q, _s.set(s * k, sy * k, 1))); _c.copy(c); if (!solid) _c.multiplyScalar(max(0, a)); im.setColorAt(i, _c);
    };
    im.done = () => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
    for (let i = 0; i < n; i++) im.put(i, 0, 0, 0, _c.set(0), 0); im.done();
    return im;
  };
  const WHITE = col('#ffffff');
  const pop = (o, u, a, b, ease = E.outBack) => { const e = ease(seg(u, a, b)); o.scale.setScalar(max(1e-4, e)); o.visible = u > a; return e; };
  const bump = (u, t0, len = 0.3) => { const v = (u - t0) / len; return v <= 0 || v >= 1 ? 0 : sin(v * Math.PI) * (1 - v); };
  // fireworks: nb bursts of `per` sparks, one after another and round again, at the spots given
  const fireworks = (sw, u, nb, per, cl, spots, o = {}) => {
    const gapT = o.gap || 0.55, life = o.life || 1.5, period = o.once ? 1e9 : max(nb * gapT, life + 0.2), sp = o.speed || 0.42, size = o.size || 0.09;
    for (let b = 0; b < nb; b++) {
      const k = max(0, Math.floor((u - b * gapT) / period)), age = (u - b * gapT - k * period) / life, on = u >= b * gapT && age < 1;
      const s0 = spots[(b * 3 + k * 5) % spots.length], cx = s0[0] + (H(k, b) - 0.5) * 0.12, cy = s0[1] + (H(b, k) - 0.5) * 0.1, c = cl[(b + k) % cl.length];
      for (let j = 0; j < per; j++) {
        const a = j / per * TAU + H(j, b) * 0.6, rr = sp * (1 - Math.pow(1 - age, 3)) * (0.4 + 0.6 * H(j, b + 9 + k));
        sw.put(b * per + j, cx + cos(a) * rr, cy + sin(a) * rr - 0.2 * age * age, size * (1 - 0.4 * age), c, on ? Math.pow(1 - age, 1.6) * (0.65 + 0.35 * sin(u * 31 + j)) : 0);
      }
    }
    sw.done();
  };
  const backdrop = (stops) => {
    const t = K.canvasTex(512, 512, (c, w, h) => { const g = c.createRadialGradient(w / 2, h * (0.5 - CY / 2), 0, w / 2, h * (0.5 - CY / 2), w * 0.78); stops.forEach(([s, x]) => g.addColorStop(s, x)); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const m = put(stage, QUAD, mat({ map: t, opacity: 0 })); m.scale.set(aspect * 2.06, 2.06, 1); return m;
  };

  // ================================================================ the twelve finishes
  // Each one: bg (the backdrop, from the emblem outward), ink (the title's two colours), accent, line (the words under
  // the title), make(em) -> update(u) with u the seconds since the picture ignited, and sound(snd, t).
  const SHOWS = {};

  // ---- 1. The Climb to the Castle: a royal crest. The shield, the keep and its banners, a crown, and fireworks.
  SHOWS.castle = {
    bg: [[0, '#6a35a8'], [0.4, '#2c1560'], [1, '#07041a']], ink: ['#fff6d0', '#f0b040'], accent: '#ffd070', line: 'The castle gates stand open.',
    make(em) {
      const ry = rays(em, 24, 0.12, 1.7, '#ffb868', 0.2), halo = glow(em, 0.95, '#a868ff', 0.5), fw = swarm(em, 200, SPARK);
      const FC = cols(['#ffd070', '#ff7ab0', '#9a8aff', '#7ae8ff', '#ffffff'], 1.7), SPOTS = [[-0.95, 0.3], [0.95, 0.34], [-0.6, 0.48], [0.62, 0.46], [0, 0.5], [-1.2, 0.05], [1.2, 0.02]];
      const bans = [-1, 1].map((sx, i) => {
        const b = grp(em, sx * 0.6, 0.3), cloth = grp(b);
        fill(cloth, [[-0.09, 0], [0.09, 0], [0.09, -0.52], [0, -0.42], [-0.09, -0.52]], i ? '#ff5a8a' : '#7a5aff', i ? '#7a1848' : '#2a1a8a', 1.1);
        fill(cloth, [[-0.05, -0.04], [0.05, -0.04], [0.05, -0.36], [0, -0.3], [-0.05, -0.36]], i ? '#ffc0d4' : '#c8baff', i ? '#c84a7a' : '#5a48d0', 1.0);
        fill(cloth, circ(0, -0.17, 0.03, 16), '#fff0b0', '#e0a030', 1.5);
        rect(b, -0.12, -0.015, 0.12, 0.018, '#fff0b0', '#c98a2a', 1.3); fill(b, circ(-0.12, 0, 0.022, 12), '#fff0b0', '#c98a2a', 1.4); fill(b, circ(0.12, 0, 0.022, 12), '#fff0b0', '#c98a2a', 1.4);
        return { b, cloth };
      });
      const shape = (k) => { const s = new THREE.Shape(); s.moveTo(-0.36 * k, 0.38 * k); s.lineTo(0.36 * k, 0.38 * k); s.bezierCurveTo(0.38 * k, 0, 0.22 * k, -0.3 * k, 0, -0.46 * k); s.bezierCurveTo(-0.22 * k, -0.3 * k, -0.38 * k, 0, -0.36 * k, 0.38 * k); return s; };
      const sh = grp(em, 0, -0.06);
      fill(sh, shape(1.08), '#fff2b0', '#b87818', 1.3); fill(sh, shape(0.97), '#5a48e0', '#1c0f5c', 1.0);
      const sheen = fill(sh, [[-0.33, 0.35], [-0.12, 0.35], [-0.3, -0.05]], '#b8a8ff', '#5a48e0', 0.9, ADD); sheen.material.opacity = 0.35;
      const towers = [[-0.25, -0.13, -0.2, 0.06], [0.13, 0.25, -0.2, 0.06], [-0.13, 0.13, -0.2, -0.04], [-0.085, 0.085, -0.2, 0.2]].map(([x0, x1, y0, y1], i) => {
        const g = grp(sh, 0, y0), w = x1 - x0, n = i === 2 ? 5 : 3, mw = w / (2 * n - 1);
        rect(g, x0, 0, x1, y1 - y0, i === 3 ? '#fffaf0' : '#f0e6ff', i === 3 ? '#b8a8d8' : '#9a8ac0', 1.05);
        for (let j = 0; j < n; j++) rect(g, x0 + j * 2 * mw, y1 - y0, x0 + j * 2 * mw + mw, y1 - y0 + 0.035, '#fffaf0', '#d8cce8', 1.05);
        return g;
      });
      fill(towers[3], [[-0.04, 0], [0.04, 0], [0.04, 0.09], ...arc(0, 0.09, 0.04, 0, Math.PI, 10), [-0.04, 0.09]], '#3a1a70', '#140830', 1);
      const wins = [[-0.19, 0.16], [0.19, 0.16], [0, 0.3]].map(([x, y]) => fill(sh, circ(x, y - 0.2, 0.018, 12, 1.5), '#fff0a0', '#ffb040', 2.2));
      const outline = stroke(sh, shape(1.08).getPoints(48).map((p) => [p.x, p.y]), 0.012, '#ffffff', 2.2, ADD);
      const crown = grp(em, 0, 0.4);
      fill(crown, [[-0.17, 0.0], [-0.19, 0.17], [-0.09, 0.08], [0, 0.21], [0.09, 0.08], [0.19, 0.17], [0.17, 0.0]], '#fff6c0', '#d89a20', 1.45);
      rect(crown, -0.17, -0.03, 0.17, 0.02, '#ffe890', '#b87818', 1.3);
      [[-0.19, 0.17, '#ff5a8a'], [0, 0.21, '#7ae8ff'], [0.19, 0.17, '#ff5a8a'], [-0.09, -0.005, '#7ae8ff'], [0, -0.005, '#ff5a8a'], [0.09, -0.005, '#7ae8ff']].forEach(([x, y, c]) => fill(crown, circ(x, y, 0.02, 12), '#ffffff', c, 1.8));
      const gl = swarm(em, 6, SPARK);
      return (u) => {
        ry.rotation.z = u * 0.05; ry.material.opacity = seg(u, 0.1, 1.2); halo.scale.setScalar(halo.r * (1 + 0.06 * sin(u * 1.7)));
        pop(sh, u, 0, 0.6); outline.reveal(seg(u, 0.15, 1.1, E.inOut)); outline.material.opacity = 1 - 0.75 * seg(u, 1.2, 2.2);
        towers.forEach((g, i) => { g.scale.y = max(1e-3, E.outBack(seg(u, 0.45 + i * 0.13, 0.95 + i * 0.13))); g.visible = u > 0.45 + i * 0.13; });
        wins.forEach((w, i) => { w.visible = u > 1.3 + i * 0.12; w.material.color.setScalar(0.8 + 0.2 * sin(u * 5 + i * 2)); });
        bans.forEach((b, i) => { pop(b.b, u, 0.7 + i * 0.12, 1.1 + i * 0.12); b.cloth.scale.y = max(1e-3, E.outBack(seg(u, 0.85 + i * 0.12, 1.6 + i * 0.12))); b.cloth.rotation.z = 0.07 * sin(u * 1.6 + i * 2.2); });
        crown.visible = u > 1.2; crown.position.y = 0.4 + 1.0 * (1 - E.outBounce(seg(u, 1.2, 2.1))); crown.rotation.z = 0.02 * sin(u * 1.3);
        [[-0.19, 0.57], [0, 0.61], [0.19, 0.57], [-0.3, 0.2], [0.3, 0.26], [0.02, -0.4]].forEach(([x, y], i) => gl.put(i, x, y, 0.16, WHITE, u > 2.1 ? Math.pow(max(0, sin(u * 2.1 + i * 2.4)), 8) * 1.6 : 0, u * 0.5)); gl.done();
        fireworks(fw, u - 1.9, 5, 40, FC, SPOTS, { gap: 0.62, life: 1.6, speed: 0.4 });
      };
    },
    sound(snd, t) {
      [['Bb3', 0], ['D4', 0.22], ['F4', 0.44], ['Bb4', 0.66]].forEach(([n, d]) => { snd.brass(n, d < 0.6 ? 0.2 : 1.4, t + d); snd.pluck(n, 0.5, 0.1, t + d); });
      snd.brass('D5', 1.4, t + 0.66); snd.brass('F5', 1.4, t + 0.66); snd.play('stamp', { gain: 0.3 }, t + 2.05);
      [1.9, 2.5, 3.15, 3.8].forEach((d, i) => { snd.play('pop', { gain: 0.22, f: 300 + i * 60 }, t + d); snd.play('sparkle', { gain: 0.16 }, t + d + 0.1); });
    },
  };

  // ---- 2. The Great Tree: it grows, leafs and breaks into blossom; petals fall for as long as you look.
  SHOWS.tree = {
    bg: [[0, '#f6dc86'], [0.28, '#86b454'], [0.7, '#1e4a2e'], [1, '#06140e']], ink: ['#fffbe0', '#f4c860'], accent: '#ffc6da', line: 'The Great Tree is in full bloom.',
    make(em) {
      const FLOWER = K.canvasTex(128, 128, (c, w) => {
        c.translate(w / 2, w / 2);
        for (let k = 0; k < 5; k++) { c.rotate(TAU / 5); const g = c.createRadialGradient(0, -w * 0.1, 0, 0, -w * 0.26, w * 0.24); g.addColorStop(0, '#ff8ab4'); g.addColorStop(1, '#fff0f6'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -w * 0.25, w * 0.15, w * 0.22, 0, 0, TAU); c.fill(); }
        c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(0, 0, w * 0.085, 0, TAU); c.fill();
      });
      const PETAL = K.canvasTex(64, 64, (c, w) => { const g = c.createLinearGradient(0, 0, w, w); g.addColorStop(0, '#fff4f8'); g.addColorStop(1, '#ff8ab4'); c.fillStyle = g; c.beginPath(); c.ellipse(w / 2, w / 2, w * 0.2, w * 0.42, 0.5, 0, TAU); c.fill(); });
      const ry = rays(em, 12, 0.05, 2.0, '#fff2a8', 0.2, 0.8); ry.position.set(0, 0.42, 0);
      const halo = glow(em, 0.9, '#fff0a0', 0.4); halo.position.y = 0.2;
      const tr = grp(em, 0, -0.55);
      fill(tr, [[-0.13, 0], [-0.07, 0.05], [-0.04, 0.5], [-0.055, 0.66], [0.055, 0.66], [0.04, 0.5], [0.07, 0.05], [0.13, 0]], '#b07a48', '#4a2a16', 1.0);
      const twigs = [[[0, 0.42], [-0.16, 0.5], [-0.3, 0.66]], [[0, 0.42], [0.16, 0.5], [0.3, 0.66]], [[0, 0.5], [-0.08, 0.72], [-0.17, 0.86]], [[0, 0.5], [0.08, 0.72], [0.17, 0.86]], [[0, 0.3], [-0.24, 0.36], [-0.4, 0.52]], [[0, 0.3], [0.24, 0.36], [0.4, 0.52]]].map((p) => stroke(tr, bez(...p), 0.03, '#7a4e2a', 1));
      const LEAF = [[0, 0.08, 0.22], [-0.38, 0.0, 0.14], [0.38, 0.0, 0.14], [-0.27, 0.13, 0.19], [0.27, 0.13, 0.19], [-0.15, 0.31, 0.18], [0.15, 0.31, 0.18], [0, 0.39, 0.16], [0, 0.22, 0.2]];
      const leaves = LEAF.map(([x, y, r], i) => { const g = grp(em, x, y); fill(g, circ(0, 0, r, 28), i % 2 ? '#a8e070' : '#8ed460', '#2e7a3a', 1.05); const hl = fill(g, circ(-r * 0.25, r * 0.3, r * 0.5, 18), '#d8ff9a', '#8ed460', 0.5, ADD); hl.material.opacity = 0.5; return g; });
      const NF = 34, flowers = swarm(em, NF, FLOWER, { solid: true }), petals = swarm(em, 60, PETAL, { solid: true }), flies = swarm(em, 26, DOT);
      const FP = Array.from({ length: NF }, (_, i) => { const [x, y, r] = LEAF[i % LEAF.length], a = H(i, 1) * TAU, d = r * 0.85 * Math.sqrt(H(i, 2)); return [x + cos(a) * d, y + sin(a) * d, 0.075 + 0.05 * H(i, 3)]; });
      const PINK = cols(['#ffffff', '#ffe0ec', '#ffd0e0'], 1.12), GOLD = col('#ffe890', 1.6);
      return (u) => {
        ry.rotation.z = 0.15 * sin(u * 0.2); ry.material.opacity = seg(u, 0.4, 1.6) * (0.75 + 0.25 * sin(u * 0.9));
        tr.scale.set(1, max(1e-3, E.outBack(seg(u, 0, 0.8), 1.1)), 1);
        twigs.forEach((s, i) => s.reveal(seg(u, 0.45 + i * 0.07, 0.95 + i * 0.07, E.out)));
        leaves.forEach((g, i) => { const e = pop(g, u, 0.75 + i * 0.09, 1.25 + i * 0.09); g.scale.setScalar(max(1e-4, e * (1 + 0.025 * sin(u * 1.4 + i * 1.7)))); });
        FP.forEach(([x, y, s], i) => { const e = E.outElastic(seg(u, 1.6 + i * 0.045, 2.4 + i * 0.045)); flowers.put(i, x + 0.006 * sin(u * 1.3 + i), y, s * e * 1.25, PINK[i % 3], u > 1.6 + i * 0.045 ? 1 : 0, i + 0.25 * sin(u * 0.8 + i)); }); flowers.done();
        for (let i = 0; i < 60; i++) {
          const life = 3.6 + 2 * H(i, 4), a = ((u - 2.4) / life + H(i, 5)) % 1, on = u > 2.4 + H(i, 5) * life * 0;
          const x0 = (H(i, 6) - 0.5) * 0.95, y0 = 0.05 + H(i, 7) * 0.35;
          petals.put(i, x0 + 0.1 * sin(a * 7 + i) + 0.25 * a, y0 - 0.85 * a, 0.045 + 0.02 * H(i, 8), PINK[i % 3], u > 2.4 ? min(1, a * 8, (1 - a) * 4) : 0, a * 9 + i);
        }
        petals.done();
        for (let i = 0; i < 26; i++) flies.put(i, (H(i, 9) - 0.5) * 2.4 + 0.12 * sin(u * 0.5 + i * 2), -0.3 + H(i, 10) * 0.85 + 0.1 * sin(u * 0.7 + i), 0.05, GOLD, seg(u, 1, 2) * Math.pow(max(0, sin(u * 1.6 + i * 1.3)), 3));
        flies.done();
      };
    },
    sound(snd, t) {
      ['F3', 'A3', 'C4', 'F4', 'A4', 'C5', 'F5', 'A5'].forEach((n, i) => snd.harp(n, 0.5, t + 0.1 + i * 0.1));
      [1.0, 1.7, 2.6, 3.4].forEach((d) => snd.bird(t + d)); ['A4', 'C5', 'F5', 'A5', 'C6'].forEach((n, i) => snd.flute(n, i === 4 ? 1.2 : 0.22, t + 1.6 + i * 0.24));
      snd.play('sparkle', { gain: 0.22 }, t + 1.7); snd.play('sparkle', { gain: 0.18 }, t + 2.6);
    },
  };

  // ---- 3. The Lighthouse at Cloud's End: it rises from the sea, the lamp catches, and its beams sweep the night.
  SHOWS.light = {
    bg: [[0, '#3a5a9a'], [0.45, '#14265a'], [1, '#03081a']], ink: ['#fffbe6', '#ffd070'], accent: '#ffe08a', line: 'The lamp is lit across the sea.',
    make(em) {
      const stars = swarm(em, 60, SPARK), moon = glow(em, 0.5, '#8aa8ff', 0.25); moon.position.set(-0.9, 0.35, 0);
      const LY = 0.25, beams = [0, 1].map(() => { const g = grp(em, 0, LY); wedge(g, 3.2, 0.012, 0.4, '#fff2b8', 1.7); return g; });
      const lh = grp(em, 0, -0.5), hw = (y) => K.lerp(0.125, 0.075, (y - 0.08) / 0.58);
      fill(lh, [[-0.4, -0.05], [-0.26, 0.08], [-0.08, 0.13], [0.1, 0.12], [0.26, 0.07], [0.4, -0.05]], '#56608a', '#161a34', 1);
      for (let i = 0; i < 5; i++) { const y0 = 0.08 + i * 0.116, y1 = y0 + 0.116; fill(lh, [[-hw(y0), y0], [hw(y0), y0], [hw(y1), y1], [-hw(y1), y1]], i % 2 ? '#fffaf0' : '#f0503a', i % 2 ? '#c8c0d8' : '#a82a2a', 1.05); }
      const shade = fill(lh, [[0.02, 0.08], [hw(0.08), 0.08], [hw(0.66), 0.66], [0.03, 0.66]], '#1a1040', '#1a1040', 1); shade.material.opacity = 0.28;
      fill(lh, [[-0.03, 0.08], [0.03, 0.08], [0.03, 0.15], ...arc(0, 0.15, 0.03, 0, Math.PI, 8), [-0.03, 0.15]], '#2a1a40', '#120a24', 1);
      rect(lh, -0.012, 0.36, 0.012, 0.41, '#2a1a40', '#2a1a40', 1); rect(lh, -0.012, 0.52, 0.012, 0.57, '#2a1a40', '#2a1a40', 1);
      rect(lh, -0.115, 0.66, 0.115, 0.69, '#4a5078', '#22264a', 1);
      const room = rect(lh, -0.06, 0.69, 0.06, 0.8, '#fffbe0', '#ffd870', 1); rect(lh, -0.004, 0.69, 0.004, 0.8, '#3a3a5a', '#3a3a5a', 1);
      fill(lh, [[-0.09, 0.8], [0.09, 0.8], [0, 0.9]], '#f0503a', '#8a2020', 1.05); fill(lh, circ(0, 0.91, 0.014, 10), '#ffe8a0', '#d8a040', 1.3);
      const lamp = glow(em, 0.2, '#fff0b0', 2.2); lamp.position.y = LY; const flare = put(em, QUAD, mat(Object.assign({ map: SPARK, color: col('#fff6d0', 2) }, ADD))); flare.position.y = LY;
      const wave = (y, amp, wl, top, bot) => { const p = []; for (let x = -2.6; x <= 2.601; x += 0.04) p.push([x, y + amp * sin(x / wl * TAU)]); p.push([2.6, y - 0.42], [-2.6, y - 0.42]); const m = fill(em, p, top, bot, 1); m.wl = wl; m.y0 = 0; return m; };
      const waves = [wave(-0.455, 0.014, 0.34, '#3a6ab0', '#040a1c'), wave(-0.495, 0.018, 0.46, '#2a54a0', '#030818'), wave(-0.54, 0.022, 0.6, '#1c3c84', '#030818')];
      const glints = swarm(em, 28, DOT), GC = col('#ffe8a0', 1.6), SC = cols(['#ffffff', '#bcd0ff', '#ffe8c0'], 1.2);
      return (u) => {
        for (let i = 0; i < 60; i++) stars.put(i, (H(i, 1) - 0.5) * FW, -0.1 + H(i, 2) * 0.68, 0.035 + 0.05 * H(i, 3), SC[i % 3], seg(u, 0, 1) * (0.35 + 0.65 * Math.pow(abs(sin(u * (0.7 + H(i, 4)) + i)), 3)), 0.4); stars.done();
        lh.position.y = -0.5 - 1.0 * (1 - E.outBack(seg(u, 0, 0.9), 0.9));
        const lit = seg(u, 0.95, 1.25), ph = (u - 1.1) * 1.25, c = cos(ph), face = max(0, sin(ph));
        room.material.color.setScalar(0.25 + 1.6 * lit);
        beams.forEach((b, i) => { b.scale.x = (i ? -1 : 1) * (abs(c) < 0.02 ? 0.02 : c); b.rotation.z = (i ? -1 : 1) * 0.06; b.children[0].material.opacity = lit * (0.2 + 0.8 * abs(c)); b.visible = lit > 0; });
        lamp.scale.setScalar(lamp.r * lit * (0.8 + 2.4 * Math.pow(face * (1 - abs(c)), 3) + 1.5 * bump(u, 0.95, 0.5))); lamp.visible = flare.visible = lit > 0;
        flare.scale.setScalar(lit * (0.5 + 1.6 * Math.pow(1 - abs(c), 6) * face + 0.05 * sin(u * 9))); flare.rotation.z = 0.2;
        waves.forEach((w, i) => { w.position.x = ((u * (0.05 + 0.03 * i) * (i % 2 ? -1 : 1)) % w.wl); w.position.y = 0.008 * sin(u * 1.1 + i * 2) - 0.5 * (1 - seg(u, 0, 0.6, E.out)); });
        for (let i = 0; i < 28; i++) glints.put(i, (H(i, 5) - 0.5) * (0.5 + 1.6 * H(i, 6)), -0.47 - 0.09 * H(i, 7), 0.05, GC, lit * Math.pow(max(0, sin(u * (1.5 + H(i, 8)) + i * 2.1)), 4) * (1 - 0.6 * H(i, 6)), 0, 0.02);
        glints.done();
      };
    },
    sound(snd, t) {
      snd.wave(t); snd.wave(t + 1.8); snd.wave(t + 3.6); snd.gull(t + 0.5); snd.gull(t + 2.9);
      snd.play('ding', { gain: 0.4, f: 'F5' }, t + 0.95); snd.horn('F2', t + 1.0); snd.horn('C3', t + 1.0);
      ['F4', 'A4', 'C5', 'F5', 'A5', 'C6'].forEach((n, i) => snd.glass(n, 0.6, t + 1.1 + i * 0.16));
    },
  };

  // ---- 4. The Crystal Spire: a great snow crystal grows shard by shard under the aurora.
  SHOWS.ice = {
    bg: [[0, '#2f74a8'], [0.45, '#16205e'], [1, '#03051a']], ink: ['#ffffff', '#8fdcff'], accent: '#9fe8ff', line: 'The aurora answers the spire.',
    make(em) {
      const N = 48, curtain = (c, k) => {
        const g = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * 9), cl = new Float32Array((N + 1) * 9), q = col(c, k), idx = [];
        for (let i = 0; i <= N; i++) { cl[i * 9 + 3] = q.r; cl[i * 9 + 4] = q.g; cl[i * 9 + 5] = q.b; if (i < N) { const a = i * 3, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2); } }
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.setIndex(idx);
        const m = put(em, g, mat(Object.assign({ vertexColors: true }, ADD)));
        m.wave = (u, y, h, ph) => { for (let i = 0; i <= N; i++) { const x = -2.2 + 4.4 * i / N, b = y + 0.07 * sin(x * 2.1 + u * 0.5 + ph) + 0.035 * sin(x * 4.7 - u * 0.8 + ph * 2); pos[i * 9] = pos[i * 9 + 3] = x; pos[i * 9 + 6] = x + 0.05 * sin(u * 0.6 + x * 3); pos[i * 9 + 1] = b - 0.05; pos[i * 9 + 4] = b + 0.03; pos[i * 9 + 7] = b + h * (0.65 + 0.35 * sin(x * 9 + u * 1.3 + ph)); } g.attributes.position.needsUpdate = true; };
        return m;
      };
      const aur = [curtain('#48ffa6', 0.75), curtain('#a070ff', 0.6), curtain('#40d8ff', 0.5)];
      const halo = glow(em, 0.85, '#6fc8ff', 0.6), cr = grp(em, 0, -0.02), mats = [];
      const shard = (parent, ang, L, w, y = 0) => {
        const g = grp(parent, 0, y); g.rotation.z = ang;
        const a = fill(g, [[0, 0], [-w, L * 0.3], [0, L]], '#ffffff', '#7fd0ff', 1.3), b = fill(g, [[0, 0], [w, L * 0.3], [0, L]], '#bfeaff', '#2f78e0', 1.1); mats.push(a.material, b.material); return g;
      };
      const short = Array.from({ length: 6 }, (_, k) => shard(cr, k * TAU / 6 + TAU / 12, 0.27, 0.05));
      const long = Array.from({ length: 6 }, (_, k) => { const g = shard(cr, k * TAU / 6, 0.5, 0.07); g.twigs = [shard(g, 0.95, 0.17, 0.03, 0.26), shard(g, -0.95, 0.17, 0.03, 0.26), shard(g, 0.95, 0.1, 0.022, 0.37), shard(g, -0.95, 0.1, 0.022, 0.37)]; return g; });
      const core = fill(cr, circ(0, 0, 0.1, 6), '#ffffff', '#9fe8ff', 1.7), coreGlow = glow(cr, 0.3, '#dff6ff', 1.5);
      const tips = swarm(cr, 18, SPARK), snow = swarm(em, 70, DOT), SN = col('#eaf6ff', 0.8), TC = col('#ffffff', 1.8);
      return (u) => {
        aur.forEach((m, i) => { m.wave(u, [0.12, 0.3, 0.0][i], [0.6, 0.45, 0.5][i], i * 1.9); m.material.opacity = seg(u, 0.2 + i * 0.3, 1.6 + i * 0.3) * (0.7 + 0.3 * sin(u * 0.6 + i * 2)); });
        halo.scale.setScalar(halo.r * (1 + 0.07 * sin(u * 1.3)));
        cr.rotation.z = 0.08 * sin(u * 0.35) + u * 0.02; cr.scale.setScalar(1.12);
        pop(core, u, 0, 0.4); coreGlow.scale.setScalar(coreGlow.r * (0.8 + 0.25 * sin(u * 2.3) + 2 * bump(u, 0, 0.6)));
        long.forEach((g, k) => { pop(g, u, 0.15 + k * 0.09, 0.7 + k * 0.09); g.twigs.forEach((tw, j) => pop(tw, u, 1.15 + k * 0.05 + (j > 1 ? 0.2 : 0), 1.6 + k * 0.05 + (j > 1 ? 0.2 : 0))); });
        short.forEach((g, k) => pop(g, u, 0.8 + k * 0.06, 1.25 + k * 0.06));
        mats.forEach((m, i) => m.color.setScalar(1 + 0.55 * Math.pow(max(0, sin(u * 1.3 - i * 0.37)), 6)));
        for (let i = 0; i < 18; i++) { const lg = i < 6, a = (lg ? i * TAU / 6 : (i % 6) * TAU / 6 + (i < 12 ? TAU / 12 : 0)) + Math.PI / 2, r = lg ? 0.5 : i < 12 ? 0.27 : 0.3; tips.put(i, cos(a) * r, sin(a) * r, lg ? 0.2 : 0.12, TC, u > 1.5 ? Math.pow(max(0, sin(u * 2.2 + i * 1.9)), 6) * 1.5 : 0, u * 0.6); }
        tips.done();
        for (let i = 0; i < 70; i++) { const a = (u * 0.07 * (0.5 + H(i, 1)) + H(i, 2)) % 1; snow.put(i, (H(i, 3) - 0.5) * FW + 0.05 * sin(u + i), 0.62 - a * 1.25, 0.022 + 0.03 * H(i, 4), SN, seg(u, 0, 1.2) * min(1, a * 6, (1 - a) * 3)); }
        snow.done();
      };
    },
    sound(snd, t) {
      ['D5', 'F#5', 'A5', 'D6', 'F#6', 'A6'].forEach((n, i) => { snd.glass(n, 0.7, t + 0.15 + i * 0.09); snd.play('ding', { gain: 0.14, f: n }, t + 0.15 + i * 0.09); });
      ['A5', 'D6', 'F#6', 'A6', 'D7'].forEach((n, i) => snd.glass(n, 0.9, t + 1.2 + i * 0.07));
      snd.play('sparkle', { gain: 0.26 }, t + 1.5); snd.gust(3, 0.05, t + 0.3); snd.bellv('D4', 2.4, t + 1.6);
    },
  };

  // ---- 5. The Falls of Echo: the water comes down, a rainbow draws itself over it, and the pool sends rings of echo.
  SHOWS.falls = {
    bg: [[0, '#8fe0e8'], [0.35, '#2f8aa6'], [0.75, '#0c3446'], [1, '#03121c']], ink: ['#ffffff', '#a8f0ff'], accent: '#a8f0ff', line: 'The falls sing your echo back.',
    make(em) {
      const sun = glow(em, 0.9, '#fff8d0', 0.55); sun.position.y = 0.3;
      const bow = ['#ff5a5a', '#ffa040', '#ffe650', '#58e078', '#48b8ff', '#9a78ff'].map((c, i) => stroke(em, arc(0, -0.16, 0.7 - i * 0.03, Math.PI, 0, 56), 0.032, c, 0.8, ADD));
      const rockL = fill(em, [[-0.62, -0.6], [-0.56, -0.1], [-0.46, 0.08], [-0.36, 0.16], [-0.2, 0.22], [-0.13, 0.17], [-0.15, -0.6]], '#5aa486', '#0f3d4e', 1);
      const rockR = fill(em, [[0.62, -0.6], [0.58, -0.02], [0.44, 0.12], [0.3, 0.22], [0.18, 0.25], [0.13, 0.17], [0.15, -0.6]], '#4e9478', '#0f3d4e', 1);
      stroke(em, [[-0.56, -0.1], [-0.46, 0.08], [-0.36, 0.16], [-0.2, 0.22], [-0.13, 0.17]], 0.022, '#a8f08a', 1.0); stroke(em, [[0.58, -0.02], [0.44, 0.12], [0.3, 0.22], [0.18, 0.25], [0.13, 0.17]], 0.022, '#a8f08a', 1.0);
      const PY = -0.37, pool = fill(em, circ(0, PY, 0.42, 40, 0.22), '#c8f8ff', '#2f9ac0', 1.05);
      const rings = Array.from({ length: 4 }, () => put(em, new THREE.RingGeometry(0.955, 1, 72), mat(Object.assign({ color: col('#ffffff', 1.4) }, ADD))));
      const fall = grp(em, 0, 0.19);
      [[-0.15, -0.09, '#e8fbff'], [-0.09, -0.02, '#ffffff'], [-0.02, 0.05, '#dff6ff'], [0.05, 0.1, '#ffffff'], [0.1, 0.15, '#e8fbff']].forEach(([x0, x1, c], i) => rect(fall, x0, -0.56, x1, 0, c, '#8fdcf0', i % 2 ? 1.2 : 1.05));
      const streaks = swarm(em, 40, DOT), mist = swarm(em, 36, DOT), foam = glow(em, 0.34, '#ffffff', 0.9); foam.position.y = PY;
      const WC = col('#ffffff', 1.5), MC = col('#dff6ff', 0.5);
      return (u) => {
        sun.scale.setScalar(sun.r * (1 + 0.05 * sin(u)));
        bow.forEach((b, i) => { b.reveal(seg(u, 0.9 + i * 0.07, 2.1 + i * 0.07, E.inOut)); b.material.opacity = 0.75 + 0.25 * sin(u * 1.2 + i * 0.6); });
        [rockL, rockR].forEach((r, i) => { r.position.y = -0.7 * (1 - E.out(seg(u, 0, 0.55 + i * 0.1))); });
        fall.scale.y = max(1e-3, seg(u, 0.25, 0.85, E.in)); fall.visible = u > 0.25;
        pop(pool, u, 0.75, 1.15); foam.scale.setScalar(foam.r * seg(u, 0.8, 1.2) * (1 + 0.12 * sin(u * 5)));
        rings.forEach((r, i) => { const a = ((u - 0.9) / 2.6 + i / 4) % 1, rr = 0.12 + a * 0.62; r.scale.set(rr, rr * 0.22, 1); r.position.y = PY; r.material.opacity = u > 0.9 + i * 0.65 ? Math.pow(1 - a, 1.5) : 0; });
        for (let i = 0; i < 40; i++) { const a = (u * (0.9 + 0.7 * H(i, 1)) + H(i, 2)) % 1; streaks.put(i, -0.14 + 0.28 * H(i, 3), 0.19 - a * 0.56, 0.02, WC, u > 0.85 ? 0.9 * min(1, a * 5, (1 - a) * 5) : 0, 0, 0.12); }
        streaks.done();
        for (let i = 0; i < 36; i++) { const a = (u * (0.25 + 0.2 * H(i, 4)) + H(i, 5)) % 1, sp = (H(i, 6) - 0.5); mist.put(i, sp * (0.3 + a * 0.5), PY + a * 0.3 * (0.5 + H(i, 7)), 0.1 + 0.16 * a, MC, u > 0.95 ? (1 - a) * 0.8 : 0); }
        mist.done();
      };
    },
    sound(snd, t) {
      snd.wave(t + 0.2); snd.wave(t + 1.4); snd.wave(t + 3); [0.9, 1.2, 1.9, 2.7].forEach((d) => snd.drip(t + d));
      ['C6', 'A5', 'F5', 'C5', 'A4', 'F4'].forEach((n, i) => snd.harp(n, 0.5, t + 0.25 + i * 0.09));
      [[0, 0.16], [0.42, 0.09], [0.84, 0.05], [1.26, 0.025]].forEach(([d, g]) => { snd.pluck('F5', 0.6, g, t + 1.0 + d); snd.pluck('C6', 0.6, g * 0.7, t + 1.0 + d); });
      snd.play('sparkle', { gain: 0.2 }, t + 2.0);
    },
  };

  // ---- 6. The Deep Mine: sparks in the dark, then the facets of the heart gem fly together and catch the light.
  SHOWS.mine = {
    bg: [[0, '#8a4a1e'], [0.35, '#3a1a22'], [1, '#060308']], ink: ['#fff2d8', '#ffb050'], accent: '#ff7ab0', line: 'The heart of the mine shines.',
    make(em) {
      const ry = rays(em, 20, 0.1, 1.5, '#ffd8a0', 0.3, 0.3), halo = glow(em, 0.8, '#ff4a90', 0.65), dust = swarm(em, 40, DOT), gm = grp(em, 0, 0);
      const T = [[-0.2, 0.3], [-0.07, 0.3], [0.07, 0.3], [0.2, 0.3]], G = [[-0.42, 0.1], [-0.21, 0.1], [0, 0.1], [0.21, 0.1], [0.42, 0.1]], CU = [0, -0.42];
      const F = [[T[0], G[0], G[1], '#ff9ac0'], [T[0], G[1], T[1], '#ffd8e8'], [T[1], G[1], G[2], '#ff6aa0'], [T[1], G[2], T[2], '#fff0f6'], [T[2], G[2], G[3], '#ff7aaa'], [T[2], G[3], T[3], '#ffc8dc'], [T[3], G[3], G[4], '#ff5a94'],
        [G[0], G[1], CU, '#d8306e'], [G[1], G[2], CU, '#ff78ae'], [G[2], G[3], CU, '#b82462'], [G[3], G[4], CU, '#ee4a88']];
      const facets = F.map(([a, b, c, hex], i) => {
        const cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3, g = grp(gm, cx, cy), ang = H(i, 1) * TAU;
        const m = fill(g, [a, b, c].map((p) => [p[0] - cx, p[1] - cy]), hex, col(hex).lerp(col('#5a0a3a'), 0.55).getStyle(), 1.25);
        return { g, m, home: [cx, cy], from: [cx + cos(ang) * 1.5, cy + sin(ang) * 1.1], spin: (H(i, 2) - 0.5) * 9 };
      });
      const edge = stroke(gm, [T[0], T[3], G[4], CU, G[0], T[0], T[1]], 0.012, '#ffffff', 2.4, ADD), lines = [[T[1], G[1]], [T[2], G[3]], [G[0], G[4]], [G[1], CU], [G[3], CU], [T[1], G[2]], [T[2], G[2]], [G[2], CU]].map((p) => stroke(gm, p, 0.006, '#ffe0f0', 1.6, ADD));
      const GEMS = ['#58e0ff', '#7aff8a', '#ffd84a', '#b07aff', '#ff8a4a', '#5a9aff', '#ff5ad0', '#eaffff'].map((hex) => { const g = grp(em); fill(g, [[0, 0.075], [-0.045, 0], [0, -0.075]], '#ffffff', hex, 1.4); fill(g, [[0, 0.075], [0.045, 0], [0, -0.075]], hex, col(hex).multiplyScalar(0.45).getStyle(), 1.4); return g; });
      const twk = swarm(em, 12, SPARK), sparks = swarm(em, 90, SPARK), SP = cols(['#ffd070', '#ff9a40', '#fff0c0'], 1.8), DC = col('#ffc878', 1.2), W2 = col('#ffffff', 2);
      return (u) => {
        ry.rotation.z = -u * 0.04; ry.material.opacity = seg(u, 1.2, 2.2); halo.scale.setScalar(halo.r * seg(u, 0.6, 1.6) * (1 + 0.07 * sin(u * 1.9)));
        fireworks(sparks, u, 3, 30, SP, [[0, -0.3], [-0.12, -0.24], [0.14, -0.26]], { gap: 0.25, life: 0.9, speed: 0.5, size: 0.06, once: true });
        gm.position.y = 0.012 * sin(u * 1.1);
        facets.forEach((f, i) => {
          const t0 = 0.35 + i * 0.075, e = E.outQuint(seg(u, t0, t0 + 0.75));
          f.g.visible = u > t0; f.g.position.set(K.lerp(f.from[0], f.home[0], e), K.lerp(f.from[1], f.home[1], e), 0); f.g.rotation.z = (1 - e) * f.spin; f.g.scale.setScalar(max(1e-4, 0.3 + 0.7 * e));
          f.m.material.color.setScalar(1 + 1.8 * bump(u, t0 + 0.6, 0.35) + 0.6 * Math.pow(max(0, sin(u * 1.5 - i * 0.6)), 8));
        });
        edge.reveal(seg(u, 1.6, 2.3, E.inOut)); edge.material.opacity = 1 - 0.6 * seg(u, 2.4, 3.4); lines.forEach((l, i) => { l.reveal(seg(u, 1.8 + i * 0.05, 2.3 + i * 0.05)); l.material.opacity = 0.7; });
        GEMS.forEach((g, i) => { const a = i / 8 * TAU + u * 0.22, e = pop(g, u, 1.7 + i * 0.09, 2.2 + i * 0.09); g.position.set(cos(a) * 0.78, -0.02 + sin(a) * 0.46, 0); g.rotation.z = 0.2 * sin(u + i); g.scale.setScalar(max(1e-4, e * (0.8 + 0.15 * sin(a)))); });
        [[-0.2, 0.3], [0.07, 0.3], [0.42, 0.1], [-0.3, 0.12], [0.1, 0.2], [0, -0.42], [-0.12, -0.1], [0.2, -0.05], [-0.42, 0.1], [0.2, 0.3], [0.0, 0.1], [-0.07, 0.3]].forEach(([x, y], i) => twk.put(i, x, y + gm.position.y, 0.22, W2, u > 1.5 ? Math.pow(max(0, sin(u * 1.9 + i * 2.7)), 10) : 0, u * 0.4)); twk.done();
        for (let i = 0; i < 40; i++) { const a = (u * (0.08 + 0.08 * H(i, 3)) + H(i, 4)) % 1; dust.put(i, (H(i, 5) - 0.5) * 2.6 + 0.05 * sin(u + i), -0.6 + a * 1.25, 0.03 + 0.03 * H(i, 6), DC, seg(u, 0.4, 1.5) * min(1, a * 5, (1 - a) * 3) * (0.5 + 0.5 * sin(u * 3 + i))); }
        dust.done();
      };
    },
    sound(snd, t) {
      [0, 0.25, 0.5].forEach((d, i) => { snd.play('tock', { gain: 0.5, f: 520 + i * 90 }, t + d); snd.play('thud', { gain: 0.35, f: 120 }, t + d); });
      ['G3', 'B3', 'D4', 'G4', 'B4', 'D5', 'G5', 'B5', 'D6', 'G6', 'B6'].forEach((n, i) => snd.marimba(n, 0.3, t + 0.95 + i * 0.075));
      snd.play('ding', { gain: 0.42, f: 'G5' }, t + 1.85); snd.play('ding', { gain: 0.3, f: 'D6' }, t + 1.85); snd.play('sparkle', { gain: 0.26 }, t + 1.9);
    },
  };

  // ---- 7. The Twin Towers: two bells, an octave apart. The small one swings twice for each swing of the great one.
  SHOWS.towers = {
    bg: [[0, '#ffb65a'], [0.35, '#a8425e'], [0.75, '#2a1040'], [1, '#080312']], ink: ['#fff6d8', '#ffc04a'], accent: '#ffd27a', line: 'Both bells ring out as one.',
    make(em) {
      const sun = glow(em, 1.0, '#ffe8a0', 0.6), ry = rays(em, 18, 0.1, 1.8, '#ffd27a', 0.22, 0.5);
      const tower = (x, w, top, tip) => { const g = grp(em, x, -0.62); rect(g, -w, 0, w, top + 0.62, '#5a2a5e', '#0c0416', 1); fill(g, [[-w * 1.25, top + 0.62], [w * 1.25, top + 0.62], [0, tip + 0.62]], '#7a3a6a', '#3a1640', 1); [0.45, 0.7].forEach((f) => fill(g, [[-0.022, (top + 0.62) * f], [0.022, (top + 0.62) * f], [0.022, (top + 0.62) * f + 0.06], ...arc(0, (top + 0.62) * f + 0.06, 0.022, 0, Math.PI, 6)], '#fff0a0', '#ffb040', 1.7)); return g; };
      const tw = [tower(-0.88, 0.1, 0.02, 0.24), tower(0.9, 0.09, 0.2, 0.46)];
      const rings = Array.from({ length: 6 }, () => put(em, new THREE.RingGeometry(0.94, 1, 64), mat(Object.assign({ color: col('#ffe8a0', 1.5) }, ADD))));
      const bell = (x, y, s, w) => {
        const g = grp(em, x, y), pv = grp(g); pv.scale.setScalar(s); stroke(g, [[0, 0], [0, 1.2]], 0.014, '#e8c890', 0.9);
        const pr = [[0.035, 0], [0.06, -0.03], [0.085, -0.12], [0.1, -0.2], [0.135, -0.27], [0.172, -0.31]];
        const clap = grp(pv, 0, -0.02); stroke(clap, [[0, 0], [0, -0.33]], 0.012, '#8a5a1a', 1); fill(clap, circ(0, -0.35, 0.032, 16), '#ffe890', '#a86a14', 1.2);
        fill(pv, [...pr, [0.172, -0.335], [-0.172, -0.335], ...pr.slice().reverse().map(([a, b]) => [-a, b])], '#fff4b0', '#c47c1a', 1.3);
        const hl = fill(pv, [[-0.03, -0.02], [-0.055, -0.04], [-0.085, -0.14], [-0.1, -0.22], [-0.12, -0.27], [-0.09, -0.27], [-0.06, -0.14]], '#ffffff', '#fff0b0', 1.2, ADD); hl.material.opacity = 0.55;
        rect(pv, -0.172, -0.335, 0.172, -0.305, '#e8a838', '#8a5412', 1.2); rect(pv, -0.1, -0.215, 0.1, -0.2, '#e8a838', '#b87a1c', 1.15);
        rect(pv, -0.07, -0.005, 0.07, 0.035, '#a86a3a', '#4a2412', 1); fill(pv, circ(0, 0.015, 0.02, 10), '#ffe890', '#c48a2a', 1.3);
        return { g, pv, clap, x, y, s, w };
      };
      const bells = [bell(-0.3, 0.52, 1.55, 3.2), bell(0.36, 0.44, 1.0, 6.4)], P = Math.PI / 3.2;
      const motes = swarm(em, 34, DOT), MC = col('#ffe0a0', 1.4), fl = swarm(em, 2, SPARK), W2 = col('#fff6d8', 2.4);
      return (u) => {
        sun.scale.setScalar(sun.r * (1 + 0.04 * sin(u * 1.2))); ry.rotation.z = u * 0.04; ry.material.opacity = seg(u, 0.3, 1.4);
        tw.forEach((g, i) => { g.scale.y = max(1e-3, E.outBack(seg(u, 0.1 + i * 0.15, 0.8 + i * 0.15), 0.8)); });
        bells.forEach((b, i) => {
          const t0 = 0.3 + i * 0.25, amp = seg(u, t0 + 0.5, t0 + 1.4) * (i ? 0.3 : 0.34), a = amp * sin(b.w * (u - 0.8));
          b.g.visible = u > t0; b.g.position.y = b.y + 1.3 * (1 - E.outBounce(seg(u, t0, t0 + 0.8))); b.pv.rotation.z = a; b.clap.rotation.z = -1.6 * a;
          const mx = b.x + sin(a) * 0.33 * b.s, my = b.g.position.y - cos(a) * 0.33 * b.s, hit = Math.pow(abs(sin(b.w * (u - 0.8))), 24) * (amp > 0.1 ? 1 : 0);
          fl.put(i, mx, my, 0.3 * b.s, W2, hit, 0.3);
          for (let k = 0; k < 3; k++) { const tt = u - 0.8 - Math.PI / (2 * 3.2) - (i ? P / 2 : 0), m = Math.floor((tt / P - k) / 3) * 3 + k, age = tt - m * P, r = rings[i * 3 + k], rr = (0.14 + age * 0.2) * (i ? 0.7 : 1); r.position.set(b.x, b.y - 0.33 * b.s, 0); r.scale.set(rr, rr, 1); r.material.opacity = m >= 0 && age > 0 && u > 1.6 ? Math.pow(max(0, 1 - age / (3 * P)), 2) * 0.9 : 0; }
        });
        fl.done();
        for (let i = 0; i < 34; i++) { const a = (u * (0.06 + 0.06 * H(i, 1)) + H(i, 2)) % 1; motes.put(i, (H(i, 3) - 0.5) * FW + 0.06 * sin(u * 0.7 + i), -0.6 + a * 1.25, 0.03 + 0.03 * H(i, 4), MC, seg(u, 0.5, 1.6) * min(1, a * 5, (1 - a) * 3) * (0.45 + 0.55 * sin(u * 2.4 + i))); }
        motes.done();
      };
    },
    sound(snd, t) {
      const P = Math.PI / 3.2, t0 = t + 0.8 + P / 2 + 0.75;
      for (let k = 0; k < 5; k++) { snd.bellv('F#3', 2.2, t0 + k * P); snd.chime('F#4', 0.07, t0 + k * P); }
      for (let k = 0; k < 10; k++) snd.bellv('F#4', 1.2, t0 + P / 2 + k * P / 2);
      snd.play('stamp', { gain: 0.26 }, t + 1.0); snd.play('stamp', { gain: 0.2 }, t + 1.25); snd.play('sparkle', { gain: 0.2 }, t + 2.4);
    },
  };

  // ---- 8. The Sky Harbour: the flagship sails in through the dawn clouds with the fleet behind it, and lanterns rise.
  SHOWS.harbour = {
    bg: [[0, '#ffdca4'], [0.3, '#ee8e6c'], [0.68, '#5a4a9a'], [1, '#0a0a2a']], ink: ['#fffaf0', '#ffc86a'], accent: '#ffb48a', line: 'The fleet sets sail at dawn.',
    make(em) {
      const sun = glow(em, 1.1, '#fff0c0', 0.75); sun.position.set(0.3, -0.05, 0); const ry = rays(em, 16, 0.1, 2.0, '#ffe0a0', 0.22, 0.6); ry.position.copy(sun.position);
      const cloud = (x, y, s, k) => { const g = grp(em, x, y); [[0, 0, 0.1], [-0.11, -0.02, 0.075], [0.11, -0.025, 0.08], [0.05, 0.05, 0.075], [-0.05, 0.035, 0.07], [0.2, -0.04, 0.05], [-0.2, -0.04, 0.05]].forEach(([cx, cy, r]) => fill(g, circ(cx, cy, r, 20), '#ffffff', '#ffc2a6', k)); g.scale.setScalar(s); g.x0 = x; return g; };
      const far = [cloud(-1.2, 0.36, 1.2, 0.8), cloud(0.9, 0.44, 0.9, 0.8), cloud(0.2, 0.52, 0.7, 0.75), cloud(-0.4, 0.2, 0.6, 0.75)];
      const ship = (dim) => {
        const g = grp(em), k = dim ? 0.62 : 1, ey = (x) => 0.16 * Math.sqrt(max(0, 1 - (x / 0.44) * (x / 0.44)));
        [[[-0.38, 0.17], [-0.56, 0.33], [-0.47, 0.14]], [[-0.38, 0.07], [-0.56, -0.09], [-0.47, 0.1]]].forEach((p) => fill(g, p, '#c83a3a', '#6a1420', k));
        [[-0.13, -0.1, -0.2, 0.0], [-0.03, -0.1, -0.06, 0.0], [0.07, -0.1, 0.1, 0.02], [0.15, -0.1, 0.24, 0.0]].forEach(([x0, y0, x1, y1]) => stroke(g, [[x0, y0], [x1, y1]], 0.007, '#5a3a2a', k));
        fill(g, circ(0, 0.12, 0.44, 48, 0.3636), '#ff8a5e', '#a02a2e', 1.1 * k);
        [[-0.3, -0.22], [-0.04, 0.04], [0.22, 0.3]].forEach(([x0, x1]) => { const top = [], bot = []; for (let i = 0; i <= 6; i++) { const x = K.lerp(x0, x1, i / 6); top.push([x, 0.12 + ey(x)]); bot.unshift([x, 0.12 - ey(x)]); } fill(g, [...top, ...bot], '#fff0a8', '#d8962a', 1.2 * k); });
        const hl = fill(g, circ(-0.05, 0.19, 0.3, 30, 0.2), '#ffffff', '#ffd8b0', 0.5 * k, ADD); hl.material.opacity = 0.4;
        fill(g, [[-0.17, -0.1], [0.2, -0.1], [0.26, -0.13], [0.14, -0.2], [-0.13, -0.2]], '#d89a56', '#5a2e16', k); rect(g, -0.17, -0.115, 0.21, -0.095, '#ffe8a0', '#c48a2a', 1.2 * k);
        [-0.08, 0, 0.08].forEach((x) => fill(g, circ(x, -0.15, 0.017, 10), '#fff6c0', '#ffb040', 2 * k));
        const prop = grp(g, -0.2, -0.16); fill(prop, circ(0, 0, 0.06, 16, 0.22), '#fff0c0', '#c8a060', k); rect(g, -0.2, -0.165, -0.17, -0.155, '#5a3a2a', '#5a3a2a', k);
        stroke(g, [[0.06, 0.28], [0.06, 0.4]], 0.008, '#5a3a2a', k); const flag = grp(g, 0.06, 0.4); fill(flag, [[0, 0], [-0.14, -0.025], [0, -0.055]], '#7ae8ff', '#2a8ad0', 1.3 * k);
        g.prop = prop; g.flag = flag; return g;
      };
      const fleet = [ship(true), ship(true)], near = cloud(-0.9, -0.18, 1.5, 0.95), hero = ship(false), near2 = cloud(1.0, -0.3, 1.7, 0.95);
      const lan = swarm(em, 34, DOT), LC = cols(['#ffd070', '#ff9a5a', '#ffe8a0'], 1.6), fw = swarm(em, 90, SPARK), FC = cols(['#fff0a8', '#7ae8ff', '#ffb0c8'], 1.6);
      const drift = (g, u, v) => { g.position.x = ((g.x0 + u * v + AX + 0.6) % (2 * AX + 1.2) + (2 * AX + 1.2)) % (2 * AX + 1.2) - AX - 0.6; };
      return (u) => {
        sun.scale.setScalar(sun.r * (0.6 + 0.4 * seg(u, 0, 1.5, E.out)) * (1 + 0.03 * sin(u * 1.4))); ry.rotation.z = u * 0.03; ry.material.opacity = seg(u, 0.4, 1.8);
        far.forEach((g, i) => drift(g, u, -0.02 - 0.012 * i)); drift(near, u, -0.05); drift(near2, u, -0.07);
        fleet.forEach((g, i) => { const s = i ? 0.24 : 0.34; g.scale.setScalar(s); g.position.set(((u * (0.05 - 0.015 * i) + (i ? 0.72 : 0.12)) % 1) * (2 * AX + 1) - AX - 0.5, (i ? 0.44 : 0.3) + 0.012 * sin(u * 0.9 + i * 2), 0); g.prop.scale.y = cos(u * 19 + i); g.flag.scale.y = 0.6 + 0.4 * sin(u * 6 + i); g.visible = u > 0.2; });
        const e = E.outQuint(seg(u, 0.1, 2.4)); hero.position.set(K.lerp(-AX - 0.9, 0, e), 0.02 + 0.022 * sin(u * 1.1), 0); hero.rotation.z = 0.035 * sin(u * 0.8) - 0.1 * (1 - e); hero.scale.setScalar(1.12);
        hero.prop.scale.y = cos(u * 23); hero.flag.scale.y = 0.55 + 0.45 * sin(u * 7); hero.flag.rotation.z = 0.12 * sin(u * 5);
        for (let i = 0; i < 34; i++) { const a = (u * (0.05 + 0.05 * H(i, 1)) + H(i, 2)) % 1; lan.put(i, (H(i, 3) - 0.5) * FW + 0.07 * sin(u * 0.6 + i * 2), -0.62 + a * 1.3, 0.05 + 0.04 * H(i, 4), LC[i % 3], seg(u, 1.2, 2.6) * min(1, a * 5, (1 - a) * 3) * (0.7 + 0.3 * sin(u * 4 + i))); }
        lan.done();
        fireworks(fw, u - 2.6, 3, 30, FC, [[-1.15, 0.4], [1.2, 0.36], [-0.75, 0.5], [0.8, 0.5]], { gap: 0.8, life: 1.5, speed: 0.3, size: 0.06 });
      };
    },
    sound(snd, t) {
      snd.gust(2.6, 0.12, t); snd.gust(3, 0.06, t + 2.4); snd.brass('F3', 1.6, t + 0.3); snd.brass('C4', 1.6, t + 0.3); snd.horn('F3', t + 0.3);
      ['F4', 'G4', 'A4', 'C5', 'F5'].forEach((n, i) => snd.flute(n, i === 4 ? 1.4 : 0.2, t + 1.5 + i * 0.2)); snd.gull(t + 1.2); snd.gull(t + 3.2);
      snd.play('sparkle', { gain: 0.2 }, t + 2.5); [2.6, 3.4, 4.2].forEach((d) => snd.play('pop', { gain: 0.16, f: 360 }, t + d));
    },
  };

  // ---- 9. The Clocktower: the hours appear one by one, the hands run round to twelve, and the great clock strikes.
  SHOWS.clock = {
    bg: [[0, '#c88a3a'], [0.4, '#4a2a1a'], [1, '#080402']], ink: ['#fff4d0', '#f0a83a'], accent: '#ffcf70', line: 'The great clock strikes for you.',
    make(em) {
      const ry = rays(em, 12, 0.3, 1.8, '#ffd890', 0.3, 0.35), halo = glow(em, 0.95, '#ffb050', 0.5);
      const gear = (x, y, r, n, c1, c2) => {
        const g = grp(em, x, y), p = [], w = TAU / n;
        for (let k = 0; k < n; k++) { const b = k * w; [[0.08, 0.84], [0.24, 1], [0.6, 1], [0.76, 0.84]].forEach(([f, rr]) => p.push([cos(b + f * w) * r * rr, sin(b + f * w) * r * rr])); }
        fill(g, p, c1, c2, 1.05); fill(g, circ(0, 0, r * 0.62, 28), '#2a1608', '#120904', 1);
        for (let k = 0; k < 4; k++) { const sp = rect(g, -r * 0.07, -r * 0.7, r * 0.07, r * 0.7, c1, c2, 0.95); sp.rotation.z = k * Math.PI / 4; }
        fill(g, circ(0, 0, r * 0.2, 16), c1, c2, 1.15); g.n = n; return g;
      };
      const gears = [gear(-0.44, 0.2, 0.3, 14, '#e8a850', '#7a4a1a'), gear(0.46, 0.14, 0.26, 12, '#d89a4a', '#6a3a16'), gear(0.14, -0.36, 0.24, 11, '#c88a44', '#5a3012'), gear(-0.36, -0.3, 0.2, 9, '#f0b860', '#8a5a20')];
      const face = grp(em, 0, 0);
      fill(face, circ(0, 0, 0.46, 64), '#fff0a8', '#a86a14', 1.3); fill(face, circ(0, 0, 0.415, 64), '#7a4a14', '#3a2008', 1); fill(face, circ(0, 0, 0.4, 64), '#fffaf0', '#e4c68c', 1.02);
      fill(face, circ(0, 0, 0.14, 40), '#f4e0b0', '#dcc080', 1.0);
      const ticks = Array.from({ length: 12 }, (_, i) => { const k = i + 1, g = grp(face), big = k % 3 === 0; g.rotation.z = -k * TAU / 12; fill(g, big ? [[-0.016, 0.28], [0.016, 0.28], [0.024, 0.375], [-0.024, 0.375]] : [[-0.008, 0.31], [0.008, 0.31], [0.008, 0.375], [-0.008, 0.375]], big ? '#7a2a1a' : '#4a2a14', '#2a1408', 1); return g; });
      const hour = grp(face), minute = grp(face), second = grp(face);
      fill(hour, [[-0.022, -0.04], [0.022, -0.04], [0.03, 0.12], [0, 0.22], [-0.03, 0.12]], '#4a2a14', '#1a0c04', 1); fill(minute, [[-0.014, -0.05], [0.014, -0.05], [0.018, 0.2], [0, 0.34], [-0.018, 0.2]], '#3a2010', '#1a0c04', 1);
      rect(second, -0.004, -0.07, 0.004, 0.36, '#e03a2a', '#a0201a', 1.1); fill(face, circ(0, 0, 0.032, 20), '#fff0a8', '#b87818', 1.4);
      const flash = glow(em, 0.9, '#fff4d0', 2.2), shock = put(em, new THREE.RingGeometry(0.93, 1, 72), mat(Object.assign({ color: col('#fff0c0', 1.8) }, ADD)));
      const fw = swarm(em, 120, SPARK), FC = cols(['#ffd070', '#fff4d0', '#ff9a50'], 1.8), gl = swarm(em, 12, SPARK), W2 = col('#fff8e0', 1.8);
      return (u) => {
        ry.rotation.z = u * 0.05; ry.material.opacity = seg(u, 2.3, 3.0); halo.scale.setScalar(halo.r * (1 + 0.05 * sin(u * 1.5)));
        gears.forEach((g, i) => { const e = pop(g, u, i * 0.1, 0.55 + i * 0.1); g.rotation.z = (i % 2 ? -1 : 1) * (u * 0.5 + 9 * (1 - seg(u, 0, 2.3, E.out))) * 14 / g.n; g.scale.setScalar(max(1e-4, e)); });
        pop(face, u, 0.15, 0.75);
        ticks.forEach((g, i) => { g.visible = u > 0.75 + i * 0.07; g.scale.setScalar(1 + 0.35 * bump(u, 0.75 + i * 0.07, 0.25)); });
        const e = seg(u, 1.1, 2.3, E.inOut); minute.rotation.z = TAU * 3 * (1 - e) + 0.9 * (1 - e); hour.rotation.z = TAU * 0.33 * (1 - e);
        const sec = max(0, u - 2.6), tk = Math.floor(sec); second.visible = u > 2.6; second.rotation.z = -(tk + E.outBack(min(1, (sec - tk) * 6))) * TAU / 60;
        const b = bump(u, 2.3, 0.7); flash.scale.setScalar(flash.r * (0.3 + 2.4 * b)); flash.material.opacity = min(1, b * 3); flash.visible = b > 0;
        const sa = seg(u, 2.3, 3.3, E.out); shock.scale.setScalar(0.4 + sa * 1.4); shock.material.opacity = u > 2.3 ? (1 - sa) * (1 - sa) : 0;
        fireworks(fw, u - 2.3, 1, 120, FC, [[0, 0]], { life: 1.5, speed: 0.95, size: 0.08, once: true });
        for (let i = 0; i < 12; i++) { const a = Math.PI / 2 - (i + 1) * TAU / 12; gl.put(i, cos(a) * 0.44, sin(a) * 0.44, 0.14, W2, u > 2.6 ? Math.pow(max(0, sin((u - 2.6) * 1.2 - i * TAU / 12)), 12) * 1.4 : 0, 0.4); }
        gl.done();
      };
    },
    sound(snd, t) {
      for (let i = 0; i < 12; i++) snd.play('tick', { gain: 0.3 + 0.02 * i }, t + 0.75 + i * 0.07);
      snd.play('riser', { gain: 0.2, dur: 1.2 }, t + 1.1); for (let i = 0; i < 9; i++) snd.play('tock', { gain: 0.18, f: 600 + i * 40 }, t + 1.15 + i * 0.13);
      [2.3, 3.2, 4.1].forEach((d, i) => { snd.bellv('Bb2', 2.6, t + d); snd.bellv('Bb3', 2.2, t + d); snd.chime('F4', 0.08 - 0.02 * i, t + d); }); snd.play('stamp', { gain: 0.34 }, t + 2.3);
      for (let i = 0; i < 4; i++) snd.play('tick', { gain: 0.16 }, t + 3.6 + i);
    },
  };

  // ---- 10. The Storm Peak: lightning over the mountain, then the clouds part and the sun comes through.
  SHOWS.storm = {
    bg: [[0, '#3a4a6a'], [0.5, '#141a2e'], [1, '#03040a']], ink: ['#fffbe6', '#ffd070'], accent: '#ffe08a', line: 'You climbed above the storm.',
    make(em) {
      const clear = backdrop([[0, '#fff2b4'], [0.26, '#f4a850'], [0.66, '#3a5a9a'], [1, '#0a1030']]);
      const sun = grp(em, 0, 0.27), ry = rays(sun, 22, 0.1, 1.9, '#ffe8a0', 0.34, 0.55), sg = glow(sun, 0.75, '#fff4c0', 1.3); fill(sun, circ(0, 0, 0.17, 40), '#ffffff', '#ffe070', 1.9);
      const cl = (x, y, s, top, bot) => { const g = grp(em, x, y); [[0, 0, 0.16], [-0.2, -0.03, 0.13], [0.2, -0.04, 0.14], [0.08, 0.08, 0.12], [-0.1, 0.07, 0.12], [0.36, -0.06, 0.09], [-0.36, -0.06, 0.09], [0, -0.07, 0.15]].forEach(([cx, cy, r]) => fill(g, circ(cx, cy, r, 22), top, bot, 1)); g.scale.setScalar(s); g.x0 = x; g.y0 = y; return g; };
      const back = [cl(-0.5, 0.5, 1.7, '#566080', '#161a2a'), cl(0.6, 0.52, 1.8, '#4c5674', '#141826')];
      const peak = fill(em, [[-0.86, -0.62], [-0.5, -0.24], [-0.36, -0.3], [-0.14, 0.08], [0, 0.3], [0.1, 0.12], [0.24, 0.0], [0.4, -0.24], [0.54, -0.32], [0.86, -0.62]], '#7a8ab0', '#05070e', 1);
      const cap = fill(em, [[-0.095, 0.155], [0, 0.3], [0.08, 0.15], [0.04, 0.09], [0, 0.15], [-0.045, 0.07]], '#ffffff', '#c8d8f4', 1.15);
      const lightSide = fill(em, [[0, 0.3], [0.1, 0.12], [0.24, 0.0], [0.4, -0.24], [0.12, -0.3], [0.03, 0.0]], '#ffd890', '#ff9a50', 0.55, ADD);
      const bolts = [[-0.42, 0.3, 0.25, 3], [0.5, 0.36, 0.8, 5], [0.04, 0.02, 1.35, 7]].map(([x1, y1, t0, sd]) => {
        const p = []; let x = x1 + (H(sd, 1) - 0.5) * 0.5; for (let i = 0; i <= 9; i++) { const f = i / 9; p.push([K.lerp(x, x1, f) + (i && i < 9 ? (H(sd, i + 2) - 0.5) * 0.16 : 0), K.lerp(0.62, y1, f)]); }
        return { core: stroke(em, p, 0.016, '#ffffff', 4, ADD), halo: stroke(em, p, 0.06, '#8aa8ff', 1.2, ADD), g: glow(em, 0.4, '#bcd0ff', 2), t0, end: p[9] };
      });
      const front = [cl(-0.78, 0.36, 1.5, '#687496', '#1a1e30'), cl(0.8, 0.4, 1.6, '#5e6a8c', '#181c2c'), cl(0, 0.52, 1.9, '#727ea0', '#1c2034')];
      const fair = [cl(-1.25, -0.08, 0.9, '#ffffff', '#ffc890'), cl(1.3, 0.02, 1.0, '#ffffff', '#ffc890')];
      const rain = swarm(em, 90, DOT), RC = col('#bcd0ff', 0.9), gold = swarm(em, 40, SPARK), GC = col('#ffe8a0', 1.6);
      const white = put(em, QUAD, mat(Object.assign({ color: col('#bcd0ff', 1) }, ADD))); white.scale.set(AX * 2.2, 3, 1);
      return (u) => {
        const br = seg(u, 1.9, 3.0, E.inOut); clear.material.opacity = br;
        sun.visible = u > 1.9; sun.scale.setScalar(max(1e-4, E.outBack(seg(u, 1.9, 2.8), 1.2))); ry.rotation.z = u * 0.06; sg.scale.setScalar(sg.r * (1 + 0.06 * sin(u * 1.6)));
        let fl = 0;
        bolts.forEach((b) => { const a = u - b.t0, on = a > 0 && a < 0.26 && (a < 0.07 || (a > 0.11 && a < 0.17) || (a > 0.2 && a < 0.23)); b.core.visible = b.halo.visible = b.g.visible = on; b.g.position.set(b.end[0], b.end[1], 0); if (on) fl = 1; if (a > 0 && a < 0.5) fl = max(fl, 0.35 * (1 - a / 0.5)); });
        white.material.opacity = 0.45 * fl; white.visible = fl > 0;
        peak.material.color.setScalar(0.45 + 0.55 * br + 0.5 * fl); cap.material.color.setScalar(0.55 + 0.45 * br + 0.5 * fl); lightSide.material.opacity = br * 0.3;
        const dn = E.out(seg(u, 0, 0.5));
        back.forEach((g, i) => { g.position.set(g.x0 + (i ? 1 : -1) * 2.9 * br + 0.03 * sin(u * 0.4 + i), g.y0 + 0.9 * (1 - dn), 0); });
        front.forEach((g, i) => { g.position.set(g.x0 + (i === 0 ? -1 : i === 1 ? 1 : (g.x0 < 0 ? -1 : 1)) * 3.1 * E.inOut(seg(u, 1.8 + 0.12 * i, 3.1 + 0.12 * i)) + 0.04 * sin(u * 0.5 + i * 2), g.y0 + (i === 2 ? 1.3 * E.in(seg(u, 1.8, 2.9)) : 0) + 0.9 * (1 - dn), 0); });
        fair.forEach((g, i) => { g.position.x = g.x0 + (i ? 1 : -1) * 1.4 * (1 - E.out(seg(u, 2.2, 3.6))) + 0.05 * sin(u * 0.3 + i); });
        const wet = 1 - seg(u, 1.8, 2.6);
        for (let i = 0; i < 90; i++) { const a = (u * (1.5 + H(i, 1)) + H(i, 2)) % 1; rain.put(i, (H(i, 3) - 0.5) * (FW + 0.4) - a * 0.3 + 0.15, 0.65 - a * 1.3, 0.012, RC, wet * seg(u, 0, 0.3) * 0.8, -0.23, 0.11); }
        rain.done();
        for (let i = 0; i < 40; i++) { const a = (u * (0.07 + 0.07 * H(i, 4)) + H(i, 5)) % 1; gold.put(i, (H(i, 6) - 0.5) * FW, 0.6 - a * 1.2, 0.07 + 0.06 * H(i, 7), GC, br * min(1, a * 6, (1 - a) * 4) * Math.pow(max(0, sin(u * 2 + i * 1.7)), 2), u * 0.5 + i); }
        gold.done();
      };
    },
    sound(snd, t) {
      snd.gust(2.4, 0.16, t - 0.2); [0.25, 0.8, 1.35].forEach((d, i) => { snd.thunder(t + d + 0.05, 0.8 + 0.2 * i); snd.play('slap', { gain: 0.3 }, t + d); });
      ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6'].forEach((n, i) => snd.harp(n, 0.6, t + 1.95 + i * 0.1)); ['D5', 'F#5', 'A5'].forEach((n) => snd.glass(n, 1.6, t + 2.7));
      snd.brass('D4', 1.6, t + 2.7); snd.brass('A4', 1.6, t + 2.7); snd.play('sparkle', { gain: 0.24 }, t + 2.8); snd.bird(t + 3.5);
    },
  };

  // ---- 11. The Dragon's Roost: the dragon swoops in and flies a ring of fire, then keeps circling over it.
  SHOWS.dragon = {
    bg: [[0, '#ff9a3a'], [0.32, '#9a2a1a'], [1, '#120308']], ink: ['#fff4d0', '#ffa030'], accent: '#ff9a4a', line: 'The dragon flies at your side.',
    make(em) {
      const SCALE = K.canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w * 0.42, w * 0.36, 0, w / 2, w / 2, w * 0.48); g.addColorStop(0, '#ff9a6a'); g.addColorStop(0.55, '#d8301e'); g.addColorStop(0.9, '#6a0c14'); g.addColorStop(1, 'rgba(60,8,16,0)'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, w / 2, w * 0.48, 0, TAU); c.fill(); });
      const SPIKE = K.canvasTex(64, 64, (c, w) => { const g = c.createLinearGradient(0, w, 0, 0); g.addColorStop(0, '#c87a1a'); g.addColorStop(1, '#fff0a0'); c.fillStyle = g; c.beginPath(); c.moveTo(w * 0.2, w * 0.9); c.lineTo(w * 0.5, w * 0.05); c.lineTo(w * 0.8, w * 0.9); c.fill(); });
      const R0 = 0.37, OY = -0.06, TH0 = -0.25, NS = 34, DT = 0.036;
      const prog = (tt) => (tt < 2 ? 3.7 * tt - 0.575 * tt * tt : 5.1 + 1.4 * (tt - 2));
      const at = (tt) => { const th = TH0 + prog(max(0, tt)), r = R0 * E.out(seg(tt, 0, 0.9)) + 0.02 * sin(tt * 8) * seg(tt, 0.3, 0.9); return [cos(th) * r, sin(th) * r + OY, th, seg(tt, 0, 0.25)]; };
      const heat = glow(em, 0.8, '#ff6a1a', 0.75), flash = glow(em, 1.0, '#fff0c0', 2), NR = 240, ring = swarm(em, NR, DOT), embers = swarm(em, 44, DOT);
      const WT = [0.05, 0.42], F1 = [-0.1, 0.3], F2 = [-0.21, 0.15], WING = [[0.05, 0], ...bez([0.05, 0], [0.14, 0.2], WT, 10), ...bez(WT, [-0.01, 0.3], F1, 8), ...bez(F1, [-0.11, 0.2], F2, 8), ...bez(F2, [-0.13, 0.07], [-0.15, 0], 8)];
      const wings = [0, 1].map((i) => { const g = grp(em), k = i ? 0.7 : 1; fill(g, WING, i ? '#e87a2a' : '#ffc45a', i ? '#7a1a14' : '#c8341a', 1.1 * k); [WT, F1, F2].forEach((p) => stroke(g, [[0, 0.01], p], 0.011, i ? '#5a0c10' : '#8a1a14', 1)); return g; });
      const spikes = swarm(em, NS, SPIKE, { solid: true }), body = swarm(em, NS, SCALE, { solid: true });
      const head = grp(em);
      [[[-0.03, 0.045], [-0.17, 0.14], [-0.02, 0.085]], [[-0.05, 0.02], [-0.19, 0.06], [-0.03, 0.06]]].forEach((p) => fill(head, p, '#fff0a0', '#c87a1a', 1.2));
      fill(head, [[-0.08, -0.03], [0.12, -0.03], [0.1, -0.055], [-0.06, -0.06]], '#a81c18', '#5a0c10', 1);
      fill(head, [[-0.09, 0.065], [0.02, 0.07], [0.13, 0.03], [0.15, 0.0], [0.12, -0.02], [-0.09, -0.03]], '#ff7a4a', '#b8201a', 1.1);
      fill(head, circ(0.115, 0.022, 0.012, 8), '#3a0808', '#3a0808', 1); const eye = fill(head, circ(0.02, 0.03, 0.018, 12), '#ffffff', '#ffe040', 2.6);
      const breath = swarm(em, 26, DOT);
      const FIRE = [col('#fff4a0', 2.2), col('#ffb030', 1.8), col('#ff5a1a', 1.4), col('#c81a10', 1.0)], fire = (a) => _c2.copy(FIRE[min(2, Math.floor(a * 3))]).lerp(FIRE[min(3, Math.floor(a * 3) + 1)], (a * 3) % 1), _c2 = new THREE.Color(), BW = col('#ffffff', 1.05), EC = col('#ffb040', 1.6);
      return (u) => {
        const A = prog(u), done = seg(A, TAU, TAU + 0.6);
        heat.position.y = flash.position.y = OY; heat.scale.setScalar(heat.r * (0.5 + 0.5 * done) * (1 + 0.08 * sin(u * 3.1))); heat.material.opacity = 0.35 + 0.65 * done;
        for (let i = 0; i < NR; i++) {
          const th = i / NR * TAU, lit = seg(A - th, 0.12, 0.5), a = (u * (1.3 + 0.9 * H(i, 1)) + H(i, 2)) % 1, out = i % 3 === 0 ? -0.6 : 1, r = R0 + out * (a * 0.15 - 0.015) * (0.4 + H(i, 3)), w = th + TH0 + 0.035 * sin(u * 3 + i) - 0.12 * a;
          ring.put(i, cos(w) * r, sin(w) * r + OY, 0.1 * (1 - a) + 0.03, fire(a), lit * (1 - a) * 0.9);
        }
        ring.done();
        for (let i = 0; i < NS; i++) {
          const [x, y, th, born] = at(u - i * DT), f = i / (NS - 1), s = born * 0.125 * (1 - 0.86 * Math.pow(f, 1.4)) * (i < 3 ? 0.78 + 0.07 * i : 1);
          body.put(NS - 1 - i, x, y, s, BW, 1, th); spikes.put(i, x + cos(th) * s * 0.42, y + sin(th) * s * 0.42, i % 2 || i < 2 ? 0 : s * 0.62, BW, 1, th - Math.PI / 2, i % 2 || i < 2 ? 0 : s * 0.8);
        }
        body.done(); spikes.done();
        const [hx, hy, hth] = at(u + 0.03), tan = hth + Math.PI / 2; head.position.set(hx, hy, 0); head.rotation.z = tan + 0.12 * sin(u * 5); head.scale.setScalar(1.15 * seg(u, 0, 0.3)); eye.material.color.setScalar(0.8 + 0.2 * sin(u * 6));
        const [wx, wy, wth, wb] = at(u - 7 * DT), flap = 0.5 + 0.5 * sin(u * 8.5);
        wings.forEach((g, i) => { g.position.set(wx, wy, 0); g.rotation.z = wth + Math.PI / 2; g.scale.set(max(1e-4, wb) * 0.8, (i ? 0.5 : -0.8) * max(1e-4, wb) * (0.4 + 0.7 * flap), 1); });
        const roar = max(seg(u, 0.5, 0.9) * (1 - seg(u, 2.9, 3.6)), 0.3 * seg(u, 0.5, 0.9));
        for (let i = 0; i < 26; i++) { const a = (u * 3.2 + H(i, 4)) % 1, d = 0.16 + a * 0.36 * roar / 0.6 * 0.6, sp = (H(i, 5) - 0.5) * 0.22 * a; breath.put(i, hx + cos(tan) * d - sin(tan) * sp, hy + sin(tan) * d + cos(tan) * sp, 0.05 + 0.12 * a, fire(a), (1 - a) * roar); }
        breath.done();
        for (let i = 0; i < 44; i++) { const a = (u * (0.12 + 0.1 * H(i, 6)) + H(i, 7)) % 1, th = H(i, 8) * TAU; embers.put(i, cos(th) * R0 * (0.7 + 0.5 * H(i, 9)) + 0.06 * sin(u * 1.4 + i), sin(th) * R0 * 0.6 - 0.14 + a * 0.7, 0.035 * (1 - a) + 0.012, EC, done * (1 - a) * (0.5 + 0.5 * sin(u * 5 + i))); }
        embers.done();
        const b = bump(u, 2.85, 0.7); flash.scale.setScalar(flash.r * (0.2 + 1.6 * b)); flash.visible = b > 0; flash.material.opacity = min(1, b * 3);
      };
    },
    sound(snd, t) {
      snd.gust(1.6, 0.16, t - 0.1); snd.thunder(t + 0.25, 0.55); snd.gust(1.2, 0.1, t + 1.3); snd.gust(1.2, 0.08, t + 2.4);
      [['D3', 0.3, 0.5], ['A3', 0.8, 0.5], ['D4', 1.3, 0.5], ['F4', 1.8, 0.5], ['A4', 2.3, 0.5], ['D5', 2.85, 1.8]].forEach(([n, d, len]) => { snd.brass(n, len, t + d); snd.pluck(n, 0.5, 0.09, t + d); });
      snd.brass('F#4', 1.8, t + 2.85); snd.brass('A4', 1.8, t + 2.85); snd.play('stamp', { gain: 0.36 }, t + 2.85); snd.play('thud', { gain: 0.5, f: 90 }, t + 2.85); snd.play('sparkle', { gain: 0.2 }, t + 3.0);
    },
  };

  // ---- 12. The Star Observatory: twelve stars, one for every chapter climbed, join into a constellation round a new star.
  SHOWS.stars = {
    bg: [[0, '#3a2a8a'], [0.45, '#141048'], [1, '#02020c']], ink: ['#ffffff', '#ffe08a'], accent: '#c8baff', line: 'Every star in the realm is yours.',
    make(em) {
      const neb = [glow(em, 1.1, '#6a4aff', 0.35), glow(em, 0.9, '#2ac8d8', 0.25), glow(em, 0.8, '#ff5aa0', 0.2)]; neb[0].position.set(-0.5, 0.1, 0); neb[1].position.set(0.7, 0.25, 0); neb[2].position.set(0.2, -0.3, 0);
      const field = swarm(em, 120, SPARK), shoot = swarm(em, 3 * 9, DOT), R = 0.47, orb = grp(em, 0, -0.02);
      const P = Array.from({ length: 12 }, (_, k) => { const a = Math.PI / 2 - k * TAU / 12; return [cos(a) * R, sin(a) * R]; });
      const chords = P.map((p, k) => stroke(orb, [p, P[(k + 5) % 12]], 0.006, '#ffe8b0', 0.9, ADD));
      const circle = stroke(orb, arc(0, 0, R, Math.PI / 2, Math.PI / 2 - TAU, 96), 0.008, '#c8d8ff', 1.3, ADD);
      const CC = ['castle', 'tree', 'light', 'ice', 'falls', 'mine', 'towers', 'harbour', 'clock', 'storm', 'dragon', 'stars'].map((k) => col(SHOWS[k] ? SHOWS[k].accent : '#ffffff', 2.1));
      const halos = swarm(orb, 12, DOT), nodes = swarm(orb, 12, SPARK);
      const ry = rays(em, 20, 0.05, 1.3, '#ffe8a0', 0.4, 0.4), nova = glow(em, 0.5, '#fff4d0', 1.8), flash = glow(em, 1.1, '#ffffff', 2);
      const star = grp(em, 0, -0.02); fill(star, Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * TAU / 10, r = i % 2 ? 0.075 : 0.19; return [cos(a) * r, sin(a) * r]; }), '#ffffff', '#ffc040', 1.7);
      fill(star, Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * TAU / 10, r = i % 2 ? 0.035 : 0.09; return [cos(a) * r, sin(a) * r]; }), '#ffffff', '#fff0b0', 2.4);
      const FC = cols(['#ffffff', '#bcd0ff', '#ffe8c0', '#d8c0ff'], 1.2), SH = col('#eaf2ff', 2), on = (k) => 0.15 + k * 0.15;
      return (u) => {
        neb.forEach((g, i) => g.scale.setScalar(g.r * (1 + 0.08 * sin(u * 0.5 + i * 2))));
        for (let i = 0; i < 120; i++) field.put(i, (H(i, 1) - 0.5) * FW, -0.62 + H(i, 2) * 1.28, 0.03 + 0.07 * H(i, 3) * H(i, 3), FC[i % 4], seg(u, 0, 0.8) * (0.3 + 0.7 * Math.pow(abs(sin(u * (0.6 + H(i, 4)) + i)), 3)), 0.3);
        field.done();
        for (let j = 0; j < 3; j++) {
          const per = 3.4, k = Math.floor((u - 1 - j * 1.3) / per), a = ((u - 1 - j * 1.3) - k * per) / 0.9, x0 = (H(k, j) - 0.5) * 2.6, y0 = 0.5 + 0.1 * H(j, k), dx = (H(k, j + 3) < 0.5 ? -1 : 1) * 1.1, dy = -0.5;
          for (let i = 0; i < 9; i++) { const b = a - i * 0.03; shoot.put(j * 9 + i, x0 + dx * b, y0 + dy * b, 0.1 - 0.008 * i, SH, k >= 0 && b > 0 && b < 1 ? (1 - i / 9) * sin(b * Math.PI) : 0, Math.atan2(dy, dx), 0.03 - 0.002 * i); }
        }
        shoot.done();
        orb.rotation.z = -max(0, u - 3) * 0.035;
        circle.reveal(seg(u, on(0), on(12))); circle.material.opacity = 0.75;
        chords.forEach((c, k) => { c.reveal(seg(u, 2.05 + k * 0.07, 2.55 + k * 0.07, E.out)); c.material.opacity = 0.5 + 0.3 * sin(u * 1.1 + k); });
        P.forEach(([x, y], k) => { const e = E.outBack(seg(u, on(k), on(k) + 0.35)), tw = 0.8 + 0.2 * sin(u * 3 + k * 1.7) + 1.5 * bump(u, on(k), 0.45); nodes.put(k, x, y, 0.2 * e, CC[k], u > on(k) ? tw : 0, -orb.rotation.z + 0.2 * sin(u * 0.7 + k)); halos.put(k, x, y, 0.2 * e, CC[k], u > on(k) ? 0.55 * tw : 0); });
        nodes.done(); halos.done();
        const e = E.outElastic(seg(u, 2.9, 3.9)); star.visible = u > 2.9; star.scale.setScalar(max(1e-4, e * (1 + 0.04 * sin(u * 2.2)))); star.rotation.z = 0.06 * sin(u * 0.9);
        ry.visible = nova.visible = u > 2.9; ry.position.y = nova.position.y = flash.position.y = -0.02; ry.rotation.z = u * 0.08; ry.material.opacity = seg(u, 2.9, 3.6); nova.scale.setScalar(nova.r * (1 + 0.1 * sin(u * 2.6)));
        const b = bump(u, 2.9, 0.8); flash.scale.setScalar(flash.r * (0.2 + 1.8 * b)); flash.visible = b > 0; flash.material.opacity = min(1, b * 3);
      };
    },
    sound(snd, t) {
      ['Bb3', 'C4', 'D4', 'Eb4', 'F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'Eb5', 'F5'].forEach((n, i) => { snd.glass(n, 0.8, t + 0.15 + i * 0.15); snd.play('ding', { gain: 0.1 + 0.012 * i, f: n }, t + 0.15 + i * 0.15); });
      ['Bb3', 'F4', 'Bb4', 'D5', 'F5', 'Bb5'].forEach((n) => { snd.glass(n, 2.4, t + 2.9); snd.harp(n, 1.6, t + 2.9); }); snd.bellv('Bb2', 3, t + 2.9); snd.brass('Bb3', 2, t + 2.9); snd.brass('D4', 2, t + 2.9);
      snd.play('sparkle', { gain: 0.3 }, t + 3.0); snd.play('sparkle', { gain: 0.2 }, t + 3.8); ['F5', 'Bb5', 'D6', 'F6', 'Bb6'].forEach((n, i) => snd.glass(n, 0.8, t + 3.3 + i * 0.09));
    },
  };

  // ================================================================ the stage for this chapter
  const SHOW = SHOWS[CH.show || CH.scene] || SHOWS.castle;   // (the clay chapters keep the light show of the chapter they replaced)
  const bg = backdrop(SHOW.bg), ACC = col(SHOW.accent, 1.9);
  const em = grp(stage, 0, CY), show = SHOW.make(em); em.scale.setScalar(ES);
  // the eight answer cards turn to light and fly to the middle; where they meet, the picture ignites
  const comets = swarm(stage, 8 * 7, DOT), ignite = glow(stage, 1.0, SHOW.accent, 2.4), shock = put(stage, new THREE.RingGeometry(0.94, 1, 72), mat(Object.assign({ color: col(SHOW.accent, 1.8) }, ADD)));
  ignite.position.y = shock.position.y = CY;
  let starts = Array.from({ length: 8 }, (_, j) => [((j % 4) - 1.5) * 0.2, -0.55 - 0.08 * Math.floor(j / 4)]);
  function update(s, cam) {
    root.visible = s >= 0; if (s < 0) return;
    root.position.copy(cam.position); root.quaternion.copy(cam.quaternion);
    bg.material.opacity = seg(s, 0.3, 1.25, E.inOut);
    starts.forEach(([x0, y0], j) => {
      const t0 = j * 0.05, side = j % 2 ? 1 : -1;
      for (let i = 0; i < 7; i++) {
        const e = E.inOut(seg(s - i * 0.035, t0, t0 + 1.0)), w = sin(e * Math.PI), dx = -x0, dy = CY - y0, l = Math.hypot(dx, dy) || 1;
        comets.put(j * 7 + i, x0 + dx * e - dy / l * w * 0.3 * side, y0 + dy * e + dx / l * w * 0.3 * side, (i ? 0.07 : 0.13) * (1 - 0.1 * i), ACC, s > t0 && e < 1 ? (1 - i / 8) * min(1, (s - t0) * 6) : 0);
      }
    });
    comets.done();
    const u = s - IGN, b = bump(u, -0.08, 0.75), sa = seg(u, 0, 1.0, E.out);
    ignite.visible = b > 0; ignite.scale.setScalar(ignite.r * (0.15 + 1.7 * b)); ignite.material.opacity = min(1, b * 3);
    shock.visible = u > 0 && sa < 1; shock.scale.setScalar(0.1 + sa * 1.7); shock.material.opacity = (1 - sa) * (1 - sa);
    em.visible = u > 0; if (u > 0) show(u);
  }
  function launch(points) { if (points && points.length === 8) starts = points; }

  // the lettering under the picture: "Chapter N complete", the chapter's name, and its line
  let card = null, shine = null, mask = null;
  const spaced = (ctx, str, x, y, sp) => { const ws = [...str].map((c) => ctx.measureText(c).width + sp), w = ws.reduce((a, b) => a + b, 0) - sp; let cx = x - w / 2; ctx.textAlign = 'left'; [...str].forEach((c, i) => { ctx.fillText(c, cx, y); cx += ws[i]; }); ctx.textAlign = 'center'; return w; };
  function overlay(ctx, s, W, HH, sum = 0) {
    const u = s - IGN; if (s < 0 || u < 2.0) return;
    const a0 = seg(u, 2.0, 2.7), g = ctx.createLinearGradient(0, HH * 0.52, 0, HH);
    g.addColorStop(0, 'rgba(4,2,12,0)'); g.addColorStop(0.28, `rgba(4,2,12,${0.5 * a0})`); g.addColorStop(1, `rgba(4,2,12,${0.82 * a0})`); ctx.fillStyle = g; ctx.fillRect(0, HH * 0.52, W, HH * 0.48);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    // the small line, between two rules that open from the middle
    const e1 = seg(u, 2.3, 2.9, E.out);
    if (e1 > 0) {
      const y = HH * 0.604, px = HH * 0.027; ctx.globalAlpha = e1; ctx.font = `500 ${px}px ${FONT_CAPS}`; ctx.fillStyle = SHOW.accent;
      const w = spaced(ctx, `CHAPTER ${CH.n} COMPLETE`, W / 2, y, px * 0.32), len = HH * 0.2 * e1, x1 = W / 2 + w / 2 + px * 0.9, x0 = W / 2 - w / 2 - px * 0.9;
      ctx.strokeStyle = SHOW.accent; ctx.lineWidth = max(1, HH * 0.002);
      [[x0, -1], [x1, 1]].forEach(([x, d]) => { const lg = ctx.createLinearGradient(x, 0, x + d * len, 0); lg.addColorStop(0, SHOW.accent); lg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = lg; ctx.beginPath(); ctx.moveTo(x + d * px * 0.5, y); ctx.lineTo(x + d * len, y); ctx.stroke(); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-px * 0.16, -px * 0.16, px * 0.32, px * 0.32); ctx.restore(); });
    }
    // the chapter's name, in gold, with a light that passes over it
    const e2 = seg(u, 2.6, 3.3, E.outQuint);
    if (e2 > 0) {
      const ch = Math.ceil(HH * 0.15);
      if (!card || card.width !== W || card.height !== ch) {
        card = document.createElement('canvas'); card.width = W; card.height = ch; shine = document.createElement('canvas'); shine.width = W; shine.height = ch;
        const c = card.getContext('2d'); let px = HH * 0.082; c.font = `700 ${px}px ${FONT_TITLE}`; const tw = c.measureText(CH.title).width; if (tw > W * 0.88) { px *= W * 0.88 / tw; c.font = `700 ${px}px ${FONT_TITLE}`; }
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.shadowColor = SHOW.accent; c.shadowBlur = px * 0.5; c.strokeStyle = 'rgba(16,6,34,0.9)'; c.lineWidth = px * 0.14; c.strokeText(CH.title, W / 2, ch / 2);
        c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = px * 0.12; c.shadowOffsetY = px * 0.05; c.strokeText(CH.title, W / 2, ch / 2); c.shadowColor = 'transparent';
        const tg = c.createLinearGradient(0, ch / 2 - px * 0.45, 0, ch / 2 + px * 0.45); tg.addColorStop(0, SHOW.ink[0]); tg.addColorStop(0.55, SHOW.ink[0]); tg.addColorStop(1, SHOW.ink[1]); c.fillStyle = tg; c.fillText(CH.title, W / 2, ch / 2);
        card.tw = min(tw, W * 0.88);
        mask = document.createElement('canvas'); mask.width = W; mask.height = ch; const mc = mask.getContext('2d'); mc.font = c.font; mc.textAlign = 'center'; mc.textBaseline = 'middle'; mc.fillStyle = '#fff'; mc.fillText(CH.title, W / 2, ch / 2);
      }
      const y = HH * 0.678, sc = 1 + 0.1 * (1 - e2);
      ctx.save(); ctx.globalAlpha = e2; ctx.translate(W / 2, y); ctx.scale(sc, sc); ctx.drawImage(card, -W / 2, -ch / 2);
      const p = ((u - 2.9) % 5.5) / 1.1;
      if (p > 0 && p < 1) {
        const c = shine.getContext('2d'), x = W / 2 - card.tw * 0.7 + card.tw * 1.4 * p, bw = HH * 0.09;
        c.globalCompositeOperation = 'copy'; c.drawImage(mask, 0, 0); c.globalCompositeOperation = 'source-in';
        const sg = c.createLinearGradient(x - bw, 0, x + bw, bw * 0.6); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.75)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(0, 0, W, ch);
        ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(shine, -W / 2, -ch / 2); ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    }
    const e3 = seg(u, 3.1, 3.7, E.out) * (1 - sum);
    if (e3 > 0) { ctx.globalAlpha = e3; ctx.font = `500 ${HH * 0.034}px ${FONT_TEXT}`; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = HH * 0.01; ctx.fillStyle = '#f6efff'; ctx.fillText(SHOW.line, W / 2, HH * (0.762 + 0.012 * (1 - e3))); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; }
    ctx.globalAlpha = 1;
  }
  return { update, overlay, launch, IGN, sound: (snd, t) => SHOW.sound && SHOW.sound(snd, t), accent: SHOW.accent };
}
