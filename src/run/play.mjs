import {refill} from '../act/draw.mjs';
import {settle} from './settlement.mjs';
import {program} from '../hall/program.mjs';
export function play(state, id, boosted = false) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const settled = settle(state, id, {boosted});
  // 原定曲提前唱掉，或下一幕改唱别的曲：结束预留，牌队按原顺序继续。
  const reserve = state.reserve && (state.scene > state.reserve.scene || id === state.reserve.anchor) ? null : state.reserve;
  const dealt = refill({...state, reserve}, state.hand.filter(card => card !== id));
  return {...state, hand:dealt.hand, deck:dealt.deck,
    reserve:reserve ? {...reserve, deferred:dealt.deferred} : null,
    scene:state.scene + 1, stamina:settled.stamina, crowd:settled.crowd,
    previous:settled.previous, usedEncore:state.usedEncore || boosted,
    history:[...state.history, {id, boosted, stamina:settled.stamina, bridge:settled.bridge, details:settled.details}]};
}
