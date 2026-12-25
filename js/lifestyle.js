/* ============================================================
   SECOND CHANCE - lifestyle: hobbies, health conditions and
   health insurance. Adds the Lifestyle tab.

   Hobbies: 2 active slots (3 from age 40). Each active hobby gives
   yearly stat effects that grow with its level, and costs money
   every year. Some careers need a hobby to be active (data.js).
   Conditions: some are rolled at birth, others can start later.
   They stay hidden until a check-up finds them (unless symptoms
   show). Treating costs money; insurance pays part of it.
   State: p.hobbies = { active: [id], levels: { id: n } }
          p.medical = { conditions: [{ id, known, treated }], insurance }
   ============================================================ */

const HOBBIES = [
  { id: 'singing', label: 'Singing', cost: 0, minAge: 6, effects: { creative: 2, happiness: 3 }, helps: 'Musician' },
  { id: 'acting', label: 'Acting', cost: 0, minAge: 6, effects: { creative: 2, looks: 1, happiness: 1 }, helps: 'Actor' },
  { id: 'gaming', label: 'Gaming', cost: 0, minAge: 6, effects: { happiness: 3, smarts: 1, stress: -2 }, helps: 'Professional gamer and Game maker' },
  { id: 'drawing', label: 'Drawing', cost: 0, minAge: 6, effects: { creative: 2, stress: -1 } },
  { id: 'dancing', label: 'Dancing', cost: 0, minAge: 6, effects: { fitness: 2, happiness: 2 } },
  { id: 'painting', label: 'Painting', cost: 600, minAge: 8, effects: { creative: 3, happiness: 2 }, unlocks: 'Freelance Artist' },
  { id: 'guitar', label: 'Guitar', cost: 400, minAge: 8, effects: { creative: 2, happiness: 3 }, unlocks: 'Musician' },
  { id: 'writing', label: 'Creative writing', cost: 0, minAge: 6, effects: { creative: 3, smarts: 1 }, unlocks: 'Writer' },
  { id: 'photography', label: 'Photography', cost: 700, minAge: 12, effects: { creative: 2, looks: 1, happiness: 2 } },
  { id: 'chess', label: 'Chess', cost: 0, minAge: 6, effects: { smarts: 3 } },
  { id: 'coding', label: 'Coding projects', cost: 300, minAge: 10, effects: { smarts: 3, creative: 1 } },
  { id: 'gardening', label: 'Gardening', cost: 400, minAge: 10, effects: { happiness: 3, health: 1, karma: 1 } },
  { id: 'cooking', label: 'Gourmet cooking', cost: 800, minAge: 12, effects: { happiness: 3, health: 1, creative: 1 } },
  { id: 'running', label: 'Running', cost: 200, minAge: 10, effects: { fitness: 3, health: 1 } },
  { id: 'martial', label: 'Martial arts', cost: 700, minAge: 8, effects: { fitness: 3, karma: 1 } },
  { id: 'yoga', label: 'Yoga', cost: 500, minAge: 13, effects: { health: 2, happiness: 2, stress: -3 } },
  { id: 'community', label: 'Community service', cost: 0, minAge: 12, effects: { karma: 4, happiness: 2 } },
  { id: 'travel', label: 'Travel', cost: 3000, minAge: 18, effects: { happiness: 4, smarts: 1, stress: -4 } }
];
const HOBBIES_BY_ID = Object.fromEntries(HOBBIES.map(h => [h.id, h]));

const CONDITIONS = [
  // Rolled once at birth.
  { id: 'asthma', label: 'Asthma', birth: 0.08, yearly: { health: -1 }, treat: 'manage', cost: 800 },
  { id: 'dyslexia', label: 'Dyslexia', birth: 0.07, yearly: { stress: 1 }, grades: -3, treat: 'manage', cost: 1500 },
  { id: 'adhd', label: 'ADHD', birth: 0.06, yearly: { stress: 2 }, grades: -3, treat: 'manage', cost: 1200 },
  { id: 'diabetes1', label: 'Type 1 diabetes', birth: 0.03, yearly: { health: -3 }, treat: 'manage', cost: 2000 },
  // Can start later in life: chance per year once old enough.
  { id: 'anxiety', label: 'Anxiety', minAge: 16, chance: 0.012, yearly: { stress: 4, happiness: -1 }, treat: 'cure', cost: 2500 },
  { id: 'depression', label: 'Depression', minAge: 16, chance: 0.01, yearly: { happiness: -5 }, treat: 'cure', cost: 3000 },
  { id: 'hypertension', label: 'High blood pressure', minAge: 35, chance: 0.015, yearly: { health: -2 }, treat: 'manage', cost: 1000 },
  { id: 'diabetes2', label: 'Type 2 diabetes', minAge: 40, chance: 0.01, unfit: 0.01, yearly: { health: -2 }, treat: 'manage', cost: 1500 },
  { id: 'heart', label: 'Heart disease', minAge: 50, chance: 0.01, stressed: 0.01, yearly: { health: -4 }, treat: 'manage', cost: 6000 },
  { id: 'cancer', label: 'Cancer', minAge: 40, chance: 0.004, smoker: 0.008, yearly: { health: -9 }, treat: 'cure', cost: 30000, success: 0.7 }
];
const CONDITIONS_BY_ID = Object.fromEntries(CONDITIONS.map(c => [c.id, c]));

const INSURANCE = {
  none: { label: 'None', premium: 0, cover: 0 },
  basic: { label: 'Basic', premium: 600, cover: 0.4 },
  standard: { label: 'Standard', premium: 1500, cover: 0.7 },
  premium: { label: 'Premium', premium: 4000, cover: 0.9 }
};

/* ---------------- State helpers ---------------- */

function freshHobbies() {
  return { active: [], levels: {} };
}

function freshMedical(rollBirth) {
  const conditions = [];
  if (rollBirth) {
    for (const c of CONDITIONS) {
      if (c.birth && chance(c.birth)) conditions.push({ id: c.id, known: false, treated: false });
    }
  }
  return { conditions, insurance: 'none' };
}

function hobbySlots(s) {
  return s.person.age >= 40 ? 3 : 2;
}

function hobbyMult(level) {
  return 1 + 0.25 * Math.min(Math.max(level - 1, 0), 4);
}

function treatmentCost(s, cond) {
  const ins = INSURANCE[s.person.medical.insurance] || INSURANCE.none;
  return Math.round(cond.cost * (1 - ins.cover));
}

/* ---------------- Hobby actions ---------------- */

function startHobby(s, id) {
  const p = s.person;
  const h = HOBBIES_BY_ID[id];
  if (!h) return { ok: false, text: 'Unknown hobby.' };
  if (p.prison) return { ok: false, text: "You can't take up hobbies in prison." };
  if (p.age < h.minAge) return { ok: false, text: `${h.label} starts at age ${h.minAge}.` };
  if (p.hobbies.active.includes(id)) return { ok: false, text: `You already do ${h.label.toLowerCase()}.` };
  if (p.hobbies.active.length >= hobbySlots(s)) return { ok: false, text: `You can only keep ${hobbySlots(s)} hobbies at a time. Drop one first.` };
  if (h.cost > p.money && p.age >= 18) return { ok: false, text: `${h.label} costs ${fmtMoney(h.cost)} a year.` };
  p.hobbies.active.push(id);
  const returning = !!p.hobbies.levels[id];
  if (!returning) p.hobbies.levels[id] = 1;
  adjust(s, { happiness: 3 });
  const text = returning ? `You picked ${h.label.toLowerCase()} back up (level ${p.hobbies.levels[id]}).` : `You took up ${h.label.toLowerCase()}.`;
  log(s, text, 'action');
  return { ok: true, text };
}

function dropHobby(s, id) {
  const p = s.person;
  const h = HOBBIES_BY_ID[id];
  if (!p.hobbies.active.includes(id)) return { ok: false, text: 'You are not doing that hobby.' };
  p.hobbies.active = p.hobbies.active.filter(x => x !== id);
  const text = `You stopped ${h.label.toLowerCase()}. Your level is kept if you come back to it.`;
  log(s, text, 'action');
  return { ok: true, text };
}

/* ---------------- Health actions ---------------- */

function fullCheckup(s) {
  const p = s.person;
  if (usedThisYear(s, 'checkup')) return { ok: false, text: 'You already had a check-up this year.' };
  const cost = p.age >= 18 ? 300 : 0;
  if (cost > p.money) return { ok: false, text: `A full check-up costs ${fmtMoney(cost)}.` };
  p.money -= cost;
  markUsed(s, 'checkup');
  const found = p.medical.conditions.filter(c => !c.known);
  found.forEach(c => { c.known = true; });
  const text = found.length
    ? `The check-up found: ${found.map(c => CONDITIONS_BY_ID[c.id].label).join(', ')}.`
    : 'The check-up came back clear.';
  log(s, text, 'health');
  return { ok: true, text };
}

function treatCondition(s, id) {
  const p = s.person;
  const entry = p.medical.conditions.find(c => c.id === id && c.known && !c.treated);
  if (!entry) return { ok: false, text: 'Nothing to treat.' };
  const cond = CONDITIONS_BY_ID[id];
  const cost = treatmentCost(s, cond);
  if (cost > p.money) return { ok: false, text: `Treatment costs ${fmtMoney(cost)} after insurance.` };
  p.money -= cost;
  let text;
  if (cond.treat === 'cure') {
    if (chance(cond.success || 0.9)) {
      p.medical.conditions = p.medical.conditions.filter(c => c.id !== id);
      adjust(s, { happiness: 6 });
      text = `Treatment worked. You beat ${cond.label.toLowerCase()} (${fmtMoney(cost)}).`;
    } else {
      text = `Treatment for ${cond.label.toLowerCase()} did not work this time (${fmtMoney(cost)}). You can try again next year.`;
      markUsed(s, 'treat_' + id);
    }
  } else {
    entry.treated = true;
    text = `Your ${cond.label.toLowerCase()} is now managed with ongoing treatment (${fmtMoney(cost)} now, ${fmtMoney(Math.round(cost / 3))} a year).`;
  }
  log(s, text, 'health');
  return { ok: true, text };
}

function setInsurance(s, tier) {
  const p = s.person;
  if (!INSURANCE[tier]) return { ok: false, text: 'Unknown plan.' };
  if (p.age < 18) return { ok: false, text: 'Your family covers you until 18.' };
  p.medical.insurance = tier;
  const ins = INSURANCE[tier];
  const text = tier === 'none' ? 'You canceled your health insurance.' : `You signed up for ${ins.label} health insurance (${fmtMoney(ins.premium)} a year, covers ${Math.round(ins.cover * 100)}% of treatment).`;
  log(s, text, 'health');
  return { ok: true, text };
}

/* ---------------- Yearly upkeep ---------------- */

registerSystem({
  id: 'lifestyle',
  order: 30,
  init(s) {
    s.person.hobbies = freshHobbies();
    s.person.medical = freshMedical(true);
  },
  migrate(s) {
    const p = s.person;
    p.hobbies = Object.assign(freshHobbies(), p.hobbies || {});
    p.medical = Object.assign(freshMedical(false), p.medical || {});
  },
  heir(oldS, ns) {
    ns.person.hobbies = freshHobbies();
    ns.person.medical = freshMedical(true);
  },
  year(s) {
    const p = s.person;
    // Hobbies: pay, apply effects, level up.
    if (!p.prison) {
      for (const id of p.hobbies.active.slice()) {
        const h = HOBBIES_BY_ID[id];
        if (!h) continue;
        if (p.age >= 18 && h.cost > 0) {
          if (p.money < h.cost) {
            p.hobbies.active = p.hobbies.active.filter(x => x !== id);
            log(s, `You couldn't afford ${h.label.toLowerCase()} any more and gave it up.`, 'money');
            continue;
          }
          p.money -= h.cost;
        }
        const lvl = p.hobbies.levels[id] || 1;
        const m = hobbyMult(lvl);
        const fx = {};
        for (const [k, v] of Object.entries(h.effects)) fx[k] = Math.round(v * m);
        adjust(s, fx);
        p.hobbies.levels[id] = Math.min(10, lvl + 1);
      }
    }
    // Insurance premium.
    const ins = INSURANCE[p.medical.insurance] || INSURANCE.none;
    if (ins.premium > 0) {
      if (p.money >= ins.premium) p.money -= ins.premium;
      else { p.medical.insurance = 'none'; log(s, 'You could not pay your health insurance, so it lapsed.', 'health'); }
    }
    // New conditions.
    for (const c of CONDITIONS) {
      if (!c.minAge || p.age < c.minAge) continue;
      if (p.medical.conditions.some(x => x.id === c.id)) continue;
      let odds = c.chance;
      if (c.unfit && p.stats.fitness < 30) odds += c.unfit;
      if (c.stressed && p.stats.stress >= 70) odds += c.stressed;
      if (c.smoker && p.flags.smoker) odds += c.smoker;
      if (chance(odds)) {
        const known = chance(0.5);
        p.medical.conditions.push({ id: c.id, known, treated: false });
        log(s, known ? `You were diagnosed with ${c.label.toLowerCase()}.` : "You haven't been feeling quite right lately.", 'health');
      }
    }
    // Effects of conditions.
    for (const entry of p.medical.conditions) {
      const c = CONDITIONS_BY_ID[entry.id];
      if (!c) continue;
      if (entry.treated) {
        const upkeep = Math.round(treatmentCost(s, c) / 3);
        if (p.money >= upkeep) { p.money -= upkeep; continue; }
        entry.treated = false;
        log(s, `You could not afford treatment for ${c.label.toLowerCase()} this year.`, 'health');
      }
      adjust(s, c.yearly);
      if (c.grades && p.education.enrolled) p.education.grades = clamp(p.education.grades + c.grades, 0, 100);
      if (!entry.known && p.stats.health < 40) {
        entry.known = true;
        log(s, `Doctors finally found the problem: ${c.label.toLowerCase()}.`, 'health');
      }
    }
  }
});

/* ---------------- Lifestyle tab ---------------- */

function renderLifestyleTab() {
  const p = G.person;
  const slots = hobbySlots(G);
  const active = p.hobbies.active.map(id => {
    const h = HOBBIES_BY_ID[id];
    const lvl = p.hobbies.levels[id] || 1;
    const fx = Object.entries(h.effects).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${Math.round(v * hobbyMult(lvl))}`).join(', ');
    return `<div class="item"><div class="item-info"><div class="item-title">${h.label} <span class="muted small">level ${lvl}</span></div>
      <div class="muted small">${fx} a year &middot; ${h.cost ? fmtMoney(h.cost) + '/yr' : 'free'}${h.unlocks ? ` &middot; opens ${h.unlocks} jobs` : ''}${h.helps ? ` &middot; a head start as ${h.helps}` : ''}</div></div>
      <button onclick="uiDropHobby('${id}')">Drop</button></div>`;
  }).join('') || '<div class="muted">No hobbies yet.</div>';
  const open = p.hobbies.active.length < slots && !p.prison;
  const choices = HOBBIES.filter(h => !p.hobbies.active.includes(h.id) && p.age >= h.minAge).map(h =>
    `<div class="item"><div class="item-info"><div class="item-title">${h.label}${p.hobbies.levels[h.id] ? ` <span class="muted small">level ${p.hobbies.levels[h.id]}</span>` : ''}</div>
      <div class="muted small">${Object.entries(h.effects).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ')} &middot; ${h.cost ? fmtMoney(h.cost) + '/yr' : 'free'}${h.unlocks ? ` &middot; opens ${h.unlocks} jobs` : ''}${h.helps ? ` &middot; a head start as ${h.helps}` : ''}</div></div>
      ${open ? `<button onclick="uiStartHobby('${h.id}')">Start</button>` : ''}</div>`).join('');

  const known = p.medical.conditions.filter(c => c.known);
  const hidden = p.medical.conditions.length - known.length;
  const conds = known.map(entry => {
    const c = CONDITIONS_BY_ID[entry.id];
    const cost = treatmentCost(G, c);
    const tried = usedThisYear(G, 'treat_' + entry.id);
    const action = entry.treated ? '<span class="muted small done">Managed</span>'
      : tried ? '<span class="muted small done">Try next year</span>'
      : `<button onclick="uiTreat('${entry.id}')">Treat ${fmtMoney(cost)}</button>`;
    return `<div class="item"><div class="item-info"><div class="item-title">${c.label}</div>
      <div class="muted small">${c.treat === 'cure' ? 'Curable' : 'Can be managed'}${entry.treated ? '' : ' &middot; hurting you every year'}</div></div>${action}</div>`;
  }).join('') || '<div class="muted">No known conditions.</div>';
  const checkupUsed = usedThisYear(G, 'checkup');

  const insRows = Object.entries(INSURANCE).map(([id, ins]) => {
    const on = p.medical.insurance === id;
    return `<button class="chip ${on ? 'chip-on' : ''}" ${p.age < 18 ? 'disabled' : ''} onclick="uiInsurance('${id}')">${ins.label}${ins.premium ? ` ${fmtMoney(ins.premium)}` : ''}</button>`;
  }).join('');

  return `
    <div class="card">
      <h2>Hobbies (${p.hobbies.active.length}/${slots})</h2>
      ${active}
      <div class="muted small">Hobbies level up every year you keep them, and their effects grow. You get a third slot at 40.</div>
    </div>
    <div class="card"><h2>Take up a hobby</h2>${open ? '' : '<div class="muted small">Your hobby slots are full.</div>'}${choices}</div>
    <div class="card">
      <h2>Health</h2>
      ${conds}
      ${hidden > 0 ? '<div class="muted small">Something may be going on that a check-up would catch.</div>' : ''}
      <div class="row">${checkupUsed ? '<span class="muted small done">Checked this year</span>' : `<button onclick="uiCheckup()">Full check-up${p.age >= 18 ? ' ($300)' : ''}</button>`}</div>
    </div>
    <div class="card">
      <h2>Health insurance</h2>
      <div class="muted small">${p.age < 18 ? 'Your family covers you until 18.' : 'Insurance pays part of every treatment. Billed each year.'}</div>
      <div class="chip-row">${insRows}</div>
    </div>
  `;
}

registerTab({ id: 'lifestyle', label: 'Hobbies and health', order: 55, show: s => s.person.age >= 6, render: () => renderLifestyleTab() });

registerStatus(s => {
  const p = s.person;
  if (!p.hobbies || !p.hobbies.active.length) return null;
  return ['Hobbies', p.hobbies.active.map(id => HOBBIES_BY_ID[id] ? HOBBIES_BY_ID[id].label : id).join(', ')];
});
registerStatus(s => {
  const p = s.person;
  const bad = p.medical ? p.medical.conditions.filter(c => c.known && !c.treated) : [];
  return bad.length ? ['Conditions', bad.map(c => CONDITIONS_BY_ID[c.id].label).join(', ')] : null;
});
