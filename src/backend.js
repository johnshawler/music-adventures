// ================================================================ the course backend: questions in, answers and progress out
// The backend's address is BACKEND_URL, just below: change it to point this frontend at another backend (a local one while
// developing, or the live one). The backend's guide, overview.html, says what it should be; the page never reads the guide.
// Every page follows the backend's course structure: this chapter is its level, and the climb plays only the games for the question types that level offers
// (stages.js). Questions always come from the backend. With a student (the test page sets window.BACKEND with the chosen test
// student, src/dev-students.html) they are the student's, and every answer is saved. With none (the released game, or the
// test page with no student chosen) they are for COURSE and the instrument chosen in the menu, and nothing is saved. If the
// backend can't be reached, the title says so and there is no climb: the game never makes up its own questions. The game's side (which question goes on which island, how an answer is judged) is in realm-play.js.
//   LINK.api()            the backend's API address (BACKEND_URL), as a promise
//   LINK.course()         the course structure (the student's course, else COURSE): { course_id, course_name, levels }, or null
//   LINK.courseInfo()     the course as the backend's course list gives it: { id, name, instruments: [{ id, name }] }, or null
//   LINK.levelTypes()     the question types this chapter's level offers (the student's course, else COURSE), or null
//   LINK.session()        the student's course structure, this chapter's level and the saved playthrough, or null (once per page)
//   LINK.questions(counts, instId) a new question set for this chapter's level: the student's, or with no student COURSE's
//                         for the instrument with backend id instId (none: the course's default); .instrument is the one
//                         the backend actually used
//   LINK.save(state, progress, answer)   one answer with the climb's checkpoint and the level's snapshot, saved in order
//   LINK.reset()          delete the saved playthrough (learning history stays)
// Each step is told to the page as a 'backend' event: { text, bad }.
const BACKEND_URL = 'https://trainer-test.thetamusic.com/ssi/tachikawa/ostest/backend/api/';   // ends in /api/
const LINK = (() => {
  const COURSE = COURSE_ID;   // the course a page without a student follows: ?courseid (src/chapters.js), Band 1 when absent
  const FRONTEND = 'band-adventures', STATE_VERSION = 1, FORMAT = 'band-adventures-climb';
  const B = () => window.BACKEND;
  const tell = (text, bad = false) => dispatchEvent(new CustomEvent('backend', { detail: { text, bad } }));
  const api = () => Promise.resolve(BACKEND_URL);
  // cred: send the backend's session cookie (an anonymous climb, LINK.anonymous)
  async function call(path, body, cred = false) {
    const base = await api(), opt = cred ? { credentials: 'include' } : {};
    const r = await fetch(base + path, body ? Object.assign(opt, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) : opt);
    let data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok || !data || typeof data !== 'object') { const err = new Error((data && data.error) || `HTTP ${r.status}`); err.status = r.status; throw err; }
    return data;
  }
  let who = null, ctx = null, anon = false, pt = { id: null, revision: null }, levels = {}, numLevels = 0, saves = 0, chain = Promise.resolve(), sess = null;

  function session() {
    return sess || (sess = (async () => {
      const b = B(); if (!b || !b.ready) return null;
      try { await b.ready; } catch (e) { return null; }
      const s = b.student;
      if (!s) return null;
      // the student plays the page's course (the backend no longer gives a student a course; if it does, theirs), on their
      // instrument, or with none the course's default (the backend picks it when instrument_id is left out)
      who = s; ctx = Object.assign({ student_id: +s.id, frontend: FRONTEND, course_id: s.course_id != null ? +s.course_id : COURSE }, s.instrument_id != null ? { instrument_id: +s.instrument_id } : {});
      let data;
      // (if the lookup fails the climb goes on without the student's playthrough: the backend's questions for their instrument, nothing saved)
      try { data = await call('playthrough.php?' + new URLSearchParams(ctx)); } catch (err) { console.error('Backend lookup:', err); ctx = null; tell(`Could not look up ${s.name}'s saved progress (${err.message}), so this climb saves nothing.`, true); return null; }
      const a = adopt(data, s.name);
      return a && Object.assign({ student: s }, a);
    })());
  }

  // a lookup's answer: the course structure, this chapter's level, and the saved climb to pick up, if any; null if the course
  // has no such level (and then nothing is saved)
  function adopt(data, name) {
    pt = { id: null, revision: null }; levels = {}; saves = 0;
    const cs = data.course_structure, lv = cs && Array.isArray(cs.levels) ? cs.levels : [];
    numLevels = lv.length;
    const level = lv.find((l) => l && l.level === CH.n);
    if (!level || !Array.isArray(level.question_types)) { ctx = null; tell(`${cs ? cs.course_name : 'The course'} has no level ${CH.n}, so ${name ? 'this climb follows the page\'s course and' : 'this climb'} saves nothing.`, true); return null; }
    const p = data.playthrough;
    if (p && Number.isSafeInteger(p.id) && Number.isSafeInteger(p.revision)) {
      pt = { id: p.id, revision: p.revision };
      ((p.summary && p.summary.levels) || []).forEach((l) => { if (l && Number.isSafeInteger(l.level)) levels[l.level] = !!l.complete; });
    }
    // a saved climb this game can pick up: the same format, this chapter, unfinished
    const st = p && p.state_version === STATE_VERSION && p.state && p.state.format === FORMAT ? p.state : null;
    if (st && Number.isSafeInteger(st.saves)) saves = st.saves;
    const resume = st && st.chapter === CH.n && Array.isArray(st.results) && st.results.some((r) => r == null) && st.results.some((r) => r != null) ? st : null;
    if (p && !st) console.warn('The saved playthrough was made by another version of this game; a new climb will replace it at the first answer.', p);
    return { course: cs, level, types: level.question_types.map(qtype), playthrough: p, resume };
  }

  // No student: the backend keeps the climb in this browser's session (its TACHIKAWA_ANON cookie), keyed by course, frontend
  // and instrument, so these calls send the cookie (credentials). Until the backend allows that for this site (it must name
  // the site in Access-Control-Allow-Origin, send Access-Control-Allow-Credentials: true, and mark the cookie
  // SameSite=None; Secure), the lookup fails and the climb saves nothing.
  //   LINK.anonymous(instId)  look up the anonymous climb for this course and instrument (backend id; none: the course's
  //                           default) and save to it from now on: { course, level, types, playthrough, resume }, or null
  const anonP = {};
  function anonymous(instId) {
    const key = String(instId || '');
    return anonP[key] || (anonP[key] = (async () => {
      const c = Object.assign({ frontend: FRONTEND, course_id: COURSE }, instId ? { instrument_id: +instId } : {});
      let data;
      try { data = await call('playthrough.php?' + new URLSearchParams(c), null, true); }
      catch (err) {
        console.warn('Anonymous lookup:', err); delete anonP[key]; ctx = null; anon = false;
        tell(`This browser's progress can't be saved (${err.message}): the backend doesn't yet accept this site's session cookie.`, true);
        return null;
      }
      ctx = c; anon = true;
      const a = adopt(data, null); if (!a) { ctx = null; anon = false; }
      return a;
    })());
  }

  // this game's own course, for a page without a student: GET playthrough.php?course_id= answers with its structure alone
  let structP = null;
  function structure() {
    return structP || (structP = call('playthrough.php?' + new URLSearchParams({ course_id: COURSE }))
      .then((d) => d.course_structure || null)
      .catch((err) => { console.error('Backend course structure:', err); return null; }));
  }
  async function course() { const s = await session(); return s ? s.course : structure(); }
  let infoP = null;
  function courseInfo() {
    return infoP || (infoP = (async () => {
      const s = await session(), id = s ? +s.course.course_id : COURSE;
      try { const list = await call('courses.php'); return (Array.isArray(list) ? list : []).find((c) => c && +c.id === id) || null; }
      catch (err) { console.error('Backend course list:', err); return null; }
    })());
  }
  async function levelTypes() {
    const s = await session(); if (s) return s.types;
    const cs = await structure(), lv = cs && Array.isArray(cs.levels) ? cs.levels.find((l) => l && l.level === CH.n) : null;
    return lv && Array.isArray(lv.question_types) ? lv.question_types.map(qtype) : null;
  }

  async function questions(counts, instId) {
    // (mode 'level': the questions for this chapter's level; the backend also has an 'adaptive' mode)
    const id = ctx ? ctx.instrument_id : instId;
    const body = Object.assign(ctx ? { student_id: ctx.student_id, course_id: ctx.course_id } : { course_id: COURSE }, { mode: 'level', level: CH.n, counts }, id ? { instrument_id: id } : {});
    const data = await call('questions.php', body);
    if (!Array.isArray(data.questions)) throw new Error('The backend sent no questions.');
    const qs = data.questions.map((q) => (q && q.activity ? Object.assign(q, { activity: qtype(q.activity) }) : q));
    qs.instrument = data.effective_instrument_id ?? null;   // the instrument the backend chose them for (its course default if instId was absent or not on the course)
    return qs;
  }

  // Saves go one at a time, each with the revision the last one returned. When a save fails or its answer is lost, the saved
  // playthrough is looked up first: if it already holds this save (its state counts as many saves), it is not sent again.
  function save(state, progress, answer) {
    if (!ctx) return Promise.resolve(false);
    const n = ++saves;
    levels[progress.level] = progress.complete;
    const done = numLevels > 0 && Array.from({ length: numLevels }, (_, i) => levels[i + 1]).every(Boolean);
    const body = () => ({ action: 'save', ...ctx, playthrough_id: pt.id, revision: pt.revision, status: done ? 'completed' : 'in_progress',
      state_version: STATE_VERSION, state: { format: FORMAT, saves: n, ...state }, level_progress: progress, ...(anon ? {} : { answer }) });   // (an anonymous save keeps no learning history)
    const once = async () => { const r = await call('playthrough.php', body(), anon); pt = { id: r.playthrough.id, revision: r.playthrough.revision }; };
    const reconcile = async () => {
      const data = await call('playthrough.php?' + new URLSearchParams(ctx), null, anon), p = data.playthrough;
      pt = p ? { id: p.id, revision: p.revision } : { id: null, revision: null };
      return !!(p && p.state && p.state.saves >= n);
    };
    return (chain = chain.then(async () => {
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
    const data = await call('playthrough.php?' + new URLSearchParams(ctx)), p = data.playthrough;
    if (!p) return true;
    await call('playthrough.php', { action: 'delete', student_id: ctx.student_id, playthrough_id: p.id, revision: p.revision });
    pt = { id: null, revision: null }; levels = {}; saves = 0;
    return true;
  }

  return { api, course, courseInfo, levelTypes, session, anonymous, questions, save, reset, tell, get student() { return who; } };
})();
window.LINK = LINK;
dispatchEvent(new Event('linkready'));   // the test page's student list waits for it (src/dev-students.html)
