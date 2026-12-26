/* ============================================================
   SECOND CHANCE - the world: one big thing every year

   s.news = { done: [ids], log: [{ year, id }], wind: { sector: +/- }, cost }
   Modelled on the big events of about 1997 to 2025, by their real names,
   in an order nobody knows. `like` is the year it really happened.
   Each one moves the economy, some sectors, house prices or the cost of
   living for that year. The eight in events_life.js still ask you things.
   ============================================================ */

// [id, headline, line, like, economy, { sector: wind }, house prices, cost of living]
const NEWS = [
  ['baht', 'The Asian financial crisis', 'By Friday it had knocked over six others.', 1997, -12, { money: -0.18, travel: -0.08 }, -0.01, 0], ['default', 'Russia defaults on its debts', 'It has said so in one paragraph.', 1998, -10, { money: -0.2, energy: -0.1 }, 0, 0], ['union', 'The euro arrives', 'You can buy a sandwich in all of them. It is not the same sandwich.', 1999, 7, { money: 0.08, travel: 0.08, shops: 0.05 }, 0.02, 0],
  ['bug', 'The millennium bug', 'Everybody stood round, holding their breath. One microwave went off.', 2000, 4, { tech: 0.12 }, 0.01, 0], ['dots', 'The dot-com crash', 'There is a very good price on office chairs.', 2000, -20, { tech: -0.45, media: -0.15, food: 0.06 }, -0.01, 0], ['attack', 'The attacks of September 11', 'The airports are shut. Everybody is ringing everybody.', 2001, -18, { travel: -0.4, money: -0.12, energy: 0.05 }, -0.01, 0.01],
  ['books', 'Enron collapses', 'It had been one of the most admired companies in the country.', 2002, -9, { money: -0.14, energy: -0.12 }, 0, 0], ['cough', 'SARS', 'People have started to stand further apart.', 2003, -8, { travel: -0.25, health: 0.15 }, 0, 0], ['desert', 'War in Iraq', 'It is on all of the channels, in green.', 2003, -9, { energy: 0.22, travel: -0.15 }, 0, 0.03],
  ['ten', 'Ten countries join the European Union', 'There is a new sort of cheese in the shop.', 2004, 8, { shops: 0.1, food: 0.08, money: 0.06 }, 0.03, -0.01], ['wave', 'The Indian Ocean tsunami', 'A whole coast. People are sending blankets, and money, and their sons.', 2004, -5, { travel: -0.15 }, 0, 0], ['hurricane', 'Hurricane Katrina', 'It took four days for anybody to come.', 2005, -7, { energy: 0.16, money: -0.08 }, -0.01, 0.03],
  ['houses', 'The housing boom', 'Your barber has bought four.', 2006, 12, { money: 0.12, shops: 0.08 }, 0.12, 0.01], ['phone', 'The first iPhone', 'People slept on the pavement to get one. They are looking at it now.', 2007, 8, { tech: 0.3, media: 0.08 }, 0.02, 0], ['crash', 'Lehman Brothers falls, and the banks with it', 'Men are carrying boxes out of a tall building. It has all been about houses.', 2008, -38, { money: -0.45, shops: -0.18, tech: -0.15, travel: -0.2, food: 0.02 }, -0.17, 0],
  ['coin', 'Bitcoin', 'It does not exist. It has bought two pizzas.', 2009, 0, { tech: 0.08, coin: 1.2 }, 0, 0], ['ash', 'The Icelandic volcano', 'It has a name that nobody can say. People are saying it, in airports.', 2010, -5, { travel: -0.25 }, 0, 0], ['debts', 'The euro debt crisis', 'There are tents in front of the parliament.', 2010, -14, { money: -0.22, travel: -0.05 }, -0.04, 0],
  ['spring', 'The Arab Spring', 'The squares are full, in one country, and then in the next. They are singing.', 2011, -5, { energy: 0.18 }, 0, 0.03], ['quake', 'The Tohoku earthquake and tsunami', 'There is a power station on the coast. Everybody is reading about power stations.', 2011, -9, { energy: -0.14, tech: -0.1 }, 0, 0.01], ['oil', 'The oil price collapses', 'It is cheaper than the bucket.', 2014, 5, { energy: -0.38, travel: 0.22, shops: 0.08 }, 0, -0.04],
  ['border', 'Russia takes Crimea', 'The map on the classroom wall is wrong.', 2014, -8, { energy: 0.1, money: -0.08 }, 0, 0.02], ['paris', 'The Paris climate agreement', 'It is about the weather. There was a small hammer, and it came down.', 2015, 4, { energy: 0.12 }, 0, 0], ['leave', 'Britain votes for Brexit', 'By a little. Nobody packed.', 2016, -10, { money: -0.14, travel: -0.08 }, -0.02, 0.02],
  ['mania', 'Bitcoin mania', 'It is all in coins that you cannot see. He would like you to have some.', 2017, 6, { coin: 2.4, tech: 0.14 }, 0.02, 0], ['tariffs', 'The US and China trade war', 'First it was washing machines.', 2018, -9, { tech: -0.14, shops: -0.12, food: -0.06 }, 0, 0.03], ['virus', 'COVID-19', 'The streets are empty. There is a deer outside the bank.', 2020, -32, { travel: -0.5, health: 0.28, tech: 0.25, shops: -0.1, energy: -0.25 }, 0.03, 0.01],
  ['ship', 'The Ever Given blocks the Suez Canal', 'It is sideways. Behind it are four hundred others, with your sofa.', 2021, -4, { shops: -0.1, food: -0.05 }, 0.01, 0.03], ['jab', 'The COVID-19 vaccines', 'People are queueing in car parks, crying, with one sleeve up.', 2021, 20, { travel: 0.32, health: 0.15, shops: 0.12 }, 0.05, 0.01], ['war', 'Russia invades Ukraine', 'There are trains full of children, and strangers holding up signs with rooms on.', 2022, -14, { energy: 0.36, food: 0.08, tech: -0.12 }, 0, 0.07],
  ['prices', 'Inflation', 'There is a photograph of a cucumber on the front page.', 2022, -10, { shops: -0.12, food: 0.06, money: 0.1 }, -0.05, 0.08], ['weekend', 'Silicon Valley Bank collapses', 'It was over by Monday. It nearly was not.', 2023, -9, { money: -0.25, coin: 0.5 }, -0.02, 0], ['mind', 'ChatGPT', 'It wrote a poem about your job. It was quite good.', 2023, 11, { tech: 0.4, media: -0.12 }, 0.01, 0],
  ['cut', 'Central banks cut their rates', 'The bank sent a letter, with an exclamation mark.', 2024, 10, { money: -0.05, shops: 0.1, tech: 0.1 }, 0.07, 0], ['wall', 'Worldwide tariffs', 'It was announced on a very large card.', 2025, -13, { shops: -0.16, tech: -0.15, travel: -0.08 }, -0.01, 0.05]
];
const NEWS_BY_ID = Object.fromEntries(NEWS.map(n => [n[0], n]));
function ensureNews(s) { if (!s.news) s.news = { done: [], log: [], wind: {}, cost: 0 }; }
const worldCost = s => 1 + (s.news ? s.news.cost : 0);
const sectorWind = (s, k) => (s.news && s.news.wind[k]) || 0;
registerSystem({
  id: 'news', order: 2.5,
  init: ensureNews, migrate: ensureNews,
  heir(oldS, ns) { ensureNews(oldS); ns.news = JSON.parse(JSON.stringify(oldS.news)); },
  year(s) {
    ensureNews(s);
    const w = s.news;
    let left = NEWS.filter(n => !w.done.includes(n[0]));
    if (!left.length) { w.done = w.done.slice(-8); left = NEWS.filter(n => !w.done.includes(n[0])); }
    // After a great shock there is usually some air.
    const last = w.log.length ? NEWS_BY_ID[w.log[w.log.length - 1].id] : null;
    const kind = last && last[4] <= -20 ? left.filter(n => n[4] > -20) : left;
    const n = pick(kind.length ? kind : left);
    w.done.push(n[0]);
    w.log.push({ year: s.year, id: n[0] });
    if (w.log.length > 30) w.log.shift();
    w.wind = n[5]; w.cost = n[7];
    const e = economyOf(s);
    e.score = clamp(e.score + n[4], 5, 95);
    if (n[4] <= -30) { e.phase = 'recession'; e.left = rand(1, 3); }
    else if (n[4] >= 18 && e.phase === 'recession') { e.phase = 'recovery'; e.left = rand(1, 3); }
    if (n[6]) { for (const h of s.person.homes || []) h.value = Math.round(h.value * (1 + n[6])); for (const l of s.homeMarket || []) l.price = Math.round(l.price * (1 + n[6])); }
    if (s.person.age >= 8) log(s, `In the news: ${n[1]}. ${n[2]}`, 'world');
  }
});
function newsTags(n) {
  const out = [[`As in ${n[3]}`]];
  if (n[4]) out.push([`Economy ${n[4] > 0 ? '+' : ''}${n[4]}`, n[4] < 0 ? 'down' : '']);
  for (const [k, v] of Object.entries(n[5])) if (Math.abs(v) >= 0.08) out.push([`${k === 'coin' ? 'Coins' : SECTORS[k][0]} ${v > 0 ? 'up' : 'down'}`, v < 0 ? 'down' : '']);
  if (Math.abs(n[6]) >= 0.02) out.push([`House prices ${n[6] > 0 ? 'up' : 'down'}`, n[6] < 0 ? 'down' : '']);
  if (n[7]) out.push([`Living costs ${n[7] > 0 ? '+' : ''}${Math.round(n[7] * 100)}%`, n[7] > 0 ? 'down' : '']);
  return out;
}
registerPopup('news', s => { ensureNews(s); return { title: 'The last thirty years', icon: '📰', text: 'You were there for some of it.', html: s.news.log.slice().reverse().map(x => { const n = NEWS_BY_ID[x.id]; return n ? `<div class="mile got"><div class="person-top"><span class="item-title">${n[1]}</span><b>${x.year}</b></div>${fxTags(newsTags(n))}</div>` : ''; }).join('') || '<p class="muted">Nothing yet.</p>' }; });
function renderNews() {
  ensureNews(G);
  const x = G.news.log[G.news.log.length - 1];
  const n = x && NEWS_BY_ID[x.id];
  if (!n) return '';
  return `<div class="card"><h2>The world this year</h2><div class="item-title">${n[1]}</div><p class="small muted" style="margin:4px 0 8px">${n[2]}</p>${fxTags(newsTags(n))}<div class="row">${actBtn('The last thirty years', 'popup_open', ['news'])}</div></div>`;
}
