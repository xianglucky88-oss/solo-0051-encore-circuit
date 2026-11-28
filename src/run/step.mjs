import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {beginLive, registerPress, finishRhythm, resolveLive} from './live.mjs';
import {isValidPress} from '../hall/rhythm.mjs';

function guardPending(state, command) {
  if (!state.pending) return;
  if (command && command.mode && command.mode.startsWith('live')) return;
  throw new Error('本幕节拍实演尚未结束，请先完成应援与加演选择。');
}

export function step(state, command) {
  if (!command || typeof command !== 'object') throw new Error('节目指令格式无效。');
  if (command.mode) {
    guardPending(state, command);
    switch (command.mode) {
      case 'live':
        if (typeof command.id !== 'string') throw new Error('节目指令格式无效。');
        return beginLive(state, command.id);
      case 'live-press':
        if (!isValidPress(command.press)) throw new Error('节目指令格式无效。');
        return registerPress(state, command.press);
      case 'live-finish':
        return finishRhythm(state);
      case 'live-resolve':
        if (typeof command.boosted !== 'boolean') throw new Error('节目指令格式无效。');
        return resolveLive(state, command.boosted);
      default:
        throw new Error('节目指令格式无效。');
    }
  }
  if (typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  guardPending(state, command);
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  return command.id === null ? interval(state) : play(state, command.id, command.boosted);
}
