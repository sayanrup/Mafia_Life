/* ============================================================
   SECOND CHANCE - every day: hobbies, and how you eat, move and sleep

   Hobbies are kept in js/lifestyle.js (two at a time); this is their
   screen, and more of them. person.routine = { diet, move, sleep }.
   What a routine costs is part of your living costs (js/data.js).
   ============================================================ */

const HB = (id, label, cost, minAge, effects) => { const h = { id, label, cost, minAge, effects }; HOBBIES.push(h); HOBBIES_BY_ID[id] = h; };
HB('swimming', 'Swimming', 250, 6, { fitness: 4, happiness: 2 }); HB('kickabout', 'Football in the park', 0, 6, { fitness: 3, happiness: 2 }); HB('reading', 'Reading', 0, 6, { smarts: 2, stress: -2 }); HB('cycling', 'Cycling', 350, 8, { fitness: 4, stress: -1 });
HB('baking', 'Baking', 150, 8, { happiness: 3, creative: 1 }); HB('stars', 'Looking at the stars', 300, 8, { smarts: 2, happiness: 2 }); HB('birds', 'Watching birds', 80, 10, { stress: -4, happiness: 2 }); HB('knitting', 'Knitting', 100, 10, { stress: -3, creative: 2 }); HB('pottery', 'Pottery', 450, 12, { creative: 3, stress: -2 });
HB('climbing', 'Climbing', 500, 12, { fitness: 4, happiness: 1, stress: 1 }); HB('languages', 'Languages', 200, 10, { smarts: 3, creative: 1 }); HB('fashion', 'Clothes', 900, 13, { looks: 3, creative: 1 }); HB('meditation', 'Meditation', 0, 13, { stress: -5, health: 1 }); HB('golf', 'Golf', 2800, 18, { fitness: 1, happiness: 3, stress: -3 }); HB('sailing', 'Sailing', 4200, 18, { fitness: 2, happiness: 4, stress: -3 });
const HOBBY_ICONS = { singing: '🎤', acting: '🎭', gaming: '🎮', drawing: '✏️', dancing: '💃', painting: '🎨', guitar: '🎸', writing: '📝', photography: '📷', chess: '♟️', coding: '💻', gardening: '🌻', cooking: '🍝', running: '🏃', martial: '🥋', yoga: '🧘', community: '🤝', travel: '🧳', swimming: '🏊', kickabout: '⚽', reading: '📚', cycling: '🚲', baking: '🥐', stars: '🔭', birds: '🦆', knitting: '🧶', pottery: '🏺', climbing: '🧗', languages: '💬', fashion: '👗', meditation: '🕯️', golf: '⛳', sailing: '⛵' };
const statTags = fx => Object.entries(fx).filter(([, v]) => v).map(([k, v]) => [`${cap(k)} ${v > 0 ? '+' : ''}${v}`, (v < 0) !== (k === 'stress') ? 'down' : '']);
const hobbyFx = (s, id) => { const m = hobbyMult(s.person.hobbies.levels[id] || 1); return Object.fromEntries(Object.entries(HOBBIES_BY_ID[id].effects).map(([k, v]) => [k, Math.round(v * m)])); };
const hobbyNote = h => (h.unlocks ? `Opens ${h.unlocks} jobs. ` : '') + (h.helps ? `A head start as ${h.helps}. ` : '');
registerAct('hobby_start', (s, id) => { const x = startHobby(s, id); return x.ok ? { ok: true, title: HOBBIES_BY_ID[id].label, text: `${x.text} It works by itself, every year.` } : x; });
registerAct('hobby_stop', (s, id) => { if (!s.person.hobbies.active.includes(id)) return null; const x = dropHobby(s, id); return { ok: true, title: HOBBIES_BY_ID[id].label, text: x.text }; });
registerAct('hobby_push', (s, id) => {
  const h = s.person.hobbies;
  if (!h.active.includes(id) || s.person.prison || usedThisYear(s, 'hobby_push_' + id) || (h.levels[id] || 1) >= 10) return null;
  markUsed(s, 'hobby_push_' + id); h.levels[id] = Math.min(10, (h.levels[id] || 1) + 1); adjust(s, { stress: 2, happiness: 1 });
  return { ok: true, title: HOBBIES_BY_ID[id].label, text: `You did nothing else all summer. You are at level ${h.levels[id]}.` };
});
registerPopup('hobby', (s, id) => { const h = HOBBIES_BY_ID[id]; const lvl = s.person.hobbies.levels[id] || 1; return h && { title: h.label, icon: HOBBY_ICONS[id], text: `Level ${lvl} of 10. ${hobbyNote(h)}`, html: Object.entries(hobbyFx(s, id)).map(([k, v]) => kvRow(cap(k), `${v > 0 ? '+' : ''}${v} a year`)).join('') + kvRow('Costs', h.cost ? `${fmtMoney(h.cost)} a year` : 'Nothing') + '<div style="height:8px"></div>', options: [{ label: 'Give it a whole summer', icon: '⭐', desc: 'One level more.', fx: [['Stress +2', 'down']], act: 'hobby_push', args: [id], locked: usedThisYear(s, 'hobby_push_' + id) ? 'Done this year.' : lvl >= 10 ? 'You cannot get any better at it.' : null }, { label: 'Stop', icon: '👋', desc: 'Your level is kept.', act: 'hobby_stop', args: [id] }] }; });
function renderHobbies() {
  const s = G; const p = s.person; const slots = hobbySlots(s);
  const full = p.hobbies.active.length >= slots;
  const mine = p.hobbies.active.filter(id => HOBBIES_BY_ID[id]).map(id => optionButton({ label: HOBBIES_BY_ID[id].label, icon: HOBBY_ICONS[id], desc: `Level ${p.hobbies.levels[id] || 1}. Every year, by itself:`, fx: statTags(hobbyFx(s, id)), act: 'popup_open', args: ['hobby', id] })).join('');
  const rest = HOBBIES.filter(h => !p.hobbies.active.includes(h.id));
  return `<div class="card"><h2>Your hobbies, ${p.hobbies.active.length} of ${slots}</h2><p class="small muted">Pick up to ${slots}. They work by themselves every year, and grow as your level does.</p><div class="opts">${mine || '<p class="muted">None yet. Some of them are free.</p>'}</div></div>
    <div class="card"><h2>Take one up</h2><div class="opts">${rest.map(h => optionButton({ label: h.label, icon: HOBBY_ICONS[h.id], desc: `${p.hobbies.levels[h.id] ? `You were at level ${p.hobbies.levels[h.id]}. ` : ''}${hobbyNote(h)}` || null, fx: [...statTags(hobbyFx(s, h.id)), [h.cost ? `${fmtMoney(h.cost)} a year` : 'Free', h.cost ? 'cost' : '']], act: 'hobby_start', args: [h.id], locked: p.prison ? 'Not from in here.' : p.age < h.minAge ? `From age ${h.minAge}.` : full ? `You have ${slots}. Stop one first.` : h.cost > p.money && p.age >= 18 ? `Needs ${fmtMoney(h.cost)}.` : null })).join('')}</div></div>`;
}
registerTab({ id: 'hobbies', label: 'Hobbies', order: 54, show: s => s.person.age >= 6, render: () => renderHobbies() });

/* ---------------- What you eat, how you move, how you sleep ---------------- */

// [label, icon, line, cost a year, yearly effects, from age]
const ROUTINE = {
  diet: { street: ['Street food', '🌮', 'From a hatch, standing up. It is always good. It is never clean.', -700, { happiness: 2, health: -2 }, 18], fast: ['Takeaways', '🍔', 'The man on the bicycle knows your name, and your cat.', 900, { happiness: 2, health: -3, looks: -1 }, 18], normal: ['Whatever is there', '🍽️', 'Toast, mostly. A banana, if you have seen one.', 0, {}, 0], home: ['Cook at home', '🍲', 'On Sunday, for the whole week. By Thursday you are tired of it.', -300, { health: 1, happiness: -1 }, 18],
    veg: ['Vegetarian', '🥕', 'You have learned nine things to do with a lentil.', 200, { health: 1, karma: 1 }, 18], vegan: ['Vegan', '🥑', 'You have not mentioned it. You have mentioned it.', 600, { health: 2, karma: 2, happiness: -1 }, 18], organic: ['Organic', '🥬', 'There is mud on it. You pay extra for the mud.', 3200, { health: 2, happiness: 1, looks: 1 }, 18], protein: ['High protein', '🍗', 'Eleven eggs. It is ten in the morning.', 1800, { fitness: 2, happiness: -1 }, 18], chef: ['A private chef', '👨‍🍳', 'It has a leaf on it. The leaf was discussed.', 48000, { health: 3, happiness: 3, looks: 1 }, 18] },
  move: { none: ['Nothing in particular', '🛋️', 'You take the stairs, if the lift is broken.', 0, {}, 0], walk: ['A walk every day', '🚶', 'The same way round. You know all of the dogs.', 0, { fitness: 1, stress: -1 }, 6], home: ['On the living room floor', '🤸', 'With a video, and a very patient cat.', 0, { fitness: 2, happiness: -1 }, 10], gym: ['Gym membership', '🏋️', 'You go. That is already more than most.', 600, { fitness: 3, looks: 1 }, 16], classes: ['Classes', '🧘', 'Spinning, stretching, shouting.', 1400, { fitness: 3, happiness: 1, stress: -2 }, 16],
    premium: ['The good gym', '🧖', 'There are towels. There is a man for the towels.', 3600, { fitness: 4, looks: 1, happiness: 1 }, 18], trainer: ['A personal trainer', '💪', 'He is called Sven. He believes in you, and it hurts.', 9000, { fitness: 5, looks: 2 }, 18], club: ['The country club', '🎾', 'Tennis, a pool, and a lunch that is really a meeting.', 26000, { fitness: 3, happiness: 3, stress: -3 }, 21] },
  sleep: { short: ['Five hours', '🌃', 'You get so much done. You cannot remember what.', 0, { smarts: 1, stress: 3, health: -2 }, 13], normal: ['Seven hours, more or less', '🌙', 'As most people do.', 0, {}, 0], long: ['Nine hours', '😴', 'You are never at the good part of the party.', 0, { health: 1, stress: -3, happiness: -1 }, 13] }
};
const ROUTINE_NAMES = { diet: ['What you eat', '🍽️'], move: ['How you move', '🏃'], sleep: ['How you sleep', '🌙'] };
const ROUTINE_BASE = { diet: 'normal', move: 'none', sleep: 'normal' };
const routineOf = (s, k) => { const v = (s.person.routine || ROUTINE_BASE)[k]; return ROUTINE[k][v] ? v : ROUTINE_BASE[k]; };
function routineCost(s) { return s.person.age < 18 || s.person.prison ? 0 : Object.keys(ROUTINE).reduce((t, k) => t + ROUTINE[k][routineOf(s, k)][3], 0); }
registerPopup('routine', (s, k) => (ROUTINE[k] ? { title: ROUTINE_NAMES[k][0], icon: ROUTINE_NAMES[k][1], text: 'It goes on by itself, every year, until you change it.', options: Object.entries(ROUTINE[k]).map(([id, x]) => ({ label: x[0], icon: x[1], desc: x[2], fx: [[x[3] > 0 ? `${fmtMoney(x[3])} a year` : x[3] < 0 ? `Saves ${fmtMoney(-x[3])} a year` : 'Free', x[3] > 0 ? 'cost' : ''], ...statTags(x[4])], act: 'routine_set', args: [k, id], locked: routineOf(s, k) === id ? 'What you do now.' : s.person.age < x[5] ? (k === 'diet' ? 'Your family cooks, until you are 18.' : `From age ${x[5]}.`) : null })) } : null));
registerAct('routine_set', (s, k, id) => { const x = ROUTINE[k] && ROUTINE[k][id]; if (!x || s.person.age < x[5] || s.person.prison) return null; s.person.routine = Object.assign({}, ROUTINE_BASE, s.person.routine, { [k]: id }); return { ok: true, title: x[0], text: x[2] }; });
function renderRoutine() {
  const p = G.person;
  const one = k => { const x = ROUTINE[k][routineOf(G, k)]; return optionButton({ label: x[0], icon: x[1], desc: `${ROUTINE_NAMES[k][0]}. Tap to change it.`, fx: [...(x[3] ? [[x[3] > 0 ? `${fmtMoney(x[3])} a year` : `Saves ${fmtMoney(-x[3])}`, x[3] > 0 ? 'cost' : '']] : []), ...statTags(x[4])], act: 'popup_open', args: ['routine', k] }); };
  return `${renderLiving()}<div class="card"><h2>Every day</h2><div class="opts">${['diet', 'move', 'sleep'].map(one).join('')}</div>${p.age >= 18 ? kvRow('All of it costs', `${fmtMoney(livingCost(G))} a year`) : ''}</div>`;
}
registerSystem({
  id: 'daily', order: 30.5,
  init(s) { s.person.routine = Object.assign({}, ROUTINE_BASE); }, migrate(s) { s.person.routine = Object.assign({}, ROUTINE_BASE, s.person.routine || {}); }, heir(o, ns) { ns.person.routine = Object.assign({}, ROUTINE_BASE); },
  year(s) {
    const p = s.person;
    if (p.prison) return;
    for (const k of Object.keys(ROUTINE)) { const x = ROUTINE[k][routineOf(s, k)]; if (p.age >= x[5]) adjust(s, x[4]); }
    const l = p.hobbies.active.filter(id => HOBBIES_BY_ID[id]);
    if (l.length) log(s, `Your hobbies this year: ${l.map(id => `${HOBBIES_BY_ID[id].label.toLowerCase()} (${statTags(hobbyFx(s, id)).map(t => t[0]).join(', ')})`).join(' and ')}.`, 'health');
  }
});
