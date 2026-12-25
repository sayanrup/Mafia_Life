/* ============================================================
   SECOND CHANCE - love and the people who remember you
   - Partners and spouses get a personality trait, Trust and
     Passion. Love (closeness) decays by relationship stage:
     honeymoon, settling, the danger zone (years 4-7), long-term.
   - Date types, romantic gestures, talking it out, couples therapy.
   - Affairs: low love tempts you; secrets get found out.
   - Grudges: people remember arguments until you apologize.
   - Favors: people who love you help when you're broke.
   - Family time and friends night: time with everyone at once.
   ============================================================ */

const PARTNER_TRAITS = [
  { id: 'nurturing', label: 'Nurturing', love: 2 },
  { id: 'loyal', label: 'Loyal', love: 2 },
  { id: 'funny', label: 'Funny', love: 1 },
  { id: 'adventurous', label: 'Adventurous', love: 0 },
  { id: 'intellectual', label: 'Intellectual', love: 0 },
  { id: 'creative', label: 'Creative', love: 0 },
  { id: 'ambitious', label: 'Ambitious', love: -1 },
  { id: 'reserved', label: 'Reserved', love: -1 },
  { id: 'independent', label: 'Independent', love: -1 },
  { id: 'jealous', label: 'Jealous', love: -2 }
];
const PARTNER_TRAITS_BY_ID = Object.fromEntries(PARTNER_TRAITS.map(t => [t.id, t]));

const DATE_TYPES = [
  { id: 'date_coffee', label: 'Coffee date', cost: 30, base: 0.55, love: [3, 6], passion: 3 },
  { id: 'date_dinner', label: 'Dinner date', cost: 200, base: 0.65, love: [5, 9], passion: 6 },
  { id: 'date_weekend', label: 'Weekend away', cost: 3000, base: 0.85, love: [10, 15], passion: 12 }
];

function isLover(n) {
  return n.alive && (n.role === 'partner' || n.role === 'spouse');
}

// Partners met before this phase (or created by events) get their love fields here.
function ensureLove(n) {
  if (!n.trait) n.trait = pick(PARTNER_TRAITS).id;
  if (n.trust === undefined) n.trust = rand(55, 75);
  if (n.passion === undefined) n.passion = rand(60, 85);
}

function loveStage(n) {
  if (n.together <= 1) return { label: 'Honeymoon', decay: -1 };
  if (n.together <= 3) return { label: 'Settling in', decay: -2 };
  if (n.together <= 7) return { label: 'The danger zone', decay: -3 };
  return { label: 'Long-term', decay: -2 };
}

function loveTier(v) {
  if (v >= 80) return 'Thriving';
  if (v >= 55) return 'Stable';
  if (v >= 35) return 'Strained';
  if (v >= 15) return 'Troubled';
  return 'Crisis';
}

/* ---------------- Extra person actions ---------------- */

PERSON_ACTION_HOOKS.push((s, n, acts) => {
  if (s.person.prison) return;
  if (isLover(n)) {
    ensureLove(n);
    for (const d of DATE_TYPES) acts.push({ id: d.id, label: `${d.label} (${fmtMoney(d.cost)})` });
    acts.push({ id: 'romance', label: 'Romantic gesture ($100)' });
    acts.push({ id: 'talk', label: 'Talk it out' });
    if (n.closeness < 55) acts.push({ id: 'therapy', label: 'Couples therapy ($1,500)' });
  }
  if ((n.grudge || 0) > 0) acts.push({ id: 'apologize', label: 'Apologize' });
});

for (const d of DATE_TYPES) {
  PERSON_ACTION_HANDLERS[d.id] = (s, n) => {
    const p = s.person;
    if (p.money < d.cost) return { ok: false, text: `A ${d.label.toLowerCase()} costs ${fmtMoney(d.cost)}.` };
    p.money -= d.cost;
    ensureLove(n);
    const odds = clamp(d.base + (p.stats.looks - 50) / 300 + (p.stats.happiness - 50) / 300, 0.2, 0.95);
    if (chance(odds)) {
      adjustCloseness(n, rand(d.love[0], d.love[1]));
      n.passion = clamp(n.passion + d.passion, 0, 100);
      adjust(s, { happiness: 4, stress: -3 });
      return `Your ${d.label.toLowerCase()} with ${n.first} was wonderful.`;
    }
    adjustCloseness(n, -3);
    return `Your ${d.label.toLowerCase()} with ${n.first} fell flat. You barely talked.`;
  };
}

PERSON_ACTION_HANDLERS.romance = (s, n) => {
  const p = s.person;
  if (p.money < 100) return { ok: false, text: 'A romantic gesture costs $100.' };
  p.money -= 100;
  ensureLove(n);
  n.passion = clamp(n.passion + 8, 0, 100);
  adjustCloseness(n, rand(2, 5));
  return `You surprised ${n.first} with ${pick(['flowers', 'a candlelit dinner', 'a handwritten letter', 'breakfast in bed', 'a night of stargazing'])}.`;
};

PERSON_ACTION_HANDLERS.talk = (s, n) => {
  ensureLove(n);
  n.trust = clamp(n.trust + 8, 0, 100);
  n.grudge = 0;
  adjustCloseness(n, 2);
  return `You and ${n.first} had a long, honest talk. It cleared the air.`;
};

PERSON_ACTION_HANDLERS.therapy = (s, n) => {
  const p = s.person;
  if (p.money < 1500) return { ok: false, text: 'Couples therapy costs $1,500.' };
  p.money -= 1500;
  ensureLove(n);
  adjustCloseness(n, rand(8, 14));
  n.trust = clamp(n.trust + 10, 0, 100);
  return `Couples therapy helped you and ${n.first} understand each other again.`;
};

PERSON_ACTION_HANDLERS.apologize = (s, n) => {
  n.grudge = 0;
  adjustCloseness(n, rand(5, 10));
  adjust(s, { karma: 1 });
  return `You apologized to ${n.first}. They forgave you.`;
};

/* ---------------- Time with everyone ---------------- */

const EVERYONE_GROUPS = {
  family: { label: 'Family time', roles: ['mother', 'father', 'sibling', 'child', 'grandchild', 'spouse', 'partner'] },
  friends: { label: 'Friends night', roles: ['friend'] }
};

function timeWithEveryone(s, group) {
  const g = EVERYONE_GROUPS[group];
  if (!g) return { ok: false, text: 'Unknown group.' };
  if (s.person.prison) return { ok: false, text: "You can't do that from prison." };
  const key = 'everyone_' + group;
  if (usedThisYear(s, key)) return { ok: false, text: `You already had ${g.label.toLowerCase()} this year.` };
  const people = s.people.filter(n => n.alive && g.roles.includes(n.role));
  if (!people.length) return { ok: false, text: group === 'friends' ? 'You have no friends to invite yet.' : 'There is no family around.' };
  markUsed(s, key);
  people.forEach(n => adjustCloseness(n, rand(3, 6)));
  adjust(s, { happiness: 4, stress: -3 });
  const text = group === 'friends'
    ? `You got all your friends together for a night out (${people.length} people).`
    : `You had a big family get-together (${people.length} people).`;
  log(s, text, 'social');
  return { ok: true, text };
}

function renderPeopleTools() { return PEOPLE_TOOL_HOOKS.map(f => f(G)).join('') + everyoneCard(); }
function everyoneCard() {
  if (G.person.age < 6) return '';
  const btn = id => usedThisYear(G, 'everyone_' + id)
    ? `<span class="muted small done">${EVERYONE_GROUPS[id].label}: done</span>`
    : `<button onclick="uiEveryone('${id}')">${EVERYONE_GROUPS[id].label}</button>`;
  return `<div class="card"><div class="row wrap">${btn('family')}${btn('friends')}</div>
    <div class="muted small">Spend time with everyone at once. People drift apart unless you keep in touch.</div></div>`;
}

function personCardExtra(n) {
  if (!n.alive) return '';
  let html = '';
  if (isLover(n)) {
    ensureLove(n);
    const t = PARTNER_TRAITS_BY_ID[n.trait];
    html += `<div class="muted small">${t ? t.label : ''} &middot; ${loveTier(n.closeness)} &middot; ${loveStage(n).label}</div>`;
    html += `<div class="muted small">Trust ${Math.round(n.trust)} &middot; Passion ${Math.round(n.passion)}</div>`;
  }
  if ((n.grudge || 0) > 0) html += `<div class="warn small">Holding a grudge</div>`;
  return html;
}

/* ---------------- Events ---------------- */

const LOVE_EVENTS = [
  {
    id: 'affair_temptation', milestone: true,
    title: 'Temptation',
    text: s => { const n = partnerOf(s); return `Things with ${n ? n.first : 'your partner'} have been cold. Someone at a party makes it very clear they're interested in you.`; },
    choices: [
      { label: 'Have an affair', effect: s => { s.person.flags.affair = true; adjust(s, { happiness: 5, karma: -6, stress: 4 }); return 'You started an affair. It feels exciting, and dangerous.'; } },
      { label: 'Stay faithful', effect: s => { const n = partnerOf(s); if (n) adjustCloseness(n, 3); adjust(s, { karma: 3 }); return 'You walked away. Your relationship is worth fighting for.'; } }
    ]
  },
  {
    id: 'grudge', minAge: 8, maxAge: 99, weight: 2, cooldown: 3,
    cond: s => s.people.some(n => n.alive && (n.grudge || 0) >= 2),
    setup: s => { const n = s.people.filter(x => x.alive && (x.grudge || 0) >= 2).sort((a, b) => b.grudge - a.grudge)[0]; return { id: n.id, name: n.first, role: roleLabel(n).toLowerCase() }; },
    title: 'Still angry',
    text: (s, c) => `Your ${c.role}, ${c.name}, hasn't forgiven you for your last few fights. Things are tense whenever you're in the same room.`,
    choices: [
      { label: 'Apologize', effect: (s, c) => { const n = s.people.find(x => x.id === c.id); if (n) { n.grudge = 0; adjustCloseness(n, 10); } return `You apologized to ${c.name}. They were relieved.`; } },
      { label: 'Let them stew', effect: (s, c) => { const n = s.people.find(x => x.id === c.id); if (n) adjustCloseness(n, -10); adjust(s, { stress: 3 }); return `You let ${c.name} stew. The silence is getting louder.`; } }
    ]
  },
  {
    id: 'favor', minAge: 18, maxAge: 99, cooldown: 6,
    cond: s => s.person.money < 2000 && s.people.some(n => n.alive && n.closeness >= 85 && n.role !== 'child'),
    setup: s => { const n = pick(s.people.filter(x => x.alive && x.closeness >= 85 && x.role !== 'child')); return { id: n.id, name: n.first, amount: rand(5, 30) * 100 }; },
    title: 'A helping hand',
    text: (s, c) => `${c.name} noticed you're struggling and offers you ${fmtMoney(c.amount)}, no strings attached.`,
    choices: [
      { label: 'Accept gratefully', effect: (s, c) => { adjust(s, { money: c.amount, happiness: 4 }); const n = s.people.find(x => x.id === c.id); if (n) adjustCloseness(n, -2); return `You accepted ${fmtMoney(c.amount)} from ${c.name}.`; } },
      { label: 'Politely decline', effect: (s, c) => { const n = s.people.find(x => x.id === c.id); if (n) adjustCloseness(n, 3); return `You thanked ${c.name} but said you'd manage.`; } }
    ]
  }
];
for (const ev of LOVE_EVENTS) {
  EVENTS.push(ev);
  EVENTS_BY_ID[ev.id] = ev;
}

/* ---------------- Yearly upkeep ---------------- */

registerSystem({
  id: 'love',
  order: 40,
  migrate(s) {
    for (const n of s.people) if (isLover(n)) ensureLove(n);
  },
  year(s) {
    const p = s.person;
    for (const n of s.people) {
      if (!n.alive) continue;
      // People slowly let go of old fights.
      if ((n.grudge || 0) > 0 && chance(0.4)) n.grudge--;
      if (!isLover(n)) continue;
      ensureLove(n);
      // yearPeople already applied -3 (partner) or -2 (spouse); correct it to the stage's decay.
      const core = n.role === 'partner' ? -3 : -2;
      let delta = loveStage(n).decay - core;
      delta += (PARTNER_TRAITS_BY_ID[n.trait] || { love: 0 }).love;
      if (n.trust < 30) delta -= 2;
      if (n.passion < 20) delta -= 1;
      if (n.passion >= 70) delta += 1;
      if (p.stats.stress > 70) delta -= 3;
      adjustCloseness(n, delta);
      n.passion = clamp(n.passion - 2 - (n.together >= 3 ? 1 : 0), 0, 100);
      if (n.trust < 60) n.trust = clamp(n.trust + 1, 0, 100);
    }
    const lover = partnerOf(s);
    if (!lover) { p.flags.affair = false; return; }
    // A secret affair gets found out sooner or later.
    if (p.flags.affair && chance(0.3)) {
      p.flags.affair = false;
      lover.trust = 5;
      adjustCloseness(lover, -30);
      adjust(s, { happiness: -10, stress: 10 });
      log(s, `${lover.first} found out about your affair.`, 'love');
    } else if (!p.flags.affair && !p.prison) {
      const odds = lover.closeness < 15 ? 0.1 : lover.closeness < 35 ? 0.07 : lover.closeness < 55 ? 0.04 : 0;
      if (odds && chance(odds) && !s.eventQueue.includes('affair_temptation')) s.eventQueue.push('affair_temptation');
    }
  }
});
