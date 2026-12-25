module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    const out = {};
    G = newLife({}); G.person.age = 30; G.person.money = 100000;
    refreshHomeMarket(G);
    let starter = G.homeMarket.find(l => l.tier === 'Starter' && l.kind !== 'garage' && l.price < 200000);
    if (!starter) { starter = makeListing(G, PROPERTY_TYPES[1]); G.homeMarket.push(starter); }
    out.buy = buyHome(G, starter.id);
    out.housing = G.person.housing;
    const h = G.person.homes[0];
    out.mortgage0 = h.mortgage;
    out.dep = deposit(G, 0.5).ok;
    const sav0 = G.person.bank.savings;
    while (G.pendingEvent) resolvePendingEvent(G, 0);
    G.person.stats.health = 100; ageUp(G);
    out.mortgagePaid = h.mortgage < out.mortgage0;
    out.interest = G.person.bank.savings > sav0;
    out.credit = G.person.bank.credit;
    out.loanBig = takeLoan(G, 50000).ok; // credit ~658 -> limit 20000
    out.loanOk = takeLoan(G, 20000).ok; // one per year -> false after first? first failed so ok now
    out.netIncludesHome = netWorth(G) > G.person.money + G.person.bank.savings - G.person.debt;
    out.sell = sellHome(G, h.id).ok && G.person.housing !== 'owned';
    TAB = 'money'; render();
    out.tab = document.querySelector('.content').textContent.includes('Credit score');
    // heir inherits home
    G = newLife({}); G.person.age = 60; G.person.money = 500000; refreshHomeMarket(G);
    buyHome(G, G.homeMarket[1].id);
    G.person.bank.savings = 100000;
    const kid = addPerson(G, 'child', { age: 30, last: G.person.last });
    G.person.stats.health = 0; ageUp(G);
    const ns = continueAsHeir(G, kid.id);
    out.heirHome = ns.person.homes.length === 1 && ns.person.housing === 'owned';
    out.heirSavings = ns.person.bank.savings;
    return out;
  });
  console.log('P6:', JSON.stringify(r));
  if (!r.buy.ok || r.housing !== 'owned') fail('buy and move in');
  if (!r.mortgagePaid) fail('mortgage not paid down');
  if (!r.interest) fail('no savings interest');
  if (r.loanBig || !r.loanOk) fail('loan limits');
  if (!r.netIncludesHome) fail('net worth should include home equity');
  if (!r.sell) fail('sell home');
  if (!r.tab) fail('money tab');
  if (!r.heirHome) fail('heir should inherit the home');
  if (r.heirSavings !== 82400) fail('heir savings ' + r.heirSavings);
  await page.evaluate(() => { G = newLife({}); G.person.age = 30; G.person.money = 60000; refreshHomeMarket(G); buyHome(G, G.homeMarket[0].id); TAB = 'money'; render(); });
};
