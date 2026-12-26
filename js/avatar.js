/* ============================================================
   SECOND CHANCE - portraits
   look = { skin: 0-5, hair: 0-7, style: 0-5 }. The player's look is
   saved. Family share the player's skin tone; everyone else gets a
   steady look from their id, so nothing extra is saved.
   A portrait is a small drawing of our own: soft shapes, no outlines.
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
const tooClose = (a, b) => [1, 3, 5].reduce((t, i) => t + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0) < 130;
function renderAvatar(look, age, seed) {
  const band = age <= 2 ? 0 : age < 13 ? 1 : age < 52 ? 2 : age < 65 ? 3 : 4;
  const key = [look.skin, look.hair, look.style, band, seed || 0].join();
  if (FACE_CACHE[key]) return FACE_CACHE[key];
  const skin = SKIN_TONES[look.skin] || SKIN_TONES[2];
  let hair = band === 4 ? '#f4f1ec' : band === 3 ? '#9a928b' : HAIR_COLORS[look.hair] || HAIR_COLORS[1];
  // Hair the colour of the skin reads as no hair at all.
  for (let i = 0; i < 4 && tooClose(hair, skin); i++) hair = shade(hair, 0.72);
  const dark = shade(hair, 0.8);
  const shirt = SHIRTS[(seed || look.style) % SHIRTS.length];
  const style = band === 0 ? -1 : look.style;
  const cy = band === 0 ? 33 : band === 1 ? 31 : 29.5; // children sit lower and rounder
  const rx = band === 0 ? 14 : band === 1 ? 13 : 12.2;
  const ry = band === 0 ? 13 : band === 1 ? 13.4 : 14.6;
  const top = cy - ry;
  const L = 32 - rx; const R = 32 + rx;
  const p = (d, fill, more) => `<path d="${d}" fill="${fill}"${more || ''}/>`;
  const e = (x, y, a, b, fill, more) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}"${more || ''}/>`;
  const line = (d, color, w) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
  let o = '';
  // Behind the head
  if (style === 1) o += p(`M${L - 4} ${cy}C${L - 5} ${top - 8} ${R + 5} ${top - 8} ${R + 4} ${cy}L${R + 5} 53Q32 58 ${L - 5} 53Z`, dark);
  if (style === 5) o += p(`M${L - 4} ${cy}C${L - 5} ${top - 8} ${R + 5} ${top - 8} ${R + 4} ${cy}L${R + 3} ${cy + 11}Q32 ${cy + 15} ${L - 3} ${cy + 11}Z`, dark);
  if (style === 3) for (const [x, y, r] of [[L - 1, cy - 4, 6], [R + 1, cy - 4, 6], [L + 1, top + 3, 7], [R - 1, top + 3, 7], [27, top - 1, 7], [37, top - 1, 7], [L - 1, cy + 3, 5], [R + 1, cy + 3, 5]]) o += e(x, y, r, r, dark);
  // Shoulders, neck, ears, face
  const w = band === 0 ? 14 : band === 1 ? 17 : 22;
  o += p(`M${32 - w} 66C${32 - w} 53 ${32 - w * 0.5} 50 32 50S${32 + w} 53 ${32 + w} 66Z`, shirt) + p(`M26.5 ${cy + ry - 5}h11V51Q32 55.5 26.5 51Z`, shade(skin, 0.86));
  o += e(L, cy + 1.5, 2.6, 3.6, shade(skin, 0.92)) + e(R, cy + 1.5, 2.6, 3.6, shade(skin, 0.92)) + e(32, cy, rx, ry, skin);
  // Hair on top
  const f = (a, b) => p(`M${L - 0.8} ${cy - 1}C${L - 1.6} ${top - 6} ${R + 1.6} ${top - 6} ${R + 0.8} ${cy - 1}C${R - 0.5} ${top + a} ${32 + rx * 0.45} ${top + b} 32 ${top + b}S${L + 0.5} ${top + a} ${L - 0.8} ${cy - 1}Z`, hair);
  if (style === -1) o += p(`M29.5 ${top + 2.2}q2.5-5 5.4-1.2q-2-.4-2.6 1.6z`, hair);
  if (style === 0) o += f(7, 4.6);
  if (style === 1) o += p(`M${L - 1} ${cy + 4}C${L - 3} ${top - 6} ${R + 3} ${top - 6} ${R + 1} ${cy + 4}C${R} ${top + 7} 36 ${top + 5} 32 ${top + 2.4}C28 ${top + 5} ${L} ${top + 7} ${L - 1} ${cy + 4}Z`, hair);
  if (style === 2) o += p(`M${L - 1} ${cy - 1}C${L - 3} ${top - 8} ${R + 3} ${top - 7} ${R + 1} ${cy - 2}C${R - 1} ${top + 6} ${R - 5} ${top + 4.5} ${R - 7} ${top + 3}C30 ${top + 9} ${L + 3} ${top + 6} ${L - 1} ${cy - 1}Z`, hair);
  if (style === 3) { for (const [x, y, r] of [[L + 3, top + 4, 4.4], [28, top + 2.2, 4.8], [36, top + 2.2, 4.8], [R - 3, top + 4, 4.4], [32, top + 1, 4.6]]) o += e(x, y, r, r, hair); }
  if (style === 4) o += p(`M${L - 0.6} ${cy - 2}L${L} ${top - 1.5}Q${L + 0.5} ${top - 4} ${L + 4} ${top - 4}H${R - 4}Q${R - 0.5} ${top - 4} ${R} ${top - 1.5}L${R + 0.6} ${cy - 2}Q${R - 1} ${top + 5} ${R - 4} ${top + 4.4}H${L + 4}Q${L + 1} ${top + 5} ${L - 0.6} ${cy - 2}Z`, hair);
  if (style === 5) o += p(`M${L - 1} ${cy + 6}C${L - 3} ${top - 6} ${R + 3} ${top - 6} ${R + 1} ${cy + 6}Q${R + 0.5} ${top + 8} ${R - 2} ${top + 7}H${L + 2}Q${L - 0.5} ${top + 8} ${L - 1} ${cy + 6}Z`, hair);
  // Brows, eyes, nose, cheeks, mouth
  const ey = cy + (band < 2 ? 2.4 : 1.2);
  const gap = band === 0 ? 5.6 : 5;
  const ink = '#2e2622';
  for (const s of [-1, 1]) {
    const x = 32 + s * gap;
    o += e(x, ey, band < 2 ? 1.7 : 1.45, band < 2 ? 2 : 1.75, ink) + e(x + 0.5, ey - 0.6, 0.5, 0.5, '#fff');
    if (band > 0) o += line(`M${x - 2.3} ${ey - 4.3}q2.3-1.4 4.6 0`, band > 2 ? shade(hair, 0.82) : dark, 1.15);
    if (band < 2) o += e(x + s * 2.4, ey + 4, 2.1, 1.4, '#e58f80', ' opacity=".45"');
    if (band > 2) o += line(`M${x + s * 3.1} ${ey + 1.8}l${s * 1.7} .9`, shade(skin, 0.76), 0.8);
    if (band === 4) o += line(`M${x - 1.8} ${ey + 3.4}q1.8 1 3.6 0`, shade(skin, 0.78), 0.8);
  }
  o += line(`M31.2 ${ey + 3.6}q.9 .8 1.8 0`, shade(skin, 0.74), 1.1) + line(`M${band === 0 ? 30 : 28.6} ${ey + 7}q${band === 0 ? '2 1.8 4 0' : '3.4 2.6 6.8 0'}`, shade(skin, 0.5), 1.3);
  if (band === 4) o += line(`M27.6 ${top + 7.4}h8.8`, shade(skin, 0.84), 0.8);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><rect width="64" height="64" fill="#dbd1c7"/>${o}</svg>`;
  return (FACE_CACHE[key] = `<i class="face ${pictureClass(`data:image/svg+xml,${encodeURIComponent(svg)}`)}" aria-hidden="true"></i>`);
}

registerSystem({
  id: 'look', order: 1,
  init(s) { if (!s.person.look) s.person.look = randomLook(); },
  migrate(s) { if (!s.person.look) s.person.look = randomLook(); },
  heir(oldS, ns) { ns.person.look = Object.assign(randomLook(), { skin: oldS.person.look ? oldS.person.look.skin : 2 }); }
});
