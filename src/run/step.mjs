import {play} from './play.mjs';
import {interval} from './interval.mjs';
export function step(state, command) {
  if (!command || typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  if (command.id === null && command.plan) throw new Error('幕间休整不搬景，不能附带走位。');
  return command.id === null ? interval(state) : play(state, command.id, command.boosted, command.plan ?? null);
}
