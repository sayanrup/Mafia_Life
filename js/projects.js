/* ============================================================
   SECOND CHANCE - being hired: auditions, pitches, bids; up to three
   projects at once; prizes; and a house of your own

   Every hustle h also has:
     open  : [{ id, kind, title, diff 0-3, need: [[key, n], ..], pay, years }]
             what is going this year (new every year)
     tries : how many you have gone for (three a year)
     yes   : those that said yes. You choose which to take
     jobs  : [{ id, kind, title, diff, years, left, pay, q, season, done, m }]
             at most three at a time; they run for their years
     prizes: [names]
   person.prod = null | { from: hustle id, name, rep, years, cash,
     films: [{ title, script, budget, left, q, star }], done: [] }
   ============================================================ */

const MAX_JOBS = 3;
const TRIES = 3;
const DIFF_NEED = [13, 31, 52, 72];
const DIFF_PAY = [3200, 15000, 68000, 330000];
const DIFF_WORD = ['Small', 'Solid', 'Big', 'Enormous'];

// ask: what going for one is called. kinds: [id, icon, name, line, years, pay x, crowd x, two things they look for, can it come back?]
const HIRED = {
  actor: { ask: 'Audition', noun: 'part', on: 'Playing now', kinds: [['ad', '📺', 'An advert', 'Twelve hours, holding a yoghurt.', 1, 0.8, 0.6, ['camera', 'looks']], ['guest', '🎥', 'One episode', 'You are the body. You have one line, before.', 1, 0.7, 0.9, ['camera', 'craft']], ['film', '🎬', 'A film', 'Eleven weeks in a field that is meant to be France.', 1, 1.5, 1.8, ['camera', 'craft']], ['play', '🎭', 'A play', 'Eight times a week. The front row can touch you.', 1, 0.8, 0.8, ['craft', 'voice']], ['series', '🍿', 'A series, for five seasons', 'They have already built your kitchen.', 5, 1.1, 1.3, ['camera', 'looks'], true], ['soap', '🛋️', 'A soap', 'You will be married four times, and die, and come back.', 4, 0.75, 1, ['camera', 'happiness'], true], ['badger', '🦡', 'The voice of a cartoon', 'It is a badger. It is the lead badger.', 3, 0.7, 0.7, ['voice', 'creative'], true]] },
  music: { ask: 'Go for it', noun: 'booking', on: 'Playing now', kinds: [['wedding', '💒', 'The house band at a hotel', 'Forty weddings. The same song, forty times.', 1, 1.1, 0.4, ['stage', 'happiness']], ['support', '🚐', 'Support on somebody\'s tour', 'You play while they find their seats.', 1, 0.8, 1.7, ['stage', 'writing']], ['festival', '🎪', 'A festival', 'Half past two, on the small stage, in the sun.', 1, 0.9, 1.5, ['stage', 'looks']], ['jingle', '📻', 'A jingle', 'Four notes. They will outlive you.', 1, 1.3, 0.2, ['writing', 'studio']], ['score', '🎬', 'Music for a film', 'He would like it "sadder, but also a chase".', 1, 1.3, 0.7, ['studio', 'writing']], ['deal', '💿', 'A deal, for three albums', 'Read page nine.', 3, 1.2, 1.4, ['writing', 'stage'], true], ['residency', '🎰', 'A year of Saturdays', 'The same room, the same lamp, a different four hundred people.', 2, 1.1, 0.8, ['stage', 'happiness'], true]] },
  author: { ask: 'Pitch', noun: 'commission', on: 'Writing now', kinds: [['column', '📰', 'A column, every Sunday', 'Eight hundred words about your bins.', 3, 0.7, 0.9, ['voice', 'happiness'], true], ['novel', '📕', 'A novel, for a publisher', 'They have chosen the cover. It is a woman, walking away.', 1, 1.2, 1.3, ['plot', 'voice']], ['ghost', '👻', 'Somebody famous\'s life', 'He cannot remember the nineties.', 1, 1.5, 0.1, ['research', 'voice']], ['trilogy', '📚', 'Three books, all at once', 'They would like the ending first.', 3, 1.2, 1.4, ['plot', 'creative'], true], ['script', '🎬', 'A film script', 'Fourteen drafts. The dog is back in.', 1, 1.6, 0.6, ['plot', 'smarts']], ['kids', '🧸', 'Books for very small people', 'Thirty-two pages. Every word has a fight.', 2, 0.9, 1.1, ['voice', 'creative'], true], ['guide', '🧭', 'A guidebook', 'You have to eat in all of them.', 1, 0.9, 0.5, ['research', 'fitness']]] },
  games: { ask: 'Pitch', noun: 'contract', on: 'Building now', kinds: [['port', '📱', 'Put an old game on telephones', 'It was made for eleven buttons.', 1, 1.1, 0.4, ['code', 'smarts']], ['publisher', '🤝', 'A publisher\'s money', 'They love it. Could it have guns?', 2, 1.2, 1.4, ['design', 'art']], ['live', '🌐', 'A game that never ends', 'There is a new hat every Tuesday.', 4, 1.1, 1.3, ['code', 'design'], true], ['film', '🎬', 'The game of the film', 'You have eleven weeks. The film is not good either.', 1, 1.4, 0.7, ['code', 'art']], ['museum', '🏛️', 'Something for a museum', 'Children will hit it.', 1, 0.8, 0.6, ['design', 'creative']], ['school', '🏫', 'Teach fractions, secretly', 'They must not find out that it is fractions.', 2, 0.8, 0.7, ['design', 'smarts'], true]] },
  creator: { ask: 'Pitch', noun: 'deal', on: 'Making now', kinds: [['brand', '🧴', 'A year with one brand', 'You love it. You have been told how much.', 1, 1.5, 0.2, ['charm', 'looks']], ['pod', '🎙️', 'A podcast, every week', 'Two chairs, and a plant.', 3, 0.9, 1.1, ['ideas', 'charm'], true], ['tv', '📺', 'Television wants you', 'They would like you, but less.', 1, 1.2, 1.4, ['charm', 'looks']], ['doc', '🎥', 'A documentary', 'A year, following a man who builds boats, inland.', 1, 1, 1.2, ['ideas', 'edit']], ['charity', '💛', 'Twenty-four hours, for charity', 'By four in the morning you were singing to a melon.', 1, 0.2, 1.6, ['charm', 'fitness']], ['show', '🎲', 'Present a game show', 'There is a wheel. It is always the wheel.', 4, 1.1, 1, ['charm', 'happiness'], true]] },
  comics: { ask: 'Show your pages', noun: 'commission', on: 'Drawing now', kinds: [['serial', '📖', 'A serial, in a weekly', 'Nineteen pages by Thursday. Every Thursday.', 4, 0.9, 1.4, ['pace', 'line'], true], ['cover', '🖼️', 'Covers', 'You draw the fight. It is not in the book.', 1, 1, 0.6, ['line', 'creative']], ['board', '🎬', 'Draw out a film', 'Six hundred small rectangles.', 1, 1.4, 0.3, ['pace', 'story']], ['hero', '🦸', 'Take over somebody\'s hero', 'He has been going since 1941. Do not kill him.', 2, 1.1, 1.3, ['line', 'story'], true], ['album', '📕', 'One big, beautiful book', 'Two years. Watercolour. A publisher in Paris Street.', 2, 1, 1, ['story', 'creative']], ['strip', '🗞️', 'Three boxes, every day', 'A cat. It has opinions.', 3, 0.8, 1, ['story', 'happiness'], true]] },
  esports: { ask: 'Try out', noun: 'place', on: 'Playing for', kinds: [['sub', '🪑', 'A place on the bench', 'You sit there. You are ready. You have been ready since March.', 1, 0.9, 0.5, ['hands', 'team']], ['roster', '🎽', 'A team, for a season', 'They have a house, a coach, and a rule about noodles.', 1, 1.2, 1.2, ['hands', 'read']], ['long', '📝', 'A long contract with a team', 'Three years. Read the part about your face.', 3, 1.2, 1.3, ['read', 'team'], true], ['brand', '⌨️', 'The face of a keyboard', 'It is a very good keyboard. It lights up when you are sad.', 2, 1.3, 0.6, ['looks', 'happiness'], true], ['invite', '🏟️', 'Asked to a big one, abroad', 'Lights, smoke, a trophy like a radiator.', 1, 1.1, 1.8, ['hands', 'happiness']], ['cast', '🎙️', 'Commentate', 'You shout, for nine hours, about a wizard.', 2, 0.9, 0.9, ['read', 'looks'], true], ['test', '🧪', 'Play a game that is not finished', 'You walk into walls, for money.', 1, 0.8, 0.2, ['read', 'smarts']]] },
  restaurant: { ask: 'Bid', noun: 'contract', on: 'Cooking for', kinds: [['weddings', '💒', 'A summer of weddings', 'Chicken or fish, nine hundred times.', 1, 1.1, 0.5, ['service', 'fitness']], ['hotel', '🏨', 'A hotel dining room', 'They want your name. They have a chef.', 3, 1.1, 0.8, ['cooking', 'service'], true], ['tv', '📺', 'A cookery contest', 'A clock, a mystery box, a man shouting.', 1, 0.7, 1.9, ['cooking', 'looks']], ['truck', '🚚', 'A van at every festival', 'It is the same mud, in different fields.', 1, 0.8, 1, ['service', 'happiness']], ['book', '📗', 'A cookbook', 'You have to write down "some".', 1, 1, 1.2, ['taste', 'creative']], ['air', '✈️', 'Dinner, at thirty thousand feet', 'Nothing tastes of anything up there. You have to shout.', 4, 1.2, 0.5, ['taste', 'smarts'], true]] },
  startup: { ask: 'Pitch', noun: 'client', on: 'Working with', kinds: [['pilot', '🧪', 'A trial, with one shop', 'If it works they have four hundred.', 1, 0.8, 1, ['product', 'sales']], ['bank', '🏦', 'A bank', 'Eleven meetings about a button.', 3, 1.3, 0.8, ['sales', 'smarts'], true], ['city', '🏛️', 'The city', 'Form 9 leads to form 11. There is no form 10.', 4, 1.1, 1.1, ['team', 'sales'], true], ['hospital', '🏥', 'A hospital', 'It has to work. It really does have to work.', 2, 1, 1, ['product', 'team'], true], ['giant', '🐘', 'A very big company', 'They would like it by Friday, and to own it.', 1, 1.6, 1.2, ['sales', 'product']], ['camp', '⛺', 'Twelve weeks with investors', 'They say "love it" when they do not.', 1, 0.7, 1.7, ['sales', 'happiness']]] },
  politics: { ask: 'Put yourself forward', noun: 'post', on: 'Sitting on', kinds: [['school', '🏫', 'The school board', 'It is always about the car park.', 2, 0.7, 0.8, ['policy', 'people'], true], ['transport', '🚌', 'The bus committee', 'You have views on the number 9.', 3, 0.7, 0.7, ['policy', 'smarts'], true], ['voice', '🎙️', 'Speak for the party', 'You must sound as if you agree.', 2, 1.1, 1.4, ['speech', 'looks'], true], ['inquiry', '⚖️', 'An inquiry', 'Nine boxes. Somebody has taken page four.', 1, 1, 1, ['policy', 'karma']], ['patron', '💛', 'A charity\'s patron', 'You open things.', 3, 0.4, 0.9, ['people', 'karma'], true], ['debate', '📺', 'Thursday night television', 'You sit next to a man who shouts.', 1, 0.8, 1.6, ['speech', 'happiness']]] },
  gems: { ask: 'Bid', noun: 'commission', on: 'On the bench', kinds: [['ring', '💍', 'A ring, for a nervous man', 'He has rung four times.', 1, 0.7, 0.7, ['cut', 'happiness']], ['museum', '🏛️', 'Mend something very old', 'It has been dropped before, in 1604.', 2, 1, 0.9, ['cut', 'eye']], ['tiara', '👑', 'A tiara', 'You may not say whose.', 1, 1.5, 1.3, ['cut', 'creative']], ['auction', '🔨', 'Value things for an auction house', 'Everybody\'s aunt had one just like it.', 3, 1, 0.6, ['eye', 'smarts'], true], ['film', '🎬', 'Jewels, for a film', 'They have to look real from the back row.', 1, 1, 1, ['eye', 'creative']], ['divorce', '💔', 'Take a necklace apart', 'She would like it made into something with points.', 1, 0.9, 0.7, ['haggle', 'cut']]] },
  farm: { ask: 'Bid', noun: 'contract', on: 'Growing for', kinds: [['super', '🛒', 'A supermarket', 'They must all be the same size. They are carrots.', 3, 1.2, 0.6, ['soil', 'smarts'], true], ['schools', '🏫', 'Milk, for the schools', 'Four hundred small bottles, by seven.', 4, 0.9, 0.7, ['animals', 'fitness'], true], ['beer', '🍺', 'Barley, for a brewery', 'He comes to look at it, and says "mm".', 2, 1, 0.7, ['soil', 'patience'], true], ['film', '🎬', 'They want your field for a film', 'There will be a battle in it. They will put it back.', 1, 1.2, 0.9, ['patience', 'looks']], ['fair', '🐑', 'The county fair', 'She has been washed, and knows it.', 1, 0.5, 1.6, ['animals', 'happiness']], ['wed', '💒', 'Weddings, in the barn', 'You have moved the sheep. Most of the sheep.', 2, 1, 1, ['patience', 'creative'], true]] },
  practice: { ask: 'Bid', noun: 'client', on: 'Working for', kinds: [['town', '🏛️', 'The town council', 'They pay. Eventually, they pay.', 4, 0.9, 0.7, ['expert', 'manage'], true], ['family', '👨‍👩‍👧', 'A family that is not speaking', 'They would each like you to tell the others.', 1, 0.8, 0.8, ['trust', 'karma']], ['factory', '🏭', 'A factory', 'Something is wrong, and nobody will say what.', 2, 1.2, 0.9, ['expert', 'smarts'], true], ['star', '🌟', 'Somebody you have heard of', 'He is smaller than you thought, and more worried.', 1, 1.4, 1.2, ['trust', 'looks']], ['many', '📚', 'Four hundred people against one company', 'Three years, and a very long table.', 3, 1.2, 1.3, ['expert', 'fitness']], ['free', '💛', 'Somebody who cannot pay', 'She has brought a pie.', 1, 0.1, 1.5, ['trust', 'karma']]] },
  guru: { ask: 'Offer yourself', noun: 'engagement', on: 'Guiding', kinds: [['firm', '🏢', 'A bank would like to be calm', 'They have an hour, between meetings.', 3, 1.3, 0.6, ['pitch', 'aura'], true], ['tv', '📺', 'Five minutes on breakfast television', 'Between the weather and a dog.', 1, 0.8, 1.6, ['pitch', 'looks']], ['app', '📱', 'Your voice, on telephones', 'They have made it breathe.', 3, 1.1, 1.2, ['aura', 'control'], true], ['prison', '⛓️', 'A prison', 'They listened better than anybody.', 1, 0.3, 0.8, ['aura', 'karma']], ['ship', '🛳️', 'Wisdom, at sea', 'A cruise. Two talks a day. An enormous buffet.', 1, 1.2, 0.7, ['pitch', 'happiness']], ['star', '🌟', 'Somebody famous needs you', 'He rings at night. He would like to know what a tree is.', 2, 1.5, 1.2, ['control', 'aura'], true]] }
};
const TITLE_A = ['Winter', 'Paper', 'Midnight', 'Glass', 'Honest', 'Second', 'Red', 'Salt', 'Little', 'Crooked', 'Golden', 'Quiet', 'Broken', 'Seven', 'Blue', 'Borrowed'];
const TITLE_B = ['Harbour', 'Letters', 'Sister', 'Orchard', 'Kings', 'Street', 'Bridge', 'Season', 'House', 'Wolves', 'Tides', 'Engine', 'Garden', 'Ghosts', 'Weather', 'Mile'];
const CLIENTS = ['Marriott', 'the Okoro family', 'Emirates', 'Mrs Delacroix', 'FedEx', 'the BBC', 'Siemens', 'Carrefour', 'old Mr Finch', 'the Red Cross', 'Unilever', 'the Lindqvists', 'Spotify', 'IKEA', 'Toyota', 'the National Trust'];
const TITLED = ['esports', 'actor', 'music', 'author', 'games', 'creator', 'comics'];
const PRIZES = {
  actor: ['A Critics\' Choice award', 'A Golden Globe', 'An Emmy', 'A BAFTA', 'An Oscar', 'A Tony', 'A second Oscar', 'A star on the Hollywood Walk of Fame'], music: ['A Brit award', 'An MTV Video Music Award', 'A Grammy, for a song', 'A Billboard Music Award', 'A Grammy, for the album of the year', 'A place in the Rock and Roll Hall of Fame'], author: ['A Costa award', 'A Goodreads Choice award', 'The Booker Prize', 'The Pulitzer Prize', 'The Nobel Prize in Literature'],
  games: ['Best indie game, at The Game Awards', 'A BAFTA Games Award', 'A D.I.C.E. Award', 'Game of the Year, at The Game Awards', 'A second Game of the Year'], creator: ['A Silver Play Button', 'A Webby', 'A Gold Play Button', 'A Streamy', 'A Diamond Play Button'], comics: ['A Harvey Award', 'An Inkpot', 'An Eisner', 'A Kodansha Manga Award', 'The Grand Prix, at Angoulême'],
  esports: ['Rookie of the year', 'Player of the season', 'An IEM trophy', 'Best esports athlete, at The Game Awards', 'A world championship'], restaurant: ['A Bib Gourmand', 'A Michelin star', 'A James Beard Award', 'A second Michelin star', 'A third Michelin star'], startup: ['A place in Forbes 30 Under 30', 'A TechCrunch Disrupt win', 'A place on the Fortune 500', 'A cover of TIME'], politics: ['Speech of the year', 'The people\'s friend', 'A small bust, in a corridor'], gems: ['The goldsmiths\' mark', 'Best stone', 'The queen\'s cushion'], farm: ['Best sheep', 'Best in show', 'Farm of the year', 'A tractor, in silver'], practice: ['Newcomer', 'Firm of the year', 'The one that judges give'], guru: ['Most quoted', 'A cushion, embroidered']
};
// A decision for each project, each year: [text, [reply, skill or stat, quality if good, if bad, burnout, good, bad] ...]. {t} is the title.
const JOB_FAMILY = { esports: 'show', actor: 'show', music: 'show', creator: 'show', politics: 'show', guru: 'show', author: 'make', games: 'make', comics: 'make', gems: 'make', restaurant: 'run', startup: 'run', farm: 'run', practice: 'run' };
const JOB_SCENARIOS = {
  show: [
    ['"{t}": it is not working. They all know it. Nobody will say it.', ['Say it', 'smarts', 14, -6, 4, 'There was a silence, and then everybody began to talk at once. It is a different thing now.', 'They looked at you, and then at the clock.'], ['Do it bigger', 'happiness', 10, -8, 8, 'It was much too big. It was exactly right.', 'It was much too big.'], ['Do it quietly', 'creative', 12, -5, 5, 'They all leaned in.', '"Could you speak up?" said somebody.']],
    ['"{t}": somebody else is getting all of the attention. They are very good. It is annoying.', ['Learn from them', 'karma', 12, 0, 2, 'They showed you the trick. It is mostly waiting.', 'They would rather that you did not stand so close.'], ['Steal a moment back', 'looks', 11, -7, 6, 'You did a thing with a hat. It was all that anybody remembered.', 'The hat fell off.'], ['Do your part, and go home', null, 4, 0, -4, 'You were home by six. It was a lovely evening.', '']],
    ['"{t}": it is three in the morning, and they would like it once more.', ['Once more', 'fitness', 15, -4, 13, 'That was the one that they used.', 'You do not remember it. You have seen it since. You were asleep.'], ['"No"', null, -2, 0, -6, 'Everybody else had been hoping that somebody would.', '']],
    ['"{t}": they have cut your best part.', ['Fight for it', 'looks', 13, -7, 6, 'It is back. It is the part that people quote.', 'They cut the part next to it, as well.'], ['Let it go', 'karma', 7, 2, 0, 'It was better without it. You will never say so.', 'You think about it in the bath.']]
  ],
  make: [
    ['"{t}": you have been going round the middle of it for five months.', ['Cut the middle', 'smarts', 15, -5, 5, 'It turned out to be holding nothing up.', 'It had been holding everything up.'], ['Go for a long walk', 'happiness', 9, 0, -8, 'On the ninth mile it came to you. You ran home.', 'It was a nice walk.'], ['Work through the night, for a month', 'fitness', 13, -4, 14, 'You came out of the other side of it, with a beard and an ending.', 'You are not sure what you made. It is in there somewhere.']],
    ['"{t}": they love it. They have forty-one small suggestions.', ['Take the good ones', 'smarts', 12, -2, 4, 'There were three good ones. They thought that you had taken all of them.', 'You took the wrong three.'], ['Take none', 'creative', 13, -9, 3, 'It stayed itself. In the end they said that it had been their idea.', 'One of them had been about the ending. They were right about the ending.'], ['Take all of them', null, -5, 0, 2, 'It is very smooth now. It slides off.', '']],
    ['"{t}": somebody has brought out one exactly like it. Last week.', ['Make yours stranger', 'creative', 15, -6, 7, 'Nobody has ever compared them.', 'It is certainly stranger.'], ['Be faster', 'fitness', 8, -5, 9, 'It was out by June. People thought that theirs was the copy.', 'It was out by June, and so was the mistake on page one.'], ['Write to them', 'karma', 8, 2, 0, 'You have become friends. You swap the ones that did not work.', 'They have a lawyer. The lawyer wrote back.']],
    ['"{t}": it is finished. Or you are. It is hard to tell which.', ['One more go at it', 'creative', 12, -4, 9, 'It was a small thing. It was the thing.', 'You have made it slightly worse, in a way that only you can see.'], ['Let it out of the house', null, 4, 0, -5, 'You heard the door shut behind it.', '']]
  ],
  run: [
    ['{t}: they have changed their minds. It is Thursday. It is due on Friday.', ['Do it anyway', 'fitness', 14, -7, 13, 'You did it. They have told everybody. Now everybody rings on Thursdays.', 'It was late, and also wrong.'], ['Tell them what a Friday is', 'smarts', 10, -5, 2, 'They laughed. It is due on Monday.', 'They did not laugh.'], ['Charge them for it', 'looks', 8, -6, 3, 'They paid without looking up.', 'They looked up.']],
    ['{t}: something has gone wrong, and it was you. They do not know yet.', ['Ring them first', 'karma', 14, 3, 3, '"Thank you for telling us," they said. They have never left you since.', 'They were very angry. They were less angry than they would have been.'], ['Mend it before they notice', 'smarts', 9, -10, 8, 'There was a van, and a ladder. Nobody ever knew.', 'They noticed the ladder.']],
    ['{t}: they want twice as much, for the same money.', ['Find a cleverer way', 'smarts', 14, -5, 6, 'It took half the time. You have not mentioned that.', 'It was cleverer. It was not better.'], ['Say no, and hold your breath', 'looks', 9, -7, 1, 'They paid. You breathed out.', 'They have asked somebody else for a price. Just to compare.'], ['Say yes', null, 2, 0, 10, 'They were delighted. You did not sleep in March.', '']],
    ['{t}: the person you deal with has left. The new one is twenty-three, and has a chart.', ['Look at the chart', 'happiness', 11, 1, 2, 'It was a good chart. You are invited to the wedding.', 'It was a circle. You both looked at it.'], ['Go over their head', 'crime', 8, -10, 2, 'It went through that afternoon.', 'It was their father.']]
  ]
};

/* ---------------- What is going this year ---------------- */

const projTitle = id => (TITLED.includes(id) ? `${chance(0.5) ? 'The ' : ''}${pick(TITLE_A)} ${pick(TITLE_B)}` : cap(pick(CLIENTS)));
const needLabel = (d, k) => { const x = d.skills.find(q => q[0] === k); return x ? x[1] : cap(k); };
const haveOf = (s, h, k) => Math.round(h.skills[k] !== undefined ? h.skills[k] : s.person.stats[k]);
function ensureProjects(h) { for (const k of ['open', 'yes', 'jobs', 'prizes']) if (!Array.isArray(h[k])) h[k] = []; h.tries = h.tries || 0; }
function refreshOpenings(s, h) {
  const d = HUSTLES_BY_ID[h.id];
  const x = HIRED[h.id];
  const t = hustleTier(d, h);
  const n = rand(5, 6);
  const kinds = x.kinds.slice().sort(() => Math.random() - 0.5).slice(0, n);
  const used = h.jobs.concat(h.works).map(j => j.title || j.name);
  h.open = kinds.map((k, i) => {
    const diff = clamp((i < 2 ? Math.min(t, 1) : t) + (i < 2 ? 0 : pick([-1, 0, 0, 1])), 0, 3);
    let title = projTitle(h.id);
    for (let g = 0; g < 6 && used.includes(title); g++) title = projTitle(h.id);
    used.push(title);
    return { id: uid('o'), kind: k[0], title, diff, need: k[7].map((q, j) => [q, clamp(DIFF_NEED[diff] + (h.skills[q] === undefined ? 14 : 0) + rand(-7, 8) - j * 3, 8, 92)]), pay: Math.round(DIFF_PAY[diff] * k[5] * rand(82, 125) / 100 / 100) * 100, years: k[4] };
  });
  // No two of them want exactly the same thing.
  const wants = [];
  for (const o of h.open) { while (wants.includes(JSON.stringify(o.need))) o.need[0][1] += 3; wants.push(JSON.stringify(o.need)); }
  h.tries = 0;
  h.yes = [];
}
const kindOf = (h, k) => HIRED[h.id].kinds.find(x => x[0] === k);
function openOdds(s, h, o) {
  const gap = o.need.reduce((t, [k, n]) => t + haveOf(s, h, k) - n, 0) / o.need.length;
  return Math.round(clamp(52 + gap * 1.25 + (h.rep - 45) * 0.25 + traitBonus('looks') * 0.4, 4, 93));
}
const oddsLabel = v => (v >= 72 ? 'Good chance' : v >= 50 ? 'Fair chance' : v >= 28 ? 'Risky' : 'A long shot');

registerPopup('openings', (s, id) => {
  const h = hustleOf(s, id);
  if (!h) return null;
  ensureProjects(h);
  const d = HUSTLES_BY_ID[id];
  const x = HIRED[id];
  const left = TRIES - h.tries;
  return { title: `${x.ask}: ${h.open.length} going this year`, icon: d.icon, text: `You can go for ${left > 0 ? left : 'no'} more this year. Each of them is looking for something different.`, options: h.open.map(o => {
    const k = kindOf(h, o.kind);
    const v = openOdds(s, h, o);
    return { label: `"${o.title}"`, icon: k[1], desc: `${k[2]}. ${k[3]}`, fx: [[`${fmtMoney(o.pay)}${o.years > 1 ? ` a year, ${o.years} years` : ''}`], ...o.need.map(([q, n]) => [`${needLabel(d, q)} ${n} (${haveOf(s, h, q)})`, haveOf(s, h, q) < n ? 'down' : '']), [oddsLabel(v), v < 50 ? 'down' : '']], act: 'open_try', args: [id, o.id], locked: h.paused ? 'On hold.' : o.tried ? 'You went for this one.' : left <= 0 ? 'Three a year is all you have time for.' : null };
  }) };
});
registerAct('open_try', (s, id, oid) => {
  const h = hustleOf(s, id);
  const o = h && h.open && h.open.find(x => x.id === oid);
  if (!o || o.tried || h.paused || h.tries >= TRIES || (s.person.prison && id !== 'author')) return null;
  o.tried = true;
  h.tries++;
  h.burnout = clamp(h.burnout + 2, 0, 100);
  const d = HUSTLES_BY_ID[id];
  const weak = o.need.slice().sort((a, b) => haveOf(s, h, a[0]) - a[1] - haveOf(s, h, b[0]) + b[1])[0];
  if (!chance(openOdds(s, h, o) / 100)) {
    if (h.skills[weak[0]] !== undefined) h.skills[weak[0]] = clamp(h.skills[weak[0]] + 2, 0, 100);
    adjust(s, { happiness: -2 });
    return { ok: false, title: 'Not this time', text: `"${o.title}" went to somebody else. ${pick(['They said that you had been "very memorable".', 'You could hear them laughing at the next one, through the door.', 'They wrote you a kind letter, to the wrong name.'])} They had wanted more ${needLabel(d, weak[0]).toLowerCase()}.`, stay: true };
  }
  h.yes.push({ kind: o.kind, title: o.title, diff: o.diff, years: o.years, pay: o.pay, season: 1 });
  adjust(s, { happiness: 5 });
  return { ok: true, title: 'They said yes', text: `"${o.title}" would like you. ${h.yes.length > 1 ? `That makes ${h.yes.length} this year. You will have to choose, or do them all.` : 'You have until the end of the year to answer.'}`, stay: true };
});
registerPopup('hired_yes', (s, id) => {
  const h = hustleOf(s, id);
  if (!h || !(h.yes || []).length) return null;
  const full = h.jobs.length >= MAX_JOBS;
  return { title: 'They said yes', icon: '✉️', text: `You have ${h.jobs.length} of ${MAX_JOBS} going at once. Each one is about five hours a week.`, options: h.yes.map((o, i) => ({ label: `"${o.title}"${o.season > 1 ? `, season ${o.season}` : ''}`, icon: kindOf(h, o.kind)[1], desc: kindOf(h, o.kind)[2], fx: [[`${fmtMoney(o.pay)} a year`], [`${o.years} year${o.years > 1 ? 's' : ''}`]], act: 'hired_take', args: [id, i], locked: full ? 'Three at a time. Finish one first.' : null })), close: 'Decide later' };
});
registerAct('hired_take', (s, id, i) => {
  const h = hustleOf(s, id);
  const o = h && (h.yes || [])[i];
  if (!o || h.jobs.length >= MAX_JOBS || h.paused) return null;
  h.yes.splice(i, 1);
  h.jobs.push({ id: uid('j'), kind: o.kind, title: o.title, diff: o.diff, years: o.years, left: o.years, pay: o.pay, q: clamp(Math.round(skillAvg(HUSTLES_BY_ID[id], h) * 0.55 + 18 + (o.q || 0)), 5, 80), season: o.season || 1, done: null, m: rand(0, 3) });
  log(s, `You said yes to "${o.title}"${o.years > 1 ? `, for ${o.years} years` : ''}.`, 'career');
  return { ok: true, title: `"${o.title}"`, text: pick(['You signed it on somebody\'s back.', 'They sent flowers. They were addressed to the last one.', 'You said "yes" before they had finished the question.']), stay: true };
});
registerPopup('hired_year', (s, id, jid) => {
  const h = hustleOf(s, id);
  const j = h && (h.jobs || []).find(x => x.id === jid);
  if (!j) return null;
  const sc = JOB_SCENARIOS[JOB_FAMILY[id]][j.m % JOB_SCENARIOS[JOB_FAMILY[id]].length];
  const used = j.done === s.person.age ? 'You have done your year.' : h.paused ? 'On hold.' : null;
  return { title: `"${j.title}"`, icon: kindOf(h, j.kind)[1], text: cap(sc[0].replace(/"?\{t\}"?: /, '')), html: kvRow('How good it is', DIFF_WORD[j.diff] + ', ' + (j.q >= 75 ? 'and wonderful' : j.q >= 55 ? 'and good' : j.q >= 35 ? 'and all right' : 'and in trouble')) + kvRow('Still to go', `${j.left} year${j.left > 1 ? 's' : ''}`) + '<div style="height:8px"></div>', options: sc.slice(1).map((r, i) => ({ label: r[0], icon: '', fx: r[1] ? [[needLabel(HUSTLES_BY_ID[id], r[1])]] : [], act: 'hired_do', args: [id, jid, i], locked: used })).concat([{ label: 'Walk out of it', icon: '🚪', desc: 'They will remember.', act: 'hired_quit', args: [id, jid] }]) };
});
registerAct('hired_do', (s, id, jid, i) => {
  const h = hustleOf(s, id);
  const j = h && (h.jobs || []).find(x => x.id === jid);
  if (!j || h.paused || j.done === s.person.age) return null;
  const r = JOB_SCENARIOS[JOB_FAMILY[id]][j.m % JOB_SCENARIOS[JOB_FAMILY[id]].length][i + 1];
  if (!r) return null;
  j.done = s.person.age;
  const good = !r[1] || statCheck(s.person.stats[r[1]] * 0.6 + skillAvg(HUSTLES_BY_ID[id], h) * 0.4 + 6, 46, r[1]);
  j.q = clamp(j.q + (good ? r[2] : r[3]), 0, 100);
  h.burnout = clamp(h.burnout + r[4], 0, 100);
  for (const k of HUSTLES_BY_ID[id].skills) h.skills[k[0]] = clamp(h.skills[k[0]] + practice(h.skills[k[0]], good ? 3 : 1.5), 0, 100);
  const text = good || !r[6] ? r[5] : r[6];
  log(s, text, 'career');
  return { ok: good, title: `"${j.title}"`, text: `${text} (Quality ${(good ? r[2] : r[3]) >= 0 ? '+' : ''}${good ? r[2] : r[3]})` };
});
registerAct('hired_quit', (s, id, jid) => { const h = hustleOf(s, id); const j = h && (h.jobs || []).find(x => x.id === jid); if (!j) return null; h.jobs = h.jobs.filter(x => x !== j); h.rep = clamp(h.rep - 8, 0, 100); adjust(s, { stress: -5, karma: -1 }); log(s, `You walked out of "${j.title}".`, 'career'); return { ok: true, title: 'The door', text: 'You left your coat. You are not going back for the coat.' }; });

// Runs at the end of each hustle year. Returns what came in.
function settleJobs(s, h) {
  ensureProjects(h);
  const d = HUSTLES_BY_ID[h.id];
  let income = 0;
  if (h.paused && h.jobs.length) { log(s, `They have replaced you in "${h.jobs[0].title}"${h.jobs.length > 1 ? ', and in the rest' : ''}.`, 'career'); h.jobs = []; h.rep = clamp(h.rep - 5, 0, 100); }
  const later = [];
  for (const j of h.jobs.slice()) {
    const k = kindOf(h, j.kind);
    if (!k) { h.jobs = h.jobs.filter(x => x !== j); continue; }
    income += Math.round(j.pay * rand(92, 108) / 100);
    const size = crowdSize(d) * [0.03, 0.12, 0.5, 2.2][j.diff];
    h.crowd = Math.max(0, Math.round(h.crowd + size * k[6] * (j.q - 20) / 100));
    h.burnout = clamp(h.burnout + 4, 0, 100);
    j.left--;
    j.m = rand(0, 3);
    if (j.left > 0) continue;
    h.jobs = h.jobs.filter(x => x !== j);
    const score = j.q * 0.75 + skillAvg(d, h) * 0.2 + h.rep * 0.08 + rand(-14, 14);
    const result = score >= 84 ? 'smash' : score >= 60 ? 'hit' : score >= 36 ? 'fine' : 'flop';
    h.rep = clamp(h.rep + { flop: -6, fine: 2, hit: 7, smash: 13 }[result], 0, 100);
    h.works.push({ name: j.title, result, age: s.person.age, tail: result === 'smash' ? Math.round(j.pay * 0.4) : result === 'hit' ? Math.round(j.pay * 0.15) : 0 });
    if (h.works.length > 20) h.works.shift();
    log(s, `"${j.title}" is over${j.season > 1 ? `, after ${j.season} seasons` : ''}. ${{ flop: 'It went very quietly.', fine: 'People liked it, and went home.', hit: 'They were sorry when it ended.', smash: 'Nobody has stopped talking about it.' }[result]}`, result === 'smash' ? 'milestone' : 'career');
    const free = PRIZES[h.id].filter(x => !h.prizes.includes(x));
    if (free.length && (result === 'smash' ? chance(0.65) : result === 'hit' && chance(0.18))) { const z = /Hall of Fame|Walk of Fame|Nobel/i.test(free[0]) && s.person.age < 55 ? null : free[0]; if (z) { h.prizes.push(z); h.rep = clamp(h.rep + 6, 0, 100); log(s, `You won a prize for "${j.title}": ${z.replace(/^(A|An|The|Best) /, q => q.toLowerCase())}. ${pick(['You thanked everybody except the one who mattered, who was sitting next to you.', 'It is heavier than it looks. It is holding a door open.', 'You had a speech. You said "gosh" instead.'])}`, 'milestone'); } }
    if (k[8] && result !== 'flop' && chance(result === 'fine' ? 0.45 : 0.85)) later.push({ kind: j.kind, title: j.title, diff: j.diff, years: rand(1, 3), pay: Math.round(j.pay * (result === 'fine' ? 1.05 : 1.25) / 100) * 100, season: j.season + 1, q: 8 });
  }
  refreshOpenings(s, h);
  h.yes = later;
  if (later.length) log(s, `They want ${later.length > 1 ? 'more of all of it' : `another season of "${later[0].title}"`} (Work, Jobs and hustles).`, 'career');
  return income;
}
function renderHired(h) {
  ensureProjects(h);
  const x = HIRED[h.id];
  if (!h.open.length) refreshOpenings(G, h);
  const o = [optionButton({ label: `${x.ask}: ${h.open.length} going this year`, icon: '📋', desc: `${Math.max(0, TRIES - h.tries)} of ${TRIES} tries left. Every one wants something different.`, act: 'popup_open', args: ['openings', h.id] })];
  if (h.yes.length) o.push(optionButton({ label: `${h.yes.length} said yes`, icon: '✉️', desc: 'Choose what to take. It will not wait past the end of the year.', act: 'popup_open', args: ['hired_yes', h.id] }));
  const on = h.jobs.map(j => optionButton({ label: `"${j.title}"${j.season > 1 ? `, season ${j.season}` : ''}`, icon: kindOf(h, j.kind)[1], desc: `${kindOf(h, j.kind)[2]}. ${j.done === G.person.age ? 'Done for this year.' : 'It needs you this year.'}`, fx: [[`${fmtMoney(j.pay)} a year`], [`${j.left} to go`]], act: 'popup_open', args: ['hired_year', h.id, j.id] })).join('');
  return `<p class="eyebrow" style="margin-top:12px">Being hired</p><div class="opts">${o.join('')}</div>
    <p class="eyebrow" style="margin-top:14px">${x.on}: ${h.jobs.length} of ${MAX_JOBS}</p>${on ? `<div class="opts">${on}</div>` : '<p class="small muted" style="margin:0">Nothing yet.</p>'}
    ${h.prizes.length ? kvRow('Prizes', h.prizes.map(esc).join(', ')) : ''}${PRODS[h.id] ? renderProdDoor(h) : ''}`;
}

/* ---------------- A house of your own ----------------
   A star can stop waiting for the telephone. It lives under Business. */

const PRODS = {
  actor: ['production house', '🎬', 'film', 'You read them now, instead of being read.', 'Pictures'], music: ['record label', '💿', 'record', 'You are the person behind the glass.', 'Records'], author: ['publishing house', '📚', 'book', 'There is a pile. It is taller than you.', 'Press'],
  games: ['game studio', '🕹️', 'game', 'Eleven people, and one plant, all looking at you.', 'Works'], comics: ['animation studio', '🖌️', 'cartoon', 'It moves now.', 'Animation'], creator: ['channel network', '📡', 'show', 'You tell other people to say hello everybody.', 'Network'], restaurant: ['restaurant group', '🍽️', 'opening', 'Six kitchens. You are in none of them.', 'Tables']
};
const PROD_COST = 250000;
const PROD_BUDGETS = [['small', 'On a shoestring', 60000, 1.25], ['medium', 'Properly', 450000, 1.12], ['large', 'Enormously', 3000000, 1]];
const STARS = [['nobody', 'Somebody new', 0, 2, 0.35], ['known', 'A known name', 0.25, 9, 0.05], ['you', 'You', 0, 0, 0]];
const prodOf = s => s.person.prod;
function prodBlock(s, h) {
  const d = HUSTLES_BY_ID[h.id];
  return !PRODS[h.id] ? 'Not in this line of work.' : s.person.prod ? 'You have one.' : hustleTier(d, h) < 2 ? `Become better known first: ${d.tiers[2][1].toLowerCase()}.` : h.rep < 50 ? `Needs a reputation of 50. Yours is ${Math.round(h.rep)}.` : s.person.money < PROD_COST ? `Needs ${fmtMoney(PROD_COST)}.` : null;
}
function renderProdDoor(h) {
  const x = PRODS[h.id];
  if (prodOf(G)) return '';
  return `<div class="opts" style="margin-top:10px">${optionButton({ label: `Open your own ${x[0]}`, icon: x[1], desc: `${x[3]} It becomes a business.`, fx: [[fmtMoney(PROD_COST), 'cost']], act: 'prod_open', args: [h.id], locked: prodBlock(G, h) })}</div>`;
}
registerAct('prod_open', (s, id) => {
  const h = hustleOf(s, id);
  if (!h || prodBlock(s, h)) return null;
  s.person.money -= PROD_COST;
  s.person.prod = { from: id, name: `${s.person.last} ${PRODS[id][4]}`, rep: 35, years: 0, made: 0, films: [], done: [], scripts: [] };
  newScripts(s);
  adjust(s, { happiness: 12, stress: 6 });
  log(s, `You opened your own ${PRODS[id][0]}, ${s.person.prod.name}.`, 'milestone');
  return { ok: true, title: s.person.prod.name, text: 'There is a brass plate, a sofa, and a telephone. It rang while you were still looking at the plate. You will find it under Business.' };
});
function newScripts(s) { const p = prodOf(s); p.scripts = Array.from({ length: 5 }, () => ({ id: uid('s'), title: projTitle(p.from), q: rand(18, 88), type: pick(['A quiet one', 'A loud one', 'A sad one', 'A strange one', 'One for families', 'One that frightened you']) })); }
const scriptWord = q => (q >= 74 ? 'You read it standing up' : q >= 56 ? 'You read it to the end' : q >= 38 ? 'It has a good page' : 'It has a nice font');
registerPopup('prod_make', (s, sid) => { const p = prodOf(s); const x = p && p.scripts.find(q => q.id === sid); return x ? { title: `"${x.title}"`, icon: PRODS[p.from][1], text: `${x.type}. ${scriptWord(x.q)}. How much?`, options: PROD_BUDGETS.map(b => ({ label: b[1], fx: [[fmtMoney(b[2]), 'cost'], [b[0] === 'small' ? '1 year' : b[0] === 'medium' ? '2 years' : '3 years']], act: 'popup_open', args: ['prod_star', sid, b[0]], locked: p.films.length >= MAX_JOBS ? 'Three at a time.' : s.person.money < b[2] ? `Needs ${fmtMoney(b[2])}.` : null })) } : null; });
registerPopup('prod_star', (s, sid, bid) => {
  const p = prodOf(s);
  const x = p && p.scripts.find(q => q.id === sid);
  const b = PROD_BUDGETS.find(q => q[0] === bid);
  if (!x || !b) return null;
  const mine = hustleOf(s, p.from);
  return { title: 'And who is in it?', icon: '🌟', text: `"${x.title}", ${b[1].toLowerCase()}.`, options: STARS.map(q => ({ label: q[1], desc: { nobody: 'Cheap. You may find somebody.', known: 'A quarter more. People will come.', you: 'You are free. You are also tired.' }[q[0]], fx: q[2] ? [[fmtMoney(b[2] * (1 + q[2])), 'cost']] : [], act: 'prod_go', args: [sid, bid, q[0]], locked: q[0] === 'you' && (!mine || mine.paused) ? 'You have stopped doing that.' : s.person.money < b[2] * (1 + q[2]) ? `Needs ${fmtMoney(b[2] * (1 + q[2]))}.` : null })) };
});
registerAct('prod_go', (s, sid, bid, star) => {
  const p = prodOf(s);
  const x = p && p.scripts.find(q => q.id === sid);
  const b = PROD_BUDGETS.find(q => q[0] === bid);
  const w = STARS.find(q => q[0] === star);
  if (!x || !b || !w || p.films.length >= MAX_JOBS || s.person.prison) return null;
  const cost = Math.round(b[2] * (1 + w[2]));
  const mine = hustleOf(s, p.from);
  if (s.person.money < cost || (star === 'you' && (!mine || mine.paused))) return null;
  s.person.money -= cost;
  p.scripts = p.scripts.filter(q => q !== x);
  const lift = star === 'you' ? Math.round(skillAvg(HUSTLES_BY_ID[p.from], mine) * 0.16) : star === 'nobody' && chance(w[4]) ? 12 : w[3];
  if (star === 'you') mine.burnout = clamp(mine.burnout + 14, 0, 100);
  p.films.push({ id: uid('f'), title: x.title, budget: cost, size: bid, q: clamp(x.q * 0.62 + lift + rand(4, 12), 5, 95), left: { small: 1, medium: 2, large: 3 }[bid], done: null });
  log(s, `${p.name} has started on "${x.title}".`, 'career');
  return { ok: true, title: `"${x.title}"`, text: pick(['There is a man with a clipboard. There is always a man with a clipboard.', 'On the first day somebody brought a goat. Nobody had asked for a goat. The goat stayed in.']), stay: true };
});
const PROD_CARE = [['notes', 'Watch it every day, and say things', '👀', 'smarts', 11, -5, 'You said two things. They were the right two.', 'You said forty things.'], ['trust', 'Leave them alone', '🤐', 'karma', 8, -4, 'They did it better, for not being looked at.', 'They had a very nice summer.'], ['more', 'Give them another fifth', '💸', null, 10, 0, 'You can see every penny of it. Most of it is rain.', '']];
registerPopup('prod_film', (s, fid) => { const p = prodOf(s); const f = p && p.films.find(q => q.id === fid); return f ? { title: `"${f.title}"`, icon: PRODS[p.from][1], text: `${f.left} year${f.left > 1 ? 's' : ''} to go. So far it is ${f.q >= 70 ? 'wonderful' : f.q >= 50 ? 'good' : f.q >= 32 ? 'all right' : 'a worry'}.`, options: PROD_CARE.map((c, i) => ({ label: c[1], icon: c[2], fx: c[0] === 'more' ? [[fmtMoney(f.budget * 0.2), 'cost']] : [[cap(c[3])]], act: 'prod_care', args: [fid, i], locked: f.done === s.person.age ? 'Done this year.' : c[0] === 'more' && s.person.money < f.budget * 0.2 ? `Needs ${fmtMoney(f.budget * 0.2)}.` : null })) } : null; });
registerAct('prod_care', (s, fid, i) => {
  const p = prodOf(s);
  const f = p && p.films.find(q => q.id === fid);
  const c = PROD_CARE[i];
  if (!f || !c || f.done === s.person.age) return null;
  if (c[0] === 'more') { const v = Math.round(f.budget * 0.2); if (s.person.money < v) return null; s.person.money -= v; f.budget += v; }
  f.done = s.person.age;
  const good = !c[3] || statCheck(s.person.stats[c[3]] + 6, 50, c[3]);
  f.q = clamp(f.q + (good ? c[4] : c[5]), 0, 100);
  return { ok: good, title: `"${f.title}"`, text: good || !c[7] ? c[6] : c[7] };
});
function prodWorth(s) { const p = prodOf(s); return p ? Math.round(120000 + p.rep * 9000 + p.films.reduce((t, f) => t + f.budget * 0.6, 0) + p.done.slice(-5).reduce((t, x) => t + Math.max(0, x.got) * 0.15, 0)) : 0; }
NET_WORTH_HOOKS.push(prodWorth);
registerAct('prod_sell', s => { const p = prodOf(s); if (!p) return null; const v = Math.round(prodWorth(s) * 0.9); s.person.money += Math.round(v * 0.82); s.person.prod = null; log(s, `You sold ${p.name} for ${fmtMoney(v)}.`, 'milestone'); return { ok: true, title: 'Sold', text: `${fmtMoney(v)}, less tax. They have kept your name on the door, and put a plant in front of it.` }; });
function yearProd(s) {
  const p = prodOf(s);
  if (!p) return;
  p.years++;
  p.last = -28000;
  for (const f of p.films.slice()) {
    f.left--;
    if (f.left > 0) continue;
    p.films = p.films.filter(q => q !== f);
    const score = f.q * 0.8 + p.rep * 0.14 + rand(-17, 17);
    const [name, times] = score >= 80 ? ['smash', rand(280, 520) / 100] : score >= 58 ? ['hit', rand(130, 215) / 100] : score >= 38 ? ['fine', rand(65, 108) / 100] : ['flop', rand(5, 32) / 100];
    const got = Math.round(f.budget * times * PROD_BUDGETS.find(b => b[0] === f.size)[3]);
    p.last += got; p.made += got - f.budget;
    p.rep = clamp(p.rep + { flop: -7, fine: 1, hit: 8, smash: 15 }[name], 0, 100);
    p.done.push({ title: f.title, result: name, got: got - f.budget, age: s.person.age });
    if (p.done.length > 12) p.done.shift();
    log(s, `"${f.title}" came out. It cost ${fmtMoney(f.budget)}, and brought back ${fmtMoney(got)}.${name === 'smash' ? ' There were queues round the block.' : name === 'flop' ? ' You saw it with nine other people. One of them was asleep.' : ''}`, name === 'smash' ? 'milestone' : 'money');
  }
  // Only a profit is taxed; getting your own money back is not.
  if (p.last >= 0) s.person.money += Math.round(p.last * 0.93); else payOrOwe(s.person, -p.last);
  newScripts(s);
}
registerSystem({
  id: 'projects', order: 52,
  init(s) { s.person.prod = null; }, migrate(s) { const p = s.person; if (p.prod === undefined) p.prod = null; for (const h of p.hustles.list) { ensureProjects(h); if (!h.open.length) refreshOpenings(s, h); } },
  heir(oldS, ns) { const p = ns.person; p.prod = null; const o = oldS.person.prod; if (o && oldS.people.some(n => n.alive && n.first === p.first && n.last === p.last && ['child', 'grandchild'].includes(n.role))) { p.prod = o; log(ns, `${o.name} is yours now. There is still a cup on the desk.`, 'family'); } },
  year(s) { if (!s.person.prison) yearProd(s); }
});
FLOW_HOOKS.push(s => { const p = prodOf(s); return p && p.last ? [[p.name, p.last]] : []; });
function renderProd() {
  const p = prodOf(G);
  if (!p) return '';
  const x = PRODS[p.from];
  return `<div class="card"><h2>${x[1]} ${esc(p.name)}</h2><p class="small muted">Your own ${x[0]}. ${x[3]}</p>${statBar('Reputation', p.rep)}${kvRow('Made so far', fmtMoney(p.made))}${kvRow('Worth about', fmtMoney(prodWorth(G)))}
    <p class="eyebrow" style="margin-top:12px">Being made: ${p.films.length} of ${MAX_JOBS}</p>${p.films.length ? `<div class="opts">${p.films.map(f => optionButton({ label: `"${f.title}"`, icon: x[1], desc: f.done === G.person.age ? 'Looked after, this year.' : 'You could look in on it.', fx: [[fmtMoney(f.budget), 'cost'], [`${f.left} to go`]], act: 'popup_open', args: ['prod_film', f.id] })).join('')}</div>` : '<p class="small muted" style="margin:0">Nothing. The telephone is looking at you.</p>'}
    <p class="eyebrow" style="margin-top:14px">On your desk this year</p><div class="opts">${p.scripts.map(q => optionButton({ label: `"${q.title}"`, icon: '📄', desc: `${q.type}. ${scriptWord(q.q)}.`, act: 'popup_open', args: ['prod_make', q.id], locked: p.films.length >= MAX_JOBS ? 'Three at a time.' : null })).join('')}</div>
    ${p.done.length ? `<p class="eyebrow" style="margin-top:14px">Made here</p>${p.done.slice(-6).reverse().map(q => kvRow(esc(q.title), `${{ flop: 'Flop', fine: 'Fine', hit: 'Hit', smash: 'Sensation' }[q.result]}, ${q.got >= 0 ? '+' : ''}${shortMoney(q.got)}`)).join('')}` : ''}<div class="row wrap">${actBtn(`Sell it for about ${shortMoney(prodWorth(G) * 0.9)}`, 'prod_sell', [])}</div></div>`;
}

/* ---------------- A store cupboard, for the hustles that need one ---------------- */

const hgood = (id, i) => { const g = (HUSTLE_GOODS[id] || [])[i]; return !g ? null : Array.isArray(g) ? { name: g[0], x: g[1], v: g[2] } : { name: g, x: 1, v: 3 }; };
const hstockCost = h => Math.round((500 + Math.max(0, HUSTLES_BY_ID[h.id].tiers[hustleTier(HUSTLES_BY_ID[h.id], h)][2]) * 0.02) / 10) * 10;
registerPopup('hustle_stock', (s, id) => {
  const h = hustleOf(s, id);
  if (!h || !HUSTLE_GOODS[id]) return null;
  return { title: 'Stock up', icon: '📦', text: 'Each once a year. What you have in, you can sell.', options: HUSTLE_GOODS[id].map((_, i) => { const g = hgood(id, i); const c = Math.round(hstockCost(h) * g.x); return { label: g.name, fx: [[fmtMoney(c), 'cost'], [`Brings back about ${fmtMoney(c * (1.25 + g.v / 14))}`]], act: 'hustle_stock_buy', args: [id, i], locked: usedThisYear(s, `hs_${id}_${i}`) ? 'You have it in.' : h.paused ? 'On hold.' : s.person.money < c ? `Needs ${fmtMoney(c)}.` : null }; }), close: 'Done' };
});
registerAct('hustle_stock_buy', (s, id, i) => {
  const h = hustleOf(s, id);
  const g = hgood(id, i);
  if (!h || !g || h.paused || usedThisYear(s, `hs_${id}_${i}`)) return null;
  const c = Math.round(hstockCost(h) * g.x);
  if (s.person.money < c) return null;
  markUsed(s, `hs_${id}_${i}`);
  s.person.money -= c;
  h.stocked = (h.stocked || 0) + Math.round(c * (1.25 + g.v / 14));
  if (g.x > 1) h.rep = clamp(h.rep + 2, 0, 100);
  return { popup: 'hustle_stock', args: [id] };
});
