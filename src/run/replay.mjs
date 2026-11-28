import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';

// v1 旧战报只有 {id, boosted} 序列，按原规则逐步归约即可走完全场；
// v2 战报中的实演幕展开为 开唱 -> 逐笔击拍 -> 结束应援 -> 加演决定 的确定性指令流。
export function replay(record) {
  if (!record || !Number.isInteger(record.version) || !Array.isArray(record.commands)
    || record.commands.length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  if (record.version !== 1 && record.version !== 2) throw new Error('战报版本或节目指令无效。');
  let state = start(record.seed);
  for (const command of record.commands) {
    if (command.live) {
      state = step(state, {mode:'live', id:command.id});
      for (const press of command.live.pressed) state = step(state, {mode:'live-press', press});
      state = step(state, {mode:'live-finish'});
      state = step(state, {mode:'live-resolve', boosted:command.boosted});
    } else {
      state = step(state, {id:command.id, boosted:command.boosted});
    }
  }
  // 暂停或关页时的幕内进度：开唱已扣的体力、已锁的曲目和已兑现的应援都只发生一次，
  // 重放到最近保存的幕内状态时直接取回保存时的体力、手牌、牌堆与热度。
  if (record.version === 2 && record.pending) {
    if (!Number.isInteger(record.stamina) || !Array.isArray(record.hand)
      || !Array.isArray(record.deck) || !record.crowd || typeof record.crowd !== 'object') {
      throw new Error('战报的幕内进度快照不完整。');
    }
    state = {...state,
      pending:record.pending,
      stamina:record.stamina,
      hand:record.hand,
      deck:record.deck,
      crowd:record.crowd};
  }
  return state;
}
