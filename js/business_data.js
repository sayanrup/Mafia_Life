/* ============================================================
   SECOND CHANCE - the 23 kinds of business
   biz(id, icon, name, industry, price, yearlyCosts, needs, desc, actions, upgrades)
     needs   : { age, standing (0-100), clean }
     action  : [id, label, desc, cost in % of price, odds 0-1, effects, good, bad]
     upgrade : [id, label, desc, cost in % of price, effects]
     effects : q quality, f fame, m staff morale (points)
               s sales this year (%), b sales for good (%)
               c yearly costs for good (%, negative is cheaper)
               cash: % of yearly sales, paid in at once
   ============================================================ */

const BIZ_TYPES = [];
function biz(id, icon, name, industry, price, costs, needs, desc, actions, upgrades) {
  BIZ_TYPES.push({ id, icon, name, industry, price, costs, needs: Object.assign({ age: 18, standing: 0 }, needs), desc, actions, upgrades });
}

biz('stall', '🍋', 'Market stall', 'Retail', 3000, 6000, {}, 'A table, a cloth and a good spot by the gate.', [
  ['spot', 'Fight for a better spot', 'Arrive at four in the morning.', 2, 0.6, { s: 14, f: 4 }, 'You got the corner. The man with the cheese is not speaking to you.', 'He was there at three.'],
  ['haggle', 'Learn to haggle', 'With people who have done it for forty years.', 0, 0.75, { b: 4, q: 3 }, 'You said "I am robbing myself" and nearly believed it.', 'You bought your own stock back.'],
  ['stock', 'Find better stock', 'A van, a warehouse, a hunch.', 12, 0.7, { q: 10, s: 8 }, 'Nobody else had them. Everybody wanted them.', 'Four hundred left shoes.'],
  ['regulars', 'Remember the regulars', 'Names, dogs, operations.', 0, 0.9, { f: 8, m: 3 }, 'They come for you now. The lemons are an excuse.', 'You asked after a dog that had died.']],
  [['awning', 'A proper awning', 'It rains. People buy under it.', 10, { b: 7 }], ['card', 'Card machine', 'Nobody carries coins.', 6, { b: 9 }], ['trailer', 'A trailer', 'Three markets a week, not one.', 45, { b: 22, c: 8 }]]);
biz('foodtruck', '🌮', 'Food truck', 'Food', 35000, 48000, {}, 'One recipe, four wheels, no toilet.', [
  ['menu', 'Rework the menu', 'Shorter is better.', 2, 0.75, { q: 8, s: 5 }, 'Four things, all of them wonderful.', 'People asked for the old one.'],
  ['festival', 'Work a festival', 'Three days without lying down.', 6, 0.65, { cash: 16, f: 7, m: -5 }, 'You sold nine hundred, and dreamed about napkins.', 'It rained for three days and the field ate the truck.'],
  ['office', 'Park by the offices', 'They are so hungry, and so bored.', 1, 0.8, { s: 12 }, 'There is a queue at ten to twelve.', 'A sandwich shop called the council.'],
  ['critic', 'Feed a food writer', 'Pretend you did not notice.', 1, 0.45, { f: 18 }, '"Go before everyone else does," it said. Everyone else did.', 'She wrote about the napkins.']],
  [['fryer', 'Second fryer', 'Twice as fast, twice as hot.', 14, { b: 12 }], ['wrap', 'Paint the truck', 'It can be seen from space.', 8, { f: 12 }], ['second', 'A second truck', 'You cannot be in both.', 70, { b: 40, c: 26 }]]);
biz('cafe', '☕', 'Cafe', 'Food', 90000, 140000, {}, 'Steam, chairs, one impossible customer.', [
  ['beans', 'Change your beans', 'It matters to eleven people, loudly.', 2, 0.75, { q: 9 }, 'The eleven people wept.', 'It tastes like a pencil.'],
  ['bake', 'Bake in the morning', 'The smell does the selling.', 1, 0.85, { s: 9, q: 4, m: -3 }, 'People follow it in from the bus stop.', 'The smoke alarm also did some selling.'],
  ['openmic', 'Host an open mic', 'Bravery, mostly.', 1, 0.6, { f: 9, s: 4 }, 'A shy man read a poem about his van. Nobody breathed.', 'Three hours of the same song.'],
  ['laptops', 'Ban laptops at weekends', 'Turn the tables.', 0, 0.55, { s: 14, f: -2 }, 'People talked to each other. Some of them are now married.', 'They wrote about you, on their laptops.'],
  ['suppliers', 'Haggle with suppliers', 'Milk is negotiable.', 0, 0.65, { c: -3 }, 'You saved nine cents a bottle, forever.', 'The milk arrives last now.']],
  [['machine', 'A serious machine', 'It has a name. It is Italian.', 16, { q: 14 }], ['garden', 'Open the garden', 'Twelve more tables and some wasps.', 13, { b: 14 }], ['app', 'Order ahead', 'They walk in, take it, and nod.', 8, { b: 10 }]]);
biz('bookshop', '📚', 'Bookshop', 'Media', 160000, 165000, {}, 'It has never made anyone rich. People go on opening them.', [
  ['reading', 'Host an author', 'Wine, folding chairs, one long question from the back.', 1, 0.75, { f: 10, s: 5 }, 'She signed until midnight and left her scarf.', 'Four people came. One was lost.'],
  ['club', 'Start a book club', 'They will read it. Some of them.', 0, 0.9, { f: 7, b: 3 }, 'They argue about endings and buy the next one.', 'They now meet without you.'],
  ['rare', 'Hunt rare books', 'Attics, estates, luck.', 5, 0.45, { cash: 22, q: 5 }, 'A first edition, holding up a table leg.', 'You bought a very old bus timetable.'],
  ['publish', 'Publish a local writer', 'Somebody has to be first.', 4, 0.4, { cash: 30, f: 14 }, 'It was reviewed in a real newspaper. You reprinted twice.', 'There are nine hundred copies in your hallway.'],
  ['window', 'Do the window properly', 'It takes all night.', 1, 0.85, { s: 8 }, 'Children stood in front of it and would not be moved.', 'The whale fell over at noon.']],
  [['cafecorner', 'A coffee corner', 'They stay longer. They drip.', 9, { b: 13 }], ['online', 'Sell online', 'To people who cannot reach your street.', 6, { b: 12 }], ['vault', 'A case for the rare ones', 'Glass, humidity, a small key.', 8, { q: 12, b: 5 }]]);
biz('pawn', '💍', 'Pawn shop', 'Retail', 120000, 84000, {}, 'Everything here was somebody\'s, on a better day.', [
  ['appraise', 'Train your eye', 'Gold, glass, and people lying about both.', 1, 0.85, { q: 10, b: 3 }, 'You can tell by the weight now, with your eyes shut.', 'You paid ninety dollars for a spoon.'],
  ['loan', 'Lend more', 'Interest is patient.', 6, 0.7, { cash: 14, f: -2 }, 'Most of them came back. They always look at you first.', 'Most of them did not come back.'],
  ['auction', 'Hold an auction', 'Fast talking, slow bidding.', 1, 0.6, { cash: 18, f: 5 }, 'Two brothers bid against each other over a lamp.', 'The hammer broke. It was the best thing in the sale.'],
  ['noquestions', 'Ask fewer questions', 'A man has four bicycles and no helmet.', 0, 0.65, { cash: 26, f: -6, heat: 8 }, 'You did not ask. He did not say. The bicycles were lovely.', 'One of the bicycles belonged to a detective.'],
  ['repair', 'Hire a watch mender', 'He hums.', 2, 0.85, { q: 7, s: 6 }, 'Things come in dead and go out ticking.', 'He hums all day.']],
  [['safe', 'A real safe', 'Now you can take the good stuff.', 5, { b: 10 }], ['cameras', 'Cameras', 'One is even real.', 3, { q: 4, c: -3 }], ['web', 'Online shop', 'Someone in Norway wants the accordion.', 6, { b: 16 }]]);
biz('petshop', '🐹', 'Pet centre', 'Retail', 95000, 110000, {}, 'It smells of hay and responsibility.', [
  ['adopt', 'Run an adoption day', 'Good for everyone, terrible for the carpet.', 1, 0.85, { f: 12, s: 4 }, 'Fourteen went home. One was a donkey.', 'Two of them adopted each other.'],
  ['groom', 'Offer grooming', 'Bring gloves.', 3, 0.8, { b: 6, q: 4 }, 'A poodle left looking like a duchess.', 'The cat won.'],
  ['exotic', 'Stock something exotic', 'It has a warning on the box.', 5, 0.5, { cash: 15, f: 4 }, 'A man drove two hundred miles for a frog.', 'It is somewhere in the ceiling.'],
  ['vet', 'Bring in a vet on Fridays', 'The queue purrs.', 2, 0.85, { q: 9, f: 4 }, 'People trust you with the thing they love most.', 'He is afraid of parrots.']],
  [['aquarium', 'A wall of fish', 'People come just to stand there.', 12, { f: 10, b: 8 }], ['kennels', 'Holiday kennels', 'Booked until August, always.', 26, { b: 20, c: 6 }], ['van', 'Mobile grooming van', 'It plays a tune.', 15, { b: 12 }]]);
biz('garage', '🔧', 'Repair garage', 'Automotive', 150000, 190000, {}, 'They bring you a noise. You find it.', [
  ['honest', 'Tell them it is a five dollar fix', 'It was only a loose clip.', 0, 0.95, { f: 11, q: 3 }, 'She sent her whole street.', 'He did not believe you and went elsewhere.'],
  ['classic', 'Restore a classic', 'Weekends, chrome, swearing.', 6, 0.5, { cash: 20, f: 8 }, 'It drove out in the rain and people clapped.', 'It is still on the ramp. It has a nest in it.'],
  ['fleet', 'Win a fleet contract', 'Eighty identical vans.', 1, 0.45, { b: 14 }, 'Steady, dull and glorious.', 'Your cousin undercut you.'],
  ['upsell', 'Find extra work', 'Everything needs something.', 0, 0.7, { s: 15, f: -8 }, 'The bills got longer. So did the faces.', 'One of them was a mechanic.']],
  [['lift', 'Second lift', 'Two cars in the air.', 12, { b: 18 }], ['diagnostics', 'Diagnostic computer', 'It says the same as you, but with a chart.', 9, { q: 12 }], ['electric', 'Electric car bay', 'Rubber gloves and the future.', 18, { b: 16 }]]);
biz('realty', '🏘️', 'Estate agency', 'Property', 250000, 200000, { age: 21 }, 'You sell the light in the kitchen.', [
  ['listing', 'Win new listings', 'Tea with strangers.', 1, 0.75, { s: 12 }, 'She chose you because you patted the dog.', 'She chose her nephew.'],
  ['open', 'Host open houses', 'Bread in the oven. It is not even your oven.', 1, 0.7, { s: 9, f: 4 }, 'Two couples met on the stairs and began a war.', 'Someone used the bath.'],
  ['photos', 'Better photographs', 'Every room is now enormous.', 2, 0.85, { q: 9, s: 3 }, 'The cupboard looks like a cathedral.', 'A man is visible in the mirror, eating.'],
  ['luxury', 'Go after luxury homes', 'New shoes first.', 4, 0.4, { cash: 30, f: 9 }, 'One sale paid for the whole year.', 'He bought it from the other agent, in your chair.'],
  ['lettings', 'Take on lettings', 'Boilers, forever.', 2, 0.85, { b: 8 }, 'It pays every month, and rings every night.', 'All eleven boilers, one weekend.']],
  [['crm', 'A proper system', 'No more sticky notes.', 4, { q: 6, b: 6 }], ['office', 'High street office', 'Big window, small trees.', 14, { f: 14, c: 5 }], ['academy', 'Train your own agents', 'They all have the same handshake.', 9, { b: 14, m: 8 }]]);
biz('bar', '🍸', 'Bar and nightclub', 'Nightlife', 280000, 320000, { age: 21 }, 'It is dark for a reason.', [
  ['dj', 'Book a name', 'Her rider includes a goose.', 5, 0.6, { cash: 13, f: 11 }, 'The queue went around two corners.', 'She played one song, for two hours.'],
  ['drinks', 'New drinks list', 'One of them smokes.', 2, 0.8, { q: 9, s: 4 }, 'People photograph them and forget to drink.', 'One of them smoked, and then the curtain did.'],
  ['theme', 'Theme night', 'It is always the seventies.', 1, 0.7, { s: 10, m: 4 }, 'Your accountant came in flares.', 'You came as the only one in costume.'],
  ['door', 'Fix the door', 'Who gets in is who you are.', 1, 0.75, { q: 6, f: 6 }, 'There is a rule. Nobody can work out what it is.', 'They turned away the owner. That is you.'],
  ['late', 'Serve after hours', 'The lights are off. The till is not.', 0, 0.6, { cash: 18, heat: 9 }, 'What happened after three stayed there, mostly.', 'The inspector likes gin.']],
  [['sound', 'A real sound system', 'You feel it in your teeth.', 10, { q: 13 }], ['vip', 'VIP room', 'The same room, with a rope.', 9, { b: 15 }], ['terrace', 'Roof terrace', 'The city, and somebody crying.', 20, { b: 18, f: 6 }]]);
biz('gym', '🏋️', 'Gym', 'Fitness', 400000, 380000, { age: 21 }, 'January pays for everything.', [
  ['january', 'New year campaign', 'Shame is a renewable resource.', 3, 0.85, { s: 15 }, 'Six hundred joined. You will see forty of them again.', 'Everyone joined the one with the pool.'],
  ['classes', 'Add classes', 'One involves a trampoline.', 2, 0.8, { q: 8, m: 3 }, 'The seven o\'clock has a waiting list and a song.', 'The trampoline met the ceiling fan.'],
  ['trainers', 'Hire good trainers', 'They say "we" and mean "you".', 3, 0.8, { q: 7, b: 5 }, 'People got stronger and told people.', 'He left, with all of his clients.'],
  ['athlete', 'Sponsor an athlete', 'Your logo, on a very fast shirt.', 4, 0.45, { f: 20 }, 'He won, and pointed at the shirt.', 'He was injured lifting your trophy.']],
  [['pool', 'A pool', 'Warm, loud, profitable.', 24, { b: 22, c: 8 }], ['spa', 'A spa', 'Whispering is included.', 13, { q: 12, b: 7 }], ['branch', 'A second branch', 'Across the river.', 65, { b: 48, c: 38 }]]);
biz('clothing', '👕', 'Clothing brand', 'Fashion', 320000, 260000, {}, 'A logo, a dream, four thousand boxes.', [
  ['collection', 'Launch a collection', 'Everyone has an opinion on the sleeves.', 5, 0.55, { cash: 20, f: 9, q: 4 }, 'It sold out in a day, and then on other people\'s websites.', 'The sleeves were wrong.'],
  ['influencer', 'Dress someone famous', 'Send it and pray.', 2, 0.5, { f: 17 }, 'She wore it to a trial. It was a good trial for you.', 'Her dog wore it.'],
  ['collab', 'Work with an artist', 'He paints only elbows.', 4, 0.55, { f: 10, s: 8 }, 'People queued overnight for a sock.', 'Nobody understood the elbows.'],
  ['ethical', 'Clean up your factories', 'It costs what it costs.', 6, 0.95, { q: 9, f: 8, c: 4 }, 'You can say where every button came from.', 'The report found one more.'],
  ['cheap', 'Cut every corner', 'Nobody reads the label.', 0, 0.7, { c: -8, q: -9, f: -4 }, 'The margin went up. The hems came down.', 'Somebody read the label.']],
  [['flagship', 'Flagship shop', 'Concrete, one plant.', 22, { f: 16, b: 10, c: 6 }], ['studio', 'Design studio', 'With a table the size of a boat.', 9, { q: 13 }], ['web', 'Better website', 'It guesses your size, kindly.', 6, { b: 14 }]]);
biz('dealer', '🚗', 'Car dealership', 'Automotive', 650000, 420000, { age: 23 }, 'Everyone is about to talk to their partner about it.', [
  ['targets', 'Set hard targets', 'There is a bell.', 0, 0.7, { s: 14, m: -8 }, 'The bell rang all month.', 'Your best seller took the bell and left.'],
  ['used', 'Buy a used lot', 'Forty cars, one key.', 5, 0.55, { cash: 19 }, 'One of them was a legend under a tarpaulin.', 'One of them was two of them.'],
  ['service', 'Push the service plan', 'It is where the money lives.', 1, 0.8, { b: 9 }, 'They come back every spring, like birds.', 'They read the small print.'],
  ['testday', 'Test drive weekend', 'Free sausages.', 1, 0.75, { s: 8, f: 5 }, 'Nine sold, two hundred sausages.', 'One came back in a different colour.']],
  [['showroom', 'Glass showroom', 'It glows at night.', 18, { f: 13, b: 9 }], ['bays', 'Service bays', 'Six, and a coffee machine.', 14, { b: 17 }], ['charging', 'Charging forecourt', 'They wait. They browse.', 11, { b: 12 }]]);
biz('press', '📰', 'Print and media company', 'Media', 300000, 240000, { age: 20 }, 'Ink, screens, and one very angry councillor.', [
  ['scoop', 'Chase a scoop', 'Somebody does not want it printed.', 2, 0.45, { f: 20, s: 8 }, 'You printed it. He resigned before lunch.', 'You printed it. It was his brother.'],
  ['ads', 'Sell more adverts', 'The front page is only paper.', 0, 0.8, { s: 13, q: -4 }, 'There is news on page nine.', 'The funeral home cancelled, next to that headline.'],
  ['podcast', 'Launch a podcast', 'Two voices, one cupboard.', 1, 0.55, { f: 11, b: 4 }, 'Murder on Mondays. The whole city is behind on laundry.', 'It is two men agreeing.'],
  ['bury', 'Bury a story for a friend', 'A favour is a kind of money.', 0, 0.65, { cash: 22, q: -8, heat: 5 }, 'It ran on page thirty, under the weather.', 'A rival ran it on page one, with your name.']],
  [['presses', 'New presses', 'They shake the building.', 16, { b: 15 }], ['site', 'Pay for the site', 'Five free, then please.', 7, { b: 17 }], ['desk', 'Investigations desk', 'Three people and a locked door.', 12, { q: 16, f: 6, c: 5 }]]);
biz('grocery', '🛒', 'Grocery chain', 'Retail', 3000000, 2700000, { age: 25, standing: 35 }, 'Everyone eats. Nobody thanks you.', [
  ['own', 'Launch own-brand', 'The same beans, a plainer tin.', 2, 0.8, { b: 7 }, 'The beans won a prize. They are the same beans.', 'The tin leaks.'],
  ['price', 'Start a price war', 'Milk below cost.', 3, 0.5, { s: 14, f: 6 }, 'The other shop on the corner is now a gym.', 'They had more milk than you.'],
  ['local', 'Buy from local farms', 'With their faces on the wall.', 2, 0.85, { q: 9, f: 6, c: 2 }, 'People stroke the carrots.', 'One of the farms is a car park.'],
  ['loyalty', 'Loyalty card', 'You know when they are lonely.', 1, 0.85, { b: 6 }, 'You know what they want on Thursday.', 'You sent a widower a card for two.']],
  [['depot', 'Regional depot', 'A town made of pallets.', 14, { c: -7, b: 6 }], ['delivery', 'Home delivery', 'Up four floors, with water.', 9, { b: 15, c: 4 }], ['hyper', 'A very large one', 'It has weather.', 28, { b: 30, c: 17 }]]);
biz('hotel', '🏨', 'Hotel', 'Hospitality', 2500000, 1900000, { age: 25, standing: 40 }, 'Two hundred beds and one lost sock.', [
  ['concierge', 'Hire a legendary concierge', 'He can get you anything. Anything.', 1, 0.8, { q: 10, f: 5 }, 'He found a grand piano at midnight.', 'He found one, in the pool.'],
  ['wedding', 'Sell weddings', 'Forty Saturdays a year.', 1, 0.75, { s: 12, m: -4 }, 'Somebody always cries on the same sofa.', 'The groom checked out early.'],
  ['chef', 'Get a famous chef', 'He throws things.', 3, 0.5, { f: 17, q: 5 }, 'They come for the chef and stay for the bill.', 'He threw it at the inspector.'],
  ['refresh', 'Refresh the rooms', 'Beige, but newer.', 4, 0.95, { q: 11 }, 'Guests steal the towels again, which is a compliment.', 'The paint had a smell. It has a smell.']],
  [['spa', 'A spa in the basement', 'Where the boiler used to shout.', 11, { b: 13, q: 5 }], ['ballroom', 'A ballroom', 'For conferences, sadly.', 14, { b: 17 }], ['tower', 'A new wing', 'Ninety more doors.', 34, { b: 36, c: 24 }]]);
biz('social', '📱', 'Social network', 'Technology', 8000000, 5200000, { age: 22, standing: 30 }, 'Everyone is there because everyone is there.', [
  ['feature', 'Copy a feature', 'Everyone does. Nobody says it.', 1, 0.65, { s: 11, q: 3 }, 'You called it something else. It worked.', 'You left their logo in.'],
  ['algorithm', 'Turn up the arguments', 'Anger scrolls.', 0, 0.85, { s: 20, f: -12, heat: 2 }, 'They could not look away. Neither could the senate.', 'They logged off. All of them, on a Tuesday.'],
  ['moderate', 'Clean it up', 'Hire people. Look after them.', 3, 0.9, { q: 12, f: 10, s: -4 }, 'It got quieter, and people began to post pictures of bread.', 'You banned a mayor by accident.'],
  ['adsale', 'Sell better adverts', 'It knew you wanted a tent.', 1, 0.75, { b: 8 }, 'It knew before you did.', 'It showed coffins to a hospital.']],
  [['servers', 'Your own servers', 'In a cold country.', 11, { c: -9 }], ['video', 'Short video', 'Goodbye, evening.', 13, { b: 26, c: 8 }], ['shop', 'Shopping', 'They can buy the tent now.', 8, { b: 15 }]]);
biz('stadium', '🏟️', 'Stadium', 'Sport', 8000000, 1500000, { age: 21, standing: 30 }, 'Forty thousand seats, most of them wet.', [
  ['concert', 'Book a world tour', 'Nine lorries and a llama.', 3, 0.7, { cash: 24, f: 9 }, 'You could hear it in the next county.', 'The llama got the dressing room.'],
  ['naming', 'Sell the name', 'It is now called after a crisp.', 0, 0.75, { cash: 30, f: -5 }, 'The crisp people were very pleased.', 'The fans put the old letters back at night.'],
  ['food', 'Improve the food', 'It was not difficult.', 1, 0.95, { q: 9, s: 6 }, 'People arrive early, on purpose.', 'The pies were too hot for a lawsuit.']],
  [['roof', 'A roof', 'It opens. Usually.', 22, { b: 25 }], ['boxes', 'Glass boxes', 'For people who do not look at the pitch.', 13, { b: 20 }], ['museum', 'A museum', 'Eleven boots and a whistle.', 5, { b: 7, f: 5 }]]);
biz('studio', '🎬', 'Film studio', 'Entertainment', 12000000, 7000000, { age: 28, standing: 45 }, 'You will be told it cannot fail.', [
  ['blockbuster', 'Make a blockbuster', 'Everything explodes, including the budget.', 14, 0.45, { cash: 62, f: 16 }, 'It made more than some countries.', 'It made a small, sad noise.'],
  ['small', 'Make a small one', 'Two people in a kitchen.', 3, 0.5, { cash: 14, f: 12, q: 7 }, 'It won the big prize. The kitchen was on the poster.', 'Two people saw it, in a kitchen.'],
  ['sequel', 'Make a sequel', 'There are nine of them now.', 9, 0.7, { cash: 26, q: -5 }, 'Nobody liked it. Everybody went.', 'Nobody liked it. Nobody went.'],
  ['star', 'Sign a star', 'Her people will call your people.', 4, 0.6, { f: 13, s: 7 }, 'She was kind to the crew. It was in all the papers.', 'She was in all the papers.']],
  [['lot', 'Your own back lot', 'New York, made of plywood.', 13, { c: -9 }], ['effects', 'Effects house', 'Nobody is really on the boat.', 11, { q: 14 }], ['streaming', 'Your own channel', 'Everything, forever, for the price of a sandwich.', 24, { b: 32, c: 10 }]]);
biz('football', '⚽', 'Sports club', 'Sport', 15000000, 9000000, { age: 21, standing: 40 }, 'Buying it is easy. Being forgiven is not.', [
  ['signing', 'Sign a star player', 'He kisses the badge at every club.', 9, 0.55, { q: 13, f: 12 }, 'Twenty-six goals and a statue.', 'His knee arrived separately.'],
  ['manager', 'Sack the manager', 'It is tradition.', 3, 0.5, { q: 10, m: -6 }, 'The new one shouts in a better language.', 'The new one was the old one.'],
  ['youth', 'Trust the youth team', 'They are children. They are terrifying.', 2, 0.65, { b: 8, f: 6, c: -2 }, 'A local boy scored. His whole street was in the stand.', 'They were relegated by some adults.'],
  ['cup', 'Go for the cup', 'Rest everyone else.', 1, 0.35, { cash: 26, f: 22 }, 'There was a bus with no roof, and you were on it.', 'You went out to a team with a postman in goal.']],
  [['academy', 'An academy', 'Forty boys and a physio.', 9, { q: 12, b: 6 }], ['kit', 'A better shirt deal', 'It is orange now. Sorry.', 3, { b: 13 }], ['ground', 'Expand the ground', 'They still sing the old name.', 21, { b: 24, c: 5 }]]);
biz('pharma', '💊', 'Pharmaceutical company', 'Health', 20000000, 13000000, { age: 32, standing: 55, clean: true }, 'Nine years, one pill, no promises.', [
  ['trial', 'Run a drug trial', 'It works in mice.', 11, 0.35, { cash: 55, q: 16, f: 10 }, 'It works in people.', 'It works in mice.'],
  ['price', 'Raise your prices', 'They cannot stop taking it.', 0, 0.8, { s: 24, f: -16 }, 'The graph went up. So did the letters.', 'You were asked to explain it, on television.'],
  ['charity', 'Give it away abroad', 'Where it is needed most.', 5, 0.98, { f: 18, q: 4 }, 'A village named a well after your company.', 'The boat was late.'],
  ['patent', 'Defend a patent', 'With forty lawyers.', 4, 0.6, { b: 11 }, 'Seven more years.', 'The judge had asthma.']],
  [['lab', 'New laboratories', 'Very white. Very quiet.', 15, { q: 18 }], ['plant', 'Your own plant', 'It makes four million a day.', 18, { c: -10, b: 6 }], ['vaccines', 'A vaccine line', 'For next time.', 14, { b: 17, f: 8 }]]);
biz('telecom', '📡', 'Phone company', 'Technology', 25000000, 15000000, { age: 30, standing: 45 }, 'You are thanked only when it is down.', [
  ['plans', 'Simplify the plans', 'From ninety-one to three.', 1, 0.8, { q: 9, f: 7 }, 'Someone understood their bill and cried.', 'There are now ninety-four.'],
  ['rural', 'Reach the valleys', 'One mast, eleven sheep.', 6, 0.9, { f: 11, b: 6, c: 2 }, 'A grandmother saw a baby that afternoon.', 'The sheep pulled it down.'],
  ['fees', 'Add a small fee', 'It is called an adjustment.', 0, 0.75, { s: 15, f: -11 }, 'Nobody noticed, then everybody did.', 'A schoolboy noticed. He is famous now.'],
  ['phones', 'Exclusive phone deal', 'It folds, for some reason.', 5, 0.6, { cash: 19, f: 6 }, 'They queued in the snow.', 'It folds. Only once.']],
  [['masts', 'Next-generation masts', 'Faster than thought.', 17, { q: 15, b: 9 }], ['cable', 'An undersea cable', 'A shark is interested.', 24, { b: 24 }], ['service', 'Human beings on the line', 'They answer. With a name.', 6, { q: 9, f: 10, c: 3 }]]);
biz('bank', '🏦', 'Private bank', 'Finance', 50000000, 24000000, { age: 35, standing: 65, clean: true }, 'Marble, silence and other people\'s money.', [
  ['clients', 'Court rich clients', 'You will need a yacht, or a friend with one.', 2, 0.65, { b: 9, f: 5 }, 'He moved it all in one phone call.', 'He moved it all in one phone call, away.'],
  ['lend', 'Lend more freely', 'What could happen?', 0, 0.6, { cash: 34, q: -6 }, 'They paid it back, with flowers.', 'What could happen happened.'],
  ['quiet', 'Open some quiet accounts', 'Numbers, no names.', 0, 0.6, { cash: 40, heat: 14, f: -4 }, 'Nobody asked where it came from, least of all you.', 'A man from the treasury asked where it came from.'],
  ['trust', 'Refuse a bad client', 'He was wearing a very good coat.', 0, 0.98, { q: 10, f: 9 }, 'He was arrested in the coat.', 'He bought the building opposite.']],
  [['digital', 'A bank in a phone', 'The marble is now blue.', 9, { b: 18 }], ['vault', 'A deeper vault', 'Even you do not have the code.', 6, { q: 13 }], ['abroad', 'A branch by a lake', 'Very discreet. Very cold.', 20, { b: 22, c: 7 }]]);
biz('airline', '✈️', 'Airline', 'Transport', 90000000, 60000000, { age: 35, standing: 65 }, 'The fastest way to make a small fortune from a large one.', [
  ['route', 'Open a new route', 'Somewhere warm with a short runway.', 4, 0.6, { b: 9, f: 4 }, 'It was full by March.', 'It was full of priests, once.'],
  ['fares', 'Sell seats for nothing', 'Then charge for the window.', 0, 0.75, { s: 17, f: -9 }, 'They paid for the bag, the seat and the air.', 'There was a song about you.'],
  ['service', 'Bring back the hot meal', 'With a small spoon.', 2, 0.9, { q: 12, f: 8 }, 'People kept the spoon.', 'It was fish. It was all fish.'],
  ['fuel', 'Buy fuel ahead', 'Bet on the weather and three presidents.', 5, 0.5, { cash: 21 }, 'You were right, and everyone else was grounded.', 'You own a lake of it, at last year\'s price.']],
  [['fleet', 'New planes', 'They whisper.', 20, { c: -11, q: 9 }], ['lounge', 'A lounge', 'Olives, silence, contempt.', 4, { q: 10, b: 5 }], ['cargo', 'Carry cargo', 'Roses, horses, one tank.', 9, { b: 16 }]]);

// What a shop can stock up on: five lines, each bought once a year.
// One to five things to stock, each once a year. A plain name is an ordinary line.
// [name, cost x, sales this year, quality] is a dearer one that also makes you better.
const BIZ_GOODS = {
  stall: ['Fruit', 'Flowers', 'Candles', 'Honey'], foodtruck: ['Food', ['Organic food', 2, 3, 3], 'Cold drinks', 'Takeaway boxes'], cafe: ['Coffee beans', 'Milk', 'Pastries', 'Tea', 'Cups to take away'],
  bookshop: ['New novels', 'Children\'s books', 'Cookbooks', 'Notebooks', 'Second-hand crime'], pawn: ['Watches', 'Guitars', 'Gold rings', 'Cameras', 'Tools'], petshop: ['Pet food', 'Fish tanks', 'Hay and bedding', 'Toys', 'Collars'],
  garage: ['Tyres', 'Brakes', 'Batteries', 'Oil', ['Original parts', 2, 3, 3]], bar: ['Beer', 'Wine', 'Spirits', 'Things without alcohol', ['Champagne', 2.5, 4, 3]], clothing: ['Coats', 'T-shirts', 'Dresses', 'Trainers', ['Silk', 2.5, 3, 4]],
  dealer: ['Small cars', 'Family cars', 'Electric cars', 'Vans', ['Old sports cars', 2, 4, 2]], grocery: ['Fresh food', 'Frozen food', 'Tins', 'Cleaning things', ['Organic food', 2, 3, 3]],
  realty: ['Signs and brochures'], gym: ['Weights and mats', 'Protein and drinks', ['New machines', 2.5, 4, 4]], press: ['Paper', 'Ink', ['Photographs', 1.5, 3, 2]], hotel: ['Sheets and towels', 'Breakfast', 'The little soaps', ['The good wine', 2, 3, 3]],
  social: [['Servers', 1.5, 4, 3]], stadium: ['Pies', 'Beer', 'Scarves', ['New grass', 2, 2, 4]], studio: ['Costumes', 'Cameras and lights', ['Film stock', 1.5, 3, 3]], football: ['Shirts and scarves', 'Pies', 'Boots and balls', ['Medical room', 2, 1, 4]],
  pharma: ['Chemicals', 'Bottles and boxes', ['Lab equipment', 2, 2, 4]], telecom: ['Telephones', 'Cable', ['Masts', 2, 3, 4]], bank: ['Marble, and pens on chains'], airline: ['Fuel', 'Meals', ['Spare parts', 2, 1, 5], 'Small pillows']
};
// Hustles that keep a store cupboard of their own (js/projects.js).
const HUSTLE_GOODS = { restaurant: ['Food', ['Premium seafood', 2, 5], ['Wine', 1.3, 4], 'Beer', ['Champagne', 2.2, 6]], farm: ['Seed', 'Feed', 'Diesel', ['A new ram', 1.8, 5]], gems: ['Silver and gold wire', ['Rough stones', 2, 6]] };
const BIZ_BY_ID = Object.fromEntries(BIZ_TYPES.map(b => [b.id, b]));
