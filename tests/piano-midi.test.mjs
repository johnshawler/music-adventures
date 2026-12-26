// How Piano Adventures reads a MIDI keyboard (midiReader, src/piano.js). Run: node tests/piano-midi.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/piano.js', import.meta.url), 'utf8');
const midiReader = new Function(src.slice(src.indexOf('function midiReader')) + '\nreturn midiReader;')();
const run = (...msgs) => { const out = [], r = midiReader((n, v, t) => out.push(['down', n, +v.toFixed(2), t]), (n) => out.push(['up', n])); msgs.forEach((m) => (m === 'allUp' ? r.allUp() : r.read(...m))); return out; };
assert.deepEqual(run(['a', [0x90, 60, 127], 0], ['a', [0x80, 60, 0], 500]), [['down', 60, 1, 0], ['up', 60]]);
assert.deepEqual(run(['a', [0x93, 60, 64], 0], ['a', [0x93, 60, 0], 500]), [['down', 60, 0.5, 0], ['up', 60]], 'any channel; a note-on with no velocity is a key up');
assert.deepEqual(run(['a', [0x90, 60, 127], 0], ['b', [0x90, 60, 127], 2], ['b', [0x80, 60, 0], 90], ['a', [0x80, 60, 0], 91]), [['down', 60, 1, 0], ['up', 60]], 'the same key from a second port counts once');
assert.equal(run(['a', [0x90, 60, 127], 0], ['a', [0x90, 60, 127], 30]).length, 2, 'a fast repeat on one port counts');
assert.equal(run(['a', [0x90, 60, 127], 0], ['a', [0x90, 64, 127], 0], ['a', [0x90, 67, 127], 0], 'allUp').length, 6, 'a chord, then unplugged');
assert.deepEqual(run(['a', [0xf8], 0], ['a', [0xfe], 1], ['a', [0xb0, 64, 127], 2], ['a', [0xe0, 0, 64], 3]), [], 'clock, sensing, pedal and bend are not notes');
console.log('piano MIDI tests passed');
