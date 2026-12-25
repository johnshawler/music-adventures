// ================================================================ stages: one per island, each with a permanent ID
// An ID is chapter, game and round, for example ch3-write-notes-2. It does not depend on how many stages a climb has or on
// where a stage sits in it, so a backend can store it. Never change a game's key (GAMES in realm-game.js) or a chapter's n.
//   window.STAGES   every stage of this climb, in order: { id, chapter, game, round, number, count }   ('stages' event)
//   window.STAGE    the stage being played, or null before the climb starts                           ('stagechange' event)
// How many stages a climb has, and where it starts, can come from a backend: a saved climb (see src/backend.js), or window.BACKEND.getPlan({ chapter }) may return
// (or promise) { stages: 12, start: 'ch3-write-notes-2' }, either part optional. ?stages= and ?stage= in the address win over
// it, for testing. With neither, or if the backend fails or takes over 4 seconds, a climb is three rounds of every game it
// plays, and at least eight islands (a course with one game, like Theory 1's rhythms, climbs eight).
const STAGES_MAX = 24;
// Which games a climb plays, as indices into GAMES. The course backend's guide (src/backend.js) is the single source of
// truth: the chapter's level lists its question types, and the climb plays only the games for those; types the game has no
// game for are left out. The level is the test student's course's, or on a page without one this game's own course's. If
// the backend fails or takes over 10 seconds, or the level offers no type the game can play, window.HOLD says why on the title
// screen and the climb does not start: the game never makes up its own questions. A type whose game isn't built yet (soon: true
// in GAMES) has a blank island with a Coming soon sign: nothing is asked, scored or saved there. A game with off: true is kept in
// the code but gets no island. The two key games have independent activity identifiers.
const KIND_OF = { 'read-rhythms': 'read_rhythms', fingering: 'play_notes', 'write-notes': 'write_notes', 'read-notes': 'read_notes', terms: 'terms_and_symbols',
  'key-signatures': 'keysig_effect', 'read-solfege': 'read_solfege', 'read-intervals': 'read_intervals', 'read-scale-degrees': 'read_scaledegrees', 'name-the-key': 'name_keysigs',
  'piano-practice': 'piano_practice', 'piano-perform': 'piano_perform' };
async function playedGames(games) {
  const all = games.map((_, i) => i).filter((i) => !games[i].off), built = all.filter((i) => !games[i].soon);
  if (!params.has('ch')) return built;
  let types = null;
  try { types = await Promise.race([LINK.levelTypes(), new Promise((r) => setTimeout(r, 10000))]); } catch (err) { console.error('Played games:', err); }
  if (!Array.isArray(types)) { window.HOLD = ['The backend did not answer, so there are no questions to play.', 'Reload the page to try again.']; return built; }
  const on = all.filter((i) => types.includes(KIND_OF[games[i].key]));
  // Keep an unfinished saved layout intact, including legacy naming questions on the old gate.
  let session = await LINK.session().catch(() => null);
  if (!session && !window.HOLD && !(params.has('sandbox') && params.has('studentid'))) {
    let preferred = null;
    try { preferred = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}').inst; } catch (_) {}
    const info = await LINK.courseInfo().catch(() => null);
    const iid = (preferred && LINK.instId(preferred)) || (info && info.default_instrument_id) || null;
    session = await LINK.anonymous(iid).catch(() => null);
  }
  const saved = session && session.resume;
  if (saved && Array.isArray(saved.ids) && Array.isArray(saved.questions)) {
    const indices = saved.ids.map((id) => games.findIndex((g) => id.startsWith(`ch${CH.n}-${g.key}-`)));
    const firstRepeat = indices.findIndex((g, i) => i > 0 && g === indices[0]);
    const order = indices.slice(0, firstRepeat < 0 ? indices.length : firstRepeat);
    const valid = order.length && new Set(order).size === order.length && indices.every((g, i) => g >= 0 && g === order[i % order.length] && saved.ids[i] === `ch${CH.n}-${games[g].key}-${Math.floor(i / order.length) + 1}`);
    const legacy = Array.isArray(saved.questions[5]) && saved.questions[5].some((q) => q && qtype(q.activity) === 'name_keysigs');
    if (valid && order.every((g) => on.includes(g) || (g === 5 && legacy && types.includes('name_keysigs')))) { window.LEGACY_KEY_CLIMB = legacy; window.RESUME_LAYOUT = saved; return order; }
    window.HOLD = ['This saved climb no longer matches the course.', 'Its progress is preserved; ask the course owner to restore its activities before continuing.'];
  }
  if (!on.length) window.HOLD = [`Level ${CH.n} has no questions this game can play yet.`, `It offers: ${types.join(', ') || 'nothing'}`];
  return on.length ? on : built;
}
// least: the fewest islands a climb has when nothing else decides (a climb of Coming soon signs alone is short)
async function stagePlan(games, least = Math.max(8, 3 * games)) {
  let plan = null; const B = window.BACKEND;
  // a climb saved on the backend (src/backend.js) part-way through comes back with its own length, at its first unanswered stage
  const ask = async () => {
    const s = await LINK.session(), r = window.RESUME_LAYOUT || (s && s.resume);
    if (r && Array.isArray(r.ids) && r.ids.length === r.results.length) return { stages: r.ids.length, start: r.ids[resumeAt(r)] };
    return B && B.getPlan ? B.getPlan({ chapter: CH.n }) : null;
  };
  if (params.has('ch')) try { plan = await Promise.race([ask(), new Promise((r) => setTimeout(r, 4000))]); } catch (err) { console.error('Stage plan:', err); }
  // every game appears at least once, so a climb has at least as many stages as there are games
  // The default climb has three rounds per game, which may exceed the old 24-island cap.
  const maxStages = Math.max(STAGES_MAX, 3 * games);
  const count = (v) => (v != null && v !== '' && Number.isInteger(+v) ? Math.min(maxStages, Math.max(games, +v)) : null);
  return { count: count(params.get('stages')) ?? count(plan && plan.stages) ?? least, start: params.get('stage') || (plan && plan.start) || null };
}
