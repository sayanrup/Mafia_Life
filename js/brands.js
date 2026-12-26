/* ============================================================
   SECOND CHANCE - brand deals, and sending your own people across

   person.social.offers = [{ id, brand, kind, pay }]   this year's
   person.social.deals  = [{ id, brand, kind, pay, left }]   at most three
   person.social.linked = every account points at the others
   Real brands, invented terms; nothing here is from them.
   ============================================================ */

const BRANDS = { funny: ['LEGO', 'Netflix', 'Old Spice'], food: ['Coca-Cola', 'HelloFresh', 'KitchenAid'], clothes: ['Zara', 'Sephora', 'Levi\'s'], fit: ['Nike', 'Adidas', 'GoPro'], learn: ['Duolingo', 'Canva', 'Samsung'], music: ['Spotify', 'Fender', 'Sony'], crime: ['Audible', 'Ray-Ban', 'Netflix'], kind: ['Patagonia', 'IKEA', 'Airbnb'] };
// [label, icon, share of followers in dollars a year, years, from how many, line]
const DEALS = { post: ['One post', '📌', 0.02, 1, 5000, 'You hold it. You smile. You give it back.'], year: ['Ambassador, two years', '🤝', 0.05, 2, 40000, 'It is in every fourth photograph. You have begun to like it.'], face: ['The face of it, three years', '🌟', 0.12, 3, 400000, 'You will be on the side of a bus. You will be nine feet tall.'] };
const DEAL_MAX = 3;
const crowdNow = s => Object.entries(socialOf(s).accounts).reduce((t, [id, a]) => t + (id === 'fans' ? 0 : a.followers), 0);
function newOffers(s) {
  const soc = socialOf(s); const n = crowdNow(s);
  if (n < DEALS.post[4]) return [];
  const b = Object.entries(soc.accounts).filter(([id]) => id !== 'fans').sort((x, y) => y[1].followers - x[1].followers)[0];
  const names = [...new Set((BRANDS[b[1].style] || []).concat(pick(Object.values(BRANDS))))].filter(x => !(soc.deals || []).some(d => d.brand === x));
  const kinds = Object.keys(DEALS).filter(k => n >= DEALS[k][4]);
  return names.slice(0, n > 1e6 ? 4 : n > 1e5 ? 3 : 2).map(brand => { const kind = pick(kinds); return { id: uid('d'), brand, kind, pay: Math.round(clamp(n * DEALS[kind][2] * rand(70, 135) / 100, 150, 6000000) / 10) * 10 }; });
}
const offersOf = s => { const soc = socialOf(s); if (!soc.offers) soc.offers = newOffers(s); return soc.offers; };
const dealPay = s => (socialOf(s).deals || []).reduce((t, d) => t + d.pay, 0);
registerPopup('brand', (s, id) => { const d = offersOf(s).find(x => x.id === id); if (!d) return null; const k = DEALS[d.kind]; const full = (socialOf(s).deals || []).length >= DEAL_MAX; return { title: d.brand, icon: k[1], text: `${k[0]}. ${k[5]}`, html: kvRow('They pay', `${fmtMoney(d.pay)}${k[3] > 1 ? ` a year, for ${k[3]} years` : ', once'}`) + '<div style="height:8px"></div>', options: [{ label: 'Sign', icon: '✍️', act: 'brand_do', args: [id, 'yes'], locked: full ? `You have ${DEAL_MAX}. That is already a great many.` : null }, { label: 'Ask for a quarter more', icon: '☝️', desc: 'They may say yes. They may say goodbye.', act: 'brand_do', args: [id, 'more'], locked: d.asked ? 'You have asked.' : null }, { label: 'No, thank you', icon: '✋', act: 'brand_do', args: [id, 'no'] }] }; });
registerAct('brand_do', (s, id, k) => {
  const soc = socialOf(s); const d = offersOf(s).find(x => x.id === id);
  if (!d || s.person.prison) return null;
  const drop = () => { soc.offers = soc.offers.filter(x => x !== d); };
  if (k === 'more') { if (d.asked) return null; d.asked = true; if (chance(0.55 + fameNow(s) / 500)) { d.pay = Math.round(d.pay * 1.25); return { ok: true, title: 'They said yes', text: `${fmtMoney(d.pay)}. They said it quickly. You should have asked for more.`, stay: true }; } drop(); return { ok: false, title: 'They have gone', text: `${d.brand} went with somebody who has a dog.` }; }
  if (k !== 'yes') { drop(); return { ok: true, title: d.brand, text: 'You wrote a very nice no.' }; }
  soc.deals = soc.deals || [];
  if (soc.deals.length >= DEAL_MAX) return null;
  drop(); soc.deals.push({ id: d.id, brand: d.brand, kind: d.kind, pay: d.pay, left: DEALS[d.kind][3] });
  log(s, `You signed with ${d.brand}: ${fmtMoney(d.pay)}${DEALS[d.kind][3] > 1 ? ' a year' : ''}.`, DEALS[d.kind][3] > 2 ? 'milestone' : 'money');
  return { ok: true, title: `You and ${d.brand}`, text: `${fmtMoney(d.pay)}${DEALS[d.kind][3] > 1 ? ` a year, for ${DEALS[d.kind][3]} years` : ''}, at the end of the year. A box has arrived. There is a smaller box in it.` };
});

/* ---------------- Your people, everywhere ---------------- */

// Of the people who follow you here and not there, how many come. Few of them pay.
const crossGain = (from, to, id, share) => Math.max(0, from.followers - to.followers * 0.3) * share * (id === 'fans' ? 0.035 : 1);
registerPopup('cross_from', s => ({ title: 'Send your people across', icon: '🔗', text: 'From one account to all of the others at once. Each account can do it once a year.', options: Object.entries(socialOf(s).accounts).sort((a, b) => b[1].followers - a[1].followers).map(([id, a]) => ({ label: `From ${x0(id)}`, icon: PLATFORMS[id][1], desc: `${count(a.followers)} there.`, fx: Object.entries(socialOf(s).accounts).filter(([q]) => q !== id).map(([q, t]) => [`${x0(q)} +${count(crossGain(a, t, q, 0.08))}`]), act: 'cross_all', args: [id], locked: usedThisYear(s, 'cra_' + id) ? 'Done this year.' : null })) }));
registerAct('cross_all', (s, from) => {
  const l = socialOf(s).accounts;
  if (!l[from] || Object.keys(l).length < 2 || s.person.prison || usedThisYear(s, 'cra_' + from)) return null;
  markUsed(s, 'cra_' + from); s.person.social.blue = clamp(s.person.social.blue + 3, 0, 100);
  const got = Object.keys(l).filter(id => id !== from).map(id => { const n = Math.round(crossGain(l[from], l[id], id, 0.06 + Math.random() * 0.05)) + rand(1, 5); l[id].followers += n; l[id].last = s.person.age; return `${x0(id)} +${count(n)}`; });
  return { ok: true, title: 'They came with you', text: `"I am also over there," you said, and they went and looked. ${got.join(', ')}.`, stay: true };
});
registerAct('link_all', s => { const a = socialOf(s); if (Object.keys(a.accounts).length < 2) return null; a.linked = !a.linked; return { ok: true, title: a.linked ? 'All of them, linked' : 'Unlinked', text: a.linked ? 'Every one of them points at all of the others. It is like a room full of polite people.' : 'Each of them is on its own again.', stay: true }; });
function yearBrands(s) {
  const a = socialOf(s);
  let pay = 0;
  for (const d of (a.deals || []).slice()) { if (!s.person.prison) pay += d.pay; d.left--; if (d.left <= 0) { a.deals = a.deals.filter(x => x !== d); if (DEALS[d.kind][3] > 1) log(s, `Your time with ${d.brand} is over. They let you keep the jacket.`, 'money'); } }
  if ((a.deals || []).length >= DEAL_MAX) { a.blue = clamp(a.blue + 6, 0, 100); for (const x of Object.values(a.accounts)) x.followers = Math.round(x.followers * 0.98); }
  if (a.linked && Object.keys(a.accounts).length > 1 && !s.person.prison) { const [bid, b] = biggest(s); for (const [id, x] of Object.entries(a.accounts)) if (id !== bid) x.followers += Math.round(crossGain(b, x, id, 0.04)); }
  a.offers = newOffers(s);
  return pay;
}

/* ---------------- The screen, in four parts ---------------- */

let FAME_TAB = 'home';
function uiFameTab(k) { FAME_TAB = k; render(); }
function renderFame() {
  const a = G.person.social; const f = fameNow(G); const age = G.person.age; const ids = Object.keys(a.accounts); const any = ids.length;
  const tabs = [['home', 'Accounts', '🌟'], ['make', 'Make', '🎬'], ['grow', 'Grow', '🔗'], ['money', 'Money', '💰']];
  const offers = age >= 13 ? offersOf(G) : [];
  const top = `<div class="card"><h2>Being known</h2><div class="person-top"><b>${fameWord(f)}</b><span>${f} / 100</span></div><span class="meter" style="display:block;margin:6px 0 10px"><i style="width:${f}%;--c:var(--gold)"></i></span><div class="trio"><div><small>Followers</small><b>${count(followersOf(G))}</b></div><div><small>Last year</small><b class="gain">${shortMoney(a.pay || 0)}</b></div><div><small>Tired of it</small><b class="${a.blue > 60 ? 'debt' : ''}">${Math.round(a.blue)}%</b></div></div>
    <div class="chips career-tabs">${tabs.map(t => `<button class="chip ${FAME_TAB === t[0] ? 'on' : ''}" onclick="uiFameTab('${t[0]}')">${px(t[2])}${t[1]}${t[0] === 'money' && offers.length ? '<i class="badge" aria-label="waiting"></i>' : ''}</button>`).join('')}</div></div>`;
  if (FAME_TAB === 'make') return `${top}<div class="card"><h2>This year, each once</h2><div class="opts">${Object.entries(SOCIAL_ACTS).filter(([, x]) => age >= (x[6] || 13)).map(([k, x]) => optionButton({ label: x[0], icon: x[1], desc: x[2], fx: mineOf(G, k).map(id => [PLATFORMS[id][0]]), act: 'social', args: [k], locked: socialBlock(G, k) })).join('')}${optionButton({ label: 'Put the telephone in a drawer', icon: '🌳', desc: 'For a month.', act: 'social_rest', locked: !any ? 'Join something first.' : usedThisYear(G, 'so_rest') ? 'Done this year.' : null })}</div></div>`;
  if (FAME_TAB === 'grow') return `${top}<div class="card"><h2>Your people, and other people\'s</h2><div class="opts">${optionButton({ label: 'Send your people across', icon: '🔗', desc: 'From one account to all of your others.', act: 'popup_open', args: ['cross_from'], locked: any < 2 ? 'Needs two accounts.' : G.person.prison ? 'Not from in here.' : null })}${optionButton({ label: a.linked ? 'Linked: every account points at the others' : 'Link all of your accounts', icon: '🧷', desc: 'A few come across by themselves, every year.', act: 'link_all', locked: any < 2 ? 'Needs two accounts.' : null })}${optionButton({ label: 'Make something with somebody', icon: '🤝', desc: 'Their people meet your people.', act: 'popup_open', args: ['collab'], locked: !any ? 'Join something first.' : usedThisYear(G, 'so_collab') ? 'Done this year.' : null })}${optionButton({ label: 'Pay to be seen', icon: '📣', desc: 'From $200 to the side of a building.', act: 'popup_open', args: ['push'], locked: !any ? 'Join something first.' : usedThisYear(G, 'so_push') ? 'Done this year.' : null })}</div></div>`;
  if (FAME_TAB === 'money') return `${top}<div class="card"><h2>Brand deals</h2>${(a.deals || []).map(d => kvRow(`${esc(d.brand)}, ${DEALS[d.kind][0].toLowerCase()}`, `${fmtMoney(d.pay)}${d.left > 1 ? `, ${d.left} more years` : ' this year'}`)).join('')}<div class="opts" style="margin-top:8px">${offers.map(d => optionButton({ label: d.brand, icon: DEALS[d.kind][1], desc: `${DEALS[d.kind][0]}.`, fx: [[`${fmtMoney(d.pay)}${DEALS[d.kind][3] > 1 ? ' a year' : ''}`]], act: 'popup_open', args: ['brand', d.id] })).join('') || `<p class="muted">${crowdNow(G) < DEALS.post[4] ? `Brands write to you from ${count(DEALS.post[4])} followers. You have ${count(crowdNow(G))}.` : 'Nobody else this year.'}</p>`}${optionButton({ label: 'Say something nice about a mattress', icon: '🛏️', desc: 'It is a perfectly good mattress.', act: 'social_ad', locked: usedThisYear(G, 'so_ad') ? 'Done this year.' : !Object.entries(a.accounts).some(([id, x]) => id !== 'fans' && x.followers >= 5000) ? 'Needs 5,000 followers in one place.' : null })}</div></div>
    ${any ? `<div class="card"><h2>What each account earns</h2>${kvRow('At the moment', `${fmtMoney(ids.reduce((t, id) => t + accountPay(G, id), 0))} a year`)}<div class="opts" style="margin-top:10px">${Object.entries(a.accounts).map(([id, c]) => optionButton({ label: `Make money from ${PLATFORMS[id][0]}`, icon: PLATFORMS[id][1], desc: (c.earn || []).length ? `${(c.earn || []).map(k => EARN[k][0]).join(', ')}.` : id === 'fans' ? 'Subscribers pay every month.' : `Nothing yet. Adverts from ${count(earnNeed(id, 'ads'))}.`, fx: [[`${fmtMoney(accountPay(G, id))} a year`]], act: 'popup_open', args: ['monetise', id] })).join('')}</div></div>` : ''}`;
  return `${top}<div class="card"><h2>Accounts</h2>${Object.entries(PLATFORMS).filter(([id]) => age >= (PLATFORM_AGE[id] || 13)).map(([id, x]) => { const c = a.accounts[id]; return `<button class="asset" ${c ? actAttr('popup_open', 'account', id) : actAttr('popup_open', 'account_new', id)}>${px(x[1], 'lg')}<span class="asset-name"><b>${x[0]}</b><small>${c ? `${POST_STYLES[c.style][0]}. ${c.posts} posts.` : x[2]}</small></span><span class="asset-price"><b>${c ? count(c.followers) : 'Join'}</b>${c ? `<small>${id === 'fans' ? 'subscribers' : 'followers'}</small>` : ''}</span></button>`; }).join('')}</div>`;
}
