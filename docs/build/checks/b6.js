// Phase 6: the corporate world.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = { bad: [] };
    const fresh = money => { G = newLife({}); G.person.age = 40; G.person.money = money; G.person.stats.karma = 80; G.pendingEvent = null; G.used = {}; corpOf(G); };
    fresh(1e6); out.count = G.corp.companies.length; out.names = new Set(G.corp.companies.map(c => c.name)).size === out.count;
    out.sale = G.corp.companies.filter(c => c.asking).length;
    // Every way in, and every way out.
    fresh(1e12); const c = G.corp.companies.find(x => x.asking) || G.corp.companies[0]; c.asking = c.asking || c.value;
    out.buy = ACTS.corp_buy(G, c.id).ok && c.stake === 100;
    const l = G.corp.companies.find(x => x.listed && !x.stake); const cash = G.person.money; ACTS.corp_shares(G, l.id, 5); out.shares = l.stake === 5 && G.person.money === cash - Math.round(l.paid);
    let took = false; for (let i = 0; i < 60 && !took; i++) { G.used = {}; ACTS.corp_tender(G, l.id); took = l.stake === 51; } out.tender = took;
    const o = G.corp.companies.find(x => !x.stake && !x.asking); let yes = false; for (let i = 0; i < 80 && !yes; i++) { G.used = {}; ACTS.corp_offer(G, o.id, 40); yes = o.stake === 100; } out.offer = yes;
    for (let q = 0; q < BOARD_QUESTIONS.length; q++) for (let i = 0; i < BOARD_QUESTIONS[q][1].length; i++) { c.question = q; if (!POPUPS.corp_question(G, c.id)) out.bad.push('question'); const a = ACTS.corp_answer(G, c.id, i); if (!a.text || !isFinite(G.person.money) || !isFinite(c.value)) out.bad.push(`answer ${q}.${i}`); }
    for (const st of Object.keys(BOSS_STYLES)) { G.used = {}; ACTS.corp_boss(G, c.id, st); } for (const pl of Object.keys(CORP_PLANS)) { ACTS.corp_plan(G, c.id, pl); yearCorp(G); }
    for (const t of ['market', 'yours', 'news']) { CORP_TAB = t; TAB = 'corporate'; render(); } for (const x of G.corp.companies) if (/undefined|NaN/.test(JSON.stringify(POPUPS.company(G, x.id)))) out.bad.push('company card');
    const m = G.person.money; if (holdings(G)[0]) ACTS.corp_sell(G, holdings(G)[0].id, 0.5); out.sell = G.person.money > m; if (controlled(G)[0]) ACTS.corp_strip(G, controlled(G)[0].id);
    // Fifty years: nothing breaks, and owning pays about like a good investment.
    let ratio = 0; const N = 60; for (let i = 0; i < N; i++) { fresh(5e6); const x = newCompany('national'); x.value = 4e6; x.asking = 4e6; G.corp.companies.push(x); ACTS.corp_buy(G, x.id); const start = netWorth(G); for (let y = 0; y < 15; y++) { SYSTEMS.find(q => q.id === 'economy').year(G); yearCorp(G); } ratio += (G.person.money + corpWorth(G)) / start; if (!isFinite(ratio)) out.bad.push('numbers'); }
    out.ratio = Math.round(ratio / N * 100) / 100;
    // Going public.
    fresh(5e7); const b = foundBusiness(G, 'hotel', 'Test').biz; b.years = 6; b.last = { sales: 3e6, costs: 2e6, profit: 1e6, why: '' }; const before = G.person.money; ACTS.corp_ipo(G, b.id); out.ipo = b.own === 60 && G.person.money > before;
    out.size = JSON.stringify(G).length;
    fresh(2e6); CORP_TAB = 'market'; CORP_SIZE = 'local'; TAB = 'corporate'; render(); return out;
  });
  console.log('B6:', JSON.stringify(r));
  if (r.bad.length) fail(r.bad.slice(0, 8).join(', '));
  if (r.count < 30 || !r.names || !r.sale) fail('market');
  for (const k of ['buy', 'shares', 'tender', 'offer', 'sell', 'ipo']) if (!r[k]) fail(k);
  if (r.ratio < 1.3 || r.ratio > 6) fail('15 years of owning a company multiplies money by ' + r.ratio);
  if (r.size > 60000) fail('save too big');
  await page.click('.content .opt >> nth=0');
  if (!await page.$('#popup-root')) fail('company popup');
};
