/* ============================================================
   SECOND CHANCE - being known: accounts, followers, fame

   person.social = { accounts: { id: { followers, style, posts, last } },
     fame, earned, scandals, blue: burnt out by it, 0-100 }
   Six things to do a year, each once, across all accounts.
   fameOf(s) in hustles.js counts these followers too.
   ============================================================ */

// [name, icon, line, main stat, second stat, pays from, pay per 1,000 a year]
const PLATFORMS = {
  pixly: ['Pixly', '📸', 'Photographs of lunch, and of people looking away.', 'looks', 'creative', 10000, 1.6],
  loopz: ['Loopz', '🎞️', 'Eleven seconds. Then eleven more. Then it is dark outside.', 'creative', 'happiness', 25000, 1.1],
  chirrup: ['Chirrup', '🐦', 'Everybody shouting, briefly.', 'smarts', 'happiness', 10000, 0.8],
  vidora: ['Vidora', '📺', 'Forty minutes about a bridge. You watch all of it.', 'smarts', 'creative', 5000, 4.5],
  hearth: ['Hearthside', '🎙️', 'Just a voice, and a chair creaking.', 'smarts', 'karma', 3000, 5.5]
};
const POST_STYLES = { funny: ['Funny', 1.1, 'happiness'], food: ['Food', 1, 'creative'], clothes: ['Clothes', 1.05, 'looks'], fit: ['Getting fit', 0.95, 'fitness'], learn: ['Explaining things', 0.9, 'smarts'], music: ['Music', 1, 'creative'], crime: ['Old crimes', 1.15, 'crime'], kind: ['Kindness', 0.85, 'karma'] };
const POST_ACTS = {
  daily: ['Post every day', '🗓️', 'Even on the days when nothing happened. Those are most of them.', 1, 6], big: ['Make one good thing', '🎬', 'It takes all summer. It may be the one.', 2.4, 12], trend: ['Do what everybody is doing', '🕺', 'With the song. You know the song.', 1.5, 5],
  pair: ['Make something with somebody', '🤝', 'Their people meet your people.', 1.7, 4], live: ['Talk to them, live', '🔴', 'An hour. No second takes.', 1.2, 8], ad: ['Say something nice about a mattress', '💰', 'It is a perfectly good mattress.', -0.5, 2], quiet: ['Disappear for a while', '🌿', 'Leave it in a drawer.', -0.6, -45]
};
const socialOf = s => s.person.social;
function followersOf(s) { const a = socialOf(s); return a ? Object.values(a.accounts).reduce((t, x) => t + x.followers, 0) : 0; }
function fameNow(s) { return Math.round(clamp(Math.max(fameOf(s), sportFame(s), isRoyal(s) ? (reigning(s) ? 85 : royalOf(s).how === 'wed' || royalOf(s).ahead <= 2 ? 55 : 30) : 0, socialOf(s) ? socialOf(s).fame : 0), 0, 100)); }
function fameWord(v) { return v >= 85 ? 'Known everywhere' : v >= 65 ? 'Famous' : v >= 45 ? 'Known, by many' : v >= 25 ? 'Known, by some' : v >= 10 ? 'Somebody waved once' : 'Nobody in particular'; }
const count = n => n >= 1e6 ? `${Math.round(n / 1e5) / 10}M` : n >= 1e4 ? `${Math.round(n / 1000)}k` : Math.round(n).toLocaleString('en-US');

registerPopup('account_new', (s, id) => {
  const x = PLATFORMS[id];
  return x && { title: `Join ${x[0]}`, icon: x[1], text: `${x[2]} What will it be about?`, options: Object.entries(POST_STYLES).map(([k, p]) => ({ label: p[0], icon: { funny: '🤡', food: '🍝', clothes: '👗', fit: '🏋️', learn: '🧪', music: '🎸', crime: '🕵️', kind: '🌻' }[k], act: 'account_start', args: [id, k], locked: s.person.age < 13 ? 'From age 13.' : s.person.prison ? 'Not from in here.' : null })) };
});
registerAct('account_start', (s, id, k) => {
  const a = socialOf(s);
  if (!PLATFORMS[id] || !POST_STYLES[k] || a.accounts[id] || s.person.age < 13 || s.person.prison) return null;
  a.accounts[id] = { followers: rand(8, 40), style: k, posts: 0, last: s.person.age };
  return { ok: true, title: PLATFORMS[id][0], text: 'Your first follower was a shop that sells curtains. Your second was your aunt.' };
});
registerPopup('account', (s, id) => {
  const a = socialOf(s).accounts[id];
  const x = PLATFORMS[id];
  if (!a) return null;
  const left = 6 - (s.used.posts || 0);
  return { title: x[0], icon: x[1], text: `${count(a.followers)} followers. ${POST_STYLES[a.style][0]}. ${a.followers >= x[5] ? `It pays about ${fmtMoney(a.followers / 1000 * x[6])} a year.` : `It pays from ${count(x[5])}.`}`, options: Object.entries(POST_ACTS).map(([k, p]) => ({ label: p[0], icon: p[1], desc: p[2], act: 'post', args: [id, k], locked: s.person.prison ? 'Not from in here.' : left <= 0 ? 'Six things a year. Go outside.' : usedThisYear(s, `post_${id}_${k}`) ? 'Done this year.' : k === 'ad' && a.followers < 5000 ? 'The mattress people want 5,000 followers.' : null })).concat([{ label: 'Close the account', icon: '🚪', act: 'account_end', args: [id] }]) };
});
function postQuality(s, id) {
  const a = socialOf(s).accounts[id];
  const x = PLATFORMS[id];
  const st = s.person.stats;
  const k = POST_STYLES[a.style];
  return clamp((st[x[3]] * 0.45 + st[x[4]] * 0.2 + st[k[2]] * 0.35 - 30) / 3.4, 0, 20) * k[1];
}
registerAct('post', (s, id, k) => {
  const soc = socialOf(s);
  const a = soc.accounts[id];
  const p = POST_ACTS[k];
  if (!a || !p || s.person.prison || (s.used.posts || 0) >= 6 || usedThisYear(s, `post_${id}_${k}`) || (k === 'ad' && a.followers < 5000)) return null;
  markUsed(s, `post_${id}_${k}`);
  s.used.posts = (s.used.posts || 0) + 1;
  a.posts++; a.last = s.person.age;
  soc.blue = clamp(soc.blue + p[4], 0, 100);
  const q = postQuality(s, id) * (soc.blue > 70 ? 0.5 : 1);
  const before = a.followers;
  if (k === 'quiet') { adjust(s, { stress: -10, happiness: 3 }); a.followers = Math.round(a.followers * 0.96); return { ok: true, title: x0(id), text: 'You read a whole book. You looked up at the end, and it was evening, and nobody knew.', stay: true }; }
  if (k === 'ad') { const pay = Math.round(clamp(a.followers * 0.03, 250, 250000)); s.person.money += pay; soc.earned += pay; a.followers = Math.round(a.followers * 0.97); adjust(s, { karma: -2 }); return { ok: true, title: x0(id), text: `You said that it had changed your life. It is a mattress. ${fmtMoney(pay)}.`, stay: true }; }
  a.followers += Math.round((9 * q + a.followers * (0.006 + q * 0.0022)) * p[3] * (0.7 + Math.random() * 0.6));
  if (k === 'live') { adjust(s, { happiness: 2, stress: 3 }); }
  if (chance((k === 'big' ? 0.026 : k === 'trend' ? 0.013 : 0.004) * (0.4 + q / 12))) {
    a.followers = Math.round(a.followers * (1.8 + Math.random() * 4) + 2500);
    adjust(s, { happiness: 12, stress: 6 });
    log(s, `Something you made on ${x0(id)} went everywhere. ${count(a.followers)} people follow you now.`, 'milestone');
    return { ok: true, title: 'It went everywhere', text: 'By lunch it was in Portugal. By evening somebody had put your face on a cake.' };
  }
  const got = a.followers - before;
  return { ok: true, title: x0(id), text: `${got >= 0 ? '+' : ''}${count(got)} followers. ${pick({ daily: ['Somebody in Norway likes you, every single morning.', 'It was a photograph of a gate. People have views on the gate.'], big: ['It is the best thing you have made. A quiet number of people agree.', 'You watched it eleven times. So did eleven other people.'], trend: ['You did the song. Your knee did something else.', 'Your niece has asked you not to do the song.'], pair: ['You did not get on at all. It was wonderful to watch.', 'They brought a parrot. The parrot has its own followers now.'], live: ['A man asked what your curtains are made of. For an hour.', 'Forty people stayed until the end. You know some of their names.'] }[k])}`, stay: true };
});
const x0 = id => PLATFORMS[id][0];
registerAct('account_end', (s, id) => { const a = socialOf(s); if (!a.accounts[id]) return null; delete a.accounts[id]; adjust(s, { stress: -4 }); return { ok: true, text: 'It asked if you were sure. It asked again, with a sad face. You were sure.' }; });

registerSystem({
  id: 'fame', order: 57,
  init(s) { s.person.social = { accounts: {}, fame: 0, earned: 0, scandals: 0, blue: 0 }; },
  migrate(s) { s.person.social = Object.assign({ accounts: {}, fame: 0, earned: 0, scandals: 0, blue: 0 }, s.person.social || {}); },
  heir(oldS, ns) { ns.person.social = { accounts: {}, fame: Math.round(fameNow(oldS) * 0.25), earned: 0, scandals: 0, blue: 0 }; if (ns.person.social.fame >= 15) log(ns, `People look at you twice. Then they say: "Are you not ${oldS.person.first}'s...?"`, 'social'); },
  year(s) {
    const p = s.person;
    const a = p.social;
    let pay = 0;
    for (const [id, x] of Object.entries(a.accounts)) {
      if (x.last < p.age - 1) x.followers = Math.round(x.followers * 0.87);
      if (x.followers >= PLATFORMS[id][5] && !p.prison) pay += Math.round(x.followers / 1000 * PLATFORMS[id][6]);
    }
    if (pay) { p.money += Math.round(pay * 0.8); a.earned += pay; }
    a.pay = pay;
    a.blue = clamp(a.blue - 14, 0, 100);
    if (a.blue > 70) adjust(s, { stress: 6, happiness: -4 });
    const reach = followersOf(s);
    const now = reach >= 1000 ? clamp(10 + (Math.log10(reach) - 3) * 17.5, 0, 100) : 0;
    a.fame = Math.round(clamp(Math.max(now, a.fame - 5), 0, 100));
    const f = fameNow(s);
    if (f >= 45 && chance(0.3)) adjust(s, { stress: 3 });
    if (f >= 30 && s.eventQueue.length < 2 && chance(0.1 + f / 500)) { const pool = FAME_EVENTS.filter(e => f >= e.from && (!e.ok || e.ok(s)) && (s.eventHistory[e.id] === undefined || p.age - s.eventHistory[e.id] > 6)); if (pool.length) s.eventQueue.push(pick(pool).id); }
    if (p.crime.career && reach > 20000) addLawHeat(s, 4);
  }
});
FLOW_HOOKS.push(s => { const a = s.person.social; return a && a.pay ? [['Followers', Math.round(a.pay * 0.8)]] : []; });
const biggest = s => Object.entries(s.person.social.accounts).sort((a, b) => b[1].followers - a[1].followers)[0];
function loseFollowers(s, f) { for (const x of Object.values(s.person.social.accounts)) x.followers = Math.round(x.followers * (1 - f)); s.person.social.fame = clamp(Math.round(s.person.social.fame * (1 - f / 2)), 0, 100); }
function gainFollowers(s, f) { for (const x of Object.values(s.person.social.accounts)) x.followers = Math.round(x.followers * (1 + f)); s.person.social.fame = clamp(Math.round(s.person.social.fame + f * 12), 0, 100); }
const FE = (id, from, title, text, choices, ok) => ({ id: 'fame_' + id, milestone: true, minAge: 13, maxAge: 120, from, ok, title, text, choices: choices.map(([label, fx, line, more]) => ({ label, effect: s => { adjust(s, fx); return (more && more(s)) || line; } })) });
const FAME_EVENTS = [
  FE('taken', 30, 'Taken the wrong way', 'You wrote four words about soup. By the morning, eleven thousand people are angry, and one of them is a soup.', [['Say sorry', { karma: 1, stress: 5 }, 'You said sorry. Then people were angry about the comma.', s => { loseFollowers(s, 0.06); }], ['Write more about soup', { happiness: 4 }, 'It is a whole thing now. There are shirts.', s => { if (chance(0.5)) { gainFollowers(s, 0.25); return null; } loseFollowers(s, 0.15); s.person.social.scandals++; return 'You should have stopped at soup.'; }], ['Turn it off, and go for a swim', { stress: -5 }, 'When you came back they were angry about somebody else.', s => { loseFollowers(s, 0.03); }]]),
  FE('door', 45, 'Somebody at the gate', 'There is a man at the gate. He has brought you a painting of you. He has been there since Tuesday.', [['Go out, and thank him', { karma: 4, stress: 4 }, 'He cried. You cried. It is not a good painting. It is in the hall.'], ['Call the police', { stress: 3 }, 'They were kind to him. You kept the curtains shut for a month.'], ['Move', { stress: -3 }, 'It cost a great deal, and the new gate is much taller.', s => { payOrOwe(s.person, 12000); }]]),
  FE('old', 40, 'An old photograph', 'Somebody has found a photograph of you at nineteen. There is a hat, a goat, and very little else.', [['Post it yourself, larger', { happiness: 6 }, 'It is the most loved thing that you have ever put up. The goat has been found. The goat is well.', s => { gainFollowers(s, 0.18); }], ['Pay for it to go away', { stress: 5 }, 'It went away. Then it came back, with friends.', s => { payOrOwe(s.person, 9000); loseFollowers(s, 0.05); }]]),
  FE('fake', 35, 'Another you', 'There is another you. The other you is selling vitamins. The other you is doing very well.', [['Tell everybody', { stress: 3 }, 'Half of them said that you were the fake one.'], ['Buy the vitamins', { happiness: 5, health: 1 }, 'They are quite good.']]),
  FE('stream', 40, 'For something real', 'A children\'s ward needs a machine. Somebody has asked whether you would talk for twenty-four hours.', [['All twenty-four', { karma: 12, stress: 8, happiness: 8 }, 'At hour nineteen you sang. They reached the number at hour twenty, and nobody went home.', s => { gainFollowers(s, 0.12); }], ['Send money instead', { karma: 5 }, 'They sent a photograph of a corner of the machine. It has your name on it, very small.', s => { payOrOwe(s.person, Math.max(500, s.person.money * 0.03)); }], ['Say that you are busy', { karma: -6 }, 'You were not busy.']]),
  FE('leak', 45, 'Somebody talked', 'It is in the paper. It is true. Only four people knew.', [['Find out who', { stress: 9 }, 'It was the hairdresser.'], ['Say that it is true', { happiness: 5, karma: 3 }, 'There was one very loud day, and then it was over, and you had nothing left to hide.', s => { gainFollowers(s, 0.05); }], ['Say that it is not', { karma: -4 }, 'There were photographs.', s => { if (chance(0.5)) return 'They believed you. You nearly believed you.'; s.person.social.scandals++; loseFollowers(s, 0.2); return null; }]]),
  FE('burn', 30, 'The red light', 'The light is on. You are meant to be speaking. There is nothing there. There are nine thousand people looking at nothing there.', [['Tell them that', { stress: -10, happiness: 5 }, 'You said it. "There is nothing there today." Nine thousand people said: "Same."', s => { s.person.social.blue = 10; gainFollowers(s, 0.08); }], ['Do the soup thing', { stress: 8, happiness: -5 }, 'They laughed. You watched yourself make them laugh.']], s => s.person.social.blue > 40),
  FE('film', 60, 'The film of you', 'They would like to make a film about you. Somebody very tall will be playing you.', [['Yes', { happiness: 10 }, 'You die at the end. You asked about that. They said that it tested well.', s => { s.person.money += 180000; s.person.social.fame = clamp(s.person.social.fame + 8, 0, 100); }], ['Only if you play yourself', { happiness: 6, creative: 3 }, '"Unconvincing," said the papers.', s => { s.person.money += 90000; }], ['No', { karma: 2 }, 'They made it anyway, and called you Barry.']]),
  FE('street', 50, 'You cannot buy bread', 'You went out for bread. It took two hours. You have signed a cast, a dog and a baby.', [['Stay until the last one', { karma: 5, stress: 4 }, 'The last one was a boy who did not want anything signed. He wanted to know if you were all right.', s => { gainFollowers(s, 0.04); }], ['Send somebody else for bread', { stress: -4, happiness: -3 }, 'It was the wrong bread. It is always the wrong bread now.']]),
  FE('feud', 40, 'Another famous person', 'Somebody with more teeth than you has said that you are "over".', [['Answer, in rhyme', { happiness: 4, creative: 1 }, 'It rhymed. People have learned it. There is a dance.', s => { if (statCheck(s.person.stats.creative, 55, 'creative')) { gainFollowers(s, 0.3); return null; } loseFollowers(s, 0.08); return 'It nearly rhymed.'; }], ['Send flowers', { karma: 3 }, 'You are friends now. You have the same dentist.'], ['Agree', { happiness: 3, stress: -4 }, '"Yes," you wrote, "it has been lovely." They have never loved you more.', s => { gainFollowers(s, 0.12); }]])
];
for (const e of FAME_EVENTS) { EVENTS.push(e); EVENTS_BY_ID[e.id] = e; }

function renderFame() {
  const a = G.person.social;
  const f = fameNow(G);
  return `<div class="card"><h2>Being known</h2><div class="person-top"><b>${fameWord(f)}</b><span>${f} / 100</span></div><span class="meter" style="display:block;margin:6px 0 10px"><i style="width:${f}%;--c:var(--gold)"></i></span><div class="trio"><div><small>Followers</small><b>${count(followersOf(G))}</b></div><div><small>Last year</small><b class="gain">${shortMoney(a.pay || 0)}</b></div><div><small>Tired of it</small><b class="${a.blue > 60 ? 'debt' : ''}">${Math.round(a.blue)}%</b></div></div></div>
    <div class="card"><h2>Accounts</h2>${Object.entries(PLATFORMS).map(([id, x]) => { const c = a.accounts[id]; return `<button class="asset" ${c ? actAttr('popup_open', 'account', id) : actAttr('popup_open', 'account_new', id)}>${px(x[1], 'lg')}<span class="asset-name"><b>${x[0]}</b><small>${c ? `${POST_STYLES[c.style][0]}. ${c.posts} posts.` : x[2]}</small></span><span class="asset-price"><b>${c ? count(c.followers) : 'Join'}</b>${c ? '<small>followers</small>' : ''}</span></button>`; }).join('')}<p class="small muted" style="margin:8px 0 0">${Math.max(0, 6 - (G.used.posts || 0))} of 6 things left to do this year. Stop for a year, and people drift away.</p></div>`;
}
registerTab({ id: 'fame', label: 'Fame', order: 45, show: s => s.person.age >= 13, render: () => renderFame() });
