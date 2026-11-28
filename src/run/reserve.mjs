import {findAct} from '../act/find.mjs';
import {program} from '../hall/program.mjs';
// 当前幕为原定曲提前预留候补：范围是提出安排时待抽队的前两首。
export function reserve(state, anchor) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (state.scene >= program.length - 1) throw new Error('最后一幕无法为下一幕预留候补。');
  if (state.reserve) throw new Error('当前已有一曲候补预留，请先在下一幕处理。');
  if (!state.hand.includes(anchor)) throw new Error('原定曲当前不在手牌中。');
  findAct(anchor);
  if (state.deck.length < 2) throw new Error('待抽曲目不足两首，无法预留候补。');
  return {...state, reserve:{scene:state.scene, anchor, candidates:state.deck.slice(0, 2), deferred:null}};
}
