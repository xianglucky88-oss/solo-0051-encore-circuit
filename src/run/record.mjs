// 普通指令保留 {id, boosted}；节拍实演的幕记录整段击拍时间与最终加演决定，
// 命中判定只依赖击拍时间，可按同一规则完整复现两段结果（实演 + 决定）。
// 存在幕内进度时同时保存扣费后的体力、锁定中的手牌/牌堆与应援后的热度，
// 使暂停或关页后能回到最近保存的进度，且已支付、已兑现的部分只生效一次。
export function record(state) {
  const commands = state.history.map(entry => entry.live
    ? {id:entry.id, boosted:entry.boosted, live:entry.live}
    : {id:entry.id, boosted:entry.boosted});
  const snapshot = {version:2, seed:state.seed, commands, pending:state.pending};
  if (state.pending) {
    Object.assign(snapshot, {
      stamina:state.stamina, hand:state.hand, deck:state.deck, crowd:state.crowd
    });
  }
  return snapshot;
}
