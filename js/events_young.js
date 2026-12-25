/* ============================================================
   SECOND CHANCE - growing up: events from 3 to 17

   young(id, min, max, title, text, choices, opts)
   choice = [label, fx, text]                          always happens
          = [label, stat, base, fx, text, fx2, text2]  a check: win or lose
   Put the number of the stat you need in `base` (see statCheck).
   ============================================================ */

function young(id, minAge, maxAge, title, text, choices, opts) {
  const ev = Object.assign({
    id, minAge, maxAge, title, text, cooldown: 8, weight: 2, young: true,
    choices: choices.map(c => ({
      label: c[0],
      effect: s => {
        if (typeof c[1] === 'function') return c[1](s);
        if (typeof c[1] !== 'string') { adjust(s, c[1]); return c[2]; }
        const win = statCheck(s.person.stats[c[1]], c[2], c[1]);
        adjust(s, win ? c[3] : c[5]);
        return win ? c[4] : c[6];
      }
    }))
  }, opts || {});
  EVENTS.push(ev);
  EVENTS_BY_ID[id] = ev;
}
// Taking a car ends in the usual trouble when it goes wrong.
function takeTheCar(s) {
  if (statCheck(s.person.stats.crime, 40, 'crime')) { adjust(s, { crime: 6, happiness: 8 }); return 'You parked it better than you found it.'; }
  adjust(s, { crime: 3, stress: 8, happiness: -6 });
  recordOffense(s, 'joyriding', 1);
  return 'A blue light came on in the mirror. The owner turned out to be a judge.';
}
const pupil = s => inSchool(s.person) && !s.person.prison;

young('imaginary_friend', 3, 6, 'Somebody else at dinner', 'You have a friend called Mr. Button. Nobody else can see him, and he is hungry.', [
  ['Set a place for him', { creative: 4, happiness: 3 }, 'Mr. Button had seconds. Your parents bought more peas.'],
  ['Blame him for the broken lamp', { karma: -2, crime: 1 }, 'Mr. Button was sent to his room. You visited him there.'],
  ['Tell him to go home', { smarts: 1, happiness: -2 }, 'He took it well. He took his hat, too.']]);
young('wall_art', 3, 6, 'The long white wall', 'There is a marker in your hand and nobody in the hall.', [
  ['Draw the whole family', { creative: 5 }, 'It was three metres long. One uncle is still there, behind the coat rack.'],
  ['Just a small line', { creative: 1, happiness: 1 }, 'The line was small. The conversation about it was not.'],
  ['Put the lid back on', { karma: 2 }, 'Nobody ever knew how close it was.']]);
young('night_light', 3, 8, 'The shape on the chair', 'It is dark, and the chair has grown shoulders.', [
  ['Go and look', 'happiness', 45, { happiness: 6 }, 'It was a coat. You told it to be more careful.', { stress: 5 }, 'It was a coat, but it took you an hour to be sure.'],
  ['Shout for a grown-up', { happiness: 2 }, 'Someone came, sat on the shoulders, and read you a story.'],
  ['Hide until morning', { stress: 4 }, 'You slept with one foot out, in case you had to run.']]);
young('not_your_dog', 4, 9, 'A dog with no collar', 'It followed you home. It has very good manners and one ear.', [
  ['Hide it in the shed', { happiness: 6, crime: 1, karma: 1 }, 'You had a dog for four days. They were excellent days.'],
  ['Put up posters', { karma: 6 }, 'An old man cried at your gate and gave you a jar of honey.'],
  ['Walk it back the way it came', { fitness: 2 }, 'You walked for an hour. The dog knew the way all along.']]);
young('first_day', 5, 6, 'A very large door', 'It is the first day of school. Everybody else seems to know where to stand.', [
  ['Hold your own hand and walk in', 'happiness', 45, { happiness: 6 }, 'You picked the peg with the whale on it. It was yours for six years.', { happiness: -3, stress: 3 }, 'You walked into the wrong class and were too polite to leave.'],
  ['Find another one who is crying', { karma: 4, happiness: 2 }, 'You cried together. Then you found the sand.'],
  ['Refuse to let go of the gate', { stress: 4 }, 'It took two teachers and a biscuit.']], { once: true, cond: pupil });
young('school_play', 6, 12, 'The school play', 'The list is on the wall. There is a lead, a villain, and the back half of a horse.', [
  ['Try for the lead', 'creative', 50, { creative: 5, happiness: 8 }, 'You forgot one line and made up a better one.', { happiness: -4, creative: 2 }, 'You were given Third Tree. You were a very good tree.'],
  ['The villain, please', { creative: 3, happiness: 4 }, 'The little ones were afraid of you until June.'],
  ['Work the lights', { smarts: 2 }, 'You turned the moon on. Nobody else in the building could do that.'],
  ['Stay out of it', { stress: -2 }, 'You sat in row four and clapped for the horse.']], { cond: pupil });
young('party_list', 6, 12, 'Seven chairs', 'You can invite seven people to your birthday. There are nine names on your list.', [
  ['Leave out the two loudest', { stress: 2, happiness: 3 }, 'It was a calm party. Two people did not speak to you until spring.'],
  ['Invite everyone', { happiness: 7, money: 0 }, 'Nine children, seven chairs, one broken vase. A triumph.'],
  ['Ask the kid nobody asks', { karma: 6, happiness: 3 }, 'They brought a present they had made. You still have it.'],
  ['Just family and cake', { happiness: 2 }, 'Your grandmother beat everyone at cards.']], { cond: pupil });
young('stolen_lunch', 6, 12, 'Someone took your lunch money', 'You saw who it was. So did half the cafeteria, and now they are all watching you.', [
  ['Ask for it back, loudly', 'fitness', 45, { happiness: 6, fitness: 1 }, 'They gave it back with a cough and a joke. The joke was weak.', { happiness: -5, health: -2 }, 'They gave you back a push instead.'],
  ['Tell a teacher', { karma: 2, happiness: -2 }, 'You got the money back and a new nickname.'],
  ['Take something of theirs', 'crime', 30, { crime: 3, happiness: 4 }, 'Their pencil case turned up in the fish tank. No witnesses.', { crime: 1, stress: 5, karma: -3 }, 'You were caught with your hand in the wrong bag.'],
  ['Say nothing and go hungry', { happiness: -4, stress: 2 }, 'You ate an apple core and thought about justice.']], { cond: pupil });
young('poster_board', 8, 13, 'The science fair', 'You have a poster board, two weeks and a volcano-shaped hole in your imagination.', [
  ['Build something real', 'smarts', 55, { smarts: 4, happiness: 6 }, 'Your water filter worked. The judge drank from it, which was brave.', { smarts: 2, happiness: -2 }, 'It leaked on a rival. Points were taken off.'],
  ['Make the volcano', { creative: 2, happiness: 2 }, 'There were six volcanoes. Yours was the loudest.'],
  ['Pay an older kid to do it', { crime: 2, karma: -3 }, 'You came second with a project you could not pronounce.']], { cond: pupil });
young('new_kid', 7, 13, 'The new kid', 'They have a strange coat, a stranger lunch and nobody to sit with.', [
  ['Sit down next to them', s => { const f = addPerson(s, 'friend', { age: s.person.age, closeness: 60 }); adjust(s, { karma: 4, happiness: 4 }); return `Their name was ${f.first}. The lunch was better than yours.`; }],
  ['Smile from a safe distance', { karma: 1 }, 'They smiled back. It was a start that did not go anywhere.'],
  ['Make a joke about the coat', { karma: -5, happiness: 2 }, 'People laughed. You thought about it in bed.']], { cond: pupil });
young('picked_last', 7, 13, 'Two captains', 'They are picking teams. The line is getting shorter and you are still in it.', [
  ['Play like you mean it', 'fitness', 50, { fitness: 3, happiness: 7 }, 'You scored. The captain said your name correctly for the first time.', { fitness: 2, happiness: -4 }, 'You ran a great deal and touched the ball once, with your face.'],
  ['Offer to keep score', { smarts: 1 }, 'You kept it fairly, except for one goal.'],
  ['Walk off', { happiness: -1, stress: -2 }, 'You read under a tree. It was a very good tree.']], { cond: pupil });
young('answer_sheet', 9, 15, 'A folded piece of paper', 'It is tomorrow\'s test, with answers. It costs five dollars or a favour.', [
  ['Buy it', 'crime', 30, { crime: 3, karma: -3 }, 'You got two wrong on purpose. That is called craft.', { crime: 1, stress: 6, karma: -3, happiness: -4 }, 'Everybody who bought it wrote the same wrong answer to question nine.'],
  ['Study tonight instead', { smarts: 3, stress: 3 }, 'You passed on your own. It felt better than it should have.'],
  ['Tell the teacher', { karma: 3, happiness: -4 }, 'The test was changed. So was your seat at lunch.']], { cond: pupil });
young('class_pet', 7, 10, 'The class hamster', 'It is your weekend to look after Biscuit. The cage door has been open for an unknown length of time.', [
  ['Search every room', 'smarts', 45, { smarts: 2, happiness: 5 }, 'He was in the piano. He looked rested.', { stress: 6 }, 'You found him on Sunday night, in a boot, furious.'],
  ['Buy one that looks the same', { crime: 2, karma: -1 }, 'Nobody noticed that Biscuit had become a girl.'],
  ['Confess on Monday', { karma: 5, stress: 4 }, 'Biscuit walked back in by himself during your apology.']], { cond: pupil });
young('tree_dare', 7, 13, 'The tall tree', 'Somebody says you will not climb it. Somebody is quite right to wonder.', [
  ['Go to the top', 'fitness', 55, { fitness: 3, happiness: 8 }, 'You could see the sea, or possibly a car park.', { health: -8, happiness: -2 }, 'You came down faster than you went up. Everyone signed the cast.'],
  ['Go halfway and wave', { fitness: 1, happiness: 3 }, 'From halfway, you explained, the view is more detailed.'],
  ['Say no', { stress: -1, smarts: 1 }, 'Someone else broke an arm. You brought grapes.']]);
young('gap_tooth', 6, 8, 'A gap in the front', 'The tooth is out. There is a market for teeth, and you have heard the prices vary.', [
  ['Leave it under the pillow', { money: 2, happiness: 4 }, 'Two dollars. The market is steady.'],
  ['Leave a note asking for more', { money: 5, crime: 1 }, 'Five dollars, and a note back in familiar handwriting.'],
  ['Keep it in a matchbox', { creative: 1 }, 'You found it again at thirty and frightened yourself.']], { once: true });
young('sibling_blame', 5, 12, 'The broken window', 'The ball was yours. The kick was shared. Only one of you is in the room.', [
  ['Own up', { karma: 4, happiness: -1 }, 'You paid for it in washing-up, over eleven weeks.'],
  ['Blame your sibling', s => { const x = livingPeople(s, 'sibling')[0]; adjustCloseness(x, -10); adjust(s, { crime: 2, karma: -4 }); return `${x.first} took the punishment and never forgot it.`; }],
  ['Fix it with tape', { creative: 2 }, 'It held until the first wind.']], { cond: s => livingPeople(s, 'sibling').length > 0 });
young('lemonade', 7, 12, 'Open for business', 'It is hot. You have lemons, a table and a road with cars on it.', [
  ['Charge a dollar', { money: 24, smarts: 1 }, 'You made $24 and learned what a permit is.'],
  ['Charge three and call it organic', 'smarts', 50, { money: 60, crime: 1 }, 'You made $60. The lemons were from the same bag.', { money: 9 }, 'One person paid. He was your uncle.'],
  ['Give it away', { karma: 5, happiness: 3 }, 'A bus driver drank four and beeped at you all summer.']]);
young('spelling', 8, 12, 'One word from the trophy', 'The hall is silent. The word is "necessary", and you are suddenly not sure of anything.', [
  ['Spell it fast', 'smarts', 55, { smarts: 3, happiness: 9 }, 'One c, two s. The trophy was plastic and perfect.', { happiness: -4 }, 'Two c. You will never get it wrong again.'],
  ['Ask for it in a sentence', { smarts: 1, happiness: 2 }, '"It is not necessary to sigh," said the judge. You came second.']], { cond: pupil });
young('match_day', 9, 17, 'Match day', 'The whole school is on the touchline. Your boots are on the right feet. You checked twice.', [
  ['Take the shot yourself', 'fitness', 60, { fitness: 3, happiness: 10 }, 'It went in off the post. People you had never met lifted you up.', { happiness: -5, fitness: 1 }, 'It went over the bar, the fence and the road.'],
  ['Pass to the free player', { karma: 3, happiness: 5, fitness: 2 }, 'They scored. They pointed at you, which was the best part.'],
  ['Defend for your life', { fitness: 3, health: -2 }, 'Nil-nil. You had grass in places grass should not go.']],
  { cond: s => pupil(s) && s.person.school.clubs.includes('sports'), cooldown: 2, weight: 5 });
young('group_project', 11, 17, 'Four names, one worker', 'The project is due Friday. The other three have contributed a font.', [
  ['Do it all yourself', { smarts: 3, stress: 7 }, 'You got an A. So did the font.'],
  ['Hand out jobs and chase them', 'smarts', 50, { smarts: 2, happiness: 5 }, 'They were useful once they were frightened.', { stress: 6 }, 'You received one photo of a cat, labelled "research".'],
  ['Leave their names off', { karma: -2, happiness: 2 }, 'Honest, accurate, and very unpopular.']], { cond: pupil });
young('first_crush', 11, 15, 'A note in your locker', 'It says, in careful handwriting, that someone thinks you are "ok".', [
  ['Write back', 'looks', 45, { happiness: 9 }, 'You held hands for eleven minutes behind the gym.', { happiness: -4, stress: 3 }, 'It was for the locker next to yours.'],
  ['Show your friends', { happiness: 3, karma: -3 }, 'They read it aloud. Someone at the next table went red.'],
  ['Keep it and say nothing', { happiness: 4 }, 'You knew it by heart by Thursday.']], { once: true, cond: pupil });
young('group_chat', 13, 17, 'Forty-one new messages', 'Someone has posted a photo of a boy in your year. It is not a kind photo.', [
  ['Tell them to take it down', 'happiness', 50, { karma: 7, happiness: 3 }, 'It was gone in a minute. He never knew who said it.', { karma: 5, happiness: -5 }, 'They took it down and then took you out of the chat.'],
  ['Mute it', { stress: 2, karma: -2 }, 'The phone was quiet. You were not.'],
  ['Pass it on', { karma: -8, happiness: 1 }, 'By lunch everyone had seen it. He went home early.']]);
young('fake_id', 15, 17, 'A very average photograph', 'For sixty dollars you can be twenty-two and from Ohio.', [
  ['Buy one', 'crime', 35, { money: -60, crime: 4, happiness: 4 }, 'The man at the door looked at it, looked at you, and sighed you in.', { money: -60, crime: 2, stress: 5 }, 'It was taken off you by a doorman who collected them.'],
  ['Make them yourself and sell them', 'creative', 55, { money: 240, crime: 6, karma: -3 }, 'You sold four. Ohio became very popular.', { crime: 2, stress: 8 }, 'You spelled Ohio wrong.'],
  ['Stay seventeen', { smarts: 1 }, 'You went for pizza. It was, honestly, better.']], { cond: s => s.person.money >= 60 });
young('friend_trouble', 13, 17, 'Midnight at your window', 'A friend is outside with a bag. They do not want to go home, and they do not want you to ask why.', [
  ['Let them in and wake your parents', { karma: 6, stress: 3 }, 'Your mother made toast and a phone call. It was the right one.'],
  ['Let them in and keep it secret', { karma: 3, stress: 6, happiness: 2 }, 'They slept on your floor for three nights and never mentioned it again.'],
  ['Give them your savings', s => { const m = Math.min(s.person.money, 100); s.person.money -= m; adjust(s, { karma: 5 }); return `You gave them ${fmtMoney(m)}. A postcard came in the spring.`; }]]);
young('driving_lesson', 16, 17, 'Hands at ten and two', 'There is a car, an empty road and a parent holding on to the door.', [
  ['Ease off the clutch', 'smarts', 45, { happiness: 7 }, 'You reached twenty and felt like the wind.', { stress: 5, happiness: -1 }, 'You hit the only bin in the county.'],
  ['Drive as you have seen it done in films', { crime: 2, happiness: 5, stress: 4 }, 'You were asked to pull over and swap seats.']], { once: true });
young('school_dance', 14, 17, 'The school dance', 'It is on Friday. Everyone is pretending not to care, with real effort.', [
  ['Ask someone', 'looks', 50, { happiness: 10 }, 'They said yes before you finished the sentence, which was lucky, because it had no end.', { happiness: -6 }, 'They said they were washing their hair. All of it.'],
  ['Go with your friends', { happiness: 6, stress: -3 }, 'You danced in a circle around the coats.'],
  ['Help with the music', { creative: 4 }, 'You played one slow song and watched the whole room rearrange itself.'],
  ['Stay home', { stress: -2, happiness: -1 }, 'You saw every photo by midnight.']], { cond: pupil, cooldown: 2 });
young('unlocked_car', 14, 17, 'The keys are in it', 'Your friend is already in the passenger seat. It is not his car either.', [
  ['Take it around the block', takeTheCar],
  ['Take the radio', { crime: 4, money: 70, karma: -4 }, 'It sold for $70 to a man who asked no questions, slowly.'],
  ['Lock it and walk away', { karma: 3 }, 'Your friend called you boring all the way home. He still had a clean record.']]);
young('teacher_believes', 13, 17, 'Stay behind a minute', 'Your teacher puts your last essay on the desk. "Did you write this?" It does not sound like an accusation.', [
  ['Yes', { smarts: 3, creative: 3, happiness: 6 }, '"Then stop hiding it," they said, and lent you a book.'],
  ['Shrug', { happiness: 1 }, 'They kept a copy. You found that out at your graduation.'],
  ['Ask how to get better', { smarts: 5, stress: 2 }, 'You stayed until the cleaner turned the lights off.']], { cond: pupil });
young('name_badge', 14, 17, 'A summer with a name badge', 'Three places will take you, and none of them will take you seriously.', [
  ['Ice cream van', { money: 600, happiness: 4 }, 'You can still hear the tune. You always will.'],
  ['Stacking shelves at night', { money: 1000, stress: 5, fitness: 2 }, 'You learned the price of everything and the hour of dawn.'],
  ['Running "parcels" for a cousin', 'crime', 40, { money: 1600, crime: 6, karma: -3 }, 'You never looked inside. They liked that about you.', { money: 200, crime: 3, stress: 8 }, 'You looked inside. You gave the bag back and walked very fast.'],
  ['Sleep', { stress: -10, happiness: 3 }, 'It was the best summer of your life and you missed most of it.']], { cooldown: 2 });
young('yearbook', 17, 17, 'One line under your photo', 'The yearbook wants a quote. It will outlive most of the people in it.', [
  ['Something sincere', { happiness: 3, karma: 2 }, 'Three people told you, years later, that it helped.'],
  ['Something funny', { creative: 2, happiness: 4 }, 'It got past the editor. The headteacher noticed in August.'],
  ['Your initials and a full stop', { smarts: 1 }, 'Mysterious. People assumed you went on to great things.']], { once: true, cond: pupil });
young('grandparent', 5, 16, 'A long afternoon', 'Your grandfather wants to teach you something. He has not said what. It involves string.', [
  ['Sit down and learn', { smarts: 2, karma: 3, happiness: 3 }, 'You can still tie that knot. You have never needed it. You are ready.'],
  ['Ask about the war instead', { smarts: 2 }, 'He told you about the food, and the mud, and then he told you to go and play.'],
  ['Say you have homework', { stress: -1, karma: -2 }, 'He wound the string back up. You heard the drawer close.']]);
