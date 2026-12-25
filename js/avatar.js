/* ============================================================
   SECOND CHANCE - pixel portraits
   look = { skin: 0-5, hair: 0-7, style: 0-5 }. The player's look is
   saved. Family share the player's skin tone; everyone else gets a
   steady look from their id, so nothing extra is saved.
   A portrait is a 24 x 24 grid of our own, drawn as SVG squares.
   ============================================================ */

const SKIN_TONES = ['#f6d7bd', '#eec09a', '#dba274', '#c98d64', '#9c6644', '#6f4630'];
const SKIN_NAMES = ['Light', 'Medium light', 'Medium', 'Olive', 'Medium dark', 'Dark'];
const HAIR_COLORS = ['#2b211e', '#4a2f20', '#7a5130', '#b07a42', '#dfbb74', '#b14a2f', '#8a8a92', '#4a6fc0'];
const HAIR_NAMES = ['Black', 'Dark brown', 'Brown', 'Light brown', 'Blonde', 'Red', 'Grey', 'Blue'];
const STYLE_NAMES = ['Short', 'Long', 'Swept', 'Curly', 'Flat top', 'Bob'];
const SHIRTS = ['#4c8a6a', '#4a5fa8', '#b0603a', '#7b5ea7', '#b8506e', '#8a6a2a'];

function randomLook() {
  return { skin: rand(0, 5), hair: rand(0, 5), style: rand(0, 5) };
}
function hashId(id) {
  let h = 7;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
function lookFor(n) {
  if (n.look) return n.look;
  const h = hashId(n.id + n.first);
  const family = ['mother', 'father', 'sibling', 'child', 'grandchild', 'nibling'].includes(n.role);
  const mine = G && G.person.look;
  return { skin: family && mine ? mine.skin : h % 6, hair: (h >> 3) % 6, style: (h >> 6) % 6 };
}

function shade(hex, f) {
  return '#' + [1, 3, 5].map(i => clamp(Math.round(parseInt(hex.slice(i, i + 2), 16) * f), 0, 255).toString(16).padStart(2, '0')).join('');
}

// Turns an image address into a class name that shows it as a background.
let PICTURE_COUNT = 0;
function pictureClass(url) {
  let sheet = document.getElementById('pictures');
  if (!sheet) { sheet = document.createElement('style'); sheet.id = 'pictures'; document.head.appendChild(sheet); }
  const name = `pic${++PICTURE_COUNT}`;
  sheet.sheet.insertRule(`.${name} { background-image: url("${url}"); }`, sheet.sheet.cssRules.length);
  return name;
}

const FACE_CACHE = {};
function renderAvatar(look, age, seed) {
  const band = age <= 2 ? 0 : age < 13 ? 1 : age < 52 ? 2 : age < 65 ? 3 : 4;
  const key = [look.skin, look.hair, look.style, band, seed || 0].join();
  if (FACE_CACHE[key]) return FACE_CACHE[key];
  const skin = SKIN_TONES[look.skin] || SKIN_TONES[2];
  const hair = band === 4 ? '#dcd9d4' : band === 3 ? '#9b948f' : HAIR_COLORS[look.hair] || HAIR_COLORS[1];
  const shirt = SHIRTS[(seed || look.style) % SHIRTS.length];
  const N = 24;
  const g = Array.from({ length: N }, () => Array(N).fill(null));
  const fill = (test, color) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (test(x, y)) g[y][x] = typeof color === 'function' ? color(x, y) : color; };
  const oval = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
  const cy = band === 0 ? 13 : 12;
  const [rx, ry] = band === 0 ? [7, 6.6] : band === 1 ? [6.4, 6.8] : [6, 7.2];
  const face = oval(12, cy, rx, ry);
  const top = cy - ry;
  const style = band === 0 ? -1 : look.style;
  const hairInk = (x, y) => (x + y) % 5 === 0 ? shade(hair, 1.22) : hair;
  // Behind the head
  if (style === 1) fill((x, y) => oval(12, 12, 8.4, 9)(x, y) || (y >= 12 && y <= 20 && x >= 4 && x <= 19), hairInk);
  if (style === 5) fill((x, y) => oval(12, 11, 8.2, 8.4)(x, y) && y <= 16, hairInk);
  if (style === 3) fill(oval(12, 9, 8.8, 7.6), hairInk);
  // Shoulders, neck, ears, face
  fill((x, y) => y >= 20 && Math.abs(x + 0.5 - 12) <= 5 + (y - 19) * 1.4, shirt);
  fill((x, y) => y >= 17 && y <= 20 && x >= 10 && x <= 13, shade(skin, 0.86));
  fill((x, y) => (x === Math.round(12 - rx) - 1 || x === Math.round(12 + rx)) && y >= cy && y <= cy + 2, shade(skin, 0.9));
  fill(face, (x, y) => x > 12 + rx * 0.62 || y > cy + ry * 0.72 ? shade(skin, 0.91) : skin);
  // Hair on top
  if (style === -1) fill((x, y) => (y === 6 && x >= 11 && x <= 13) || (y === 5 && x === 12), hair);
  if (style === 0) fill((x, y) => oval(12, cy, rx + 0.6, ry + 0.8)(x, y) && y < top + 4.4 - (x % 3 === 0 ? 1 : 0), hairInk);
  if (style === 1) fill((x, y) => face(x, y) && y < top + 3 + Math.abs(x + 0.5 - 12) * 0.6, hairInk);
  if (style === 2) fill((x, y) => oval(12, cy - 1, rx + 1, ry + 0.6)(x, y) && y < top + 5 - (x - 6) * 0.3, hairInk);
  if (style === 3) fill((x, y) => face(x, y) && y < top + 3.4 + ((x * 7) % 3) * 0.5, hairInk);
  if (style === 4) fill((x, y) => x >= 6 && x <= 17 && y >= 2 && y < top + 3, hairInk);
  if (style === 5) fill((x, y) => face(x, y) && y < top + 4.2, hairInk);
  // Eyes, brows, nose, mouth
  const ey = cy + 1;
  for (const x of [9, 14]) { g[ey][x] = '#241c1a'; g[ey + 1][x] = '#241c1a'; if (band > 0) g[ey - 2][x] = shade(hair, 0.8); }
  g[ey][x0(9)] = '#ffffff'; g[ey][x0(14)] = '#ffffff';
  function x0(x) { return x === 9 ? 10 : 13; }
  for (const x of [11, 12]) { g[ey + 2][x] = shade(skin, 0.8); g[ey + 4 < 18 ? ey + 4 : 17][x] = '#a3483f'; }
  if (band === 0 || band === 1) { g[ey + 3][8] = g[ey + 3][15] = '#ec9c93'; }
  if (band === 4) for (const [x, y] of [[8, ey + 3], [15, ey + 3], [10, cy - 3], [13, cy - 3]]) if (g[y][x]) g[y][x] = shade(skin, 0.78);
  // A dark line around the whole figure
  const line = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a])) line.push([x, y]);
  for (const [x, y] of line) g[y][x] = '#2c2320';
  let out = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N;) {
    const c = g[y][x];
    let w = 1;
    while (x + w < N && g[y][x + w] === c) w++;
    if (c) out += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`;
    x += w;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" shape-rendering="crispEdges"><rect width="24" height="24" fill="#d5e8dc"/>${out}</svg>`;
  return (FACE_CACHE[key] = `<i class="face ${pictureClass(`data:image/svg+xml,${encodeURIComponent(svg)}`)}" aria-hidden="true"></i>`);
}

registerSystem({
  id: 'look', order: 1,
  init(s) { if (!s.person.look) s.person.look = randomLook(); },
  migrate(s) { if (!s.person.look) s.person.look = randomLook(); },
  heir(oldS, ns) { ns.person.look = Object.assign(randomLook(), { skin: oldS.person.look ? oldS.person.look.skin : 2 }); }
});
