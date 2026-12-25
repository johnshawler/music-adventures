// ================================================================ player: one continuous loop; the picture follows the game
const K = window.K, style = window.STYLES[window.STYLES.length - 1];
const $ = (id) => document.getElementById(id), canvas = $('view'), noteEl = $('note'), sel = $('inst'), bSnd = $('snd'), bRestart = $('restart'), bFs = $('fs'), page = document.querySelector('.page');
// Keep the 720p floor for notation. Avoid scaling up with device pixel ratio on phones.
const autoSize = () => {
  if (lowPower) return [1280, 720];
  const el = document.querySelector('.stage'), css = el ? el.getBoundingClientRect().width : 1280, dpr = window.devicePixelRatio || 1;
  const w = Math.round(Math.min(1920, Math.max(1280, css * dpr)) / 16) * 16; return [w, w * 9 / 16];
};
const size = params.get('size') ? params.get('size').split('x').map(Number) : autoSize();
// no chapter chosen: show the realm map instead of a climb
const MAP = !params.has('ch'), chSel = $('chapter'), bMap = $('map');
// the chapter list: one per level of the course (src/backend.js), and the open one
const listChapters = (levels) => {
  const keep = chSel.value, list = shownChapters(levels); if (!MAP && !list.includes(CH)) list.push(CH);
  chSel.replaceChildren(...(MAP ? [new Option('Choose…', '')] : []), ...list.map((c) => new Option(`${c.n}. ${c.title}`, c.n)));
  chSel.value = MAP ? '' : (keep || CH.n);
};
chSel.disabled = true;
LINK.course().then((cs) => { if (cs && Array.isArray(cs.levels)) { listChapters(cs.levels.length); chSel.disabled = false; } });
// the instruments the course offers (the backend's course list, matched by key in its catalogue), as the instrument menu
const courseInsts = (info) => { const keys = ((info && info.instruments) || []).map((i) => LINK.instKey(i.id)); return INST.filter((i) => keys.includes(i.key)); };
chSel.addEventListener('change', () => { const u = new URL(location.href); u.searchParams.set('ch', chSel.value); location.href = u.toString(); });
bMap.addEventListener('click', () => { const u = new URL(location.href); u.searchParams.delete('ch'); location.href = u.toString(); });
if (MAP) {
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) {}
  let fixed = null, def = null;   // the student's initial instrument and the course default
  const fill = (list) => { sel.replaceChildren(...list.map((i) => new Option(i.name, i.key))); const want = fixed || params.get('instrument') || saved.inst; sel.value = list.some((i) => i.key === want) ? want : list.some((i) => i.key === def) ? def : list[0].key; sel.disabled = false; };
  const none = (word) => { sel.replaceChildren(new Option(word, '')); sel.disabled = true; };
  none('Loading…');
  bMap.hidden = true; bSnd.hidden = true; bRestart.hidden = true; noteEl.hidden = true;
  const map = showRealmMap(document.querySelector('.stage'), sel);
  const ready = Promise.all([LINK.courseInfo(), LINK.instruments()]).then(([info]) => { const list = courseInsts(info); def = info && LINK.instKey(info.default_instrument_id); if (info && info.requires_instrument != null && +info.requires_instrument === 0) none('Not needed'); else if (list.length) fill(list); else none('Unavailable'); if (info) map.setCourse({ name: info.name }); map.redraw(); });
  LINK.course().then((cs) => { if (cs) map.setCourse({ name: cs.course_name, levels: Array.isArray(cs.levels) ? cs.levels.length : 0 }); });
  // a test student (src/backend.js): their own instrument
  LINK.session().then((s) => {
    if (s) map.setCourse({ student: s.student.name });
    const who = s && s.student; if (who && who.instrument_id != null) ready.then(() => { const k = LINK.instKey(who.instrument_id); if ([...sel.options].some((o) => o.value === k)) { fixed = k; sel.value = k; map.redraw(); } });
  });
  sel.addEventListener('change', () => {
    const u = new URL(location.href); u.searchParams.set('instrument', sel.value); history.replaceState(history.state, '', u.toString());
  });
  window.READY = true;
}
if (!MAP) try {
  const S = await K.run(canvas, style, { samples: 2, width: size[0], height: size[1] });
  const GAME = window.GAME;
  INST.forEach((i) => { const o = document.createElement('option'); o.value = i.key; o.textContent = i.name; sel.append(o); });
  sel.value = GAME.inst.key;
  LINK.courseInfo().then((info) => { if (info && info.requires_instrument != null && +info.requires_instrument === 0) { sel.replaceChildren(new Option('Not needed', '')); sel.disabled = true; } });
  // chapters: picking one reloads the page on it (each chapter builds its own world)
  chSel.value = CH.n;
  sel.addEventListener('change', async () => {
    if (await LINK.savesFinished() === false) { sel.value = GAME.inst.key; return; }
    try { const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; saved.inst = sel.value; localStorage.setItem(SAVE_KEY, JSON.stringify(saved)); } catch (_) {}
    const u = new URL(location.href); u.searchParams.set('instrument', sel.value); location.href = u.toString();
  });
  // a test student plays their own instrument (src/backend.js)
  const own = (k) => { sel.value = k; };
  if (window.STUDENT_INST) own(window.STUDENT_INST); addEventListener('studentinstrument', (e) => own(e.detail));
  addEventListener('instrumentset', (e) => { sel.value = e.detail; });   // the game chose it: the course's default instrument
  const syncSnd = () => { bSnd.setAttribute('aria-pressed', String(GAME.sound)); bSnd.textContent = GAME.sound ? 'Sound on' : 'Sound off'; };
  bSnd.addEventListener('click', () => { GAME.setSound(!GAME.sound); syncSnd(); }); syncSnd();
  bRestart.addEventListener('click', () => { GAME.toTitle(); canvas.focus(); });

  // full screen: the whole page (stage and bar), so the controls and the way out stay on screen
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
    bFs.hidden = false;
    const syncFs = () => {
      const on = !!fsEl(), lab = on ? 'Exit full screen' : 'Full screen';
      bFs.setAttribute('aria-label', lab); bFs.title = lab;
      bFs.querySelector('.enter').style.display = on ? 'none' : '';
      bFs.querySelector('.exit').style.display = on ? '' : 'none';
    };
    bFs.addEventListener('click', async () => {
      try {
        if (fsEl()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else await (page.requestFullscreen || page.webkitRequestFullscreen).call(page);
      } catch (err) {}
      canvas.focus();
    });
    document.addEventListener('fullscreenchange', syncFs); document.addEventListener('webkitfullscreenchange', syncFs);
  }

  let live = +(params.get('live') || (lowPower ? 1 : 2)), slow = 0, last = 0, late = 0;
  const t0 = performance.now();
  let nextFrame = 0, interval = 0;
  const loop = (stamp) => {
    // Pace expensive work, never the audio clock or input. Carry fractional refresh error
    // forward, but discard missed frames after stalls or a background trip.
    if (lowPower) {
      const step = 1000 / (GAME.timingRhythm ? 60 : 30);
      // Accept a slightly early refresh without shifting the next deadline.
      if (document.hidden || (step === interval && stamp < nextFrame - 3)) {
        requestAnimationFrame(loop);
        return;
      }
      nextFrame = (step !== interval || stamp - nextFrame >= step ? stamp : nextFrame) + step;
      interval = step;
    }
    const t = (performance.now() - t0) / 1000;
    GAME.frame(t);
    const a = performance.now(); S.seek(t, live);
    // a machine that cannot keep up gets fewer sub-renders per frame
    if (performance.now() - a > 40) { if (++slow > 10 && live > 1) { live--; slow = 0; } } else slow = Math.max(0, slow - 1);
    // Read Rhythms needs a quick picture: under about 35 frames a second there, it goes without edge smoothing and bloom
    if (S.moving && !S.lean && (!lowPower || GAME.timingRhythm)) { if (a - last > 28) { if (++late > 20) S.lean = true; } else late = Math.max(0, late - 1); }
    last = a;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  const at = (e) => { const r = canvas.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height; return [u * S.W, v * S.H, new THREE.Vector2(u * 2 - 1, -(v * 2 - 1))]; };
  // a quick sideways swipe with a finger: to the right goes back an island, to the left forward again (up to the furthest reached, or any island while skip is on)
  let sw = null;
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); canvas.focus(); try { canvas.setPointerCapture(e.pointerId); } catch (err) {} sw = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; GAME.pointer('down', ...at(e), e.timeStamp); });
  const swiped = (e) => {
    if (!sw) return false; const dx = e.clientX - sw.x, dy = e.clientY - sw.y, dt = performance.now() - sw.t, w = canvas.getBoundingClientRect().width; sw = null;
    return Math.abs(dx) > Math.max(60, w * 0.1) && Math.abs(dy) < Math.abs(dx) * 0.5 && dt < 800 && GAME.swipe(dx > 0 ? -1 : 1);
  };
  canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = GAME.pointer('move', ...at(e)) ? 'pointer' : 'default'; });
  canvas.addEventListener('pointerup', (e) => { if (!swiped(e)) GAME.pointer('up', ...at(e)); });
  canvas.addEventListener('pointercancel', (e) => GAME.pointer('up', ...at(e)));
  addEventListener('keydown', (e) => { if (e.target.tagName === 'SELECT' || e.target.tagName === 'BUTTON') return; GAME.keydown(e); });
  noteEl.hidden = true; canvas.focus();
  window.READY = true;

  // GitHub Pages lets browsers keep a page for ten minutes; if a newer release is up, fetch it and reload once
  if (/github\.io$/.test(location.hostname)) {
    fetch(location.href.split('#')[0], { cache: 'reload' }).then((r) => r.text()).then((src) => {
      const m = src.match(/const VERSION = (\d+);/), v = m ? +m[1] : 0, key = 'be-realm-reloaded';
      let tried = null; try { tried = sessionStorage.getItem(key); } catch (e) {}
      if (v > window.GAME_VERSION && tried !== String(v)) { try { sessionStorage.setItem(key, String(v)); } catch (e) {} location.reload(); }
    }).catch(() => {});
  }
} catch (err) {
  noteEl.textContent = 'This game needs WebGL 2, which did not start in this browser.';
  window.READY = { error: String(err && err.stack || err) };
  console.error(err);
}
</script>
