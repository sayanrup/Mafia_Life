# Phase 11: things you own

**Model:** Haiku. **Needs:** 9. **New files:** `js/mall.js`, `js/vehicles.js`, `js/pets.js`.

## Mall

Six invented shops, eight items each, stock changes yearly: electronics, clothes, furniture, sports, gifts, luxury. An item: `{ id, shop, name, price, effect, style, wears, resale }`. Effects are small and yearly, from +1 to +3, with a maximum of five active items. Resale 40%, luxury 80-140%. Shoplifting is an option from 8, using Mischief and Law rules.

**Style** 0-100 from what you wear, shown as five words: scruffy, plain, neat, sharp, iconic. Adds up to +8 to dates and interviews. Tattoos and piercings stay.

## Vehicles

Licence: lessons $600 from 16, theory (three questions), practical (Smarts and stress check). Motorcycle, truck, boat and plane licences later.

Thirty vehicles in eight kinds: bicycle, scooter, small car, family car, SUV, sports car, classic, van, boat, plane. $80 to $2 million. Each has reliability, running cost, image and value that drops 15% then 9% a year; classics rise.

One garage slot by default; more to rent. Insurance: none (illegal, +10 heat if stopped), basic, full. Accidents 1-4% a year by driving style, age and vehicle; drinking and driving is a choice with real consequences for others. Vans and fast cars help some crimes.

## Pets

From 5 with a parent's permission, from 18 freely. Dog, cat, rabbit, hamster, bird, fish, tortoise, horse (land needed). From a shelter ($50), breeder ($800) or found.

Pets have a name, age, trait, bond, health. Yearly: play, train, vet ($180), a treat. A dog lives 10-14 years, and its death matters: a proper story moment, and a memory. Events: escaped, ate something, saved you, won a show, the neighbour's rose bed.

## Checks

- Every item can be bought, used and sold; effects stop when sold.
- Never more than five active items counted.
- Buying without a licence is allowed; driving without one is a crime option, not a crash.
- Every pet dies by its species' maximum age, once.
- Old saves load with empty garage, bag and pets.
