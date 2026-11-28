import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {transition} from '../hall/transition.mjs';
import {reaction} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
export function singable(state) {
  if (!program[state.scene]) return false;
  if (!state.pending) return true;
  return state.scene === state.retake && state.pending.versions.length === 1;
}
export function sing(state, id, boosted = false) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  if (state.pending) {
    if (state.scene !== state.retake) throw new Error('本幕未指定补演，不能试唱第二版。');
    if (state.pending.versions.length >= 2) throw new Error('本幕最多试唱两版。');
  }
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const act = findAct(id);
  if (act.cost > state.stamina) throw new Error('当前体力无法支持这首曲目。');
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, act.style);
  const details = sections.map(zone => ({id:zone.id, ...reaction(zone, state.crowd[zone.id], act, scene, bridge, encore)}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {heat:zone.heat, total:state.crowd[zone.id].total}]));
  const version = {id, boosted, stamina:state.stamina - act.cost, bridge, encore, style:act.style, details};
  return {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    stamina:version.stamina, crowd, previous:act.style, usedEncore:state.usedEncore || boosted,
    pending:{versions:[...(state.pending?.versions ?? []), version]}};
}
