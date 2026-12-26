/* ============================================================
   SECOND CHANCE - sport: from a wet pitch to the final, and after

   person.sport = null | { id, role: 'player' | 'coach' | 'talk',
     talent (hidden, 15-99), skill, form, tired, fans, tier 0-4, club,
     pay, left (contract years), out (seasons to miss), offer, play,
     seasons: [[age, club, tier, result]], titles, caps, cup, peak }
   A season is three moments. Unplayed seasons are settled at year end.
   Six sports share one engine; only the words and ages differ.
   ============================================================ */

// [name, icon, line, family of moments, from age, best until, over at, pay factor, what the levels are called]
const SPORTS = {
  football: ['Football', '⚽', 'Eleven of you, one of it.', 'team', 6, 29, 37, 1.2, ['Saturday mornings', 'The reserves', 'Second division', 'First division', 'The best club there is']],
  basketball: ['Basketball', '🏀', 'Squeaking, and then silence, and then a net.', 'team', 7, 29, 38, 1.1, ['The gym on Mill Lane', 'A small league', 'The second league', 'The first league', 'The champions']],
  tennis: ['Tennis', '🎾', 'You, a line, and somebody who disagrees about it.', 'solo', 6, 28, 36, 0.9, ['The public courts', 'Small tournaments', 'The tour', 'Top fifty', 'Top five']],
  running: ['Running', '👟', 'It is only falling, over and over, on purpose.', 'solo', 8, 28, 36, 0.45, ['Round the park', 'County races', 'National races', 'The great stadiums', 'The fastest there is']],
  boxing: ['Boxing', '🥊', 'Two people who are frightened of the same thing.', 'ring', 11, 30, 38, 1, ['The gym under the arches', 'Club nights', 'On the bill', 'Top of the bill', 'The belt']],
  racing: ['Motor racing', '🏎️', 'A chair, travelling at two hundred miles an hour.', 'track', 8, 32, 43, 1.3, ['Go-karts, in the rain', 'The junior series', 'The second series', 'The grid', 'The front of the grid']]
};
const TIER_NEED = [0, 46, 65, 77, 88];
const TIER_PAY = [0, 11000, 68000, 390000, 2100000];
const CLUB_ENDS = ['Rovers', 'Harriers', 'Lamplighters', 'Dockers', 'Orient Street', 'Kestrels', 'Wanderers', 'Foundry', 'Old Boys', 'Saints of Mercy'];

// [text, [reply, stat or 'skill', good, bad] x3]. {c} is somebody near you.
const SPORT_MOMENTS = {
  team: [
    ['Last minute. The ball has come to you. {c} is free, and shouting.', ['Give it to {c}', 'karma', '{c} scored. {c} ran straight past everybody, to you.', '{c} was not as free as {c} had thought.'], ['Take it yourself', 'skill', 'There was a moment with no noise in it. Then there was a great deal.', 'It is still going up, that ball.'], ['Go down, holding your knee', 'crime', 'He pointed to the spot. You did not look at anybody.', 'He had seen it. Everybody had seen it. There is a song about it.']],
    ['You are two down at half-time. Nobody is saying anything. Somebody is peeling an orange.', ['Say something', 'looks', 'You do not remember what you said. {c} has it written on a wall at home.', 'You said it was only a game. It was the wrong thing to say.'], ['Throw a boot', 'fitness', 'It hit the clock. You won by three. Nobody has mended the clock.', 'It hit {c}.'], ['Draw it on the wall, with chalk', 'smarts', 'Two arrows and a cross. It was so simple.', 'It was a very good drawing. It looked like a horse.']],
    ['The other one is faster than you. He has gone past you twice, and smiled.', ['Pull his shirt', 'crime', 'Only a little. Only once. He did not smile after that.', 'It came off. The whole shirt. You were sent off, holding it.'], ['Stand half a yard further back', 'smarts', 'He ran straight into the place where you were.', 'He used the half a yard.'], ['Run', 'fitness', 'Your lungs were on the grass, but so was he.', 'He went past a third time. He did not smile. That was worse.']],
    ['They have put you on the bench. It is raining on the bench.', ['Knock on the door, on Monday', 'looks', '"I wondered when you would come," he said.', '"Next Saturday," he said. He did not say which.'], ['Stay behind every night, until it is dark', 'skill', 'He never said that he had seen you. On Saturday your name was at the top.', 'You were tired by Saturday. He could see that.'], ['Sing, on the bench', 'happiness', 'By the end the whole stand was singing it. He had to put you on.', 'You lost. You were singing.']],
    ['A shirt has been left out for you, with an armband on it. {c} wore it for nine years.', ['Give it back to {c}', 'karma', '{c} put it on your arm, and pulled it tight.', '{c} took it. It was awkward until March.'], ['Put it on', 'skill', 'It is only a piece of cloth. You played like two people.', 'It is only a piece of cloth. It weighed about a ton.'], ['Ask {c} what it is like', 'smarts', '"Lonely," said {c}. Then {c} told you how to do it.', '"You will find out," said {c}. You did.']]
  ],
  solo: [
    ['You are one point, one step, one breath away. Your hand has started to shake.', ['Look at it, until it stops', 'smarts', 'It stopped. It was interested, as well.', 'It did not like being looked at.'], ['Go now, shaking', 'skill', 'It turns out that you can do it shaking.', 'It went everywhere.'], ['Tie your shoe', 'crime', 'You tied it for a very long time. By the end it was the other one who was shaking.', 'You were given a warning. For a shoe.']],
    ['It is thirty-nine degrees. The other one has asked for an umbrella.', ['Stay out in it', 'fitness', 'You stood in the sun, and smiled. It was all over in an hour.', 'You remember the first half very clearly.'], ['Ask for a bigger umbrella', 'looks', 'Everybody laughed, even the other one, and something came loose.', 'There were no bigger umbrellas.'], ['Slow everything down', 'smarts', 'You played it like a very long lunch.', 'You slowed down. Then you could not find the other gear.']],
    ['Your coach has written one word on a piece of paper, and folded it. You are not to open it until you are losing.', ['Open it now', 'smarts', 'It said "Breathe".', 'It said "Not yet".'], ['Open it when you are losing', 'happiness', 'It said "Again". You have it in a frame.', 'It had been raining. It said "Bl".'], ['Never open it', 'skill', 'You won. It is still folded. Neither of you has ever mentioned it.', 'You lost, and opened it. It said "Open this".']],
    ['There are four people watching. One of them is asleep.', ['Do it for the one who is asleep', 'happiness', 'She woke up for the end. She said that it was wonderful.', 'She did not wake up.'], ['Do it as if there were forty thousand', 'skill', 'Three people stood up. It sounded like more.', 'You bowed. There was a cough.'], ['Learn something, quietly', 'smarts', 'You tried the thing that you never try. It works.', 'You tried the thing that you never try. That is why.']],
    ['The line judge has it wrong. In your favour. Only you saw.', ['Say so', 'karma', 'You lost the point. The whole place stood up. You did not lose another.', 'You lost the point, and then the rest of them.'], ['Say nothing', 'crime', 'You won. It is on the shelf. You have turned it to face the wall.', 'You could not stop thinking about it, and it showed.'], ['Offer to play it again', 'looks', 'The other one laughed, and shook your hand over it, and then you won it anyway.', 'You played it again. That was generous of you.']]
  ],
  ring: [
    ['He has looked at you, at the weighing, for four minutes. He has not blinked.', ['Blink', 'happiness', 'You blinked, and grinned. Somebody at the back laughed. He did not know what to do with his face.', 'You blinked. They have made it into a poster.'], ['Look back', 'crime', 'You thought about soup. You could have gone on all day.', 'You thought about him. That was the mistake.'], ['Ask how his mother is', 'karma', 'She is not very well. You talked for some time. It was a much cleaner fight.', '"What about my mother?" he said.']],
    ['Round seven. You cannot see out of the left one.', ['Turn, so that it does not matter', 'smarts', 'You fought the whole of the seventh in profile, like a coin.', 'He could see out of both of his.'], ['Carry on as you are', 'fitness', 'He got tired of hitting you just before you got tired of it.', 'It was stopped. You were still arguing with a post.'], ['Listen for his feet', 'skill', 'He drags the right one, before the big one. You were not there when it came.', 'It was very loud in there.']],
    ['Somebody in a good coat would like it to end in the fourth. There is an envelope.', ['Give it back', 'karma', 'You won in the third. You have looked under your car every morning since.', 'You gave it back. Then you lost, fairly, in the fourth. Nobody has ever believed you.'], ['Go to the police', 'smarts', 'There were nine of them, in the end, in good coats.', 'The sergeant had a good coat.'], ['Win, very loudly', 'skill', 'You could hear a chair fall over, at the back.', 'You had not been told that the other one had an envelope as well.']],
    ['You are six pounds over. It is Thursday. There is a cake.', ['Run, in a coat', 'fitness', 'You made it with an ounce to spare, and had the cake on Saturday.', 'You made it. You had left most of yourself in the coat.'], ['Move up a weight', 'skill', 'They were slower up there. It was like fighting wardrobes.', 'They were wardrobes.'], ['Hide the scales', 'crime', 'They used somebody\'s bathroom scales. You are six pounds lighter, in Mrs Bell\'s bathroom.', 'They had other scales.']]
  ],
  track: [
    ['It has started to rain. Only on one corner.', ['Stay out, on the wrong tyres', 'skill', 'You went round that corner nine times, like somebody carrying a tray of glasses.', 'You went round it eight times.'], ['Come in, now', 'smarts', 'You were the only one. You sat there feeling foolish for a lap and a half.', 'It stopped.'], ['Follow the old man in front', 'karma', 'He has driven it for twenty years. He took a line that is not there.', 'He was going in for petrol.']],
    ['There is a gap. It is exactly the size of your car. It will not be there for long.', ['Go', 'skill', 'You both breathed in.', 'It was the size of your car, less a mirror, and a wheel.'], ['Wait for the next one', 'smarts', 'It came a lap later. It was the size of a bus.', 'There was not a next one.'], ['Pretend to go', 'crime', 'He moved over to shut it, and left the other side open, like a door.', 'He did not look in his mirrors. He never does.']],
    ['The car is making a noise. It is a small noise. It was not making it yesterday.', ['Tell them on the radio', 'smarts', 'It was a spanner. Somebody had been looking for it.', 'They told you to turn the radio off.'], ['Drive round the noise', 'fitness', 'Fourth gear only, for thirty laps. Your arm was the size of a leg.', 'It became a large noise.'], ['Be kind to it', 'karma', 'You talked to it, all the way home. It stopped, for good, an inch past the line.', 'It did not want kindness. It wanted oil.']],
    ['The team would like you to let {c} past.', ['Let {c} past', 'karma', '{c} pulled over, two races later, and waved you through. Nobody had asked.', '{c} won by the width of a hand. {c} thanked the engineers.'], ['The radio is not working', 'crime', 'It has not worked since. It is extraordinary, how it only ever breaks on Sundays.', 'They could hear you humming.'], ['Go faster, so that {c} cannot', 'skill', 'They could hardly complain. They did, for an hour, and then somebody opened a bottle.', 'You both went off, at the same place, waving.']]
  ]
};
const SEASON_END = [
  ['Champions', 'You were lifted up, and from up there you could see your own family, very small, trying to find the way down.', 'You won it, {t}.'],
  ['A very good season', 'People have started to say your name before you have done anything.', null],
  ['A season', 'There were good Saturdays, and there was February.', null],
  ['A bad one', 'Somebody in the street said, "Never mind." You had been buying milk. You had not been minding.', null]
];
const TRAIN_ACTS = {
  extra: ['Stay behind', '🌙', 'Until somebody turns the lights off.', 'Skill, and tiredness'], gym: ['Get stronger', '🏋️', 'The boring part. It is most of it.', 'Fitness, form'], coach: ['Listen to the coach', '📋', 'He has said it before. Hear it this time.', 'Skill, form'],
  watch: ['Watch it all back', '📼', 'You always look slower than you felt.', 'Skill, smarts'], rest: ['Rest', '🛌', 'It is training. Tell everybody that it is training.', 'Less tired'], kids: ['Teach the little ones', '🧒', 'On Sundays. One of them bites.', 'Fans, karma'], shoe: ['Your face, on a shoe', '👟', 'You have to look at the shoe as if it had saved you.', 'Money']
};
const TRAIN_CAP = 3;

/* ---------------- Reading it ---------------- */

const sportOf = s => s.person.sport;
const isPro = s => { const x = sportOf(s); return !!x && ((x.role === 'player' && x.tier >= 2) || x.role !== 'player'); };
function sportPay(s) { const x = sportOf(s); return x && x.pay && !s.person.prison ? Math.round(takeHome(x.pay) * (x.role === 'player' && x.agent ? 0.92 : 1)) : 0; }
function sportFame(s) { const x = sportOf(s); return x ? Math.round(x.fans * [0.05, 0.15, 0.4, 0.8, 1][Math.max(x.tier, (x.peak || 0) - 1)]) : 0; }
function sportTitle(s) {
  const x = sportOf(s);
  if (!x) return null;
  const n = SPORTS[x.id][0];
  return x.role === 'coach' ? `${n} coach` : x.role === 'talk' ? `${n}, on television` : x.tier >= 2 ? ({ football: 'Footballer', basketball: 'Basketball player', tennis: 'Tennis player', running: 'Runner', boxing: 'Boxer', racing: 'Racing driver' })[x.id] : null;
}
const capOf = x => 21 + x.talent * 0.72;
const TALENT_WORDS = [[88, 'He has stopped writing. He is just watching you.'], [74, '"Where did you get this one?" he said, to nobody.'], [58, '"Yes," he said. "There is something there."'], [42, '"Works hard," he wrote. He underlined it, kindly.'], [0, '"Lovely manners," he wrote.']];
const talentLine = x => TALENT_WORDS.find(w => x.talent >= w[0])[1];
const isTeam = x => SPORTS[x.id][3] === 'team';
// Real clubs, by level: the best, the first division, the second, the small ones.
const CLUBS = {
  football: [['Dulwich Hamlet', 'FC United of Manchester', 'Clapton', 'Detroit City', 'Gokulam Kerala', 'Hashtag United', 'Bohemians', 'Forest Green Rovers', 'Barnet', 'Sutton United', 'Altrincham', 'Shelbourne', 'Partick Thistle', 'Cork City', 'Boreham Wood', 'Maidstone United', 'Eastleigh', 'Yeovil Town', 'Gateshead', 'Rochdale', 'Solihull Moors', 'Halifax Town'], ['Wrexham', 'Leeds United', 'Sunderland', 'Millwall', 'Norwich City', 'Sheffield Wednesday', 'Middlesbrough', 'Preston North End', 'Portsmouth', 'Derby County', 'Queens Park Rangers', 'Bristol City', 'Swansea City', 'Cardiff City', 'Hull City', 'Coventry City', 'Stoke City', 'Luton Town', 'Blackburn Rovers', 'Watford', 'Plymouth Argyle', 'Oxford United'],
    ['Everton', 'Fulham', 'Brighton', 'Real Betis', 'Sevilla', 'Lyon', 'Marseille', 'Roma', 'Lazio', 'Fiorentina', 'Ajax', 'Benfica', 'Porto', 'Celtic', 'Inter Miami', 'LA Galaxy', 'Mumbai City', 'Mohun Bagan', 'Boca Juniors', 'Flamengo', 'Galatasaray', 'Al Nassr'], ['Real Madrid', 'Barcelona', 'Manchester United', 'Manchester City', 'Liverpool', 'Arsenal', 'Chelsea', 'Tottenham Hotspur', 'Bayern Munich', 'Borussia Dortmund', 'Juventus', 'Inter Milan', 'AC Milan', 'Paris Saint-Germain', 'Atletico Madrid', 'Newcastle United', 'Aston Villa', 'Napoli', 'Bayer Leverkusen', 'RB Leipzig', 'Monaco', 'Atalanta']],
  basketball: [['London Lions', 'Newcastle Eagles', 'Taipei Fubon Braves', 'Vancouver Bandits', 'Leicester Riders', 'Bristol Flyers', 'Sheffield Sharks', 'Surrey Scorchers', 'Cheshire Phoenix', 'Ottawa Blackjacks', 'Calgary Surge', 'Plymouth City Patriots', 'Manchester Basketball', 'Caledonia Gladiators', 'Edmonton Stingers', 'Niagara River Lions'], ['Real Madrid Baloncesto', 'Olympiacos', 'Panathinaikos', 'Fenerbahce', 'Maccabi Tel Aviv', 'Alba Berlin', 'Zalgiris Kaunas', 'Perth Wildcats', 'Sydney Kings', 'Melbourne United', 'Alvark Tokyo', 'Virtus Bologna', 'Partizan', 'Crvena zvezda', 'ASVEL', 'Baskonia', 'Valencia Basket', 'Anadolu Efes'],
    ['Charlotte Hornets', 'Detroit Pistons', 'Orlando Magic', 'Indiana Pacers', 'Utah Jazz', 'Portland Trail Blazers', 'Atlanta Hawks', 'New Orleans Pelicans', 'Sacramento Kings', 'Washington Wizards', 'Memphis Grizzlies', 'Toronto Raptors', 'Houston Rockets', 'Brooklyn Nets'], ['Los Angeles Lakers', 'Boston Celtics', 'Golden State Warriors', 'Chicago Bulls', 'New York Knicks', 'Miami Heat', 'Philadelphia 76ers', 'Dallas Mavericks', 'Denver Nuggets', 'Milwaukee Bucks', 'Phoenix Suns', 'LA Clippers', 'San Antonio Spurs', 'Cleveland Cavaliers', 'Oklahoma City Thunder', 'Minnesota Timberwolves']]
};
const newClub = (id, tier) => (CLUBS[id] && tier >= 1 ? pick(CLUBS[id][clamp(tier, 1, 4) - 1]) : `${pick(CITIES)} ${pick(CLUB_ENDS)}`);
function sportStart(s, id) {
  const p = s.person;
  const d = SPORTS[id];
  return p.prison ? 'You are inside.' : p.sport && p.sport.role !== 'player' ? 'You have done your running.' : p.age < d[4] ? `From age ${d[4]}.` : p.age > 24 ? 'They start at nine. You are welcome to watch.' : id === 'racing' && p.background === 'poor' && p.money < 4000 ? 'A kart costs $4,000, and so does everything on it.' : null;
}
registerPopup('sport_new', s => ({ title: 'Take up a sport', icon: '🏅', text: 'One at a time. The good ones start small, in the rain.', options: Object.entries(SPORTS).map(([id, d]) => ({ label: d[0], icon: d[1], desc: d[2], act: 'sport_join', args: [id], locked: sportOf(s) && sportOf(s).id === id ? 'You do this already.' : sportStart(s, id) })) }));
registerAct('sport_join', (s, id) => {
  if (!SPORTS[id] || sportStart(s, id) || (sportOf(s) && sportOf(s).id === id) || usedThisYear(s, 'sport_join')) return null;
  markUsed(s, 'sport_join');
  const p = s.person;
  const old = sportOf(s);
  if (id === 'racing' && p.background === 'poor') p.money -= 4000;
  // A second sport keeps your legs, not your touch.
  p.sport = freshSport(id, Math.round((rand(15, 99) + rand(15, 99)) / 2), clamp(14 + p.stats.fitness * 0.14 + (p.age - SPORTS[id][4]) * 0.7 + (old ? old.skill * 0.15 : 0), 10, 42));
  adjust(s, { happiness: 4, fitness: 1 });
  log(s, `You took up ${SPORTS[id][0].toLowerCase()}.`, 'sport');
  return { ok: true, title: SPORTS[id][0], text: `They gave you a shirt that came down to your knees. ${talentLine(p.sport)}`, stay: true };
});
function freshSport(id, talent, skill) { return { id, role: 'player', talent, skill, form: 50, tired: 15, fans: 0, tier: 0, bond: 55, agent: false, market: [], seen: [], club: isTeam({ id }) ? `${pick(CITIES)} Juniors` : null, pay: 0, left: 0, out: 0, offer: null, play: null, seasons: [], titles: 0, caps: 0, cup: 0, peak: 0, mate: firstNameFor(pick(['male', 'female'])) }; }

/* ---------------- Training ---------------- */

function trainBlock(s, k) {
  const x = sportOf(s);
  return !x || x.role !== 'player' ? 'You have stopped.' : s.person.prison ? 'You are inside.' : usedThisYear(s, 'tr_' + k) ? 'Done this year.' : (s.used.training || 0) >= TRAIN_CAP ? 'Three a year. The body does the rest.' : x.out && !['rest', 'watch', 'shoe', 'kids'].includes(k) ? 'You are injured.' : k === 'shoe' && (x.tier < 2 || x.fans < 25) ? 'They would like more people to know who you are.' : null;
}
registerAct('sport_train', (s, k) => {
  const t = TRAIN_ACTS[k];
  if (!t || trainBlock(s, k)) return null;
  const x = sportOf(s);
  markUsed(s, 'tr_' + k);
  s.used.training = (s.used.training || 0) + 1;
  const learn = v => { const room = Math.max(0, capOf(x) - x.skill); const g = Math.min(room, v * (0.4 + room / 40)); x.skill = clamp(x.skill + g, 0, 100); return Math.round(g * 10) / 10; };
  const was = x.skill;
  let text = '';
  if (k === 'extra') { learn(2.6); x.tired = clamp(x.tired + 14, 0, 100); text = pick(['The groundsman has given you a key. He says that it is easier.', 'Two hundred times, against the same wall. The wall has begun to give.']); }
  if (k === 'gym') { learn(0.8); x.form = clamp(x.form + 7, 0, 100); x.tired = clamp(x.tired + 8, 0, 100); adjust(s, { fitness: 3 }); text = 'You carried a very heavy thing from one side of a room to the other. Then you carried it back.'; }
  if (k === 'coach') { learn(1.8); x.form = clamp(x.form + 5, 0, 100); text = pick(['"Left foot," he said. He has been saying it for years. It was the left foot.', 'He moved your elbow an inch. You would like all of those years back.']); }
  if (k === 'watch') { learn(1.3); adjust(s, { smarts: 1 }); text = 'You watched one second of it for an hour. There it was.'; }
  if (k === 'rest') { x.tired = clamp(x.tired - 34, 0, 100); x.form = clamp(x.form + 3, 0, 100); adjust(s, { stress: -6, health: 2 }); text = 'You slept in the afternoon, with the curtains shut, like a cat.'; }
  if (k === 'kids') { x.fans = clamp(x.fans + 3, 0, 100); adjust(s, { karma: 4, happiness: 4 }); text = 'The one who bites has asked for your autograph. It was a trick.'; }
  if (k === 'shoe') { const v = Math.round(TIER_PAY[x.tier] * 0.18 * x.fans / 50 * SPORTS[x.id][7]); s.person.money += Math.round(takeHome(v)); x.fans = clamp(x.fans - 1, 0, 100); adjust(s, { karma: -1 }); text = `Forty-one times. "Now love it," said the man. ${fmtMoney(takeHome(v))}, after tax.`; }
  const up = Math.round((x.skill - was) * 10) / 10;
  return { ok: true, title: t[0], text: text + (up > 0 ? ` (Skill +${up})` : ['extra', 'coach', 'watch'].includes(k) ? ' You are about as good as you are going to be. It is quite a peaceful feeling.' : ''), stay: true };
});

/* ---------------- A season ---------------- */

function seasonBlock(s) { const x = sportOf(s); return !x || x.role !== 'player' ? 'You have stopped.' : s.person.prison ? 'You are inside.' : x.out ? `You are injured. ${x.out > 1 ? `${x.out} seasons.` : 'Next year.'}` : x.done === s.person.age ? 'It is over for this year.' : null; }
registerAct('sport_season', s => {
  if (seasonBlock(s)) return null;
  const x = sportOf(s);
  if (!x.play) x.play = { order: newMoments(x), step: 0, edge: 0, line: null };
  return { popup: 'season' };
});
registerPopup('season', s => {
  const x = sportOf(s);
  if (!x || !x.play) return null;
  const q = SPORT_MOMENTS[SPORTS[x.id][3]][x.play.order[x.play.step]];
  if (!q) return null;
  const f = t => t.replace(/\{c\}/g, esc(x.mate));
  return { title: `${SPORTS[x.id][0]}, moment ${x.play.step + 1} of 3`, icon: SPORTS[x.id][1], text: '', html: `${x.play.line ? `<p class="result-text">${f(x.play.line)}</p>` : ''}<p class="result-text">${f(q[0])}</p>`, options: q.slice(1).map((r, i) => ({ label: f(r[0]), fx: [[r[1] === 'skill' ? 'Skill' : r[1] === 'crime' ? 'Street Smarts' : cap(r[1])]], act: 'season_reply', args: [i] })), close: null };
});
registerAct('season_reply', (s, i) => {
  const x = sportOf(s);
  if (!x || !x.play || seasonBlock(s)) return null;
  const q = SPORT_MOMENTS[SPORTS[x.id][3]][x.play.order[x.play.step]];
  const r = q && q[i + 1];
  if (!r) return null;
  const v = r[1] === 'skill' ? 50 + (x.skill - TIER_NEED[x.tier]) * 1.2 : s.person.stats[r[1]];
  const good = statCheck(v, 48, r[1] === 'skill' ? 'fitness' : r[1]);
  x.play.edge += good ? 4 : -4;
  if (r[1] === 'crime') adjust(s, { karma: -2 });
  if (r[1] === 'karma' && good) adjust(s, { karma: 2 });
  x.play.line = good ? r[2] : r[3];
  if (++x.play.step < 3) return { popup: 'season' };
  const line = x.play.line.replace(/\{c\}/g, x.mate);
  const e = settleSeason(s, x.play.edge);
  return { ok: e[0] < 2, title: SEASON_END[e[0]][0], text: `${line} ${SEASON_END[e[0]][1]}${e[1] ? ' ' + e[1] : ''}` };
});
// Returns [0 champions .. 3 bad, extra line].
function settleSeason(s, edge) {
  const p = s.person;
  const x = sportOf(s);
  x.play = null;
  x.done = p.age;
  const v = x.skill - TIER_NEED[x.tier] + (x.tier ? 0 : -24) + (x.form - 50) * 0.16 - Math.max(0, x.tired - 55) * 0.12 + edge + rand(-9, 9);
  const r = v > 23 ? 0 : v > 9 ? 1 : v > -5 ? 2 : 3;
  x.form = clamp(Math.round(x.form * 0.6 + [78, 64, 48, 28][r] * 0.4), 5, 95);
  x.fans = clamp(x.fans + [11, 5, 0, -4][r] * (x.tier ? 1 : 0.3), 0, 100);
  x.tired = clamp(x.tired + 12, 0, 100);
  const pos = finishTable(s, x, r);
  x.seasons.push([p.age, x.club, x.tier, r, pos, x.table.of]);
  if (x.seasons.length > 30) x.seasons.shift();
  adjust(s, { happiness: [10, 5, 1, -5][r], fitness: 2, stress: x.tier >= 2 ? 3 : 0 });
  let extra = `You finished ${nth(pos)} of ${x.table.of}, with ${x.table.pts} points.`;
  if (r === 0) { if (x.tier) x.titles++; log(s, x.tier >= 2 ? `You won ${isTeam(x) ? `the league with ${x.club}` : `it all, at ${SPORTS[x.id][0].toLowerCase()}`}. There was a bus with no roof.` : `You won a cup, for ${SPORTS[x.id][0].toLowerCase()}. It is the size of an egg.`, x.tier >= 2 ? 'milestone' : 'sport'); }
  // Prize money for people who play alone.
  if (!isTeam(x) && x.tier) x.pay = Math.round(TIER_PAY[x.tier] * SPORTS[x.id][7] * [1.7, 1.1, 0.7, 0.35][r]);
  const hurt = chance((x.id === 'boxing' ? 0.09 : x.id === 'racing' ? 0.06 : 0.05) + Math.max(0, x.tired - 45) / 260 + Math.max(0, p.age - 30) * 0.008);
  if (hurt) {
    const bad = chance(0.18);
    x.out = bad ? 2 : 1;
    x.skill = clamp(x.skill - (bad ? 7 : 2), 0, 100);
    if (bad) x.talent = clamp(x.talent - 8, 10, 99);
    adjust(s, { health: bad ? -12 : -5, happiness: -8 });
    extra += bad ? ' In the last week something went, with a sound like a cupboard. Two years, they think.' : ' In the last week you landed badly. You will miss the next one.';
    log(s, bad ? 'A bad injury. They do not know. They have drawn you a picture of a knee.' : 'You are injured, and will miss a season.', 'health');
  }
  // Somebody has been watching.
  const up = x.tier + 1;
  if (!hurt && up < 5 && r <= 2 && x.skill >= TIER_NEED[up] - (r === 0 ? 3 : 0) && p.age >= [0, 14, 16, 17, 18][up] && chance(0.75)) makeOffer(s, up);
  else if (!hurt && x.tier >= 2 && isTeam(x) && r <= 1 && chance(0.35)) makeOffer(s, x.tier);
  if (x.offer) extra += ` There is somebody in a long coat by the gate. ${x.offer.club ? `${x.offer.club} would like to talk.` : 'They think that you should turn up at bigger things.'}`;
  return [r, extra.trim()];
}
function makeOffer(s, tier) { const x = sportOf(s); x.offer = { tier, club: isTeam(x) ? newClub(x.id, tier) : null, pay: Math.round(TIER_PAY[tier] * SPORTS[x.id][7] * (0.8 + x.fans / 220 + Math.random() * 0.3)), years: rand(2, 4), asked: false }; }
registerPopup('sport_offer', s => {
  const x = sportOf(s);
  const o = x && x.offer;
  if (!o) return null;
  return { title: o.club || SPORTS[x.id][8][o.tier], icon: '✍️', text: `${SPORTS[x.id][8][o.tier]}. ${isTeam(x) ? `${fmtMoney(o.pay)} a year, for ${o.years} years.` : `Somebody good would expect to win about ${fmtMoney(TIER_PAY[o.tier] * SPORTS[x.id][7])} a year.`}${o.tier >= 2 ? ' It is all day, every day.' : ''}${o.tier >= 2 && s.person.job && !s.person.job.partTime ? ' You would have to leave your job.' : ''}`, options: [
    { label: isTeam(x) ? 'Sign' : 'Say yes', icon: '🖊️', act: 'sport_sign', args: ['yes'] }, ...(isTeam(x) && o.tier ? [{ label: 'Ask for more', icon: '💬', desc: 'Say a number, and then say nothing.', act: 'sport_sign', args: ['more'], locked: o.asked ? 'You have asked.' : null }] : []), { label: 'Stay where you are', icon: '🏡', act: 'sport_sign', args: ['no'] }], close: 'Think about it' };
});
registerAct('sport_sign', (s, w) => {
  const x = sportOf(s);
  const p = s.person;
  const o = x && x.offer;
  if (!o || p.prison || (w === 'more' && o.asked)) return null;
  if (w === 'more') { o.asked = true; if (statCheck((p.stats.smarts + p.stats.looks) / 2 + x.fans * 0.15, 52, 'looks')) { o.pay = Math.round(o.pay * 1.28); return { ok: true, title: 'A long silence', text: `He looked at the ceiling. "${fmtMoney(o.pay)}," he said. You had been about to say yes to the first one.` }; } if (chance(0.25)) { x.offer = null; return { ok: false, title: 'A long silence', text: 'He put the lid back on his pen. It clicked.' }; } return { ok: false, title: 'A long silence', text: '"No," he said, quite cheerfully. The first number is still there.' }; }
  x.offer = null;
  if (w === 'no') { x.fans = clamp(x.fans + (x.tier >= 2 ? 6 : 1), 0, 100); adjust(s, { karma: 2 }); return { ok: true, title: 'You stayed', text: x.club ? 'They have hung a sheet over the bridge, with your name on it. It is spelt wrong.' : 'You will know when it is time.' }; }
  signSport(s, o);
  return { ok: true, title: o.club || SPORTS[x.id][8][o.tier], text: o.tier >= 2 ? 'You held up a shirt, and smiled for eleven photographers. Then you went and sat in the car, and rang home.' : 'They gave you a locker. It has somebody else\'s name on it.' };
});
function signSport(s, o) {
  const x = sportOf(s);
  const first = o.tier >= 2 && x.peak < 2;
  x.tier = o.tier; x.peak = Math.max(x.peak, o.tier); x.club = o.club; x.left = o.years; x.pay = isTeam(x) ? o.pay : Math.round(TIER_PAY[o.tier] * SPORTS[x.id][7] * 0.6); x.mate = firstNameFor(pick(['male', 'female']));
  if (o.tier >= 2 && s.person.job && !s.person.job.partTime) endJob(s, 'resigned');
  adjust(s, { happiness: 8 });
  log(s, first ? `You are paid to do it now. ${o.club ? `You signed for ${o.club}.` : `${SPORTS[x.id][0]} is your job.`}` : o.club ? `You signed for ${o.club}.` : `You moved up: ${SPORTS[x.id][8][o.tier].toLowerCase()}.`, first || o.tier === 4 ? 'milestone' : 'sport');
}

/* ---------------- For the country ---------------- */

const cupYear = s => s.year % 4 === 2;
function cupBlock(s) { const x = sportOf(s); return !x || x.role !== 'player' || s.person.prison ? 'You have stopped.' : x.tier < 3 || x.skill < 77 ? 'They take the very best.' : !cupYear(s) ? 'Once every four years.' : x.out ? 'You are injured. You will watch it with your leg on a chair.' : usedThisYear(s, 'cup') ? 'It is over.' : null; }
registerPopup('cup', s => (cupBlock(s) ? null : { title: 'For the country', icon: '🏟️', text: 'You have got as far as the final. It has gone quiet. They are all looking at you. It is just one more time, the thing that you have done ten thousand times.', options: [{ label: 'Do what you always do', icon: '🧘', act: 'cup_go', args: [0], fx: [['Skill']] }, { label: 'Do something nobody has ever seen', icon: '✨', act: 'cup_go', args: [1], fx: [['Creative'], ['A long shot', 'down']] }, { label: 'Look for your family first', icon: '👪', act: 'cup_go', args: [2], fx: [['Happiness']] }], close: null }));
registerAct('cup_go', (s, i) => {
  if (cupBlock(s)) return null;
  const x = sportOf(s);
  markUsed(s, 'cup');
  x.caps++;
  const v = [x.skill - 32, s.person.stats.creative - 16, s.person.stats.happiness - 14][i];
  if (v === undefined) return null;
  if (statCheck(v, 52, ['fitness', 'creative', 'karma'][i])) {
    x.cup++; x.fans = clamp(x.fans + 25, 0, 100); adjust(s, { happiness: 20, stress: -10 }); s.person.legacyBonus = (s.person.legacyBonus || 0) + 25;
    log(s, `You won it for the whole country, at ${SPORTS[x.id][0].toLowerCase()}. They rang the bells.`, 'milestone');
    return { ok: true, title: 'The whole country', text: ['You did what you always do. Eleven million people screamed, and you did not hear one of them.', 'Nobody had ever seen it. They have named it after you. Children break their arms doing it.', 'They were in row nine. Your mother had her hands over her eyes. So she missed it.'][i] };
  }
  x.fans = clamp(x.fans + 6, 0, 100); adjust(s, { happiness: -10, stress: 6 });
  log(s, 'You lost the final, for your country.', 'sport');
  return { ok: false, title: 'So close', text: 'It hit something, and came back. At the airport there were nine thousand people, in the rain. They sang anyway.' };
});

/* ---------------- Afterwards ---------------- */

const AFTER = { coach: ['Coach', '📋', 'You will stand at the side, and shout "Left foot".'], talk: ['Talk about it on television', '🎙️', 'You sit on a sofa, and say that it was a game of two halves.'], stop: ['Stop', '🌅', 'You hang them up on a nail.'] };
registerPopup('sport_end', s => { const x = sportOf(s); return x && x.role === 'player' ? { title: 'Is that it?', icon: '🌅', text: `${x.seasons.length} season${x.seasons.length === 1 ? '' : 's'}. ${x.titles} title${x.titles === 1 ? '' : 's'}. Nobody comes back from this. A few people try.`, options: Object.entries(AFTER).map(([k, a]) => ({ label: a[0], icon: a[1], desc: a[2], act: 'sport_after', args: [k], locked: k === 'coach' && (s.person.age < 21 || x.peak < 1) ? 'You need to have played for somebody.' : k === 'talk' && (x.peak < 3 || x.fans < 30) ? 'They ask the ones that people remember.' : k !== 'stop' && s.person.job && !s.person.job.partTime ? 'You have a job.' : null })), close: 'Not yet' } : null; });
registerAct('sport_after', (s, k) => {
  const x = sportOf(s);
  if (!x || x.role !== 'player' || !AFTER[k] || (k === 'coach' && (s.person.age < 21 || x.peak < 1)) || (k === 'talk' && (x.peak < 3 || x.fans < 30)) || (k !== 'stop' && s.person.job && !s.person.job.partTime)) return null;
  leaveSport(s, k);
  return { ok: true, title: AFTER[k][0], text: k === 'stop' ? 'On Saturday you did not know what to do with your hands.' : k === 'coach' ? 'They gave you a whistle. You blew it, once, in the kitchen.' : 'They put powder on your nose. "Well," you said, "it was a game of two halves."' };
});
function leaveSport(s, k) {
  const x = sportOf(s);
  x.offer = null; x.play = null; x.out = 0;
  if (x.peak >= 2) log(s, `Your last game. ${x.seasons.length} seasons${x.titles ? `, ${x.titles} title${x.titles === 1 ? '' : 's'}` : ''}${x.cup ? ', and one for the whole country' : ''}. They stood up before you had even come off.`, 'milestone');
  if (k === 'stop') { s.person.sportPast = { id: x.id, peak: x.peak, titles: x.titles, cup: x.cup, seasons: x.seasons.length }; s.person.sport = null; return; }
  x.role = k; x.tier = k === 'coach' ? Math.max(1, x.peak - 1) : x.peak; x.club = k === 'coach' ? newClub(x.id, x.tier) : null; x.trust = 55; x.left = 3; x.pay = coachPay(x);
}
function coachPay(x) { return x.role === 'talk' ? Math.round(55000 + x.fans * 1900) : Math.round([0, 32000, 72000, 260000, 900000][x.tier] * SPORTS[x.id][7]); }
const COACH_WAYS = { hard: ['Run them until they are sick', '🥵', 'fitness', 'They hate you. They have won nine in a row.', 'They hate you.'], clever: ['Draw it all on a board', '🧠', 'smarts', 'There were arrows. For once, everybody followed the arrows.', 'Somebody has drawn a hat on one of the arrows.'], kind: ['Learn all of their names, and their mothers\' names', '🫶', 'karma', 'They would run through a wall for you. One of them did. It was a thin wall.', 'They like you very much. They have lost to everybody.'], talk: ['The speech', '📣', 'looks', 'You used the pause. You always use the pause.', 'You used the pause. Somebody\'s telephone rang in it.'] };
registerAct('coach_year', (s, k) => {
  const x = sportOf(s);
  const c = COACH_WAYS[k];
  if (!x || x.role !== 'coach' || !c || s.person.prison || usedThisYear(s, 'coach')) return null;
  markUsed(s, 'coach');
  x.done = s.person.age;
  const good = statCheck(s.person.stats[c[2]] * 0.7 + x.skill * 0.15 + 8, 51 + x.tier * 6, c[2]);
  x.trust = clamp(x.trust + (good ? 17 : -15), 0, 100);
  if (good && x.trust > 82 && chance(0.4)) { x.titles++; log(s, `${x.club} won the league, and they threw you in a fountain.`, 'milestone'); if (x.tier < 4) { x.tier++; x.club = newClub(x.id, x.tier); x.trust = 58; x.pay = coachPay(x); return { ok: true, title: 'Champions', text: `${c[3]} You won it. By Monday ${x.club} had rung.` }; } }
  return { ok: good, title: c[0], text: good ? c[3] : c[4] };
});

/* ---------------- Every year ---------------- */

registerSystem({
  id: 'sport', order: 22,
  init(s) { s.person.sport = null; },
  migrate(s) { if (s.person.sport === undefined) s.person.sport = null; },
  heir(oldS, ns) { ns.person.sport = null; const o = oldS.person.sport || oldS.person.sportPast; if (o && (o.peak || 0) >= 3) log(ns, `People look at your name, and then at your legs. ${oldS.person.first} was a hard act to follow.`, 'sport'); },
  year(s) {
    const p = s.person;
    const x = p.sport;
    if (!x) return;
    if (p.prison) { log(s, `Your ${SPORTS[x.id][0].toLowerCase()} ended with a door shutting.`, 'sport'); p.sportPast = { id: x.id, peak: x.peak, titles: x.titles, cup: x.cup, seasons: x.seasons.length }; p.sport = null; return; }
    if (x.role === 'coach') {
      if (x.done !== p.age - 1) x.trust = clamp(x.trust - 7, 0, 100);
      if (x.trust < 22 && chance(0.7)) { log(s, `${x.club} have let you go. They thanked you for everything, on a very small card.`, 'sport'); adjust(s, { happiness: -10, stress: 6 }); if (x.tier > 1) { x.tier--; x.club = newClub(x.id, x.tier); x.trust = 52; x.pay = coachPay(x); log(s, `${x.club} rang, a month later.`, 'sport'); } else { p.sport = null; return; } }
      if (p.age >= 68) { log(s, 'You gave the whistle to somebody younger.', 'sport'); p.sport = null; }
      return;
    }
    if (x.role === 'talk') { x.fans = clamp(x.fans - 2, 0, 100); x.pay = coachPay(x); if (p.age >= 70 || x.fans < 12) { log(s, 'There is somebody younger on the sofa now.', 'sport'); p.sport = null; } return; }
    const d = SPORTS[x.id];
    // The year that has just ended, if nobody played it out.
    if (x.out) { x.out--; x.form = 40; x.tired = clamp(x.tired - 30, 0, 100); x.play = null; }
    else if (x.done !== p.age - 1) { settleSeason(s, x.play ? x.play.edge : 0); x.done = p.age - 1; }
    x.tired = clamp(x.tired - 14, 0, 100);
    // Growing, and then not.
    const cap2 = capOf(x);
    if (p.age <= d[5]) x.skill = clamp(x.skill + Math.max(0, cap2 - x.skill) * 0.055, 0, 100);
    else x.skill = clamp(x.skill - 0.7 - (p.age - d[5]) * 0.32, 0, 100);
    if (p.job && !p.job.partTime && x.tier >= 2) x.form = clamp(x.form - 15, 0, 100);
    if (x.offer && x.offer.year !== undefined && x.offer.year < s.year) x.offer = null;
    if (x.offer && x.offer.year === undefined) x.offer.year = s.year;
    // Contracts run out.
    if (x.tier >= 1) {
      x.left--;
      if (x.skill < TIER_NEED[x.tier] - 5 && (x.left <= 0 || !isTeam(x))) {
        x.tier--;
        x.pay = x.tier ? Math.round(TIER_PAY[x.tier] * d[7] * 0.8) : 0;
        x.left = 2;
        if (isTeam(x)) x.club = x.tier ? newClub(x.id, x.tier) : `${pick(CITIES)} Old Boys`;
        adjust(s, { happiness: -6 });
        log(s, x.tier ? `They did not ask you to stay. You are with ${x.club || 'the ones coming up, and the ones going down'} now.` : 'Nobody rang this summer. You play on Sundays, for nothing, and it is almost the same.', 'sport');
      } else if (x.left <= 0) { x.left = rand(2, 3); if (isTeam(x)) { x.pay = Math.round(TIER_PAY[x.tier] * d[7] * (0.85 + x.fans / 160)); log(s, `${x.club} want you for ${x.left} more years, at ${fmtMoney(x.pay)}.`, 'sport'); } }
    }
    if (p.age >= d[6]) { log(s, `You are ${p.age}. Your knees have called a meeting.`, 'sport'); leaveSport(s, 'stop'); }
    else if (x.tier === 0 && p.age > 26 && chance(0.3)) { log(s, `You do not play ${d[0].toLowerCase()} any more. You did not decide. It rained one Sunday.`, 'sport'); leaveSport(s, 'stop'); }
  }
});
FLOW_HOOKS.push(s => (sportPay(s) ? [[SPORTS[sportOf(s).id][0], sportPay(s)]] : []));

/* ---------------- Screen ---------------- */

function renderSport() {
  const p = G.person;
  const x = p.sport;
  const past = p.sportPast ? `<div class="card"><h2>On the shelf</h2>${kvRow(SPORTS[p.sportPast.id][0], `${p.sportPast.seasons} seasons`)}${kvRow('As far as', SPORTS[p.sportPast.id][8][p.sportPast.peak])}${kvRow('Titles', p.sportPast.titles)}</div>` : '';
  if (!x) return `<div class="card"><h2>Sport</h2><p class="small muted">${p.age <= 24 ? 'Six of them. Most people do it for fun. One or two in a town are paid for it.' : 'You watch it now, and know better.'}</p><div class="opts">${optionButton({ label: 'Take up a sport', icon: '🏅', act: 'popup_open', args: ['sport_new'], locked: p.prison ? 'You are inside.' : p.age > 24 ? 'They start at nine. You are welcome to watch.' : null })}</div></div>${past}`;
  const d = SPORTS[x.id];
  const head = `<div class="card"><h2>${d[0]}</h2><div class="dev-name">${esc(x.club || d[8][x.tier])}</div>`;
  const history = x.seasons.length ? `<div class="card"><h2>Seasons</h2>${x.seasons.slice(-8).reverse().map(q => kvRow(`Age ${q[0]}${q[1] ? `, ${esc(q[1])}` : ''}`, `${q[4] ? `${nth(q[4])} of ${q[5]}` : ''}${q[4] ? '. ' : ''}${SEASON_END[q[3]][0]}`)).join('')}${x.table ? `<div class="row">${actBtn('Last season\'s table', 'popup_open', ['sport_table'])}</div>` : ''}</div>` : '';
  if (x.role === 'talk') return `${head}<p class="small muted">${AFTER.talk[2]}</p>${statBar('Remembered', x.fans)}${kvRow('Pay', `${fmtMoney(x.pay)} a year`)}</div>${history}`;
  if (x.role === 'coach') return `${head}<p class="small muted">${d[8][x.tier]}. You are the coach.</p>${statBar('They trust you', x.trust)}${kvRow('Pay', `${fmtMoney(x.pay)} a year`)}${kvRow('Titles', x.titles)}</div><div class="card"><h2>This year</h2><div class="opts">${Object.entries(COACH_WAYS).map(([k, c]) => optionButton({ label: c[0], icon: c[1], fx: [[cap(c[2])]], act: 'coach_year', args: [k], locked: usedThisYear(G, 'coach') ? 'One plan a year. Then you stand there.' : null })).join('')}</div></div>${history}`;
  const last = p.age >= d[5] ? `<p class="small muted">You are ${p.age}. The young ones call you "sir".</p>` : `<p class="small muted">${talentLine(x)}</p>`;
  return `${head}<div class="small muted">${d[8][x.tier]}${x.tier < 4 ? `. Next: ${d[8][x.tier + 1].toLowerCase()}, at about ${TIER_NEED[x.tier + 1]}` : ''}</div>${last}${statBar('Skill', x.skill)}${statBar('Form', x.form)}${statBar('Tired', x.tired, true)}${x.tier ? statBar('Fans', x.fans) : ''}${x.pay ? kvRow(isTeam(x) ? 'Pay, every year' : 'Prize money, last year', `${fmtMoney(x.pay)}, ${fmtMoney(sportPay(G))} after tax`) : ''}${isTeam(x) && x.tier ? kvRow('Contract', `${x.left} more year${x.left === 1 ? '' : 's'}`) : ''}${kvRow('Titles', x.titles)}${x.cup ? kvRow('For the country', x.cup) : ''}</div>
    ${x.offer ? `<div class="card"><h2>An offer</h2><div class="opts">${optionButton({ label: esc(x.offer.club || d[8][x.offer.tier]), icon: '✍️', desc: `${d[8][x.offer.tier]}. It will not wait for ever.`, act: 'popup_open', args: ['sport_offer'] })}</div></div>` : ''}
    <div class="card"><h2>The season</h2><div class="opts">${optionButton({ label: x.play ? 'Go on' : 'Play the season', icon: d[1], desc: 'Three moments. The rest is running about.', act: 'sport_season', locked: seasonBlock(G) })}${x.tier >= 3 ? optionButton({ label: 'Play for the country', icon: '🏟️', desc: 'Every four years, and only the best.', act: 'popup_open', args: ['cup'], locked: cupBlock(G) }) : ''}</div></div>
    ${renderSportTalks(x)}
    <div class="card"><h2>Training: ${TRAIN_CAP - (G.used.training || 0)} left</h2><div class="opts">${Object.entries(TRAIN_ACTS).filter(([k]) => k !== 'shoe' || x.tier >= 2).map(([k, t]) => optionButton({ label: t[0], icon: t[1], desc: t[2], fx: [[t[3]]], act: 'sport_train', args: [k], locked: trainBlock(G, k) })).join('')}</div></div>${history}
    <div class="card"><h2>Something else</h2><div class="opts">${x.tier < 2 && p.age <= 24 ? optionButton({ label: 'Try another sport', icon: '🏅', act: 'popup_open', args: ['sport_new'] }) : ''}${optionButton({ label: 'Stop playing', icon: '🌅', act: 'popup_open', args: ['sport_end'] })}</div></div>`;
}
registerTab({ id: 'sport', label: 'Sport', order: 46, show: s => s.person.age >= 6 && !s.person.prison && (s.person.age <= 24 || !!s.person.sport || !!s.person.sportPast), render: () => renderSport() });
