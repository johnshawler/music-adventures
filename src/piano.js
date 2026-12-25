// ================================================================ Piano Adventures: the Practice and Perform islands
// Every lesson (src/piano-curriculum.js, from johnshawler/piano-quest) is played twice up the climb: on a Practice island the
// music waits for each right key (out of time, not scored), and on a Perform island it is played in time after a count-in,
// at the tempo chosen, and scored as in piano-quest: the share of notes played in time, less half a note for each stray key.
// pianoRig builds the props (realm-game.js), pianoPlay runs them (realm-play.js). Only the piano build plays them (PIANO).

// the props of games 10 (Practice) and 11 (Perform): a music stand with a scrolling staff, and a keyboard from A3 to A5 that
// goes straight across the bottom of the picture, square to the camera like the bells (realm-play.js placeBells)
function pianoRig(E) {
  const { GAMES, props, restLocal, add, group, box, glowing, staff, text, pickable, M, C, U, K, THREE, PY, DAIS, CINZEL_B } = E;
  const RP = {};
  if (!PIANO) return RP;
  const SW = 6.4, SH = 2.25, K0 = 0.8;   // the stand's panel (its staff drawn K0 times the usual size, so two bars show)
  const LOW = 57, HIGH = 81, WHITE = [0, 2, 4, 5, 7, 9, 11];
  [10, 11].forEach((gi) => {
    const g = props[gi], R = { gi };
    // the stand: two posts, a wooden frame and the parchment panel
    for (const sx of [-1, 1]) add(g, new THREE.CylinderGeometry(0.09, 0.12, PY + 1.25, 7), M.wood, sx * (SW / 2 + 0.28), (PY + 1.25) / 2, -0.16);
    add(g, K.roundedBox(SW + 0.36, SH + 0.3, 0.1, 0.04, 2), M.woodDark, 0, PY, -0.07);
    add(g, K.roundedBox(SW, SH, 0.04, 0.02, 2), M.parch, 0, PY, 0);
    add(g, K.roundedBox(SW + 0.5, 0.12, 0.3, 0.03, 2), M.woodDark, 0, PY - SH / 2 - 0.16, 0.08);   // the ledge under the music
    const face = group(g, 0, PY, 0.022);
    const sf = staff(face, -SW / 2 + 0.15, SW - 0.3, 0); sf.fit(K0, -0.42);
    R.face = face; R.sf = sf; R.headG = group(face); R.titleG = group(g, 0, PY + SH / 2 - 0.2, 0.03);
    R.strip = group(face);   // the music, moved left as it is played
    R.len = (SW - 0.3) / (U * K0);   // the staff's length in spaces
    // the playhead (Perform): a thin gold line the notes cross as they are due
    R.headM = glowing('#c89a3a', 1.2, { glow: '#ffd27a', to: '#ffe2a0', tint: 0.6 });
    R.playhead = add(face, box(0.035, 1.75, 0.01), R.headM, 0, -0.42 + 2 * U * K0, 0.006, { cast: false });
    pickable(add(g, box(SW, SH, 0.08), M.hit, 0, PY, 0.05, { cast: false }), { kind: 'stand' });
    // the keyboard: its top edge at y = 0, white keys 0.5 wide
    const kb = group(g), keys = {}; let wx = 0;
    const whites = []; for (let m = LOW; m <= HIGH; m++) if (WHITE.includes(m % 12)) whites.push(m);
    const W = 0.5, WL = 1.0, BL = 0.62, BW = 0.3, width = whites.length * W;
    add(kb, K.roundedBox(width + 0.3, 0.2, 0.5, 0.05, 2), M.woodDark, 0, 0.04, -0.2, { cast: false });   // the case behind the keys
    add(kb, K.roundedBox(width + 0.3, 0.06, 0.06, 0.02, 1), M.gold, 0, -0.02, 0.06, { cast: false });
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
    // the Practice island's hint: a small finger number over the key to play (shown after two wrong keys)
    R.kb = kb; R.keys = keys; R.kbW = width + 0.3; R.foot = [-1, 1].map((e) => new THREE.Vector3(e * (SW / 2 + 0.18), PY - SH / 2 - 0.22, 0.03));
    kb.visible = false;
    R.text = (str, x, y, o) => text(R.strip, str, x, y, 0.01, Object.assign({ height: 0.19, face: CINZEL_B }, o));
    restLocal[gi] = [SW / 2 - 0.2, PY + SH / 2 + 0.55, 0.6];
    RP[gi] = R;
  });
  return RP;
}

function pianoPlay(E) {
  const { RP, G, S, THREE, K, C, M, U, st, say, snd, audio, now, heard, add, box, gly, clear, set, tintTo, glowing, inkLit, writeNote, text, CINZEL, CINZEL_B, saved, persist } = E;
  const P = { lesson: () => null, frame: () => {}, setup: () => {}, press: () => {}, key: () => {}, buttons: () => [] };   // (all idle on the Band build)
  if (!PIANO) return P;
  const CUR = window.PA.Curriculum, WORLD = CUR.WORLDS[CH.n - 1] || CUR.WORLDS[0];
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
  const SPB = 3.8, OFF = 1.0;                          // spaces per beat, and from a bar line to the note on its first beat
  const suOf = (beat) => OFF + beat * SPB;
  const KEYPOS = { Bb: 2, Eb: 3.5, 'F#': 4 };
  const pOf = (e) => (e.step - 30) / 2;                // 0 = the treble staff's bottom line (E4)
  function draw(R, L) {
    const sf = R.sf; clear(R.headG); clear(R.strip); clear(R.titleG);
    text(R.titleG, L.l.title + (L.l.credit ? ` · ${L.l.credit}` : ''), 0, 0, 0, { height: 0.2, face: CINZEL_B, color: C.ink, maxW: 5.8 });
    // the clef, the key signature and the time signature stay at the left; the music moves past them
    sf.put('clef', 1.7, 0, M.ink, R.headG);
    let x = 3.9; L.w.accidentals.forEach((a) => { sf.put(a.endsWith('b') ? 'flat' : 'sharp', x, KEYPOS[a], M.ink, R.headG); x += 1.0; });
    const top = { 2: 'two', 3: 'three', 4: 'four' }[L.l.time[0]];
    x += 0.7; sf.put(top, x, 2, M.ink, R.headG); sf.put('four', x, 0, M.ink, R.headG);
    R.head = x + 1.6;                                   // where the moving music may show from, in spaces
    R.items = []; R.notes = [];
    const keep = (g, su, w = 0.9) => { R.items.push({ g, su, w }); return g; };
    const bpb = L.beatsPerBar;
    for (let b = 1; b <= L.bars; b++) {
      if (b < L.bars) keep(sf.put('barline', b * bpb * SPB, 0, M.ink, R.strip), b * bpb * SPB, 0.1);
      else { const e = b * bpb * SPB; keep(sf.put('barline', e - 0.55, 0, M.ink, R.strip), e - 0.55, 0.1); keep(sf.put('thick', e, 0, M.ink, R.strip), e, 0.25); }
    }
    const evs = L.events, showAll = L.l.fingers === 'all';
    // a written note, with its ledger lines (drawn beside it on the strip): all of them shown and hidden together
    const wn = (e, su, kind, mat, dir) => { const n0 = R.strip.children.length, n = writeNote(R.strip, sf, 'treble', { step: e.step, acc: 0 }, su, kind, mat, dir); R.strip.children.slice(n0).forEach((c) => { if (c !== n) keep(c, su); }); return n; };
    for (let i = 0; i < evs.length; i++) {
      const e = evs[i], su = suOf(e.start);
      if (e.rest) {
        const whole = e.dur === bpb;
        const name = whole ? 'wholeRest' : e.dur >= 2 ? 'halfRest' : e.dur >= 1 ? 'rest' : 'eighthRest';
        const rx = whole ? suOf(e.start) + (bpb * SPB) / 2 - OFF : su;
        keep(sf.put(name, rx, 0, M.ink, R.strip), rx, 0.6); continue;
      }
      // a pair of eighths on one beat shares a beam; any other eighth has a flag
      const nx = evs[i + 1], pair = e.durCode === 'e' && nx && !nx.rest && nx.durCode === 'e' && Math.floor(e.start + 1e-9) === Math.floor(nx.start + 1e-9) && e.start % 1 < 1e-9;
      const kind = e.durCode === 'w' ? 'w' : e.durCode === 'H' || e.durCode === 'h' ? 'h' : 'q';
      const mat = inkLit(), p = pOf(e), dot = e.durCode === 'H' || e.durCode === 'Q';
      if (pair) {
        const p2 = pOf(nx), dir = (p + p2) / 2 < 2 ? 1 : -1, su2 = suOf(nx.start), mat2 = inkLit();
        const a = wn(e, su, 'q', mat, dir), b2 = wn(nx, su2, 'q', mat2, dir);
        // (writeNote drew each a stem 3.3 long; the beam joins their ends, so the nearer note's stem is lengthened)
        const end = dir > 0 ? Math.max(p, p2) + 3.4 : Math.min(p, p2) - 3.4, sx = dir > 0 ? 0.57 : -0.57;
        [[a, p, mat], [b2, p2, mat2]].forEach(([n, pp, m]) => { n.children.slice(1).forEach((c) => n.remove(c)); const len = Math.abs(end - pp) - 0.1; add(n, box(0.13, len, 0.12), m, sx, dir * (0.1 + len / 2), 0, { cast: false }); });
        add(a, box(su2 - su + 0.13, 0.5, 0.12), mat, sx + (su2 - su) / 2, end - p - dir * 0.25, 0, { cast: false });
        keep(a, su); keep(b2, su2);
        R.notes.push({ e, g: a, mat }, { e: nx, g: b2, mat: mat2 });
        fingerAt(R, L, e, su, showAll); fingerAt(R, L, nx, su2, showAll);
        i++; continue;
      }
      const dir = p < 2 ? 1 : -1, n = wn(e, su, kind, mat, dir);
      if (e.durCode === 'e') add(n, gly(dir > 0 ? 'flagUp' : 'flagDown')[0], mat, 0, 0, 0, { cast: false });
      if (dot) add(n, gly('dot')[0], mat, 1.2, Number.isInteger(p) ? 0.5 : 0, 0, { cast: false });
      keep(n, su); R.notes.push({ e, g: n, mat });
      fingerAt(R, L, e, su, showAll);
    }
    R.end = suOf(L.totalBeats) + 1;
  }
  // the finger to play a note with, over the staff (every note when the lesson says so, else where the hand moves)
  function fingerAt(R, L, e, su, all) {
    if (!e.finger || !(all || e.fingerMarked)) return;
    const t = text(R.strip, String(e.finger), R.sf.X(su), R.sf.Y(7.2), 0.01, { height: 0.2, face: CINZEL_B, color: C.ember });
    R.items.push({ g: t, su, w: 0.3 });
  }
  // the music shows only between the key signature and the stand's right edge
  function scrollTo(R, sc) {
    R.scroll = sc; R.strip.position.x = -sc * U * R.sf.k;
    for (const it of R.items) { const x = it.su - sc; it.g.visible = x - it.w > R.head && x + it.w < R.len - 0.2; }
  }
  const rest0 = (R) => OFF - (R.head + 1.5);          // the scroll that shows the first note just after the key signature

  // ---------------------------------------------------------------- the keyboard
  const R_ = () => RP[st.sub && st.sub.gi];
  function placeKeys(R, e) {
    const c = S.camera, g = R.kb, th = Math.tan(c.fov * Math.PI / 360) / c.zoom, near = 4.5, d = near / (2 * th * c.aspect), k = 0.975 * near / R.kbW;
    c.updateMatrixWorld(); g.parent.updateWorldMatrix(true, false);
    const foot = Math.min(...R.foot.map((p) => g.parent.localToWorld(p.clone()).project(c).y)) - 0.02;
    P.top = (1 - foot) / 2;   // the keyboard's top edge, as a share of the picture's height from its top
    g.position.copy(g.parent.worldToLocal(c.localToWorld(new THREE.Vector3(0, foot * d * th - 0.2 * k - (1 - e) * 1.8, -d))));
    g.quaternion.copy(g.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(c.getWorldQuaternion(new THREE.Quaternion()))); g.scale.setScalar(k);
  }
  // light a key: c the colour, until t (scene time)
  function lightKey(R, m, c, dur = 0.35) { const k = R.keys[m]; if (!k) return; tintTo(k.mat, c); k.lit = G.t + dur; k.litC = c; set(k.mat, 1); }

  // ---------------------------------------------------------------- the islands
  P.setup = (gi) => {
    const R = RP[gi], L = st.seqs[gi === 10 ? 'pianoA' : 'pianoB'][st.q];
    if (!L) { say('This island has no lesson.'); return; }
    draw(R, L); R.kb.visible = true; R.up = 0; R.upAt = G.t;
    for (const m in R.keys) { const k = R.keys[m]; k.down = 0; k.lit = 0; set(k.mat, 0); }
    st.sub = { kind: 'piano', gi, L, perform: gi === 11, phase: 'ready', idx: 0, wrong: 0, best: 0 };
    R.notes.forEach((n) => { tintTo(n.mat, C.lit); set(n.mat, 0); });
    scrollTo(R, rest0(R)); R.playhead.visible = gi === 11; R.playhead.position.x = R.sf.X(R.head + 1.5);
    midi();
    if (gi === 10) startPractice(); else say(`${L.l.tip} Choose Play to count in, then play in time. Listen to hear it first.`);
  };
  // Practice: the next note glows; the music moves on only when its key is played
  function startPractice() {
    const s = st.sub, R = R_(); s.phase = 'play'; s.idx = 0; s.wrong = 0;
    R.notes.forEach((n) => { tintTo(n.mat, C.lit); set(n.mat, 0); });
    say(`${s.L.l.tip} Play each glowing note on the keyboard; the music waits for you.`);
    aim();
  }
  function aim() {
    const s = st.sub, R = R_(), n = R.notes[s.idx]; if (!n) return;
    tintTo(n.mat, C.lit); set(n.mat, 1); s.wrong = 0;
    s.scrollTo = Math.max(rest0(R), suOf(n.e.start) - (R.head + 5));
  }
  function practiceKey(m) {
    const s = st.sub, R = R_(), n = R.notes[s.idx]; if (!n) return;
    if (m === n.e.midi) {
      tintTo(n.mat, C.good); set(n.mat, 1); lightKey(R, m, C.good);
      s.idx++;
      if (s.idx >= R.notes.length) {
        s.phase = 'result'; st.stopRes[st.stop] = true; snd.right();
        say(`Well played! That is all of ${s.L.l.title}. Next, the Perform island plays it in time.`, 'good');
        return;
      }
      aim();
    } else {
      s.wrong++; lightKey(R, m, C.bad);
      const up = n.e.midi > m;
      say(`That was ${nameOf(m)}. The note is ${up ? 'higher' : 'lower'}: look ${up ? 'right' : 'left'} on the keyboard.${s.wrong >= 2 ? ` It is ${label(n.e)}, the glowing key${n.e.finger ? `, finger ${n.e.finger}` : ''}.` : ''}`, 'bad');
      if (s.wrong >= 2) lightKey(R, n.e.midi, C.lit, 1.2);
    }
  }
  // Perform and Listen: the music plays from a count-in bar, at the chosen tempo
  function run(listen) {
    const s = st.sub; if (!s || s.phase === 'count' || s.phase === 'perform' || s.phase === 'listen') return;
    const R = R_(); audio();
    const bpm = TEMPI[tempo][1], beat = 60 / bpm, cin = s.L.beatsPerBar, t0 = now() + 0.35, ts = t0 + cin * beat;
    Object.assign(s, { scrollTo: null, phase: listen ? 'listen' : 'count', listen, beat, ts, t0, cin, hit: R.notes.map(() => false), gone: R.notes.map(() => false), stray: 0 });
    R.notes.forEach((n) => { tintTo(n.mat, C.lit); set(n.mat, 0); });
    for (let b = 0; b < cin; b++) snd.play('tock', { gain: 0.55, f: b === 0 ? 1250 : 940 }, t0 + b * beat);
    for (let b = 0; b < s.L.totalBeats; b++) { const one = b % cin === 0; snd.play('tock', { gain: one ? 0.34 : 0.24, f: one ? 1100 : 880 }, ts + b * beat); }
    if (listen) R.notes.forEach((n) => piano(n.e.midi, n.e.dur * beat * 0.95, 0.2, ts + n.e.start * beat));
    say(listen ? 'Listen, and watch the keys…' : `Count in: ${Array.from({ length: cin }, (_, k) => k + 1).join(', ')}… then play each note as it reaches the gold line.`);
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
    const pct = Math.max(0, Math.round(100 * (hits - 0.5 * s.stray) / N)), stars = pct >= 95 ? 3 : pct >= 80 ? 2 : pct >= 60 ? 1 : 0;
    s.phase = 'result'; s.best = Math.max(s.best, pct); s.scrollTo = rest0(R);   // (back to the start, to show what was right and wrong)
    E.mark(s.best / 100); st.stopRes[st.stop] = s.best >= 60;
    R.notes.forEach((n, j) => { tintTo(n.mat, s.hit[j] ? C.good : C.bad); set(n.mat, 1); });
    stars ? snd.right() : snd.wrong();
    say(`${pct}%: ${hits} of ${N} notes in time${s.stray ? `, ${s.stray} stray key${s.stray > 1 ? 's' : ''}` : ''}. ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}${stars ? '' : ' 60% earns a star: play it again.'}`, stars ? 'good' : 'bad');
  }
  P.press = (m, stamp) => {
    const s = st.sub; if (!s || s.kind !== 'piano') return;
    const R = R_(); audio(); piano(m, 0.9, 0.2);
    const k = R.keys[m]; if (k) k.down = 1;
    if (s.phase === 'play') practiceKey(m);
    else if (s.phase === 'count' || s.phase === 'perform') {
      const late = stamp ? (performance.now() - stamp) / 1000 : 0, tt = now() - heard() - (late > 0 && late < 1 ? late : 0);
      performKey(m, (tt - s.ts) / s.beat);
    } else lightKey(R, m, '#ffd27a', 0.25);
  };
  // ---------------------------------------------------------------- each frame
  P.frame = () => {
    const s = st.sub, on = G.mode === 'play' && s && s.kind === 'piano';
    [10, 11].forEach((gi) => { const R = RP[gi]; if (R && R.kb) R.kb.visible = !!(on && s.gi === gi); });
    if (!on) return;
    const R = R_(); R.up = Math.min(1, (G.t - R.upAt) / 0.7);
    const u = R.up, b = 1.4, e = 1 + (b + 1) * Math.pow(u - 1, 3) + b * Math.pow(u - 1, 2); placeKeys(R, e);
    // keys go down when pressed and fade back from their colour
    for (const m in R.keys) {
      const k = R.keys[m]; k.down = Math.max(0, k.down - 0.12); k.k.position.z = (k.white ? 0 : 0.1) - 0.06 * k.down; k.k.rotation.x = 0.06 * k.down;
      if (k.lit && G.t > k.lit) { set(k.mat, Math.max(0, k.mat.userData.g - 0.12)); if (k.mat.userData.g <= 0) k.lit = 0; }
    }
    if (s.phase === 'count' || s.phase === 'perform' || s.phase === 'listen') {
      const bn = (now() - heard() - s.ts) / s.beat;
      scrollTo(R, Math.max(rest0(R), suOf(bn) - (R.head + 1.5)));   // (the first note waits on the gold line through the count-in)
      if (s.phase === 'count' && bn >= -0.5) { s.phase = 'perform'; say('Play!'); }
      if (s.listen) R.notes.forEach((n) => { const lit = bn >= n.e.start && bn < n.e.start + n.e.dur * 0.95; if (lit && !n.on) { set(n.mat, 1); lightKey(R, n.e.midi, '#ffd27a', n.e.dur * s.beat * 0.9); R.keys[n.e.midi].down = 1; } else if (!lit && n.on) set(n.mat, 0); n.on = lit; });
      else R.notes.forEach((n, j) => { if (!s.hit[j] && !s.gone[j] && bn > n.e.start + 0.5) { s.gone[j] = true; tintTo(n.mat, C.bad); set(n.mat, 1); } });
      if (bn > s.L.totalBeats + 0.4) {
        if (s.listen) { s.phase = s.gi === 10 ? 'play' : 'ready'; R.notes.forEach((n) => { n.on = false; set(n.mat, 0); }); scrollTo(R, rest0(R)); if (s.gi === 10) { s.idx = 0; aim(); say('Your turn: play each glowing note.'); } else say('Your turn: choose Play to count in.'); }
        else grade();
      }
    } else if (s.scrollTo != null) { const sc = R.scroll + (s.scrollTo - R.scroll) * 0.12; scrollTo(R, Math.abs(sc - s.scrollTo) < 0.01 ? s.scrollTo : sc); }
  };
  // the buttons down the right (realm-play.js, drawHud)
  P.buttons = () => {
    const s = st.sub, busy = s.phase === 'count' || s.phase === 'perform' || s.phase === 'listen';
    const T = { label: `Tempo: ${TEMPI[tempo][0]} ${TEMPI[tempo][1]}`, off: busy, fn: () => { tempo = (tempo + 1) % TEMPI.length; saved.pianoBpm = TEMPI[tempo][1]; persist(); } };
    if (!s.perform) return s.phase === 'result' ? [{ label: 'Next island', fn: E.finishStop }, { label: 'Practice again', fn: startPractice }]
      : [{ label: 'Listen', fn: () => run(true), off: busy }, { label: 'Start over', fn: startPractice, off: busy }, T];
    return s.phase === 'result' ? [{ label: 'Next island', fn: E.finishStop }, { label: 'Play again', fn: () => run(false) }, T]
      : [{ label: 'Play', fn: () => run(false), off: busy }, { label: 'Listen', fn: () => run(true), off: busy }, T];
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
  // a MIDI keyboard, where the browser has Web MIDI (asked for once, on the first piano island)
  let midiAsked = false;
  function midi() {
    if (midiAsked || !navigator.requestMIDIAccess) return; midiAsked = true;
    navigator.requestMIDIAccess().then((acc) => {
      const hook = (inp) => { inp.onmidimessage = (m) => { const [st0, note, vel] = m.data; if ((st0 & 0xf0) === 0x90 && vel > 0 && note >= 57 && note <= 81) P.press(note, m.timeStamp); }; };
      acc.inputs.forEach(hook); acc.onstatechange = (e) => { if (e.port.type === 'input' && e.port.state === 'connected') hook(e.port); };
    }).catch(() => {});
  }
  return P;
}
