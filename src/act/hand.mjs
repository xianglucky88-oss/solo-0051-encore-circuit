import {shuffle} from './shuffle.mjs';
export function draw(hand, deck) {
  const count = Math.max(0, 4 - hand.length);
  return {hand: hand.concat(deck.slice(0, count)), deck: deck.slice(count)};
}
export function openingHand(seed) {
  return shuffle(seed).slice(0, 4);
}
