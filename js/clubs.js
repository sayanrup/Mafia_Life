/* ============================================================
   SECOND CHANCE - what you do in a school club, and what is locked

   CLUB_ACTS[club] = [[id, label, icon, desc, from age, stat | null,
     effects, text when it goes well, text when it does not], ...]
   Every one is one press a year. person.clubXp[club] counts good ones
   and gives a head start in the hustle, sport or job it belongs to.
   ============================================================ */

const CLUB_ACTS = {
  drama: [
    ['games', 'Warm-up games', '🤸', 'You are a teapot. You are a storm.', 7, null, { creative: 1, happiness: 3, stress: -2 }, 'You were a very convincing teapot.', ''],
    ['lines', 'Learn your lines', '📜', 'In the bath. Out loud.', 7, 'smarts', { creative: 2, smarts: 1 }, 'You know your part, and everybody else\'s.', 'You know the first line extremely well.'],
    ['paint', 'Paint the scenery', '🎨', 'It is a forest. It is mostly green.', 7, 'creative', { creative: 2, happiness: 2 }, 'Somebody\'s dog barked at the forest.', 'It is a very blue forest.'],
    ['improv', 'Make it up as you go', '⚡', 'No script. Somebody shouts "penguin".', 11, 'happiness', { creative: 3, looks: 1 }, 'They were still laughing on the bus.', 'You said nothing for forty seconds. Somebody called it brave.'],
    ['direct', 'Direct a one-act play', '🎬', 'Eleven people, all asking you where to stand.', 14, 'smarts', { creative: 3, smarts: 1, stress: 3 }, 'They all stood in the right place, and it was beautiful.', 'Two of them are not speaking. One has gone home.']
  ],
  sports: [
    ['train', 'Train after school', '🏃', 'Until the lights go off.', 7, null, { fitness: 3 }, 'You were the last one in, again.', ''], ['match', 'Play the match on Saturday', '⚽', 'Against the school with the good shorts.', 7, 'fitness', { fitness: 2, happiness: 5 }, 'You won, and were carried, briefly, and dropped.', 'You lost. There were oranges.'],
    ['captain', 'Stand for captain', '🎖️', 'You have to do the shouting.', 11, 'looks', { looks: 1, happiness: 5, karma: 1 }, 'They gave you the armband. It is too big.', 'They picked somebody louder.']
  ],
  chess: [
    ['puzzle', 'Solve a hundred puzzles', '♟️', 'Mate in three. Allegedly.', 7, null, { smarts: 2 }, 'You see them in the ceiling now.', ''], ['tourney', 'Enter a tournament', '🏆', 'A hall, forty clocks, no talking.', 8, 'smarts', { smarts: 2, happiness: 5 }, 'You beat a boy with a beard.', 'You lost to somebody of six. She was very kind about it.'], ['teach', 'Teach the new ones', '🧒', 'The horse goes like this.', 11, null, { karma: 3, smarts: 1 }, 'They call it the horse now. All of them.', '']
  ],
  science: [
    ['volcano', 'Build a volcano', '🌋', 'It has been done. It has not been done this big.', 8, 'smarts', { smarts: 2, happiness: 4 }, 'They could see it from the road.', 'The ceiling was painted over in the summer.'], ['fair', 'Enter the science fair', '🔬', 'A table, a poster, a question.', 9, 'smarts', { smarts: 3, happiness: 4 }, 'You won. The question was about snails.', 'The snails left in the night.'], ['robot', 'Build a robot', '🤖', 'It is meant to pick up a cup.', 11, 'creative', { smarts: 2, creative: 2 }, 'It picked up the cup, and brought it to you, and waited.', 'It is afraid of the cup.']
  ],
  orchestra: [
    ['practise', 'Practise every day', '🎻', 'The neighbours have asked which day you stop.', 8, null, { creative: 3 }, 'On a Tuesday, it stopped sounding like a gate.', ''], ['concert', 'Play the winter concert', '🎼', 'Everybody\'s parents, in coats.', 8, 'creative', { creative: 2, happiness: 5 }, 'There was a silence at the end, and then there was not.', 'You came in early. So the others did too.'], ['solo', 'Ask for the solo', '🎺', 'Eight bars. Only you.', 11, 'creative', { creative: 3, looks: 1, stress: 3 }, 'Somebody\'s grandmother cried. Not yours. A stranger\'s.', 'Your mouth went dry at bar three.'], ['band', 'Start a band with three of them', '🥁', 'In a garage. The cello has an amplifier.', 13, 'happiness', { creative: 3, happiness: 5 }, 'You played one school dance. They danced.', 'You argued about the name until June.']
  ],
  debate: [
    ['prepare', 'Argue the other side', '📚', 'The one you do not believe.', 11, null, { smarts: 2 }, 'You nearly convinced yourself.', ''], ['compete', 'Go to the finals', '🎤', 'This house believes in homework.', 11, 'smarts', { smarts: 2, looks: 1, happiness: 4 }, 'You won. There is still homework.', 'You said "um" eleven times. Somebody counted.'], ['mock', 'Run a pretend parliament', '🏛️', 'You are the minister for fish.', 13, 'looks', { smarts: 1, looks: 2 }, 'The fish bill passed.', 'There was a walk-out, over the fish.']
  ],
  council: [
    ['elect', 'Stand for president', '🗳️', 'Posters. Biscuits. Promises.', 11, 'looks', { looks: 2, happiness: 5 }, 'You won, on the biscuits.', 'You lost, to a dog. It was a joke that went too far.'], ['dance', 'Organise the dance', '🪩', 'A hall, a budget of forty dollars.', 11, 'smarts', { happiness: 5, karma: 2, stress: 3 }, 'They are still talking about the balloons.', 'The music was somebody\'s uncle.'], ['petition', 'Get up a petition', '✍️', 'About the lunches.', 11, 'karma', { karma: 4, smarts: 1 }, 'There is a second pudding now.', 'It was signed by nine Napoleons.']
  ],
  volunteer: [
    ['visit', 'Visit the old people', '👵', 'They cheat at cards.', 10, null, { karma: 4, happiness: 3 }, 'She taught you to cheat at cards.', ''], ['clean', 'Clean the river', '🏞️', 'Eleven bags, and a bicycle.', 10, null, { karma: 4, fitness: 1 }, 'You saw a fish, on the last day.', ''], ['raise', 'Raise some money', '🪙', 'You are going to sit in a bath of beans.', 11, 'happiness', { karma: 5, happiness: 4 }, 'Four hundred dollars. You smelled of beans until Easter.', 'Nobody wanted to see you in the beans. It hurt a little.']
  ]
};
// [id, part, icon, what they want, stat, difficulty, from age]
const SCHOOL_PARTS = [
  ['lead', 'The lead', '⭐', 'Four hundred lines, and a kiss on the hand.', 'creative', 58, 9], ['villain', 'The villain', '🦹', 'A cloak. They want a laugh, the bad sort.', 'looks', 50, 8], ['funny', 'The funny one', '🤡', 'You fall down the stairs, every night.', 'happiness', 46, 7], ['singer', 'The one who sings', '🎶', 'One song, alone, in a spotlight.', 'creative', 50, 8], ['tree', 'Second tree', '🌳', 'You sway.', 'karma', 12, 7]
];
const SCHOOL_PLAYS = ['The Snow Judge', 'Eleven Princes', 'The Baker of Fenny Halt', 'Mostly Pirates', 'A Ghost at the Wedding', 'The Moon Is Late'];

const clubXp = (s, id) => (s.person.clubXp || {})[id] || 0;
function addClubXp(s, id, v) { s.person.clubXp = s.person.clubXp || {}; s.person.clubXp[id] = Math.min(20, (s.person.clubXp[id] || 0) + v); }
const inClub = (s, id) => inSchool(s.person) && !s.person.prison && s.person.school.clubs.includes(id);

registerPopup('club', (s, id) => {
  if (!inClub(s, id)) return null;
  const c = CLUBS_BY_ID[id];
  const p = s.person;
  const o = CLUB_ACTS[id].map(a => ({ label: a[1], icon: a[2], desc: a[3], fx: Object.entries(a[6]).map(([k, v]) => [`${cap(k)} ${v > 0 ? '+' : ''}${v}`, k === 'stress' && v > 0 ? 'down' : '']), act: 'club_do', args: [id, a[0]], locked: p.age < a[4] ? `From age ${a[4]}.` : usedThisYear(s, `club_${id}_${a[0]}`) ? 'Done this year.' : null }));
  if (id === 'drama') o.unshift({ label: 'Audition for the school play', icon: '🎭', desc: 'Pick a part, and go for it.', act: 'popup_open', args: ['club_play'], locked: usedThisYear(s, 'club_play') ? 'You have had your audition this year.' : null });
  return { title: c.label, icon: '🎒', text: `Everything here once a year.${clubXp(s, id) ? ` Good years so far: ${clubXp(s, id)}. It will count later.` : ''}`, options: o };
});
registerAct('club_do', (s, id, k) => {
  const a = inClub(s, id) && CLUB_ACTS[id].find(x => x[0] === k);
  if (!a || s.person.age < a[4] || usedThisYear(s, `club_${id}_${k}`)) return null;
  markUsed(s, `club_${id}_${k}`);
  const good = !a[5] || statCheck(s.person.stats[a[5]] + clubXp(s, id) * 2 + 8, 48, a[5]);
  const before = effectSnapshot(s);
  adjust(s, good ? a[6] : { happiness: -2 });
  if (good) { addClubXp(s, id, 1); bumpSchool(s, 'popularity', a[5] ? 4 : 1); }
  const text = good ? a[7] : a[8];
  log(s, text, 'school');
  return { ok: good, title: a[1], text: text + effectSummary(s, before), stay: true };
});
registerPopup('club_play', s => (inClub(s, 'drama') ? { title: SCHOOL_PLAYS[(s.year + s.person.birthYear) % SCHOOL_PLAYS.length], icon: '🎭', text: 'The list is on the door. Which part?', options: SCHOOL_PARTS.map(x => { const v = clamp(50 + s.person.stats[x[4]] + clubXp(s, 'drama') * 2 + 8 - x[5], 10, 92); return { label: x[1], icon: x[2], desc: x[3], fx: [[cap(x[4])], [v >= 70 ? 'Likely' : v >= 48 ? 'Could be' : 'A long shot', v < 48 ? 'down' : '']], act: 'club_audition', args: [x[0]], locked: s.person.age < x[6] ? `From age ${x[6]}.` : usedThisYear(s, 'club_play') ? 'Done this year.' : null }; }) } : null));
registerAct('club_audition', (s, id) => {
  const x = SCHOOL_PARTS.find(q => q[0] === id);
  if (!x || !inClub(s, 'drama') || s.person.age < x[6] || usedThisYear(s, 'club_play')) return null;
  markUsed(s, 'club_play');
  const play = SCHOOL_PLAYS[(s.year + s.person.birthYear) % SCHOOL_PLAYS.length];
  if (!statCheck(s.person.stats[x[4]] + clubXp(s, 'drama') * 2 + 8, x[5], x[4])) { adjust(s, { happiness: -4, creative: 1 }); addClubXp(s, 'drama', 1); log(s, `You did not get a part in "${play}". You did the lights.`, 'school'); return { ok: false, title: 'The list', text: 'Your name is not on it. You did the lights instead, and saw every night of it from above, and learned more than any of them.' }; }
  const big = id === 'lead' || id === 'villain' || id === 'singer';
  addClubXp(s, 'drama', big ? 3 : 2); bumpSchool(s, 'popularity', big ? 12 : 5);
  adjust(s, { creative: big ? 4 : 2, looks: big ? 2 : 0, happiness: big ? 11 : 6 });
  log(s, `You played ${x[1].toLowerCase()} in "${play}".`, big ? 'milestone' : 'school');
  return { ok: true, title: 'Opening night', text: { lead: 'You forgot a line, and said a better one. Your family stood up before anybody else did.', villain: 'A small child in row two had to be taken out. It is the best review you will ever have.', funny: 'You fell down the stairs. On the last night you really fell down the stairs. They clapped both.', singer: 'The piano stopped by mistake, and you did not. Nobody breathed.', tree: 'You swayed. An old man told your parents that you had been the best thing in it. He meant it.' }[id] };
});

// What a childhood in a club is worth later on.
const CLUB_START = { esports: ['sports', ['team', 'hands']], actor: ['drama', ['craft', 'camera']], music: ['orchestra', ['writing', 'stage']], politics: ['debate', ['speech', 'policy']], games: ['science', ['code', 'design']], author: ['drama', ['voice', 'plot']] };
const HOBBY_START = { actor: ['acting', 'craft'], music: ['singing', 'stage'], author: ['writing', 'voice'], games: ['gaming', 'design'], comics: ['painting', 'line'], creator: ['gaming', 'charm'], esports: ['gaming', 'hands'] };
function headStart(s, h) {
  const c = CLUB_START[h.id];
  if (c) for (const k of c[1]) if (h.skills[k] !== undefined) h.skills[k] = clamp(h.skills[k] + clubXp(s, c[0]), 0, 60);
  const b = HOBBY_START[h.id];
  const lv = b && s.person.hobbies && s.person.hobbies.levels[b[0]];
  if (lv) h.skills[b[1]] = clamp(h.skills[b[1]] + lv * 3, 0, 60);
  if (h.id === 'music' && s.person.hobbies && s.person.hobbies.levels.guitar) h.skills.writing = clamp(h.skills.writing + s.person.hobbies.levels.guitar * 3, 0, 60);
}

/* ---------------- Locked screens ----------------
   Everything is on the menu from birth. A locked one says how to open it. */

const TAB_NEEDS = {
  hobbies: ['Hobbies', 'Opens at 6.'], lifestyle: ['Lifestyle', 'Opens at 6.'], heirs: ['Will and trust', 'Opens at 18.'], love: ['Love', 'Opens at 18.'], tree: ['Family tree', 'Opens at 4.'], pets: ['Pets', 'Opens at 4.'], school: ['School', 'Opens at 5.'], hustles: ['Hustles', 'Opens at 13.'], business: ['Business', 'Opens at 18. Bring money.'], boardroom: ['Boardroom', 'Opens at 18. Take a business public.'], corporate: ['Companies', 'Opens at 18. Buy shares, a board seat, or the whole thing.'],
  sport: ['Sport', 'Opens at 6. Start before 25.'], fame: ['Fame', 'Opens at 13.'], bank: ['Bank', 'Opens at 16.'], invest: ['Investing', 'Opens at 18.'], property: ['Property', 'Opens at 16.'], estate: ['Building', 'Opens at 18. Buy land, and build on it.'], money: ['Money', 'Opens as you grow up.'],
  mall: ['Shops', 'Opens at 5.'], garage: ['Garage', 'Opens at 14.'], travel: ['Travel', 'Opens at 16.'], crown: ['The Crown', 'Be born to it, or marry into it.'], house: ['The House', 'Opens when your family is worth millions.'], giving: ['Giving', 'Found a House first.'], office: ['Office', 'Found a House first.'],
  streets: ['Robberies and crew', 'Opens at 11, with Street Smarts of 12. Try some mischief.'], law: ['Law', 'Opens at 18, with your first tax return. Or sooner, if the law notices you.'], gigs: ['Small jobs', 'Opens at 14, with Street Smarts of 12.'], outfit: ['Your gang', 'Opens at 16, with Street Smarts of 25.'], turf: ['Territory', 'Join a gang first, or start your own.'], rackets: ['Illegal businesses', 'Opens at 18, with Street Smarts of 28.'], wash: ['Launder money', 'Opens when you have dirty money.'], career: ['Career', 'Opens as you grow up.'], legacy: ['Legacy', 'Opens as you grow up.']
};
registerPopup('tab_locked', (s, id) => { const x = TAB_NEEDS[id]; return x && { title: x[0], icon: TAB_ICONS[id] || '🔒', text: `🔒 ${x[1]}`, options: [], close: 'Not yet, then' }; });
