import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const source = readFileSync('src/backend.js', 'utf8');
const gate = source.slice(source.indexOf('async function courseGate()'));
function element() {
  return { hidden: false, children: [], textContent: '', setAttribute() {}, append(...items) { this.children.push(...items); }, replaceChildren() { this.children = []; }, addEventListener(type, fn) { this[type] = fn; } };
}
async function check(result) {
  const note = element(), bar = element(), window = {};
  const document = { getElementById: () => note, querySelector: () => bar, createElement: element };
  const context = { document, window, LINK: { checkCourse: () => result }, console: { error() {} }, setTimeout, clearTimeout, location: { reload() {} } };
  const ok = await runInNewContext(`${gate}\ncourseGate()`, context);
  return { ok, note, bar, window };
}
let v = await check(Promise.resolve({}));
assert.equal(v.ok, true); assert.equal(v.bar.hidden, false);
v = await check(Promise.reject(Object.assign(new Error('Course unavailable.'), { status: 404 })));
assert.equal(v.ok, false); assert.equal(v.bar.hidden, true); assert.equal(v.note.children[0].children[0].textContent, 'This course is unavailable.');
v = await check(Promise.reject(new Error('network')));
assert.equal(v.note.children[0].children[0].textContent, 'Couldn’t load the course.');
assert.equal(v.note.children[0].children[2].textContent, 'Try again');
