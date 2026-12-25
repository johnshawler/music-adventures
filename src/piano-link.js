// ================================================================ Piano Adventures: the course, kept in the game
// The course backend has no piano course, so on the piano build (PIANO in src/config.js) this file stands in for
// src/backend.js. It answers the same calls (LINK, below) from the piano lessons in src/piano-curriculum.js, which are
// copied from johnshawler/piano-quest: four levels, one per key (C, F, G and B-flat major), and in each level every lesson
// is played twice, first on a Practice island (out of time) and then on a Perform island (in time). Progress is saved in
// this browser only (localStorage).
const resumeAt = (rs) => rs.results.findIndex((r, j) => r == null && (!Array.isArray(rs.asked) || rs.asked.includes(j)));
const PIANO_TYPES = ['piano_practice', 'piano_perform'];
const PIANO_WORLDS = window.PA.Curriculum.WORLDS;
const PIANO_INSTRUMENT = { id: 1, key: 'piano', name: 'Piano' };
const LINK = (() => {
  const STORE = 'piano-adventures-climbs';
  const tell = (text, bad = false) => dispatchEvent(new CustomEvent('backend', { detail: { text, bad } }));
  const structure = {
    course_id: 'piano', course_name: 'Piano Adventures',
    levels: PIANO_WORLDS.map((w, i) => ({ level: i + 1, question_types: PIANO_TYPES.slice() })),
  };
  const info = { id: 'piano', name: 'Piano Adventures', instruments: [{ id: PIANO_INSTRUMENT.id, name: PIANO_INSTRUMENT.name }], default_instrument_id: PIANO_INSTRUMENT.id, requires_instrument: 1 };
  const world = () => PIANO_WORLDS[CH.n - 1] || null;
  const load = () => { try { const d = JSON.parse(localStorage.getItem(STORE) || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } };
  // a climb in progress goes on at its first unplayed island: the plan has one Practice and one Perform island per lesson
  window.BACKEND = Object.assign(window.BACKEND || {}, { getPlan: () => (world() ? { stages: 2 * world().levels.length } : null) });
  function anonymous() {
    const level = structure.levels[CH.n - 1]; if (!level) return Promise.resolve(null);
    const saved = load()[CH.n] || null;
    const resume = saved && Array.isArray(saved.results) && resumeAt(saved) >= 0 && saved.results.some((r) => r != null) ? saved : null;
    return Promise.resolve({ course: structure, level, types: PIANO_TYPES.slice(), playthrough: null, resume, last: saved });
  }
  // a level's lessons, in order, as questions: count of them for each island type
  function questions(counts) {
    const w = world(); if (!w) return Promise.reject(new Error(`Piano Adventures has no level ${CH.n}`));
    const out = [];
    PIANO_TYPES.forEach((activity) => { for (let k = 0; k < (counts[activity] || 0); k++) { const l = w.levels[k % w.levels.length]; out.push({ activity, item_id: l.id }); } });
    out.instrument = PIANO_INSTRUMENT.id;
    return Promise.resolve(out);
  }
  function save(state) {
    try { const d = load(); d[state.chapter] = JSON.parse(JSON.stringify(state)); localStorage.setItem(STORE, JSON.stringify(d)); }
    catch (err) { tell(`Progress could not be saved in this browser (${err.message}).`, true); return Promise.resolve(false); }
    tell('Saved in this browser.');
    return Promise.resolve(true);
  }
  function reset() { try { const d = load(); delete d[CH.n]; localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {} return Promise.resolve(true); }
  return {
    api: () => new Promise(() => {}),   // (there is no backend: the local test build's student list waits for ever)
    course: () => Promise.resolve(structure), courseInfo: () => Promise.resolve(info), checkCourse: () => Promise.resolve(structure),
    instruments: () => Promise.resolve(true), fingerings: () => Promise.resolve({}),
    instKey: (id) => (+id === PIANO_INSTRUMENT.id ? PIANO_INSTRUMENT.key : null), instId: (key) => (key === PIANO_INSTRUMENT.key ? PIANO_INSTRUMENT.id : null),
    levelTypes: () => Promise.resolve(structure.levels[CH.n - 1] ? PIANO_TYPES.slice() : null),
    session: () => Promise.resolve(null), anonymous, questions, save, reset, tell, savesFinished: () => Promise.resolve(true), get student() { return null; },
  };
})();
window.LINK = LINK;
dispatchEvent(new Event('linkready'));
// the course is always here: nothing to wait for
async function courseGate() { return true; }
