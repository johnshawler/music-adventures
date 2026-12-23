import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync('src/realm-play.js', 'utf8');
const start = source.indexOf('  function copyProps(g, neutral = false) {');
const end = source.indexOf('\n  function keepDeparture(', start);
assert.ok(start >= 0 && end > start);
class Node {
  constructor(y = 0) { this.rotation = { y }; this.children = []; this.userData = {}; }
  add(child) { this.children.push(child); }
  clone() { return new Node(this.rotation.y); }
}
const body = new Node(Math.PI / 2), key = new Node(), root = new Node();
key.userData = { body, labelG: new Node(), tagMat: {} }; key.add(body); root.add(key);
const props = []; props[9] = root;
const RK = { keys: [key], dyn: new Node(), panelM: {} };
const copy = new Function('props', 'RK', 'QUIZ', source.slice(start, end) + '\nreturn copyProps;')(props, RK, {});
const neutral = copy(9, true), departure = copy(9, false);
assert.equal(neutral.children[0].children[0].rotation.y, 0, 'unprepared key faces forward');
assert.equal(departure.children[0].children[0].rotation.y, Math.PI / 2, 'departure retains answer feedback');
assert.equal(body.rotation.y, Math.PI / 2, 'snapshot does not mutate the live key');
console.log('Name the Key flight reset passed.');
