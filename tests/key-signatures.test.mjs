// Key Signatures' two bars (#32), run on the game's own source: which notes a signature changes, and that they come in several octaves.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(process.argv[2] || new URL('../src/realm-play.js', import.meta.url), 'utf8');
const part = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a); assert.ok(a >= 0 && b > a, `"${from}" has moved in src/realm-play.js: update this test`); return source.slice(a, b); };
const { twoBars, sigWhy, sigScore, BOTTOM } = new Function(`
  const LET = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
${part('  const parseNote =', '  const pOf =')}
${part('  const shuffle =', '\n')}
  const FIFTHS = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
${part('  const sigLetters =', '  function setupKeys()')}
  return { twoBars, sigWhy, sigScore, BOTTOM };`)();

// written out by hand, not worked out from the game's own list
const CHANGED = { 0: '', 1: 'F', 2: 'FC', 3: 'FCG', 4: 'FCGD', 5: 'FCGDA', 6: 'FCGDAE', 7: 'FCGDAEB', '-1': 'B', '-2': 'BE', '-3': 'BEA', '-4': 'BEAD', '-5': 'BEADG', '-6': 'BEADGC', '-7': 'BEADGCF' };
for (const [name, letters] of Object.entries(CHANGED)) for (const clef of ['treble', 'alto', 'bass']) {
  const sig = +name, seen = new Set();
  for (let i = 0; i < 400; i++) {
    const bars = twoBars(sig, clef), notes = bars.flat(), hits = notes.filter((n) => n.hit), what = `${sig} ${clef} ${notes.map((n) => n.name)}`;
    assert.equal(bars.length, 2);
    for (const bar of bars) assert.equal(bar.reduce((t, n) => t + { q: 1, h: 2 }[n.kind], 0), 4, `${what}: four beats in a bar`);
    assert.ok(notes.length >= 6 && notes.length <= 7, what);
    assert.equal(new Set(notes.map((n) => n.step)).size, notes.length, `${what}: no note twice`);
    for (const n of notes) {
      assert.ok(n.step >= BOTTOM[clef] - 2 && n.step <= BOTTOM[clef] + 11, `${what}: on or near the staff`);
      assert.equal(!!n.hit, letters.includes(n.letter), what); assert.equal(n.acc, n.hit ? Math.sign(sig) : 0, what);
    }
    if (sig) assert.ok(hits.some((a) => hits.some((b) => a.letter === b.letter && a.oct !== b.oct)), `${what}: a changed letter in two octaves`);
    else assert.equal(hits.length, 0);
    if (Math.abs(sig) < 6) assert.ok(notes.length - hits.length >= 2, `${what}: some notes left as they are`);
    if (Math.abs(sig) === 6) assert.ok(notes.length > hits.length, what);
    if (Math.abs(sig) === 2) assert.equal(new Set(hits.map((n) => n.letter)).size, 2, `${what}: both changed letters`);
    seen.add(what);
  }
  assert.ok(seen.size > 100, `${sig} ${clef}: varied`);
}
assert.equal(sigWhy(-2), 'Every B and E is flat, high or low.');
assert.equal(sigWhy(1), 'Every F is sharp, high or low.');
assert.equal(sigWhy(0), 'With no sharps or flats, no note changes.');
// every note counts: marked if affected, left alone if not. Six notes of which three are affected
const score = (hit, on) => { const r = sigScore([...hit].map((h, i) => ({ n: { hit: h === '1' }, on: on[i] === '1' }))); return [r.right, r.N, r.ok, +r.c.toFixed(3)]; };
assert.deepEqual(score('110100', '110100'), [6, 6, true, 1], 'all found, the rest left alone');
assert.deepEqual(score('110100', '110000'), [5, 6, false, 0.833], 'one missed');
assert.deepEqual(score('110100', '110110'), [5, 6, false, 0.833], 'one wrong pick');
assert.deepEqual(score('110100', '000000'), [3, 6, false, 0.5], 'nothing marked');
assert.deepEqual(score('110100', '001011'), [0, 6, false, 0], 'every note wrong');
assert.deepEqual(score('000000', '000000'), [6, 6, true, 1], 'none affected, none marked');
assert.deepEqual(score('000000', '010000'), [5, 6, false, 0.833], 'none affected, one marked');
console.log('Key signature tests passed');
