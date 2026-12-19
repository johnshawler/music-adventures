// ================================================================ the Fingering Trainer's instruments
// Each chart is a picture of the instrument itself, resting straight on the stone beside the staff, with nothing behind it: its body in metal or wood, with a gem set in every key,
// valve, slide position or spot the player touches. CHARTS[family] gives { gems, art, heads, ... }: a gem's x, y is
// the middle of its key and lx, ly the middle of its label (both from the chart's centre; it has 1.66 by 1.84 of room), z its height on the body, and dn how it
// moves when pressed. art(b) draws the parts that do not move, with b's shapes (below). Which gems a note needs is in realm-play.js.
function makeCharts(THREE) {
  const mat = (color, metal, rough) => new THREE.MeshStandardMaterial({ color, metalness: CLAYED ? 0 : metal, roughness: CLAYED ? 0.62 : rough });
  const MATS = { brass: mat('#dba548', 0.72, 0.34), bright: mat('#ffe0a0', 0.65, 0.28), silver: mat(CLAYED ? '#9aa6bd' : '#e4e8f0', 0.6, 0.3), ebony: mat('#262027', 0.1, 0.4), rosewood: mat('#5e3a26', 0, 0.6), maple: mat('#b98a56', 0, 0.6), ivory: mat('#f1e8d6', 0, 0.45), hollow: mat('#2a1a10', 0, 0.8) };

  // many small parts joined into one shape for each material, so a detailed instrument costs the picture only a few draws
  function join(list) {
    const gs = list.map((g) => (g.index ? g.toNonIndexed() : g)), n = gs.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * size); let o = 0; gs.forEach((g) => { const s = g.attributes[name]; if (s) a.set(s.array, o); o += g.attributes.position.count * size; }); out.setAttribute(name, new THREE.BufferAttribute(a, size)); }
    return out;
  }
  const FLAT = 0.55;   // how round a tube stands from the stone (1: a full circle)
  function builder() {
    const parts = {}, put = (m, g) => { (parts[m] = parts[m] || []).push(g); return g; };
    const b = {
      // a turned body standing upright at x: pts [radius, y] from the bottom up
      turned: (m, pts, x = 0, z = 0.04, seg = 24) => { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg); g.scale(1, 1, FLAT); g.translate(x, 0, z); return put(m, g); },
      // a bent tube through pts [x, y]
      tube: (m, pts, r, z = 0.04, seg = 40) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], 0))), seg, r, 12); g.scale(1, 1, FLAT); g.translate(0, 0, z); return put(m, g); },
      rod: (m, x0, y0, x1, y1, r = 0.018, z = 0.06) => { const L = Math.hypot(x1 - x0, y1 - y0), g = new THREE.CylinderGeometry(r, r, L, 8); g.rotateZ(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2); g.translate((x0 + x1) / 2, (y0 + y1) / 2, z); return put(m, g); },
      disc: (m, x, y, r, z = 0.06, h = 0.03, seg = 20, r1 = r) => { const g = new THREE.CylinderGeometry(r1, r, h, seg); g.rotateX(Math.PI / 2); g.translate(x, y, z); return put(m, g); },
      ring: (m, x, y, r, t = 0.016, z = 0.07) => { const g = new THREE.TorusGeometry(r, t, 6, 24); g.translate(x, y, z); return put(m, g); },
      // a flat board: its outline as [x, y] points
      board: (m, pts, h = 0.04, z = 0.025) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))), { depth: h, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, z); return put(m, g); },
      bar: (m, x, y, w, h, d = 0.03, z = 0.05) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return put(m, g); },
      collar: (m, x, y, r, h = 0.05, z = 0.04) => b.turned(m, [[r * 0.94, y - h / 2], [r, y - h / 4], [r, y + h / 4], [r * 0.94, y + h / 2]], x, z),
      done: () => Object.entries(parts).map(([m, list]) => [join(list), MATS[m]]),
    };
    return b;
  }

  // ---- woodwinds: the body upright, the six finger keys down its front, the thumb and little-finger keys beside it
  const COL = [0.62, 0.37, 0.12, -0.16, -0.41, -0.66], FINGERS = ['L1', 'L2', 'L3', 'R1', 'R2', 'R3'], PRESS = [0, 0, -0.022];
  const stack = (bits, ys, x = 0) => bits.map((bit, k) => ({ bit, x, y: ys[k], r: 0.12, z: 0.125, hit: [0.36, 0.245], label: FINGERS[k], lx: x - 0.25, ly: ys[k], dn: PRESS }));
  // a side key, with where its arm meets the body. needs(bit) says whether the player has met a note that uses it. A left thumb key (the
  // flute's and clarinet's Thumb, the saxophones' Octave) is drawn from the first note that uses it; the others are drawn all together
  // from the first note that uses any one of them, so the student has to choose the right one
  const side = (bit, x, y, label, lx, ly, ax, ay) => ({ bit, x, y, r: 0.095, z: 0.095, label, lx, ly, dn: PRESS, arm: [ax, ay] });
  const THUMB = ['Thumb', 'Octave'], met = (needs, sides) => { const all = sides.some((g) => !THUMB.includes(g.label) && needs(g.bit)); return sides.filter((g) => all || needs(g.bit)); };
  // the arms from the side keys to the body, and the cups the keys sit in
  const arms = (b, m, gems) => gems.forEach((g) => { if (!g.arm) return; b.rod(m, g.x, g.y, g.arm[0], g.arm[1], 0.02, 0.06); b.disc(m, g.x, g.y, g.r * 1.12, 0.062, 0.03); });

  // ---- strings and frets: the distance from the nut to a note this many half steps up, on a string L long
  const up = (L, n) => L * (1 - Math.pow(2, -n / 12));
  // the neck they share: its four strings' places, the pegs' end above the nut, the fingerboard (a little wider as it goes) below
  const XS = [-0.195, 0.075, 0.345, 0.615], MID = 0.21;
  function neck(b, wood, NUT) {
    b.board('maple', [[MID - 0.5, NUT], [MID + 0.5, NUT], [MID + 0.56, 0.9], [MID - 0.56, 0.9]], 0.015, 0.02);
    const g = b.board(wood, [[MID - 0.57, -0.9], [MID + 0.57, -0.9], [MID + 0.5, NUT], [MID - 0.5, NUT]], 0.02, 0.025);
    b.bar('ivory', MID, NUT, 1.02, 0.045, 0.05, 0.06);
    return g;
  }

  return {
    MATS, builder, up,
    flute: (needs) => {
      const gems = [...stack([12, 11, 10, 9, 8, 7], COL), ...met(needs, [side(13, -0.48, 0.495, 'Thumb', -0.55, 0.32, -0.06, 0.495), side(1, 0.4, 0.04, 'G♯', 0.62, 0.04, 0.1, 0.04), side(6, 0.38, -0.78, 'E♭', 0.6, -0.78, 0.1, -0.72)])];
      return { multi: true, gems, art: (b) => {
        b.turned('silver', [[0.1, -0.92], [0.115, -0.91], [0.115, 0.91], [0.1, 0.92]]);
        b.collar('bright', 0, 0.9, 0.125, 0.04); b.collar('bright', 0, -0.905, 0.125, 0.03);   // the crown and the foot's rim
        for (const y of [0.8, -0.54]) b.collar('bright', 0, y, 0.135, 0.07);              // the joints: head, body and foot
        b.rod('silver', 0.145, 0.74, 0.145, -0.5, 0.017, 0.075); b.rod('silver', 0.145, -0.58, 0.145, -0.88, 0.017, 0.075);   // the key rods and their posts
        for (const y of [0.74, 0.245, -0.02, -0.285, -0.5, -0.58, -0.88]) b.disc('bright', 0.145, y, 0.028, 0.085, 0.03, 10);
        COL.forEach((y) => { b.disc('silver', 0, y, 0.135, 0.095, 0.035, 24); b.rod('silver', 0, y, 0.145, y, 0.022, 0.085); });
        b.disc('silver', 0, -0.86, 0.085, 0.09, 0.03);                                   // a foot key
        arms(b, 'silver', gems);
      } };
    },
    clarinet: (needs) => {
      const gems = [...stack([4, 6, 7, 13, 17, 18], COL), ...met(needs, [side(3, -0.48, 0.83, 'Reg', -0.7, 0.83, -0.08, 0.76), side(5, -0.48, 0.495, 'Thumb', -0.55, 0.32, -0.1, 0.495), side(1, 0.36, 0.83, 'A', 0.54, 0.83, 0.1, 0.78), side(2, 0.36, 0.56, 'G♯', 0.58, 0.56, 0.13, 0.5),
        side(15, -0.5, -0.02, 'L pinky', -0.57, -0.205, -0.12, -0.02), side(22, 0.4, -0.54, 'R pinky', 0.54, -0.72, 0.13, -0.54)])];
      return { multi: true, gems, art: (b) => {
        b.turned('ebony', [[0.2, -0.92], [0.235, -0.915], [0.21, -0.88], [0.165, -0.82], [0.14, -0.75], [0.13, -0.6], [0.13, 0.91], [0.11, 0.92]]);
        b.collar('silver', 0, -0.905, 0.24, 0.03); b.collar('silver', 0, -0.79, 0.16, 0.045);                // the bell's rim and the joints' rings
        for (const y of [0.9, 0.745, -0.045, 0.005]) b.collar('silver', 0, y, 0.142, 0.035);
        COL.forEach((y) => { b.disc('hollow', 0, y, 0.115, 0.1, 0.03, 24); b.ring('silver', 0, y, 0.13, 0.017, 0.108); });   // ringed tone holes
        b.rod('silver', 0.155, 0.7, 0.155, 0.06, 0.016, 0.075); b.rod('silver', 0.155, -0.08, 0.155, -0.7, 0.016, 0.075);
        for (const y of [0.7, 0.245, 0.06, -0.08, -0.285, -0.7]) b.disc('silver', 0.155, y, 0.026, 0.08, 0.03, 10);
        arms(b, 'silver', gems);
      } };
    },
    sax: (needs) => {
      const X = -0.1, ys = [0.72, 0.475, 0.23, -0.05, -0.295, -0.54];
      const gems = [...stack([21, 20, 19, 18, 17, 16], ys, X), ...met(needs, [side(3, -0.6, 0.5975, 'Octave', -0.6, 0.365, X - 0.06, 0.5975), side(12, -0.34, -0.77, 'Low C', -0.62, -0.77, X - 0.02, -0.7), side(4, 0.2, 0.74, 'Palm D', 0.54, 0.74, X + 0.05, 0.74)])];
      return { multi: true, gems, art: (b) => {
        // the body, the bow under it, and the bell turned up beside it
        b.turned('brass', [[0.12, -0.56], [0.118, -0.3], [0.095, 0.9], [0.08, 0.92]], X);
        b.tube('brass', [[X, -0.5], [X + 0.015, -0.64], [X + 0.12, -0.765], [X + 0.29, -0.79], [X + 0.46, -0.735], [X + 0.545, -0.6], [X + 0.56, -0.44]], 0.122);
        b.turned('brass', [[0.122, -0.46], [0.13, -0.3], [0.15, -0.1], [0.18, 0.08], [0.23, 0.24], [0.29, 0.34], [0.3, 0.36], [0.27, 0.36]], X + 0.56);
        { const g = b.disc('hollow', 0, 0, 0.27, 0, 0.012, 28); g.scale(1, 0.2, 1); g.translate(X + 0.56, 0.36, 0.2); }          // the mouth of the bell
        b.collar('bright', X, -0.5, 0.135, 0.05); b.collar('bright', X + 0.56, -0.42, 0.137, 0.05); b.collar('bright', X, 0.885, 0.115, 0.04);
        b.rod('bright', X + 0.145, 0.62, X + 0.145, -0.44, 0.016, 0.075);
        for (const y of [0.62, 0.35, 0.09, -0.17, -0.44]) b.disc('bright', X + 0.145, y, 0.026, 0.08, 0.03, 10);
        ys.forEach((y) => b.disc('bright', X, y, 0.138, 0.095, 0.035, 24, 0.128));
        for (const [x, y, r] of [[X + 0.56, -0.24, 0.085], [X + 0.56, -0.02, 0.095], [X + 0.29, -0.79, 0.075]]) { b.disc('bright', x, y, r, 0.135, 0.03); b.disc('brass', x, y, r * 0.55, 0.155, 0.02); }   // the big pads of the bell and bow
        arms(b, 'bright', gems);
      } };
    },

    // ---- brass: pistons (a gem on each button; it goes down when pressed), the horns' rotary levers, the trombone's slide
    pistons: () => {
      const xs = [-0.42, 0, 0.42], DN = [0, -0.16, 0];
      return { multi: true, note: 'No gems lit means open.', gems: xs.map((x, k) => ({ bit: k + 1, x, y: 0.6, r: 0.17, z: 0.11, hit: [0.41, 0.6], label: String(k + 1), lx: x, ly: -0.16, lh: 0.2, lz: 0.15, dn: DN, stem: 0.42 })), art: (b) => {
        // the tubing behind: the leadpipe round the tuning slide, and the valve slides between the casings
        b.tube('brass', [[0, 0.02], [-0.5, 0.02], [-0.67, -0.02], [-0.75, -0.14], [-0.75, -0.34], [-0.67, -0.46], [-0.5, -0.5], [0, -0.5], [0.5, -0.5], [0.67, -0.46], [0.75, -0.34], [0.75, -0.14], [0.67, -0.02], [0.5, 0.02], [0, 0.02]], 0.055, 0.04, 110);
        b.rod('bright', -0.6, 0.02, -0.6, -0.5, 0.022, 0.05); b.rod('bright', 0.6, 0.02, 0.6, -0.5, 0.022, 0.05);
        xs.forEach((x) => {
          b.turned('brass', [[0.15, -0.66], [0.15, 0.2]], x, 0.06);
          b.turned('bright', [[0.04, -0.8], [0.05, -0.76], [0.12, -0.73], [0.168, -0.71], [0.168, -0.62], [0.15, -0.61]], x, 0.06);   // the bottom cap
          b.turned('bright', [[0.15, 0.17], [0.168, 0.18], [0.168, 0.27], [0.12, 0.3], [0.05, 0.32]], x, 0.06);                         // the top cap
          b.collar('bright', x, 0.02, 0.157, 0.035, 0.06); b.collar('bright', x, -0.5, 0.157, 0.035, 0.06);
        });
      } };
    },
    rotary: (trigger) => {
      const xs = trigger ? [-0.18, 0.19, 0.56] : [-0.4, 0, 0.4], DN = [0, -0.03, -0.03];
      const gems = [...(trigger ? [{ bit: 4, x: -0.6, y: 0.02, r: 0.15, z: 0.1, label: 'Trigger', lx: -0.56, ly: 0.25, dn: [0.04, 0, -0.02] }] : []), ...xs.map((x, k) => ({ bit: k + 1, x, y: 0.56, r: 0.16, z: 0.11, hit: [0.37, 0.5], label: String(k + 1), lx: x, ly: 0.28, lh: 0.14, dn: DN }))];
      return { multi: true, note: 'No gems lit means open.', gems, art: (b) => {
        // the coil behind, the lever bar, and a round rotor under each lever
        b.tube('brass', [[0.05, -0.16], [-0.35, -0.16], [-0.62, -0.26], [-0.72, -0.46], [-0.62, -0.66], [-0.35, -0.76], [0.05, -0.76], [0.42, -0.76], [0.66, -0.66], [0.74, -0.46], [0.66, -0.26], [0.42, -0.16], [0.05, -0.16]], 0.05, 0.035, 110);
        b.rod('bright', xs[0] - 0.2, 0.1, xs[2] + 0.18, 0.1, 0.03, 0.075);
        xs.forEach((x) => {
          const w = 0.075; b.board('bright', [[x - w * 0.55, -0.02], [x + w * 0.55, -0.02], [x + w * 0.55, 0.14], [x + 0.06, 0.2], [x + 0.06, 0.2], [x + 0.17, 0.42], [x + 0.17, 0.66], [x + 0.1, 0.75], [x - 0.1, 0.75], [x - 0.17, 0.66], [x - 0.17, 0.42], [x - 0.06, 0.2], [x - w * 0.55, 0.14]], 0.02, 0.045);
          b.rod('bright', x, 0, x, -0.46, 0.018, 0.1);
          b.disc('brass', x, -0.46, 0.185, 0.07, 0.06, 28); b.ring('bright', x, -0.46, 0.17, 0.018, 0.1); b.disc('bright', x, -0.46, 0.07, 0.115, 0.04); b.rod('bright', x - 0.12, -0.46, x + 0.12, -0.46, 0.02, 0.112);
        });
        if (trigger) b.tube('bright', [[-0.6, 0.02], [-0.45, -0.1], [-0.32, -0.38], [-0.32, -0.46]], 0.026, 0.07);
      } };
    },
    slide: () => {
      // seven positions, each a half step longer than the last, so the gaps widen as they do on the slide itself
      const y = (p) => 0.68 - 1.46 * (Math.pow(2, (p - 1) / 12) - 1) / (Math.SQRT2 - 1), X = -0.16;
      return { multi: false, gems: [1, 2, 3, 4, 5, 6, 7].map((p) => ({ val: 1 << p, x: X, y: y(p), r: 0.095, z: 0.06, hit: [0.9, 0.2], label: ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'][p - 1], lx: X + 0.52, ly: y(p) })),
        slide: { x: X, y0: y(1), parts: (b) => { b.rod('bright', -0.2, 0, 0.2, 0, 0.03, 0.05); for (const s of [-1, 1]) { b.collar('bright', s * 0.22, 0, 0.066, 0.13); } } }, art: (b) => {
          for (const s of [-1, 1]) { b.turned('silver', [[0.036, -0.2], [0.036, 0.92]], X + s * 0.22); b.turned('brass', [[0.047, -0.8], [0.047, 0.7]], X + s * 0.22); b.collar('bright', X + s * 0.22, 0.78, 0.066, 0.06); }
          b.tube('brass', [[X - 0.22, -0.78], [X - 0.19, -0.86], [X - 0.1, -0.885], [X + 0.1, -0.885], [X + 0.19, -0.86], [X + 0.22, -0.78]], 0.045);
          b.rod('bright', X - 0.2, 0.83, X + 0.2, 0.83, 0.026, 0.045);                  // the brace the left hand holds
          for (let p = 1; p <= 7; p++) b.rod('bright', X + 0.3, y(p), X + 0.35, y(p), 0.008, 0.04);
        } };
    },

    // ---- electric bass: the neck from the headstock down, frets where they fall, dots at the third and fifth; a gem just behind each
    // fret. The fifth is only on the G string, for C: on the others it sounds the next string's open note, which has its own gem.
    bass: () => {
      const L = 5.4, NUT = 0.47, fret = (f) => NUT - up(L, f), gy = (f) => (f ? fret(f) + 0.1 : 0.61);
      const spot = (s, f) => ({ val: s + 4 * f, x: XS[s - 1], y: gy(f), r: 0.095, z: 0.085, hit: [0.265, 0.235], label: s === 1 ? (f ? String(f) : 'Open') : '', lx: -0.57, ly: gy(f) });
      return { multi: false, heads: ['E', 'A', 'D', 'G'].map((s, k) => [s, XS[k]]),
        gems: [].concat(...[1, 2, 3, 4].map((s) => [0, 1, 2, 3, 4].map((f) => spot(s, f))), { ...spot(4, 5), label: '5' }), art: (b) => {
          neck(b, 'rosewood', NUT);
          for (let f = 1; f <= 5; f++) b.bar('silver', MID, fret(f), 0.99 + 0.02 * f, 0.022, 0.03, 0.062);
          for (const f of [3, 5]) b.disc('ivory', MID, fret(f) + 0.1, 0.04, 0.055, 0.02);
          XS.forEach((x, s) => b.rod('silver', x, 0.72, x, -0.9, 0.015 - 0.0025 * s, 0.082));
        } };
    },

    // ---- bells: one octave from C (midi number lo) of metal bars on rails, shorter as they rise, the black-key bars in a row above
    bells: (lo) => {
      const NAMES = ['C', '', 'D', '', 'E', 'F', '', 'G', '', 'A', '', 'B'], STEP = 0.215; let n = -1;
      const gems = NAMES.map((name, k) => { const sharp = !name; if (!sharp) n++; const x = (n - 3 + (sharp ? 0.5 : 0)) * STEP;
        return { val: lo + k, sharp, x, y: sharp ? 0.44 : -0.26, r: 0.08, z: 0.11, hit: [STEP * 0.97, 0.66], label: name, lx: x, ly: -0.76, lh: 0.14 }; });
      const len = (g) => (g.sharp ? 0.6 : 0.74) - 0.1 * (g.x / STEP + 3) / 6;
      return { multi: false, gems, art: (b) => {
        const e = 3.5 * STEP, rail = (y0, y1) => b.board('rosewood', [[-e, y0 - 0.03], [e, y1 - 0.03], [e, y1 + 0.03], [-e, y0 + 0.03]], 0.02, 0.025);
        rail(-0.51, -0.46); rail(-0.01, -0.06); rail(0.24, 0.27); rail(0.64, 0.61);
        gems.forEach((g) => { const h = len(g), bw = g.sharp ? 0.16 : 0.187; b.board('silver', [[g.x - bw / 2, g.y - h / 2], [g.x + bw / 2, g.y - h / 2], [g.x + bw / 2, g.y + h / 2], [g.x - bw / 2, g.y + h / 2]], 0.022, 0.058); for (const t of [-1, 1]) b.disc('brass', g.x, g.y + t * h * 0.34, 0.024, 0.1, 0.02, 10); });
      } };
    },

    // ---- violin, viola, cello and double bass: the dark fingerboard below the nut, four strings, and a spot for each finger
    board: (names, spots) => {
      const L = 3.9, NUT = 0.49, y = (off) => (off ? NUT - up(L, off) : 0.62), ys = spots.map(([off]) => y(off));
      const gap = (k) => Math.min(k ? ys[k - 1] - ys[k] : 9, k < ys.length - 1 ? ys[k] - ys[k + 1] : 9), r = Math.min(0.1, 0.47 * Math.min(...ys.map((_, k) => gap(k))));
      return { multi: false, heads: names.map((s, k) => [s, XS[k]]),
        gems: [].concat(...names.map((_, s) => spots.map(([off, label], k) => ({ s, off, x: XS[s], y: ys[k], r, z: 0.1, hit: [0.265, Math.min(0.26, gap(k) * 0.98)], label: s ? '' : label, lx: -0.58, ly: ys[k], lh: 0.11 })))), art: (b) => {
          neck(b, 'ebony', NUT);
          XS.forEach((x, s) => b.rod('silver', x, 0.72, x, -0.9, 0.014 - 0.0025 * s, 0.09));
        } };
    },
  };
}
