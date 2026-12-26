// ================================================================ Piano Adventures: the Practice and Perform islands
// Every lesson (src/piano-curriculum.js, from johnshawler/piano-quest) is played twice up the climb: on a Practice island the
// music waits for each right key (out of time, not scored), and on a Perform island it is played in time after a count-in,
// at the tempo chosen, and scored as in piano-quest: the share of notes played in time, less half a note for each stray key.
// pianoRig builds the props (realm-game.js), pianoPlay runs them (realm-play.js). Only the piano build plays them (PIANO).

// the props of games 10 (Practice) and 11 (Perform): a wide music stand that shows eight measures (two lines of four), and a keyboard from A3 to A5 that
// goes straight across the bottom of the picture, square to the camera like the bells (realm-play.js placeBells)
function pianoRig(E) {
  const { OCTA, GAMES, props, restLocal, add, group, box, glowing, staff, text, pickable, M, C, U, K, THREE, PY, DAIS, CINZEL_B } = E;
  const RP = {};
  if (!PIANO) return RP;
  const SW = 7.7, SH = 2.32, SX = 0.36, SY = PY - 0.02;   // the stand's panel, as wide as the picture allows beside the island dots
  const LOW = 57, HIGH = 81, WHITE = [0, 2, 4, 5, 7, 9, 11];
  [10, 11].forEach((gi) => {
    const g = props[gi], R = { gi };
    // the stand: two posts, a wooden frame and the parchment panel (all in R.stand, which pianoPlay keeps in front of the scenery)
    const sg = R.stand = group(g);
    for (const sx of [-1, 1]) add(sg, new THREE.CylinderGeometry(0.09, 0.12, SY, 7), M.wood, SX + sx * SW * 0.36, SY / 2, -0.2);
    add(sg, K.roundedBox(SW + 0.16, SH + 0.14, 0.1, 0.04, 2), M.woodDark, SX, SY, -0.07);
    add(sg, K.roundedBox(SW, SH, 0.04, 0.02, 2), M.parch, SX, SY, 0);
    R.face = group(sg, SX, SY, 0.022); R.music = group(R.face); R.titleG = group(sg, SX, SY + SH / 2 - 0.13, 0.03);
    R.x0 = -SW / 2 + 0.12; R.len = SW - 0.24; R.top = SH / 2 - 0.25; R.bottom = -SH / 2 + 0.04;   // where the two lines of music go
    // the playhead (Perform): a thin gold line that crosses the notes as they are due
    R.headM = glowing('#c89a3a', 1.2, { glow: '#ffd27a', to: '#ffe2a0', tint: 0.6 });
    R.playhead = add(R.face, box(0.035, 1, 0.01), R.headM, 0, 0, 0.004, { cast: false });
    pickable(add(sg, box(SW, SH, 0.08), M.hit, SX, SY, 0.05, { cast: false }), { kind: 'stand' });
    // the keyboard: its top edge at y = 0, white keys 0.5 wide
    const kb = group(g), keys = {}; let wx = 0;
    const whites = []; for (let m = LOW; m <= HIGH; m++) if (WHITE.includes(m % 12)) whites.push(m);
    const W = 0.5, WL = 0.84, BL = 0.51, BW = 0.3, width = whites.length * W;
    add(kb, K.roundedBox(width + 0.3, 0.12, 0.2, 0.04, 2), M.woodDark, 0, 0.0, -0.08, { cast: false });   // the case behind the keys
    add(kb, K.roundedBox(width + 0.3, 0.06, 0.06, 0.02, 1), M.gold, 0, -0.05, 0.03, { cast: false });
    for (let m = LOW; m <= HIGH; m++) {
      const white = WHITE.includes(m % 12);
      let x;
      if (white) { x = -width / 2 + W / 2 + wx * W; wx++; } else x = -width / 2 + wx * W;
      const k = group(kb, x, 0, white ? 0 : 0.1), mat = white ? glowing('#fbf8f1', 0.5, { rough: 0.35, tint: 1, rest: 0.3, restGlow: '#fff4e0' }) : glowing('#1b1a20', 0.12, { rough: 0.3, tint: 1 });
      const len = white ? WL : BL;
      add(k, K.roundedBox(white ? W - 0.035 : BW, len, white ? 0.16 : 0.2, white ? 0.03 : 0.04, 2), mat, 0, -0.1 - len / 2, 0, { cast: false });
      if (m === 60) add(k, new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14).rotateX(Math.PI / 2), M.ink, 0, -WL + 0.2, 0.09, { cast: false });   // Middle C's dot
      pickable(add(kb, box(white ? W : BW + 0.08, len, 0.1), M.hit, x, -0.1 - len / 2, white ? 0.12 : 0.24, { cast: false }), { kind: 'pkey', midi: m });
      keys[m] = { k, mat, white, x, down: 0, want: 0 };
    }
    // the count-off stones of Read Rhythms, standing on top of the piano: one for each beat, its gem lit as the beat is counted
    const STONE = new THREE.CylinderGeometry(0.23, 0.28, 0.52, 4); STONE.rotateY(Math.PI / 4);
    R.stones = [0, 1, 2, 3].map((n) => { const s = group(kb); s.scale.setScalar(0.56); add(s, STONE, M.stoneLight, 0, 0, 0, { cast: false }); text(s, String(n + 1), 0, 0, 0.195, { height: 0.3, face: CINZEL_B }); const m = glowing('#5a2a1c', 0.6, { rough: 0.3, tint: 0.95, facet: true }); add(s, OCTA, m, 0, 0.4, 0, { cast: false }).scale.set(0.1, 0.13, 0.1); s.userData.mat = m; s.visible = false; return s; });
    R.kb = kb; R.keys = keys; R.kbW = width + 0.3;
    kb.visible = false;
    restLocal[gi] = [3, PY + 1.65, 0.6];
    RP[gi] = R;
  });
  return RP;
}

function pianoPlay(E) {
  const { RP, G, S, THREE, K, C, M, U, st, say, snd, audio, now, heard, add, box, gly, clear, set, tintTo, glowing, inkLit, writeNote, group, staff, text, CINZEL, CINZEL_B, saved, persist } = E;
  const P = { lesson: () => null, frame: () => {}, setup: () => {}, press: () => {}, key: () => {}, buttons: () => [] };   // (all idle on the Band build)
  if (!PIANO) return P;
  const CUR = window.PA.Curriculum;
  const LESSONS = {}; CUR.WORLDS.forEach((w) => w.levels.forEach((l) => { LESSONS[l.id] = { l, w }; }));
  const hzOf = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const NAME = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const nameOf = (m) => NAME[m % 12] + (Math.floor(m / 12) - 1);
  const label = (e) => e.label + e.octave;
  const TEMPI = [['Slow', 56], ['Steady', 72], ['Quick', 92]];
  let tempo = TEMPI.findIndex((t) => t[1] === saved.pianoBpm); if (tempo < 0) tempo = 1;
  // a piano note: a struck string that fades (a triangle and a soft octave above it)
  function piano(m, dur = 0.8, gain = 0.2, t = now()) {
    const k = audio(); if (!k) return; const f = hzOf(m);
    k.tone(t, { f, type: 'triangle', dur: dur + 0.7, gain, a: 0.004, verb: 0.3, filter: 'lowpass', f2: 2600 });
    k.tone(t, { f: f * 2, type: 'sine', dur: dur * 0.5 + 0.2, gain: gain * 0.22, a: 0.003, verb: 0.3 });
  }
  // a question from the course (src/piano-link.js) as its lesson, read and laid out for the staff
  P.lesson = (q) => { const x = q && LESSONS[q.item_id]; if (!x) return null; const p = CUR.parseLevel(x.l); return Object.assign({ l: x.l, w: x.w }, p); };

  // ---------------------------------------------------------------- the music on the stand
  // Eight measures show at a time, on two lines of four, drawn as large as the stand allows. In a longer lesson the line just
  // finished gives way to the next one while the other is played, so the music ahead is always in view.
  const LINE = 4, OFF = 1.5;                           // measures on a line; spaces from a bar line to the measure's first note
  const KEYPOS = { Bb: 2, Eb: 3.5, 'F#': 4 };
  const pOf = (e) => (e.step - 30) / 2;                // 0 = the treble staff's bottom line (E4)
  const pairAt = (evs, i) => { const e = evs[i], nx = evs[i + 1]; return !!(e.durCode === 'e' && !e.rest && nx && !nx.rest && nx.durCode === 'e' && Math.floor(e.start + 1e-9) === Math.floor(nx.start + 1e-9) && e.start % 1 < 1e-9); };
  function draw(R, L) {
    clear(R.music); clear(R.titleG);
    text(R.titleG, L.l.title + (L.l.credit ? ` · ${L.l.credit}` : ''), 0, 0, 0, { height: 0.17, face: CINZEL_B, color: C.ink, maxW: 6.5 });
    const evs = L.events, bpb = L.beatsPerBar, showAll = L.l.fingers === 'all';
    // which way each note's stem goes, and how far the music reaches above and below the staff
    let hi = 5, lo = -1.7; const dirs = [], ends = [];
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i]; if (e.rest) continue;
      if (pairAt(evs, i)) {
        const a = pOf(e), b = pOf(evs[i + 1]), d = (a + b) / 2 < 2 ? 1 : -1, end = d > 0 ? Math.max(a, b) + 3.4 : Math.min(a, b) - 3.4;
        dirs[i] = dirs[i + 1] = d; ends[i] = ends[i + 1] = end; hi = Math.max(hi, end, a + 0.6, b + 0.6); lo = Math.min(lo, end, a - 0.6, b - 0.6); i++;
      } else { const a = pOf(e), d = dirs[i] = a < 2 ? 1 : -1; if (e.durCode !== 'w') { hi = Math.max(hi, a + 3.5 * (d > 0)); lo = Math.min(lo, a - 3.5 * (d < 0)); } hi = Math.max(hi, a + 0.6); lo = Math.min(lo, a - 0.6); }
    }
    const fy = hi + 1.0, tall = fy + 0.8 - lo, room = R.top - R.bottom;
    const k = Math.min(room / (2 * tall + 0.3) / U, R.len / 58 / U), su = U * k;
    R.k = k; R.fy = fy; R.span = [lo, hi + 0.2];
    const spare = (room - 2 * tall * su) / 3;          // (shared out above, between and below the lines)
    R.slotY = [R.top - spare - (fy + 0.8) * su, R.bottom + spare - lo * su];
    R.notes = []; R.lines = [];
    const off = evs.filter((e) => e.start % 1 > 1e-9).map((e) => Math.floor(e.start)), wide = (b) => off.includes(b) ? 1.5 : 1;   // (a beat with eighth notes gets more room)
    const N = Math.ceil(L.bars / LINE);
    for (let n = 0; n < N; n++) {
      const g = group(R.music), b0 = n * LINE, b1 = Math.min(L.bars, b0 + LINE), full = R.len / su, ln = { g, b0, b1, from: b0 * bpb, to: b1 * bpb, xs: [] };
      let x = 3.7; const acc = L.w.accidentals.map((a) => { const at = x; x += 1.0; return [a, at]; });
      const tx = x + 0.6; if (n === 0) x += 1.7;
      // each beat's place: the line is shared out by beat, and a line with fewer measures is shorter
      let sum = 0; for (let b = ln.from; b < ln.to; b++) sum += wide(b);
      const share = (full - x - LINE * OFF) / (LINE * bpb), per = b1 - b0 === LINE ? (full - x - LINE * OFF) / sum : share * 1.05;
      const bars = []; for (let b = b0; b < b1; b++) { x += OFF; for (let q = b * bpb; q < (b + 1) * bpb; q++) { ln.xs.push(x); x += per * wide(q); } bars.push(x); }
      ln.xs.push(x); ln.len = Math.min(full, x);
      const sf = ln.sf = staff(g, R.x0, ln.len * su, 0); sf.fit(k, 0);
      sf.put('clef', 1.7, 0, M.ink, g); acc.forEach(([a, at]) => sf.put(a.endsWith('b') ? 'flat' : 'sharp', at, KEYPOS[a], M.ink, g));
      if (n === 0) { sf.put({ 2: 'two', 3: 'three', 4: 'four' }[L.l.time[0]], tx, 2, M.ink, g); sf.put('four', tx, 0, M.ink, g); }
      else text(g, String(b0 + 1), sf.X(0.7), sf.Y(6.4), 0.01, { height: 1.0 * su, face: CINZEL_B, color: C.ink });   // the line's first measure number
      bars.forEach((at, j) => { if (b0 + j + 1 < L.bars) sf.put('barline', at, 0, M.ink, g); else { sf.put('barline', at - 0.85, 0, M.ink, g); sf.put('thick', at - 0.25, 0, M.ink, g); } });
      R.lines.push(ln);
    }
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i], ln = R.lines[lineOf(R, e.start)], sf = ln.sf, x = xAt(ln, e.start);
      if (e.rest) {
        const whole = e.dur === bpb, name = whole ? 'wholeRest' : e.dur >= 2 ? 'halfRest' : e.dur >= 1 ? 'rest' : 'eighthRest';
        sf.put(name, whole ? (x - OFF + xAt(ln, e.start + bpb - 1e-6)) / 2 : x, 0, M.ink, ln.g); continue;
      }
      const kind = e.durCode === 'w' ? 'w' : e.durCode === 'H' || e.durCode === 'h' ? 'h' : 'q', mat = inkLit(), p = pOf(e), dir = dirs[i];
      const wn = (ev, at, kd, m) => writeNote(ln.g, sf, 'treble', { step: ev.step, acc: 0 }, at, kd, m, dir);
      const finger = (ev, at) => { if (ev.finger && (showAll || ev.fingerMarked)) text(ln.g, String(ev.finger), sf.X(at), sf.Y(fy), 0.01, { height: 1.3 * su, face: CINZEL_B, color: C.ember }); };
      // a pair of eighths on one beat shares a beam; any other eighth has a flag
      if (pairAt(evs, i)) {
        const nx = evs[i + 1], p2 = pOf(nx), x2 = xAt(ln, nx.start), mat2 = inkLit(), a = wn(e, x, 'q', mat), b2 = wn(nx, x2, 'q', mat2), end = ends[i], sx = dir > 0 ? 0.57 : -0.57;
        // (writeNote drew each a stem 3.3 long; the beam joins their ends, so the nearer note's stem is lengthened)
        [[a, p, mat], [b2, p2, mat2]].forEach(([n, pp, m]) => { n.children.slice(1).forEach((c) => n.remove(c)); const len = Math.abs(end - pp) - 0.1; add(n, box(0.13, len, 0.12), m, sx, dir * (0.1 + len / 2), 0, { cast: false }); });
        add(a, box(x2 - x + 0.13, 0.5, 0.12), mat, sx + (x2 - x) / 2, end - p - dir * 0.25, 0, { cast: false });
        R.notes.push({ e, g: a, mat }, { e: nx, g: b2, mat: mat2 }); finger(e, x); finger(nx, x2); i++; continue;
      }
      const n = wn(e, x, kind, mat);
      if (e.durCode === 'e') add(n, gly(dir > 0 ? 'flagUp' : 'flagDown')[0], mat, 0, 0, 0, { cast: false });
      if (e.durCode === 'H' || e.durCode === 'Q') add(n, gly('dot')[0], mat, 1.2, Number.isInteger(p) ? 0.5 : 0, 0, { cast: false });
      R.notes.push({ e, g: n, mat }); finger(e, x);
    }
    R.playhead.scale.y = (R.span[1] - R.span[0]) * su;
  }
  const lineOf = (R, beat) => { let n = 0; while (n < R.lines.length - 1 && beat >= R.lines[n].to - 1e-9) n++; return n; };
  // a beat's place on its line, in spaces (between beats, in proportion)
  const xAt = (ln, beat) => { const f = Math.min(ln.xs.length - 1, Math.max(0, beat - ln.from)), i = Math.min(ln.xs.length - 2, Math.floor(f + 1e-9)); return ln.xs[i] + (ln.xs[i + 1] - ln.xs[i]) * Math.max(0, f - i); };
  // show two lines of the music: the upper one and the lower one
  function show(R, up, low) { R.lines.forEach((ln, n) => { ln.g.visible = n === up || n === low; if (ln.g.visible) ln.g.position.y = R.slotY[n === up ? 0 : 1]; }); }
  // while it is played: the line being played and the one after it, each keeping its place on the stand (odd lines above, even
  // below). The next line comes in once a measure of this one has been played.
  function follow(R, beat) {
    const s = st.sub, n = lineOf(R, beat), last = R.lines.length - 1, o = n < last && (n === 0 || beat >= R.lines[n].from + s.L.beatsPerBar) ? n + 1 : n - 1;
    n % 2 ? show(R, o, n) : show(R, n, o);
  }
  // while it is not: a page of eight measures
  const pages = (R) => Math.ceil(R.lines.length / 2);
  function page(R, p) { const s = st.sub, N = R.lines.length, a = Math.max(0, Math.min(2 * p, N - 2)); s.page = p; show(R, a, a + 1); s.bars = [R.lines[a].b0 + 1, R.lines[Math.min(N - 1, a + 1)].b1]; headAt(R, 0); R.playhead.visible = s.perform && p === 0; }
  function headAt(R, beat) { const n = lineOf(R, beat), ln = R.lines[n]; R.playhead.position.set(ln.sf.X(xAt(ln, beat)), ln.g.position.y + (R.span[0] + R.span[1]) / 2 * U * R.k, 0.004); }

  // ---------------------------------------------------------------- the keyboard
  const R_ = () => RP[st.sub && st.sub.gi];
  function placeKeys(R, e) {
    const c = S.camera, g = R.kb, th = Math.tan(c.fov * Math.PI / 360) / c.zoom, near = 4.5, d = near / (2 * th * c.aspect), k = 0.975 * near / R.kbW;
    c.updateMatrixWorld(); g.parent.updateWorldMatrix(true, false);
    P.top = 0.775; const foot = 1 - 2 * P.top;   // the keyboard's top edge, as a share of the picture's height from its top
    g.position.copy(g.parent.worldToLocal(c.localToWorld(new THREE.Vector3(0, foot * d * th - 0.2 * k - (1 - e) * 1.8, -d))));
    g.quaternion.copy(g.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(c.getWorldQuaternion(new THREE.Quaternion()))); g.scale.setScalar(k);
  }
  // the stand, drawn nearer the camera and as much smaller, so it looks just the same but no tree or rock stands in front of it
  const _c = new THREE.Vector3(), _s = new THREE.Vector3();
  function placeStand(R) {
    const c = S.camera, g = R.stand.parent; g.updateWorldMatrix(true, false); c.updateMatrixWorld();
    const depth = -_s.set(0, 2.5, 0).applyMatrix4(g.matrixWorld).applyMatrix4(c.matrixWorldInverse).z, f = Math.min(1, 4.7 / depth);
    g.worldToLocal(c.getWorldPosition(_c)); R.stand.position.copy(_c).multiplyScalar(1 - f); R.stand.scale.setScalar(f);
  }
  // light a key: c the colour, until t (scene time)
  function lightKey(R, m, c, dur = 0.35) { const k = R.keys[m]; if (!k) return; tintTo(k.mat, c); k.lit = G.t + dur; k.litC = c; set(k.mat, 1); }

  // ---------------------------------------------------------------- the islands
  P.setup = (gi) => {
    const R = RP[gi], L = st.seqs[gi === 10 ? 'pianoA' : 'pianoB'][st.q];
    if (!L) { say('This island has no lesson.'); return; }
    draw(R, L); R.kb.visible = true; R.up = 0; R.upAt = G.t;
    for (const m in R.keys) { const k = R.keys[m]; k.down = 0; k.held = false; k.lit = 0; set(k.mat, 0); }
    st.sub = { kind: 'piano', gi, L, perform: gi === 11, phase: 'ready', idx: 0, wrong: 0, best: 0 };
    R.notes.forEach((n) => { tintTo(n.mat, C.lit); set(n.mat, 0); });
    page(R, 0);
    midi();
    if (gi === 10) startPractice(); else say(`${L.l.tip} Choose Play: after the count-off, play each note as the gold line reaches it.`);
  };
  // Practice: the next note glows; the music moves on only when its key is played
  function startPractice() {
    const s = st.sub, R = R_(); s.phase = 'play'; s.idx = 0; s.wrong = 0;
    R.notes.forEach((n) => { tintTo(n.mat, C.lit); set(n.mat, 0); });
    say(`${s.L.l.tip} Play each glowing note; the music waits for you.`);
    aim();
  }
  function aim() {
    const s = st.sub, R = R_(), n = R.notes[s.idx]; if (!n) return;
    tintTo(n.mat, C.lit); set(n.mat, 1); s.wrong = 0;
    follow(R, n.e.start);
  }
  function practiceKey(m) {
    const s = st.sub, R = R_(), n = R.notes[s.idx]; if (!n) return;
    if (m === n.e.midi) {
      tintTo(n.mat, C.good); set(n.mat, 1); lightKey(R, m, C.good);
      s.idx++;
      if (s.idx >= R.notes.length) {
        s.phase = 'result'; s.page = pages(R) - 1; st.stopRes[st.stop] = true; snd.right();
        say(`Well played! That is all of ${s.L.l.title}. Next, the Perform island plays it in time.`, 'good');
        return;
      }
      aim();
    } else {
      s.wrong++; lightKey(R, m, C.bad);
      const up = n.e.midi > m;
      say(`That was ${nameOf(m)}. The note is ${up ? 'higher' : 'lower'}: look ${up ? 'right' : 'left'} on the keyboard.${R.keys[m] ? '' : ' (It is off the keys shown here: try your keyboard’s octave button.)'}${s.wrong >= 2 ? ` It is ${label(n.e)}, the glowing key${n.e.finger ? `, finger ${n.e.finger}` : ''}.` : ''}`, 'bad');
      if (s.wrong >= 2) lightKey(R, n.e.midi, C.lit, 1.2);
    }
  }
  // Perform and Listen: the music plays from a count-in bar, at the chosen tempo
  function run(listen) {
    const s = st.sub; if (!s || s.phase === 'count' || s.phase === 'perform' || s.phase === 'listen') return;
    const R = R_(); audio();
    const bpm = TEMPI[tempo][1], beat = 60 / bpm, cin = s.L.beatsPerBar, t0 = now() + 0.35, ts = t0 + cin * beat;
    Object.assign(s, { phase: listen ? 'listen' : 'count', listen, beat, ts, t0, cin, hit: R.notes.map(() => false), gone: R.notes.map(() => false), stray: 0 });
    R.notes.forEach((n) => { tintTo(n.mat, C.lit); set(n.mat, 0); }); follow(R, 0); headAt(R, 0); R.playhead.visible = true;
    for (let b = 0; b < cin; b++) { snd.play('tock', { gain: 0.55, f: b === 0 ? 1250 : 940 }, t0 + b * beat); snd.chime(hzOf((b === 0 ? 84 : 79) + s.L.w.scale[0]), 0.05, t0 + b * beat); }
    for (let b = 0; b < s.L.totalBeats; b++) { const one = b % cin === 0; snd.play('tock', { gain: one ? 0.34 : 0.24, f: one ? 1100 : 880 }, ts + b * beat); }
    if (listen) R.notes.forEach((n) => piano(n.e.midi, n.e.dur * beat * 0.95, 0.2, ts + n.e.start * beat));
    say('');   // (the count-off stones stand where the words were)
  }
  function performKey(m, beatNow) {
    const s = st.sub, R = R_();
    if (s.phase !== 'perform' && s.phase !== 'count') return;
    if (beatNow < -0.5) return;                        // still counting in
    // the nearest note not yet played, of this key, within half a beat
    let bj = -1, be = 1e9;
    R.notes.forEach((n, j) => { const e = beatNow - n.e.start; if (!s.hit[j] && !s.gone[j] && n.e.midi === m && Math.abs(e) <= 0.5 && Math.abs(e) < Math.abs(be)) { be = e; bj = j; } });
    if (bj >= 0) { s.hit[bj] = true; const n = R.notes[bj]; tintTo(n.mat, C.good); set(n.mat, 1); lightKey(R, m, C.good); }
    else { s.stray++; lightKey(R, m, C.bad); }
  }
  function grade() {
    const s = st.sub, R = R_(), N = R.notes.length, hits = s.hit.filter(Boolean).length;
    const pct = Math.max(0, Math.round(100 * (hits - 0.5 * s.stray) / N));
    s.phase = 'result'; s.best = Math.max(s.best, pct); page(R, 0);   // (back to the start, to show what was right and wrong)
    E.mark(s.best / 100); st.stopRes[st.stop] = true;   // (played: whatever the score, the climb goes on)
    R.notes.forEach((n, j) => { tintTo(n.mat, s.hit[j] ? C.good : C.bad); set(n.mat, 1); });
    snd.right();
    say('');   // (the notes' colours show how it went; Correct, at the top left, has the score)
  }
  // a key played: on the screen, the computer's keyboard, or a MIDI keyboard (which says how hard, vel, and when it comes up)
  P.press = (m, stamp, vel) => {
    const s = st.sub; if (!s || s.kind !== 'piano') return;
    const R = R_(); audio(); if (vel == null) piano(m, 0.9, 0.2); else if (saved.pianoMidiSound !== false) piano(m, 0.9, 0.07 + 0.23 * vel);
    const k = R.keys[m]; if (k) { k.down = 1; k.held = vel != null; }
    if (s.phase === 'play') practiceKey(m);
    else if (s.phase === 'count' || s.phase === 'perform') {
      const late = stamp ? (performance.now() - stamp) / 1000 : 0, tt = now() - heard() - (late > 0 && late < 1 ? late : 0);
      performKey(m, (tt - s.ts) / s.beat);
    } else lightKey(R, m, '#ffd27a', 0.25);
  };
  // ---------------------------------------------------------------- each frame
  P.frame = () => {
    const s = st.sub, on = G.mode === 'play' && s && s.kind === 'piano';
    [10, 11].forEach((gi) => { const R = RP[gi]; if (!R || !R.kb) return; R.kb.visible = !!(on && s.gi === gi); if (R.kb.visible) placeStand(R); else { R.stand.position.set(0, 0, 0); R.stand.scale.setScalar(1); } });
    if (!on) return;
    const R = R_(); R.up = Math.min(1, (G.t - R.upAt) / 0.7);
    const u = R.up, b = 1.4, e = 1 + (b + 1) * Math.pow(u - 1, 3) + b * Math.pow(u - 1, 2); placeKeys(R, e);
    // the count-off: each stone jumps and its gem lights on its beat, then fades
    const cin = s.L.beatsPerBar, up = !st.msg && s.t0 != null;
    R.stones.forEach((q, n) => {
      q.visible = up && n < cin; if (!q.visible) return;
      const age = now() - heard() - (s.t0 + n * s.beat); set(q.userData.mat, age >= 0 ? Math.max(0, 1 - age * 0.35) : 0);
      q.position.set((n - (cin - 1) / 2) * 0.62, 0.2 + (age > 0 && age < 0.3 ? 0.05 * Math.sin(Math.PI * age / 0.3) : 0), -0.02);
    });
    // keys go down when pressed and fade back from their colour
    for (const m in R.keys) {
      const k = R.keys[m]; k.down = k.held ? 1 : Math.max(0, k.down - 0.12); k.k.position.z = (k.white ? 0 : 0.1) - 0.06 * k.down; k.k.rotation.x = 0.06 * k.down;
      if (k.lit && G.t > k.lit) { set(k.mat, Math.max(0, k.mat.userData.g - 0.12)); if (k.mat.userData.g <= 0) k.lit = 0; }
    }
    if (s.phase === 'count' || s.phase === 'perform' || s.phase === 'listen') {
      const bn = (now() - heard() - s.ts) / s.beat;
      const at = Math.min(s.L.totalBeats, Math.max(0, bn)); follow(R, at); headAt(R, at);   // (the gold line waits on the first note through the count-in)
      if (s.phase === 'count' && bn >= -0.5) s.phase = 'perform';
      if (s.listen) R.notes.forEach((n) => { const lit = bn >= n.e.start && bn < n.e.start + n.e.dur * 0.95; if (lit && !n.on) { set(n.mat, 1); lightKey(R, n.e.midi, '#ffd27a', n.e.dur * s.beat * 0.9); R.keys[n.e.midi].down = 1; } else if (!lit && n.on) set(n.mat, 0); n.on = lit; });
      else R.notes.forEach((n, j) => { if (!s.hit[j] && !s.gone[j] && bn > n.e.start + 0.5) { s.gone[j] = true; tintTo(n.mat, C.bad); set(n.mat, 1); } });
      if (bn > s.L.totalBeats + 0.4) {
        if (s.listen) { s.phase = s.gi === 10 ? 'play' : 'ready'; R.notes.forEach((n) => { n.on = false; set(n.mat, 0); }); page(R, 0); if (s.gi === 10) { s.idx = 0; aim(); say('Your turn: play each glowing note.'); } else say('Your turn: choose Play to count in.'); }
        else grade();
      }
    }
  };
  // the buttons at the top right, in two rows, clear of the music (realm-play.js, drawHud)
  P.buttons = () => {
    const s = st.sub, busy = s.phase === 'count' || s.phase === 'perform' || s.phase === 'listen';
    const T = { label: `Tempo: ${TEMPI[tempo][0]} ${TEMPI[tempo][1]}`, off: busy, fn: () => { tempo = (tempo + 1) % TEMPI.length; saved.pianoBpm = TEMPI[tempo][1]; persist(); } };
    // a lesson of more than eight measures: turn to the rest of it (while nothing is playing)
    const R = R_(), np = pages(R), nextP = (s.page + 1) % np, a = Math.max(0, Math.min(2 * nextP, R.lines.length - 2));
    const V = np > 1 && (s.phase === 'result' || s.phase === 'ready') ? [{ label: `See bars ${R.lines[a].b0 + 1}–${R.lines[a + 1].b1}`, fn: () => page(R, nextP) }] : [];
    const B = st.stop > 0 ? [{ label: 'Back', fn: () => E.jumpTo(st.stop - 1), off: busy }] : [];   // (to the island before, to play it again)
    if (!s.perform) return s.phase === 'result' ? [[...B, { label: 'Practice again', fn: startPractice }, { label: 'Next island', fn: E.finishStop }], V]
      : [[...B, { label: 'Listen', fn: () => run(true), off: busy }, { label: 'Start over', fn: startPractice, off: busy }], [T]];
    return s.phase === 'result' ? [[...B, { label: 'Play again', fn: () => run(false) }, { label: 'Next island', fn: E.finishStop }], [...V, T]]
      : [[...B, { label: 'Play', fn: () => run(false), off: busy }, { label: 'Listen', fn: () => run(true), off: busy }], [...V, T]];
  };
  // the computer's keyboard (as in piano-quest): A S D F G H J K L ; ' are the white keys from Middle C, W E T Y U O P ] the black
  // keys, and Z X C are A, B♭ and B below Middle C. Space or Enter plays (Perform) or goes on when a lesson is done.
  const QWERTY = { a: 60, s: 62, d: 64, f: 65, g: 67, h: 69, j: 71, k: 72, l: 74, ';': 76, "'": 77, w: 61, e: 63, t: 66, y: 68, u: 70, o: 73, p: 75, ']': 78, z: 57, x: 58, c: 59 };
  P.key = (ev) => {
    const s = st.sub, k = ev.key.toLowerCase();
    if (ev.repeat) return;
    if (QWERTY[k] != null) { ev.preventDefault(); P.press(QWERTY[k], ev.timeStamp); return; }
    if (k === 'enter' || k === ' ') { ev.preventDefault(); if (s.phase === 'result') E.finishStop(); else if (s.perform && s.phase === 'ready') run(false); }
  };
  // ---------------------------------------------------------------- a MIDI keyboard, where the browser has Web MIDI
  // It is asked for on the first piano island (at once if it was allowed before), or by the button beside Sound, which names the
  // keyboard that is connected. Keyboards may be plugged in or out at any time. A digital piano makes its own sound, so the button
  // turns the game's sound for the notes played on it off and on.
  const mb = document.createElement('button'); mb.type = 'button'; mb.id = 'midi';
  const sb = document.getElementById('snd'); if (sb) sb.after(mb);
  let midiAcc = null, midiState = navigator.requestMIDIAccess ? 'idle' : 'none';
  const real = (p) => p.state !== 'disconnected' && !/midi through/i.test(p.name || '');
  const midiNames = () => (midiAcc ? [...midiAcc.inputs.values()].filter(real).map((p) => p.name || 'MIDI keyboard') : []);
  function syncMidi() {
    const names = midiNames(), on = saved.pianoMidiSound !== false, nm = names[0] && (names[0].length > 22 ? names[0].slice(0, 21) + '…' : names[0]);
    const [txt, tip] = midiState === 'none' ? ['No MIDI in this browser', 'This browser cannot use MIDI keyboards. Chrome, Edge or Firefox on a computer, or Chrome on Android, can.']
      : midiState === 'blocked' ? ['MIDI is blocked', 'Allow MIDI devices for this site in the browser’s site settings, then press this again.']
        : midiState !== 'on' ? ['Connect MIDI keyboard', 'Plug in a MIDI keyboard, then press this and allow it.']
          : !nm ? ['Plug in MIDI keyboard', 'No MIDI keyboard is connected. It will be found when you plug it in.']
            : [`${nm}: sound ${on ? 'on' : 'off'}`, `${names.join(', ')} is connected. Turn this off if it makes its own sound.`];
    mb.textContent = txt; mb.title = tip; mb.disabled = midiState === 'none';
    if (nm && midiState === 'on') mb.setAttribute('aria-pressed', String(on)); else mb.removeAttribute('aria-pressed');
  }
  const reader = midiReader((m, vel, stamp) => P.press(m, stamp, vel), (m) => { const s = st.sub, k = s && s.kind === 'piano' && R_().keys[m]; if (k) k.held = false; });
  function hookMidi() {
    midiAcc.inputs.forEach((inp) => { inp.onmidimessage = real(inp) ? (e) => reader.read(inp.id, e.data, e.timeStamp) : null; });
    if (!midiNames().length) reader.allUp();           // (unplugged with keys down)
    syncMidi();
  }
  function midi(again) {
    if (midiState === 'none' || midiState === 'asking' || midiState === 'on' || (midiState === 'blocked' && !again)) return;
    midiState = 'asking';
    navigator.requestMIDIAccess().then((acc) => { midiAcc = acc; midiState = 'on'; acc.onstatechange = hookMidi; hookMidi(); }).catch(() => { midiState = 'blocked'; syncMidi(); });
  }
  mb.addEventListener('click', () => {
    if (midiState === 'on' && midiNames().length) { saved.pianoMidiSound = saved.pianoMidiSound === false; persist(); syncMidi(); } else if (midiState === 'on') hookMidi(); else midi(true);
    const v = document.getElementById('view'); if (v) v.focus();
  });
  if (navigator.permissions && midiState === 'idle') navigator.permissions.query({ name: 'midi' }).then((r) => { if (r.state === 'granted') midi(); }).catch(() => {});
  syncMidi();
  return P;
}

// What a MIDI keyboard sends, as keys going down (note, how hard 0..1, when) and coming up, on any channel. A note-on with no
// velocity is a key coming up. Some keyboards appear as two devices that send the same notes: the second copy is dropped.
function midiReader(down, up) {
  const held = new Map(), last = new Map();
  return {
    read(port, data, stamp) {
      const kind = data[0] & 0xf0, note = data[1], vel = data[2];
      if (kind === 0x90 && vel > 0) {
        const l = last.get(note); if (l && l.port !== port && stamp - l.stamp < 40) return;
        last.set(note, { port, stamp }); held.set(note, port); down(note, vel / 127, stamp);
      } else if ((kind === 0x80 || kind === 0x90) && held.get(note) === port) { held.delete(note); up(note); }
      else if (kind === 0xb0 && (note === 120 || note === 123)) this.allUp();   // (all sound off, all notes off)
    },
    allUp() { [...held.keys()].forEach(up); held.clear(); },
  };
}
