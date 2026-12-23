// ================================================================ the course backend: questions in, answers and progress out
// Set BACKEND in src/config.js to the API address in the backend guide (docs/backend.md), or to a local API for development.
// Each chapter follows a level in the backend's course structure and plays the games for that level's question types
// (stages.js). Questions always come from the backend. A real logged-in student or a selected sandbox student saves every answer.
// Without a student they are for COURSE and the instrument chosen in the menu, and the climb is saved in the
// backend's session for this browser (anonymous, below). If the
// backend can't be reached, the title says so and there is no climb: the game never makes up its own questions. The game's side (which question goes on which island, how an answer is judged) is in realm-play.js.
//   LINK.api()            the backend's API address (BACKEND), as a promise
//   LINK.course()         the course structure (the student's course, else COURSE): { course_id, course_name, levels }, or null
//   LINK.courseInfo()     the course as the backend's course list gives it: { id, name, instruments: [{ id, name }] }, or null
//   LINK.instruments()    the backend's instrument catalogue, loaded once: true when it is here, false if it can't be loaded
//   LINK.instKey(id), LINK.instId(key)   a backend instrument id as this game's instrument key (src/units-data.json), and back; null
//                         if the catalogue has no such one. Ids differ between backends, so none is written into the game
//   LINK.fingerings(key)  an instrument's fingerings as saved in the backend's fingering editor, read anew each time (never cached, so
//                         an edit shows in the next climb): { midi: [the default, then any alternates] }. For most instruments each
//                         is a set of bits, one per key; for strings and the electric bass, the number of one spot
//   LINK.levelTypes()     the question types this chapter's level offers (the student's course, else COURSE), or null
//   LINK.session()        the student's course structure, this chapter's level and the saved playthrough, or null (once per page)
//   LINK.questions(counts, instId) a new question set for this chapter's level: the student's, or with no student COURSE's
//                         for the instrument with backend id instId (none: the course's default); .instrument is the one
//                         the backend actually used
//   LINK.save(state, progress, answer)   one answer with the climb's checkpoint and the level's snapshot, saved in order
//   LINK.reset()          delete the saved playthrough (learning history stays)
// Each step is told to the page as a 'backend' event: { text, bad }.
// the island a saved climb goes on from: its first unanswered one, or -1 when it is finished. An island that asks nothing (a
// Coming soon sign, a skipped Fingering Trainer) never has an answer, so the climb says which ones ask (older ones don't).
const resumeAt = (rs) => rs.results.findIndex((r, j) => r == null && (!Array.isArray(rs.asked) || rs.asked.includes(j)));
const LINK = (() => {
  const COURSE = COURSE_ID;   // the course a page without a student follows: ?courseid (src/chapters.js), Band 1 when absent
  const STATE_VERSION = 1, FORMAT = 'band-adventures-climb';
  const B = () => window.BACKEND;
  const tell = (text, bad = false) => dispatchEvent(new CustomEvent('backend', { detail: { text, bad } }));
  const api = () => Promise.resolve(BACKEND);
  // cred: send the backend's identity and anonymous-playthrough session cookies.
  const sandboxId = params.has('sandbox') && /^[1-9]\d*$/.test(params.get('studentid') || '') ? +params.get('studentid') : null;
  const dummy = () => sandboxId && ((B() && B().student) || who || { id: sandboxId });
  async function call(path, body, cred = false) {
    if (params.has('sandbox')) path += (path.includes('?') ? '&' : '?') + 'sandbox';
    const base = await api(), opt = cred ? { credentials: 'include' } : {};
    const r = await fetch(base + path, body ? Object.assign(opt, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) : opt);
    let data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok || !data || typeof data !== 'object') { const err = new Error((data && data.error) || `HTTP ${r.status}`); err.status = r.status; throw err; }
    return data;
  }
  let legacyNaming = false, who = null, ctx = null, anon = false, pt = { id: null, revision: null }, levels = {}, climbs = {}, numLevels = 0, saves = 0, chain = Promise.resolve(), sess = null;

  function session() {
    return sess || (sess = (async () => {
      const b = B();
      if (!sandboxId && params.has('sandbox')) return null;
      if (b && b.ready) { try { await b.ready; } catch (e) { /* Look up the student below. */ } }
      let s = sandboxId && b && b.student && +b.student.id === sandboxId ? { ...b.student } : null;
      if (!sandboxId) {
        try {
          const identity = await call('identity.php', null, true);
          if (identity.mode !== 'real' || !['student', 'teacher', 'anonymous'].includes(identity.role)) throw new Error('Invalid identity response');
          if (identity.role !== 'student') return null;
          s = { name: identity.name || 'Student', role: 'student' };
        } catch (err) {
          console.error('Backend identity:', err);
          window.HOLD = ['Could not determine who is playing.', 'Check the backend and reload.'];
          return null;
        }
      } else if (!s) {
        try {
          s = await call('users.php?' + new URLSearchParams({ user_id: sandboxId }));
          if (!s || +s.id !== sandboxId || s.role !== 'student') throw new Error('Invalid student');
        } catch (err) {
          console.error('Sandbox student lookup:', err);
          window.HOLD = ['Could not load the sandbox student.', 'Check the student ID and backend, then reload.'];
          return null;
        }
      }
      who = s; ctx = { frontend: FRONTEND, course_id: COURSE, ...(sandboxId ? { student_id: sandboxId } : {}) };
      const selectedKey = params.get('instrument');
      if (selectedKey) {
        if (!await instruments()) { window.HOLD = ['Could not load instruments.', 'Reload the page to try again.']; return null; }
        const selectedId = instId(selectedKey);
        if (!selectedId) { window.HOLD = ['The selected instrument is unavailable.', 'Choose an available instrument.']; return null; }
        ctx.instrument_id = selectedId;
      }
      let data;
      try { data = await call('playthrough.php?' + new URLSearchParams(ctx), null, true); }
      catch (err) { console.error('Backend lookup:', err); ctx = null; window.HOLD = ['Could not load the student’s saved progress.', 'Check the backend and reload.']; tell(`Could not look up ${s.name}'s saved progress (${err.message}).`, true); return null; }
      s.instrument_id = data.effective_instrument_id ?? null;
      if (s.instrument_id != null) ctx.instrument_id = +s.instrument_id;
      const a = adopt(data, s.name);
      return a && Object.assign({ student: s }, a);
    })());
  }

  // a lookup's answer: the course structure, this chapter's level, and the saved climb to pick up, if any; null if the course
  // has no such level (and then nothing is saved)
  function adopt(data, name) {
    pt = { id: null, revision: null }; levels = {}; climbs = {}; saves = 0;
    const cs = data.course_structure, lv = cs && Array.isArray(cs.levels) ? cs.levels : [];
    numLevels = lv.length;
    const level = lv.find((l) => l && l.level === CH.n);
    if (!level || !Array.isArray(level.question_types)) { ctx = null; tell(`${cs ? cs.course_name : 'The course'} has no level ${CH.n}, so ${name ? 'this climb follows the page\'s course and' : 'this climb'} saves nothing.`, true); return null; }
    legacyNaming = level.question_types.includes('read_keysigs') && !level.question_types.includes('name_keysigs');
    const p = data.playthrough;
    if (p && Number.isSafeInteger(p.id) && Number.isSafeInteger(p.revision)) {
      pt = { id: p.id, revision: p.revision };
      ((p.summary && p.summary.levels) || []).forEach((l) => { if (l && Number.isSafeInteger(l.level)) levels[l.level] = !!l.complete; });
    }
    // a saved climb this game can pick up: the same format, this chapter, unfinished
    const st = p && p.state_version === STATE_VERSION && p.state && p.state.format === FORMAT ? p.state : null;
    if (st && Number.isSafeInteger(st.saves)) saves = st.saves;
    if (st && st.climbs && typeof st.climbs === 'object' && !Array.isArray(st.climbs)) climbs = { ...st.climbs };
    if (st && Number.isSafeInteger(st.chapter) && !climbs[st.chapter]) { const { format, saves: savedCount, climbs: savedClimbs, ...oldClimb } = st; climbs[st.chapter] = oldClimb; }
    const saved = climbs[CH.n];
    const resume = saved && saved.chapter === CH.n && Array.isArray(saved.results) && resumeAt(saved) >= 0 && saved.results.some((r) => r != null) ? saved : null;
    if (p && !st) console.warn('The saved playthrough was made by another version of this game; a new climb will replace it at the first answer.', p);
    // last: this chapter's saved climb even when it is finished, for its best result on each island (keepBest, realm-play.js)
    return { course: cs, level, types: level.question_types.map(qtype), playthrough: p, resume, last: saved || null };
  }

  // No student: the backend keeps the climb in this browser's session (its TACHIKAWA_ANON cookie), keyed by course, frontend
  // and instrument, so these calls send the cookie (credentials). If the backend refuses or the browser blocks the cookie,
  // the climb saves nothing.
  //   LINK.anonymous(instId)  look up the anonymous climb for this course and instrument (backend id; none: the course's
  //                           default) and save to it from now on: { course, level, types, playthrough, resume }, or null
  let anonKey = null, anonP = null;   // the instrument chosen last; another one's late answer is dropped
  function anonymous(instId) {
    const key = String(instId || '');
    if (anonP && key === anonKey) return anonP;
    anonKey = key;
    return (anonP = (async () => {
      await chain; if (anonKey !== key) return null;
      ctx = null; anon = false;   // (nothing is saved to the last instrument's climb any more)
      const c = Object.assign({ frontend: FRONTEND, course_id: COURSE }, instId ? { instrument_id: +instId } : {});
      let data;
      try { data = await call('playthrough.php?' + new URLSearchParams(c), null, true); }
      catch (err) {
        if (anonKey !== key) return null;
        console.warn('Anonymous lookup:', err); anonP = null;
        tell(`This browser's progress can't be saved (${err.message}).`, true);
        return null;
      }
      if (anonKey !== key) return null;
      ctx = c; anon = true;
      const a = adopt(data, null); if (!a) { ctx = null; anon = false; }
      return a;
    })());
  }

  // this game's own course, for a page without a student: GET playthrough.php?course_id= answers with its structure alone
  let structP = null;
  function structure() {
    return structP || (structP = call('playthrough.php?' + new URLSearchParams(Object.assign({ course_id: COURSE }, dummy() ? { student_id: dummy().id } : {})), null, true)
      .then((d) => d.course_structure || null)
      .catch((err) => { console.error('Backend course structure:', err); return null; }));
  }
  async function course() { const s = await session(); return s ? s.course : structure(); }
  // Look up only the selected course, using the sandbox student as viewer when present.
  const courseInfoCache = new Map();
  async function listed(id) {
    if (!courseInfoCache.has(id)) {
      const args = new URLSearchParams({ course_id: id });
      if (dummy()) args.set('user_id', dummy().id);
      courseInfoCache.set(id, call('courses.php?' + args, null, true).catch((err) => { console.error('Backend course lookup:', err); return null; }));
    }
    return courseInfoCache.get(id);
  }
  async function courseInfo() { const s = await session(); return listed(s ? s.course.course_id : COURSE); }
  let catP = null, catalogue = [];
  function instruments() {
    return catP || (catP = call('instruments.php').then((list) => { catalogue = (Array.isArray(list) ? list : []).filter((i) => i && i.key); return catalogue.length > 0; })
      .catch((err) => { console.error('Backend instruments:', err); return false; }));
  }
  const instKey = (id) => { const i = catalogue.find((x) => +x.id === +id); return i ? i.key : null; };
  const instId = (key) => { const i = catalogue.find((x) => x.key === key); return i ? +i.id : null; };
  async function levelTypes() {
    const s = await session(); if (s) return s.types;
    const cs = await structure(), lv = cs && Array.isArray(cs.levels) ? cs.levels.find((l) => l && l.level === CH.n) : null;
    if (lv && Array.isArray(lv.question_types)) legacyNaming = lv.question_types.includes('read_keysigs') && !lv.question_types.includes('name_keysigs');
    return lv && Array.isArray(lv.question_types) ? lv.question_types.map(qtype) : null;
  }

  const ONE_SPOT = ['violin', 'viola', 'cello', 'doublebass', 'electricbass'];
  async function fingerings(key) {
    // (the saxophones share one chart, kept under the alto's name)
    const r = await fetch(FINGERINGS + '?' + new URLSearchParams({ instrument: key === 'tenorsaxophone' ? 'saxophone' : key }), { cache: 'no-store' });
    let data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok || !data || !data.success || !Array.isArray(data.fingerings)) throw new Error((data && data.reason) || `HTTP ${r.status}`);
    const out = {}, one = ONE_SPOT.includes(key);
    data.fingerings.forEach((f) => {
      const all = [f.fingering, f.fingering2, f.fingering3, f.fingering4].map((v) => (v == null || v === '' ? null : Number(v) >>> 0));
      const list = all.filter((v, k) => v != null && (v || (!k && !one)));   // (0 is open with no keys down, but only as the default, and not on a string)
      if (list.length) out[f.midi] = list;
    });
    if (!Object.keys(out).length) throw new Error('it has none');
    return out;
  }
  async function questions(counts, instId) {
    // (mode 'level': the questions for this chapter's level; the backend also has an 'adaptive' mode)
    const id = ctx && !anon ? ctx.instrument_id : instId;   // (an anonymous ctx may still be the last instrument's)
    if (legacyNaming && Object.hasOwn(counts, 'name_keysigs')) { counts = { ...counts, read_keysigs: counts.name_keysigs }; delete counts.name_keysigs; }
    const body = Object.assign(ctx ? { student_id: ctx.student_id, course_id: ctx.course_id } : { course_id: COURSE }, { mode: 'level', level: CH.n, counts }, id ? { instrument_id: id } : {});
    const data = await call('questions.php', body, true);
    if (!Array.isArray(data.questions)) throw new Error('The backend sent no questions.');
    const qs = data.questions.map((q) => (q && q.activity ? Object.assign(q, { activity: qtype(q.activity) }) : q));
    qs.instrument = data.effective_instrument_id ?? null;   // the instrument the backend chose them for (null for a course that needs none)
    return qs;
  }

  // Saves go one at a time, each with the revision the last one returned. When a save fails or its answer is lost, the saved
  // playthrough is looked up first: if it already holds this save (its state counts as many saves), it is not sent again.
  function save(state, progress, answer) {
    if (!ctx) return Promise.resolve(false);
    const n = ++saves;
    climbs[state.chapter] = JSON.parse(JSON.stringify(state));
    const checkpoint = JSON.parse(JSON.stringify(climbs));
    levels[progress.level] = progress.complete;
    const done = numLevels > 0 && Array.from({ length: numLevels }, (_, i) => levels[i + 1]).every(Boolean);
    const body = () => ({ action: 'save', ...ctx, playthrough_id: pt.id, revision: pt.revision, status: done ? 'completed' : 'in_progress',
      state_version: STATE_VERSION, state: { format: FORMAT, saves: n, ...checkpoint[state.chapter], climbs: checkpoint }, level_progress: progress, answer });   // The backend ignores anonymous answers and records signed-in students' answers.
    const once = async () => { const r = await call('playthrough.php', body(), true); pt = { id: r.playthrough.id, revision: r.playthrough.revision }; };
    const reconcile = async () => {
      const data = await call('playthrough.php?' + new URLSearchParams(ctx), null, true), p = data.playthrough;
      pt = p ? { id: p.id, revision: p.revision } : { id: null, revision: null };
      return !!(p && p.state && p.state.saves >= n);
    };
    return (chain = chain.then(async (previous) => {
      if (previous === false) return false;
      try { await once(); }
      catch (err) {
        console.warn('Backend save:', err);
        try { if (!(await reconcile())) await once(); }
        catch (err2) { console.error('Backend save:', err2); tell(`An answer could not be saved (${err2.message}).`, true); return false; }
      }
      tell(`Saved answer ${n}${anon ? ' in this browser' : ''} (playthrough ${pt.id}, revision ${pt.revision}).`);
      return true;
    }));
  }

  async function reset() {
    await chain;
    if (!ctx || anon) return false;   // (the guide has no reset for an anonymous climb)
    const data = await call('playthrough.php?' + new URLSearchParams(ctx), null, true), p = data.playthrough;
    if (!p) return true;
    await call('playthrough.php', { action: 'delete', student_id: ctx.student_id, playthrough_id: p.id, revision: p.revision }, true);
    pt = { id: null, revision: null }; levels = {}; climbs = {}; saves = 0;
    return true;
  }

  async function checkCourse() {
    const args = new URLSearchParams({ course_id: COURSE });
    const viewer = dummy();
    if (viewer) args.set('user_id', viewer.id);
    const shapeArgs = new URLSearchParams({ course_id: COURSE });
    if (viewer) shapeArgs.set('student_id', viewer.id);
    const [info, shape] = await Promise.all([
      call('courses.php?' + args, null, true),
      call('playthrough.php?' + shapeArgs, null, true)
    ]);
    const levels = shape && shape.course_structure && shape.course_structure.levels;
    if (!info || !Array.isArray(levels)) throw new Error('Invalid course response');
    if (params.has('ch') && !levels.some((level) => +level.level === CH.n)) {
      const err = new Error('Level unavailable'); err.unavailable = true; throw err;
    }
    return shape.course_structure;
  }

  return { api, course, courseInfo, checkCourse, instruments, fingerings, instKey, instId, levelTypes, session, anonymous, questions, save, reset, tell, savesFinished: () => chain, get student() { return who; } };
})();
window.LINK = LINK;
dispatchEvent(new Event('linkready'));   // the local test build's student list waits for it (src/dev-students.html)

// Do not create the map or level until the selected course is accessible.
async function courseGate() {
  const note = document.getElementById('note'), bar = document.querySelector('.bar');
  bar.hidden = true;
  note.setAttribute('role', 'status');
  note.textContent = 'Loading course…';
  let timer;
  try {
    await Promise.race([LINK.checkCourse(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Course request timed out')), 10000);
    })]);
    bar.hidden = false;
    return true;
  } catch (err) {
    console.error('Course availability:', err);
    const unavailable = err.unavailable || err.status === 404 || err.status === 403 ||
      (err.status === 400 && /course is private or unavailable|course unavailable/i.test(err.message));
    note.replaceChildren();
    const message = document.createElement('div');
    const heading = document.createElement('p');
    heading.textContent = unavailable ? 'This course is unavailable.' : 'Couldn’t load the course.';
    const detail = document.createElement('p');
    detail.textContent = unavailable ? 'Check the link or contact the course owner.' : 'Check your connection and try again.';
    message.append(heading, detail);
    if (!unavailable) {
      const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = 'Try again';
      retry.addEventListener('click', () => location.reload()); message.append(retry);
    }
    note.append(message);
    window.READY = { error: unavailable ? 'course unavailable' : 'course loading failed' };
    return false;
  } finally { clearTimeout(timer); }
}
