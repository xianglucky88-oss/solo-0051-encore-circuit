// 战报保存场次编号与全部指令：预留安排也是指令，重放后手牌、牌队、预留与实唱记录完全一致。
export function record(state) {
  return {version:1, seed:state.seed, commands:state.log};
}
