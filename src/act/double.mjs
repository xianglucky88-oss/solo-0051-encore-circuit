import {findAct} from './find.mjs';
import {tokenId} from './copy.mjs';

// 开场把一首起手曲带两份谱：第二份占用另一张由玩家退到待抽队尾的起手牌。
export function setupDouble(state, actId, returnId) {
  if (state.scene !== 0 || state.history.length > 0) throw new Error('双谱只能在开场第一幕排定。');
  if (state.setup) throw new Error('本场已经排定双谱。');
  if (!state.hand.includes(actId)) throw new Error('起手曲必须在当前手牌中。');
  if (!state.hand.includes(returnId)) throw new Error('退回队尾的牌必须在当前手牌中。');
  if (actId === returnId) throw new Error('两份谱要占用两张不同的起手牌。');
  findAct(actId);
  findAct(returnId);
  const rest = state.hand.filter(id => id !== actId && id !== returnId);
  const hand = [tokenId(actId, 1), tokenId(actId, 2), ...rest];
  const deck = [...state.deck, returnId];
  return {...state, hand, deck, setup: {actId, returnId}};
}

export function copyToken(state, copyIndex) {
  if (!state.setup) return null;
  return tokenId(state.setup.actId, copyIndex);
}

export function activeCopyTokens(state) {
  if (!state.setup) return [];
  return [1, 2].map(index => tokenId(state.setup.actId, index)).filter(token => state.hand.includes(token));
}
