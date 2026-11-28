import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {settle} from './settlement.mjs';
// 成功替演才花掉全场一次换曲机会：候选必须唱得起，演后候选离场，
// 原定曲退到待抽队尾，再按手牌缺额补牌；实唱按候选自身费用与曲风结算。
export function swap(state, id, boosted = false) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (state.swapUsed) throw new Error('本场换曲机会已经使用。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const reserve = state.reserve;
  let anchor = null;
  if (reserve) {
    if (state.scene !== reserve.scene + 1) throw new Error('候补只在下一幕有效。');
    if (!reserve.candidates.includes(id)) throw new Error('只能从预留的两首候补中点演。');
    if (!state.hand.includes(reserve.anchor)) throw new Error('原定曲已不在手牌，预留结束。');
    anchor = reserve.anchor;
  } else {
    if (!state.deck.slice(0, 2).includes(id)) throw new Error('临场换曲只能点待抽队的前两首。');
  }
  const act = findAct(id);
  if (act.cost > state.stamina) throw new Error('当前体力无法支持这首候补曲。');
  const settled = settle(state, id, {boosted, anchor});
  const without = state.hand.filter(card => card !== id);
  const hand = anchor ? without.filter(card => card !== anchor) : without;
  // 候补离场；原定曲退到待抽队尾；暂缓牌仍留在原牌队中。
  const deck = anchor ? state.deck.filter(card => card !== id).concat(anchor) : state.deck.filter(card => card !== id);
  const dealt = draw(hand, deck);
  return {...state, ...dealt, reserve:null, swapUsed:true,
    scene:state.scene + 1, stamina:settled.stamina, crowd:settled.crowd,
    previous:settled.previous, usedEncore:state.usedEncore || boosted,
    history:[...state.history, {id, boosted, swapped:true, anchor, loseFocus:settled.loseFocus, stamina:settled.stamina, bridge:settled.bridge, details:settled.details}]};
}
