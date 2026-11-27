import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {swapSeats} from './swap.mjs';
export function step(state, command) {
  if (command && Array.isArray(command.swap)) {
    const [first, second] = command.swap;
    if (command.swap.length !== 2 || typeof first !== 'string' || typeof second !== 'string') {
      throw new Error('换座指令格式无效。');
    }
    return swapSeats(state, first, second);
  }
  if (!command || typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  return command.id === null ? interval(state) : play(state, command.id, command.boosted);
}
