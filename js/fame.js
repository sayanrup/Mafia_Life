/* ============================================================
   SECOND CHANCE - being known: accounts, followers, fame

   person.social = { accounts: { id: { followers, style, posts, last } },
     fame, earned, scandals, blue: burnt out by it, 0-100 }
   SOCIAL_ACTS is one list for all accounts, each once a year. The names are
   real services; nothing here is from them. The adult site is 18+ and never
   described.
   fameOf(s) in hustles.js counts these followers too.
   ============================================================ */

// [name, icon, line, main stat, second stat, pays from, pay per 1,000 a year]
const PLATFORMS = {
  pixly: ['Instagram', '📸', 'Photographs of lunch, and of people looking away.', 'looks', 'creative', 10000, 22],
  loopz: ['TikTok', '🎞️', 'Eleven seconds. Then eleven more. Then it is dark outside.', 'creative', 'happiness', 25000, 12],
  chirrup: ['X', '🐦', 'Everybody shouting, briefly.', 'smarts', 'happiness', 10000, 8],
  vidora: ['YouTube', '📺', 'Forty minutes about a bridge. You watch all of it.', 'smarts', 'creative', 5000, 55],
  hearth: ['Spotify podcast', '🎙️', 'Just a voice, and a chair creaking.', 'smarts', 'karma', 3000, 65],
  twitch: ['Twitch', '🎮', 'You play. They watch. Somebody types "hello" in Portuguese.', 'happiness', 'smarts', 4000, 45],
  fans: ['OnlyFans', '🔞', 'People pay, every month. Adults only, on both sides.', 'looks', 'happiness', 50, 5200]
};
// How fast each one grows, against the others. Subscribers who pay are few.
const PLATFORM_PACE = { fans: 0.05, twitch: 0.8 };
const PLATFORM_AGE = { fans: 18 };
const POST_STYLES = { funny: ['Funny', 1.1, 'happiness'], food: ['Food', 1, 'creative'], clothes: ['Clothes', 1.05, 'looks'], fit: ['Getting fit', 0.95, 'fitness'], learn: ['Explaining things', 0.9, 'smarts'], music: ['Music', 1, 'creative'], crime: ['Old crimes', 1.15, 'crime'], kind: ['Kindness', 0.85, 'karma'] };
// One list for everything: [label, icon, line, which accounts it helps, how much, how tiring, from age]
const SOCIAL_ACTS = {
  regular: ['Post regularly', '🗓️', 'On all of them. Even on the days when nothing happened.', 'all', 1.1, 7], photos: ['Post photographs', '📷', 'The light was good. You were standing in it.', ['pixly', 'fans'], 2, 4], reels: ['Make short videos', '🎞️', 'Eleven seconds, and nine hours.', ['loopz', 'pixly', 'vidora'], 1.8, 7],
  trend: ['Do what everybody is doing', '🕺', 'You know the song.', ['loopz', 'pixly'], 1.5, 4], thread: ['Say what you think', '💬', 'In nine parts.', ['chirrup'], 2.6, 6], video: ['Make one good, long video', '🎬', 'It takes all summer. It may be the one.', ['vidora'], 2.6, 11],
  podcast: ['Record a podcast', '🎙️', 'Two chairs, and a plant.', ['hearth', 'vidora'], 2.3, 8], stream: ['Stream for a whole weekend', '🎮', 'By Sunday you were singing.', ['twitch', 'vidora'], 2.6, 10], live: ['Answer them, live', '🔴', 'An hour. No second takes.', ['pixly', 'loopz', 'chirrup', 'hearth', 'twitch'], 1.1, 6],
  adult: ['Post adult content', '🔞', 'For the people who subscribe. It pays, and it stays on the internet.', ['fans'], 3.2, 9, 18]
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
  if (!PLATFORMS[id] || !POST_STYLES[k] || a.accounts[id] || s.person.age < (PLATFORM_AGE[id] || 13) || s.person.prison) return null;
  a.accounts[id] = { followers: rand(8, 40), style: k, posts: 0, last: s.person.age };
  return { ok: true, title: PLATFORMS[id][0], text: 'Your first follower was a shop that sells curtains. Your second was your aunt.' };
});
registerPopup('account', (s, id) => {
  const a = socialOf(s).accounts[id];
  const x = PLATFORMS[id];
  if (!a) return null;
  const who = id === 'fans' ? 'subscribers' : 'followers';
  return { title: x[0], icon: x[1], text: `${count(a.followers)} ${who}. ${POST_STYLES[a.style][0]}. ${accountPay(s, id) ? `It pays about ${fmtMoney(accountPay(s, id))} a year.` : id === 'fans' ? '' : a.followers >= x[5] ? 'You could be paid for this now.' : `It can pay from ${count(x[5])}.`}`, options: [{ label: 'Make money from it', icon: '💰', desc: id === 'fans' ? 'Subscribers pay already. You could sell more.' : 'Adverts, members, a shop, a course.', act: 'popup_open', args: ['monetise', id] }, { label: 'Send people here from another account', icon: '🔗', desc: 'Your people meet your other people.', act: 'popup_open', args: ['cross', id], locked: Object.keys(socialOf(s).accounts).length < 2 ? 'You need two accounts.' : null }, { label: 'Close the account', icon: '🚪', desc: 'All of it. For good.', act: 'account_end', args: [id] }] };
});
function postQuality(s, id) {
  const a = socialOf(s).accounts[id];
  const x = PLATFORMS[id];
  const st = s.person.stats;
  const k = POST_STYLES[a.style];
  return clamp((st[x[3]] * 0.45 + st[x[4]] * 0.2 + st[k[2]] * 0.35 - 30) / 3.4, 0, 20) * k[1];
}
const mineOf = (s, k) => { const h = SOCIAL_ACTS[k][3]; return Object.keys(s.person.social.accounts).filter(id => h === 'all' || h.includes(id)); };
function socialBlock(s, k) {
  const x = SOCIAL_ACTS[k];
  return s.person.prison ? 'Not from in here.' : s.person.age < (x[6] || 13) ? `From age ${x[6] || 13}.` : usedThisYear(s, 'so_' + k) ? 'Done this year.' : !mineOf(s, k).length ? (x[3] === 'all' ? 'Join something first.' : `Needs ${x[3].filter(id => s.person.age >= (PLATFORM_AGE[id] || 13)).map(id => PLATFORMS[id][0]).join(' or ')}.`) : null;
}
// How many people one piece of work brings to one account.
function growAccount(s, id, power) {
  const soc = socialOf(s);
  const a = soc.accounts[id];
  const q = postQuality(s, id) * (soc.blue > 70 ? 0.5 : 1);
  const pace = PLATFORM_PACE[id] || 1;
  // Quick while you are small. The bigger you are, the more of them already know you.
  const room = 1 / (1 + Math.pow(a.followers / 1500000, 0.9));
  const got = Math.round((45 * q * pace + a.followers * (0.04 + q * 0.018) * room * (id === 'fans' ? 0.75 : 1)) * power * (0.7 + Math.random() * 0.6));
  a.followers += got; a.posts++; a.last = s.person.age;
  return got;
}
const SOCIAL_LINES = {
  regular: ['Somebody in Norway likes you, every single morning.', 'It was a photograph of a gate. People have views on the gate.'], photos: ['You looked away from the camera four hundred times. One of them worked.', 'Your mother has written "lovely!" under all of them.'], reels: ['You fell off a chair. It was not planned. It is the best one.', 'You did it forty times. They like the first one.'],
  trend: ['You did the song. Your knee did something else.', 'Your niece has asked you not to do the song.'], thread: ['Part six was the good one. Nobody got past part two.', 'Nine thousand people agreed. Nine thousand and one did not.'], video: ['It is the best thing that you have made. A quiet number of people agree.', 'You watched it eleven times. So did eleven other people.'],
  podcast: ['The plant has its own letters.', 'You talked for two hours, and found out what you think.'], stream: ['Forty people stayed until the end. You know some of their names.', 'You lost, and lost, and lost. They loved it.'], live: ['A man asked what your curtains are made of. For an hour.', 'Somebody asked if you were happy. You read out the next one.'],
  adult: ['You turned off the lamp, and did your tax. It is a job. It pays better than the last one.', 'They were polite, mostly. You have a very long list of people you have blocked.']
};
registerAct('social', (s, k) => {
  const x = SOCIAL_ACTS[k];
  if (!x || socialBlock(s, k)) return null;
  const soc = socialOf(s);
  markUsed(s, 'so_' + k);
  soc.blue = clamp(soc.blue + x[5], 0, 100);
  const l = mineOf(s, k);
  const got = l.map(id => [id, growAccount(s, id, x[4])]);
  if (k === 'live') adjust(s, { happiness: 2, stress: 3 });
  if (k === 'adult') { soc.adult = true; adjust(s, { stress: 3 }); const tips = Math.round(soc.accounts.fans.followers * rand(2, 5)); s.person.money += tips; soc.earned += tips; if (tips) got.push(['tips', tips]); }
  const best = got.filter(g => g[0] !== 'tips' && g[0] !== 'fans').sort((a, b) => b[1] - a[1])[0];
  const q = best ? postQuality(s, best[0]) : 0;
  if (best && chance(({ video: 0.026, stream: 0.018, reels: 0.02, trend: 0.013 }[k] || 0.005) * (0.4 + q / 12))) {
    const a = soc.accounts[best[0]];
    a.followers = Math.round(a.followers * (1.8 + Math.random() * 4) + 2500);
    adjust(s, { happiness: 12, stress: 6 });
    log(s, `Something you made on ${x0(best[0])} went everywhere. ${count(a.followers)} people follow you now.`, 'milestone');
    return { ok: true, title: 'It went everywhere', text: 'By lunch it was in Portugal. By evening somebody had put your face on a cake.' };
  }
  return { ok: true, title: x[0], text: `${pick(SOCIAL_LINES[k])} ${got.map(g => (g[0] === 'tips' ? `Tips ${fmtMoney(g[1])}` : `${x0(g[0])} +${count(g[1])}`)).join(', ')}.`, stay: true };
});
// Your own people, sent from one place to another.
registerPopup('cross', (s, to) => { const a = socialOf(s).accounts; return a[to] ? { title: `Send people to ${x0(to)}`, icon: '🔗', text: 'From where?', options: Object.keys(a).filter(id => id !== to).map(id => ({ label: x0(id), icon: PLATFORMS[id][1], desc: `${count(a[id].followers)} there.`, act: 'cross_do', args: [id, to], locked: usedThisYear(s, `cr_${id}_${to}`) ? 'Done this year.' : null })) } : null; });
registerAct('cross_do', (s, from, to) => {
  const a = socialOf(s).accounts;
  if (from === to || !a[from] || !a[to] || s.person.prison || usedThisYear(s, `cr_${from}_${to}`)) return null;
  markUsed(s, `cr_${from}_${to}`);
  // Only the ones who are not there already.
  const got = Math.round(Math.max(0, a[from].followers - a[to].followers * 0.3) * (0.02 + Math.random() * 0.04) * (to === 'fans' ? 0.12 : 1)) + rand(1, 6);
  a[to].followers += got; a[to].last = s.person.age;
  s.person.social.blue = clamp(s.person.social.blue + 2, 0, 100);
  return { ok: true, title: 'Link in bio', text: `"Also find me over there," you said, pointing at nothing. ${x0(to)} +${count(got)}.` };
});
// Somebody else's people.
const PARTNERS = [['small', 'Somebody about your size', 1.7, 0.9, 'You did not get on at all. It was wonderful to watch.', 'You were both very polite. Nobody watched.'], ['big', 'Somebody much bigger', 3.6, 0.45, 'Half of theirs are now half yours.', 'They cut you out. You can see your elbow.'], ['odd', 'Somebody completely different', 2.4, 0.65, 'It was you, and a man who mends clocks. It should not have worked.', 'It should not have worked. It did not.']];
registerPopup('collab', (s, id) => (id ? { title: 'With whom?', icon: '🤝', text: `On ${x0(id)}.`, options: PARTNERS.map((q, i) => ({ label: q[1], fx: [[q[3] > 0.8 ? 'Safe' : q[3] > 0.6 ? 'Good odds' : 'A long shot', q[3] < 0.5 ? 'down' : '']], act: 'collab_do', args: [id, i] })) } : { title: 'Make something with somebody', icon: '🤝', text: 'Where?', options: Object.keys(socialOf(s).accounts).map(k => ({ label: x0(k), icon: PLATFORMS[k][1], desc: `${count(socialOf(s).accounts[k].followers)} there.`, act: 'popup_open', args: ['collab', k] })) }));
registerAct('collab_do', (s, id, i) => {
  const q = PARTNERS[i];
  if (!q || !socialOf(s).accounts[id] || s.person.prison || usedThisYear(s, 'so_collab')) return null;
  markUsed(s, 'so_collab');
  s.person.social.blue = clamp(s.person.social.blue + 6, 0, 100);
  const good = chance(clamp(q[3] + (s.person.stats.looks - 50) / 300, 0.2, 0.95));
  const got = growAccount(s, id, good ? q[2] : 0.3);
  return { ok: good, title: q[1], text: `${good ? q[4] : q[5]} ${x0(id)} +${count(got)}.` };
});
registerAct('social_ad', s => {
  const b = Object.entries(socialOf(s).accounts).filter(([id]) => id !== 'fans').sort((x, y) => y[1].followers - x[1].followers)[0];
  if (!b || b[1].followers < 5000 || s.person.prison || usedThisYear(s, 'so_ad')) return null;
  markUsed(s, 'so_ad');
  const pay = Math.round(clamp(followersOf(s) * 0.05, 250, 400000));
  s.person.money += pay; socialOf(s).earned += pay; b[1].followers = Math.round(b[1].followers * 0.98); adjust(s, { karma: -2 });
  return { ok: true, title: 'A mattress', text: `You said that it had changed your life. It is a mattress. ${fmtMoney(pay)}.`, stay: true };
});
registerAct('social_rest', s => { if (usedThisYear(s, 'so_rest') || !Object.keys(socialOf(s).accounts).length) return null; markUsed(s, 'so_rest'); s.person.social.blue = clamp(s.person.social.blue - 35, 0, 100); adjust(s, { stress: -10, happiness: 3 }); for (const a of Object.values(socialOf(s).accounts)) a.followers = Math.round(a.followers * 0.98); return { ok: true, title: 'A month off', text: 'You read a whole book. You looked up at the end, and it was evening, and nobody knew.', stay: true }; });
/* ---------------- Being paid for it ----------------
   Each account can earn in up to four ways, turned on one by one. */
const EARN = {
  ads: ['Adverts', '📺', 'They play before you, and in the middle of you.', 1, 1, 0], fans: ['Paid members', '⭐', 'A small badge, and your real opinion of soup.', 2.5, 0.8, 0.005], shop: ['A shop', '👕', 'Your face, on a mug. People drink out of you.', 5, 0.7, 0.004], club: ['A course', '🎓', '"How I did it", in nine parts. Part one is about mornings.', 12, 1.1, 0.012]
};
const EARN_NOT = { fans: ['ads', 'fans', 'club'], hearth: [], chirrup: ['club'] };
const earnNeed = (id, k) => Math.round(PLATFORMS[id][5] * EARN[k][3]);
function accountPay(s, id) {
  const a = s.person.social.accounts[id];
  if (!a) return 0;
  const on = a.earn || [];
  const base = a.followers / 1000 * PLATFORMS[id][6];
  // The subscription site pays from the first subscriber; the others have to be turned on.
  return Math.round((id === 'fans' ? base : 0) + on.reduce((t, k) => t + base * EARN[k][4], 0));
}
registerPopup('monetise', (s, id) => {
  const a = socialOf(s).accounts[id];
  if (!a) return null;
  return { title: `Make money from ${x0(id)}`, icon: '💰', text: `${count(a.followers)} people. ${fmtMoney(accountPay(s, id))} a year at the moment.`, options: Object.entries(EARN).filter(([k]) => !(EARN_NOT[id] || []).includes(k)).map(([k, x]) => { const on = (a.earn || []).includes(k); return { label: `${on ? 'Turn off: ' : ''}${x[0]}`, icon: x[1], desc: x[2], fx: [[`About ${fmtMoney(a.followers / 1000 * PLATFORMS[id][6] * x[4])} a year`], ...(x[5] ? [['A few people leave', 'down']] : [])], act: 'earn_set', args: [id, k], locked: on ? null : s.person.age < 18 && k !== 'ads' ? 'From age 18.' : a.followers < earnNeed(id, k) ? `From ${count(earnNeed(id, k))} people. You have ${count(a.followers)}.` : null }; }) };
});
registerAct('earn_set', (s, id, k) => {
  const a = socialOf(s).accounts[id];
  if (!a || !EARN[k] || s.person.prison || (EARN_NOT[id] || []).includes(k)) return null;
  a.earn = a.earn || [];
  if (a.earn.includes(k)) { a.earn = a.earn.filter(x => x !== k); return { ok: true, title: EARN[k][0], text: 'You turned it off. Somebody wrote to thank you.', stay: true }; }
  if (a.followers < earnNeed(id, k) || (s.person.age < 18 && k !== 'ads')) return null;
  a.earn.push(k);
  return { ok: true, title: EARN[k][0], text: { ads: 'The first one was for shoes. The second one was for the same shoes.', fans: 'Eleven people joined in the first hour. One of them is your aunt.', shop: 'There are four hundred mugs in the hall. You have learned to walk sideways.', club: 'You had to work out how you did it. It took all summer.' }[k], stay: true };
});
const x0 = id => PLATFORMS[id][0];
registerAct('account_end', (s, id) => { const a = socialOf(s); if (!a.accounts[id]) return null; delete a.accounts[id]; adjust(s, { stress: -4 }); return { ok: true, text: 'It asked if you were sure. It asked again, with a sad face. You were sure.' }; });

registerSystem({
  id: 'fame', order: 57,
  init(s) { s.person.social = { accounts: {}, fame: 0, earned: 0, scandals: 0, blue: 0 }; },
  migrate(s) { s.person.social = Object.assign({ accounts: {}, fame: 0, earned: 0, scandals: 0, blue: 0 }, s.person.social || {}); for (const [id, a] of Object.entries(s.person.social.accounts)) if (!a.earn) a.earn = id !== 'fans' && a.followers >= PLATFORMS[id][5] ? ['ads'] : []; },
  heir(oldS, ns) { ns.person.social = { accounts: {}, fame: Math.round(fameNow(oldS) * 0.25), earned: 0, scandals: 0, blue: 0 }; if (ns.person.social.fame >= 15) log(ns, `People look at you twice. Then they say: "Are you not ${oldS.person.first}'s...?"`, 'social'); },
  year(s) {
    const p = s.person;
    const a = p.social;
    let pay = 0;
    for (const [id, x] of Object.entries(a.accounts)) {
      if (x.last < p.age - 1) x.followers = Math.round(x.followers * 0.87);
      if (!p.prison) pay += accountPay(s, id);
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
    // The internet remembers, and so do cousins.
    if (a.accounts.fans && a.adult && p.age >= 18 && s.eventQueue.length < 2) { if (!p.flags.fansFamily && chance(0.16)) { p.flags.fansFamily = true; s.eventQueue.push('fame_fansfamily'); } else if (p.job && !p.job.partTime && !p.flags.fansWork && chance(0.14)) { p.flags.fansWork = true; s.eventQueue.push('fame_fanswork'); } }
  }
});
FLOW_HOOKS.push(s => { const a = s.person.social; return a && a.pay ? [['Followers', Math.round(a.pay * 0.8)]] : []; });
const biggest = s => Object.entries(s.person.social.accounts).sort((a, b) => b[1].followers - a[1].followers)[0];
function loseFollowers(s, f) { for (const x of Object.values(s.person.social.accounts)) x.followers = Math.round(x.followers * (1 - f)); s.person.social.fame = clamp(Math.round(s.person.social.fame * (1 - f / 2)), 0, 100); }
function gainFollowers(s, f) { for (const x of Object.values(s.person.social.accounts)) x.followers = Math.round(x.followers * (1 + f)); s.person.social.fame = clamp(Math.round(s.person.social.fame + f * 12), 0, 100); }
const FE = (id, from, title, text, choices, ok) => ({ id: 'fame_' + id, milestone: true, minAge: 13, maxAge: 120, from, ok, title, text, choices: choices.map(([label, fx, line, more]) => ({ label, effect: s => { adjust(s, fx); return (more && more(s)) || line; } })) });
const FAME_EVENTS = [
  FE('fansfamily', 999, 'Sunday lunch', 'They know. Nobody has said so. Your uncle is looking very hard at a potato.', [['"Yes. It is my job. Pass the peas."', { stress: 6, happiness: 4 }, 'There was a silence. Then your grandmother asked what it pays. You told her. She put down her fork.', s => { for (const n of parents(s)) adjustCloseness(n, chance(0.5) ? 4 : -8); }], ['Say that it is somebody who looks like you', { stress: 9, karma: -2 }, 'They all agreed, very quickly, that it was somebody who looks like you.', s => { for (const n of parents(s)) adjustCloseness(n, -3); }], ['Stop, for them', { stress: -4, happiness: -5 }, 'You closed it that night. It is still out there, somewhere. It always will be.', s => { delete s.person.social.accounts.fans; s.person.social.adult = false; for (const n of parents(s)) adjustCloseness(n, 6); }]]),
  FE('fanswork', 999, 'A small meeting', 'There are two of them, and a box of tissues. "This is a little delicate," says the one from upstairs. How did he find it, you ask. He has gone red.', [['"It is legal, and it is mine"', { stress: 7, karma: 2 }, 'They looked at the policy. The policy is about parking.', s => { if (chance(0.35) && s.person.job) { loseJob(s, 'They let you go. It was "a restructuring". It was only you who was restructured.', 'dismissed'); return 'They found another policy.'; } }], ['Close the account', { stress: -3, happiness: -4 }, 'They thanked you, and gave you a leaflet.', s => { delete s.person.social.accounts.fans; s.person.social.adult = false; }], ['Leave, and do it properly', { happiness: 9, stress: -8 }, 'You carried a plant out past all of them. By the end of the month you had earned more than the man from upstairs.', s => { if (s.person.job) endJob(s, 'left to work for yourself'); if (s.person.social.accounts.fans) s.person.social.accounts.fans.followers = Math.round(s.person.social.accounts.fans.followers * 1.4) + 40; }]]),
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
  const age = G.person.age;
  const any = Object.keys(a.accounts).length;
  return `<div class="card"><h2>Being known</h2><div class="person-top"><b>${fameWord(f)}</b><span>${f} / 100</span></div><span class="meter" style="display:block;margin:6px 0 10px"><i style="width:${f}%;--c:var(--gold)"></i></span><div class="trio"><div><small>Followers</small><b>${count(followersOf(G))}</b></div><div><small>Last year</small><b class="gain">${shortMoney(a.pay || 0)}</b></div><div><small>Tired of it</small><b class="${a.blue > 60 ? 'debt' : ''}">${Math.round(a.blue)}%</b></div></div></div>
    <div class="card"><h2>Accounts</h2>${Object.entries(PLATFORMS).filter(([id]) => age >= (PLATFORM_AGE[id] || 13)).map(([id, x]) => { const c = a.accounts[id]; return `<button class="asset" ${c ? actAttr('popup_open', 'account', id) : actAttr('popup_open', 'account_new', id)}>${px(x[1], 'lg')}<span class="asset-name"><b>${x[0]}</b><small>${c ? `${POST_STYLES[c.style][0]}. ${c.posts} posts.` : x[2]}</small></span><span class="asset-price"><b>${c ? count(c.followers) : 'Join'}</b>${c ? `<small>${id === 'fans' ? 'subscribers' : 'followers'}</small>` : ''}</span></button>`; }).join('')}</div>
    ${any ? `<div class="card"><h2>Being paid for it</h2>${kvRow('At the moment', `${fmtMoney(Object.keys(a.accounts).reduce((t, id) => t + accountPay(G, id), 0))} a year`)}<div class="opts" style="margin-top:10px">${Object.entries(a.accounts).map(([id, c]) => optionButton({ label: `Make money from ${PLATFORMS[id][0]}`, icon: PLATFORMS[id][1], desc: (c.earn || []).length ? (c.earn || []).map(k => EARN[k][0]).join(', ') + '.' : id === 'fans' ? 'Subscribers pay every month.' : `Nothing yet. Adverts from ${count(earnNeed(id, 'ads'))}.`, fx: [[`${fmtMoney(accountPay(G, id))} a year`]], act: 'popup_open', args: ['monetise', id] })).join('')}</div></div>` : ''}
    <div class="card"><h2>This year, each once</h2><div class="opts">${Object.entries(SOCIAL_ACTS).filter(([, x]) => age >= (x[6] || 13)).map(([k, x]) => optionButton({ label: x[0], icon: x[1], desc: x[2], fx: mineOf(G, k).map(id => [PLATFORMS[id][0]]), act: 'social', args: [k], locked: socialBlock(G, k) })).join('')}
      ${optionButton({ label: 'Make something with somebody', icon: '🤝', desc: 'Their people meet your people.', act: 'popup_open', args: ['collab'], locked: !any ? 'Join something first.' : usedThisYear(G, 'so_collab') ? 'Done this year.' : null })}${optionButton({ label: 'Say something nice about a mattress', icon: '💰', desc: 'It is a perfectly good mattress.', act: 'social_ad', locked: usedThisYear(G, 'so_ad') ? 'Done this year.' : !Object.entries(a.accounts).some(([id, x]) => id !== 'fans' && x.followers >= 5000) ? 'They would like 5,000 followers in one place.' : null })}${optionButton({ label: 'A month off', icon: '🌿', desc: 'They will wait. Probably.', act: 'social_rest', locked: !any ? 'Join something first.' : usedThisYear(G, 'so_rest') ? 'Done this year.' : null })}</div><p class="small muted" style="margin:8px 0 0">To send people from one account to another, open the account. Stop for a year, and people drift away.</p></div>`;
}
registerTab({ id: 'fame', label: 'Fame', order: 45, show: s => s.person.age >= 13, render: () => renderFame() });
