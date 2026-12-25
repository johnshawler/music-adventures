// ================================================================ the Fingering Trainer's instruments
// The models and their keys are made by modeling/instruments.cpp (src/instruments.js). Here they become shapes in the game's materials,
// and the list of gems the player lights. A gem's bit (a bit of the backend's fingering) or val (its whole fingering, where one
// spot is the answer) is the key's number in the backend's fingering editor. Which gems a note needs is in realm-play.js.
function makeCharts(THREE) {
  const mat = (color, metal, rough) => {
    const m = new THREE.MeshStandardMaterial({ color, metalness: CLAYED ? 0 : metal, roughness: CLAYED ? 0.62 : rough, flatShading: !GUIDED, side: THREE.DoubleSide });
    if (CLAYED) CLAY.patch(m, { lite: true, tile: 1.2, bump: 0.005, lump: 0, marbleAmount: 0.3 });
    return m;
  };
  const MATS = { brass: mat('#e0a336', 0.35, 0.42), bright: mat('#ffdc8c', 0.35, 0.36), silver: mat(CLAYED ? '#9aa6bd' : '#ccd5e6', 0.3, 0.4), ebony: mat('#37303f', 0.1, 0.45), rosewood: mat('#8a4426', 0, 0.6), maple: mat('#d89b55', 0, 0.6), ivory: mat('#f1e8d6', 0, 0.5), hollow: mat('#2a1a10', 0, 0.8), red: mat('#a8323c', 0, 0.55) };
  const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
  // the parts with these tags, joined into one shape for each material, so a detailed instrument costs the picture only a few draws
  const made = {};
  function shapes(name, tags) {
    const id = name + ' ' + tags.join(' '); if (made[id]) return made[id];
    const by = {}; INSTRUMENT_MODELS[name].parts.filter((p) => tags.includes(p[1])).forEach(([m, , v, f]) => (by[m] = by[m] || []).push([new Int16Array(bytes(v)), new Uint16Array(bytes(f))]));
    return (made[id] = Object.entries(by).map(([m, list]) => {
      const pos = new Float32Array(list.reduce((n, [v]) => n + v.length, 0)), ix = []; let o = 0;
      for (const [v, f] of list) { for (let k = 0; k < v.length; k++) pos[o + k] = v[k] / 4000; for (const i of f) ix.push(i + o / 3); o += v.length; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return [g, MATS[m]];
    }));
  }
  const LABEL_Z = { trumpet: 0.42, euphonium: 0.52, tuba: 0.52, horn: 0.36, dhorn: 0.36 };
  // an instrument with only some of its keys (show(key), all when left out). one: the answer is a single spot's number, not a set of bits
  function layout(name, { show = () => true, one = false } = {}) {
    const M = INSTRUMENT_MODELS[name], drop = M.press[1] !== 0, keys = M.keys.filter(show);
    const gems = keys.map((k) => {
      const m = Math.max(k.w, k.h), hit = [k.hw || Math.max(k.w * 1.2, 0.26), k.hh || Math.max(k.h * 1.2, 0.18)];
      return { ...k, [one ? 'val' : 'bit']: k.id, r: m / 2, sx: k.w / m, sy: k.h / m, hit, hy: drop ? -(hit[1] - k.h) / 2 : 0, lz: LABEL_Z[name] || 0.2, dn: M.press };   // (a valve's whole casing can be touched)
    });
    return { name, gems, lying: M.lying, heads: M.heads, body: shapes(name, ['', ...keys.filter((k) => k.side).map((k) => String(k.id))]), moving: (k) => shapes(name, ['press:' + k.id]), slide: shapes(name, ['slide']) };
  }
  return { MATS, layout, keys: (name) => INSTRUMENT_MODELS[name].keys };
}
