/* ============================================================
   SECOND CHANCE - small shared helpers
   ============================================================ */

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function rand(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
function chance(p) { return Math.random() < p; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function uid(prefix) { return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 9); }

function weightedPick(items, weightFn) {
  const total = items.reduce((sum, it) => sum + weightFn(it), 0);
  if (total <= 0) return null;
  let roll = Math.random() * total;
  for (const it of items) {
    roll -= weightFn(it);
    if (roll <= 0) return it;
  }
  return items[items.length - 1];
}

function fmtMoney(n) {
  const sign = n < 0 ? '-' : '';
  return sign + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');
}

// Escape anything player-typed (names) before it goes into innerHTML.
function esc(str) {
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Rough "does this stat beat this difficulty" roll, always leaving some
// chance either way so outcomes never feel fully scripted.
// `stat` is the name of the stat being tested, so traits can help (js/traits.js).
function statCheck(value, difficulty, stat) {
  return chance(clamp(0.5 + (value + traitBonus(stat) - difficulty) / 100, 0.1, 0.92));
}
