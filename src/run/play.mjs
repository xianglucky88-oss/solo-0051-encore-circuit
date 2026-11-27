import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {transition} from '../hall/transition.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {reactAll} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
export function play(state, id, boosted = false) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const act = findAct(id);
  const stamina = fatigue(state.stamina, act.cost, scene.recovery);
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, act.style);
  const {details, crowd} = reactAll(state.crowd, act, scene, bridge, encore);
  return {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    scene:state.scene + 1, stamina, crowd, previous:act.style, usedEncore:state.usedEncore || boosted,
    history:[...state.history, {id, boosted, stamina, bridge, details}]};
}
