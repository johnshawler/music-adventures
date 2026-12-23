import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync('src/realm-play.js', 'utf8');
const start = source.indexOf('  function moveKeys() {');
const end = source.indexOf('\n  // the stone\'s pale panel', start);
assert.ok(start >= 0 && end > start);
for (const instrument of ['bells', 'flute']) {
  const R2 = { layout: { name: instrument }, keysG: { visible: true }, up: 1, gems: [], slide: null }, G = { mode: 'play', t: 2 }, st = { stop: 0 };
  let placements = 0, rises = 0;
  const update = new Function('R2', 'G', 'st', 'gameOf', 'RISE', 'riseTo', 'placeBells', source.slice(start, end) + '\nreturn moveKeys;')(
    R2, G, st, (stop) => stop === 1 ? 1 : 3, 1.1, () => rises++, () => placements++);
  update();
  assert.equal(R2.keysG.visible, false, `${instrument}: hidden on a different game`);
  assert.equal(placements, 0, 'bells do not follow the camera away from the fingering island');
  st.stop = 1; update();
  assert.equal(R2.keysG.visible, true, `${instrument}: visible on the fingering island`);
  assert.equal(placements, instrument === 'bells' ? 1 : 0);
  G.mode = 'fly'; R2.up = 0; update();
  assert.equal(R2.keysG.visible, false, `${instrument}: hidden in flight`);
  assert.equal(rises, 0, `${instrument}: no rise while flying`);
  G.mode = 'play'; update();
  assert.equal(R2.keysG.visible, true);
  assert.equal(rises, 1, `${instrument}: rises after arriving`);
}
console.log('Fingering island visibility passed.');
