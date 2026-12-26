/* ============================================================
   SECOND CHANCE - shell helpers
   Icons, autoplay, toasts, celebrations,
   save slots and the journal. Loaded before ui.js.
   ============================================================ */

/* ---------------- Icons ----------------
   Line drawings with a soft tint, from js/icons.js. The game's data names
   them by emoji; the emoji itself is never shown. Each is a mask in one
   shared style sheet: thousands of <svg><use> copies filled the memory. */

const plainMark = ch => String(ch).replace(/\uFE0F/g, '');
// What a drawing is about gives it its colour.
const ICON_TONES = [
  ['green', /banknote|coins|trending-up|piggy|receipt|credit|leaf|sprout|tree|clover|salad|circle-check|chart|tractor|wheat|trees/], ['rose', /^heart|gem|church|flower|milk|baby|cake|party|cookie/], ['blue', /book|graduation|library|school|laptop|brain|pencil|pen|notebook|microscope|flask|telescope|waves|ship|sail|plane|fish|cloud|globe|snow|smartphone|message|mail/],
  ['amber', /star|crown|trophy|medal|award|sun|sparkle|zap|house|key|lightbulb|bell|beer|lamp|citrus|croissant|coffee|utensils|soup|cooking|pizza|sandwich|egg|carrot/], ['violet', /palette|music|mic|guitar|drama|clapper|film|gamepad|joystick|moon|disc|image|camera|venetian|wand|piano|drum|video|tv/], ['red', /flame|siren|swords|heart-crack|trending-down|thermometer|lock|link-2|cross|stethoscope|pill|hospital|bandage|circle-alert|mail-warning|badge/]
];
const TONE_CACHE = {};
function iconTone(name) { if (TONE_CACHE[name] === undefined) { const t = ICON_TONES.find(x => x[1].test(name)); TONE_CACHE[name] = /heart-crack|heart-pulse/.test(name) ? 'red' : t ? t[0] : 'plain'; } return TONE_CACHE[name]; }
function iconSheet() {
  if (document.getElementById('icon-sheet')) return;
  const el = document.createElement('style');
  el.id = 'icon-sheet';
  el.textContent = Object.entries(ICON_ART).map(([n, art]) => `.i-${n}{--i:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#000" fill-opacity=".16" stroke="#000" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`)}")}`).join('\n');
  document.head.appendChild(el);
}
// By drawing name, in the colour of the text around it.
const glyph = (name, cls) => `<i class="px i-${name} ${cls || ''}" aria-hidden="true"></i>`;
function px(ch, cls) {
  if (!ch) return '';
  const name = ICON_NAME[plainMark(ch)] || (ICON_ART[ch] ? ch : 'sparkles');
  return `<i class="px i-${name} t-${iconTone(name)} ${cls || ''}" aria-hidden="true"></i>`;
}

// First match wins. Used for options, story lines and popup titles.
const ICON_WORDS = [
  [/\bborn\b|baby|adopt|pregnan/i, '👶'], [/died|funeral|passed away|grave/i, '🕯️'], [/graduat|degree|college|university|diploma/i, '🎓'],
  [/\bexam|report card|homework|grade|\bstudy|revise|library/i, '📚'], [/\bbook|novel|read\b|write|journal|memoir/i, '📖'], [/school|teacher|class/i, '🏫'],
  [/married|marry|wedding|propos|engaged/i, '💍'], [/divorce|broke up|break up|heartbr/i, '💔'], [/\bdate|love|kiss|crush|romantic|partner/i, '❤️'],
  [/hug|smile|laugh/i, '🤗'], [/gift|present\b/i, '🎁'], [/talk|chat|call\b|speak|ask (them|about)/i, '💬'], [/argu|fight|insult|punch/i, '💥'],
  [/tax|pension|salary|a year\b.*\$/i, '🧾'], [/mortgage|loan|bank|credit|savings|interest/i, '🏦'], [/rent|tenant|landlord|lease/i, '🔑'],
  [/property|house|home|flat|villa|cottage|move out/i, '🏠'], [/build|builder|renovat|kitchen|bathroom/i, '🔨'], [/land|garden|farm|plant/i, '🌱'],
  [/shares|stock market|invest|compan|takeover/i, '📈'], [/stock up|supplies|shelves|shop|sale\b/i, '🛒'], [/business|opened|customers/i, '🏢'],
  [/promot|raise\b/i, '⭐'], [/fired|laid off|dismissed|resign|quit/i, '📦'], [/interview|job|work|boss|career|hired|retire/i, '💼'],
  [/prison|jail|arrest|police|court|judge|lawyer|guilty/i, '⚖️'], [/crime|steal|stole|rob|gang|heat|smuggl|mischief|prank|shoplift/i, '🕶️'],
  [/doctor|hospital|ill\b|illness|medic|health|check-?up|surgery|treat/i, '🩺'], [/therap|meditat|calm|mind|yoga/i, '🧘'], [/sleep|rest\b|nap/i, '😴'],
  [/gym|exercise|run\b|fitness|weights|train\b|swim|climb/i, '💪'], [/sport|football|team|match/i, '⚽'], [/paint|art\b|draw|gallery|design/i, '🎨'],
  [/music|song|guitar|band|piano|sing|gig/i, '🎵'], [/film|movie|actor|theatre|stage/i, '🎬'], [/game|video/i, '🎮'], [/cook|bake|food|meal|dinner|restaurant|eat/i, '🍲'],
  [/drink|bar\b|party|club\b|night out/i, '🎉'], [/holiday|travel|trip|vacation|abroad|flight|plane/i, '✈️'], [/car\b|drive|driving|van\b/i, '🚗'], [/dog|cat\b|pet\b/i, '🐾'],
  [/clean|chore|tidy|laundry|dishes/i, '🧹'], [/volunteer|charity|donat|kind|help/i, '🤝'], [/friend/i, '🧑‍🤝‍🧑'], [/hair|style|clothes|dress|skin/i, '💇'],
  [/debt|bill|owe/i, '💸'], [/money|cash|\$|paid|pay\b|win\b|won\b/i, '💵'], [/goal|dream|win/i, '🏆'], [/birthday|turned \d|you are now a/i, '🎂']
];
const TAG_ICONS = { milestone: '⭐', death: '🕯️', crime: '🕶️', love: '❤️', money: '💵', social: '💬', family: '👪', health: '🩺', career: '💼', school: '🎓', event: '✨', info: '🍃' };
function iconFor(text, fallback) {
  const t = String(text || '').replace(/<[^>]+>/g, '');
  const hit = ICON_WORDS.find(w => w[0].test(t));
  return hit ? hit[1] : fallback || '🍃';
}

/* ---------------- Toasts and celebrations ---------------- */

function toast(text) {
  const old = document.getElementById('toast');
  if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="toast" class="toast" role="status">${px('💾')} ${esc(text)}</div>`);
  setTimeout(() => { const t = document.getElementById('toast'); if (t) t.remove(); }, 1500);
}

// A card and confetti when something big happened. It never blocks a tap.
let SEEN = { life: null, count: 0 };
function celebrateNew() {
  const life = G.person.first + G.person.last + G.person.birthYear;
  const fresh = SEEN.life === life && G.log.length > SEEN.count ? G.log.slice(SEEN.count) : [];
  SEEN = { life, count: G.log.length };
  const big = fresh.filter(e => e.tag === 'milestone' && !/went under|collapsed|broke up|^You are now a/.test(e.text)).pop();
  if (!big || document.getElementById('party')) return;
  sound('big');
  const colors = ['#e8b34a', '#6fb58f', '#7fa8d8', '#d98a9d', '#a68fd0'];
  const bits = Array.from({ length: 26 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colors[i % 5]};animation-delay:${(Math.random() * 0.5).toFixed(2)}s"></i>`).join('');
  document.body.insertAdjacentHTML('beforeend', `<div id="party" class="party" aria-hidden="true">${bits}<div class="party-card">${px(iconFor(big.text, '⭐'), 'xl')}<b>${esc(big.text)}</b></div></div>`);
  setTimeout(() => { const t = document.getElementById('party'); if (t) t.remove(); }, 2600);
}

/* ---------------- Autoplay: age up until something needs you ---------------- */

let AUTO = null;
function stopAuto() { if (AUTO) { clearInterval(AUTO); AUTO = null; } }
function uiAutoplay() {
  if (AUTO) { stopAuto(); render(); return; }
  AUTO = setInterval(() => {
    if (!G || !G.person.alive || G.pendingEvent || G.banner || POPUP || TAB === 'crime') { stopAuto(); if (G) render(); return; }
    uiAgeUp();
  }, 1100);
  render();
}

/* ---------------- Save slots and the journal ---------------- */

const slotKey = n => `secondchance_slot_${n}`;
function readSlot(n) {
  try { return JSON.parse(localStorage.getItem(slotKey(n)) || 'null'); } catch (e) { return null; }
}
registerPopup('saves', () => ({
  title: 'Save and load', icon: '💾', text: 'Your life saves itself after every press. Slots keep a copy you can come back to.',
  options: [1, 2, 3].flatMap(n => {
    const d = readSlot(n);
    const who = d && d.person ? `${esc(d.person.first)} ${esc(d.person.last)}, ${d.person.age}` : null;
    return [{ label: `Save to slot ${n}`, icon: '💾', desc: who ? `Replaces ${who}.` : 'Empty.', act: 'slot_save', args: [n] }]
      .concat(who ? [{ label: `Load ${who}`, icon: '📂', desc: 'Your current life is replaced.', act: 'slot_load', args: [n] }] : []);
  })
}));
registerAct('slot_save', (s, n) => {
  try { localStorage.setItem(slotKey(n), JSON.stringify(s)); } catch (e) { return { ok: false, text: 'This device has no room left for another save.', stay: true }; }
  return { ok: true, title: `Slot ${n}`, text: `Saved ${s.person.first} at ${s.person.age}.`, stay: true };
});
registerAct('slot_load', (s, n) => {
  const d = readSlot(n);
  if (!d || !d.person) return null;
  G = migrate(d);
  TAB = 'life';
  return null;
});
registerPopup('journal', s => ({
  title: 'Your journal', icon: '📖', text: 'Write anything. Nothing here changes the game.',
  html: `<textarea id="journal-text" rows="9" maxlength="6000" placeholder="Dear me...">${esc(s.journal || '')}</textarea>`,
  options: [{ label: 'Save', icon: '✅', act: 'journal_save' }]
}));
registerAct('journal_save', s => {
  const el = document.getElementById('journal-text');
  s.journal = el ? el.value.slice(0, 6000) : s.journal;
  return null;
});
registerSystem({
  id: 'journal', order: 2,
  init(s) { s.journal = s.journal || ''; },
  migrate(s) { s.journal = s.journal || ''; }
});
