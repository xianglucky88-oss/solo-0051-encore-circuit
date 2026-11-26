import {acts} from './catalog.mjs';
import {random} from './seed.mjs';
export function shuffle(seed) {
  const next = random(seed);
  const deck = acts.map(act => act.id);
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(next() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}
