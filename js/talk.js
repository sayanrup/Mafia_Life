/* ============================================================
   SECOND CHANCE - conversations
   Tap a person, then Talk: they say something that fits who they are,
   how old you are and what mood they are in. You pick how to answer.
   What works depends on the mood and on their nature.
   State on each person: mood, nature, said: [ids], memories: [{ age, text }]
   ============================================================ */

const NATURES = {
  warm: { label: 'Warm', likes: 'share', hates: 'subject' },
  proud: { label: 'Proud', likes: 'listen', hates: 'advise' },
  funny: { label: 'Funny', likes: 'joke', hates: 'push' },
  anxious: { label: 'Anxious', likes: 'listen', hates: 'joke' },
  blunt: { label: 'Blunt', likes: 'push', hates: 'subject' },
  ambitious: { label: 'Ambitious', likes: 'advise', hates: 'joke' }
};
const MOODS = {
  great: { label: 'in high spirits', likes: 'joke' },
  good: { label: 'in a good mood', likes: 'share' },
  flat: { label: 'a little flat', likes: 'subject' },
  low: { label: 'having a hard time', likes: 'listen' },
  upset: { label: 'upset', likes: 'listen' }
};
const REPLIES = {
  listen: { label: 'Listen', desc: 'Say little. Mean it.',
    good: ['You let them get to the end. It had been a while since anyone had.', 'You asked one question, the right one, and then stayed quiet.', 'They talked until the tea went cold and did not notice.'],
    bad: ['You nodded in the wrong places.', 'They stopped halfway and said it did not matter.'] },
  joke: { label: 'Make light of it', desc: 'Risky, and lovely when it lands.',
    good: ['It got a real laugh, the kind with a snort in it.', 'They told it back to you a year later as if it were theirs.', 'They laughed first and complained second.'],
    bad: ['It landed like a plate on a stone floor.', 'They smiled with only half of their face.'] },
  share: { label: 'Share your own', desc: 'Something true about you.',
    good: ['You told them about the time it happened to you. They had never known.', 'You swapped stories until it was dark outside.', 'They said, "I thought that was only me."'],
    bad: ['Somehow it became a story about you.', 'They waited for you to finish, politely.'] },
  advise: { label: 'Give advice', desc: 'If it is wanted.',
    good: ['They wrote it on the back of an envelope and kept it.', 'They did exactly what you said, which was alarming.'],
    bad: ['They had not asked.', 'They said, "I know," in a way that closed the door.'] },
  push: { label: 'Push back', desc: 'Tell them they are wrong.',
    good: ['They thought about it, and thanked you for not being polite.', 'It was a proper argument, and you both enjoyed it.'],
    bad: ['Their voice went up, and then yours did.', 'They picked up their coat.'] },
  subject: { label: 'Change the subject', desc: 'Talk about anything else.',
    good: ['You talked about birds instead. It was exactly what was needed.', 'You both pretended, and it helped.'],
    bad: ['They noticed. They always notice.', 'They let you. It was worse than if they had not.'] }
};

// roles, youngest and oldest age of the player, moods, what they say
const O = (id, roles, a, b, moods, text) => ({ id, roles: roles.split(' '), a, b, moods: moods.split(' '), text });
const PARENT = 'mother father';
const OPENERS = [
  O('p1', PARENT, 4, 11, 'great good', 'wants to know the best bit of your day, and then the worst bit, in that order.'),
  O('p2', PARENT, 4, 11, 'flat low', 'is sitting on the edge of your bed without having come to say anything.'),
  O('p3', PARENT, 5, 12, 'good flat', 'asks why your left shoe is wet and your right one is not.'),
  O('p4', PARENT, 5, 12, 'low upset', 'got a letter today and has read it four times.'),
  O('p5', PARENT, 6, 13, 'great good', 'is teaching you to cook the one thing they can cook.'),
  O('p6', PARENT, 13, 17, 'good flat', 'wonders, very casually, who that was on the phone.'),
  O('p7', PARENT, 13, 17, 'upset low', 'says you are never home, and then says it again, more quietly.'),
  O('p8', PARENT, 13, 17, 'great good', 'has decided to use a word your friends use. It does not go well.'),
  O('p9', PARENT, 13, 17, 'flat low', 'asks what you want to do with your life, while looking for the scissors.'),
  O('p10', PARENT, 18, 39, 'good great', 'has found a box of your old drawings and has questions about the horse.'),
  O('p11', PARENT, 18, 39, 'flat low', 'says the house is too quiet and then says it is fine, really.'),
  O('p12', PARENT, 18, 39, 'upset', 'heard your news from someone else.'),
  O('p13', PARENT, 18, 39, 'good flat', 'wants to know if you are eating properly, by which they mean soup.'),
  O('p14', PARENT, 40, 99, 'good great', 'tells you the story of how they met, with a new ending.'),
  O('p15', PARENT, 40, 99, 'low flat', 'has started giving things away. Today it is a clock.'),
  O('p16', PARENT, 40, 99, 'low upset', 'called you by the wrong name and knows it.'),
  O('s1', 'sibling', 4, 12, 'great good', 'has a plan. It involves the roof.'),
  O('s2', 'sibling', 4, 12, 'upset low', 'says you always get the front seat, and has kept a record.'),
  O('s3', 'sibling', 10, 17, 'flat good', 'wants to borrow something and will not say what.'),
  O('s4', 'sibling', 13, 30, 'low upset', 'says you were always the favourite, in the voice of a joke.'),
  O('s5', 'sibling', 18, 99, 'good great', 'remembers the caravan holiday differently, and louder.'),
  O('s6', 'sibling', 18, 99, 'flat low', 'thinks one of you should talk to your parents. Guess which one.'),
  O('s7', 'sibling', 30, 99, 'good flat', 'noticed you are both starting to stand like your father.'),
  O('f1', 'friend', 4, 12, 'great good', 'has invented a club. You are allowed in if you know the word.'),
  O('f2', 'friend', 4, 12, 'upset low', 'is moving to another town and has only just been told.'),
  O('f3', 'friend', 13, 17, 'great good', 'has a theory about your teacher and a great deal of evidence.'),
  O('f4', 'friend', 13, 17, 'low upset', 'read what you wrote in the group chat and has been thinking about it since.'),
  O('f5', 'friend', 13, 17, 'flat good', 'asks if you would still be friends if you had met at thirty.'),
  O('f6', 'friend', 18, 35, 'great good', 'is quitting their job tomorrow. They were also quitting it in March.'),
  O('f7', 'friend', 18, 35, 'low upset', 'says everyone is getting married, as though it were weather.'),
  O('f8', 'friend', 18, 60, 'flat low', 'took nine days to answer your last message, and wants to explain.'),
  O('f9', 'friend', 30, 99, 'good great', 'found a photo of the two of you with truly terrible hair.'),
  O('f10', 'friend', 30, 99, 'low flat', 'has had some test results, and has decided to tell you in a car park.'),
  O('f11', 'friend', 50, 99, 'good flat', 'counts how many of the old crowd are left, on one hand, twice.'),
  O('l1', 'partner spouse', 16, 99, 'great good', 'wants to plan a trip neither of you can afford, in detail.'),
  O('l2', 'partner spouse', 16, 99, 'low upset', 'says "nothing" in the way that means a list.'),
  O('l3', 'partner spouse', 18, 99, 'flat good', 'asks what you were like before you met.'),
  O('l4', 'partner spouse', 18, 99, 'upset', 'has been counting the evenings you came home late.'),
  O('l5', 'partner spouse', 30, 99, 'good flat', 'would like to paint the kitchen, and has already bought the paint.'),
  O('l6', 'partner spouse', 40, 99, 'good great', 'still does the thing with your hand in the cinema.'),
  O('c1', 'child', 18, 60, 'great good', 'has drawn you. You have eleven fingers and look pleased about it.'),
  O('c2', 'child', 18, 70, 'low upset', 'says you do not understand, which is what you once said.'),
  O('c3', 'child', 25, 80, 'flat good', 'wants to know what you were scared of at their age.'),
  O('c4', 'child', 35, 99, 'good great', 'asks how you made that soup, and writes it down this time.'),
  O('c5', 'child', 35, 99, 'low upset', 'has made a mess of something and rang you first.'),
  O('e1', 'ex', 16, 99, 'great good flat low upset', 'is standing by the bread, and it is too late to turn around.')
];

function rollMood(n) {
  const x = Math.random() + (n.closeness - 50) / 250;
  return x > 0.85 ? 'great' : x > 0.45 ? 'good' : x > 0.25 ? 'flat' : x > 0.1 ? 'low' : 'upset';
}
function ensureTalk(n) {
  if (!n.nature) n.nature = pick(Object.keys(NATURES));
  if (!n.mood) n.mood = rollMood(n);
  if (!n.said) n.said = [];
  if (!n.memories) n.memories = [];
}
function openerFor(s, n) {
  const age = s.person.age;
  const fits = OPENERS.filter(o => o.roles.includes(n.role) && age >= o.a && age <= o.b);
  const fresh = fits.filter(o => !n.said.includes(o.id));
  const pool = fresh.length ? fresh : fits;
  const mood = pool.filter(o => o.moods.includes(n.mood));
  return pick(mood.length ? mood : pool);
}

registerAct('talk_open', (s, id) => {
  const n = s.people.find(x => x.id === id);
  if (!n || !n.alive || usedThisYear(s, `p_${id}_talk`)) return null;
  ensureTalk(n);
  const o = openerFor(s, n);
  if (!o) return { ok: false, text: 'You could not find the words today.' };
  markUsed(s, `p_${id}_talk`);
  n.said.push(o.id);
  if (n.said.length > 6) n.said.shift();
  const keys = Object.keys(REPLIES).sort(() => Math.random() - 0.5);
  const likes = [MOODS[n.mood].likes, NATURES[n.nature].likes];
  const four = [...new Set([...likes, ...keys])].slice(0, 4).sort(() => Math.random() - 0.5);
  return { popup: 'talk', args: [id, o.id, four] };
});
registerPopup('talk', (s, id, openerId, replies) => {
  const n = s.people.find(x => x.id === id);
  const o = OPENERS.find(x => x.id === openerId);
  if (!n || !o) return null;
  return {
    title: esc(n.first), text: `${esc(n.first)} is ${MOODS[n.mood].label}. ${esc(n.first)} ${o.text}`,
    options: replies.map(r => ({ label: REPLIES[r].label, desc: REPLIES[r].desc, act: 'talk_reply', args: [id, r] })), close: null
  };
});
// Score: mood matters most, then nature. Returns the closeness change.
function talkScore(n, r) {
  let v = 1 + rand(-1, 1);
  if (MOODS[n.mood].likes === r) v += 4;
  if (NATURES[n.nature].likes === r) v += 3;
  if (NATURES[n.nature].hates === r) v -= 5;
  if (r === 'joke' && (n.mood === 'low' || n.mood === 'upset')) v -= 5;
  if (r === 'subject' && (n.mood === 'low' || n.mood === 'upset')) v -= 2;
  return clamp(v, -6, 8);
}
registerAct('talk_reply', (s, id, r) => {
  const n = s.people.find(x => x.id === id);
  if (!n) return null;
  const v = talkScore(n, r);
  adjustCloseness(n, v);
  adjust(s, { happiness: v >= 4 ? 3 : v < 0 ? -2 : 1, stress: v >= 4 ? -2 : 0 });
  let text = pick(v > 0 ? REPLIES[r].good : REPLIES[r].bad);
  if (v >= 5 && ['low', 'upset'].includes(n.mood)) {
    n.mood = 'good';
    if (n.memories.length < 8) n.memories.push({ age: s.person.age, text: 'the year you sat and listened' });
    text += ` ${n.first} will remember this.`;
  }
  log(s, `You talked with ${n.first}. ${text}`, 'social');
  return { ok: true, title: n.first, text: `${text} Bond ${v >= 0 ? '+' : ''}${v}.` };
});

// Shown at the top of a person's popup.
// Other files add to a person's popup: PERSON_EXTRA_HOOKS.push((s, n) => html)
function personPopupExtra(s, n) { return PERSON_EXTRA_HOOKS.map(f => f(s, n)).join('') + talkExtra(s, n); }
function talkExtra(s, n) {
  ensureTalk(n);
  const m = n.memories[n.memories.length - 1];
  return `<div class="pills"><span class="pill">${NATURES[n.nature].label}</span><span class="pill">${MOODS[n.mood].label}</span></div>${m ? `<p class="small muted">${esc(n.first)} still talks about ${m.text}, when you were ${m.age}.</p>` : ''}<div style="height:8px"></div>`;
}

PERSON_ACTION_HOOKS.push((s, n, acts) => {
  if (s.person.age >= 4 && !s.person.prison) acts.unshift({ id: 'talk', label: 'Talk', desc: 'See what is on their mind.', act: 'talk_open' });
});
PERSON_ACTION_HANDLERS.talk = (s, n) => { ensureTalk(n); adjustCloseness(n, 2); return `You talked with ${n.first} for a while.`; };

registerSystem({
  id: 'talk', order: 32,
  init: s => s.people.forEach(ensureTalk),
  migrate: s => s.people.forEach(ensureTalk),
  heir: (oldS, ns) => ns.people.forEach(ensureTalk),
  year: s => s.people.forEach(n => { ensureTalk(n); if (n.alive) n.mood = rollMood(n); })
});
