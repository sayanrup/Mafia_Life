/* ============================================================
   SECOND CHANCE - acting and music, in depth

   Music (hustle "music"): h.mus = { label: null | { name, cut, reach,
     left, owe }, offers, out: [{ id, type, name, grade, streams, video,
     feat, age, tail }], sound }
     Singles, EPs and albums that chart from quiet to diamond, guests,
     videos, concerts by the size of the room, labels or independent.
   Acting (hustle "actor"): h.act = { xp: { genre: 0-100 }, credits:
     [{ title, role, genre, place, age, result, seen }] }
     Four boards (films, series, stage, small parts), genres you get
     known for, the size of the part, pay by the episode.
   Both get one moment a year of their own. Projects, auditions and
   prizes stay in js/projects.js.
   ============================================================ */

const hustleHas = (s, id, h) => { const x = hustleOf(s, id); return x && !x.paused && !s.person.prison ? x : null; };
const starBlock = (s, h, k) => (s.person.prison ? 'You are inside.' : h.paused ? 'On hold.' : h.burnout >= 95 ? 'You are burnt out. Rest first.' : k && usedThisYear(s, `hu_${h.id}_${k}`) ? 'Done this year.' : null);

/* ---------------- Music: the sound ---------------- */

const SOUNDS = {
  pop: ['Synth pop', 'Indie pop', 'Dance pop', 'Bedroom pop'], rock: ['Alternative rock', 'Punk', 'Hard rock', 'Grunge'], rap: ['Boom bap', 'Trap', 'Conscious rap', 'Lo-fi'], electronic: ['House', 'Drum and bass', 'Techno', 'Ambient'], folk: ['Indie folk', 'Chamber folk', 'Folk rock', 'Murder ballads'], country: ['Outlaw country', 'Country pop', 'Bluegrass', 'Americana']
};
const RECORDS = { single: ['A single', '💿', 'Three minutes. It has taken nine months.', 900, 1, 0], ep: ['An EP', '📼', 'Five songs. One of them is the good one.', 5000, 1.5, 3], album: ['An album', '🎸', 'Your album is made under Your own.', 0, 2.6, 6] };
const GRADES = [['Quiet', 'Your mother has it. Your mother has two.'], ['Passed around', 'Somebody played it in a kitchen, and somebody else asked what it was.'], ['On the radio', 'You heard it in a taxi. You did not say anything. You tipped far too much.'], ['Silver', 'It came in a frame. The frame is worth more than you were paid.'], ['Gold', 'Children who were not born when you wrote it know the second verse.'], ['Platinum', 'You cannot go into a shop. It is always on in the shop.'], ['Diamond', 'They will play it when you are gone. They will play it when everybody is gone.']];
const GRADE_AT = [0, 24, 40, 55, 68, 80, 92];
const GRADE_STREAMS = [3000, 50000, 400000, 3000000, 16000000, 80000000, 400000000];
const GUESTS = [['Somebody from down the road', '🧑', 'He owns a trumpet.', 500, 3], ['A name that people nearly know', '🎤', 'She will be on time. She will leave early.', 12000, 8], ['Somebody enormous', '🌟', 'Eleven people come first, to look at the room.', 250000, 17]];
const SONG_NAMES = ['Half Past You', 'Rain on the Good Coat', 'Everybody Go Home', 'Blue Kitchen', 'I Kept the Key', 'Not Tonight, Margaret', 'Slow Lift', 'Two Trains', 'The Neighbour\'s Radio', 'Something About August', 'Call Me When It Snows', 'Paper Moon Hotel', 'Loud and Sorry', 'Left My Heart in the Van', 'Tell the Dog', 'Nine Lives', 'Salt', 'Wrong Wedding', 'Hold the Lift', 'Sunday Shoes'];
const LABELS = ['Universal Music', 'Sony Music', 'Warner Records', 'Island Records', 'Domino', 'Sub Pop', 'XL Recordings', 'Ninja Tune', 'Atlantic Records', 'Columbia Records', 'Rough Trade', '4AD'];
const VIDEOS = { cheap: ['On a telephone', '📱', 'You, a field, a borrowed horse.', 600, 0.15], proper: ['With a director', '🎬', 'He would like you to be a wolf.', 30000, 0.45], huge: ['A small war', '🎆', 'Forty dancers, a ship, and a real wolf.', 400000, 1.1] };
// [name, icon, how many it holds, ticket, fans needed, stage needed, line, good, bad]
const ROOMS = {
  sofa: ['A living room', '🛋️', 40, 12, 0, 0, 'You can see all of their faces. All of them.', 'You played one of them twice, because a child asked.', 'The cat got the attention.'], club: ['A club', '🍸', 400, 22, 600, 22, 'It is hot, and something is dripping.', 'They sang it back at you. You stopped singing, to listen.', 'A man at the bar talked all through the slow one.'],
  hall: ['A concert hall', '🎻', 2400, 48, 30000, 38, 'Red velvet. You are told not to jump on it.', 'You jumped on it.', 'You could hear every cough. You could hear one man\'s watch.'], festival: ['The top of a festival', '🎪', 45000, 24, 400000, 50, 'It is getting dark. Somebody has a flag with your face on it.', 'All the lights came on in their hands. It looked like a town.', 'It rained, sideways, for the whole of it. They stayed. You will never forget that they stayed.'],
  arena: ['An arena', '🏟️', 17000, 95, 1200000, 58, 'You come up out of the floor. Mind your head.', 'They had to put the lights on to make them go home.', 'The floor stopped half way. You did the first song from the waist up.'], stadium: ['A stadium', '🌃', 70000, 130, 9000000, 70, 'From the back, you are the size of a grain of rice.', 'For a moment nobody was singing and nobody was speaking, seventy thousand of them, and it was the best sound of all.', 'The sound arrived at the back a second late. They clapped in two halves.']
};

function ensureMus(s, h) {
  h.mus = Object.assign({ label: null, offers: [], out: [], sound: null }, h.mus || {});
  const l = SOUNDS[h.choices.genre] || SOUNDS.pop;
  if (!l.includes(h.mus.sound)) h.mus.sound = l[0];
  return h.mus;
}
// One sound a year is what everybody wants.
const hotSound = s => { const l = Object.values(SOUNDS).flat(); return l[hashId(`${s.year}sound`) % l.length]; };
function recordScore(s, h, type, guest) {
  const m = ensureMus(s, h);
  return h.skills.writing * 0.33 + h.skills.studio * 0.3 + h.skills.stage * 0.1 + h.rep * 0.14 + (guest ? guest[4] : 0) + (m.sound === hotSound(s) ? 9 : 0) + (m.label ? 5 : 0) + RECORDS[type][5];
}
function putOut(s, h, type, name, score, guest) {
  const m = ensureMus(s, h);
  let g = 0; GRADE_AT.forEach((v, i) => { if (score >= v) g = i; });
  // Nobody hears a masterpiece by a stranger, or hardly anybody.
  const known = clamp(0.12 + Math.log10(1 + h.crowd) / 6.2, 0.12, 1.15);
  g = Math.min(g, h.crowd < 1000 ? 2 : h.crowd < 20000 ? 3 : h.crowd < 200000 ? 4 : h.crowd < 2000000 ? 5 : 6);
  const streams = Math.round(GRADE_STREAMS[g] * rand(65, 150) / 100 * known * RECORDS[type][4] * (m.label ? m.label.reach : 1));
  const mine = Math.round(streams * 0.0014 * (m.label ? 1 - m.label.cut : 1));
  const r = { id: uid('s'), type, name, grade: g, streams, video: null, feat: guest ? guest[0] : null, age: s.person.age, tail: Math.round(mine * 0.35), pushed: false };
  m.out.push(r); if (m.out.length > 40) m.out.shift();
  s.person.money += mine; h.earned += mine;
  const grew = Math.round(streams * 0.0006 * (0.7 + Math.random() * 0.6));
  h.crowd += grew;
  h.rep = clamp(h.rep + [-2, 0, 1, 1, 2, 4, 7][g], 0, 100);
  if (m.label) m.label.owe = false;
  if (g >= 3) log(s, `"${name}" went ${GRADES[g][0].toLowerCase()}.`, 'milestone'); else log(s, `You put out "${name}".`, 'career');
  return { r, mine, grew };
}
const songNames = (s, h) => { const used = ensureMus(s, h).out.map(x => x.name); const free = SONG_NAMES.filter(n => !used.includes(n)); const l = free.length >= 4 ? free : SONG_NAMES.map(n => `${n}, Part Two`); const k = hashId(`${s.person.age}${h.years}`) % l.length; return [0, 1, 2, 3].map(i => l[(k + i * 5) % l.length]).filter((n, i, a) => a.indexOf(n) === i); };
registerPopup('mus_new', (s, type) => { const h = hustleOf(s, 'music'); const x = RECORDS[type]; if (!h || !x || type === 'album') return null; const m = ensureMus(s, h); return { title: x[0], icon: x[1], text: `${x[2]} ${m.label ? `${m.label.name} pays for it, and keeps ${Math.round(m.label.cut * 100)}%.` : 'You pay for it, and keep all of it.'}`, html: kvRow('Your sound', m.sound) + kvRow('What they want this year', hotSound(s)) + '<div style="height:8px"></div>', options: songNames(s, h).map(n => ({ label: n, icon: '🎵', desc: '', act: 'popup_open', args: ['mus_guest', type, n], locked: starBlock(s, h, type) || (!m.label && s.person.money < x[3] ? `Needs ${fmtMoney(x[3])}.` : null) })) }; });
registerPopup('mus_guest', (s, type, name) => { const h = hustleOf(s, 'music'); if (!h) return null; const cost = ensureMus(s, h).label ? 0 : RECORDS[type][3]; return { title: `"${name}"`, icon: '🎙️', text: 'Is anybody else on it?', options: [{ label: 'Only you', icon: '🎤', act: 'mus_out', args: [type, name, -1] }].concat(GUESTS.map((g, i) => ({ label: g[0], icon: g[1], desc: g[2], fx: [[fmtMoney(g[3]), 'cost'], ['Better known']], act: 'mus_out', args: [type, name, i], locked: s.person.money < g[3] + cost ? `Needs ${fmtMoney(g[3] + cost)}.` : null }))) }; });
registerAct('mus_out', (s, type, name, gi) => {
  const h = hustleHas(s, 'music');
  const x = RECORDS[type];
  if (!h || !x || type === 'album' || starBlock(s, h, type)) return null;
  const m = ensureMus(s, h);
  const guest = GUESTS[gi] || null;
  const cost = (m.label ? 0 : x[3]) + (guest ? guest[3] : 0);
  if (s.person.money < cost) return null;
  markUsed(s, `hu_music_${type}`);
  s.person.money -= cost;
  h.burnout = clamp(h.burnout + 8, 0, 100);
  for (const k of ['writing', 'studio']) h.skills[k] = clamp(h.skills[k] + practice(h.skills[k], 2), 0, 100);
  const { r, mine, grew } = putOut(s, h, type, String(name).slice(0, 40), recordScore(s, h, type, guest) + rand(-15, 15), guest);
  adjust(s, { happiness: [-3, 1, 5, 8, 12, 16, 22][r.grade] });
  return { ok: r.grade > 0, title: `"${r.name}": ${GRADES[r.grade][0].toLowerCase()}`, text: `${GRADES[r.grade][1]} ${count(r.streams)} plays, ${fmtMoney(mine)} for you, +${count(grew)} fans.` };
});
registerPopup('mus_video', s => { const h = hustleOf(s, 'music'); if (!h) return null; const l = ensureMus(s, h).out.filter(r => !r.video && s.person.age - r.age < 3).slice(-5).reverse(); return { title: 'A video, for which one?', icon: '🎬', text: l.length ? 'It has to be a new one.' : 'There is nothing new to film.', options: l.map(r => ({ label: `"${r.name}"`, icon: '🎵', desc: `${GRADES[r.grade][0]}, ${count(r.streams)} plays.`, act: 'popup_open', args: ['mus_video2', r.id], locked: starBlock(s, h, 'video') })) }; });
registerPopup('mus_video2', (s, rid) => { const h = hustleOf(s, 'music'); const r = h && ensureMus(s, h).out.find(x => x.id === rid); return r && { title: `"${r.name}"`, icon: '🎬', options: Object.entries(VIDEOS).map(([k, v]) => ({ label: v[0], icon: v[1], desc: v[2], fx: [[fmtMoney(v[3]), 'cost'], [`About +${Math.round(v[4] * 100)}% plays`]], act: 'mus_video', args: [rid, k], locked: starBlock(s, h, 'video') || (s.person.money < v[3] ? `Needs ${fmtMoney(v[3])}.` : null) })) }; });
registerAct('mus_video', (s, rid, k) => {
  const h = hustleHas(s, 'music');
  const v = VIDEOS[k];
  const r = h && ensureMus(s, h).out.find(x => x.id === rid);
  if (!r || !v || r.video || s.person.age - r.age >= 3 || starBlock(s, h, 'video') || s.person.money < v[3]) return null;
  markUsed(s, 'hu_music_video'); s.person.money -= v[3]; r.video = k;
  const more = Math.round(r.streams * v[4] * rand(50, 150) / 100);
  return addPlays(s, h, r, more, { cheap: 'The horse is the best thing in it. Everybody says so. The horse has an agent now.', proper: 'You were a wolf. You were quite a good wolf.', huge: 'The ship sank, on the last day, with the lights on. It is the best part.' }[k]);
});
function addPlays(s, h, r, more, line) {
  const m = h.mus;
  r.streams += more;
  const mine = Math.round(more * 0.0014 * (m.label ? 1 - m.label.cut : 1));
  s.person.money += mine; h.earned += mine; r.tail += Math.round(mine * 0.3); h.crowd += Math.round(more * 0.0005);
  // Enough new plays move it up a colour.
  while (r.grade < 6 && r.streams > GRADE_STREAMS[r.grade + 1] * 0.8) { r.grade++; if (r.grade >= 3) log(s, `"${r.name}" went ${GRADES[r.grade][0].toLowerCase()}.`, 'milestone'); }
  return { ok: true, title: `"${r.name}"`, text: `${line} +${count(more)} plays, ${fmtMoney(mine)} for you.`, stay: true };
}
registerAct('mus_push', s => {
  const h = hustleHas(s, 'music');
  if (!h || starBlock(s, h, 'mpush') || !followersOf(s)) return null;
  const r = ensureMus(s, h).out.slice(-1)[0];
  if (!r || s.person.age - r.age > 2) return null;
  markUsed(s, 'hu_music_mpush');
  return addPlays(s, h, r, Math.round(Math.min(r.streams * 0.5 + 2000, followersOf(s) * 2.2) * rand(60, 140) / 100), 'You hummed it, into a telephone, in a lift. They made it into a dance.');
});
registerPopup('mus_live', s => { const h = hustleOf(s, 'music'); if (!h) return null; const left = 3 - (s.used.musLive || 0); return { title: 'Play live', icon: '🎤', text: `${Math.max(0, left)} of 3 left this year. A room has to be full, more or less.`, options: Object.entries(ROOMS).map(([k, r]) => ({ label: r[0], icon: r[1], desc: r[6], fx: [[`${count(r[2])} people`], [`About ${shortMoney(roomPay(h, r, 0.8))}`]], act: 'mus_live', args: [k], locked: liveBlock(s, h, k) })) }; });
const roomPay = (h, r, fill) => Math.round(r[2] * fill * r[3] * 0.2 / 10) * 10;
const roomFill = (h, r) => clamp(0.35 + h.crowd / Math.max(1, r[4] * 5) * 0.5, 0.35, 1);
function liveBlock(s, h, k) { const r = ROOMS[k]; return starBlock(s, h, 'live_' + k) || ((s.used.musLive || 0) >= 3 ? 'Three a year. You have one throat.' : h.crowd < r[4] ? `Needs ${count(r[4])} fans.` : h.skills.stage < r[5] ? `Needs Stage of ${r[5]}. Yours is ${Math.round(h.skills.stage)}.` : null); }
registerAct('mus_live', (s, k) => {
  const h = hustleHas(s, 'music');
  const r = ROOMS[k];
  if (!h || !r || liveBlock(s, h, k)) return null;
  markUsed(s, 'hu_music_live_' + k); s.used.musLive = (s.used.musLive || 0) + 1;
  const good = chance(clamp(0.45 + (h.skills.stage - r[5]) / 110, 0.3, 0.94));
  const fill = clamp(roomFill(h, r) * rand(85, 115) / 100, 0.2, 1);
  const pay = roomPay(h, r, fill);
  s.person.money += pay; h.earned += pay;
  h.burnout = clamp(h.burnout + 9, 0, 100);
  h.skills.stage = clamp(h.skills.stage + practice(h.skills.stage, 2), 0, 100);
  h.rep = clamp(h.rep + (good ? 1 : -2), 0, 100);
  const grew = Math.round(r[2] * fill * (good ? 0.12 : 0.02)); h.crowd += grew;
  adjust(s, { happiness: good ? 7 : -2, stress: 3 });
  if (k === 'stadium' && good && !h.mus.stadium) { h.mus.stadium = true; log(s, 'You filled a stadium. You looked for the back of it, and could not find it.', 'milestone'); }
  return { ok: good, title: `${r[0]}, ${Math.round(fill * 100)}% full`, text: `${good ? r[7] : r[8]} ${fmtMoney(pay)}, +${count(grew)} fans.` };
});

/* ---------------- Music: labels ---------------- */

function labelOffers(s, h) {
  const m = ensureMus(s, h);
  if (m.label || h.crowd < 1500 && h.rep < 50) { m.offers = []; return; }
  const l = LABELS.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  m.offers = l.map((name, i) => ({ name, cut: [0.45, 0.58, 0.7][i] + rand(-4, 4) / 100, reach: [1.45, 1.9, 2.5][i], pay: Math.round((3000 + Math.pow(h.crowd, 0.82) * [1.2, 2.2, 4][i]) / 500) * 500, years: [2, 3, 5][i] }));
}
registerPopup('mus_label', s => {
  const h = hustleOf(s, 'music');
  if (!h) return null;
  const m = ensureMus(s, h);
  if (m.label) { const out = Math.round(20000 + Math.pow(h.crowd, 0.82) * 2); return { title: m.label.name, icon: '🏢', text: `They keep ${Math.round(m.label.cut * 100)}%. Everything of yours travels ${m.label.reach} times as far.`, html: kvRow('Years left', m.label.left) + kvRow('A record this year', m.label.owe ? 'They are waiting' : 'Done') + '<div style="height:8px"></div>', options: [{ label: 'Buy yourself out', icon: '🚪', desc: 'There is a clause. There is always a clause.', fx: [[fmtMoney(out), 'cost']], act: 'mus_leave', args: [out], locked: s.person.money < out ? `Needs ${fmtMoney(out)}.` : null }] }; }
  return { title: 'On your own', icon: '🏢', text: m.offers.length ? 'You keep all of it, and carry all of it up the stairs. Three of them have rung.' : 'You keep all of it. Nobody has rung yet. They will, when about fifteen hundred people know your name.', options: m.offers.map((o, i) => ({ label: o.name, icon: '✍️', desc: `${o.years} years. A record every year.`, fx: [[`${fmtMoney(o.pay)} now`], [`They keep ${Math.round(o.cut * 100)}%`, 'cost'], [`Reach x${o.reach}`]], act: 'mus_sign', args: [i], locked: starBlock(s, h, 'sign') })), close: m.offers.length ? 'Stay on your own' : 'Close' };
});
registerAct('mus_sign', (s, i) => { const h = hustleHas(s, 'music'); const m = h && ensureMus(s, h); const o = m && m.offers[i]; if (!o || m.label || starBlock(s, h, 'sign')) return null; markUsed(s, 'hu_music_sign'); m.label = { name: o.name, cut: o.cut, reach: o.reach, left: o.years, owe: true }; m.offers = []; s.person.money += o.pay; h.earned += o.pay; log(s, `You signed with ${o.name}, for ${o.years} years.`, 'milestone'); return { ok: true, title: o.name, text: `${fmtMoney(o.pay)}, a pen, and a plant. You read page nine. You are fairly sure that you read page nine.` }; });
registerAct('mus_leave', s => { const h = hustleOf(s, 'music'); const m = h && ensureMus(s, h); if (!m || !m.label) return null; const out = Math.round(20000 + Math.pow(h.crowd, 0.82) * 2); if (s.person.money < out) return null; s.person.money -= out; const n = m.label.name; m.label = null; log(s, `You bought yourself out of ${n}.`, 'career'); return { ok: true, title: 'Your own again', text: 'You carried the plant out with you.' }; });
registerPopup('mus_sound', s => { const h = hustleOf(s, 'music'); if (!h) return null; const m = ensureMus(s, h); return { title: 'Change your sound', icon: '🎹', text: `This year everybody wants ${hotSound(s).toLowerCase()}. Next year they will want something else.`, options: (SOUNDS[h.choices.genre] || SOUNDS.pop).map(x => ({ label: x, icon: '🎵', act: 'mus_sound', args: [x], locked: m.sound === x ? 'This is you now.' : starBlock(s, h, 'sound') })).concat(Object.keys(SOUNDS).filter(k => k !== h.choices.genre).map(k => ({ label: `Start again, in ${k === 'rap' ? 'hip-hop' : k}`, icon: '🔁', desc: 'A tenth of them will not follow you.', act: 'mus_sound', args: [SOUNDS[k][0]], locked: starBlock(s, h, 'sound') }))) }; });
registerAct('mus_sound', (s, x) => { const h = hustleHas(s, 'music'); if (!h || starBlock(s, h, 'sound')) return null; const g = Object.keys(SOUNDS).find(k => SOUNDS[k].includes(x)); if (!g) return null; markUsed(s, 'hu_music_sound'); const m = ensureMus(s, h); if (g !== h.choices.genre) { h.choices.genre = g; h.crowd = Math.round(h.crowd * 0.9); } m.sound = x; return { ok: true, title: x, text: 'You bought a different jacket. That is most of it.', stay: true }; });
registerPopup('mus_all', s => { const h = hustleOf(s, 'music'); if (!h) return null; const l = ensureMus(s, h).out.slice().reverse(); return { title: 'Everything you put out', icon: '💿', html: l.map(r => kvRow(`"${esc(r.name)}"<br><span class="muted small">${RECORDS[r.type][0].replace(/^An? /, '')}, age ${r.age}${r.video ? ', with a video' : ''}${r.feat ? ', with a guest' : ''}</span>`, `${GRADES[r.grade][0]}<br><span class="muted small">${count(r.streams)}</span>`)).join('') || '<p class="muted">Nothing yet.</p>' }; });
function renderRecords(h) {
  const m = ensureMus(G, h);
  const last = m.out.slice(-1)[0];
  const best = m.out.slice().sort((a, b) => b.grade - a.grade || b.streams - a.streams)[0];
  return `${kvRow('Your sound', m.sound)}${kvRow('This year they want', hotSound(G))}${kvRow('Label', m.label ? `${m.label.name}, ${m.label.left} year${m.label.left > 1 ? 's' : ''}` : 'Your own')}${best ? kvRow('Your biggest', `"${esc(best.name)}", ${GRADES[best.grade][0].toLowerCase()}`) : ''}<div class="opts" style="margin-top:10px">${
    optionButton({ label: 'Put out a single', icon: '💿', desc: RECORDS.single[2], fx: m.label ? [] : [[fmtMoney(RECORDS.single[3]), 'cost']], act: 'popup_open', args: ['mus_new', 'single'], locked: starBlock(G, h, 'single') }) + optionButton({ label: 'Put out an EP', icon: '📼', desc: RECORDS.ep[2], fx: m.label ? [] : [[fmtMoney(RECORDS.ep[3]), 'cost']], act: 'popup_open', args: ['mus_new', 'ep'], locked: starBlock(G, h, 'ep') || (h.skills.studio < 22 ? 'Needs Studio of 22.' : null) })
    + optionButton({ label: 'Make a video', icon: '🎬', desc: 'For something new.', act: 'popup_open', args: ['mus_video'], locked: starBlock(G, h, 'video') || (m.out.some(r => !r.video && G.person.age - r.age < 3) ? null : 'There is nothing new to film.') }) + optionButton({ label: 'Tell your followers', icon: '📣', desc: last ? `About "${esc(last.name)}".` : 'About the last one.', act: 'mus_push', args: [], locked: starBlock(G, h, 'mpush') || (!followersOf(G) ? 'You have no followers (Work, Fame).' : !last || G.person.age - last.age > 2 ? 'There is nothing new.' : null) })
    + optionButton({ label: 'Play live', icon: '🎤', desc: 'From a living room to a stadium.', act: 'popup_open', args: ['mus_live'], locked: starBlock(G, h) }) + optionButton({ label: m.label ? `Your label: ${m.label.name}` : `Labels${m.offers.length ? `: ${m.offers.length} have rung` : ''}`, icon: '🏢', desc: m.label ? (m.label.owe ? 'They are waiting for a record.' : 'They are pleased, for now.') : 'Or keep all of it.', act: 'popup_open', args: ['mus_label'] })
    + optionButton({ label: 'Change your sound', icon: '🎹', act: 'popup_open', args: ['mus_sound'], locked: starBlock(G, h, 'sound') }) + optionButton({ label: `Everything you put out: ${m.out.length}`, icon: '📚', act: 'popup_open', args: ['mus_all'] })}</div>`;
}

/* ---------------- Acting: four boards ---------------- */

const GENRES = { drama: ['Drama', '🎭'], comedy: ['Comedy', '🤡'], action: ['Action', '💥'], thriller: ['Thriller', '🔦'], scifi: ['Science fiction', '🚀'], romance: ['Romance', '💌'] };
const PARTS = { extra: ['In the background', -9, 0.5], support: ['A supporting part', 0, 1], guest: ['A guest part', -3, 0.8], lead: ['The lead', 10, 1.7] };
const PLACES = ['the United States', 'the United Kingdom', 'India', 'South Korea', 'France', 'Nigeria', 'Spain', 'Japan', 'Italy', 'Ireland', 'Mexico', 'Australia'];
const CASTING = { film: ['Films', '🎬'], tv: ['Series', '📺'], stage: ['Stage and voice', '🎭'], small: ['Small parts', '📋'] };
const BOARD_OF = { film: 'film', indie: 'film', epic: 'film', series: 'tv', soap: 'tv', mini: 'tv', play: 'stage', musical: 'stage', badger: 'stage', ad: 'small', guest: 'small', crowd: 'small' };
HIRED.actor.kinds.push(['indie', '🎥', 'A small film', 'There is no money. There is a van, and a beautiful idea.', 1, 0.55, 1.1, ['craft', 'creative']], ['epic', '🏰', 'An enormous film', 'You will be on a green box, looking at a tennis ball. The tennis ball is a dragon.', 1, 2.2, 2.4, ['camera', 'fitness']], ['mini', '🎞️', 'Six episodes, and then it is over', 'Everybody dies. You find out when.', 1, 1.3, 1.5, ['craft', 'camera']],
  ['musical', '💃', 'A musical', 'Eight times a week, and in the second act you fly.', 2, 0.95, 0.9, ['voice', 'fitness'], true], ['crowd', '👥', 'In a crowd', 'You are a Roman. You are also, later, a different Roman.', 1, 0.35, 0.25, ['looks', 'happiness']]);

function ensureStage(h) { h.act = Object.assign({ xp: {}, credits: [] }, h.act || {}); for (const k of Object.keys(GENRES)) h.act.xp[k] = h.act.xp[k] || 0; return h.act; }
// Two from each board. The size of the part and the kind of story change the odds and the pay.
function actorBoard(s, h) {
  const a = ensureStage(h);
  const d = HUSTLES_BY_ID.actor;
  const t = hustleTier(d, h);
  const used = h.jobs.concat(h.works).map(j => j.title || j.name);
  h.open = [];
  for (const b of Object.keys(CASTING)) {
    const kinds = HIRED.actor.kinds.filter(k => BOARD_OF[k[0]] === b).sort(() => Math.random() - 0.5).slice(0, 2);
    kinds.forEach((k, i) => {
      const diff = clamp(b === 'small' ? Math.min(1, t) : k[0] === 'epic' ? Math.max(1, t + pick([0, 1])) : t + pick([-1, 0, 0, 1]), 0, 3);
      const part = b === 'small' ? (k[0] === 'guest' ? 'guest' : 'extra') : i === 0 || chance(0.35) ? 'support' : 'lead';
      const genre = pick(Object.keys(GENRES));
      let title = projTitle('actor'); for (let g = 0; g < 6 && used.includes(title); g++) title = projTitle('actor'); used.push(title);
      const eps = b === 'tv' ? rand(4, 12) : 0;
      const pay = Math.round(DIFF_PAY[diff] * k[5] * PARTS[part][2] * (1 + a.xp[genre] / 220) * rand(82, 125) / 100 / 100) * 100;
      const gd = pick(['male', 'female']);
      h.open.push({ id: uid('o'), kind: k[0], title, diff, need: k[7].map((q, j) => [q, clamp(DIFF_NEED[diff] + PARTS[part][1] + (h.skills[q] === undefined ? 14 : 0) + rand(-7, 8) - j * 3, 5, 94)]), pay: Math.max(200, pay), years: k[4], board: b, part, genre, place: pick(PLACES), eps, star: `${firstNameFor(gd)} ${pick(LAST_NAMES)}` });
    });
  }
  h.tries = 0; h.yes = [];
}
{
  const plain = refreshOpenings;
  refreshOpenings = function (s, h) { if (h.id === 'actor') actorBoard(s, h); else plain(s, h); };
  const odds = openOdds;
  openOdds = function (s, h, o) { return h.id === 'actor' && o.genre ? Math.round(clamp(odds(s, h, o) + ensureStage(h).xp[o.genre] / 5, 4, 95)) : odds(s, h, o); };
  const board = POPUPS.openings;
  POPUPS.openings = function (s, id, tab) {
    const h = hustleOf(s, id);
    if (id !== 'actor' || !h) return board(s, id);
    ensureProjects(h); if (!h.open.length || !h.open[0].board) actorBoard(s, h);
    const b = CASTING[tab] ? tab : 'film';
    const left = TRIES - h.tries;
    return { title: 'Who is casting', icon: '🎭', text: `You can go for ${left > 0 ? left : 'no'} more this year.`, html: `<div class="career-tabs in-pop">${Object.entries(CASTING).map(([k, x]) => `<button class="chip ${k === b ? 'on' : ''}" ${actAttr('popup_open', 'openings', id, k)}>${x[0].replace('Stage and voice', 'Stage')}</button>`).join('')}</div>`, options: h.open.filter(o => o.board === b).map(o => {
      const k = kindOf(h, o.kind); const v = openOdds(s, h, o);
      return { label: `"${o.title}"`, icon: k[1], desc: `${k[2]}, ${GENRES[o.genre][0].toLowerCase()}, from ${o.place}. ${k[3]} With ${o.star}.`, fx: [[PARTS[o.part][0]], [o.eps ? `${fmtMoney(Math.round(o.pay / o.eps))} an episode, ${o.eps} of them${o.years > 1 ? `, ${o.years} years` : ''}` : `${fmtMoney(o.pay)}${o.years > 1 ? ` a year, ${o.years} years` : ''}`], ...o.need.map(([q, n]) => [`${needLabel(HUSTLES_BY_ID.actor, q)} ${n} (${haveOf(s, h, q)})`, haveOf(s, h, q) < n ? 'down' : '']), [oddsLabel(v), v < 50 ? 'down' : '']], act: 'open_try', args: [id, o.id], locked: h.paused ? 'On hold.' : o.tried ? 'You went for this one.' : left <= 0 ? 'Three a year is all you have time for.' : null };
    }) };
  };
  // What the part was is remembered until it is a credit.
  const tryIt = ACTS.open_try;
  ACTS.open_try = function (s, id, oid) { const h = hustleOf(s, id); const o = h && (h.open || []).find(x => x.id === oid); const n = h ? (h.yes || []).length : 0; const res = tryIt(s, id, oid); if (id === 'actor' && o && h.yes.length > n) Object.assign(h.yes[h.yes.length - 1], { part: o.part, genre: o.genre, place: o.place, eps: o.eps }); return res; };
  const take = ACTS.hired_take;
  ACTS.hired_take = function (s, id, i) { const h = hustleOf(s, id); const o = h && (h.yes || [])[i]; const n = h ? h.jobs.length : 0; const res = take(s, id, i); if (id === 'actor' && o && h.jobs.length > n) Object.assign(h.jobs[h.jobs.length - 1], { part: o.part, genre: o.genre, place: o.place, eps: o.eps }); return res; };
  const settle = settleJobs;
  settleJobs = function (s, h) {
    if (h.id !== 'actor') return settle(s, h);
    const a = ensureStage(h);
    const on = h.jobs.slice();
    const res = settle(s, h);
    for (const j of on) {
      if (!j.genre) continue;
      a.xp[j.genre] = clamp(a.xp[j.genre] + { extra: 3, guest: 5, support: 8, lead: 13 }[j.part || 'support'], 0, 100);
      if (h.jobs.includes(j)) continue;
      const w = h.works.slice().reverse().find(x => x.name === j.title);
      const more = h.yes.find(y => y.title === j.title); if (more) Object.assign(more, { part: j.part, genre: j.genre, place: j.place, eps: j.eps });
      const seen = w ? Math.round([4e4, 6e5, 5e6, 4e7][j.diff] * { flop: 0.2, fine: 1, hit: 3, smash: 9 }[w.result] * rand(60, 150) / 100) : 0;
      a.credits.push({ title: j.title, part: j.part, genre: j.genre, place: j.place, kind: j.kind, season: j.season, age: s.person.age, result: w ? w.result : 'fine', seen });
      if (a.credits.length > 40) a.credits.shift();
    }
    return res;
  };
  // An album made under "Your own" charts with the rest.
  const release = releaseWork;
  releaseWork = function (s, h, d) {
    const w = h.work;
    const res = release(s, h, d);
    if (h.id === 'music' && w && !h.work) { const m = ensureMus(s, h); const x = putOut(s, h, 'album', w.name, recordScore(s, h, 'album', null) * 0.55 + w.quality * 0.5 + rand(-10, 10), null); res.text += ` ${GRADES[x.r.grade][0]}: ${count(x.r.streams)} plays.`; if (m.label) m.label.owe = false; }
    return res;
  };
}
registerPopup('act_credits', s => { const h = hustleOf(s, 'actor'); if (!h) return null; const l = ensureStage(h).credits.slice().reverse(); return { title: 'What you have been in', icon: '🎞️', html: l.map(c => kvRow(`"${esc(c.title)}"${c.season > 1 ? `, season ${c.season}` : ''}<br><span class="muted small">${PARTS[c.part][0]}, ${GENRES[c.genre][0].toLowerCase()}, age ${c.age}</span>`, `${{ flop: 'Flop', fine: 'Fine', hit: 'Hit', smash: 'Sensation' }[c.result]}<br><span class="muted small">${count(c.seen)} saw it</span>`)).join('') || '<p class="muted">Nothing yet. Your mother has kept the programme from the school play.</p>' }; });
registerPopup('act_genre', s => { const h = hustleOf(s, 'actor'); if (!h) return null; const a = ensureStage(h); return { title: 'Become somebody', icon: '🪞', text: 'A season of learning one kind of story. They remember who is good at what.', options: Object.entries(GENRES).map(([k, g]) => ({ label: g[0], icon: g[1], desc: { drama: 'Cry on the left side only.', comedy: 'Fall down the stairs, and mean it.', action: 'Six weeks with a man called Bruno.', thriller: 'Look at a door.', scifi: 'Say "the core is unstable" to a wall.', romance: 'Look at the same wall, differently.' }[k], fx: [[`Known for it ${Math.round(a.xp[k])}`]], act: 'act_genre', args: [k], locked: starBlock(s, h, 'genre') })) }; });
registerAct('act_genre', (s, k) => { const h = hustleHas(s, 'actor'); if (!h || !GENRES[k] || starBlock(s, h, 'genre')) return null; markUsed(s, 'hu_actor_genre'); const a = ensureStage(h); a.xp[k] = clamp(a.xp[k] + 12, 0, 100); h.skills.craft = clamp(h.skills.craft + practice(h.skills.craft, 4), 0, 100); if (k === 'action') adjust(s, { fitness: 3 }); return { ok: true, title: GENRES[k][0], text: { drama: 'You cried in a supermarket, for practice. A man gave you his handkerchief, and a leek.', comedy: 'You fell down eleven flights. The last one was an accident, and the best.', action: 'Bruno says that you are "not hopeless". Bruno has never said that before.', thriller: 'You looked at the door for a month. It opened.', scifi: 'The core is unstable. You have never meant anything so much.', romance: 'The wall has not rung.' }[k], stay: true }; });
registerAct('act_press', s => {
  const h = hustleHas(s, 'actor');
  if (!h || starBlock(s, h, 'press') || !h.jobs.length) return null;
  markUsed(s, 'hu_actor_press');
  const j = h.jobs.slice().sort((a, b) => b.diff - a.diff)[0];
  const good = statCheck(s.person.stats.looks * 0.5 + h.skills.camera * 0.5 + 8, 48);
  const grew = Math.round(crowdSize(HUSTLES_BY_ID.actor) * [0.01, 0.04, 0.15, 0.6][j.diff] * (good ? 1 : 0.3) * rand(70, 140) / 100);
  h.crowd += grew; h.burnout = clamp(h.burnout + 7, 0, 100); if (good) j.q = clamp(j.q + 4, 0, 100);
  return { ok: good, title: `"${j.title}"`, text: `${good ? 'Forty rooms, forty people, the same question. In room thirty-one you gave a different answer, and it was in every paper.' : 'You told them the ending.'} +${count(grew)} followers.` };
});
function renderActing(h) {
  const a = ensureStage(h);
  const top = Object.entries(a.xp).sort((x, y) => y[1] - x[1])[0];
  return `${kvRow('Known for', top[1] ? GENRES[top[0]][0] : 'Nothing yet')}${Object.entries(GENRES).filter(([k]) => a.xp[k] > 0).map(([k, g]) => statBar(g[0], a.xp[k])).join('')}<div class="opts" style="margin-top:10px">${optionButton({ label: 'Become somebody', icon: '🪞', desc: 'Get good at one kind of story.', act: 'popup_open', args: ['act_genre'], locked: starBlock(G, h, 'genre') })}${optionButton({ label: 'Go and talk about it', icon: '📣', desc: h.jobs.length ? `Forty rooms, about "${esc(h.jobs[0].title)}".` : 'Forty rooms, the same question.', act: 'act_press', args: [], locked: starBlock(G, h, 'press') || (h.jobs.length ? null : 'You are not in anything.') })}${optionButton({ label: `What you have been in: ${a.credits.length}`, icon: '🎞️', act: 'popup_open', args: ['act_credits'] })}</div>`;
}

/* ---------------- One moment a year ---------------- */

// [text, [reply, stat or skill or null, fx, good, bad] x3]
const STAR_MOMENTS = {
  actor: [
    ['The director would like you to jump. Off that. There is somebody who does it for you, but he would like it to be you.', ['Jump', 'fitness', { crowd: 9, rep: 6, camera: 5 }, 'It is in the trailer. It is the whole of the trailer.', 'You did jump. You have a plate in your wrist, and it hums near airports.'], ['Let the other one jump', null, { burnout: -6 }, 'He did it perfectly. From behind, he is you, but better.', ''], ['Ask for more money first', 'smarts', { money: 9000 }, 'They paid. It was lower than it looked, too.', 'They have rung somebody who will do it for nothing.']],
    ['The other lead has not said good morning to you for nineteen days.', ['Say it first', 'karma', { rep: 5, craft: 4, happiness: 4 }, 'They had thought that you did not like them. You both had to sit down.', 'They looked at you as if you were weather.'], ['Use it', 'craft', { craft: 9, rep: 3 }, 'You can see it on the screen. You can nearly smell it.', 'It turned out to be a comedy.'], ['Tell a newspaper', 'looks', { crowd: 14, rep: -8 }, 'It was on the front, above the war.', 'They told a different newspaper.']],
    ['You have forgotten the line. There are nine hundred people, and a chicken.', ['Say another line', 'craft', { craft: 7, rep: 4 }, 'It was better. They have kept it.', 'It was from another play.'], ['Talk to the chicken', 'happiness', { crowd: 10, rep: 5 }, 'It got the best notice of the evening. The chicken.', 'The chicken left.'], ['Wait', 'camera', { camera: 7 }, 'Forty seconds. "Extraordinary stillness," said the paper.', 'Forty seconds. Somebody\'s father said "Is that it?"']],
    ['They would like you to lose three stone. Or put on four. They are not sure yet.', ['Do it', 'fitness', { rep: 8, crowd: 6, health: -7 }, 'Your own dog barked at you. You were nominated for it.', 'They were sure, in the end. It was the other one.'], ['Wear a cushion', 'smarts', { craft: 4, burnout: -3 }, 'Nobody has ever noticed the cushion.', 'It moved, in the love scene.'], ['"No"', null, { karma: 3, burnout: -5 }, 'It was very quiet, and then a make-up lady clapped.', '']],
    ['A film from when you were starting has been found. You have a moustache in it, and nothing else.', ['Laugh about it, first', 'looks', { crowd: 13, happiness: 4 }, 'You wore the moustache to the interview. They love you more now.', 'You laughed. They had meant a different film.'], ['Buy it', 'smarts', { money: -20000, rep: 3 }, 'It is in a box, in a bank, with the moustache.', 'You bought one of them. There are nine.'], ['Say nothing', null, { rep: -3 }, 'It was forgotten by Thursday, except by your aunt.', '']],
    ['They have written you out. You find this out on page sixty, from a tree falling.', ['Die so well that they are sorry', 'craft', { rep: 10, crowd: 8 }, 'It took eleven minutes. They have brought back your twin.', 'It took eleven minutes. They used one.'], ['Take the writer to lunch', 'looks', { rep: 4, crowd: 4 }, 'The tree missed.', 'He had the lobster, and then he had the tree fall twice.'], ['Go early, and sleep', null, { burnout: -14, happiness: 3 }, 'You slept until June.', '']],
    ['A very great director, who is ninety, would like you for nothing, in a field, in the winter.', ['Go', 'happiness', { craft: 12, rep: 9, burnout: 8 }, 'He said one thing to you in five weeks. You think about it every day.', 'He slept through most of it. So did the film.'], ['Send your regrets', null, { burnout: -3 }, 'It was his last one. You saw it, by yourself, in the afternoon.', ''], ['Go, but be paid', 'smarts', { money: 14000, rep: 3 }, 'He paid you himself, in coins, and winked.', 'He laughed until they had to fetch somebody.']],
    ['Somebody has your face, in an advert for gravy. It is not you. It moves like you.', ['Go to court', 'smarts', { money: 30000, rep: 5 }, 'The gravy lost. You are a case that students read about.', 'The gravy had better lawyers.'], ['Do a better advert, for the other gravy', 'looks', { money: 22000, crowd: 8, rep: -4 }, 'It is a very good advert. It is now a very big gravy.', 'People think that both of them are fake.'], ['Leave it', null, { stress: 4 }, 'You sometimes see yourself, at dinner time, being so happy.', '']]
  ],
  music: [
    ['They have asked for a shorter one. "Without the sad part," they said. It is all the sad part.', ['Take out the sad part', 'studio', { crowd: 12, rep: -4 }, 'It is a minute and nine seconds long, and it is everywhere.', 'It is nine seconds long.'], ['Make it sadder', 'writing', { rep: 10, writing: 6 }, 'A man wrote to say that he had stopped the car.', 'Nobody has stopped a car.'], ['Say that it is finished', null, { karma: 2, burnout: -4 }, 'It went out as it was. That is how you like to remember it.', '']],
    ['The drummer has met somebody. She plays the tambourine. She has some ideas.', ['Let her play', 'karma', { studio: 5, happiness: 4 }, 'They were good ideas. They were annoyingly good ideas.', 'There is a great deal of tambourine on this one.'], ['Talk to the drummer', 'looks', { rep: 4, burnout: -5 }, 'He had been hoping that somebody would.', 'You need a drummer.'], ['Get a machine', 'smarts', { studio: 8, burnout: -4 }, 'It is never late. It does not make you laugh, either.', 'It played the same wedding song for nine hours.']],
    ['Somebody says that your best one is their one, from 1974. You listen to it. Oh.', ['Give them half', 'karma', { karma: 7, rep: 6, money: -12000 }, 'She is eighty. She cried. You wrote the next one together.', 'She would like the other half.'], ['Go to court, with a piano', 'smarts', { rep: 5, crowd: 6 }, 'You played both. "It is a chord," said the judge. "One cannot own a chord."', 'You played both. The whole court sang along to hers.'], ['Pretend not to have heard it', null, { stress: 6, rep: -4 }, 'You hear it everywhere now.', '']],
    ['It is an hour before. You have opened your mouth, and what came out was a small click.', ['Whisper it', 'stage', { stage: 8, rep: 6 }, 'Nobody made a sound for ninety minutes. It is the one that they all say they were at.', 'You could hear a man eating crisps.'], ['Let them sing it', 'happiness', { crowd: 11, happiness: 6 }, 'They knew all of it. They knew the one that you had forgotten.', 'They knew one of them.'], ['Send them home', null, { rep: -6, burnout: -10 }, 'You wrote to every one of them. It took a week. They have kept the letters.', '']],
    ['A president would like you to play at his birthday. You looked him up. You wish that you had not.', ['No', null, { karma: 9, rep: 6 }, 'It cost you a great deal. You have never mentioned how much, except now.', ''], ['Yes, and give it away', 'karma', { karma: 3, rep: -3, crowd: 4 }, 'There is a school now, with a roof. You do not know how to feel about it.', 'Nobody asked where the money went. They had the photograph.'], ['Yes', 'crime', { money: 90000, karma: -10, rep: -9 }, 'He danced. That was the worst of it. He was quite good.', 'There was a photograph. You are holding the cake.']],
    ['You have written a song about somebody. They have worked out that it is them.', ['Say sorry', 'karma', { karma: 5, happiness: 5 }, '"It is the best thing that anybody ever said about me," they said. "Even the part about the teeth."', 'They hung up in the key of the chorus.'], ['Write another one', 'writing', { writing: 9, crowd: 8 }, 'It is worse, and better, and number four.', 'They have written one about you.'], ['Say that it is about a dog', 'crime', { happiness: 3 }, 'You have had to get a dog.', 'They have told the newspaper that they are not a dog.']],
    ['Somebody large would like to use it, to sell cars.', ['Take the money', null, { money: 60000, rep: -6, crowd: 5 }, 'You hear it, and you see a car, going round a mountain. You always will now.', ''], ['No', 'happiness', { rep: 8, happiness: 3 }, 'They got somebody who sounds like you. It is rather good.', 'They got somebody who sounds like you. Everybody thinks that it is you.'], ['Yes, if they give one away every week', 'smarts', { money: 25000, rep: 7, karma: 4 }, 'A nurse in Leeds has one. She sends you photographs of it, clean.', 'They thought that you were joking, and then you thought so as well.']],
    ['The bus has broken down, in the snow, in a town with one lamp. There are nine people, and an accordion.', ['Play for the town', 'stage', { stage: 6, happiness: 9, burnout: -8 }, 'They opened the school. There was soup. An old man played the accordion as if he was angry with it.', 'They have asked, very kindly, if you could stop.'], ['Write something', 'writing', { writing: 9, rep: 3 }, 'You can hear the snow in it.', 'It is called "Bus". It is about the bus.'], ['Push', 'fitness', { fitness: 3, burnout: 4 }, 'It moved! Then you all had to run after it.', 'You have pushed a bus into a lake.']]
  ]
};
const momentOf = (s, h) => STAR_MOMENTS[h.id][hashId(`${h.id}${s.person.age}${s.person.first}`) % STAR_MOMENTS[h.id].length];
registerPopup('star_moment', (s, id) => { const h = hustleOf(s, id); if (!h || !STAR_MOMENTS[id]) return null; const m = momentOf(s, h); return { title: id === 'music' ? 'Something has come up' : 'On the set', icon: id === 'music' ? '🎸' : '🎬', text: m[0], options: m.slice(1).map((r, i) => ({ label: r[0], icon: '', fx: r[1] ? [[needLabel(HUSTLES_BY_ID[id], r[1]).replace('Crime', 'Nerve')]] : [], act: 'star_moment', args: [id, i], locked: starBlock(s, h, 'moment') || (r[2].money < 0 && s.person.money < -r[2].money ? `Needs ${fmtMoney(-r[2].money)}.` : null) })), close: 'Later' }; });
registerAct('star_moment', (s, id, i) => {
  const h = hustleHas(s, id);
  if (!h || !STAR_MOMENTS[id] || starBlock(s, h, 'moment')) return null;
  const r = momentOf(s, h)[i + 1];
  if (!r || (r[2].money < 0 && s.person.money < -r[2].money)) return null;
  markUsed(s, `hu_${id}_moment`);
  const d = HUSTLES_BY_ID[id];
  const v = h.skills[r[1]] !== undefined ? h.skills[r[1]] + 10 : r[1] ? s.person.stats[r[1]] + 8 : 0;
  const good = !r[1] || statCheck(v, 48);
  const fx = good ? r[2] : Object.fromEntries(Object.entries(r[2]).filter(([k, q]) => (k === 'burnout' ? q > 0 : q < 0)).concat([['rep', -2]]));
  const out = applyHustleFx(s, h, d, fx, good);
  const text = good || !r[4] ? r[3] : r[4];
  log(s, text, 'career');
  return { ok: good, title: r[0], text: `${text}${out.length ? ` ${out.join('. ')}.` : ''}` };
});
const momentButton = h => (STAR_MOMENTS[h.id] ? optionButton({ label: h.id === 'music' ? 'Something has come up' : 'A moment on the set', icon: '✨', desc: usedThisYear(G, `hu_${h.id}_moment`) ? '' : `${momentOf(G, h)[0].slice(0, 74).replace(/\s\S*$/, '')}...`, act: 'popup_open', args: ['star_moment', h.id], locked: starBlock(G, h, 'moment') }) : '');
// The extra page of a hustle's card.
const HUSTLE_PAGES = { music: ['Records', renderRecords], actor: ['Roles', renderActing] };

registerSystem({
  id: 'stardom', order: 51.5,
  year(s) {
    const h = hustleOf(s, 'music');
    if (!h) return;
    const m = ensureMus(s, h);
    let in_ = 0;
    for (const r of m.out) { in_ += r.tail; r.tail = r.tail < 40 ? 0 : Math.round(r.tail * 0.72); }
    if (in_ > 0) { s.person.money += in_; h.earned += in_; log(s, `Your old songs earned ${fmtMoney(in_)}.`, 'money'); }
    if (m.label && !h.paused) {
      if (m.label.owe) { h.rep = clamp(h.rep - 8, 0, 100); log(s, `${m.label.name} are waiting for a record.`, 'career'); }
      m.label.owe = true; m.label.left--;
      if (m.label.left <= 0) { log(s, `Your contract with ${m.label.name} is over. You own yourself again.`, 'career'); m.label = null; }
    }
    if (!h.paused) labelOffers(s, h);
  }
});
