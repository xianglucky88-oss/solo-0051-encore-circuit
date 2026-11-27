import {findAct} from '../act/find.mjs';
import {openingHand} from '../act/hand.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {transition} from '../hall/transition.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {encoreBonus} from '../hall/encore.mjs';
import {duetReaction} from '../hall/duetReaction.mjs';

export function duet(state, ids, boosted = false) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!Array.isArray(ids) || ids.length !== 2 || new Set(ids).size !== 2) {
    throw new Error('双人节目需要两首不同的曲目。');
  }
  const opening = openingHand(state.seed);
  if (!ids.every(id => opening.includes(id))) {
    throw new Error('双人节目只能选择开场手牌中的两首曲目。');
  }
  if (!ids.every(id => state.hand.includes(id))) throw new Error('这两首曲目当前不在手牌中。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const pair = ids.map(findAct);
  const cost = pair.reduce((sum, act) => sum + act.cost, 0);
  const stamina = fatigue(state.stamina, cost, scene.recovery);
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, pair[0].style);
  const details = sections.map(zone => ({id:zone.id, ...duetReaction(
    zone, state.crowd[zone.id], pair, scene, bridge, encore)}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {heat:zone.heat, total:state.crowd[zone.id].total + zone.points}]));
  const kept = state.hand.filter(card => !ids.includes(card));
  return {...state, ...draw(kept, state.deck),
    scene:state.scene + 1, stamina, crowd, previous:pair[1].style, usedEncore:state.usedEncore || boosted,
    history:[...state.history, {ids, boosted, stamina, bridge, details}]};
}
