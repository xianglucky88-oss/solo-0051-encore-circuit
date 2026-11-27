import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {startLong, completeLong, cutLong, reSing, skipTruncated} from './long.mjs';
export function step(state, command) {
  if (!command || typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')
      || (command.long !== undefined && typeof command.long !== 'boolean')
      || (command.cut !== undefined && typeof command.cut !== 'boolean')
      || (command.long && command.cut) || (command.long && command.id === null) || (command.cut && command.id !== null)) {
    throw new Error('节目指令格式无效。');
  }
  if (command.long && command.boosted) throw new Error('长曲不能加演，加演只用于单幕演出。');
  if (command.cut) {
    if (command.boosted) throw new Error('截短不能加演。');
    return cutLong(state);
  }
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  if (state.pending) {
    if (command.long) throw new Error('长曲尚未完结，不能再起长曲。');
    if (command.id === null) throw new Error('长曲尚未完结，请先完演或截短。');
    if (command.id !== state.pending.id) throw new Error('长曲尾幕只能完演本曲或截短。');
    if (command.boosted) throw new Error('长曲不能加演，加演只用于单幕演出。');
    return completeLong(state);
  }
  if (state.truncated) {
    if (command.long) throw new Error('截短后本幕不能再起长曲。');
    return command.id === null ? skipTruncated(state) : reSing(state, command.id, command.boosted);
  }
  if (command.id === null) return interval(state);
  return command.long ? startLong(state, command.id) : play(state, command.id, command.boosted);
}
