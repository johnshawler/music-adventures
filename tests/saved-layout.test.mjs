import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync('src/stages.js', 'utf8');
const keys = ['read-rhythms','fingering','write-notes','read-notes','terms','key-signatures','read-solfege','read-intervals','read-scale-degrees','name-the-key'];
const games = keys.map((key, i) => ({ key, soon: i === 8 }));
const ids = Array.from({ length: 30 }, (_, i) => `ch1-${keys[i % 10]}-${Math.floor(i / 10) + 1}`);
const results = [true,true,true,true,true,true,false,true,null,true,true,true,true,true,true,false,true,true,null,true,false,true,true,true,false,true,true,null,null,null];
const asked = ids.map((_, i) => i).filter(i => i % 10 !== 8);
const saved = { ids, results, asked, questions: Array.from({length: 10}, () => []), inst: 'bells' };
const session = { resume: saved };
const context = { window: {}, CH: {n:1}, params: new URLSearchParams('ch=1&sandbox=&studentid=3'),
  LINK: { levelTypes: async () => ['read_rhythms','play_notes','write_notes','read_notes','terms_and_symbols','keysig_effect','read_solfege','read_intervals','read_scaledegrees','name_keysigs'], session: async () => session },
  resumeAt: rs => rs.results.findIndex((r, i) => r == null && rs.asked.includes(i)), qtype: x => x, setTimeout: () => 0, console };
vm.createContext(context); vm.runInContext(source, context);
const played = await context.playedGames(games);
assert.deepEqual(Array.from(played), keys.map((_, i) => i));
const plan = await context.stagePlan(played.length);
assert.equal(plan.count, 30, 'all saved islands remain in the layout');
assert.equal(plan.start, ids[27], 'resume at the first unanswered playable island');
assert.equal(context.window.RESUME_LAYOUT, saved, 'preserve the original saved state');
assert.equal(context.window.HOLD, undefined);
console.log('Thirty-island saved layout resumes correctly.');
