// ================================================================ the game: rules, sound, input and the painted HUD
function createGame(E) {
  const { G, T, NS, PLAN, GAMES, PLAYED, TERMS, isl, props, placeProps, launchTiles, resetTiles, FIN, R1, R2, R3, R4, R5, R6, RK, RP, QUIZ, tiles, S, K, THREE, set, tintTo, glowing, inkLit, note, writeNote, putClef, staff, arcOn, hairpin, gly, text, clear, pickable, picks, add, group, box, cylZ, M, C, U, PY, CINZEL, CINZEL_B, wispTo, restOf, hopTo, WS, bump } = E;
  const LET = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const parseNote = (n) => { const m = /^([A-G])(#|b)?(-?\d)$/.exec(n), acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, oct = +m[3];
    return { name: n, letter: m[1], acc, oct, step: LET[m[1]] + 7 * oct, midi: 12 * (oct + 1) + SEMI[m[1]] + acc }; };
  const fromStep = (step, acc = 0) => { const L = 'CDEFGAB'[((step % 7) + 7) % 7], oct = Math.floor(step / 7); return parseNote(L + (acc < 0 ? 'b' : acc > 0 ? '#' : '') + oct); };
  const pretty = (n) => n.letter + (n.acc < 0 ? '♭' : n.acc > 0 ? '♯' : '');
  const sci = (n) => pretty(n) + n.oct;
  const BOTTOM = { treble: 30, alto: 24, bass: 18 };
  const pOf = (n, clef) => (n.step - BOTTOM[clef]) / 2;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const hold = (i) => T.arrive[i] + 0.25 * (T.leave[i] - T.arrive[i]);
  const world = (obj, x = 0, y = 0, z = 0) => { obj.updateWorldMatrix(true, false); return obj.localToWorld(new THREE.Vector3(x, y, z)); };

  // ---------------------------------------------------------------- saved progress (this browser only)
  const KEY = SAVE_KEY;   // this course's progress in this browser (src/chapters.js)
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };

  // ---------------------------------------------------------------- state
  const st = {
    inst: INST.find((i) => i.key === saved.inst) || INST.find((i) => i.key === 'saxophone') || INST[0],
    tallies: [], stopRes: [], skipped: [], stop: 0, q: 0, res: [], msg: '', msgKind: '', btns: [], hover: -1,
    captionAt: -9, events: [], fly: null, sub: null, bpm: saved.bpm || 80, flash: 0,
  };
  const pool = () => st.inst.notes.map(parseNote);                  // every note this chapter uses
  const freshPool = () => st.inst.fresh.map(parseNote), reviewPool = () => st.inst.review.map(parseNote);
  // written-to-sounding shift in semitones (B-flat, E-flat and F instruments; bass sounds an octave down, bells two up)
  const TRANSPOSE = { saxophone: -9, tenorsaxophone: -14, clarinet: -2, trumpet: -2, euphonium: -14, fhorn: -7, bbhorn: -7, dhorn: -7, electricbass: -12, bells: 24, doublebass: -12 };
  const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  const concert = (n) => { let m = n.midi + (TRANSPOSE[st.inst.key] || 0); while (m < 43) m += 12; while (m > 96) m -= 12; return NAMES[m % 12] + (Math.floor(m / 12) - 1); };
  // the rhythm's sounding note: the key note of the music (B-flat for the band, D, the strings' home key, for strings)
  const TONIC = () => (st.inst.family === 'strings' ? ({ bass: 'D3', alto: 'D4' }[st.inst.clef] || 'D5') : st.inst.clef === 'bass' ? 'Bb3' : 'Bb4');
  G.summaryFade = 0;

  // ---------------------------------------------------------------- sound: the movie's kit, played live
  let AC = null, kit = null, base = 0, outGain = null, soundOn = saved.sound !== false, ambUntil = 0;
  function audio() {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      outGain = AC.createGain(); outGain.gain.value = soundOn ? 1 : 0; outGain.connect(AC.destination);
      kit = SOUND.kit(AC, { start: 0, delay: 0, dest: outGain }); base = AC.currentTime;
    }
    if (AC.state === 'suspended') AC.resume();
    return kit;
  }
  const now = () => (AC ? AC.currentTime - base + 0.015 : 0);
  // an audio-clock time, as scene time, at the moment it is heard: the speakers play a little after the clock (outputLatency),
  // and the scene clock moves only once a frame, so both clocks are read together at the start of each frame (see frame())
  const heard = () => (AC && AC.outputLatency) || 0;
  const pair = { g: 0, a: null };
  const toAmb = (audioT) => (pair.a == null ? G.t + (audioT - now()) : pair.g + (audioT + heard() - pair.a));
  const snd = {
    play: (name, o = {}, t = now()) => kit && kit.play(name, t, o),
    pluck: (n, dur = 0.8, gain = 0.2, t = now()) => { if (!kit) return; const f = kit.hz(n); kit.tone(t, { f, type: 'triangle', dur: dur + 0.4, gain, a: 0.003, verb: 0.4, filter: 'lowpass', f2: 3200 }); kit.tone(t, { f: f * 2, type: 'sine', dur: dur * 0.5 + 0.15, gain: gain * 0.3, a: 0.002, verb: 0.35 }); kit.noise(t, { dur: 0.012, filter: 'highpass', f: 3500, gain: gain * 0.25 }); },
    chime: (n, gain = 0.14, t = now()) => { if (!kit) return; const f = kit.hz(n); kit.tone(t, { f, dur: 0.9, gain, a: 0.002, verb: 0.45 }); kit.tone(t, { f: f * 2.01, dur: 0.5, gain: gain * 0.4, a: 0.002, verb: 0.45 }); kit.tone(t, { f: f * 3.02, dur: 0.25, gain: gain * 0.2, a: 0.001 }); },
    horn: (n, t = now()) => { if (!kit) return; kit.tone(t, { f: n, type: 'sawtooth', dur: 0.85, gain: 0.11, a: 0.05, hold: 0.45, filter: 'lowpass', f2: 1300, verb: 0.4 }); kit.tone(t, { f: n, type: 'sine', dur: 0.85, gain: 0.1, a: 0.05, hold: 0.45, verb: 0.4 }); },
    gliss: (notes, step = 0.07, gain = 0.09, t = now()) => notes.forEach((n, i) => snd.pluck(n, 0.5, gain * (0.7 + 0.3 * i / notes.length), t + i * step)),
    // the dragon's landings as it hops up the stones (k of n), each chapter in its own sound, and the beats of its wings
    hop: (k, n, t = now()) => {
      if (!kit) return; const last = k === n - 1, q = Math.min(3, k);
      if (CH.scene === 'metronome') snd.play('tock', { gain: last ? 0.42 : 0.34, f: 900 + 120 * q }, t);
      else if (CH.scene === 'volcano') { snd.play('thud', { gain: last ? 0.5 : 0.4, f: 105 + 15 * q }, t); kit.noise(t, { dur: 0.3, color: 'brown', filter: 'lowpass', f: 320, gain: 0.07, a: 0.005 }); }
      else if (CH.scene === 'drums') { snd.play('thud', { gain: last ? 0.48 : 0.4, f: 150 + 32 * q }, t); snd.play('slap', { gain: 0.07 }, t); }
      else if (CH.scene === 'organ') snd.chime(['Bb5', 'D6', 'F6', 'Bb6'][q], last ? 0.09 : 0.07, t);
      else if (CH.scene === 'piano') snd.pluck(['Bb4', 'D5', 'F5', 'Bb5'][q], last ? 0.7 : 0.4, last ? 0.14 : 0.11, t);
      else snd.play('tock', { gain: 0.3, f: 800 + 100 * q }, t);
    },
    flap: (t = now()) => kit && kit.noise(t, { dur: 0.08, color: 'pink', filter: 'bandpass', f: 850, q: 0.8, gain: 0.03, a: 0.02 }),
    gust: (dur, gain, t = now()) => kit && kit.noise(t, { dur, color: 'pink', filter: 'bandpass', f: [[0, 300], [dur * 0.5, 900], [dur, 350]], q: 1.4, gain, a: dur * 0.45, verb: 0.3 }),
    // a soft wooden flute for the chapter tunes, and a songbird's call (two or three quick chirps)
    flute: (n, dur, t = now()) => { if (!kit) return; const f = kit.hz(n); kit.tone(t, { f, type: 'sine', dur: dur + 0.25, gain: 0.05, a: 0.06, hold: Math.max(0.05, dur - 0.1), bus: 'music', verb: 0.45 }); kit.tone(t, { f: f * 2, type: 'sine', dur: dur * 0.8, gain: 0.008, a: 0.08, bus: 'music', verb: 0.4 }); kit.noise(t, { dur: 0.05, filter: 'bandpass', f: f * 2, q: 3, gain: 0.006, bus: 'music' }); },
    bird: (t = now()) => { if (!kit) return; const f0 = 2600 + Math.random() * 1400, n = 2 + Math.floor(Math.random() * 2); for (let k = 0; k < n; k++) kit.tone(t + k * 0.13, { f: [[0, f0], [0.05, f0 * 1.35], [0.1, f0 * 1.1]], type: 'sine', dur: 0.12, gain: 0.018, a: 0.005, pan: 0.5 - Math.random(), verb: 0.35 }); },
    reed: (n, dur, t = now()) => { if (!kit) return; const f = kit.hz(n); for (const dt of [1, 1.004]) kit.tone(t, { f: f * dt, type: 'sawtooth', dur: dur + 0.15, gain: 0.018, a: 0.05, hold: Math.max(0.05, dur - 0.08), filter: 'lowpass', f2: 1500, bus: 'music', verb: 0.4 }); kit.tone(t, { f: f / 2, type: 'triangle', dur: dur + 0.1, gain: 0.012, a: 0.06, hold: Math.max(0.05, dur - 0.1), bus: 'music', verb: 0.35 }); },
    // more chapter voices: glass (celesta), harp, brass, marimba, bell
    glass: (n, dur, t = now()) => { if (!kit) return; const f = kit.hz(n); kit.tone(t, { f, type: 'sine', dur: dur + 0.9, gain: 0.05, a: 0.003, bus: 'music', verb: 0.55 }); kit.tone(t, { f: f * 4, type: 'sine', dur: 0.35, gain: 0.012, a: 0.002, bus: 'music', verb: 0.5 }); },
    harp: (n, dur, t = now()) => { if (!kit) return; const f = kit.hz(n); kit.tone(t, { f, type: 'triangle', dur: dur + 1.0, gain: 0.05, a: 0.004, bus: 'music', verb: 0.5, filter: 'lowpass', f2: 2600 }); kit.tone(t, { f: f * 2, type: 'sine', dur: 0.5, gain: 0.012, a: 0.003, bus: 'music', verb: 0.45 }); },
    brass: (n, dur, t = now()) => { if (!kit) return; const f = kit.hz(n); kit.tone(t, { f, type: 'sawtooth', dur: dur + 0.2, gain: 0.02, a: 0.07, hold: Math.max(0.05, dur - 0.1), filter: 'lowpass', f2: 1100, bus: 'music', verb: 0.45 }); kit.tone(t, { f, type: 'sine', dur: dur + 0.2, gain: 0.02, a: 0.06, hold: Math.max(0.05, dur - 0.1), bus: 'music', verb: 0.4 }); },
    marimba: (n, dur, t = now()) => { if (!kit) return; const f = kit.hz(n); kit.tone(t, { f, type: 'sine', dur: 0.6, gain: 0.06, a: 0.002, bus: 'music', verb: 0.35 }); kit.tone(t, { f: f * 3.9, type: 'sine', dur: 0.12, gain: 0.012, a: 0.001, bus: 'music', verb: 0.3 }); },
    bellv: (n, dur, t = now()) => { if (!kit) return; const f = kit.hz(n); kit.tone(t, { f, type: 'sine', dur: dur + 1.6, gain: 0.04, a: 0.002, bus: 'music', verb: 0.6 }); kit.tone(t, { f: f * 2.76, type: 'sine', dur: 0.9, gain: 0.01, a: 0.002, bus: 'music', verb: 0.6 }); kit.tone(t, { f: f * 5.4, type: 'sine', dur: 0.4, gain: 0.005, a: 0.001, bus: 'music', verb: 0.6 }); },
    drip: (t = now()) => { if (!kit) return; const f0 = 700 + Math.random() * 600; kit.tone(t, { f: [[0, f0], [0.06, f0 * 2.2]], type: 'sine', dur: 0.09, gain: 0.03, a: 0.002, verb: 0.75, pan: 0.7 - Math.random() * 1.4 }); },
    thunder: (t = now(), g = 1) => { if (!kit) return; kit.noise(t, { dur: 3.2, color: 'brown', filter: 'lowpass', f: [[0, 900], [3.2, 120]], gain: 0.16 * g, a: 0.02, verb: 0.5, pan: 0.6 - Math.random() * 1.2 }); kit.noise(t, { dur: 0.25, color: 'pink', filter: 'highpass', f: 1500, gain: 0.08 * g, a: 0.002 }); },
    wave: (t = now()) => { if (!kit) return; const d = 3.2 + Math.random() * 1.5; kit.noise(t, { dur: d, color: 'pink', filter: 'lowpass', f: [[0, 250], [d * 0.45, 900], [d, 220]], q: 0.6, gain: 0.05, a: d * 0.45, pan: 0.6 - Math.random() * 1.2, verb: 0.3 }); },
    gull: (t = now()) => { if (!kit) return; const f0 = 1500 + Math.random() * 500, n = 1 + Math.floor(Math.random() * 3), pan = 0.8 - Math.random() * 1.6; for (let k = 0; k < n; k++) kit.tone(t + k * 0.32, { f: [[0, f0], [0.06, f0 * 1.12], [0.26, f0 * 0.72]], type: 'triangle', dur: 0.3, gain: 0.014, a: 0.01, filter: 'bandpass', f2: 1700, q: 1.4, pan, verb: 0.5 }); },
    right: () => { const u = st.sub; sig('onRight', st.stop, { note: u && u.n ? concert(u.n) : null, written: u && u.n ? u.n.name : null, term: u && u.kind === 'terms' ? TERMS[u.ti] : null, kind: u && u.kind }); snd.play('ding', { gain: 0.32, f: 'Bb5' }); snd.play('ding', { gain: 0.22, f: 'F6' }, now() + 0.08); },
    wrong: () => { sig('onWrong', st.stop); snd.play('thud', { gain: 0.4, f: 120 }); kit && kit.tone(now(), { f: 'D3', type: 'triangle', dur: 0.4, gain: 0.08, filter: 'lowpass', f2: 900 }); },
  };
  if (R1.sig) Object.assign(R1.sig, { snd, now, toAmb: (t) => toAmb(t) });
  // Piano Adventures' Practice and Perform islands (src/piano.js)
  const PIA = pianoPlay({ RP, G, S, THREE, K, C, M, U, st, say, snd, audio, now, heard, add, box, gly, clear, set, tintTo, glowing, inkLit, writeNote, group, staff, text, CINZEL, CINZEL_B, saved, persist,
    mark: (c) => mark(c), finishStop: () => finishStop(), jumpTo: (k) => jumpTo(k) });   // the scenery may make sounds of its own
  const MUS = CH.music, BAR = 240 / MUS.bpm;
  let ambWin = 0;
  function ambient() {
    if (!kit || PIANO) return;   // (Piano Adventures has no background music: only the notes played, the metronome and the game's own sounds)
    const n = now(), quiet = st.sub && st.sub.kind === 'rhythm' && st.sub.phase !== 'ready' && st.sub.phase !== 'result';
    if (n > ambUntil - 5) {
      // four bars at a time: the chapter's chords as a pad, and its tune (if it has one) on every other pass
      const t0 = Math.max(n + 0.05, ambUntil), len = 4 * BAR, w = ambWin++;
      kit.music('pad', t0, t0 + len, { bpm: MUS.bpm, gain: quiet ? 0.25 : 0.5, chords: MUS.chords }); kit.bed('room', t0, t0 + len, { gain: 0.5 });
      snd.gust(2.4, 0.035, t0 + 3); snd.gust(2.4, 0.03, t0 + len * 0.62);
      if (MUS.tune && w % 2 === 1 && !quiet) { const voice = snd[MUS.voice || 'flute']; let tb = t0; MUS.tune.slice(4 * ((w >> 1) % 2), 4 * ((w >> 1) % 2) + 4).forEach((bar) => bar.forEach(([nt, beats]) => { if (nt) voice(nt, beats * BAR / 4, tb); tb += beats * BAR / 4; })); }
      // each chapter's surroundings: falling water, cave drips, thunder, a volcano's rumble, a clock's ticks, wind, night sparkles
      if (MUS.water) kit.noise(t0, { dur: len + 0.6, color: 'pink', filter: 'lowpass', f: 700, q: 0.5, gain: 0.05, a: 0.4, hold: len - 0.3, verb: 0.25 });
      if (MUS.drips) for (let k = 0; k < 5; k++) snd.drip(t0 + Math.random() * len);
      if (MUS.thunder && Math.random() < 0.7) snd.thunder(t0 + Math.random() * len * 0.8, quiet ? 0.4 : 1);
      if (MUS.rumble) kit.noise(t0, { dur: len + 0.6, color: 'brown', filter: 'lowpass', f: 160, gain: 0.07, a: 0.5, hold: len - 0.5 });
      if (MUS.ticks && !quiet) for (let k = 0; k < 4 * 4; k++) snd.play('tick', { gain: 0.05, f: k % 4 ? 3800 : 5200 }, t0 + k * BAR / 4);
      if (MUS.wind) { snd.gust(3, 0.06, t0 + 1); snd.gust(3.4, 0.05, t0 + len * 0.55); }
      if (MUS.sparkle && !quiet) for (let k = 0; k < 2; k++) snd.play('sparkle', { gain: 0.06 }, t0 + len * (0.25 + 0.4 * k));
      if (MUS.sea) { for (let k = 0; k < 3; k++) snd.wave(t0 + len * k / 3 + Math.random()); if (!quiet) for (let k = 0; k < 2; k++) if (Math.random() < 0.7) snd.gull(t0 + len * (0.2 + 0.45 * k) + Math.random() * 1.5); if (w % 2 === 0 && !quiet) snd.chime('D5', 0.035, t0 + len * 0.55); }
      if (MUS.birds) for (let k = 0; k < 3; k++) snd.bird(t0 + len * (0.15 + 0.3 * k) + Math.random() * 1.2);
      ambUntil = t0 + len - 0.4;
    }
  }
  function setSound(on) { soundOn = on; saved.sound = on; persist(); if (outGain) outGain.gain.value = on ? 1 : 0; }

  // ---------------------------------------------------------------- questions from the course backend (src/backend.js; the backend's guide is linked from docs/backend.md)
  // With a student chosen in the local test build, each climb asks the backend for its questions: for every game the course has at this
  // level, one question per round. A question the game cannot show (an unknown term, a note with
  // no fingering chart) leaves that island to the game's own. Each backend question's answer is saved with the climb (the state) and
  // the level's snapshot: one entry per island that has a backend question, in climb order; the level is complete when all are answered.
  const BK = { on: false, anon: false, noInst: false, climb: 0, asks: 0, qs: null, types: [], resume: null };   // anon: questions with no student (nothing is saved)
  const KINDS = ['read_rhythms', 'play_notes', 'write_notes', 'read_notes', 'terms_and_symbols', window.LEGACY_KEY_CLIMB ? 'name_keysigs' : 'keysig_effect', 'read_solfege', 'read_intervals', null, 'name_keysigs', 'piano_practice', 'piano_perform'];   // the backend's question type for each game, in GAMES order (none for a Coming soon island)
  const SEQ = [null, 'finger', 'write', 'read', 'terms', 'keys', 'solfege', 'intervals', null, 'namekey', 'pianoA', 'pianoB'];
  const STUCK = !!window.HOLD;   // the page can't play this level at all (stages.js, realm-game.js): keep its reason on the title
  const TERM_ALIAS = { double_bar: 'Double bar line', breath: 'Breath mark', pickup: 'Pick-up note', da_capo_al_fine: 'D.C. al Fine' };
  const flat = (x) => String(x).toLowerCase().replace(/[^a-z]/g, '');
  const termOf = (id) => { const nm = flat(TERM_ALIAS[id] || id), i = TERMS.findIndex((t) => flat(t) === nm); return i >= 0 ? i : null; };
  // a backend rhythm ("q e e h", "dh", "qr", with ties between measures) as the game's bars, or null if the game cannot draw it here
  // A rhythm in the backend's notation (its guide, linked from src/backend.js): each token is a duration, w h q e or s, with an
  // r after it for a rest (wr is a whole bar's rest in any meter), d before it for a dot (below a whole note), and 3 after it
  // for an eighth- or quarter-note triplet. It becomes the game's bars, { m, bars, old }: old is the same in the simpler form
  // Chapters 1 and 2 draw (two bars of 4/4 with wholes, halves and quarters), or null when it needs the full staff.
  function rhythmOf(q) {
    const m = { '2/4': 2, '3/4': 3, '4/4': 4 }[q.meter], BASE = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
    if (!m || !Array.isArray(q.measures) || !q.measures.length) return null;
    const bars = [];
    for (const [bi, meas] of q.measures.entries()) {
      const bar = []; let b = 0;
      for (const tok of String(meas.sequence || '').trim().split(/\s+/)) {
        const t = /^(d?)([whqes])(r?)(3?)$/.exec(tok); if (!t) return null;
        const dot = !!t[1], kind = t[2], rest = !!t[3], trip = !!t[4];
        if ((dot && (kind === 'w' || trip)) || (trip && kind !== 'e' && kind !== 'q')) return null;
        const dur = kind === 'w' && rest ? m : BASE[kind] * (dot ? 1.5 : 1) * (trip ? 2 / 3 : 1);
        bar.push(Object.assign({ at: b, dur, kind, rest }, dot ? { dot: true } : {}, trip ? { trip: true } : {})); b += dur;
      }
      if (Math.abs(b - m) > 1e-6) return null;
      beamBar(bar);
      if (meas.tied_to_next) { const a = bar[bar.length - 1]; if (a.rest || bi === q.measures.length - 1) return null; a.tie = true; }
      bars.push(bar);
    }
    const plain = m === 4 && bars.length === 2 && bars.flat().every((x) => 'whq'.includes(x.kind) && !x.dot && !x.tie && !x.trip);
    return { m, bars, old: plain ? bars.map((bar) => bar.map((x) => ({ beat: x.at, d: x.dur, rest: x.rest }))) : null };
  }
  // notes shorter than a quarter (eighths, sixteenths, eighth triplets) that follow each other within one beat are beamed
  // (beam 1 starts a group, 2 continues it); one on its own has a flag (two for a sixteenth)
  function beamBar(bar) {
    const short = (x) => x && !x.rest && (x.kind === 'e' || x.kind === 's'), beat = (x) => Math.floor(x.at + 1e-6);
    for (let k = 0; k < bar.length;) {
      if (!short(bar[k])) { k++; continue; }
      let e = k + 1; while (short(bar[e]) && beat(bar[e]) === beat(bar[k])) e++;
      if (e - k === 1) bar[k].flag = true; else for (let i = k; i < e; i++) bar[i].beam = i === k ? 1 : 2;
      k = e;
    }
  }
  const noteOf = (name) => parseNote(String(name).replace(/^([A-G])s(?=-?\d$)/, '$1#'));
  function shown(g, q) {
    try {
      if (!q || qtype(q.activity) !== KINDS[g]) return null;   // a climb saved before the rename has the old names
      if (g === 0) return rhythmOf(q);
      if (g === 4) return termOf(q.term);
      if (g === 5 || g === 9) return Number.isInteger(q.signature) && Math.abs(q.signature) <= 7 && (g === 5 && !window.LEGACY_KEY_CLIMB || q.mode === 'major' || q.mode === 'minor') && q.clef in KEYPOS ? { sig: q.signature, mode: q.mode, clef: q.clef } : null;
      if (g === 6 || g === 7) return quizOf(g, q);
      if (g === 10 || g === 11) return PIA.lesson(q);
      // the backend writes sharps as Fs4; flats already come as Bb4
      const n = noteOf(q.note);
      return g === 1 && !canFinger(n) ? null : n;
    } catch (e) { return null; }
  }
  // put a question set on the islands not yet played in this climb; sets[g][r] is game g's question for round r
  function place(sets) {
    let n = 0;
    sets.forEach((list, g) => list.forEach((q, r) => {
      const p = posOf(g), j = r * NP + p, v = p >= 0 && j < NS && !st.began.has(j) ? shown(g, q) : null; if (v == null) return;
      if (g === 0) st.rhy[r] = v; else st.seqs[SEQ[g]][r] = v;
      st.bq[g][r] = q; n++;
    }));
    return n;
  }
  // the set fetchSet got, on the islands still empty; true if every island has one
  function fill(lists) {
    const used = GAMES.map(() => 0);
    for (let j = 0; j < NS; j++) {
      const g = gameOf(j), r = lapOf(j); if (!asks(g) || st.bq[g][r]) continue;
      const it = lists && lists[g] && lists[g][used[g]++]; if (!it) return false;
      if (g === 0) st.rhy[r] = it.v; else st.seqs[SEQ[g]][r] = it.v;
      st.bq[g][r] = it.q;
    }
    return true;
  }
  function fromBackend() {
    const rs = BK.resume; BK.resume = null;
    if (rs) {
      // a saved climb, picked up where it stopped: its questions, and its answers so far
      place(rs.questions);
      rs.results.forEach((r, j) => {
        if (r == null || j >= NS) return;
        st.stopRes[j] = r;
        const m = st.stopMarks[j], t = st.tallies[gameOf(j)], saved = Array.isArray(rs.marks) && rs.marks[j];
        if (saved && Number.isFinite(saved.c) && Number.isFinite(saved.n) && saved.n > 0 && saved.c >= 0 && saved.c <= saved.n) { m.c = saved.c / saved.n; m.n = 1; }   // (older climbs counted every rhythm note)
        else if (!GAMES[gameOf(j)].unscored) { m.c = r ? 1 : 0; m.n = 1; } // Older saved climbs contain only correct/incorrect results.
        t.c += m.c; t.n += m.n; st.reach = Math.max(st.reach, j);
      });
      LINK.tell('Picked up the saved climb where it stopped.');
    }
    const ok = fill(BK.qs);
    BK.qs = null;   // request another set only when the player chooses to climb again
    return ok;
  }
  // The game never makes up its own questions: every island plays one the backend sent. Until a full set is here (BK.qs)
  // the title has no Begin, and if none can come, window.HOLD says why on the title instead.
  // An island that asks nothing needs no question: a Coming soon sign, or the Fingering Trainer with no chart (it is skipped).
  const asks = (g) => !GAMES[g].soon && (g !== 1 || hasChart());
  const holdOn = (t1, t2 = '') => { window.HOLD = [t1, t2]; LINK.tell(`${t1} ${t2}`.trim(), true); };
  // the instrument's fingerings, read from the backend for every climb; false (and the title says why) if they can't be. There is no
  // built-in copy to fall back on.
  async function loadFing(inst) {
    if (BK.noInst || posOf(1) < 0 || !asks(1)) return true;
    try { inst.fing = await LINK.fingerings(inst.key); return true; }
    catch (err) { console.error('Backend fingerings:', err); if (st.inst === inst) holdOn(`The fingerings for ${inst.name} could not be read (${err.message}).`, 'Reload the page to try again.'); return false; }
  }
  // the next climb's questions, as each game's playable ones in order; a short set is topped up (three asks at most)
  async function fetchSet() {
    const my = ++BK.asks; BK.qs = null;
    if (await LINK.savesFinished() === false) { holdOn('An answer could not be saved.', 'Reload before starting another climb.'); return; }
    if (my !== BK.asks) return;
    if (STUCK) return;
    window.HOLD = null;   // (what stopped the last instrument may not stop this one)
    if (!await loadFing(st.inst) || my !== BK.asks || STUCK) return;
    const need = (g) => (posOf(g) >= 0 && asks(g) ? roundsOf(g) : 0), lists = GAMES.map(() => []), noChart = new Set();   // (noChart: notes sent whose fingerings the chart can't show)
    const instId = BK.noInst ? null : instIdOf(st.inst);
    if (!BK.noInst && instId == null) { holdOn(`The backend's instrument list has no ${st.inst.name}.`, 'Choose another instrument.'); return; }
    for (let tries = 0; tries < 3; tries++) {
      const counts = {}; KINDS.forEach((k, g) => { const n = need(g) - lists[g].length; if (n > 0 && BK.types.includes(k)) counts[k] = g === 1 ? 4 * n : n; });   // (spare fingerings: a few notes have no chart here)
      if (!Object.keys(counts).length) break;
      let qs;
      try { qs = await LINK.questions(counts, instId); }
      catch (err) { console.error('Backend questions:', err); if (my === BK.asks) holdOn(`The backend sent no questions (${err.message}).`, 'Reload the page to try again.'); return; }
      if (my !== BK.asks) return;
      // never play another instrument's questions, and never change the instrument unasked
      if (instId && qs.instrument != null && +qs.instrument !== instId) { holdOn(`The backend sent questions for ${LINK.instKey(qs.instrument) || 'instrument ' + qs.instrument}, not ${st.inst.name}.`, 'Choose another instrument, or reload the page.'); return; }
      KINDS.forEach((k, g) => qs.forEach((q) => { if (q && q.activity === k) { const v = shown(g, q); if (v != null) lists[g].push({ q, v }); else if (g === 1) { try { noChart.add(sci(noteOf(q.note))); } catch (e) { /* not a note: the question is at fault, not its fingering */ } } } }));
    }
    const short = PLAYED.filter((g) => lists[g].length < need(g));
    if (short.length) { const no = [...noChart], why = short.includes(1) && no.length;   // (the backend did send these: its fingerings are the reason)
      holdOn(why ? `The ${st.inst.name} chart can't show a fingering for ${no.slice(0, 4).join(', ')}${no.length > 4 ? ` and ${no.length - 4} more` : ''}.` : `The backend sent too few questions for level ${CH.n} on ${st.inst.name}.`, 'Short: ' + short.map((g) => `${GAMES[g].name} ${lists[g].length} of ${need(g)}`).join(', ')); return; }
    BK.qs = lists;
    const asked = STAGES.filter((_, j) => asks(gameOf(j))).length;
    LINK.tell(!asked ? `Level ${CH.n}'s games are coming soon, so it has no questions yet.` : `All ${asked === NS ? NS : asked + ' playable'} islands have questions from the backend (level ${CH.n}${BK.noInst ? '' : ', ' + st.inst.name}).`);
  }
  // an instrument by its backend id, and back, through the backend's catalogue (LINK.instruments, loaded before the game is built)
  const instFor = (id) => INST.find((i) => i.key === LINK.instKey(id)) || null, instIdOf = (inst) => LINK.instId(inst.key);
  // the course's default instrument (the backend's default_instrument_id), or null; notes whether the course needs one at all
  async function courseDefault() {
    const info = await LINK.courseInfo().catch(() => null);
    BK.noInst = !!info && info.requires_instrument != null && +info.requires_instrument === 0;
    return (info && instFor(info.default_instrument_id)) || null;
  }
  // no student: the climb saved in this browser's backend session for this course and instrument, if any (LINK.anonymous)
  async function anonLookup() {
    BK.best = new Array(NS).fill(null);
    const inst = st.inst, a = await LINK.anonymous(BK.noInst ? null : instIdOf(inst));
    if (st.inst !== inst) return;
    recallBest(a); if (G.mode !== 'title') return;
    const rs = a && a.resume; BK.resume = null; startAt = first;
    if (rs && rs.inst === inst.key && rs.ids.length === NS && rs.ids.every((id, j) => id === STAGES[j].id) && Array.isArray(rs.questions)) {
      BK.resume = rs; startAt = Math.max(0, resumeAt(rs));
      LINK.tell(`A climb saved in this browser will pick up at island ${startAt + 1}.`);
    }
    if (rs && !BK.resume) { holdOn('This instrument has a saved climb with a different layout.', 'Reload with that instrument selected to resume it.'); return; }
    if (!BK.resume) restoreLevelSummary(a);
  }
  // Older playthroughs kept only the latest level's questions, but retained each level's outcomes in the summary.
  // Recover those outcomes with a fresh question set when the summary still matches this climb's playable islands.
  function restoreLevelSummary(session) {
    const summaries = session && session.playthrough && session.playthrough.summary && session.playthrough.summary.levels;
    const level = Array.isArray(summaries) && summaries.find((x) => x.level === CH.n);
    const indices = STAGES.map((_, j) => j).filter((j) => asks(gameOf(j)));
    if (!level || !Array.isArray(level.questions) || level.questions.length !== indices.length || !level.questions.some((r) => r === true || r === false) || !level.questions.some((r) => r == null) || !level.questions.every((r) => r == null || typeof r === 'boolean')) return;
    const results = new Array(NS).fill(null);
    indices.forEach((j, i) => { results[j] = level.questions[i]; });
    BK.resume = { questions: GAMES.map(() => []), results };
    if (!params.has('stage')) startAt = indices.find((j) => results[j] == null);
    LINK.tell(`Restored level ${CH.n}'s saved answers with a fresh set of questions.`);
  }
  // The best result on each island over every climb: { c: its score, 0 to 1, ok: ever answered right }, or null if never
  // answered. Climbing again never lowers it. It is saved with the climb, and the level's snapshot (report) is made from it,
  // so the teacher console shows each island's best.
  BK.best = new Array(NS).fill(null);
  const better = (a, b) => (a && b ? { c: Math.max(a.c, b.c), ok: a.ok || b.ok } : a || b || null);
  // the saved climb's bests, joined to any made since the page loaded
  function recallBest(session) {
    const was = new Array(NS).fill(null), c = session && session.last;
    if (c && c.inst === st.inst.key && Array.isArray(c.ids) && c.ids.length === NS && c.ids.every((id, j) => id === STAGES[j].id)) {
      for (let j = 0; j < NS; j++) {
        const b = Array.isArray(c.best) ? c.best[j] : null, m = Array.isArray(c.marks) ? c.marks[j] : null, r = c.results[j];
        if (b && b.c >= 0 && b.c <= 1) was[j] = { c: +b.c, ok: !!b.ok };
        else if (r != null && !GAMES[gameOf(j)].unscored) was[j] = { c: m && m.n > 0 && m.c >= 0 && m.c <= m.n ? m.c / m.n : r ? 1 : 0, ok: !!r };   // (climbs saved before v47 have no best)
      }
    } else if (!c) {
      // a playthrough that kept only the level's outcomes (see restoreLevelSummary)
      const p = session && session.playthrough, level = p && p.summary && (p.summary.levels || []).find((x) => x.level === CH.n);
      const indices = STAGES.map((_, j) => j).filter((j) => asks(gameOf(j)));
      if (level && Array.isArray(level.questions) && level.questions.length === indices.length) indices.forEach((j, i) => { const r = level.questions[i]; if (typeof r === 'boolean') was[j] = { c: r ? 1 : 0, ok: r }; });
    }
    BK.best = was.map((b, j) => better(b, BK.best[j]));
  }
  function keepBest(j) {
    const m = st.stopMarks[j]; if (m && m.n) BK.best[j] = better(BK.best[j], { c: m.c / m.n, ok: !!st.stopRes[j] });
  }
  // the best results as tallies, one per game
  const bestTallies = () => GAMES.map((_, g) => BK.best.reduce((t, b, j) => (b && gameOf(j) === g ? { c: t.c + b.c, n: t.n + 1 } : t), { c: 0, n: 0 }));
  const resumeComplete = (rs) => rs && STAGES.every((_, j) => {
    const g = gameOf(j), r = lapOf(j);
    return !asks(g) || (Array.isArray(rs.questions[g]) && shown(g, rs.questions[g][r]) != null);
  });
  // how far the course's level has come in each type (the answer cards of Read Solfege and Read Intervals)
  LINK.course().then((c) => { const l = c && (c.levels || []).find((x) => +x.level === CH.n); BK.prog = l && l.activity_progression_levels; }).catch(() => {});
  const prepareQuestions = async () => {
    const inst = st.inst, my = BK.asks;
    if (BK.resume && (!await loadFing(inst) || st.inst !== inst || my !== BK.asks)) return;   // (a saved note is only playable with its fingering)
    if (resumeComplete(BK.resume)) BK.qs = GAMES.map(() => []); else fetchSet();
  };
  const noInstFor = (s) => (s.instrument_id != null ? [`${s.name}'s instrument, ${s.instrument_name || LINK.instKey(s.instrument_id) || s.instrument_id}, is not on this course,`, 'so it has no questions to play.'] : [`${s.name} has no instrument and the course names no default,`, 'so it has no questions to play.']);
  LINK.session().then(async (s) => {
    if (!s) {
      if (window.HOLD) return;
      // A requested sandbox student must never fall back to an anonymous climb.
      if (params.has('sandbox') && /^[1-9]\d*$/.test(params.get('studentid') || '')) return;
      // no student: the questions still come from the backend, for this page's course (?courseid) and the chosen instrument;
      // answers are not saved (there is no playthrough without a student)
      // (a test student whose playthrough could not be looked up plays this way too, on their own instrument)
      const types = await LINK.levelTypes().catch(() => null), want = window.BACKEND && window.BACKEND.student;
      if (STUCK) return;
      const own = want && (want.instrument_id != null ? instFor(want.instrument_id) : await courseDefault());
      if (want && !own && !BK.noInst) { holdOn(...noInstFor(want)); return; }
      if (own) { st.inst = own; window.STUDENT_INST = own.key; dispatchEvent(new CustomEvent('studentinstrument', { detail: own.key })); if (G.mode === 'title') toTitle(); }
      if (!Array.isArray(types)) { holdOn(`The backend did not say what level ${CH.n} plays.`, 'Reload the page to try again.'); return; }
      // with no student: the instrument chosen in the menu (here or on the map), if the course has it; else the course's default
      if (!want) {
        const def = await courseDefault();
        const chosen = INST.find((i) => i.key === saved.inst);
        if (!def && !chosen && !BK.noInst) { holdOn('The course names no default instrument.', 'Choose one in the menu.'); BK.on = BK.anon = true; BK.types = types; return; }
        if (!chosen && def && def !== st.inst) { st.inst = def; dispatchEvent(new CustomEvent('instrumentset', { detail: def.key })); if (G.mode === 'title') toTitle(); }
      }
      BK.on = true; BK.anon = true; BK.types = types;
      if (!want) await anonLookup();
      if (window.HOLD) return;
      prepareQuestions();
      if (!want && !PLAYED.every((g) => GAMES[g].soon)) LINK.tell(`No student: questions from the backend for course ${COURSE_ID}${BK.noInst ? '' : ', ' + st.inst.name}, level ${CH.n}.`);
      return;
    }
    // the student's instrument, or with none the course's default
    if (STUCK) return;
    const selected = s.student.instrument_id == null ? await courseDefault() : instFor(s.student.instrument_id);
    const inst = selected || (BK.noInst ? st.inst : null);
    if (!inst) { holdOn(...noInstFor(s.student)); return; }
    BK.on = true; BK.types = s.types;
    if (st.inst !== inst) { st.inst = inst; if (G.mode === 'title') toTitle(); }
    if (!BK.noInst) { window.STUDENT_INST = inst.key; dispatchEvent(new CustomEvent('studentinstrument', { detail: inst.key })); }
    recallBest(s);
    const rs = s.resume;
    if (rs && rs.inst === inst.key && rs.ids.length === NS && rs.ids.every((id, j) => id === STAGES[j].id) && Array.isArray(rs.questions)) BK.resume = rs;
    if (rs && !BK.resume) { holdOn('The saved climb has a different layout.', 'Its progress is preserved; reload to resume it.'); return; }
    if (!BK.resume) restoreLevelSummary(s);
    prepareQuestions();   // a complete saved set needs no new questions
    LINK.tell(`${s.student.name}: ${s.course.course_name}${BK.noInst ? '' : ', ' + inst.name}, level ${CH.n}.${BK.resume ? ' A saved climb will pick up where it stopped.' : ''}`);
  });
  // one answer to a backend question: saved with the climb so far and the level's snapshot
  function report(j) {
    const g = gameOf(j), q = BK.on && st.bq[g] && st.bq[g][lapOf(j)], ok = st.stopRes[j];
    if (!q || ok == null) return;
    let answer;
    if (qtype(q.activity) === 'read_rhythms') {
      const b = st.sub && st.sub.barOk; if (!b || b.length !== q.measures.length) return;
      answer = { activity: 'read_rhythms', meter: q.meter, measures: q.measures.map((x, i) => Object.assign({ measure_item_id: x.measure_item_id, correct: b[i] }, x.tied_to_next ? { tied_to_next: true } : {})) };
    } else answer = { item_id: q.item_id, outcome: ok ? 'correct' : 'wrong' };
    const ours = STAGES.map((_, k) => k).filter((k) => st.bq[gameOf(k)][lapOf(k)]), questions = ours.map((k) => (BK.best[k] ? BK.best[k].ok : null));
    LINK.save({ chapter: CH.n, inst: st.inst.key, ids: STAGES.map((x) => x.id), questions: st.bq, results: st.stopRes.map((r) => (r == null ? null : !!r)), asked: ours, marks: st.stopMarks.map(({ c, n }) => ({ c, n })), best: BK.best },
      { level: CH.n, complete: questions.every((r) => r != null), questions, percentage: finalPct(bestTallies()) }, answer);
  }

  // ---------------------------------------------------------------- flow: title, flights, islands, the ending
  const at = (dt, fn) => st.events.push({ t: G.t + dt, fn });
  const atAudio = (audioT, fn) => st.events.push({ t: toAmb(audioT), fn });
  function say(msg, kind = '') { st.msg = msg; st.msgKind = kind; }
  // a flight is a list of [seconds, story time] keys; story time moves straight between them, the camera path does the easing
  function flyTo(from, to, dur, then) { flyPath([[0, from], [dur, to]], then); }
  function flyPath(keys, then) { G.mode = 'fly'; st.fly = { keys, t0: G.t, then }; }
  // island j plays game PLAYED[j % NP] (an index into GAMES) in round floor(j / NP); posOf(g) is game g's place in each round
  const NP = PLAYED.length, posOf = (g) => PLAYED.indexOf(g), gameOf = (j) => PLAYED[j % NP], lapOf = (j) => Math.floor(j / NP);
  const ROUNDS = Math.ceil(NS / NP), roundsOf = (g) => Math.ceil((NS - posOf(g)) / NP);   // a short last round leaves some games one fewer
  const STAGES = window.STAGES = isl.map((_, j) => ({ id: `ch${CH.n}-${GAMES[gameOf(j)].key}-${lapOf(j) + 1}`, chapter: CH.n, game: GAMES[gameOf(j)].name, round: lapOf(j) + 1, number: j + 1, count: NS }));
  const tell = (name, detail) => dispatchEvent(new CustomEvent(name, { detail }));
  const playing = (j) => { window.STAGE = j == null ? null : STAGES[j]; tell('stagechange', window.STAGE); };
  let startAt = Math.max(0, STAGES.findIndex((x) => x.id === PLAN.start));
  if (PLAN.start && STAGES[startAt].id !== PLAN.start) console.warn(`No stage ${PLAN.start} in this climb; starting at the first.`);
  const first = startAt;
  window.STAGE = null; tell('stages', STAGES);
  // one exercise per round for each game, made three at a time (two new, one review)
  const perRound = (make) => { let out = make(); while (out.length && out.length < ROUNDS) out = out.concat(make()); return out.slice(0, ROUNDS); };
  // the chapter's scenery listens to the game through these hooks (see SIG in realm-game.js)
  const sig = (name, ...a) => R1.sig && typeof R1.sig[name] === 'function' && R1.sig[name](...a);
  // the chapter's terms as indices into TERMS: the ones this unit adds, and earlier units' for review
  const termIds = (names) => names.map((nm) => TERMS.indexOf(nm)).filter((j) => j >= 0);
  const termPool = () => { const t = chapterTerms(st.inst.clef); return { fresh: termIds(t.fresh), review: termIds(t.review) }; };
  function termSeq() { const t = termPool(); if (!t.review.length) return shuffle(t.fresh).slice(0, 3); const f = shuffle(t.fresh).slice(0, 2); return shuffle(f.concat(shuffle(t.review).slice(0, 3 - f.length))); }
  function resetJourney() {
    clearFlightProps(); clearDeparture();
    st.events = []; st.fly = null; st.sub = null; say('');
    st.tallies = GAMES.map(() => ({ c: 0, n: 0 })); st.skipped = GAMES.map(() => false); st.stopRes = new Array(NS).fill(null); st.stop = 0;
    st.stopMarks = Array.from({ length: NS }, () => ({ c: 0, n: 0 })); st.reach = 0;
    st.seqs = { finger: [], write: [], read: [], terms: [], keys: [], solfege: [], intervals: [], namekey: [], pianoA: [], pianoB: [] }; st.rhythmPrev = '';   // filled from the backend (fromBackend)
    st.rhy = []; st.bq = GAMES.map(() => []); st.began = new Set(); BK.climb++;
    G.doneAt = new Array(NS).fill(-1); G.endTau = -1; G.finAt = null; G.summaryFade = 0; G.summitFinished = false;
    resetTiles(); PLAYED.forEach((g, k) => placeProps(g, k));
    WS.free = false; WS.pos.copy(restOf(0));
  }
  function begin() {
    if (window.HOLD || !BK.qs) return;   // no questions to play (yet): see fetchSet
    audio(); snd.gliss(['Bb3', 'D4', 'F4', 'Bb4', 'C5', 'D5', 'F5', 'Bb5'], 0.2, 0.08); snd.play('sparkle', { gain: 0.25 }, now() + 1.6); snd.gust(2.6, 0.1);
    resetJourney(); fromBackend();
    const k = startAt; startAt = 0;      // a chosen starting stage counts once; climbing again starts at the foot
    if (k) { for (let i = 0; i < k; i++) histAt(i); propsNear(k); flightRange = [0, k]; flightEnds = [-1, k]; showFlightProps(0.3); wispTo(restOf(k), 3, 0.15); }
    flyTo(0.3, hold(k), 2.9 + 0.1 * k, () => startStop(k));
  }
  // clear a game's last result off its props before they appear on the next island
  function tidy(g) {
    if (g === 0) { R1.notes.forEach((n) => { tintTo(n.g.userData.mat, C.lit); set(n.g.userData.mat, 0); }); R1.stoneAt = [-9, -9, -9, -9]; }
    if (g === 1) { R2.gems.forEach((o) => { o.on = o.want = false; tintTo(o.pearl, C.lit); set(o.pearl, 0); }); clear(R2.noteG); }
    if (g === 2) { clear(R3.noteG); clear(R3.accG); clear(R3.askG); R3.seals.forEach((sg) => set(sg.userData.mat, 0)); R3.qPath = null; R3.ring = null; R3.inkAt = -1; R3.stampAt = -1; R3.crisp = R3.dots = null; }
    if (g === 3) { clear(R4.noteG); R4.shields.forEach((q) => { tintTo(q.userData.mat, '#e05200'); set(q.userData.mat, 0); }); }
    if (g === 5) { clear(R6.dyn); R6.spots.forEach((o) => { o.mark.visible = o.hit.visible = false; }); set(R6.panelM, 0); set(R6.lockM, 0); }
    if (g === 9) { clear(RK.dyn); RK.keys.forEach((kg) => { const u = kg.userData; u.turnAt = -9; u.hitAt = -9; u.body.rotation.y = 0; tintTo(u.tagMat, C.lit); set(u.tagMat, 0); }); set(RK.panelM, 0); }
    if (QUIZ[g]) { clear(QUIZ[g].dyn); QUIZ[g].cards.forEach((q) => { tintTo(q.userData.mat, C.lit); set(q.userData.mat, 0); }); }
    if (g === 4) { clear(R5.dyn); R5.hlMats = []; tiles.forEach((tb) => { tintTo(tb.userData.mat, C.lit); set(tb.userData.mat, 0); }); }
  }
  // Keep a non-interactive picture of the departing props when the next island uses the same set.
  // Labels own their geometry and textures, which the next question may dispose while the picture is still visible.
  let departure = null, flightRange = null, flightEnds = null;
  const flightProps = new Map();
  const hiddenFlightProps = new Map();
  function discardPicture(picture) {
    picture.parent.remove(picture);
    picture.traverse((o) => { if (o.userData.snapshotLabel) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    (picture.userData.neutralMaterials || []).forEach((m) => m.dispose());
  }
  function clearDeparture() {
    if (!departure) return;
    discardPicture(departure);
    departure = null;
  }
  function copyProps(g, neutral = false) {
    const omit = neutral ? new Set([
      ...(g === 0 ? [R1.faceDyn, R1.dynRoot] : []),
      ...(g === 1 ? [R2.clefG, R2.noteG, R2.keysG, R2.nameG, R2.plText] : []),
      ...(g === 2 ? [R3.clefG, R3.askG, R3.noteG, R3.accG] : []),
      ...(g === 3 ? [R4.clefG, R4.noteG, ...R4.shields.map((q) => q.userData.labelG)] : []),
      ...(g === 4 ? [R5.dyn, ...tiles.map((q) => q.userData.label)] : []),
      ...(g === 5 ? [R6.dyn, R6.marks] : []),
      ...(g === 9 ? [RK.dyn, ...RK.keys.map((q) => q.userData.labelG)] : []),
      ...(QUIZ[g] ? [QUIZ[g].dyn, ...QUIZ[g].cards.map((q) => q.userData.labelG)] : []),
    ]) : null;
    // Answer feedback materials are shared by the live prop. Give neutral pictures their own
    // resting colours so resetting them does not erase feedback on the island being left.
    const feedback = neutral ? new Set([
      ...(g === 1 ? R2.gems.map((q) => q.pearl) : []),
      ...(g === 2 ? R3.seals.map((q) => q.userData.mat) : []),
      ...(g === 3 ? R4.shields.map((q) => q.userData.mat) : []),
      ...(g === 4 ? tiles.map((q) => q.userData.mat) : []),
      ...(g === 5 ? [R6.panelM, R6.lockM] : []),
      ...(g === 9 ? [RK.panelM, ...RK.keys.map((q) => q.userData.tagMat)] : []),
    ]) : null;
    const neutralMaterials = new Map();
    const copy = (o) => {
      const data = o.userData; o.userData = {};
      let c; try { c = o.clone(false); } finally { o.userData = data; }
      // An unprepared Name the Key prop must not retain the last answer's turn.
      if (neutral && g === 9 && RK.keys.some((key) => key.userData.body === o)) c.rotation.y = 0;
      if (data.isLabel) { c.geometry = o.geometry.clone(); c.material = o.material.clone(); if (o.material.map) c.material.map = o.material.map.clone(); c.userData.snapshotLabel = true; }
      else if (feedback && feedback.has(o.material)) {
        if (!neutralMaterials.has(o.material)) {
          const m = o.material.clone(), u = o.material.userData;
          m.color.copy(u.c0); m.emissive.copy(u.e0); m.emissiveIntensity = u.rest;
          neutralMaterials.set(o.material, m);
        }
        c.material = neutralMaterials.get(o.material);
      }
      o.children.forEach((child) => { if (!omit || !omit.has(child)) c.add(copy(child)); });
      return c;
    };
    const picture = copy(props[g]);
    if (neutralMaterials.size) picture.userData.neutralMaterials = [...neutralMaterials.values()];
    return picture;
  }
  function keepDeparture(g) {
    clearDeparture();
    departure = copyProps(g); props[g].parent.add(departure);
  }
  function clearFlightProps() {
    flightProps.forEach(discardPicture); flightProps.clear();
    hiddenFlightProps.forEach((visible, prop) => { prop.visible = visible; }); hiddenFlightProps.clear();
    flightRange = flightEnds = null;
  }
  // Until the next question is prepared, show its prop without the previous question's contents.
  function showUnpreparedDestination(j) {
    const g = gameOf(j), prop = props[g];
    if (GAMES[g].soon || prop.parent !== isl[j].g) return;
    const picture = copyProps(g, true);
    hiddenFlightProps.set(prop, prop.visible); prop.visible = false;
    isl[j].g.add(picture); flightProps.set(j, picture);
  }
  // Keep pictures only on the two islands the camera is passing, in either direction.
  function showFlightProps(tau) {
    if (!flightRange) return;
    let i = 0; while (i + 1 < NS && tau >= T.arrive[i + 1]) i++;
    // Every island ahead of the camera's departure, including its destination, stays unprepared.
    const neutral = (j) => flightEnds && j !== flightEnds[0];
    hiddenFlightProps.forEach((visible, prop) => { if (!isl.some((island, j) => island.g === prop.parent && neutral(j))) { prop.visible = visible; hiddenFlightProps.delete(prop); } });
    PLAYED.forEach((g) => { const prop = props[g], j = isl.findIndex((island) => island.g === prop.parent); if (j >= 0 && neutral(j) && !hiddenFlightProps.has(prop)) { hiddenFlightProps.set(prop, prop.visible); prop.visible = false; } });
    const wanted = [i, i + 1].filter((j) => j >= flightRange[0] && j <= flightRange[1] && j < NS && !GAMES[gameOf(j)].soon && (neutral(j) || props[gameOf(j)].parent !== isl[j].g) && (!departure || departure.parent !== isl[j].g));
    flightProps.forEach((picture, j) => { if (!wanted.includes(j)) { discardPicture(picture); flightProps.delete(j); } });
    wanted.forEach((j) => { if (!flightProps.has(j)) { const picture = copyProps(gameOf(j), neutral(j)); if (hiddenFlightProps.has(props[gameOf(j)])) picture.visible = hiddenFlightProps.get(props[gameOf(j)]); isl[j].g.add(picture); flightProps.set(j, picture); } });
  }
  // each game's props go to the island where it is played next from island k
  const propsNear = (k) => { const s0 = NP === 1 ? k : Math.max(0, k - 1); PLAYED.forEach((g, p) => { tidy(g); let i = s0 + (((p - s0) % NP) + NP) % NP; if (i >= NS) i -= NP; placeProps(g, i); }); };
  function startStop(j) {
    clearFlightProps(); clearDeparture();
    const g = gameOf(j);
    if (NP === 1 && j > 0) tidy(g);
    G.mode = 'play'; G.island = j; G.tau = hold(j); st.stop = j; st.q = lapOf(j); st.captionAt = G.t; say('');
    st.reach = Math.max(st.reach, j); st.began.add(j); histAt(j); playing(j);
    wispTo(restOf(j), 0.6, 0.2); sig('onStop', j);
    if (GAMES[g].soon) setupSoon(); else [setupRhythm, setupFinger, setupWrite, setupRead, setupTerms, setupKeys, setupQuiz, setupQuiz, null, setupNameKey, () => PIA.setup(10), () => PIA.setup(11)][g]();
  }
  // back (or forward again) to an island already reached: a finished dot, a swipe, or the browser's back gesture.
  // The island is played again, and its new answer replaces the old one in the score.
  // For testing (on for now; take it out before the game moves to its final home): every dot, swipe and the [ and ] keys
  // can go to any island, including ones not reached yet. ?skip=0 turns it off, to play as students will.
  const SKIP = params.get('skip') === '1';
  const canJump = (k) => G.mode === 'play' && !st.fly && k >= 0 && k <= (SKIP ? NS - 1 : st.reach) && k !== st.stop && !(st.sub && st.sub.drag);
  function jumpTo(k) {
    if (!canJump(k)) return false;
    const from = st.stop;
    st.events = []; st.sub = null; say(''); sig('onLeave', from);
    const dur = Math.min(3.6, 1.5 + 0.2 * Math.abs(k - from));
    snd.gust(dur, 0.1); snd.gliss(k < from ? ['G5', 'F5', 'D5', 'C5', 'Bb4', 'G4', 'F4'] : ['F4', 'G4', 'Bb4', 'C5', 'D5', 'F5', 'G5'], 0.085, 0.07, now() + 0.2);
    // halfway, out of sight of both islands, each game's props move to the island where it is played next from k
    if (gameOf(from) === gameOf(k)) keepDeparture(gameOf(from));
    flightRange = [Math.min(from, k), Math.max(from, k)]; flightEnds = [from, k]; showFlightProps(G.tau);
    at(dur / 2, () => propsNear(k));
    flyTo(G.tau, hold(k), dur, () => startStop(k));
    wispTo(restOf(k), dur * 0.85, 0.15);
    return true;
  }
  const swipe = (dir) => jumpTo(st.stop + (dir < 0 ? -1 : 1));
  // each island is a page in the browser's history, so the back button and the iPad's edge swipe go back an island
  const H_ = { idx: -1, top: -1 };
  function histAt(j) {
    try {
      if (j === H_.idx) return;
      if (H_.idx >= 0 && j <= H_.top) { const d = j - H_.idx; H_.idx = j; history.go(d); return; }
      history[H_.idx < 0 ? 'replaceState' : 'pushState']({ isl: j }, ''); H_.idx = H_.top = j;
    } catch (e) {}
  }
  try {
    history.replaceState(Object.assign({}, history.state, { isl: -1 }), '');
    addEventListener('popstate', (e) => { const k = e.state && typeof e.state.isl === 'number' ? e.state.isl : -1; const was = H_.idx; H_.idx = k; if (k >= 0 && k !== st.stop && k !== was) jumpTo(k); });
  } catch (e) {}
  // percentage correct: questions answered right, or for rhythms, notes tapped in time (extra taps count as misses)
  // best results, per instrument and chapter (Chapter 1 keeps the key it has always used)
  const bestKey = () => (CH.n === 1 ? st.inst.key : `ch${CH.n}:${st.inst.key}`);
  const pctOf = (t) => (t.n ? Math.round(100 * t.c / t.n) : 0);
  // An island scores one point, or for a rhythm the share of it tapped right, however many notes it has. Each game's islands
  // make one percentage, and the climb's is the average of its games', so every game counts the same however many islands it has.
  // A revisit replaces its previous score only when the player actually answers again.
  const mark = (c) => { const t = st.tallies[gameOf(st.stop)], m = st.stopMarks[st.stop]; t.c += c - m.c; t.n += 1 - m.n; m.c = c; m.n = 1; };
  const finalPct = (tallies = st.tallies) => { const on = tallies.filter((t) => t.n); return on.length ? Math.round(100 * on.reduce((a, t) => a + t.c / t.n, 0) / on.length) : 0; };
  // one exercise is done: light the island's crystal, then swoop on up the stair
  function saveBest() {
    const best = ((saved.bestPct = saved.bestPct || {})[bestKey()] = saved.bestPct[bestKey()] || []);
    bestTallies().forEach((tl, i) => { if (tl.n) best[i] = Math.max(best[i] == null ? 0 : best[i], pctOf(tl)); }); persist();
  }
  function finishStop() {
    const j = st.stop; if (st.sub && st.sub.kind === 'done') return;
    keepBest(j); report(j);
    G.doneAt[j] = G.t; snd.play('sparkle', { gain: 0.42 }); snd.play('bell', { gain: 0.24, f: ['Bb5', 'C6', 'D6', 'Eb6', 'F6', 'G6'][gameOf(j)] || 'C6' });
    st.sub = { kind: 'done' };
    at(1.4, () => leaveStop(j));
  }
  function skipStop(why) { st.skipped[gameOf(st.stop)] = true; st.sub = { kind: 'done' }; say(why); const j = st.stop; at(st.q ? 1.6 : 2.8, () => leaveStop(j)); }
  function leaveStop(j) {
    if (st.stop !== j) return;
    st.sub = null; say(''); sig('onLeave', j);
    if (j < NS - 1) {
      // the game played two islands up was last played behind, out of sight: its props go ahead to that island before it comes into view
      const k = j + 2; if (NP > 2 && k < NS && k >= NP) { tidy(gameOf(k)); placeProps(gameOf(k), k); }
      if (NP <= 2) {
        const next = j + 1, g = gameOf(next);
        if (NP === 1) keepDeparture(g);
        else tidy(g);
        placeProps(g, next);
      }
      showUnpreparedDestination(j + 1);
      const runs = [['F4', 'G4', 'Bb4', 'C5', 'D5', 'F5', 'G5'], ['G4', 'Bb4', 'C5', 'D5', 'F5', 'G5', 'Bb5'], ['Bb4', 'C5', 'D5', 'F5', 'G5', 'Bb5', 'C6'], ['C5', 'D5', 'F5', 'G5', 'Bb5', 'C6', 'D6']];
      snd.gust(1.1, 0.12); snd.gliss(runs[j % 4], 0.085, 0.07, now() + 0.5);
      flyPath([[0, G.tau], [0.6, T.leave[j]], [2.8, T.arrive[j + 1]], [3.4, hold(j + 1)]], () => startStop(j + 1));
      // the guide goes up to the next island: the wisp flies, the dragon hops up the stones (a sound on each landing, wing beats on the glide)
      at(0.5, () => { const lands = hopTo(j + 1, 2.6), t0 = now(); lands.forEach((d, k) => snd.hop(k, lands.length, t0 + d)); if (lands.length > 1) for (let f = 0; f < 4; f++) snd.flap(t0 + lands[lands.length - 2] + 0.12 + f * 0.267); });
    } else if (R1.sig && R1.sig.summit) summit(); else finale();
  }
  // the chapter's own summit moment, before the chapter's finish (Enter, Space or a click skips it)
  function summit() {
    const S = R1.sig.summit; G.mode = 'summit'; G.summitAt = G.t; st.summitDone = false; st.captionAt = G.t;
    snd.play('riser', { gain: 0.22, dur: 2.2 }); snd.gliss(['Bb3', 'D4', 'F4', 'Bb4', 'D5', 'F5', 'Bb5'], 0.18, 0.07, now() + 0.6);
    if (S.start) S.start();
    at(S.dur, endSummit);
  }
  function endSummit() { if (G.mode !== 'summit' || st.summitDone) return; st.summitDone = true; G.summitFinished = true; finale(true); }
  function finale(fromSummit = false) {
    // the eight cards turn to light and fly together; where they meet, the chapter's finish ignites (finale.js)
    const start = () => {
      G.mode = 'finale'; G.endTau = T.lift; st.endStart = G.finAt = G.t; launchTiles();
      snd.play('riser', { gain: 0.28, dur: 1.3 }); snd.gust(1.6, 0.1, now() + 0.1);
      tiles.forEach((_, j) => { snd.play('swish', { gain: 0.2, dur: 0.3 }, now() + j * T.gap); snd.pluck(['Bb3', 'D4', 'F4', 'Bb4', 'D5', 'F5', 'Bb5', 'D6'][j], 0.5, 0.07, now() + j * T.gap + 0.1); });
      const ti = now() + FIN.IGN; snd.play('stamp', { gain: 0.4 }, ti - 0.03); snd.play('ding', { gain: 0.4, f: 'Bb5' }, ti); snd.play('ding', { gain: 0.28, f: 'F6' }, ti);
      FIN.sound(snd, ti);
      [2.3, 2.6, 3.1].forEach((d, i) => { snd.play('pop', { gain: 0.24, f: 520 + i * 90 }, ti + d); snd.pluck(['Bb4', 'D5', 'F5'][i], i === 2 ? 1.5 : 0.6, 0.1, ti + d); });
    };
    if (fromSummit) start(); else flyPath([[0, G.tau], [0.7, T.lift - 0.01], [1.2, T.lift]], start);
  }
  const tileStart = (j) => T.lift + j * T.gap;
  function toTitle() {
    resetJourney(); playing(null); G.mode = 'title'; G.tau = 0.3;
  }

  // ---------------------------------------------------------------- 1. Read Rhythms
  function genBar() {
    for (;;) {
      const out = []; let b = 0;
      while (b < 4) {
        // a whole, a half, a quarter, or (from Chapter 3) a beamed pair of eighths: at most two pairs a bar, so they fit the scroll
        const opts = []; if (b === 0) opts.push([4, 1]); if (b % 2 === 0) opts.push([2, 4]); opts.push([1, 5]);
        if (CH.rhythm.eighths && out.filter((n) => n.pair).length < 2) opts.push(['pair', 5]);
        let r = Math.random() * opts.reduce((s, o) => s + o[1], 0), d = 1;
        for (const [dd, w] of opts) { if ((r -= w) < 0) { d = dd; break; } }
        if (d === 'pair') { out.push({ beat: b, d: 1, pair: true, rest: false }); b += 1; continue; }
        out.push({ beat: b, d, rest: CH.rhythm.rests && Math.random() < (d === 4 ? 0.3 : d === 2 ? 0.3 : 0.22) }); b += d;
      }
      if (out.length > 1 || Math.random() < 0.3) return out;
    }
  }
  // Chapters 1 and 2 draw on the scroll's own staff, unless the backend's rhythm needs more (eighths, dots, ties, other meters)
  function setupRhythm() { const given = st.rhy[st.q] || null; st.sub = { kind: 'rhythm', phase: 'ready', prev: st.rhythmPrev, given }; RH.eighths || (given && !given.old) ? newRhythmG() : newRhythm(); }
  function newRhythm() {
    const s = st.sub, clef = st.inst.clef; let r;
    const sounded = (rr) => rr[0].concat(rr[1]).filter((n) => !n.rest).length, pairs = (rr) => rr[0].concat(rr[1]).filter((n) => n.pair).length;
    if (s.given) r = JSON.parse(JSON.stringify(s.given.old));   // the backend's rhythm
    else do { r = [genBar(), genBar()]; } while (JSON.stringify(r) === s.prev || (r[0].length === 1 && r[1].length === 1) || sounded(r) < 3 || r[0][0].rest || (CH.rhythm.eighths && pairs(r) < 1));
    s.prev = st.rhythmPrev = JSON.stringify(r); s.r = r; s.phase = 'ready'; s.taps = [];
    clear(R1.dynRoot); R1.face.visible = true; R1.dyn = R1.faceDyn; R1.sf = R1.faceSf;   // back on the scroll's own staff
    clear(R1.dyn); R1.notes = []; R1.tapAt = []; R1.stoneAt = [-9, -9, -9, -9];
    putClef(R1.sf, clef, R1.dyn);
    const mid = fromStep(BOTTOM[clef] + 4);
    s.mid = mid; s.onsets = [];
    {
    R1.sf.put('barline', 13.0, 0, M.ink, R1.dyn); R1.sf.put('barline', 20.75, 0, M.ink, R1.dyn); R1.sf.put('thick', 21.25, 0, M.ink, R1.dyn);
    r.forEach((bar, bi) => bar.forEach((n) => {
      const x0 = bi ? 13.0 : 5.0, su = n.d === 4 ? x0 + 1.6 : x0 + 0.95 + n.beat * 1.72;
      if (n.rest) { R1.sf.put(n.d === 4 ? 'wholeRest' : n.d === 2 ? 'halfRest' : 'rest', (n.d === 4 ? x0 + 3.95 : su + 0.15), 0, M.ink, R1.dyn); return; }
      const nn = writeNote(R1.dyn, R1.sf, clef, mid, su, n.d === 4 ? 'w' : n.d === 2 ? 'h' : 'q', inkLit(), -1);
      R1.notes.push({ g: nn, su, d: n.d }); s.onsets.push(bi * 4 + n.beat);
    })); }
    say(`${CH.rhythm.eighths ? 'Two beamed eighth notes share one beat: tap both. ' : ''}${CH.rhythm.rests ? 'Rests are silent: no tap. ' : ''}Press Listen (or touch the scroll) to hear it. Press Tap it (or the Count in sign) for ${CIN() === 3 ? 'three' : 'four'} count-in beats, then tap the drum or press Space on every note.`);
  }

  // ---------------------------------------------------------------- rhythms from Chapter 3 on: 2/4, 3/4 or 4/4, eighths, ties, dots, eighth rests
  // A bar is a list of symbols { at, dur, kind: 'w'|'h'|'q'|'e', rest, dot, beam (1 or 2 for a beamed pair), flag, tie (to the next), accent }.
  const RH = CH.rhythm;
  const CIN = () => (CH.rhythm.meter === 3 ? 3 : 4);   // count-in beats: three in 3/4, four in 2/4 and 4/4
  function genBarG(m) {
    for (;;) {
      const out = []; let b = 0;
      while (b < m - 1e-6) {
        const left = m - b, c = [];
        if (b === 0 && m === 4) c.push(['w', 4, 1]);
        if (RH.dots && left >= 3 && (m === 3 ? b === 0 : b <= 1)) c.push(['dh', 3, 3]);
        if (left >= 2 && (m === 4 ? b % 2 === 0 : b <= 1)) c.push(['h', 2, 3]);
        c.push(['q', 1, 5]);
        if (out.filter((x) => x.beam === 1).length < (m === 2 ? 1 : 2)) c.push(['pair', 1, RH.pairW || 5]);
        if (RH.dottedQ && left >= 2 && b % 1 === 0) c.push(['dq', 2, 4]);
        if (RH.eighthRest) c.push(['er', 1, 3]);
        let r = Math.random() * c.reduce((a, x) => a + x[2], 0), pick = c[c.length - 1];
        for (const x of c) if ((r -= x[2]) < 0) { pick = x; break; }
        const rest = (p) => !!RH.rests && Math.random() < p, nm = pick[0];
        if (nm === 'w') out.push({ at: b, dur: 4, kind: 'w', rest: rest(0.3) });
        else if (nm === 'dh') out.push({ at: b, dur: 3, kind: 'h', dot: true });
        else if (nm === 'h') out.push({ at: b, dur: 2, kind: 'h', rest: rest(0.25) });
        else if (nm === 'q') out.push({ at: b, dur: 1, kind: 'q', rest: rest(0.2) });
        else if (nm === 'pair') out.push({ at: b, dur: 0.5, kind: 'e', beam: 1 }, { at: b + 0.5, dur: 0.5, kind: 'e', beam: 2 });
        else if (nm === 'dq') out.push({ at: b, dur: 1.5, kind: 'q', dot: true }, { at: b + 1.5, dur: 0.5, kind: 'e', flag: true });
        else out.push({ at: b, dur: 0.5, kind: 'e', rest: true }, { at: b + 0.5, dur: 0.5, kind: 'e', flag: true });
        b += pick[1];
      }
      if (out.length > 1 || Math.random() < 0.25) return out;
    }
  }
  // how much room each symbol wants, in staff spaces
  const WID = (x) => (x.kind === 'w' ? 3.2 : x.kind === 's' ? (x.beam ? 1.35 : 1.6) + (x.dot ? 0.4 : 0) : x.kind === 'e' ? (x.beam ? 1.65 : 1.75) + (x.dot ? 0.5 : 0)
    : x.dot ? (x.kind === 'h' ? 3.0 : 2.45) : x.kind === 'h' ? 2.6 : 1.85);
  const METER = () => RH.meter || 4, BARS = (m) => (m === 3 ? 3 : 8 / m);
  function newRhythmG() {
    const s = st.sub, clef = st.inst.clef, m = s.given ? s.given.m : METER(), nb = s.given ? s.given.bars.length : BARS(m), need = RH.need || [];
    const has = (rr, f) => rr.flat().some(f);
    let r, tries = 0;
    if (s.given) { r = JSON.parse(JSON.stringify(s.given.bars)); if (RH.accents) shuffle(r.flat().filter((x) => !x.rest)).slice(0, 2).forEach((x) => { x.accent = true; }); }   // the backend's rhythm
    else for (;;) {
      r = Array.from({ length: nb }, () => genBarG(m));
      if (RH.ties) for (let i = 0; i < nb - 1; i++) { const a = r[i][r[i].length - 1], b = r[i + 1][0]; if (!a.rest && !b.rest && a.kind !== 'e' && b.kind !== 'e' && !a.dot && Math.random() < 0.55) a.tie = true; }
      if (RH.accents) shuffle(r.flat().filter((x) => !x.rest)).slice(0, 2).forEach((x) => { x.accent = true; });
      const flat = r.flat(), nat = r.reduce((a, bar) => a + 1.3 + bar.reduce((q, x) => q + WID(x), 0), 0);
      if (++tries > 500) break;
      if (JSON.stringify(r) === s.prev || flat[0].rest || flat.filter((x) => !x.rest).length < 3 || nat > 31 || r.every((bar) => bar.length === 1)) continue;
      if (need.includes('pair') && !has(r, (x) => x.beam)) continue;
      if (need.includes('tie') && !has(r, (x) => x.tie)) continue;
      if (need.includes('dh') && !has(r, (x) => x.dot && x.kind === 'h')) continue;
      if (need.includes('dq') && !has(r, (x) => x.dot && x.kind === 'q')) continue;
      if (need.includes('er') && !has(r, (x) => x.rest && x.kind === 'e')) continue;
      break;
    }
    s.prev = st.rhythmPrev = JSON.stringify(r); s.r = r; s.phase = 'ready'; s.taps = []; s.cin = m === 3 ? 3 : 4; s.total = nb * m; s.m = m;
    // the staff is drawn afresh each time, as large as the two (or three, or four) bars allow
    const nat = r.map((bar) => 1.3 + bar.reduce((q, x) => q + WID(x), 0)), sumNat = nat.reduce((a, b) => a + b, 0);
    const RS = Math.min(0.92, 4.3 / (U * (5.75 + sumNat))), total = 4.3 / (U * RS), free = total - 5.75 - sumNat;
    R1.face.visible = false; clear(R1.dynRoot); const st0 = new THREE.Group(); st0.scale.setScalar(RS); R1.dynRoot.add(st0);
    const sf = R1.sf = staff(st0, -2.15 / RS, total * U, -0.05 / RS - 2 * U); R1.dyn = new THREE.Group(); st0.add(R1.dyn);
    R1.notes = []; R1.tapAt = []; R1.stoneAt = [-9, -9, -9, -9];
    putClef(sf, clef, R1.dyn); sf.put(m === 4 ? 'four' : m === 3 ? 'three' : 'two', 3.8, 2, M.ink, R1.dyn); sf.put('four', 3.8, 0, M.ink, R1.dyn);
    const mid = fromStep(BOTTOM[clef] + 4); s.mid = mid; s.onsets = []; s.accents = [];
    let x = 5.0, prev = null;
    r.forEach((bar, bi) => {
      const bw = nat[bi] + free / nb, x0 = x, extra = bw - nat[bi];
      let cx = x0 + 0.9; bar.forEach((n) => { n.su = cx; cx += WID(n) + extra * n.dur / m; });
      x = x0 + bw; sf.put('barline', x, 0, M.ink, R1.dyn);
      bar.forEach((n, k) => {
        if (n.rest) {
          const rx = n.kind === 'w' ? x0 + bw / 2 : n.su + (n.kind === 'q' ? 0.15 : 0.3);
          sf.put({ w: 'wholeRest', h: 'halfRest', q: 'rest', e: 'eighthRest', s: 'sixteenthRest' }[n.kind], rx, 0, M.ink, R1.dyn);
          if (n.dot) sf.put('restDot', rx + (n.kind === 'h' ? 1.0 : 0.85), 0, M.ink, R1.dyn);
          prev = n; return;
        }
        const tied = prev && prev.tie && !prev.rest, mat = tied ? prev.mat : inkLit();
        const nn = writeNote(R1.dyn, sf, clef, mid, n.su, n.kind === 'e' || n.kind === 's' ? 'q' : n.kind, mat, -1); n.g = nn; n.mat = mat;
        if (n.dot) add(nn, gly('dot')[0], mat, 1.15, 0.5, 0, { cast: false });
        if (n.flag) { add(nn, gly('flagDown')[0], mat, 0, 0, 0, { cast: false }); if (n.kind === 's') add(nn, gly('flagDown')[0], mat, 0, 0.8, 0, { cast: false }); }
        if (n.beam === 2) {
          // the beam from the note before; a second one joins two sixteenths, and a sixteenth beside none has a short one of its own
          const pn = bar[k - 1], len = n.su - pn.su + 0.13; add(pn.g, box(len, 0.5, 0.12), pn.mat, -0.57 - 0.065 + len / 2, -3.15, 0, { cast: false });
          if (n.kind === 's' && pn.kind === 's') add(pn.g, box(len, 0.42, 0.12), pn.mat, -0.57 - 0.065 + len / 2, -2.35, 0, { cast: false });
        }
        if (n.kind === 's' && n.beam) {
          const nx = bar[k + 1], left = n.beam === 2 && bar[k - 1].kind === 's', right = nx && nx.beam === 2 && nx.kind === 's';
          if (!left && !right) { const dir = nx && nx.beam === 2 ? 1 : -1; add(nn, box(0.8, 0.42, 0.12), mat, -0.57 - 0.065 + dir * 0.4, -2.35, 0, { cast: false }); }
        }
        if (n.accent) { sf.put('accent', n.su, 4.8, mat, R1.dyn); s.accents.push(bi * m + n.at); }
        if (tied) arcOn(sf, prev.su + 0.6, n.su - 0.6, 2.8, 1, mat, R1.dyn);
        else { R1.notes.push({ g: nn, su: n.su, d: n.dur + (n.tie ? (bi + 1 < nb ? r[bi + 1][0].dur : 0) : 0) }); s.onsets.push(bi * m + n.at); }
        prev = n;
      });
    });
    // a 3 under each triplet: three eighth-note triplets fill a beat, three quarter-note triplets two
    r.forEach((bar) => { for (let k = 0; k < bar.length; k++) {
      if (!bar[k].trip) continue;
      const span = bar[k].kind === 'q' ? 2 : 1; let e = k, d = 0; while (e < bar.length && bar[e].trip && d < span - 1e-6) d += bar[e++].dur;
      sf.put('tuplet3', (bar[k].su + bar[e - 1].su) / 2 - 0.55, -2.4, M.ink, R1.dyn); k = e - 1;
    } });
    sf.put('thick', x + 0.5, 0, M.ink, R1.dyn);
    const tips = [];
    if (has(r, (x) => x.kind === 's' && !x.rest)) tips.push('Sixteenth notes have two beams (or two flags): four share one beat.');
    else if (has(r, (x) => x.beam)) tips.push('Two beamed eighth notes share one beat: tap both.');
    if (has(r, (x) => x.trip)) tips.push('A 3 marks a triplet: three notes in the time of two.');
    if (has(r, (x) => x.tie)) tips.push('A tie joins two notes into one: tap only the first.');
    if (has(r, (x) => x.dot)) tips.push('A dot adds half the note\'s length.');
    if (RH.rests && has(r, (x) => x.rest)) tips.push('Rests are silent: no tap.');
    say(`${tips.join(' ')} Press Listen (or touch the scroll) to hear it. Press Tap it (or the Count in sign) for ${s.cin === 3 ? 'three' : 'four'} count-in beats, then tap the drum or press Space on every note.`);
  }
  function runRhythm(tapping) {
    const s = st.sub; if (!s || s.phase !== 'ready' && s.phase !== 'result') return;
    if (s.phase === 'result') return;
    audio();
    const beat = 60 / st.bpm, t0 = now() + 0.4, cin = s.cin || CIN(), total = s.total || 8, ts = t0 + cin * beat;
    s.phase = tapping ? 'count' : 'listen'; s.t0 = t0; s.ts = ts; s.beat = beat; s.taps = []; s.tapping = tapping; s.hit = s.onsets.map(() => false); s.extra = 0; s.extraBars = [];
    R1.notes.forEach((n) => { tintTo(n.g.userData.mat, C.lit); set(n.g.userData.mat, 0); });
    say(tapping ? `Count in: ${[1, 2, 3, 4].slice(0, cin).join(', ')}…` : 'Listen…');
    if (R1.sig) { R1.sig.flashAt = []; R1.sig.sweep = { t0: toAmb(t0), t1: toAmb(ts + total * beat), beat }; if (!tapping) s.onsets.forEach((o) => R1.sig.flashAt.push(toAmb(ts + o * beat))); }
    sig('onRhythm', { t0: toAmb(t0), ts: toAmb(ts), beat, cin, total, tapping, onsets: s.onsets.map((o) => toAmb(ts + o * beat)), accents: (s.accents || []).map((o) => toAmb(ts + o * beat)) });
    for (let b = 0; b < cin; b++) { snd.play('tock', { gain: 0.55, f: b === 0 ? 1250 : 940 }, t0 + b * beat); snd.chime(b === 0 ? 'Bb5' : 'F5', 0.06, t0 + b * beat); R1.stoneAt[b] = toAmb(t0 + b * beat); }
    // the metronome under the rhythm: loud enough to hear over the drum, with the first beat of each bar a little brighter
    for (let b = 0; b < total; b++) { const one = b % (s.m || METER()) === 0; snd.play('tock', { gain: one ? 0.6 : 0.48, f: one ? 1100 : 880 }, ts + b * beat); }
    atAudio(ts - beat * 0.5, () => { if (tapping) { s.phase = 'tap'; say('Tap the drum (or Space) on every note!'); } });
    // the wisp lands on each count-in stone and then on each note as it is heard; frame() places it by the audio clock
    s.path = R1.stones.slice(0, cin).map((sp, b) => ({ at: t0 + b * beat, pos: world(sp, 0, 0.75, 0.1), lift: 0.05 }))
      .concat(s.onsets.map((o, j) => ({ at: ts + o * beat, pos: world(R1.dyn, R1.sf.X(R1.notes[j].su), R1.sf.Y(2) + 0.5, 0.3), lift: 0.08 })));
    s.from = WS.pos.clone();
    s.onsets.forEach((o, j) => {
      const tn = ts + o * beat, n = R1.notes[j];
      // a note nobody tapped turns red once its eighth-note window has passed
      if (tapping) atAudio(tn + beat / 2 + 0.02, () => { if (s.phase === 'tap' && !s.hit[j]) { tintTo(n.g.userData.mat, C.bad); set(n.g.userData.mat, 1); } });
      if (!tapping) { snd.play('thud', { gain: 0.5, f: 170 }, tn); snd.play('slap', { gain: 0.16 }, tn); snd.pluck(TONIC(), n.d * beat + 0.2, 0.2, tn); atAudio(tn, () => { set(n.g.userData.mat, 1); R1.tapAt.push(G.t); }); atAudio(tn + n.d * beat - 0.05, () => set(n.g.userData.mat, 0)); }
    });
    atAudio(ts + total * beat + 0.35, () => { if (tapping) gradeRhythm(); else { s.phase = 'ready'; say('Your turn: choose Tap it, then tap the drum on every note.'); wispTo(restOf(st.stop), 0.5); } });
  }
  // every touch of the drum sounds and moves the sticks; only taps after the count-in are judged
  function drumHit() { R1.tapAt.push(G.t); snd.play('thud', { gain: 0.45, f: 170 }); snd.play('slap', { gain: 0.14 }); }
  // `stamp` is when the finger or key went down: on a slow device the game may only hear of it a frame or more later
  function rhythmTap(stamp) {
    const s = st.sub; if (!s || s.kind !== 'rhythm') return false;
    audio(); drumHit();
    if (s.phase !== 'tap' && s.phase !== 'count') return false;
    const late = (performance.now() - stamp) / 1000, tt = now() - heard() - (late > 0 && late < 1 ? late : 0);
    if (tt < s.ts - s.beat * 0.5) return true;                       // still counting in
    const win = s.beat / 2;                                          // an eighth note early or late
    let bj = -1, be = 1e9;
    s.onsets.forEach((o, j) => { const e = tt - (s.ts + o * s.beat); if (!s.hit[j] && Math.abs(e) <= win + 1e-6 && Math.abs(e) < Math.abs(be)) { be = e; bj = j; } });
    s.taps.push(tt);
    if (bj >= 0) { if (R1.sig) R1.sig.flashAt.push(G.t); s.hit[bj] = true; const m = R1.notes[bj].g.userData.mat; tintTo(m, C.good); set(m, 1); snd.pluck(TONIC(), 0.3, 0.12); }
    else { s.extra++; s.extraBars.push(Math.floor((tt - s.ts) / s.beat / (s.m || 4))); say(`Extra tap (${s.extra}). Tap only where a note starts.`, 'bad'); }
    return true;
  }
  function gradeRhythm() {
    const s = st.sub, N = s.onsets.length, hits = s.hit.filter(Boolean).length, extra = s.extra;
    s.onsets.forEach((o, j) => { const m = R1.notes[j].g.userData.mat; tintTo(m, s.hit[j] ? C.good : C.bad); set(m, 1); });
    const ok = hits === N && extra === 0;
    // each bar on its own, for the backend: every note in it tapped in time, and no extra tap in it
    const m = s.m || 4; s.barOk = Array.from({ length: Math.round((s.total || 8) / m) }, (_, b) => s.onsets.every((o, j) => Math.floor(o / m + 1e-9) !== b || s.hit[j]) && !s.extraBars.includes(b));
    mark(hits / (N + extra)); st.stopRes[st.stop] = ok; ok ? snd.right() : snd.wrong();
    s.phase = 'result';
    const wait = 1.8;
    at(wait, () => { if (st.sub === s && s.phase === 'result') finishStop(); });
    say(ok ? `In time! All ${N} notes.` : `${hits} of ${N} notes in time${extra ? `, ${extra} extra tap${extra > 1 ? 's' : ''}` : ''}.${hits < N ? ' Red notes were missed.' : ''}`, ok ? 'good' : 'bad');
    wispTo(restOf(st.stop), 0.5);
  }
  function nextRhythm() { const s = st.sub; if (!s || s.kind !== 'rhythm' || s.phase !== 'result') return; finishStop(); }

  // ---------------------------------------------------------------- 2. Fingering Trainer
  // the instruments are modelled in modeling/instruments.cpp and dressed in charts.js; this one's model, by its family or its own name
  const CHARTS = makeCharts(THREE);
  const modelOf = (i) => ({ slide: 'trombone', bass: 'electricbass', strings: i.key, valves: { trumpet: 'trumpet', tuba: 'tuba', fhorn: 'horn', bbhorn: 'horn', dhorn: 'dhorn' }[i.key] || 'euphonium' }[i.family] || i.family);
  const WOODWIND = () => ['flute', 'clarinet', 'sax', 'oboe', 'bassoon'].includes(st.inst.family), STRINGS = () => st.inst.family === 'strings';
  const ONE = () => STRINGS() || st.inst.family === 'bass';   // the answer is one spot's number; for the others it is a set of bits, one for each key
  const hasChart = () => !!INSTRUMENT_MODELS[modelOf(st.inst)], keysOf = () => CHARTS.keys(modelOf(st.inst));
  // the backend's fingerings for note n: the default first, then any alternates (LINK.fingerings)
  const fingOf = (n) => (st.inst.fing && st.inst.fing[n.midi]) || [];
  // whether a woodwind's key is used by a note met so far, which decides the side keys shown: st.inst.notes has this
  // level's notes and all the earlier ones, so keys once shown stay for every level after; a question's own note always counts too.
  // A left thumb key (Thumb, Octave) is shown from the first note that uses it; the other side keys all together from the first note
  // that uses any one of them, so the student has to choose the right one
  const needsKey = (id) => pool().concat(st.seqs.finger).some((n) => n && fingOf(n).some((v) => (v >>> id) & 1));
  // A string instrument has spots: a row across the strings for each finger, off half steps above the open strings. The player
  // touches one: the string and finger that play the note. The backend says which are right (A on the violin is the open A
  // string or 4 on D). These rows are shown only if a note of the course uses them.
  const RARE = { violin: [1, 6], viola: [1, 6], cello: [1, 6, 7], doublebass: [1] };
  const openOf = () => (st.inst.tuning || []).map(parseNote);
  const spotsFor = (n) => fingOf(n).map((v) => keysOf().find((k) => k.id === v)).filter(Boolean);
  const spotName = (k) => `${k.off ? `finger ${keysOf().find((x) => !x.s && x.off === k.off).label}` : 'open'} on the ${pretty(openOf()[k.s])} string`;
  function layoutOf() {
    const name = modelOf(st.inst); let show;
    if (WOODWIND()) { const all = keysOf().some((k) => k.side && !k.thumb && needsKey(k.id)); show = (k) => !k.side || all || needsKey(k.id); }
    if (STRINGS()) { const u = UNITS.find((x) => x.key === st.inst.key), used = [].concat(...u.units).map(parseNote).concat(st.seqs.finger.filter(Boolean)).flatMap((n) => spotsFor(n).map((k) => k.off)); show = (k) => !RARE[name].includes(k.off) || used.includes(k.off); }
    const L = CHARTS.layout(name, { show, one: ONE() });
    L.multi = WOODWIND() || st.inst.family === 'valves'; L.note = st.inst.family === 'valves' ? 'No gems lit means open.' : '';
    return L;
  }
  // the bells' bars are numbered from F♯3 in the backend, with the low F added later as the last
  const bellBit = (midi) => (midi === 53 ? 31 : midi >= 54 && midi <= 84 ? midi - 54 : -1);
  // The backend alone says which bar plays a note, so a bar changed in the fingering editor counts as it is (#25). bellBar is the one bar
  // a fingering names (its MIDI number), or -1 for none or several.
  const bellBar = (v) => { const b = 31 - Math.clz32(v); return v && v === (1 << b) >>> 0 ? (b === 31 ? 53 : b + 54) : -1; };
  // the fingerings of note n that the instrument here can show. One that uses a key the model lacks (a key added in the editor but not
  // yet in modeling/instruments.cpp) is left out, with a note on the console; a note with none left is not asked
  function shownFing(n) {
    // the bells show every bar, so an alternate counts in any octave; but one bar is struck at a time, so one with several is left out,
    // and a note whose default isn't one bar is not asked (an alternate must not pass for the default)
    if (st.inst.family === 'bells') { const main = bellBar(fingOf(n)[0]) >= 0; return fingOf(n).filter((v) => { const ok = main && bellBar(v) >= 0; if (!ok) console.warn(`${st.inst.name} ${n.name}: fingering ${v} left out (${main ? 'not one bar' : 'the default is not one bar'})`); return ok; }); }
    const ids = keysOf().map((k) => k.id);
    return fingOf(n).filter((v) => { const bad = ONE() ? (ids.includes(v) ? [] : [v]) : [...Array(32).keys()].filter((b) => (v >>> b) & 1 && !ids.includes(b)); if (bad.length) console.warn(`${st.inst.name} ${n.name}: the instrument has no key ${bad.join(', ')}`); return !bad.length; });
  }
  // can this instrument show a fingering for note n?
  const canFinger = (n) => hasChart() && shownFing(n).length > 0;
  // where the note stands on the staff, in spaces from its left end
  const NOTE_SU = 8.2;
  const gemGeo = {}, made = {}, once = (id, f) => made[id] || (made[id] = f());   // (shapes made once and kept: clear() frees only the words)
  const GEM = (r) => gemGeo[r] || (gemGeo[r] = (() => { const g = new THREE.CylinderGeometry(r * 0.48, r * 0.8, 0.06, 8); g.rotateX(Math.PI / 2); return g; })());
  // a little wooden tag, so a key's name reads against any scenery
  function tag(kg, s, x, y, z) {
    const l = text(kg, s, x, y, z + 0.035, { height: 0.17, face: CINZEL_B, color: C.gilt });
    add(kg, once('tag ' + s, () => K.roundedBox(l.userData.w + 0.1, 0.21, 0.05, 0.02, 1)), M.woodDark, x, y, z, { cast: false });
  }
  function buildKeys() {
    clear(R2.keysG); clear(R2.plText); clear(R2.nameG); R2.gems = []; R2.slide = null;
    const L = layoutOf(), kg = R2.keysG; R2.layout = L;
    // a lying instrument takes the place of the name's plate, so the name goes on the stone beside the staff
    if (L.lying) text(R2.nameG, st.inst.name, 1.55, 0, 0.004, { height: 0.3, face: CINZEL, maxW: 1.4 }); else text(R2.plText, st.inst.name, 0, 0, 0.065, { height: 0.27, face: CINZEL, maxW: 1.9 });
    const bells = L.name === 'bells'; kg.rotation.set(0, 0, 0); kg.scale.setScalar(1);
    L.body.forEach(([g, m]) => add(kg, g, m, 0, 0, 0, { cast: !bells }));
    L.heads.forEach(([s, x, y]) => tag(kg, s, x, y, 0.2));
    if (L.slide.length) { const g = group(kg); L.slide.forEach(([q, m]) => add(g, q, m)); R2.slide = { g, y0: L.gems[0].y }; }   // the trombone's handle goes to the position touched
    L.gems.forEach((gd, idx) => {
      const r = gd.r, k = group(kg, gd.x, gd.y, gd.z), gem = group(k); gem.scale.set(gd.sx, gd.sy, 1); gem.rotation.z = gd.rot || 0;   // (a long or slanted key)
      L.moving(gd).forEach(([q, m]) => add(k, q, m, -gd.x, -gd.y, -gd.z));
      if (!bells) add(gem, once('rim' + r.toFixed(3), () => cylZ(r, 0.03, 12)), M.gold, 0, 0, -0.005, { cast: false });
      // (a bell has no gem: its whole bar lights up)
      const pearl = bells ? glowing(gd.y > 0 ? '#17161b' : '#dfe5f0', 0.1, { rough: 0.4, tint: 1 }) : glowing(C.pearl, 0.25, { rough: 0.2, tint: 0.92, facet: true });
      if (bells) { gem.scale.set(1, 1, 1); add(gem, once('bar' + gd.h.toFixed(2), () => K.roundedBox(gd.w, gd.h, 0.08, 0.02, 1)), pearl, 0, 0, 0, { cast: false }); for (const t of [-1, 1]) add(gem, once('pin', () => cylZ(0.022, 0.02, 8)), M.gold, 0, t * gd.h * 0.38, 0.045, { cast: false }); }
      else add(gem, GEM(r), pearl, 0, 0, 0.035, { cast: false });
      pickable(add(kg, once('hit', () => box(1, 1, 0.1)), M.hit, gd.x, gd.y + gd.hy, gd.z + 0.06, { cast: false }), { kind: 'gem', idx }).scale.set(gd.hit[0], gd.hit[1], 1);
      if (gd.label) tag(kg, gd.label, gd.lx, gd.ly, gd.lz);
      R2.gems.push({ gd, k, pearl, on: false, down: 0 });
    });
    riseTo();
  }
  // The instrument stands in front of the stone, right of the staff, or lies below it. It rises from under the island when the player
  // arrives (R2.up, 0 to 1), as the lamps there, and the name's plate if it would be covered, sink out of its way
  const RISE = 1.1, STAND = [2.48, 2.2, 1.0], LIE = [0.1, 1.08, 1.25];
  function riseTo() {
    const L = R2.layout, u = R2.up, b = 1.4, e = 1 + (b + 1) * Math.pow(u - 1, 3) + b * Math.pow(u - 1, 2), [x, y, z] = L.lying ? LIE : STAND;   // (a little past its place, then back)
    if (L.name === 'bells') placeBells(e); else { R2.keysG.position.set(x, y - (1 - e) * (L.lying ? 2.6 : 5), z); R2.keysG.rotation.z = (1 - u) * (L.lying ? 0.12 : -0.08); }
    const s = Math.min(1, u * 2); R2.low.position.y = -1.6 * s; R2.lowPl.position.y = L.lying ? -1.6 * s : 0;
  }
  // The bells are too wide to lie on the island: all 32 bars go straight across the picture, square to the camera and near it, so nothing
  // stands in front, with the frame's top edge just below the panel the staff is on. e: how far they have risen
  const BELLS = { w: 7.6, top: 0.53, near: 4.5 };
  function placeBells(e) {
    const c = S.camera, g = R2.keysG, th = Math.tan(c.fov * Math.PI / 360) / c.zoom, d = BELLS.near / (2 * th * c.aspect), k = 0.965 * BELLS.near / BELLS.w; c.updateMatrixWorld(); g.parent.updateWorldMatrix(true, false);
    const foot = Math.min(...R2.foot.map((p) => g.parent.localToWorld(p.clone()).project(c).y)) - 0.015;
    g.position.copy(g.parent.worldToLocal(c.localToWorld(new THREE.Vector3(0, foot * d * th - BELLS.top * k - (1 - e) * 1.6, -d))));
    g.quaternion.copy(g.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(c.getWorldQuaternion(new THREE.Quaternion()))); g.scale.setScalar(k);
  }
  // The little dragon's perch is behind the bells, so it waits in the air over their right end, as far off as its perch is
  R2.rest = (i) => {
    if (!CLAYED || G.mode !== 'play' || i !== st.stop || !R2.layout || R2.layout.name !== 'bells') return null;
    const c = S.camera.getWorldPosition(new THREE.Vector3()), dir = world(R2.keysG, 3.15, 0.72, 0).sub(c).normalize(); return c.add(dir.multiplyScalar(R2.far || 9));
  };
  // a key, button or lever goes down when it is touched, and the trombone's slide moves: drawn a little nearer each frame
  function moveKeys() {
    if (!R2.layout) return;
    const dt = Math.max(0, Math.min(0.1, G.t - (R2.seen || 0))); R2.seen = G.t;
    // The model belongs only to the active fingering island. In particular, bells are
    // camera-relative, so updating them during another game would draw them over that island.
    const active = G.mode === 'play' && gameOf(st.stop) === 1;
    R2.keysG.visible = active;   // a picture of an island being left keeps its own appearance
    if (R2.up < 1 && active) { R2.up = Math.min(1, R2.up + dt / RISE); riseTo(); } else if (active && R2.layout.name === 'bells') placeBells(1);   // (the camera drifts a little)
    for (const g of R2.gems) {
      const d = g.gd.dn, to = g.on || g.want ? 1 : 0; if (g.down === to) continue;
      g.down += (to - g.down) * 0.4; if (Math.abs(to - g.down) < 0.01) g.down = to;
      g.k.position.set(g.gd.x + d[0] * g.down, g.gd.y + d[1] * g.down, g.gd.z + d[2] * g.down);
    }
    if (R2.slide) { const g = R2.gems.find((o) => o.want) || R2.gems.find((o) => o.on), y = g ? g.gd.y - R2.slide.y0 : 0, p = R2.slide.g.position; p.y = Math.abs(y - p.y) < 0.004 ? y : p.y + (y - p.y) * 0.3; }
  }
  // the stone's pale panel, as the staff may fill it (face coordinates)
  const FINGER_WIN = [-0.88, 0.88];
  function setupFinger() {
    if (!hasChart()) { R2.layout = null; for (const q of [R2.keysG, R2.nameG, R2.noteG, R2.clefG, R2.plText]) clear(q); text(R2.plText, st.inst.name, 0, 0, 0.065, { height: 0.27, face: CINZEL, maxW: 1.9 }); skipStop(`There is no fingering chart for ${st.inst.name} yet, so this island is skipped.`); return; }
    const ns = staffNotes(st.seqs.finger); fitStaff(R2.sf, FINGER_WIN, st.inst.clef, Math.min(...ns.map((n) => reachLo(n))), Math.max(...ns.map((n) => reachHi(n))));
    R2.up = 0; buildKeys(); clear(R2.clefG); putClef(R2.sf, st.inst.clef, R2.clefG);
    st.sub = { kind: 'finger', seq: st.seqs.finger }; newFinger();
    if (CLAYED && R2.layout.name === 'bells') { R2.far = WS.pos.distanceTo(S.camera.getWorldPosition(new THREE.Vector3())); at(RISE, () => { if (st.sub && st.sub.kind === 'finger') wispTo(restOf(st.stop), 0.6, 0.15); }); }
  }
  // a game's three exercises: in Chapter 1 any of the unit's notes; later, two new notes and one from earlier units
  function noteSeq(n) {
    if (!st.inst.review.length) return anySeq(n, pool());
    const f = anySeq(n - 1, freshPool()), r = shuffle(reviewPool())[0], out = shuffle(f.concat([r]));
    for (let k = 1; k < out.length; k++) if (out[k].name === out[k - 1].name) { const j = (k + 1) % out.length; [out[k], out[j]] = [out[j], out[k]]; }
    return out;
  }
  function anySeq(n, p) { let out = []; while (out.length < n) out = out.concat(shuffle(p)); out = out.slice(0, n); for (let k = 1; k < out.length; k++) if (out[k].name === out[k - 1].name) { const j = (k + 1) % out.length; [out[k], out[j]] = [out[j], out[k]]; } return out; }
  function newFinger() {
    const s = st.sub, n = s.seq[st.q]; s.n = n; s.locked = false;
    clear(R2.noteG); s.nm = writeNote(R2.noteG, R2.sf, st.inst.clef, n, NOTE_SU, 'w');
    R2.gems.forEach((g) => { g.on = g.want = false; tintTo(g.pearl, C.lit); set(g.pearl, 0); });
    say(STRINGS() ? `Which string and finger play ${sci(n)}? Touch its spot on the fingerboard, then Check.` : R2.layout.name === 'bells' ? `Which bar plays ${sci(n)}? Touch it, then Check.` : `Show the fingering for ${sci(n)}: touch each gem you would press${R2.layout.note ? '. ' + R2.layout.note : ''}`);
  }
  function touchGem(idx) {
    const s = st.sub; if (!s || s.kind !== 'finger' || s.locked) return;
    const L = R2.layout, g = R2.gems[idx];
    if (L.multi) g.on = !g.on; else R2.gems.forEach((o) => { o.on = o === g ? !o.on : false; });
    R2.gems.forEach((o) => set(o.pearl, o.on ? 1 : 0));
    // the wisp goes to the gem; the little dragon is too big for that, so it hovers beside the instrument
    wispTo(CLAYED ? (L.name === 'bells' ? restOf(st.stop) : L.lying ? world(R2.keysG, g.gd.x, 0.75, 0.3) : world(R2.keysG, 1.5, g.gd.y, 0.3)) : world(g.k, g.gd.w / 2 + 0.05, g.gd.h / 2 + 0.05, 0.25), 0.22, 0.08);
    if (STRINGS()) { audio(); if (g.on) snd.pluck(concert({ midi: openOf()[g.gd.s].midi + g.gd.off }), 0.5, 0.12); } else snd.chime(['D6', 'F6', 'G6', 'Bb6', 'C6', 'Eb6', 'A5'][idx % 7], 0.1);
  }
  // which gems the fingering v presses
  const wantSet = (v) => R2.gems.map((g) => (ONE() ? g.gd.val === v : g.gd.bit >= 0 && !!((v >>> g.gd.bit) & 1)));
  function checkFinger() {
    const s = st.sub; if (!s || s.kind !== 'finger' || s.locked) return;
    s.locked = true; audio();
    // right if it is any of the backend's fingerings for the note. The green gems then show that one; after a wrong answer, the default
    // (on a string instrument, where each is one spot, all of them)
    const sets = shownFing(s.n).map(wantSet), hit = sets.findIndex((w) => R2.gems.every((g, i) => g.on === w[i])), ok = hit >= 0;
    const want = STRINGS() ? R2.gems.map((_, i) => sets.some((w) => w[i])) : sets[ok ? hit : 0];
    st.stopRes[st.stop] = ok; mark(ok ? 1 : 0);
    R2.gems.forEach((g, i) => { g.want = want[i]; if (want[i]) { tintTo(g.pearl, C.good); set(g.pearl, 1); } else if (g.on) { tintTo(g.pearl, C.bad); set(g.pearl, 1); } });
    tintTo(s.nm.userData.mat, ok ? C.good : C.bad); set(s.nm.userData.mat, ok ? 1 : 0);
    snd.horn(concert(s.n)); ok ? snd.right() : snd.wrong();
    if (STRINGS()) { const where = spotsFor(s.n).map(spotName).join(' or '); say(ok ? `Correct: ${where}.` : `Not quite. ${sci(s.n)} is ${where}: the green gem${want.filter(Boolean).length > 1 ? 's' : ''}.`, ok ? 'good' : 'bad'); }
    else say(ok ? (hit ? (R2.layout.name === 'bells' ? `Correct: that bar plays ${sci(s.n)} too.` : 'Correct: that is another fingering for this note.') : 'Correct fingering!') : R2.layout.name === 'bells' ? `Not quite. The green bar plays ${sci(s.n)}.` : 'Not quite. The green gems show the fingering.', ok ? 'good' : 'bad');
    s.waitNext = true; at(ok ? 1.3 : 2.6, () => { if (st.sub === s && s.waitNext) nextFinger(); });
  }
  function nextFinger() { const s = st.sub; if (!s || !s.waitNext) return; s.waitNext = false; finishStop(); }

  // ---------------------------------------------------------------- fitting a staff to the instrument
  // The staff positions (0 = bottom line) of every note the instrument has in the course, and of the questions this island holds
  // (a backend's included), so a staff is fitted once for the whole island and does not jump between questions.
  function staffNotes(seqs) {
    const u = UNITS.find((x) => x.key === st.inst.key), all = (u ? [].concat(...u.units) : st.inst.notes).map(parseNote);
    (Array.isArray(seqs) ? seqs : []).forEach((q) => [].concat(q || []).forEach((n) => { if (n && n.step != null) all.push(n); }));
    return all.map((n) => ({ p: pOf(n, st.inst.clef), acc: n.acc || 0 }));
  }
  // how far a note reaches below and above its staff position, in spaces: the head (with its ledger line), a flat (taller
  // above) or sharp beside it, and a quarter note's stem, up from below the middle line and down from it and above
  const reachLo = (n, stem) => Math.min(n.p - (n.acc ? 1.3 : 0.6), stem && n.p >= 2 ? n.p - 3.5 : Infinity);
  const reachHi = (n, stem) => Math.max(n.p + (n.acc < 0 ? 1.8 : n.acc > 0 ? 1.4 : 0.6), stem && n.p < 2 ? n.p + 3.5 : -Infinity);
  // the clef's height on the staff, in spaces from the bottom line
  const clefSpan = (clef) => { const b = new THREE.Box3(); gly(clef === 'bass' ? 'bassClef' : clef === 'alto' ? 'altoClef' : 'clef').forEach((g) => { g.computeBoundingBox(); b.union(g.boundingBox); }); return [b.min.y, b.max.y]; };
  // Fit staff sf into [wLo, wHi] (its panel's clear height) so everything from lo to hi (in spaces from the bottom line) shows,
  // the clef included: at its own size, moved up or down only as far as it must be, or made smaller when even that is not enough.
  function fitStaff(sf, [wLo, wHi], clef, lo, hi) {
    const [cLo, cHi] = clefSpan(clef); lo = Math.min(lo, cLo); hi = Math.max(hi, cHi);
    const k = Math.min(1, (wHi - wLo) / ((hi - lo) * U));
    const y0 = k < 1 ? (wLo + wHi) / 2 - (lo + hi) / 2 * U * k : K.clamp(sf.base, wLo - lo * U, wHi - hi * U);
    sf.fit(k, y0);
  }

  // ---------------------------------------------------------------- 3. Write Notes
  const GOAL_SU = 7.4;
  // the book's right page, as the staff may fill it (face coordinates); notes can be written from a space below the instrument's
  // lowest note to a space above its highest (and at least from the middle line's octave below to its octave above)
  const WRITE_WIN = [-0.98, 0.98];
  function setupWrite() {
    const ns = staffNotes(st.seqs.write), ps = ns.map((n) => n.p); P_LO = Math.min(-1, Math.min(...ps) - 1); P_HI = Math.max(5, Math.max(...ps) + 1);
    fitStaff(R3.sf, WRITE_WIN, st.inst.clef, Math.min(P_LO - 0.6, ...ns.map((n) => reachLo(n))), Math.max(P_HI + 0.6, ...ns.map((n) => reachHi(n))));
    clear(R3.clefG); putClef(R3.sf, st.inst.clef, R3.clefG); st.sub = { kind: 'write', seq: st.seqs.write }; newWrite();
  }
  function newWrite() {
    const s = st.sub, n = s.seq[st.q]; s.n = n; s.p = null; s.acc = 0; s.tries = 0; s.locked = false; s.drag = null;
    // the note asked for, with its octave, stays on the book's left page until the island is done (the words below come and go)
    // the note's name with its octave number ("C6"); no "low"/"middle"/"high" in front, so it never reads as "middle C"
    clear(R3.askG); text(R3.askG, sci(n), -1.245, 0.18, 0.004, { height: 0.56, face: CINZEL_B, color: C.ember, maxW: 2.0 });
    R3.seals.forEach((sg) => { tintTo(sg.userData.mat, '#ffd27a'); set(sg.userData.mat, 0); }); R3.qPath = null; R3.ring = null; R3.inkAt = -1; R3.stampAt = -1;
    drawWritten(); say(`Write ${sci(n)}: drag the whole note from its tray onto the staff, and the quill writes it. The gold arrows below the book move it one line or space. Use a signet ring to stamp a flat or sharp.`);
  }
  function drawWritten(colour) {
    const s = st.sub, sf = R3.sf; clear(R3.noteG); clear(R3.accG);
    R3.stepOff = [s.locked || s.p === P_HI, s.locked || s.p === P_LO];                          // the arrow medallions dim when they can do nothing
    const mat = inkLit(); if (colour) { tintTo(mat, colour); set(mat, 1); }
    R3.crisp = R3.dots = null;
    if (s.drag && s.drag.free) note(R3.noteG, 'w', 0, s.drag.x, s.drag.y, mat);              // carried in the hand
    else if (s.p == null) note(R3.noteG, 'w', 0, R3.home.x, R3.home.y, mat);                  // waiting in its tray
    else if (s.drag) {                                                                          // over the staff: a faint guide where the quill will write
      const gm = inkLit(); gm.transparent = true; gm.opacity = 0.3; gm.depthWrite = false;
      for (let l = -1; l >= s.p - 0.01; l--) sf.put('ledger', GOAL_SU, l, gm, R3.noteG);
      for (let l = 5; l <= s.p + 0.01; l++) sf.put('ledger', GOAL_SU, l, gm, R3.noteG);
      note(R3.noteG, 'w', 0, sf.X(GOAL_SU), sf.Y(s.p), gm).scale.setScalar(U * sf.k);
    } else {
      // written: the finished note, and the ink dots the quill lays down along the way (realm-game shows one or the other)
      const crisp = group(R3.noteG), dots = group(R3.noteG);
      for (let l = -1; l >= s.p - 0.01; l--) { sf.put('ledger', GOAL_SU, l, mat, crisp); sf.put('ledger', GOAL_SU, l, mat, dots); }
      for (let l = 5; l <= s.p + 0.01; l++) { sf.put('ledger', GOAL_SU, l, mat, crisp); sf.put('ledger', GOAL_SU, l, mat, dots); }
      dots.children.forEach((c) => { c.userData.u = 0; });
      note(crisp, 'w', 0, sf.X(GOAL_SU), sf.Y(s.p), mat).scale.setScalar(U * sf.k);
      const x = sf.X(GOAL_SU), y = sf.Y(s.p), N = 34;
      for (let k = 0; k < N; k++) { const a = Math.PI + (k / N) * Math.PI * 2, r = U * sf.k * (0.11 + 0.09 * Math.abs(Math.cos(a - 0.4))), d = add(dots, DOT, mat, x + Math.cos(a) * 0.62 * U * sf.k, y + Math.sin(a) * 0.34 * U * sf.k, 0.014, { cast: false }); d.scale.set(r, r, r * 0.4); d.userData.u = (k + 1) / N; }
      R3.crisp = crisp; R3.dots = dots;
    }
    if (s.acc) { const p = s.p == null ? null : s.p; if (p != null && !(s.drag && s.drag.free)) sf.put(s.acc < 0 ? 'flat' : 'sharp', GOAL_SU - 1.45, p, mat, R3.accG); }
  }
  const DOT = new THREE.SphereGeometry(1, 8, 6);
  // the quill writes a placed note: out of the inkwell, over to the staff, a trace round the note's oval, and back to the well
  const WRITE_IN = 0.4, WRITE_DUR = 0.8;
  function quillWrite() {
    const s = st.sub, sf = R3.sf, x = sf.X(GOAL_SU), y = sf.Y(s.p), t0 = G.t, rx = 0.62 * U * sf.k, ry = 0.34 * U * sf.k;
    const keys = [[t0, R3.rest.toArray()], [t0 + WRITE_IN, [x - rx, y + 0.02, 0.06], 'out']];
    for (let k = 1; k <= 16; k++) { const a = Math.PI + (k / 16) * Math.PI * 2; keys.push([t0 + WRITE_IN + WRITE_DUR * k / 16, [x + Math.cos(a) * rx, y + Math.sin(a) * ry, 0.02], 'linear']); }
    keys.push([t0 + WRITE_IN + WRITE_DUR + 0.18, [x + 0.25, y + 0.3, 0.3], 'out'], [t0 + WRITE_IN + WRITE_DUR + 0.7, R3.rest.toArray(), 'inOut']);
    R3.qPath = keys; R3.inkAt = t0 + WRITE_IN; R3.inkDur = WRITE_DUR;
    if (kit) for (let j = 0; j < 7; j++) kit.noise(now() + WRITE_IN + j * WRITE_DUR / 7, { dur: 0.08, filter: 'bandpass', f: 2400 + (j % 3) * 400, q: 2.5, gain: 0.045 });
    // a flat or sharp already chosen is stamped once the note is written
    if (s.acc) { const acc = s.acc; R3.stampAt = 1e9; at(WRITE_IN + WRITE_DUR + 0.25, () => { if (st.sub === s && s.acc === acc && s.p != null) ringStamp(acc); }); }
  }
  // a signet ring stamps its sign beside the note
  function ringStamp(acc) {
    const s = st.sub, sg = R3.seals.find((g) => g.userData.acc === acc); if (!sg || s.p == null) return;
    R3.ring = { sg, t0: G.t, to: [R3.sf.X(GOAL_SU - 1.45), R3.sf.Y(s.p)] }; R3.stampAt = G.t + 0.55;
    snd.play('swish', { gain: 0.2, dur: 0.25 }); snd.play('stamp', { gain: 0.32 }, now() + 0.55);
  }
  const facePoint = (ray) => {
    const f = R3.face; f.updateWorldMatrix(true, false);
    const nrm = new THREE.Vector3(0, 0, 1).transformDirection(f.matrixWorld), o = new THREE.Vector3().setFromMatrixPosition(f.matrixWorld);
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(nrm, o), hit = new THREE.Vector3();
    return ray.intersectPlane(pl, hit) ? f.worldToLocal(hit) : null;
  };
  let P_LO = -3, P_HI = 7;                                                                     // lowest and highest spots a note can be written (setupWrite)
  const snapP = (y) => K.clamp(Math.round((y - R3.sf.y0) / (U * R3.sf.k) * 2) / 2, P_LO, P_HI);
  function writeAt(lp, drop) {
    const s = st.sub; if (!lp) return;
    if (lp.x > 0.15 && lp.x < 2.45 && lp.y > -1.1 && lp.y < 1.1) { const p = snapP(lp.y); if (s.drag) s.drag.free = false; if (p !== s.p) { s.p = p; snd.play('tick', { gain: 0.15, f: 2600 }); } }
    else if (s.drag && !drop) { s.drag.free = true; s.drag.x = lp.x; s.drag.y = lp.y; }
    else if (drop) { s.p = null; }
    if (drop && !s.drag && s.p != null) quillWrite();
    drawWritten();
  }
  // the Up and Down buttons (and arrow keys) move the written note one line or space at a time; the first press writes it on the middle line
  function stepWrite(d) {
    const s = st.sub; if (!s || s.kind !== 'write' || s.locked || s.drag) return;
    const p = s.p == null ? 2 : K.clamp(s.p + d * 0.5, P_LO, P_HI); if (p === s.p) return;
    s.p = p; R3.stepAt[d > 0 ? 0 : 1] = G.t; snd.play('tick', { gain: 0.15, f: 2600 }); quillWrite(); drawWritten();
  }
  function setSeal(acc) {
    const s = st.sub; if (!s || s.kind !== 'write' || s.locked) return;
    s.acc = s.acc === acc ? 0 : acc;
    R3.seals.forEach((sg) => set(sg.userData.mat, sg.userData.acc === s.acc ? 1 : 0));
    if (s.acc && s.p != null) {
      const left = R3.inkAt >= 0 ? R3.inkAt + R3.inkDur - G.t : 0, acc = s.acc;
      if (left <= 0) ringStamp(acc); else { R3.stampAt = 1e9; at(left + 0.25, () => { if (st.sub === s && s.acc === acc && s.p != null) ringStamp(acc); }); }   // the quill is still writing
    }
    if (!s.acc) R3.stampAt = -1;
    drawWritten();
  }
  function checkWrite() {
    const s = st.sub; if (!s || s.kind !== 'write' || s.locked) return;
    if (s.p == null) { say('First drag the note onto the staff.'); return; }
    audio();
    const n = s.n, goal = pOf(n, st.inst.clef), ok = s.p === goal && s.acc === n.acc;
    // the right note in the wrong octave costs nothing: no mark, no used try, just another go
    const here = fromStep(Math.round(s.p * 2) + BOTTOM[st.inst.clef]);
    if (!ok && s.p !== goal && here.letter === n.letter && s.acc === n.acc) {
      snd.play('paper', { gain: 0.5, dur: 0.2 });
      say(`Right note, wrong octave: write the ${sci(n)} ${s.p < goal ? 'higher' : 'lower'} on the staff. That does not count against you, so try again.`);
      return;
    }
    if (ok) {
      s.locked = true; st.stopRes[st.stop] = !s.tries; mark(s.tries ? 0 : 1); snd.pluck(concert(n), 0.6, 0.2); snd.right(); drawWritten(C.good);
      say(s.tries ? 'That is it, on the second try.' : 'Correct!', 'good'); at(1.3, nextWrite);
    } else if (!s.tries) {
      s.tries = 1; snd.wrong();
      const wrongSpot = s.p !== goal;
      say(wrongSpot ? (here.letter === n.letter ? `That ${n.letter} is in the wrong octave, and ${sci(n)} needs ${n.acc ? (n.acc < 0 ? 'a flat' : 'a sharp') : 'no flat or sharp'}. Try once more.` : `Not quite: that spot is ${here.letter}. Try once more.`) : `Right spot. ${sci(n)} needs ${n.acc ? (n.acc < 0 ? 'a flat' : 'a sharp') : 'no flat or sharp'}.`, 'bad');
    } else {
      s.locked = true; st.stopRes[st.stop] = false; mark(0); snd.wrong(); snd.pluck(concert(n), 0.6, 0.16, now() + 0.45); s.p = pOf(n, st.inst.clef); s.acc = n.acc; quillWrite(); drawWritten(C.good);
      R3.seals.forEach((sg) => set(sg.userData.mat, sg.userData.acc === s.acc ? 1 : 0));
      say(`Here is ${sci(n)}.`, 'bad'); at(n.acc ? 3.0 : 2.2, nextWrite);
    }
  }
  function nextWrite() { finishStop(); }

  // ---------------------------------------------------------------- 4. Read Notes
  // the board's glass under its question, as the staff may fill it (face coordinates): below it are the frame and the targets
  const READ_WIN = [-0.92, 0.5];
  function setupRead() {
    const ns = staffNotes(st.seqs.read);   // quarter notes
    fitStaff(R4.sf, READ_WIN, st.inst.clef, Math.min(...ns.map((n) => reachLo(n, true))), Math.max(4.2, ...ns.map((n) => reachHi(n, true))));
    clear(R4.clefG); putClef(R4.sf, st.inst.clef, R4.clefG, R4.gilt);
    st.sub = { kind: 'read', seq: st.seqs.read, choices: [] }; newRead();
  }
  function newRead() {
    const s = st.sub, n = s.seq[st.q]; s.n = n; s.locked = false; s.t0 = G.t;
    // two other choices, each with a different name from the answer and from each other (the shields show names, not octaves)
    const others = []; for (const m of shuffle(pool())) { if (others.length === 2) break; if (pretty(m) !== pretty(n) && !others.some((o) => pretty(o) === pretty(m))) others.push(m); }
    const ch = [n].concat(others).sort((a, b) => a.midi - b.midi); s.choices = ch;
    R4.shields.forEach((q, k) => { clear(q.userData.labelG); q.visible = k < ch.length; if (ch[k]) text(q.userData.labelG, pretty(ch[k]), 0, 0.02, 0.012, { height: 0.42, face: CINZEL_B, maxW: 0.5 }); });
    clear(R4.noteG);
    s.nm = writeNote(R4.noteG, R4.sf, st.inst.clef, n, 7.6, 'q', glowing('#8a6a2a', 2.4, { rough: 0.4, rest: 1.25, restGlow: '#ffd88a', glow: C.lit, to: C.lit, tint: 1 }));
    R4.shields.forEach((q) => { tintTo(q.userData.mat, '#e05200'); set(q.userData.mat, 0); });
    say(R4.shieldWord ? `Which note is it? Strike its ${R4.shieldWord} (or press 1, 2 or 3).` : 'Which note is it? Click its name (or press 1, 2 or 3).');
  }
  function strike(k) {
    const s = st.sub; if (!s || s.kind !== 'read' || s.locked || !s.choices[k]) return;
    s.locked = true; audio();
    const q = R4.shields[k], ok = s.choices[k].name === s.n.name, ci = s.choices.findIndex((c) => c.name === s.n.name);
    wispTo(world(q, 0, 0.1, 0.15), 0.25, 0.25); q.userData.hitAt = G.t + 0.22;
    at(0.22, () => {
      snd.play('thud', { gain: 0.6, f: 140 }); kit && kit.tone(now(), { f: 1180, dur: 0.5, gain: 0.07, a: 0.001, verb: 0.4 }); snd.pluck(concert(s.n), 0.6, 0.2);
      if (ok) { for (const m of [q.userData.mat, s.nm.userData.mat]) { tintTo(m, C.good); set(m, 1); } }
      else { tintTo(q.userData.mat, C.bad); set(q.userData.mat, 1); const cq = R4.shields[ci]; tintTo(cq.userData.mat, C.good); set(cq.userData.mat, 1); }
      st.stopRes[st.stop] = ok; mark(ok ? 1 : 0); ok ? snd.right() : snd.wrong();
      say(ok ? `Yes, ${sci(s.n)}.` : `That note is ${sci(s.n)}.`, ok ? 'good' : 'bad');
      at(ok ? 1.0 : 1.8, () => { wispTo(restOf(st.stop), 0.4); finishStop(); });
    });
  }

  // ---------------------------------------------------------------- 5. Terms & Symbols
  function termScene(term) {
    const dyn = R5.dyn, sf = R5.sf, ink = M.ink; clear(dyn);
    const hl = inkLit(); R5.hlMats = [hl];
    const N = (n) => parseNote(n);
    const clefOf = term === 'Bass clef' ? 'bass' : 'treble';
    if (term !== 'Treble clef' && term !== 'Bass clef' && term !== 'Alto clef') putClef(sf, 'treble', dyn, ink);
    const LIT = (o) => Object.assign({ color: '#d24a00', glow: 0.25 }, o);   // (orange like the symbols: more glow turns words pink by day, none makes them brown at night)
    const ctxNotes = (list) => list.forEach(([n, su, kind]) => writeNote(dyn, sf, 'treble', N(n), su, kind, ink));
    switch (term) {
      case 'Treble clef': putClef(sf, 'treble', dyn, hl); ctxNotes([['G4', 9, 'q'], ['B4', 12.5, 'h'], ['D5', 16, 'h']]); break;
      case 'Alto clef': putClef(sf, 'alto', dyn, hl); [['D4', 9, 'q'], ['F4', 12.5, 'h'], ['A4', 16, 'h']].forEach(([n, su, k]) => writeNote(dyn, sf, 'alto', N(n), su, k, ink)); break;
      case 'Bass clef': putClef(sf, 'bass', dyn, hl); [['D3', 9, 'q'], ['F3', 12.5, 'h'], ['A3', 16, 'h']].forEach(([n, su, k]) => writeNote(dyn, sf, 'bass', N(n), su, k, ink)); break;
      case 'Staff': for (let k = 0; k < 5; k++) add(dyn, box(4.3, 0.035, 0.012, 2.15, 0, 0.008), hl, sf.x0, sf.y0 + k * U, 0, { cast: false }); break;
      case 'Bar line': ctxNotes([['G4', 7, 'h'], ['B4', 10.2, 'h'], ['A4', 16, 'w']]); sf.put('barline', 13, 0, hl, dyn); break;
      case 'Double bar line': ctxNotes([['G4', 8, 'h'], ['B4', 12, 'h'], ['G4', 16, 'h']]); sf.put('barline', 19.9, 0, hl, dyn); sf.put('thick', 20.6, 0, hl, dyn); break;
      case 'Measure': { sf.put('barline', 6.5, 0, ink, dyn); sf.put('barline', 16.5, 0, ink, dyn); ctxNotes([['G4', 9.2, 'h'], ['B4', 13.6, 'h']]);
        const m = glowing('#f58a00', 0.25, { glow: '#f58a00', to: '#f58a00', tint: 1 }); m.transparent = true; m.opacity = 0.92; m.depthWrite = false; R5.hlMats.push(m); add(dyn, box(10 * U, 4 * U + 0.14, 0.004), m, sf.X(11.5), sf.Y(2), 0.001, { cast: false }); R5.hlMats.shift(); break; }
      case 'Repeat sign': ctxNotes([['G4', 8, 'h'], ['B4', 12, 'h'], ['D5', 15.5, 'q']]); sf.put('dots', 18.9, 0, hl, dyn); sf.put('barline', 19.7, 0, hl, dyn); sf.put('thick', 20.4, 0, hl, dyn); break;
      case 'Time signature': sf.put('four', 3.8, 2, hl, dyn); sf.put('four', 3.8, 0, hl, dyn); ctxNotes([['G4', 9, 'h'], ['B4', 13, 'h']]); sf.put('barline', 17, 0, ink, dyn); break;
      case 'Whole note': writeNote(dyn, sf, 'treble', N('G4'), 11.5, 'w', hl); break;
      case 'Half note': writeNote(dyn, sf, 'treble', N('G4'), 11.5, 'h', hl); break;
      case 'Quarter note': writeNote(dyn, sf, 'treble', N('G4'), 11.5, 'q', hl); break;
      case 'Whole rest': sf.put('wholeRest', 11.5, 0, hl, dyn); break;
      case 'Half rest': sf.put('halfRest', 11.5, 0, hl, dyn); break;
      case 'Quarter rest': ctxNotes([['G4', 7.5, 'q'], ['A4', 15.5, 'q']]); sf.put('rest', 11.5, 0, hl, dyn); break;
      case 'Sharp': writeNote(dyn, sf, 'treble', N('F4'), 12.5, 'w', ink); sf.put('sharp', 11.05, pOf(N('F4'), 'treble'), hl, dyn); break;
      case 'Flat': writeNote(dyn, sf, 'treble', N('B4'), 12.5, 'w', ink); sf.put('flat', 11.05, pOf(N('B4'), 'treble'), hl, dyn); break;
      case 'Natural': writeNote(dyn, sf, 'treble', N('A4'), 12.5, 'w', ink); sf.put('natural', 11.05, pOf(N('A4'), 'treble'), hl, dyn); break;
      case 'Breath mark': ctxNotes([['G4', 8, 'h'], ['B4', 13.5, 'h']]); sf.put('breath', 10.9, 5.5, hl, dyn); break;
      case 'Fermata': ctxNotes([['G4', 7.5, 'q'], ['A4', 9.6, 'q']]); writeNote(dyn, sf, 'treble', N('B4'), 13, 'w', ink); sf.put('fermata', 13, 5.6, hl, dyn); sf.put('thick', 17.2, 0, ink, dyn); sf.put('barline', 16.6, 0, ink, dyn); break;
      case 'Pick-up note': sf.put('four', 4.4, 2, ink, dyn); sf.put('four', 4.4, 0, ink, dyn); writeNote(dyn, sf, 'treble', N('D5'), 7.2, 'q', hl); sf.put('barline', 9.2, 0, ink, dyn); ctxNotes([['G4', 11.2, 'h'], ['B4', 15, 'h']]); sf.put('barline', 18.6, 0, ink, dyn); break;
      case 'Forte': case 'Mezzo forte': case 'Piano': ctxNotes([['G4', 8, 'h'], ['B4', 12, 'h'], ['D5', 16, 'h']]); text(dyn, { Forte: 'f', 'Mezzo forte': 'mf', Piano: 'p' }[term], sf.X(7.6), sf.Y(-1.1), 0.004, LIT({ height: 0.3, face: 'italic 700 {px}px "Alegreya"' })); break;
      case 'Eighth note': { ctxNotes([['G4', 7.5, 'q'], ['A4', 15.5, 'q']]); const e = writeNote(dyn, sf, 'treble', N('C5'), 11.5, 'q', hl); add(e, gly('flagDown')[0], hl, 0, 0, 0, { cast: false }); break; }
      case 'Beam': { ctxNotes([['G4', 7.5, 'q']]); const a = writeNote(dyn, sf, 'treble', N('B4'), 10.5, 'q', ink), b = writeNote(dyn, sf, 'treble', N('B4'), 12.3, 'q', ink); void b; add(a, box(1.93, 0.5, 0.12), hl, -0.57 - 0.065 + 0.965, -3.15, 0, { cast: false }); ctxNotes([['A4', 15.5, 'h']]); break; }
      case 'Allegro': case 'Moderato': case 'Andante': ctxNotes([['G4', 8.5, 'q'], ['B4', 11, 'q'], ['D5', 13.5, 'q'], ['B4', 16, 'q']]); text(dyn, term, sf.X(9.5), sf.Y(6.6), 0.004, LIT({ height: 0.24, face: '700 {px}px "Alegreya"' })); break;
      case 'Crescendo': case 'Diminuendo': ctxNotes([['G4', 8, 'q'], ['A4', 10.6, 'q'], ['B4', 13.2, 'q'], ['C5', 15.8, 'q']]); hairpin(sf, 7.6, 16.4, -1.3, term === 'Crescendo', hl, dyn); break;
      case 'Measure number': sf.put('barline', 10, 0, ink, dyn); ctxNotes([['G4', 7.8, 'q'], ['B4', 12.2, 'h'], ['D5', 15.8, 'h']]); sf.put('barline', 18.4, 0, ink, dyn); text(dyn, '5', sf.X(10.4), sf.Y(5.6), 0.004, LIT({ height: 0.2, face: '700 {px}px "Alegreya"' })); break;
      case 'Tie': ctxNotes([['G4', 9, 'h'], ['G4', 14.5, 'h']]); sf.put('barline', 11.8, 0, ink, dyn); arcOn(sf, 9.6, 13.9, 0.15, -1, hl, dyn); break;
      case 'Slur': ctxNotes([['G4', 8, 'q'], ['B4', 10.6, 'q'], ['D5', 13.2, 'q']]); arcOn(sf, 7.8, 13.4, 5.2, 1, hl, dyn); ctxNotes([['B4', 16, 'q']]); break;
      case 'Dotted half note': { ctxNotes([['B4', 15.8, 'q']]); const e = writeNote(dyn, sf, 'treble', N('G4'), 10.5, 'h', hl); add(e, gly('dot')[0], hl, 1.15, 0.5, 0, { cast: false }); break; }
      case 'Dotted quarter note': { const e = writeNote(dyn, sf, 'treble', N('A4'), 10.5, 'q', hl); add(e, gly('dot')[0], hl, 1.15, 0.0, 0, { cast: false }); const f = writeNote(dyn, sf, 'treble', N('B4'), 13.2, 'q', ink); add(f, gly('flagDown')[0], ink, 0, 0, 0, { cast: false }); ctxNotes([['G4', 16, 'q']]); break; }
      case 'Accent': ctxNotes([['G4', 8, 'q'], ['D5', 15.5, 'q']]); writeNote(dyn, sf, 'treble', N('B4'), 11.8, 'q', ink); sf.put('accent', 11.8, 5.0, hl, dyn); break;
      case 'First ending': case 'Second ending': {
        sf.put('barline', 6.2, 0, ink, dyn); ctxNotes([['G4', 8.4, 'h'], ['B4', 14.6, 'h']]); sf.put('dots', 11.4, 0, ink, dyn); sf.put('barline', 12.1, 0, ink, dyn); sf.put('thick', 12.7, 0, ink, dyn); sf.put('thick', 19.6, 0, ink, dyn); sf.put('barline', 19.0, 0, ink, dyn);
        [[6.4, 12.4, '1.'], [13.0, 18.6, '2.']].forEach(([a, b, l], k) => { const m = (k === 0) === (term === 'First ending') ? hl : ink; add(dyn, box((b - a) * U, 0.025, 0.01), m, sf.X((a + b) / 2), sf.Y(6.6), 0.004, { cast: false }); add(dyn, box(0.025, 1.2 * U, 0.01), m, sf.X(a), sf.Y(6.0), 0.004, { cast: false }); text(dyn, l, sf.X(a + 0.9), sf.Y(5.95), 0.004, m === hl ? LIT({ height: 0.18 }) : { height: 0.18 }); });
        break; }
      case 'D.C. al Fine': ctxNotes([['G4', 6.5, 'h'], ['B4', 12.5, 'h']]); sf.put('barline', 9.8, 0, ink, dyn); text(dyn, 'Fine', sf.X(9.4), sf.Y(-1.15), 0.004, { height: 0.17, face: 'italic 700 {px}px "Alegreya"' }); sf.put('barline', 16.4, 0, ink, dyn); sf.put('thick', 17.0, 0, ink, dyn); text(dyn, 'D.C. al Fine', sf.X(15.2), sf.Y(-1.15), 0.004, LIT({ height: 0.2, face: 'italic 700 {px}px "Alegreya"' })); break;
      case 'Eighth rest': ctxNotes([['G4', 7.5, 'q'], ['A4', 15.5, 'q']]); sf.put('eighthRest', 11.5, 0, hl, dyn); break;
      case 'Key signature': sf.put('flat', 4.7, 2, hl, dyn); sf.put('flat', 5.8, 3.5, hl, dyn); sf.put('four', 7.9, 2, ink, dyn); sf.put('four', 7.9, 0, ink, dyn); ctxNotes([['G4', 10.5, 'h'], ['D5', 14, 'h']]); sf.put('barline', 17.5, 0, ink, dyn); break;
      case 'Ledger line': note(dyn, 'w', 0, sf.X(11.5), sf.Y(-1), ink); sf.put('ledger', 11.5, -1, hl, dyn); break;
    }
  }
  // what the course's cards say each term means
  const MEANING = { Fermata: 'pause', 'Breath mark': 'take a breath', Forte: 'loud and strong', 'Mezzo forte': 'moderately loud', Piano: 'soft and quiet', Allegro: 'fast and bright', Moderato: 'moderate speed', Andante: 'moderately slow',
    Crescendo: 'gradually louder', Diminuendo: 'gradually softer', 'D.C. al Fine': 'repeat from the beginning until Fine', Accent: 'play the note stronger', Slur: 'play the notes smoothly', Tie: 'hold for both notes' };
  // a card's words: one line, or two when the term is long (so "Dotted quarter note" stays readable)
  function setLabel(tb, str) {
    const old = tb.userData.label; tb.remove(old); old.traverse((o) => { if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); } });
    const g = new THREE.Group(), maxW = tb.userData.w - 0.12; tb.add(g); tb.userData.label = g;
    if (str.length > 16 && str.includes(' ')) {
      const sp = [...str].map((c, i) => (c === ' ' ? i : -1)).filter((i) => i > 0).sort((a, b) => Math.abs(a - str.length / 2) - Math.abs(b - str.length / 2))[0];
      text(g, str.slice(0, sp), 0, 0.058, 0.026, { height: 0.13, maxW }); text(g, str.slice(sp + 1), 0, -0.068, 0.026, { height: 0.13, maxW });
    } else text(g, str, 0, -0.005, 0.026, { height: 0.172, maxW });
  }
  function setupTerms() { st.sub = { kind: 'terms', order: st.seqs.terms }; newTerm(); }
  function newTerm() {
    const s = st.sub, ti = s.order[st.q]; s.ti = ti; s.locked = false; s.t0 = G.t;
    termScene(TERMS[ti]); sig('onTerm', TERMS[ti]);
    const tp = termPool(), all = tp.fresh.concat(tp.review);
    s.opts = shuffle([ti, ...shuffle(all.filter((j) => j !== ti)).slice(0, tiles.length - 1)]);
    // fewer terms than cards: the spare cards stay hidden (they come back for the ending)
    tiles.forEach((tb, k) => { tb.visible = k < s.opts.length; setLabel(tb, k < s.opts.length ? TERMS[s.opts[k]] : ''); tintTo(tb.userData.mat, C.lit); set(tb.userData.mat, 0); });
    say('Name the Orange Term or Symbol.');
  }
  function pickCard(k) {
    const s = st.sub; if (!s || s.kind !== 'terms' || s.locked || k >= s.opts.length) return;
    s.locked = true; audio();
    const ok = s.opts[k] === s.ti;
    { const tb = tiles[k]; tb.userData.hitAt = G.t; wispTo(world(tb, 0.42, 0.05, 0.12), 0.25, 0.15); tintTo(tb.userData.mat, ok ? C.good : C.bad); set(tb.userData.mat, 1); snd.play('tock', { gain: 0.5, f: 760 }); }
    const ck = s.opts.indexOf(s.ti); if (!ok) { tintTo(tiles[ck].userData.mat, C.good); set(tiles[ck].userData.mat, 1); }
    st.stopRes[st.stop] = ok; mark(ok ? 1 : 0); ok ? (snd.chime('F6', 0.13), snd.right()) : snd.wrong();
    const mean = MEANING[TERMS[s.ti]] ? ` (${MEANING[TERMS[s.ti]]})` : '';
    say(ok ? `Correct: ${TERMS[s.ti]}${mean}.` : `The answer is ${TERMS[s.ti]}${mean}.`, ok ? 'good' : 'bad');
    at(ok ? 1.1 : 2.0, () => { if (st.stop === NS - 1) R5.hlMats = []; finishStop(); });
  }

  // ---------------------------------------------------------------- 7 and 8. Read Solfege and Read Intervals: pick the card that names it
  // A question is { clef, sig, key, notes, answer } from the backend: one note and its scale degree (solfege), or two notes and the
  // half steps between them (intervals). The cards are the answers the course teaches by the level (the backend's
  // activity_progression_levels), as in the original exercises, always with the question's own answer.
  const SYLLABLES = { 1: 'Do', 2: 'Re', 3: 'Mi', 4: 'Fa', 5: 'Sol', 6: 'La', 7: 'Ti' };
  const INTERVALS = { unison: 0, minor_second: 1, major_second: 2, minor_third: 3, major_third: 4, perfect_fourth: 5, perfect_fifth: 7 };
  const INTERVAL_NAME = { 0: 'Unison', 1: 'Minor 2nd', 2: 'Major 2nd', 3: 'Minor 3rd', 4: 'Major 3rd', 5: 'Perfect 4th', 7: 'Perfect 5th' };
  const TAUGHT = { 6: [[1, 2, 3], [1, 2, 3, 4], [1, 2, 3, 4, 5]], 7: [[0, 2, 4], [0, 2, 4], [0, 2, 4, 5], [0, 2, 4, 5], [2, 4, 5, 7], [2, 4, 5, 7], [1, 2, 4, 5, 7]] };
  const cardText = (g, a) => (g === 6 ? SYLLABLES : INTERVAL_NAME)[a];
  // a key's name ("Bb major") as its signature, sharps positive and flats negative; null if there is no such key
  function sigOf(key) {
    const [tonic, mode] = String(key).split(' '), name = tonic.replace(/b$/, '♭').replace(/[#s]$/, '♯');
    for (let n = -7; n <= 7; n++) if ((mode === 'major' || mode === 'minor') && keyName(n, mode) === name) return n;
    return null;
  }
  function quizOf(g, q) {
    const sig = sigOf(q.key), notes = (g === 6 ? [q.note] : q.pitches).map(noteOf), answer = g === 6 ? q.degree : INTERVALS[q.interval];
    if (sig == null || !(q.clef in KEYPOS) || cardText(g, answer) == null || notes.length !== (g === 6 ? 1 : 2)) return null;
    if (g === 7 && Math.abs(notes[1].midi - notes[0].midi) !== answer) return null;
    return { clef: q.clef, sig, key: q.key, notes, answer };
  }
  function drawSig(sf, sig, clef, x, mat, parent) { for (let i = 0; i < Math.abs(sig); i++) sf.put(sig < 0 ? 'flat' : 'sharp', x + i * 1.1, (sig < 0 ? FLAT_AT : SHARP_AT)[i] + KEYPOS[clef], mat, parent); }
  function drawQuiz(g, { clef, sig, notes }) {
    const { dyn, sf } = QUIZ[g], mat = inkLit(), signed = sigNotes(sig); clear(dyn); putClef(sf, clef, dyn); drawSig(sf, sig, clef, 4.5, M.ink, dyn);
    notes.forEach((n, i) => {
      // an accidental the signature already gives is not written again; a note that cancels one gets a natural
      const x = notes.length === 1 ? 12.5 : 12 + i * 4.5, given = signed.find((l) => l[0] === n.name[0]), acc = given ? (given[1] === '♭' ? -1 : 1) : 0;
      writeNote(dyn, sf, clef, n.acc === acc ? Object.assign({}, n, { acc: 0 }) : n, x, 'w', mat);
      if (acc && !n.acc) sf.put('natural', x - 1.45, pOf(n, clef), mat, dyn);
    });
    return mat;
  }
  function setupQuiz() {
    const g = gameOf(st.stop), seq = st.seqs[SEQ[g]], s = st.sub = { kind: 'quiz', g, q: seq[st.q], locked: false }, taught = TAUGHT[g];
    const level = (BK.prog && BK.prog[KINDS[g]]) || CH.n, all = taught[Math.min(level, taught.length) - 1];
    s.ink = drawQuiz(g, s.q);
    const more = all.filter((a) => a !== s.q.answer), cards = QUIZ[g].cards;
    s.opts = [s.q.answer, ...more.slice(0, cards.length - 1)].sort((a, b) => a - b);
    const n = s.opts.length;
    cards.forEach((q, k) => { const u = q.userData; q.visible = k < n; q.position.x = (k - (n - 1) / 2) * 1.02; clear(u.labelG); tintTo(u.mat, C.lit); set(u.mat, 0); if (k >= n) return;
      const [a, b] = cardText(g, s.opts[k]).split(' '); if (b) { text(u.labelG, a, 0, 0.1, 0, { height: 0.16, maxW: 0.84 }); text(u.labelG, b, 0, -0.12, 0, { height: 0.18, maxW: 0.84 }); } else text(u.labelG, a, 0, 0, 0, { height: 0.24, maxW: 0.84 }); });
    say(g === 6 ? `In ${s.q.key}, which syllable is this note? Click its card (or press 1 to ${n}).` : `How far apart are these notes? Click the card (or press 1 to ${n}).`);
  }
  function pickQuiz(k) {
    const s = st.sub; if (!s || s.kind !== 'quiz' || s.locked || k >= s.opts.length) return;
    s.locked = true; audio();
    const { g, q } = s, cards = QUIZ[g].cards, ok = s.opts[k] === q.answer, [a, b] = q.notes, letter = (n) => pretty(n).replace(/-?\d+$/, '');
    wispTo(world(cards[k], 0.4, 0.1, 0.15), 0.25, 0.15); snd.play('tock', { gain: 0.5, f: 700 });
    tintTo(cards[k].userData.mat, ok ? C.good : C.bad); set(cards[k].userData.mat, 1);
    if (!ok) { const right = cards[s.opts.indexOf(q.answer)].userData.mat; tintTo(right, C.good); set(right, 1); }
    tintTo(s.ink, ok ? C.good : C.bad); set(s.ink, 1);
    // the notes as written: these courses have no instrument to transpose for
    q.notes.forEach((n, i) => snd.pluck(NAMES[n.midi % 12] + (Math.floor(n.midi / 12) - 1), 0.7, 0.2, now() + 0.35 + i * 0.5));
    st.stopRes[st.stop] = ok; mark(ok ? 1 : 0); ok ? snd.right() : snd.wrong();
    const name = cardText(g, q.answer), what = g === 6 ? `${letter(a)} is ${name} in ${q.key}.` : a.midi === b.midi ? `Both notes are ${letter(a)}: a unison.` : `${letter(a)} ${b.midi > a.midi ? 'up' : 'down'} to ${letter(b)} is a ${name.toLowerCase()}.`;
    say(`${ok ? 'Correct!' : 'Not quite.'} ${what}`, ok ? 'good' : 'bad');
    at(ok ? 1.8 : 2.8, () => finishStop());
  }

  // ---------------------------------------------------------------- a game not built yet: only its Coming soon sign (realm-game.js)
  function setupSoon() { st.sub = { kind: 'soon' }; say(`${GAMES[gameOf(st.stop)].name} is coming soon. Press Next island to climb on.`); }

  // ---------------------------------------------------------------- 6. Key Signatures: find the notes the signature changes
  // Effect questions have a signed signature and clef; naming questions additionally carry a mode.
  // Sharps join in the order F C G D A E B and flats in B E A D G C F.
  const FIFTHS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'], KEYPOS = { treble: 0, alto: -0.5, bass: -1 };   // how far a clef's signature moves from the treble's
  const SHARP_AT = [4, 2.5, 4.5, 3, 1.5, 3.5, 2], FLAT_AT = [2, 3.5, 1.5, 3, 1, 2.5, 0.5];
  const sigNotes = (n) => sigLetters(n).map((l) => l + (n < 0 ? '♭' : '♯'));
  // the key's name: n fifths up from C major or A minor
  const keyName = (n, mode) => { const i = n + (mode === 'minor' ? 4 : 1), o = Math.floor(i / 7); return FIFTHS[i - 7 * o] + (o < 0 ? '♭' : o > 0 ? '♯' : ''); };
  const sigLetters = (n) => (n < 0 ? FIFTHS.slice().reverse() : FIFTHS).slice(0, Math.abs(n));
  const sigWhy = (n) => {
    const l = sigLetters(n), list = l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0];
    return l.length === 7 ? `Every note is ${n < 0 ? 'flat' : 'sharp'}.` : l.length ? `Every ${list} is ${n < 0 ? 'flat' : 'sharp'}, high or low.` : 'With no sharps or flats, no note changes.';
  };
  // Two bars of 4/4 to read under the backend's signature. Only the signature comes with the question; which of these notes it changes
  // follows from it (#32). The notes lie from a line below the staff to the space above the first line over it: 14 places in a row, so
  // every letter has exactly two, an octave apart. At least one changed letter is always written in both.
  const SIG_LO = -2, SIG_HI = 11;   // (in steps from the bottom line)
  function twoBars(sig, clef) {
    const ls = sigLetters(sig), k = ls.length, all = [], any = (a) => a[Math.floor(Math.random() * a.length)];
    for (let i = SIG_LO; i <= SIG_HI; i++) { const n = fromStep(BOTTOM[clef] + i); all.push(ls.includes(n.letter) ? Object.assign(fromStep(n.step, Math.sign(sig)), { hit: true }) : n); }
    const N = k <= 3 && Math.random() < 0.5 ? 7 : 6, THREES = ['qqh', 'hqq', 'qhq'], bars = shuffle(N === 7 ? ['qqqq', any(THREES)] : Math.random() < 0.6 ? [any(THREES), any(THREES)] : ['qqqq', 'hh']);
    const a = k === 7 ? N : k === 6 ? N - 1 - Math.floor(Math.random() * 2) : Math.min(2 * k, 3 + Math.floor(Math.random() * (N - 4)));   // how many notes it changes: at least two are left as they are, unless it changes nearly every letter
    const hits = shuffle(ls).flatMap((l) => shuffle(all.filter((n) => n.letter === l))).slice(0, a), rest = shuffle(all.filter((n) => !n.hit)).slice(0, N - hits.length);
    // the smoothest of several orders, so it reads like a tune
    let best = null, least = Infinity;
    for (let i = 0; i < 40; i++) { const t = shuffle([...hits, ...rest]), d = t.reduce((q, n, j) => q + (j ? Math.abs(n.step - t[j - 1].step) : 0), 0); if (d < least) { least = d; best = t; } }
    let i = 0; return bars.map((b) => [...b].map((kind) => Object.assign({}, best[i++], { kind })));
  }
  // Every note counts, right when it is marked and affected, or left alone and not affected. So the total is never zero, even under a
  // signature with no sharps or flats, where leaving every note alone is right
  function sigScore(notes) {
    const N = notes.length, right = notes.filter((o) => !!o.on === !!o.n.hit).length;
    return { N, right, ok: right === N, c: right / N };
  }
  function setupKeys() { st.sub = { kind: 'keys', seq: st.seqs.keys }; newKey(); }
  // the clef, the signature, 4/4 and the two bars, as large as the panel allows; returns the notes in order
  function drawKey({ sig, clef }) {
    clear(R6.dyn);
    const sf = R6.sf, D = R6.dyn, n = Math.abs(sig), wid = { q: 2.1, h: 2.6 }, bars = twoBars(sig, clef), xT = n ? 4.9 + n * 1.1 : 4.1, x0 = xT + 1.7;
    const need = x0 + bars.flat().reduce((q, m) => q + wid[m.kind], 0) + 1.3, len = sf.len / U, room = [-1.02, 1.2];
    const lo = SIG_LO / 2 - 0.6, hi = SIG_HI / 2 + 0.6, k = Math.min(1, len / need, (room[1] - room[0]) / ((hi - lo) * U)); sf.fit(k, (room[0] + room[1]) / 2 - (lo + hi) / 2 * U * k);
    const spare = (len / k - need) / bars.flat().length;
    putClef(sf, clef, D);
    for (let i = 0; i < n; i++) sf.put(sig < 0 ? 'flat' : 'sharp', 4.5 + i * 1.1, (sig < 0 ? FLAT_AT : SHARP_AT)[i] + KEYPOS[clef], M.ink, D);
    sf.put('four', xT, 2, M.ink, D); sf.put('four', xT, 0, M.ink, D);
    let x = x0; const out = [];
    bars.forEach((bar, b) => {
      if (b) { sf.put('barline', x, 0, M.ink, D); x += 0.3; }
      bar.forEach((m) => {
        const w = wid[m.kind] + spare, su = x + w / 2, o = R6.spots[out.length], g = writeNote(D, sf, clef, Object.assign({}, m, { acc: 0 }), su, m.kind);   // (written plain: the signature is what changes it)
        o.mark.position.set(sf.X(su), sf.Y(pOf(m, clef)), 0); o.mark.scale.set(U * k * 1.02, U * k * 0.98, 1); o.mark.visible = false;
        o.hit.position.x = sf.X(su); o.hit.scale.x = w * U * k; o.hit.visible = true; out.push({ n: m, g, x: sf.X(su), on: false }); x += w;
      });
    });
    sf.put('barline', len / k - 0.75, 0, M.ink, D); sf.put('thick', len / k - 0.25, 0, M.ink, D);
    R6.spots.slice(out.length).forEach((o) => { o.mark.visible = o.hit.visible = false; });
    return out;
  }
  function newKey() {
    const s = st.sub, key = s.seq[st.q]; s.key = key; s.locked = false; set(R6.panelM, 0); set(R6.lockM, 0); s.notes = drawKey(key);
    say('Touch every note the key signature changes, then press Check. If none change, just press Check.');
  }
  function showSpot(k, hex) { const o = R6.spots[k]; o.mark.visible = !!hex; if (hex) { tintTo(o.mat, hex); set(o.mat, 1); } }
  function touchSigNote(k) {
    const s = st.sub; if (!s || s.kind !== 'keys' || s.locked || k >= s.notes.length) return;
    audio(); const o = s.notes[k]; o.on = !o.on; showSpot(k, o.on ? '#ffc23a' : null);
    snd.play('tock', { gain: 0.45, f: o.on ? 760 : 520 }); wispTo(world(R6.face, o.x, 1.05, 0.25), 0.25, 0.1);   // (over the note, not on it)
  }
  function checkKeys() {
    const s = st.sub; if (!s || s.kind !== 'keys' || s.locked) return;
    s.locked = true; audio();
    const { N, right, ok, c } = sigScore(s.notes);
    // green: changed, and found; orange: changed, but missed; red: chosen, but not changed. Each has its name below the staff
    s.notes.forEach((o, k) => {
      const c = o.n.hit ? (o.on ? C.good : '#ff8a1f') : o.on ? C.bad : null; showSpot(k, c);
      if (c) text(R6.dyn, pretty(o.n), o.x, -1.12, 0.004, { height: 0.2, face: CINZEL_B, color: o.n.hit ? (o.on ? '#187a45' : '#b04a00') : '#b01c34' });
    });
    if (ok) {
      tintTo(R6.panelM, C.good); set(R6.panelM, 0.3); tintTo(R6.lockM, C.good); set(R6.lockM, 1); snd.play('click', { gain: 0.6 }, now() + 0.3);
      s.notes.forEach((o, i) => snd.chime(concert(o.n), 0.13, now() + 0.35 + i * 0.2));   // the two bars, as the signature makes them sound
    }
    st.stopRes[st.stop] = ok; mark(c); ok ? snd.right() : snd.wrong();
    say(`${ok ? `Yes, all ${N} notes!` : `${right} of ${N} notes right.`} ${sigWhy(s.key.sig)}`, ok ? 'good' : 'bad');
    at(ok ? 2.4 : 4, () => finishStop());
  }

  // ---------------------------------------------------------------- 10. Name the Key
  const keyWhy = (n, mode) => {
    const l = sigNotes(n), c = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][l.length], name = `${keyName(n, mode)} ${mode}`;
    return l.length ? `${c} ${n < 0 ? 'flat' : 'sharp'}${l.length > 1 ? 's' : ''}, ${l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]}, is ${name}.` : `No sharps or flats is ${name}.`;
  };
  function setupNameKey() { st.sub = { kind: 'namekey', seq: st.seqs.namekey }; newNameKey(); }
  function drawNameKey({ sig, clef }) {
    clear(RK.dyn); putClef(RK.sf, clef, RK.dyn);
    const hl = inkLit(), n = Math.abs(sig), x = 5.4 + Math.max(2, n) * 1.1;
    for (let i = 0; i < n; i++) RK.sf.put(sig < 0 ? 'flat' : 'sharp', 4.5 + i * 1.1, (sig < 0 ? FLAT_AT : SHARP_AT)[i] + KEYPOS[clef], hl, RK.dyn);
    RK.sf.put('four', x, 2, M.ink, RK.dyn); RK.sf.put('four', x, 0, M.ink, RK.dyn); RK.sf.put('barline', 21.2, 0, M.ink, RK.dyn);
  }
  function newNameKey() {
    const s = st.sub, key = s.seq[st.q]; s.key = key; s.locked = false; drawNameKey(key); set(RK.panelM, 0);
    // the other keys have nearby signatures, all in the question's mode
    const near = []; for (let k = key.sig - 3; k <= key.sig + 3; k++) if (k !== key.sig && Math.abs(k) <= 7) near.push(k);
    s.opts = shuffle([key.sig, ...shuffle(near).slice(0, RK.keys.length - 1)]);
    const n = s.opts.length;
    RK.keys.forEach((kg, k) => { const u = kg.userData; kg.visible = k < n; kg.position.x = (k - (n - 1) / 2) * 1.18; clear(u.labelG); u.turnAt = -9; tintTo(u.tagMat, C.lit); set(u.tagMat, 0); if (k < n) text(u.labelG, `${keyName(s.opts[k], key.mode)} ${key.mode}`, 0, 0, 0.0, { height: 0.15, face: CINZEL, maxW: 0.86 }); });
    say(`Which ${key.mode} key has this signature? Click its key (or press 1 to ${n}).`);
  }
  function pickKey(k) {
    const s = st.sub; if (!s || s.kind !== 'namekey' || s.locked || k >= s.opts.length) return;
    s.locked = true; audio();
    const { sig, mode, clef } = s.key, ok = s.opts[k] === sig, u = RK.keys[k].userData; u.hitAt = G.t; wispTo(world(RK.keys[k], 0, -0.7, 0.25), 0.25, 0.15);
    snd.play('tock', { gain: 0.5, f: 520 }); tintTo(u.tagMat, ok ? C.good : C.bad); set(u.tagMat, 1);
    if (ok) {
      u.turnAt = G.t + 0.15; tintTo(RK.panelM, C.good); snd.play('click', { gain: 0.6 }, now() + 0.4);
      at(0.6, () => { set(RK.panelM, 0.6); const pc = (((sig * 7 + (mode === 'minor' ? 9 : 0)) % 12) + 12) % 12, t = { treble: 65, alto: 53, bass: 41 }[clef] + (pc + 7) % 12;   // the key's first three notes
        [0, 2, mode === 'minor' ? 3 : 4].forEach((d, i) => snd.chime(concert({ midi: t + d }), 0.15, now() + i * 0.24)); });
    } else { const cu = RK.keys[s.opts.indexOf(sig)].userData; tintTo(cu.tagMat, C.good); set(cu.tagMat, 1); }
    st.stopRes[st.stop] = ok; mark(ok ? 1 : 0); ok ? snd.right() : snd.wrong();
    say(ok ? `Yes! ${keyWhy(sig, mode)}` : `Not quite. ${keyWhy(sig, mode)}`, ok ? 'good' : 'bad');
    at(ok ? 1.8 : 2.6, () => finishStop());
  }

  // ---------------------------------------------------------------- per frame
  // during a rhythm the wisp hops to each stone or note so that it lands just as that beat is heard
  function wispOnBeat(s) {
    const a = now() - heard(), P = s.path, hop = Math.min(0.12, s.beat * 0.4);
    let k = -1; while (k + 1 < P.length && P[k + 1].at - hop <= a) k++;
    if (k < 0) return;
    const p = P[k], e = K.ease.inOut(K.clamp((a - (p.at - hop)) / hop));
    WS.free = false; WS.pos.copy(k ? P[k - 1].pos : s.from).lerp(p.pos, e); WS.pos.y += p.lift * Math.sin(e * Math.PI);
  }
  function frame(t) {
    G.t = t; pair.g = t; pair.a = AC ? now() : null; ambient(); moveKeys(); PIA.frame();
    { const s = st.sub; if (s && s.kind === 'rhythm' && s.path && (s.phase === 'count' || s.phase === 'tap' || s.phase === 'listen')) wispOnBeat(s); }
    for (let i = 0; i < st.events.length; i++) { const e = st.events[i]; if (t >= e.t) { st.events.splice(i--, 1); e.fn(); } }
    if (st.fly) {
      const f = st.fly, k = f.keys, e = t - f.t0; let j = 1; while (j < k.length - 1 && e > k[j][0]) j++;
      G.tau = K.lerp(k[j - 1][1], k[j][1], K.clamp((e - k[j - 1][0]) / (k[j][0] - k[j - 1][0])));
      showFlightProps(G.tau);
      if (e >= k[k.length - 1][0]) { st.fly = null; f.then && f.then(); }
    }
    if (G.mode === 'finale') { G.endTau = Math.min(T.end, T.lift + (t - st.endStart)); if (G.endTau >= T.end - 1.2) { G.mode = 'summary'; st.sumAt = t; saveBest(); } }
    if (G.mode === 'summary') { G.endTau = T.end; G.summaryFade = K.seg(t, st.sumAt, st.sumAt + 0.8); }
    const s = st.sub;
    // Read Rhythms cues: the Count in sign glows while an exercise waits to start, the drum while the rhythm is tapped
    { const r = G.mode === 'play' && !st.fly && s && s.kind === 'rhythm'; R1.cueCount = r && s.phase === 'ready' ? 1 : 0; R1.cueDrum = r && s.phase === 'tap' ? 1 : 0;
      // timing matters most here, so slow devices get a light picture: only the rhythm's own props are drawn afresh each frame
      S.moving = r ? R1.moving : null; }
    // the wisp drifts back to its resting place when nothing has happened for a while
    if (G.mode === 'play' && WS.free && t > WS.t0 + WS.dur + 2.5 && !(s && s.kind === 'rhythm' && s.phase !== 'ready' && s.phase !== 'result')) wispTo(restOf(st.stop), 0.6, 0.15);
  }

  // ---------------------------------------------------------------- input
  const ray = new THREE.Raycaster();
  function pickAt(ndc) { ray.setFromCamera(ndc, S.camera); const hit = ray.intersectObjects(picks, false).find((h) => { let o = h.object; while (o) { if (!o.visible) return false; o = o.parent; } return true; }); return hit ? hit.object.userData.pick : null; }
  function hitBtn(px, py) { for (let i = st.btns.length - 1; i >= 0; i--) { const b = st.btns[i]; if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return i; } return -1; }
  function pointer(type, px, py, ndc, stamp) {
    const s = st.sub;
    if (type === 'move') {
      if (s && s.kind === 'write' && s.drag) { ray.setFromCamera(ndc, S.camera); writeAt(facePoint(ray.ray), false); return true; }
      st.hover = hitBtn(px, py); if (st.hover >= 0 && !st.btns[st.hover].off) return true;
      return G.mode === 'play' && !!pickAt(ndc);
    }
    if (type === 'up') {
      if (s && s.kind === 'write' && s.drag) { ray.setFromCamera(ndc, S.camera); writeAt(facePoint(ray.ray), true); s.drag = null; if (s.p != null) quillWrite(); drawWritten(); }
      return;
    }
    // down
    audio();
    const bi = hitBtn(px, py); if (bi >= 0 && !(st.btns[bi].dot && st.btns[bi].off)) { const b = st.btns[bi]; if (!b.off) { snd.play('click', { gain: 0.5, f: 1397 }); b.fn(); } return; }
    if (G.mode === 'summit') { keydown({ key: 'Enter', preventDefault() {} }); return; }
    if (G.mode !== 'play' || !s) return;
    if (s.kind === 'rhythm' && (s.phase === 'tap' || s.phase === 'count')) { rhythmTap(stamp); return; }  // anywhere counts as the drum
    const p = pickAt(ndc); if (!p) return;
    if (p.kind === 'drum' && s.kind === 'rhythm') { rhythmTap(); if (s.phase === 'ready') say('That is the drum. Press Tap it (or the Count in sign) to start, then tap on every note.'); }
    else if (p.kind === 'countin' && s.kind === 'rhythm') { if (s.phase === 'ready') runRhythm(true); }
    else if (p.kind === 'scroll' && s.kind === 'rhythm') { if (s.phase === 'ready') runRhythm(false); }
    else if (p.kind === 'gem') touchGem(p.idx);
    else if (p.kind === 'tray' && s.kind === 'write' && !s.locked) { s.drag = { free: true, x: R3.home.x, y: R3.home.y }; s.p = null; drawWritten(); snd.play('paper', { gain: 0.6, dur: 0.2 }); }
    else if (p.kind === 'page' && s.kind === 'write' && !s.locked) { ray.setFromCamera(ndc, S.camera); writeAt(facePoint(ray.ray), true); }
    else if (p.kind === 'seal') setSeal(p.acc);
    else if (p.kind === 'step') stepWrite(p.dir);
    else if (p.kind === 'shield') strike(p.k);
    else if (p.kind === 'card') pickCard(p.k);
    else if (p.kind === 'signote') touchSigNote(p.k);
    else if (p.kind === 'key') pickKey(p.k);
    else if (p.kind === 'quiz') pickQuiz(p.k);
    else if (p.kind === 'pkey') PIA.press(p.midi, stamp);
  }
  function keydown(e) {
    const s = st.sub, k = e.key;
    if (G.mode === 'title' && (k === 'Enter' || k === ' ')) { e.preventDefault(); begin(); return; }
    if (G.mode === 'summit' && (k === 'Enter' || k === ' ' || k === 'Escape')) { e.preventDefault(); G.summitAt = Math.min(G.summitAt, G.t - R1.sig.summit.dur * 0.88); st.events = st.events.filter((ev) => ev.fn !== endSummit); at(R1.sig.summit.dur * 0.12 + 0.05, endSummit); return; }
    if (G.mode !== 'play' || !s) return;
    if (SKIP && (k === '[' || k === ']')) { e.preventDefault(); jumpTo(st.stop + (k === '[' ? -1 : 1)); return; }
    if (s.kind === 'rhythm') {
      if (k === ' ' || e.code === 'Space') { e.preventDefault(); if (s.phase === 'ready') runRhythm(true); else rhythmTap(e.timeStamp); }
      else if (k === 'Enter' && s.phase === 'result') { e.preventDefault(); nextRhythm(); }
      else if (k === 'l' || k === 'L') runRhythm(false);
    } else if (s.kind === 'finger') { if (k === 'Enter') { e.preventDefault(); s.waitNext ? nextFinger() : checkFinger(); } else if (/^[1-9]$/.test(k) && R2.gems[+k - 1]) touchGem(+k - 1); }
    else if (s.kind === 'write') {
      if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); stepWrite(k === 'ArrowUp' ? 1 : -1); }
      else if (k === 'Enter') { e.preventDefault(); checkWrite(); } else if (k === 'b') setSeal(-1); else if (k === '#' || k === 's') setSeal(1);
    }
    else if (s.kind === 'read' && /^[1-3]$/.test(k)) strike(+k - 1);
    else if (s.kind === 'terms' && /^[1-8]$/.test(k)) pickCard(+k - 1);
    else if (s.kind === 'keys') { if (k === 'Enter') { e.preventDefault(); checkKeys(); } else if (/^[1-8]$/.test(k)) touchSigNote(+k - 1); }
    else if (s.kind === 'namekey' && /^[1-4]$/.test(k)) pickKey(+k - 1);
    else if (s.kind === 'quiz' && /^[1-5]$/.test(k)) pickQuiz(+k - 1);
    else if (s.kind === 'soon' && k === 'Enter') { e.preventDefault(); finishStop(); }
    else if (s.kind === 'piano') PIA.key(e);
  }

  // ---------------------------------------------------------------- the painted HUD (on the stage's overlay layer)
  // During a skip, follow the camera without changing which question is being played.
  function displayStop() {
    if (G.mode !== 'fly' || !flightRange) return st.stop;
    let nearest = flightRange[0];
    for (let i = nearest + 1; i <= flightRange[1]; i++) if (Math.abs(G.tau - hold(i)) < Math.abs(G.tau - hold(nearest))) nearest = i;
    return nearest;
  }
  // everything the captions show during Read Rhythms: they are drawn again only when this changes
  function hudKey(t) {
    const s = st.sub, busy = s && s.phase !== 'ready' && s.phase !== 'result';
    return [st.stop, displayStop(), st.reach, st.hover, st.bpm, st.msg, st.msgKind, t < st.captionAt + 2.8 ? t : '', s && s.phase, busy ? Math.floor((now() - s.t0) / s.beat) : '', finalPct(), st.stopRes].join('|');
  }
  function drawHud(ctx, t, W, H, { TITLE, OPEN_LINE, VERSION }) {
    st.btns = [];
    // the release number, small in the top-left corner on every screen
    ctx.font = `700 ${H * 0.025}px ${FONT_TEXT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    // the HUD's colours: purple banners with gold lettering, or in the clay chapters slabs of navy clay with cream letters
    const HUD = CLAYED ? { btn: '#253677', hov: '#4467b8', act: '#de3a26', edge: '#f4ad08', lab: '#fff3dc', panel: 'rgba(20,32,80,0.38)', ver: 'rgba(20,32,80,0.7)' }
      : { btn: '#3a2070', hov: '#5a32a0', act: '#c9502a', edge: '#e8c060', lab: '#ffe2a0', panel: 'rgba(26,14,52,0.45)', ver: 'rgba(30,16,60,0.7)' };
    ctx.lineWidth = H * 0.005; ctx.strokeStyle = HUD.ver; ctx.strokeText('v' + VERSION + (SKIP ? ' · skip on' : ''), H * 0.024, H * 0.019);
    ctx.fillStyle = 'rgba(255,233,188,0.85)'; ctx.fillText('v' + VERSION + (SKIP ? ' · skip on' : ''), H * 0.024, H * 0.019);
    const who = LINK.student ? LINK.student.name + ' · ' : '';   // the student playing (a test student for now, src/dev-students.html)
    // a clay slab: a rounded pill pressed onto the card, its shadow below it, a darker lip along its bottom edge and the key
    // light catching its top (it covers the same ground as the banner, which has notched ends reaching h * 0.3 past x and w)
    const slab = (x, y, w, h, fill) => {
      const x0 = x - h * 0.3, w0 = w + h * 0.6, pill = (dy, hh) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y + dy, w0, hh, hh * 0.46); else ctx.rect(x0, y + dy, w0, hh); };
      ctx.fillStyle = 'rgba(30,24,40,0.2)'; pill(h * 0.1, h); ctx.fill();
      ctx.fillStyle = fill; pill(0, h); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fill();
      ctx.fillStyle = fill; pill(0, h * 0.9); ctx.fill();
      const g = ctx.createLinearGradient(0, y, 0, y + h * 0.9); g.addColorStop(0, 'rgba(255,255,255,0.24)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = g; ctx.fill();
    };
    const scroll = CLAYED ? slab : (x, y, w, h, fill, edge) => {
      const n = h * 0.3, path = (i) => { ctx.beginPath(); ctx.moveTo(x - n + i, y + i); ctx.lineTo(x + w + n - i, y + i); ctx.lineTo(x + w - i * 0.4, y + h / 2); ctx.lineTo(x + w + n - i, y + h - i); ctx.lineTo(x - n + i, y + h - i); ctx.lineTo(x + i * 0.4, y + h / 2); ctx.closePath(); };
      path(0); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = Math.max(2, H * 0.0028); ctx.stroke();
      const i = Math.max(4, H * 0.006); ctx.beginPath(); ctx.moveTo(x + i, y + i); ctx.lineTo(x + w - i, y + i); ctx.moveTo(x + i, y + h - i); ctx.lineTo(x + w - i, y + h - i); ctx.lineWidth = Math.max(1, H * 0.0012); ctx.stroke();
    };
    const wrap = (text, max) => {
      const words = text.split(' '), lines = []; let line = '';
      for (const w of words) { const tryL = line ? line + ' ' + w : w; if (ctx.measureText(tryL).width > max && line) { lines.push(line); line = w; } else line = tryL; }
      if (line) lines.push(line); return lines;
    };
    const ribbon = (text, cy, px, maxW, kind) => {
      ctx.font = `700 ${px}px ${FONT_TEXT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const lines = wrap(text, maxW), lh = px * 1.22, w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + px * 1.5, h = px * 1.5 + lh * (lines.length - 1);
      scroll(W / 2 - w / 2, cy - h / 2, w, h, kind === 'good' ? '#e3f1d2' : kind === 'bad' ? '#f6d9cf' : C.parch, kind === 'good' ? '#3a7a3a' : kind === 'bad' ? '#9a3a2a' : '#8a6a2a');
      ctx.fillStyle = C.ink; lines.forEach((l, i) => ctx.fillText(l, W / 2, cy - h / 2 + px * 0.79 + lh * i));
      return h;
    };
    // buttons: small purple banners with gold lettering, laid out in a row centred on cx
    const row = (list, cy, cx = W / 2, scale = 1, space = 1.1) => {
      const px = H * 0.034 * scale; ctx.font = `700 ${px}px ${FONT_TITLE}`;
      const ws = list.map((b) => ctx.measureText(b.label).width + px * 1.4), gap = px * space, total = ws.reduce((a, b) => a + b, 0) + gap * (list.length - 1);
      let x = cx - total / 2;
      list.forEach((b, i) => {
        const w = ws[i], h = px * 1.55, y = cy - h / 2, idx = st.btns.length, hov = st.hover === idx && !b.off;
        ctx.globalAlpha = b.off ? 0.45 : 1;
        scroll(x, y, w, h, b.active ? HUD.act : hov ? HUD.hov : HUD.btn, HUD.edge);
        ctx.fillStyle = HUD.lab; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.label, x + w / 2, y + h * 0.53);
        ctx.globalAlpha = 1;
        st.btns.push({ x: x - h * 0.3, y, w: w + h * 0.6, h, fn: b.fn, off: b.off });
        x += w + gap;
      });
    };
    const strip = (text, big, alpha) => {
      if (alpha <= 0) return;
      ctx.globalAlpha = alpha;
      const px = H * 0.042, y = G.mode === 'play' && st.sub && st.sub.kind === 'piano' && PIA.top ? H * (PIA.top - 0.05) : H * 0.925;   // (above the piano's keyboard)
      ctx.font = `700 ${px}px ${FONT_TEXT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(text).width + px * 1.5;
      scroll(W / 2 - w / 2, y - px * 0.92, w, px * 1.84, C.parch, '#8a6a2a'); ctx.fillStyle = C.ink; ctx.fillText(text, W / 2, y + px * 0.04);
      if (big) { const bp = H * 0.082, top = y - px * 0.92 - bp * 1.72; ctx.font = `700 ${bp}px ${FONT_TITLE}`; const bw = ctx.measureText(big).width + bp * 1.1; scroll(W / 2 - bw / 2, top, bw, bp * 1.5, HUD.btn, HUD.edge); ctx.fillStyle = HUD.lab; ctx.fillText(big, W / 2, top + bp * 0.79); }
      ctx.globalAlpha = 1;
    };

    if (G.mode === 'title') {
      const titleBackdrop = (text, px, mid) => {
        const w = ctx.measureText(text).width + px * 1.4, h = px * 1.6, x = (W - w) / 2, y = mid - h / 2, r = h / 2;
        ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r); ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + r, r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
      };
      strip(OPEN_LINE, TITLE, 1);
      if (window.HOLD) {
        // no questions to play (stages.js, fetchSet): say why on a scroll, with nothing to begin
        const px = H * 0.03, [t1, t2] = window.HOLD;
        ctx.font = `700 ${px}px ${FONT_TEXT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const w = Math.max(ctx.measureText(t1).width, ctx.measureText(t2).width) + px * 2;
        scroll(W / 2 - w / 2, H * 0.5, w, px * 3.4, C.parch, '#8a6a2a'); ctx.fillStyle = C.ink; ctx.fillText(t1, W / 2, H * 0.5 + px * 1.1); ctx.fillText(t2, W / 2, H * 0.5 + px * 2.35);
      } else {
        const px = H * 0.026; ctx.font = `700 ${px}px ${FONT_TEXT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const sub = BK.noInst ? `${who}Level ${CH.n} · ${PLAYED.map((g) => GAMES[g].name + (GAMES[g].soon ? ' (coming soon)' : '')).join(' · ')}` : PLAYED.every((g) => GAMES[g].soon) ? `${who}Level ${CH.n} · ${PLAYED.map((g) => GAMES[g].name).join(', ')} · coming soon` : `${who}Level ${CH.n} · ${st.inst.name}`;   // (no notes here: which ones a level has is the backend's to say, #31)
        titleBackdrop(sub, px, H * 0.62); ctx.fillStyle = '#ffe9bc';
        ctx.fillText(sub, W / 2, H * 0.62);
        if (BK.qs) row([{ label: 'Begin', fn: begin }], H * 0.53, W / 2, 1.5);
        else { ctx.font = `700 ${H * 0.03}px ${FONT_TEXT}`; ctx.fillText('Getting questions from the backend…', W / 2, H * 0.53); }
      }
      const best = (saved.bestPct || {})[bestKey()];
      if (best && best.some((b) => b != null)) {
        const px = H * 0.022, label = 'Best: ' + PLAYED.map((i) => `${GAMES[i].name} ${best[i] == null ? '–' : best[i] + '%'}`).join(' · ');
        ctx.font = `700 ${px}px ${FONT_TEXT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        titleBackdrop(label, px, H * 0.665); ctx.fillStyle = CLAYED ? HUD.btn : '#d8cfdf'; ctx.fillText(label, W / 2, H * 0.665);
      }
      return;
    }
    if (G.mode === 'summit') {
      const S = R1.sig.summit, a = Math.min(K.seg(t, st.captionAt + 0.6, st.captionAt + 1.2), 1 - K.seg(t, G.summitAt + S.dur - 0.9, G.summitAt + S.dur - 0.4));
      if (a > 0) { ctx.globalAlpha = a; ribbon(S.caption, H * 0.9, H * 0.034, W * 0.72); ctx.font = `700 ${H * 0.02}px ${FONT_TEXT}`; ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,233,188,0.75)'; ctx.fillText('Enter to skip', W - H * 0.03, H * 0.97); ctx.globalAlpha = 1; }
      return;
    }
    if (G.mode === 'play' || G.mode === 'fly') {
      // score and progress, top left
      ctx.font = `700 ${H * 0.03}px ${FONT_TITLE}`; const sw = ctx.measureText(who + 'Correct 100%').width + H * 0.05;
      scroll(H * 0.04, H * 0.03, sw, H * 0.06, HUD.btn, HUD.edge); ctx.fillStyle = HUD.lab; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(who + 'Correct ' + (st.tallies.some((t) => t.n) ? finalPct() + '%' : '–'), H * 0.06, H * 0.062);
      {
        // one dot per island, a row for each climb of the games (one column per game), sized for a fingertip;
        // any island already reached can be touched to go back to it
        const SP = H * Math.min(0.068, 0.6 / ROUNDS), R0 = SP * 0.29, gx = H * 0.075, gy = H * 0.14;
        ctx.fillStyle = HUD.panel; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(gx - SP * 0.5, gy - SP * 0.5, SP * NP, SP * ROUNDS, SP * 0.3); else ctx.rect(gx - SP * 0.5, gy - SP * 0.5, SP * NP, SP * ROUNDS); ctx.fill();
        const current = displayStop();
        for (let k = 0; k < NS; k++) {
          const r = k === st.stop && st.sub && st.sub.kind !== 'done' ? null : st.stopRes[k], x = gx + (k % NP) * SP, y = gy + lapOf(k) * SP, go = canJump(k), idx = st.btns.length, hov = go && st.hover === idx;
          ctx.beginPath(); ctx.arc(x, y, R0 * (hov ? 1.25 : 1), 0, 7); ctx.fillStyle = r === true ? C.good : r === false ? C.bad : k === current ? '#ffe2a0' : k <= st.reach ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.22)'; ctx.fill();
          if (hov || k === current) { ctx.lineWidth = H * 0.004; ctx.strokeStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(x, y, R0 * (hov ? 1.25 : 1) + H * 0.006, 0, 7); ctx.stroke(); }
          st.btns.push({ x: x - SP / 2, y: y - SP / 2, w: SP, h: SP, fn: () => jumpTo(k), off: !go, dot: true });
        }
        // island caption on arrival, then the game's own words at the bottom
        const ca = Math.min(K.seg(t, st.captionAt, st.captionAt + 0.3), 1 - K.seg(t, st.captionAt + 2.4, st.captionAt + 2.7));
        strip(`${GAMES[gameOf(G.island)].line} · ${lapOf(G.island) + 1} of ${roundsOf(gameOf(G.island))}`, null, ca);
        if (ca <= 0 && st.msg) ribbon(st.msg, st.sub && st.sub.kind === 'piano' && PIA.top ? H * (PIA.top - 0.05) : H * 0.93, H * (st.sub && st.sub.kind === 'piano' ? 0.027 : 0.03), W * (st.sub && st.sub.kind === 'piano' ? 0.84 : 0.7), st.msgKind);   // (the piano's keyboard fills the bottom)
        const s = st.sub, col = (list) => list.forEach((b, k) => row([b], H * (0.07 + k * 0.08), W * 0.895));
        if (s && s.kind === 'rhythm') {
          const busy = s.phase !== 'ready' && s.phase !== 'result';
          if (s.phase === 'result') col([{ label: 'Next island', fn: nextRhythm }]);
          else col([{ label: 'Listen', fn: () => runRhythm(false), off: busy }, { label: 'Tap it', fn: () => runRhythm(true), off: busy },
            { label: 'Tempo ' + st.bpm, off: busy, fn: () => { st.bpm = st.bpm === 50 ? 80 : st.bpm === 80 ? 120 : 50; saved.bpm = st.bpm; persist(); } }]);
          if (s.phase === 'tap' || s.phase === 'count' || s.phase === 'listen') { const b = Math.floor((now() - s.t0) / s.beat); if (b >= 0 && b < (s.cin || CIN()) + (s.total || 8)) { ctx.font = `700 ${H * 0.11}px ${FONT_TITLE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe2a0'; ctx.strokeStyle = '#3a2070'; ctx.lineWidth = H * 0.008; const txt = b < (s.cin || CIN()) ? String(b + 1) : s.phase === 'listen' ? '♪' : 'Tap!'; ctx.strokeText(txt, W * 0.895, H * 0.4); ctx.fillText(txt, W * 0.895, H * 0.4); } }
        } else if (s && s.kind === 'finger') {
          col(s.waitNext ? [{ label: 'Next', fn: nextFinger }, { label: 'Hear it', fn: () => snd.horn(concert(s.n)) }] : [{ label: 'Check', fn: checkFinger }, { label: 'Hear it', fn: () => { audio(); snd.horn(concert(s.n)); } }]);
        } else if (s && s.kind === 'write') {
          col([{ label: 'Check', fn: checkWrite, off: s.locked }]);
        } else if (s && s.kind === 'keys') {
          col([{ label: 'Check', fn: checkKeys, off: s.locked }]);
        } else if (s && s.kind === 'piano') {
          // two rows at the top right, ending at the picture's edge
          PIA.buttons().forEach((list, k) => { if (!list.length) return; const sc = 0.82, px = H * 0.034 * sc; ctx.font = `700 ${px}px ${FONT_TITLE}`; const w = list.reduce((a, b) => a + ctx.measureText(b.label).width + px * 1.4, 0) + px * 1.6 * (list.length - 1); row(list, H * (0.052 + k * 0.072), W - H * 0.035 - w / 2, sc, 1.6); });
        } else if (s && s.kind === 'soon') {
          col([{ label: st.stop < NS - 1 ? 'Next island' : 'Finish', fn: finishStop }]);
        }
      }
      return;
    }
    if (G.mode === 'summary') {
      // under the finish's lettering: the score counts up, then each game's share, then the way back to the foot of the climb
      const a = G.summaryFade, y0 = H * 0.765, up = K.seg(t, st.sumAt + 0.3, st.sumAt + 1.3, K.ease.out); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = H * 0.01;
      ctx.font = `700 ${H * 0.046}px ${FONT_TITLE}`; ctx.fillStyle = '#ffe2a0'; ctx.fillText(st.tallies.some((t) => t.n) ? `${Math.round(finalPct() * up)}% correct` : 'You reached the top', W / 2, y0);
      ctx.font = `700 ${H * 0.024}px ${FONT_TEXT}`;
      PLAYED.forEach((i, p) => { const g = GAMES[i], tl = st.tallies[i], x = W / 2 + (p - (NP - 1) / 2) * W * (NP > 5 ? 0.148 : 0.17), e = K.seg(t, st.sumAt + 0.5 + p * 0.1, st.sumAt + 0.9 + p * 0.1, K.ease.out); ctx.globalAlpha = a * e; ctx.fillStyle = '#d8cfdf'; ctx.fillText(g.name, x, y0 + H * (0.058 + 0.01 * (1 - e))); ctx.fillStyle = FIN.accent; ctx.fillText(tl && tl.n ? pctOf(tl) + '%' : g.soon ? 'coming soon' : st.skipped[i] ? 'no chart yet' : 'not played', x, y0 + H * (0.092 + 0.01 * (1 - e))); });
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      if (a > 0.9) {
        row([{ label: 'Climb again', fn: async () => { if (!BK.qs) await fetchSet(); begin(); } }], H * 0.932);
      }
    }
  }

  // ---------------------------------------------------------------- staff audit (for testing; GAME.auditStaff() in the console)
  // On the island being played, draws every note the instrument has in any unit (or every term, or the rhythm as it is) on
  // that game's staff, and casts rays from the camera to points on each note: a point is hidden when another visible object
  // is nearer the camera. Returns [{ note, hidden: [part names] }] for the notes with a hidden part.
  function hiddenParts(root) {
    S.scene.updateMatrixWorld(true); S.camera.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(), cam = new THREE.Vector3().setFromMatrixPosition(S.camera.matrixWorld), out = []; ray.camera = S.camera;
    const mine = (o) => { for (; o; o = o.parent) if (o === root) return true; return false; };
    const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const solid = (h) => { const m = h.object.material; return h.object.isMesh && seen(h.object) && m && m.visible !== false && m.colorWrite !== false && !(m.transparent && m.opacity < 0.05); };
    root.traverse((o) => {
      if (!o.isMesh || !seen(o)) return;
      o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, c = b.getCenter(new THREE.Vector3());
      const pts = [c, new THREE.Vector3(b.min.x, c.y, b.max.z), new THREE.Vector3(b.max.x, c.y, b.max.z), new THREE.Vector3(c.x, b.min.y, b.max.z), new THREE.Vector3(c.x, b.max.y, b.max.z)];
      for (const p0 of pts) {
        const p = p0.clone().applyMatrix4(o.matrixWorld), d = p.distanceTo(cam);
        ray.set(cam, p.clone().sub(cam).normalize()); ray.far = d - 0.004;
        const h = ray.intersectObjects(S.scene.children, true).find((x) => !mine(x.object) && solid(x));
        if (h) { const w = h.object.getWorldPosition(new THREE.Vector3()); out.push(`${h.object.geometry.type} ${h.object.id} at ${w.toArray().map((v) => v.toFixed(2))}, hiding ${o.geometry.type} at ${p.toArray().map((v) => v.toFixed(2))}`); break; }
      }
    });
    return out;
  }
  function auditStaff(inst, only) {
    if (G.mode !== 'play') return 'Start an island first.';
    // another instrument: set this island up again for it, in place
    if (inst) { st.inst = INST.find((i) => i.key === inst) || st.inst; ['finger', 'write', 'read'].forEach((k) => { st.seqs[k] = perRound(() => noteSeq(3)); }); [setupRhythm, setupFinger, setupWrite, setupRead, setupTerms, setupKeys, setupQuiz, setupQuiz, null, setupNameKey][gameOf(st.stop)](); }
    const s = st.sub; if (!s || !['rhythm', 'finger', 'write', 'read', 'terms', 'keys', 'namekey', 'quiz'].includes(s.kind)) return 'Nothing to check on this island.';
    const u = UNITS.find((x) => x.key === st.inst.key), all = [...new Set([].concat(...u.units))].map(parseNote).sort((a, b) => a.midi - b.midi), res = [];
    const each = (list, draw, root) => list.filter((n) => !only || (n.name || n) === only).forEach((n) => { draw(n); const h = hiddenParts(root()); if (h.length) res.push({ note: typeof n === 'string' ? n : n.name, hidden: [...new Set(h)] }); });
    if (s.kind === 'finger') each(all, (n) => { clear(R2.noteG); s.nm = writeNote(R2.noteG, R2.sf, st.inst.clef, n, NOTE_SU, 'w'); }, () => R2.noteG);
    else if (s.kind === 'read') each(all, (n) => { clear(R4.noteG); s.nm = writeNote(R4.noteG, R4.sf, st.inst.clef, n, 7.6, 'q'); }, () => R4.noteG);
    else if (s.kind === 'write') each(all.concat([{ name: 'lowest spot', at: () => P_LO }, { name: 'highest spot', at: () => P_HI }]), (n) => { s.p = n.at ? n.at() : pOf(n, st.inst.clef); s.acc = n.acc || 0; s.drag = null; drawWritten(); }, () => R3.noteG);
    else if (s.kind === 'terms') each(TERMS, (t) => termScene(t), () => R5.dyn);
    else if (s.kind === 'rhythm') {
      // 40 of the chapter's own rhythms, then rhythms in every kind of the backend's notation (src/backend.js's overview)
      const B = (meter, ...bars) => ({ meter, measures: bars.map((b) => (typeof b === 'string' ? { sequence: b } : b)) });
      const given = [
        B('4/4', 'q q q q', 'h h'), B('4/4', 'e e e e e e e e', 's s s s s s s s e e e e'), B('4/4', 'e3 e3 e3 q3 q3 q3 e e', 'dq e h'),
        B('4/4', 'wr', 'w'), B('4/4', 'dhr q', 'qr der s h'), B('3/4', 'dh', 's s e de s e e'), B('2/4', 'q3 q3 q3', 'e3 e3 e3 e3 e3 e3'),
        B('4/4', { sequence: 'h h', tied_to_next: true }, { sequence: 'w', tied_to_next: true }, 'h q q', 'w'),
        B('3/4', 's s s s s s s s s s s s', 'er e er e er e', 'q qr q', 'dh'), B('2/4', 'sr s sr s e3 e3 e3', 'dqr e'),
      ];
      const draw = (g) => { s.given = g; s.prev = ''; s.phase = 'ready'; RH.eighths || (g && !g.old) ? newRhythmG() : newRhythm(); };
      each(Array.from({ length: 40 }, (_, i) => 'own ' + (i + 1)), () => draw(null), () => (R1.face.visible ? R1.face : R1.dynRoot));
      given.forEach((q, i) => { const g = rhythmOf(q); if (!g) { res.push({ note: 'backend ' + (i + 1), hidden: ['could not be read'] }); return; }
        each(['backend ' + (i + 1) + ': ' + q.measures.map((m) => m.sequence).join(' | ')], () => draw(g), () => (R1.face.visible ? R1.face : R1.dynRoot)); });
    }
    else if (s.kind === 'quiz') each(['C4', 'D4', 'E4', 'F4', 'G4'], (n) => drawQuiz(s.g, { clef: 'treble', sig: 0, notes: s.g === 6 ? [parseNote(n)] : [parseNote('C4'), parseNote(n)] }), () => QUIZ[s.g].dyn);
    else { const old = s.kind === 'namekey'; each(Array.from({ length: 15 }, (_, i) => 'signature ' + (i - 7)), (n) => { const v = { sig: +n.slice(10), clef: st.inst.clef }; if (old) drawNameKey(v); else s.notes = drawKey(v); }, () => (old ? RK : R6).dyn); }
    return { game: s.kind, inst: st.inst.key, notes: all.length, hidden: res };
  }

  return {
    frame, pointer, keydown, auditStaff, drawHud, hudKey, begin, toTitle, clock: now, startStop, showTerm: termScene, jumpTo, swipe,
    // for checking the climb between islands: go on up to the next island now, without answering
    toNext() { if (G.mode === 'play' && !st.fly) { st.events = []; st.sub = null; leaveStop(st.stop); } },
    // for checking a chapter's ending without climbing: jump to the top island and play the summit
    toSummit() { audio(); resetJourney(); st.stop = NS - 1; G.island = NS - 1; G.tau = hold(NS - 1); G.mode = 'play'; leaveStop(NS - 1); },
    setInstrument(k) { st.inst = INST.find((i) => i.key === k) || st.inst; saved.inst = st.inst.key; persist(); if (BK.anon) { fetchSet(); if (!(window.BACKEND && window.BACKEND.student)) anonLookup(); } toTitle(); },   // (questions for the new instrument)
    get inst() { return st.inst; }, setSound, get sound() { return soundOn; }, st,
  };
}
