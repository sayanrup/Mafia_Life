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

biz('stall', '🍋', 'Market stall', 'Retail', 3000, 6000, {}, 'A small stand at a local market. Cheap to start.', [
  ['spot', 'Get a better spot', 'A busier place brings more customers.', 2, 0.6, { s: 14, f: 4 }, 'You got the corner. The man with the cheese is not speaking to you.', 'He was there at three.'],
  ['haggle', 'Learn to haggle', 'Buy your stock for less.', 0, 0.75, { b: 4, q: 3 }, 'You said "I am robbing myself" and nearly believed it.', 'You bought your own stock back.'],
  ['stock', 'Find better stock', 'Look for better goods to sell.', 12, 0.7, { q: 10, s: 8 }, 'Nobody else had them. Everybody wanted them.', 'Four hundred left shoes.'],
  ['regulars', 'Remember your regulars', 'Regular customers come back more often.', 0, 0.9, { f: 8, m: 3 }, 'They come for you now. The lemons are an excuse.', 'You asked after a dog that had died.']],
  [['awning', 'A rain cover', 'Customers keep buying when it rains.', 10, { b: 7 }], ['card', 'A card machine', 'Take card payments as well as cash.', 6, { b: 9 }], ['trailer', 'A trailer', 'Work three markets a week instead of one.', 45, { b: 22, c: 8 }]]);
biz('foodtruck', '🌮', 'Food truck', 'Food', 35000, 48000, {}, 'Sell hot food from a truck. Go where the customers are.', [
  ['menu', 'Improve the menu', 'Fewer dishes, made better.', 2, 0.75, { q: 8, s: 5 }, 'Four things, all of them wonderful.', 'People asked for the old one.'],
  ['festival', 'Work at a festival', 'Three long days with a lot of customers.', 6, 0.65, { cash: 16, f: 7, m: -5 }, 'You sold nine hundred, and dreamed about napkins.', 'It rained for three days and the field ate the truck.'],
  ['office', 'Park near the offices', 'Sell lunches to office workers.', 1, 0.8, { s: 12 }, 'There is a queue at ten to twelve.', 'A sandwich shop called the council.'],
  ['critic', 'Invite a food critic', 'A good review makes you known.', 1, 0.45, { f: 18 }, '"Go before everyone else does," it said. Everyone else did.', 'She wrote about the napkins.']],
  [['fryer', 'A second fryer', 'Serve people twice as fast.', 14, { b: 12 }], ['wrap', 'Repaint the truck', 'Bright paint that people notice.', 8, { f: 12 }], ['second', 'A second truck', 'Sell in two places at once.', 70, { b: 40, c: 26 }]]);
biz('cafe', '☕', 'Cafe', 'Food', 90000, 140000, {}, 'Coffee, cakes and seats. Depends on regular customers.', [
  ['beans', 'Buy better coffee beans', 'Better coffee, higher cost.', 2, 0.75, { q: 9 }, 'The eleven people wept.', 'It tastes like a pencil.'],
  ['bake', 'Bake fresh every morning', 'The smell and the taste bring people in.', 1, 0.85, { s: 9, q: 4, m: -3 }, 'People follow it in from the bus stop.', 'The smoke alarm also did some selling.'],
  ['openmic', 'Host an open mic night', 'Local performers bring their friends.', 1, 0.6, { f: 9, s: 4 }, 'A shy man read a poem about his van. Nobody breathed.', 'Three hours of the same song.'],
  ['laptops', 'No laptops at weekends', 'Free up tables for paying customers.', 0, 0.55, { s: 14, f: -2 }, 'People talked to each other. Some of them are now married.', 'They wrote about you, on their laptops.'],
  ['suppliers', 'Negotiate with suppliers', 'Pay less for milk and beans.', 0, 0.65, { c: -3 }, 'You saved nine cents a bottle, forever.', 'The milk arrives last now.']],
  [['machine', 'A better coffee machine', 'Faster and better coffee.', 16, { q: 14 }], ['garden', 'A garden with tables', 'Twelve more tables outside.', 13, { b: 14 }], ['app', 'Order ahead by phone', 'Customers order first and skip the queue.', 8, { b: 10 }]]);
biz('bookshop', '📚', 'Bookshop', 'Media', 160000, 165000, {}, 'Sell books. Low profit, but steady and well liked.', [
  ['reading', 'Host an author evening', 'A writer reads and signs books.', 1, 0.75, { f: 10, s: 5 }, 'She signed until midnight and left her scarf.', 'Four people came. One was lost.'],
  ['club', 'Start a book club', 'Members buy the book every month.', 0, 0.9, { f: 7, b: 3 }, 'They argue about endings and buy the next one.', 'They now meet without you.'],
  ['rare', 'Hunt for rare books', 'Find old books that are worth a lot.', 5, 0.45, { cash: 22, q: 5 }, 'A first edition, holding up a table leg.', 'You bought a very old bus timetable.'],
  ['publish', 'Publish a local writer', 'Pay to print one book yourself.', 4, 0.4, { cash: 30, f: 14 }, 'It was reviewed in a real newspaper. You reprinted twice.', 'There are nine hundred copies in your hallway.'],
  ['window', 'Redo the shop window', 'A good display brings people in.', 1, 0.85, { s: 8 }, 'Children stood in front of it and would not be moved.', 'The whale fell over at noon.']],
  [['cafecorner', 'A coffee corner', 'Visitors stay longer and spend more.', 9, { b: 13 }], ['online', 'An online shop', 'Sell to people anywhere.', 6, { b: 12 }], ['vault', 'A cabinet for rare books', 'Keep valuable books safe and on show.', 8, { q: 12, b: 5 }]]);
biz('pawn', '💍', 'Pawn shop', 'Retail', 120000, 84000, {}, 'Lend money against valuables, and sell what is not collected.', [
  ['appraise', 'Learn to value things', 'Spot fakes and pay the right price.', 1, 0.85, { q: 10, b: 3 }, 'You can tell by the weight now, with your eyes shut.', 'You paid ninety dollars for a spoon.'],
  ['loan', 'Lend more money', 'More loans, more interest, more risk.', 6, 0.7, { cash: 14, f: -2 }, 'Most of them came back. They always look at you first.', 'Most of them did not come back.'],
  ['auction', 'Hold an auction', 'Sell many things quickly.', 1, 0.6, { cash: 18, f: 5 }, 'Two brothers bid against each other over a lamp.', 'The hammer broke. It was the best thing in the sale.'],
  ['noquestions', 'Ask fewer questions', 'Buy things that may be stolen. Pays well, and is risky.', 0, 0.65, { cash: 26, f: -6, heat: 8 }, 'You did not ask. He did not say. The bicycles were lovely.', 'One of the bicycles belonged to a detective.'],
  ['repair', 'Hire a watch repairer', 'Repaired watches sell for more.', 2, 0.85, { q: 7, s: 6 }, 'Things come in dead and go out ticking.', 'He hums all day.']],
  [['safe', 'A strong safe', 'Accept more valuable things.', 5, { b: 10 }], ['cameras', 'Security cameras', 'Fewer thefts.', 3, { q: 4, c: -3 }], ['web', 'An online shop', 'Sell to buyers anywhere.', 6, { b: 16 }]]);
biz('petshop', '🐹', 'Pet centre', 'Retail', 95000, 110000, {}, 'Pets, food and care for animals.', [
  ['adopt', 'Run an adoption day', 'Find homes for rescue animals. People like you for it.', 1, 0.85, { f: 12, s: 4 }, 'Fourteen went home. One was a donkey.', 'Two of them adopted each other.'],
  ['groom', 'Offer grooming', 'Wash and trim pets for a fee.', 3, 0.8, { b: 6, q: 4 }, 'A poodle left looking like a duchess.', 'The cat won.'],
  ['exotic', 'Sell unusual animals', 'Rare pets that need more care.', 5, 0.5, { cash: 15, f: 4 }, 'A man drove two hundred miles for a frog.', 'It is somewhere in the ceiling.'],
  ['vet', 'Bring in a vet on Fridays', 'Check-ups in the shop once a week.', 2, 0.85, { q: 9, f: 4 }, 'People trust you with the thing they love most.', 'He is afraid of parrots.']],
  [['aquarium', 'A wall of fish tanks', 'A big display that draws visitors.', 12, { f: 10, b: 8 }], ['kennels', 'Holiday kennels', 'Look after pets while owners travel.', 26, { b: 20, c: 6 }], ['van', 'A mobile grooming van', 'Groom pets at people\'s homes.', 15, { b: 12 }]]);
biz('garage', '🔧', 'Repair garage', 'Automotive', 150000, 190000, {}, 'Repair and service cars.', [
  ['honest', 'Be honest about small repairs', 'Charge little for a small fix. People trust you.', 0, 0.95, { f: 11, q: 3 }, 'She sent her whole street.', 'He did not believe you and went elsewhere.'],
  ['classic', 'Restore a classic car', 'A long project that shows your skill.', 6, 0.5, { cash: 20, f: 8 }, 'It drove out in the rain and people clapped.', 'It is still on the ramp. It has a nest in it.'],
  ['fleet', 'Win a contract for company vans', 'Regular work on one firm\'s vehicles.', 1, 0.45, { b: 14 }, 'Steady, dull and glorious.', 'Your cousin undercut you.'],
  ['upsell', 'Sell repairs they do not need', 'More money now, but you lose trust if they find out.', 0, 0.7, { s: 15, f: -8 }, 'The bills got longer. So did the faces.', 'One of them was a mechanic.']],
  [['lift', 'A second car lift', 'Work on two cars at once.', 12, { b: 18 }], ['diagnostics', 'A diagnostic computer', 'Find faults faster.', 9, { q: 12 }], ['electric', 'An electric car bay', 'Repair electric cars too.', 18, { b: 16 }]]);
biz('realty', '🏘️', 'Estate agency', 'Property', 250000, 200000, { age: 21 }, 'Sell homes for other people and earn a commission.', [
  ['listing', 'Win new listings', 'Persuade more owners to sell through you.', 1, 0.75, { s: 12 }, 'She chose you because you patted the dog.', 'She chose her nephew.'],
  ['open', 'Hold open houses', 'Show homes to many buyers at once.', 1, 0.7, { s: 9, f: 4 }, 'Two couples met on the stairs and began a war.', 'Someone used the bath.'],
  ['photos', 'Take better photographs', 'Homes look better online.', 2, 0.85, { q: 9, s: 3 }, 'The cupboard looks like a cathedral.', 'A man is visible in the mirror, eating.'],
  ['luxury', 'Go for luxury homes', 'Fewer sales, bigger commissions.', 4, 0.4, { cash: 30, f: 9 }, 'One sale paid for the whole year.', 'He bought it from the other agent, in your chair.'],
  ['lettings', 'Manage rented homes', 'A steady fee every month.', 2, 0.85, { b: 8 }, 'It pays every month, and rings every night.', 'All eleven boilers, one weekend.']],
  [['crm', 'A client database', 'Keep track of buyers and sellers.', 4, { q: 6, b: 6 }], ['office', 'A high street office', 'More people walk in.', 14, { f: 14, c: 5 }], ['academy', 'A training course for agents', 'Your agents sell better.', 9, { b: 14, m: 8 }]]);
biz('bar', '🍸', 'Bar and nightclub', 'Nightlife', 280000, 320000, { age: 21 }, 'Drinks and nights out. Busy at weekends.', [
  ['dj', 'Book a famous DJ', 'Expensive, but it fills the bar.', 5, 0.6, { cash: 13, f: 11 }, 'The queue went around two corners.', 'She played one song, for two hours.'],
  ['drinks', 'Write a new drinks list', 'Better drinks at better prices.', 2, 0.8, { q: 9, s: 4 }, 'People photograph them and forget to drink.', 'One of them smoked, and then the curtain did.'],
  ['theme', 'Hold a theme night', 'Costumes and music for one evening.', 1, 0.7, { s: 10, m: 4 }, 'Your accountant came in flares.', 'You came as the only one in costume.'],
  ['door', 'Be stricter at the door', 'Choose who comes in. Fewer fights.', 1, 0.75, { q: 6, f: 6 }, 'There is a rule. Nobody can work out what it is.', 'They turned away the owner. That is you.'],
  ['late', 'Sell drinks after hours', 'Extra money, but it is against the law.', 0, 0.6, { cash: 18, heat: 9 }, 'What happened after three stayed there, mostly.', 'The inspector likes gin.']],
  [['sound', 'A better sound system', 'Better music nights.', 10, { q: 13 }], ['vip', 'A VIP room', 'Charge more for a private area.', 9, { b: 15 }], ['terrace', 'A roof terrace', 'More space and a view.', 20, { b: 18, f: 6 }]]);
biz('gym', '🏋️', 'Gym', 'Fitness', 400000, 380000, { age: 21 }, 'Memberships and classes. January is the busy month.', [
  ['january', 'Run a new year campaign', 'Advertise when people want to get fit.', 3, 0.85, { s: 15 }, 'Six hundred joined. You will see forty of them again.', 'Everyone joined the one with the pool.'],
  ['classes', 'Add group classes', 'More reasons to join.', 2, 0.8, { q: 8, m: 3 }, 'The seven o\'clock has a waiting list and a song.', 'The trampoline met the ceiling fan.'],
  ['trainers', 'Hire good trainers', 'Members see results and stay.', 3, 0.8, { q: 7, b: 5 }, 'People got stronger and told people.', 'He left, with all of his clients.'],
  ['athlete', 'Sponsor an athlete', 'Your logo on somebody well known.', 4, 0.45, { f: 20 }, 'He won, and pointed at the shirt.', 'He was injured lifting your trophy.']],
  [['pool', 'A swimming pool', 'More members and higher fees.', 24, { b: 22, c: 8 }], ['spa', 'A spa', 'Sell massages and sauna visits.', 13, { q: 12, b: 7 }], ['branch', 'A second gym', 'Open in another part of town.', 65, { b: 48, c: 38 }]]);
biz('clothing', '👕', 'Clothing brand', 'Fashion', 320000, 260000, {}, 'Design and sell your own clothes.', [
  ['collection', 'Launch a new collection', 'New designs for the season.', 5, 0.55, { cash: 20, f: 9, q: 4 }, 'It sold out in a day, and then on other people\'s websites.', 'The sleeves were wrong.'],
  ['influencer', 'Dress a celebrity', 'Send clothes and hope they are seen in them.', 2, 0.5, { f: 17 }, 'She wore it to a trial. It was a good trial for you.', 'Her dog wore it.'],
  ['collab', 'Work with an artist', 'A limited design that gets attention.', 4, 0.55, { f: 10, s: 8 }, 'People queued overnight for a sock.', 'Nobody understood the elbows.'],
  ['ethical', 'Improve your factories', 'Better pay and safety. Costs more.', 6, 0.95, { q: 9, f: 8, c: 4 }, 'You can say where every button came from.', 'The report found one more.'],
  ['cheap', 'Use cheaper materials', 'Lower costs, lower quality.', 0, 0.7, { c: -8, q: -9, f: -4 }, 'The margin went up. The hems came down.', 'Somebody read the label.']],
  [['flagship', 'A flagship shop', 'A large shop in the best street.', 22, { f: 16, b: 10, c: 6 }], ['studio', 'A design studio', 'Better designs every season.', 9, { q: 13 }], ['web', 'A better website', 'Easier to order the right size.', 6, { b: 14 }]]);
biz('dealer', '🚗', 'Car dealership', 'Automotive', 650000, 420000, { age: 23 }, 'Sell new and used cars.', [
  ['targets', 'Set high sales targets', 'Staff sell more, under more pressure.', 0, 0.7, { s: 14, m: -8 }, 'The bell rang all month.', 'Your best seller took the bell and left.'],
  ['used', 'Buy used cars in bulk', 'Forty cars at a low price.', 5, 0.55, { cash: 19 }, 'One of them was a legend under a tarpaulin.', 'One of them was two of them.'],
  ['service', 'Sell service plans', 'Customers pay in advance for maintenance.', 1, 0.8, { b: 9 }, 'They come back every spring, like birds.', 'They read the small print.'],
  ['testday', 'Hold a test drive weekend', 'Let many people try the cars.', 1, 0.75, { s: 8, f: 5 }, 'Nine sold, two hundred sausages.', 'One came back in a different colour.']],
  [['showroom', 'A glass showroom', 'The cars look better.', 18, { f: 13, b: 9 }], ['bays', 'Service bays', 'Repair the cars you sell.', 14, { b: 17 }], ['charging', 'Charging points', 'Drivers wait, and look at your cars.', 11, { b: 12 }]]);
biz('press', '📰', 'Print and media company', 'Media', 300000, 240000, { age: 20 }, 'Newspapers, websites and adverts.', [
  ['scoop', 'Chase a big story', 'Investigate something others want hidden.', 2, 0.45, { f: 20, s: 8 }, 'You printed it. He resigned before lunch.', 'You printed it. It was his brother.'],
  ['ads', 'Sell more adverts', 'More income, less room for news.', 0, 0.8, { s: 13, q: -4 }, 'There is news on page nine.', 'The funeral home cancelled, next to that headline.'],
  ['podcast', 'Launch a podcast', 'Reach people who do not read.', 1, 0.55, { f: 11, b: 4 }, 'Murder on Mondays. The whole city is behind on laundry.', 'It is two men agreeing.'],
  ['bury', 'Hide a story for a friend', 'You get a favour, and lose trust if it comes out.', 0, 0.65, { cash: 22, q: -8, heat: 5 }, 'It ran on page thirty, under the weather.', 'A rival ran it on page one, with your name.']],
  [['presses', 'New printing presses', 'Print faster and better.', 16, { b: 15 }], ['site', 'Paid website', 'Earn from online readers every month.', 7, { b: 17 }], ['desk', 'An investigations team', 'Three reporters on long stories.', 12, { q: 16, f: 6, c: 5 }]]);
biz('grocery', '🛒', 'Grocery chain', 'Retail', 3000000, 2700000, { age: 25, standing: 35 }, 'Supermarkets. Many sales with a small profit on each.', [
  ['own', 'Launch your own brand', 'Simple packaging, better profit.', 2, 0.8, { b: 7 }, 'The beans won a prize. They are the same beans.', 'The tin leaks.'],
  ['price', 'Start a price war', 'Sell below your rivals. Profit falls at first.', 3, 0.5, { s: 14, f: 6 }, 'The other shop on the corner is now a gym.', 'They had more milk than you.'],
  ['local', 'Buy from local farms', 'Fresher food and a better name.', 2, 0.85, { q: 9, f: 6, c: 2 }, 'People stroke the carrots.', 'One of the farms is a car park.'],
  ['loyalty', 'Launch a loyalty card', 'Customers come back for the discounts.', 1, 0.85, { b: 6 }, 'You know what they want on Thursday.', 'You sent a widower a card for two.']],
  [['depot', 'A regional warehouse', 'Cheaper deliveries to all your shops.', 14, { c: -7, b: 6 }], ['delivery', 'Home delivery', 'Sell to people who stay at home.', 9, { b: 15, c: 4 }], ['hyper', 'A very large shop', 'One huge shop outside town.', 28, { b: 30, c: 17 }]]);
biz('hotel', '🏨', 'Hotel', 'Hospitality', 2500000, 1900000, { age: 25, standing: 40 }, 'Rooms, meals and events.', [
  ['concierge', 'Hire an excellent concierge', 'Somebody who can arrange anything for guests.', 1, 0.8, { q: 10, f: 5 }, 'He found a grand piano at midnight.', 'He found one, in the pool.'],
  ['wedding', 'Host weddings', 'Large bookings nearly every Saturday.', 1, 0.75, { s: 12, m: -4 }, 'Somebody always cries on the same sofa.', 'The groom checked out early.'],
  ['chef', 'Hire a famous chef', 'The restaurant becomes a reason to stay.', 3, 0.5, { f: 17, q: 5 }, 'They come for the chef and stay for the bill.', 'He threw it at the inspector.'],
  ['refresh', 'Redecorate the rooms', 'Guests are happier and pay more.', 4, 0.95, { q: 11 }, 'Guests steal the towels again, which is a compliment.', 'The paint had a smell. It has a smell.']],
  [['spa', 'A spa', 'Sell treatments to guests.', 11, { b: 13, q: 5 }], ['ballroom', 'A ballroom', 'Host conferences and big parties.', 14, { b: 17 }], ['tower', 'A new wing', 'Ninety more rooms.', 34, { b: 36, c: 24 }]]);
biz('social', '📱', 'Social network', 'Technology', 8000000, 5200000, { age: 22, standing: 30 }, 'A social media company. It grows when people bring their friends.', [
  ['feature', 'Copy a rival\'s feature', 'Quick to do, and users want it.', 1, 0.65, { s: 11, q: 3 }, 'You called it something else. It worked.', 'You left their logo in.'],
  ['algorithm', 'Promote angry posts', 'People stay longer, and your name suffers.', 0, 0.85, { s: 20, f: -12, heat: 2 }, 'They could not look away. Neither could the senate.', 'They logged off. All of them, on a Tuesday.'],
  ['moderate', 'Remove harmful posts', 'Hire moderators. A safer site.', 3, 0.9, { q: 12, f: 10, s: -4 }, 'It got quieter, and people began to post pictures of bread.', 'You banned a mayor by accident.'],
  ['adsale', 'Sell targeted adverts', 'Adverts matched to each user earn more.', 1, 0.75, { b: 8 }, 'It knew before you did.', 'It showed coffins to a hospital.']],
  [['servers', 'Your own servers', 'A faster and more reliable site.', 11, { c: -9 }], ['video', 'Short videos', 'People spend more time on the site.', 13, { b: 26, c: 8 }], ['shop', 'Shopping', 'Users can buy without leaving.', 8, { b: 15 }]]);
biz('stadium', '🏟️', 'Stadium', 'Sport', 8000000, 1500000, { age: 21, standing: 30 }, 'A large venue for sport and concerts.', [
  ['concert', 'Book a world tour', 'A famous artist fills every seat.', 3, 0.7, { cash: 24, f: 9 }, 'You could hear it in the next county.', 'The llama got the dressing room.'],
  ['naming', 'Sell the stadium\'s name', 'A sponsor pays to put its name on it.', 0, 0.75, { cash: 30, f: -5 }, 'The crisp people were very pleased.', 'The fans put the old letters back at night.'],
  ['food', 'Improve the food', 'Visitors spend more.', 1, 0.95, { q: 9, s: 6 }, 'People arrive early, on purpose.', 'The pies were too hot for a lawsuit.']],
  [['roof', 'A roof that closes', 'Hold events in any weather.', 22, { b: 25 }], ['boxes', 'More private boxes', 'More seats for rich visitors.', 13, { b: 20 }], ['museum', 'A museum', 'Earn money on days without a match.', 5, { b: 7, f: 5 }]]);
biz('studio', '🎬', 'Film studio', 'Entertainment', 12000000, 7000000, { age: 28, standing: 45 }, 'Make films and series. A hit pays for the failures.', [
  ['blockbuster', 'Make a big-budget film', 'Very expensive. Can earn a fortune.', 14, 0.45, { cash: 62, f: 16 }, 'It made more than some countries.', 'It made a small, sad noise.'],
  ['small', 'Make a small film', 'Cheap. Critics may love it.', 3, 0.5, { cash: 14, f: 12, q: 7 }, 'It won the big prize. The kitchen was on the poster.', 'Two people saw it, in a kitchen.'],
  ['sequel', 'Make a sequel', 'Safer, because people know the story.', 9, 0.7, { cash: 26, q: -5 }, 'Nobody liked it. Everybody went.', 'Nobody liked it. Nobody went.'],
  ['star', 'Sign a star', 'A famous name sells tickets.', 4, 0.6, { f: 13, s: 7 }, 'She was kind to the crew. It was in all the papers.', 'She was in all the papers.']],
  [['lot', 'Your own film sets', 'Stop renting other people\'s.', 13, { c: -9 }], ['effects', 'A visual effects team', 'Better-looking films.', 11, { q: 14 }], ['streaming', 'Your own streaming service', 'Viewers pay you every month.', 24, { b: 32, c: 10 }]]);
biz('football', '⚽', 'Sports club', 'Sport', 15000000, 9000000, { age: 21, standing: 40 }, 'Own a professional sports team.', [
  ['signing', 'Sign a star player', 'Costly, but fans come to see them.', 9, 0.55, { q: 13, f: 12 }, 'Twenty-six goals and a statue.', 'His knee arrived separately.'],
  ['manager', 'Replace the manager', 'A fresh start. It may not help.', 3, 0.5, { q: 10, m: -6 }, 'The new one shouts in a better language.', 'The new one was the old one.'],
  ['youth', 'Play the young players', 'Cheaper, and some become stars.', 2, 0.65, { b: 8, f: 6, c: -2 }, 'A local boy scored. His whole street was in the stand.', 'They were relegated by some adults.'],
  ['cup', 'Try to win the cup', 'Rest players in the league to win one trophy.', 1, 0.35, { cash: 26, f: 22 }, 'There was a bus with no roof, and you were on it.', 'You went out to a team with a postman in goal.']],
  [['academy', 'A youth academy', 'Train your own future players.', 9, { q: 12, b: 6 }], ['kit', 'A better shirt sponsor', 'More money from the logo.', 3, { b: 13 }], ['ground', 'More seats', 'Sell more tickets for every match.', 21, { b: 24, c: 5 }]]);
biz('pharma', '💊', 'Pharmaceutical company', 'Health', 20000000, 13000000, { age: 32, standing: 55, clean: true }, 'Research and sell medicines. Slow, costly, and can earn billions.', [
  ['trial', 'Run a drug trial', 'Test a new medicine. It may fail.', 11, 0.35, { cash: 55, q: 16, f: 10 }, 'It works in people.', 'It works in mice.'],
  ['price', 'Raise prices', 'More profit, and people will be angry.', 0, 0.8, { s: 24, f: -16 }, 'The graph went up. So did the letters.', 'You were asked to explain it, on television.'],
  ['charity', 'Give medicine to poor countries', 'Costs money and saves lives.', 5, 0.98, { f: 18, q: 4 }, 'A village named a well after your company.', 'The boat was late.'],
  ['patent', 'Defend a patent in court', 'Stop others copying your medicine.', 4, 0.6, { b: 11 }, 'Seven more years.', 'The judge had asthma.']],
  [['lab', 'New laboratories', 'Find new medicines faster.', 15, { q: 18 }], ['plant', 'Your own factory', 'Make the pills yourself.', 18, { c: -10, b: 6 }], ['vaccines', 'A vaccine department', 'A new kind of product.', 14, { b: 17, f: 8 }]]);
biz('telecom', '📡', 'Phone company', 'Technology', 25000000, 15000000, { age: 30, standing: 45 }, 'Phone and internet services.', [
  ['plans', 'Simplify the price plans', 'Fewer choices, happier customers.', 1, 0.8, { q: 9, f: 7 }, 'Someone understood their bill and cried.', 'There are now ninety-four.'],
  ['rural', 'Cover the countryside', 'Build masts where there is no signal.', 6, 0.9, { f: 11, b: 6, c: 2 }, 'A grandmother saw a baby that afternoon.', 'The sheep pulled it down.'],
  ['fees', 'Add a small hidden fee', 'Earns more. Customers may notice.', 0, 0.75, { s: 15, f: -11 }, 'Nobody noticed, then everybody did.', 'A schoolboy noticed. He is famous now.'],
  ['phones', 'Get an exclusive phone', 'Only your customers can buy it.', 5, 0.6, { cash: 19, f: 6 }, 'They queued in the snow.', 'It folds. Only once.']],
  [['masts', 'New masts', 'Better coverage and speed.', 17, { q: 15, b: 9 }], ['cable', 'An undersea cable', 'Carry traffic between countries.', 24, { b: 24 }], ['service', 'A real call centre', 'People answer instead of machines.', 6, { q: 9, f: 10, c: 3 }]]);
biz('bank', '🏦', 'Private bank', 'Finance', 50000000, 24000000, { age: 35, standing: 65, clean: true }, 'Look after rich people\'s money and lend it out.', [
  ['clients', 'Win rich clients', 'Meet wealthy people and gain their trust.', 2, 0.65, { b: 9, f: 5 }, 'He moved it all in one phone call.', 'He moved it all in one phone call, away.'],
  ['lend', 'Lend more easily', 'More interest, and more loans that are never paid back.', 0, 0.6, { cash: 34, q: -6 }, 'They paid it back, with flowers.', 'What could happen happened.'],
  ['quiet', 'Open secret accounts', 'Hide money for clients. Pays well, and is illegal.', 0, 0.6, { cash: 40, heat: 14, f: -4 }, 'Nobody asked where it came from, least of all you.', 'A man from the treasury asked where it came from.'],
  ['trust', 'Turn away a bad client', 'Lose the money, keep your good name.', 0, 0.98, { q: 10, f: 9 }, 'He was arrested in the coat.', 'He bought the building opposite.']],
  [['digital', 'A banking app', 'Clients can do everything by phone.', 9, { b: 18 }], ['vault', 'A stronger vault', 'Store more valuables.', 6, { q: 13 }], ['abroad', 'A branch in Switzerland', 'Attract very rich clients.', 20, { b: 22, c: 7 }]]);
biz('airline', '✈️', 'Airline', 'Transport', 90000000, 60000000, { age: 35, standing: 65 }, 'Fly passengers. Expensive to run, and fuel prices matter.', [
  ['route', 'Open a new route', 'Fly to a new holiday place.', 4, 0.6, { b: 9, f: 4 }, 'It was full by March.', 'It was full of priests, once.'],
  ['fares', 'Sell very cheap seats', 'Charge extra for bags and seats.', 0, 0.75, { s: 17, f: -9 }, 'They paid for the bag, the seat and the air.', 'There was a song about you.'],
  ['service', 'Bring back hot meals', 'Passengers like you more.', 2, 0.9, { q: 12, f: 8 }, 'People kept the spoon.', 'It was fish. It was all fish.'],
  ['fuel', 'Buy fuel in advance', 'Saves money if the price goes up.', 5, 0.5, { cash: 21 }, 'You were right, and everyone else was grounded.', 'You own a lake of it, at last year\'s price.']],
  [['fleet', 'New planes', 'Quieter, and they burn less fuel.', 20, { c: -11, q: 9 }], ['lounge', 'An airport lounge', 'Charge more for business class.', 4, { q: 10, b: 5 }], ['cargo', 'Carry cargo', 'Earn from goods as well as people.', 9, { b: 16 }]]);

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
