import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {requestPlay} from './request.mjs';
export function step(state, command) {
  if (!command || typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  if ('zone' in command && (command.id === null || typeof command.zone !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  if ('zone' in command) return requestPlay(state, command.zone, command.id);
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  return command.id === null ? interval(state) : play(state, command.id, command.boosted);
}
