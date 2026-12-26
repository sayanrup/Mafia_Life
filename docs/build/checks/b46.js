// Life length and plain words: an ordinary life is not short, a careful one is long, and options say what they do.
module.exports = async (page, fail) => {
  const r = await page.evaluate(() => {
    SETTINGS.guide = 'off'; const out = {}; const mid = a => a.sort((x, y) => x - y)[a.length >> 1];
    const live = care => { G = newLife({ first: 'Tara', last: 'Reed' }); for (let y = 0; y < 115 && G.person.alive !== false; y++) { const p = G.person; let g = 0; while (G.pendingEvent && g++ < 9) resolvePendingEvent(G, Math.floor(Math.random() * (G.pendingEvent.choices || [1]).length)); G.nextPopup = null; G.banner = null; if (p.age >= 18 && !p.job && !p.prison) p.job = freshJob(CAREERS_BY_ID.teacher); if (care && p.age >= 8) for (const id of ['workout', 'meditate', 'read'].concat(p.age >= 18 && p.money > 3000 ? ['doctor'] : [])) doActivity(G, id); ageUp(G); } return G.person.age; };
    const plain = []; const careful = []; for (let i = 0; i < 140; i++) plain.push(live(false)); for (let i = 0; i < 60; i++) careful.push(live(true)); out.plain = mid(plain); out.careful = mid(careful);
    // Descriptions: short, and with no word that only the old jokes had.
    const all = []; for (const b of BIZ_TYPES) { all.push(b.desc); for (const a of b.actions) all.push(a[2]); } for (const h of HUSTLES) for (const m of h.moves) all.push(m[2]); for (const x of SPECIALISMS) for (const a of x.actions || []) all.push(a[2]); for (const h of Object.values(HIRED)) for (const k of h.kinds) all.push(k[3]); for (const x of RENOVATIONS) all.push(x[2]); for (const x of Object.values(TRAITS)) all.push(x.desc); for (const c of Object.values(CARS)) all.push(c.line);
    out.n = all.length; out.long = all.filter(x => x.length > 110); out.jokes = all.filter(x => /\b(goose|heron|goat|biscuits?|yoghurt|badger|noodles?|kettle)\b/i.test(x)); G = null; return out;
  });
  console.log('B46:', JSON.stringify(r));
  if (r.plain < 60) fail('ordinary lives are short: ' + r.plain); if (r.careful < 74) fail('careful lives are short: ' + r.careful); if (r.careful <= r.plain) fail('care does not pay');
  if (r.long.length || r.jokes.length) fail('not plain: ' + r.long.concat(r.jokes).slice(0, 5).join(' | '));
};
