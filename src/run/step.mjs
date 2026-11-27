import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {duet} from './duet.mjs';
export function step(state, command) {
  if (!command || typeof command.boosted !== 'boolean') throw new Error('节目指令格式无效。');
  if ('ids' in command) {
    if (!Array.isArray(command.ids) || command.ids.some(id => typeof id !== 'string')) {
      throw new Error('节目指令格式无效。');
    }
    return duet(state, command.ids, command.boosted);
  }
  if (command.id !== null && typeof command.id !== 'string') throw new Error('节目指令格式无效。');
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  return command.id === null ? interval(state) : play(state, command.id, command.boosted);
}
