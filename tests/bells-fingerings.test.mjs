// The bells' rules for the backend's fingerings (#25), run on the game's own source. No network: the values are the editor's bar numbers.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const file = process.argv[2] || new URL('../src/realm-play.js', import.meta.url);
const source = readFileSync(file, 'utf8');
const start = source.indexOf('  const bellBit ='), end = source.indexOf('  // can this instrument show a fingering');
const octave = /  const showOctave = [^\n]*/.exec(source);
assert.ok(start > 0 && end > start, 'the bells rules have moved in src/realm-play.js: update this test');
const warnings = [], st = { inst: { name: 'Bells', family: 'bells', fing: {} } };
const { bellBit, shownFing } = new Function('st', 'console', `
  const fingOf = (n) => (st.inst.fing && st.inst.fing[n.midi]) || [], keysOf = () => [{ id: 1 }, { id: 2 }], ONE = () => false;
${source.slice(start, end)}
  return { bellBit, shownFing };`)(st, { warn: (w) => warnings.push(w) });

// the editor's numbers: 0 is F sharp 3 (MIDI 54), up to 30 for C6 (84), and 31 for F3 (53)
const bar = (...midi) => midi.reduce((v, m) => (v | (1 << (m === 53 ? 31 : m - 54))) >>> 0, 0);
const Eb5 = { midi: 75, name: 'Eb5' };
function check(what, fingerings, playable, reason) {
  st.inst.fing = { 75: fingerings }; warnings.length = 0;
  assert.deepEqual(shownFing(Eb5), playable, what);
  assert.equal(warnings.length, fingerings.length - playable.length, `${what}: each one left out is reported`);
  if (reason) assert.ok(warnings.every((w) => w.includes(reason)), `${what}: ${warnings}`);
}

// today's data: every note on its own bar
for (let midi = 53; midi <= 84; midi++) {
  const n = { midi, name: String(midi) }; st.inst.fing = { [midi]: [bar(midi)] }; warnings.length = 0;
  assert.equal((1 << bellBit(midi)) >>> 0, bar(midi));
  assert.deepEqual(shownFing(n), [bar(midi)]); assert.equal(warnings.length, 0);
}
check('an edited bar', [bar(74)], [bar(74)]);
check('an alternate in the same octave', [bar(75), bar(73)], [bar(75), bar(73)]);
check('a default in another octave', [bar(63)], [bar(63)]);
check('an alternate in another octave', [bar(75), bar(63)], [bar(75), bar(63)]);
check('alternates at both ends', [bar(75), bar(53), bar(84)], [bar(75), bar(53), bar(84)]);
check('an alternate with several bars', [bar(75), bar(75, 79)], [bar(75)], 'not one bar');
check('a default with several bars', [bar(75, 63)], [], 'the default is not one bar');
check('a default with several bars and a one-bar alternate', [bar(75, 79), bar(75)], [], 'the default is not one bar');
check('an empty default', [0, bar(75)], [], 'the default is not one bar');
check('no fingering', [], []);
// other instruments keep the rule for keys: a variation with a key the model lacks is left out
st.inst = { name: 'Flute', family: 'flute', fing: { 75: [0b110, 0b1010] } }; warnings.length = 0;
assert.deepEqual(shownFing(Eb5), [0b110]); assert.equal(warnings.length, 1);
// the model has all 32 bars, each with its number in the editor, left to right and wide enough to touch without overlapping
const models = readFileSync(new URL('../src/instruments.js', import.meta.url), 'utf8'), at = models.indexOf('bells: {'), keys = models.slice(models.indexOf('keys: [', at), models.indexOf('parts: [', at));
const bars = [...keys.matchAll(/id: (\d+), x: (-?[\d.]+), y: (-?[\d.]+)/g)].map((m) => m.slice(1).map(Number)), midiOf = (id) => (id === 31 ? 53 : id + 54);
assert.deepEqual(bars.map(([id]) => midiOf(id)), Array.from({ length: 32 }, (_, i) => 53 + i));
for (const up of [true, false]) { const row = bars.filter(([, , y]) => (y > 0) === up); assert.equal(row.length, up ? 13 : 19); row.slice(1).forEach(([, x], i) => assert.ok(x - row[i][1] > 0.38)); }
assert.ok(bars.every(([id, , y]) => (y > 0) === [1, 3, 6, 8, 10].includes(midiOf(id) % 12)), 'sharps and flats in the row above');
console.log('Bells fingering tests passed');
