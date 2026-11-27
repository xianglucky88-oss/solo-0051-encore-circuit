import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {canLong, segments} from '../act/long.mjs';
import {program} from '../hall/program.mjs';
import {transition} from '../hall/transition.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {reactAll} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
export function startLong(state, id) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  const act = findAct(id);
  if (!canLong(act)) throw new Error('强度至少为二的曲目才能排演长曲。');
  if (state.scene + 2 > program.length) throw new Error('余下幕数不足以排演长曲。');
  const part = segments(act);
  const stamina = fatigue(state.stamina, part.first.cost, scene.recovery);
  if (part.last.cost > stamina) throw new Error('领完首幕恢复也不足以支付尾段，不能排演长曲。');
  const bridge = transition(state.previous, act.style);
  const {details, crowd} = reactAll(state.crowd, {...act, power:part.first.power}, scene, bridge, 0);
  return {...state, scene:state.scene + 1, stamina, crowd, previous:act.style, pending:{id},
    history:[...state.history, {id, boosted:false, long:true, segment:'首段', cost:part.first.cost, power:part.first.power, stamina, bridge, details}]};
}
export function completeLong(state) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.pending) throw new Error('当前没有待续的长曲。');
  const id = state.pending.id;
  const act = findAct(id);
  const part = segments(act);
  const stamina = fatigue(state.stamina, part.last.cost, scene.recovery);
  const {details, crowd} = reactAll(state.crowd, {...act, power:part.last.power}, scene, 0, 0);
  return {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    scene:state.scene + 1, stamina, crowd, previous:act.style, pending:null,
    history:[...state.history, {id, boosted:false, segment:'尾段', cost:part.last.cost, power:part.last.power, stamina, bridge:0, details}]};
}
export function cutLong(state) {
  if (!state.pending) throw new Error('当前没有待续的长曲。');
  const rest = state.hand.filter(card => card !== state.pending.id);
  return {...state, ...draw(rest, state.deck), pending:null, truncated:{eligible:rest},
    history:[...state.history, {id:null, boosted:false, cut:true, stamina:state.stamina, bridge:0, details:[]}]};
}
export function reSing(state, id, boosted = false) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.truncated) throw new Error('当前没有截短待决的长曲。');
  if (!state.truncated.eligible.includes(id)) throw new Error('截短后只能改唱本幕开场已在手的曲目。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const act = findAct(id);
  const stamina = fatigue(state.stamina, act.cost, 0);
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, act.style);
  const {details, crowd} = reactAll(state.crowd, act, scene, bridge, encore);
  return {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    scene:state.scene + 1, stamina, crowd, previous:act.style, usedEncore:state.usedEncore || boosted, truncated:null,
    history:[...state.history, {id, boosted, reSing:true, stamina, bridge, details}]};
}
export function skipTruncated(state) {
  if (!state.truncated) throw new Error('当前没有截短待决的长曲。');
  return {...state, scene:state.scene + 1, previous:null, truncated:null,
    history:[...state.history, {id:null, boosted:false, skipped:true, stamina:state.stamina, bridge:0, details:[]}]};
}
