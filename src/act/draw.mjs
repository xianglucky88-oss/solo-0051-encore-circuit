export function draw(hand, deck) {
  const count = Math.max(0, 4 - hand.length);
  return {hand: hand.concat(deck.slice(0, count)), deck: deck.slice(count)};
}
// 预留生效期间补牌：至多暂缓补入一首候补，暂缓牌留在待抽队原相对位置；
// 暂缓不减少补牌数量（补牌不能少补），跳过它后用后续牌补齐；
// 若后续牌不足以补齐缺额，则不暂缓这首。
export function refill(state, hand) {
  const reserve = state.reserve;
  const need = 4 - hand.length;
  if (need <= 0) return {hand, deck:state.deck, deferred:reserve?.deferred ?? null};
  let deferred = reserve?.deferred ?? null;
  const picked = [];
  const keptPositions = [];
  for (let i = 0; i < state.deck.length; i += 1) {
    const id = state.deck[i];
    if (picked.length >= need) { keptPositions.push(i); continue; }
    const canDefer = !deferred && reserve && reserve.candidates.includes(id);
    if (canDefer && state.deck.length - i - 1 >= need - picked.length) {
      deferred = id;
      keptPositions.push(i); // 暂缓：不抽，牌留在牌队原位置
      continue;
    }
    picked.push(id);
  }
  return {hand:hand.concat(picked), deck:keptPositions.map(i => state.deck[i]), deferred};
}
