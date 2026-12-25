/* ============================================================
   SECOND CHANCE - portraits drawn as SVG
   look = { skin: 0-5, hair: 0-7, style: 0-5 }. The player's look is
   saved. Family share the player's skin tone; everyone else gets a
   steady look from their id, so nothing extra is saved.
   ============================================================ */

const SKIN_TONES = ['#f6d7bd', '#eec09a', '#dba274', '#c98d64', '#9c6644', '#6f4630'];
const HAIR_COLORS = ['#201815', '#3a2519', '#6b4427', '#a8703a', '#d8b16a', '#a8432a', '#8a8a92', '#4a5fa8'];
const SHIRTS = ['#4a3f8f', '#2f7d5b', '#a34b1f', '#3e7cb1', '#c65b9b', '#8a5a10'];

function randomLook() {
  return { skin: rand(0, 5), hair: rand(0, 5), style: rand(0, 5) };
}
function hashId(id) {
  let h = 7;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
function lookFor(n) {
  const h = hashId(n.id + n.first);
  const family = ['mother', 'father', 'sibling', 'child'].includes(n.role);
  const mine = G && G.person.look;
  return { skin: family && mine ? mine.skin : h % 6, hair: (h >> 3) % 6, style: (h >> 6) % 6 };
}

function renderAvatar(look, age, seed) {
  const skin = SKIN_TONES[look.skin] || SKIN_TONES[2];
  const hair = age >= 65 ? '#d9d6d2' : age >= 52 ? '#9b948f' : HAIR_COLORS[look.hair] || HAIR_COLORS[1];
  const shirt = SHIRTS[(seed || look.style) % SHIRTS.length];
  const baby = age <= 2;
  const face = baby ? 'cx="29" cy="30" rx="14" ry="13"' : age < 13 ? 'cx="29" cy="29" rx="13" ry="13"' : 'cx="29" cy="28" rx="12" ry="14"';
  const styles = [
    `<path d="M16 26c0-10 5-16 13-16s13 6 13 16c-3-5-6-8-13-8s-10 3-13 8z" fill="${hair}"/>`,
    `<path d="M16 25c4-1 9-4 11-9 3 5 9 8 15 9-1-9-6-14-13-14s-12 5-13 14z" fill="${hair}"/>`,
    `<path d="M15 24c1-10 7-15 15-14 7 1 12 5 12 13-6 0-15-1-19-6-1 4-4 6-8 7z" fill="${hair}"/>`,
    `<circle cx="20" cy="16" r="7" fill="${hair}"/><circle cx="29" cy="12" r="8" fill="${hair}"/><circle cx="38" cy="16" r="7" fill="${hair}"/>`,
    `<path d="M17 23c1-8 5-11 12-11s11 3 12 11c-5-3-19-3-24 0z" fill="${hair}"/>`,
    `<path d="M15 26c0-11 6-16 14-16s14 5 14 16l-3-4c-7 1-15 0-20-5z" fill="${hair}"/>`
  ];
  const long = !baby && (look.style === 1 || look.style === 5);
  const back = long ? `<path d="M12 27c0-13 7-19 17-19s17 6 17 19v14H12z" fill="${hair}"/>` : '';
  const top = baby ? `<path d="M26 17c1-3 5-4 7-2-2 0-3 1-3 3z" fill="${hair}"/>` : styles[look.style] || styles[0];
  const lines = age >= 60 ? '<path d="M19 33q2 1 3 3M39 33q-2 1-3 3M23 21h12" stroke="rgba(0,0,0,.25)" fill="none"/>' : '';
  return `<svg viewBox="0 0 58 58" width="100%" height="100%" aria-hidden="true"><rect width="58" height="58" fill="#dfe7ee"/>${back}
    <path d="M8 58c2-13 11-17 21-17s19 4 21 17z" fill="${shirt}"/><rect x="24" y="35" width="10" height="10" rx="4" fill="${skin}"/>
    <ellipse ${face} fill="${skin}"/>${top}<circle cx="24.5" cy="29" r="1.5" fill="#221c1a"/><circle cx="33.5" cy="29" r="1.5" fill="#221c1a"/>
    <path d="M25 35c2 2 6 2 8 0" stroke="#7a3f2c" stroke-width="1.5" fill="none" stroke-linecap="round"/>${lines}</svg>`;
}

registerSystem({
  id: 'look', order: 1,
  init(s) { if (!s.person.look) s.person.look = randomLook(); },
  migrate(s) { if (!s.person.look) s.person.look = randomLook(); },
  heir(oldS, ns) { ns.person.look = Object.assign(randomLook(), { skin: oldS.person.look ? oldS.person.look.skin : 2 }); }
});
