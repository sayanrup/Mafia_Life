// The design language: taupe, Inter only, no capitals or italics, readable in both themes, flat buttons you can hit.
module.exports = async (page, fail) => {
  const r = await page.evaluate(async () => {
    const out = { bad: [] };
    const lum = c => { const v = c.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const ratio = (a, b) => { const x = lum(hex(a)); const y = lum(hex(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const root = document.documentElement; const was = root.dataset.theme;
    out.low = 99; for (const theme of ['light', 'dark']) { root.dataset.theme = theme; const v = n => getComputedStyle(root).getPropertyValue('--' + n).trim();
      for (const [t, on] of [['ink', ['bg', 'paper', 'paper-2', 'key', 'sel-2']], ['ink-2', ['bg', 'paper', 'paper-2', 'key']], ['ink-3', ['paper', 'key']], ['brand', ['paper', 'key']], ['brand-ink', ['btn', 'sel-2', 'key', 'paper']], ['on-brand', ['brand', 'brand-2']], ['good', ['good-soft', 'key', 'paper']], ['warn', ['warn-soft', 'key', 'paper']], ['bad', ['bad-soft', 'key', 'paper']], ['crime', ['crime-soft']]]) for (const b of on) { const x = ratio(v(t), v(b)); out.low = Math.min(out.low, x); if (x < 4.5) out.bad.push(`${theme} ${t} on ${b} ${x.toFixed(2)}`); }
      // Taupe: warm, and nearly grey. Never the old green.
      const [R, , B] = hex(v('brand')); const [r1, g1, b1] = hex(v('bg')); if (!(R > B && r1 >= g1 && g1 >= b1 && r1 - b1 < 30)) out.bad.push(theme + ' is not taupe'); }
    root.dataset.theme = was; out.low = Math.round(out.low * 100) / 100;
    startLife(newLife({ first: 'Tara', last: 'Reed' })); SETTINGS.guide = 'off'; const p = G.person; p.age = 40; p.money = 5e6; p.stats.karma = 90; p.education.enrolled = null; p.job = freshJob(CAREERS_BY_ID.teacher); ensurePlace(G); addPerson(G, 'child', { age: 8, closeness: 70 }); foundBusiness(G, 'cafe', 'Blue Fox'); G.pendingEvent = null; G.nextPopup = null; G.log = G.log.filter(l => l.tag !== 'milestone');
    const look = where => { for (const el of document.querySelectorAll('#app *, #popup-root *')) { if (!el.getClientRects().length) continue; const c = getComputedStyle(el); if (!c.fontFamily.startsWith('Inter') && el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim())) out.bad.push(`${where}: ${c.fontFamily.slice(0, 20)}`); if (c.fontStyle === 'italic' && [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim())) out.bad.push(`${where}: italic ${el.className}`); if (c.textTransform === 'uppercase' || c.fontVariantCaps !== 'normal') out.bad.push(`${where}: capitals ${el.className}`); if (el.tagName === 'BUTTON' && c.backgroundImage !== 'none') out.bad.push(`${where}: gradient ${el.className}`); if (el.matches('.opt, .card button, .chip, .nav-btn, .age-up, .person, .tile, .start-buttons button') && el.getBoundingClientRect().height < 34) out.bad.push(`${where}: small ${el.className} ${Math.round(el.getBoundingClientRect().height)}`); } if (root.scrollWidth > innerWidth) out.bad.push(where + ' too wide'); };
    let n = 0; for (const t of navTabs()) { if (t.id === 'crime') continue; TAB = t.id; POPUP = null; render(); look(t.id); n++; } out.tabs = n; TAB = 'life'; for (const [id, ...a] of [['living'], ['routine', 'diet'], ['will'], ['biz_run', G.person.biz[0].id], ['trust']]) { POPUP = { id, args: a }; render(); look('popup ' + id); } setPendingEvent(G, 'hs_graduation'); POPUP = null; render(); look('event'); G.pendingEvent = null; render();
    // Stat names are whole, on ordinary and on short, narrow phones.
    out.cut = () => [...document.querySelectorAll('.stat .k')].filter(k => k.scrollWidth > k.clientWidth + 1).map(k => k.textContent); const cut = out.cut(); delete out.cut; if (cut.length) out.bad.push('cut ' + cut); return out;
  });
  await page.setViewportSize({ width: 360, height: 640 }); await page.waitForTimeout(80); const cut = await page.evaluate(() => [...document.querySelectorAll('.stat .k')].filter(k => k.scrollWidth > k.clientWidth + 1).map(k => k.textContent)); await page.setViewportSize({ width: 390, height: 844 });
  console.log('B39:', JSON.stringify(r), cut.join());
  if (r.bad.length) fail([...new Set(r.bad)].slice(0, 10).join(' | ')); if (cut.length) fail('cut off on a small phone: ' + cut); if (r.tabs < 25) fail('screens ' + r.tabs);
};
