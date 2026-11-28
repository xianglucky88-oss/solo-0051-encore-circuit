import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {planRehearsal, resolveRehearsal} from './rehearsal.mjs';
export function step(state, command) {
  if (!command || typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  if (command.plan !== undefined && (command.id !== null || command.boosted)) {
    throw new Error('专场排练只能在幕间（休整位）安排。');
  }
  if (command.plan) return planRehearsal(state, command);
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  if (state.rehearsal) {
    if (command.boosted) throw new Error('待演的专场排练幕不能加演。');
    return resolveRehearsal(state, command, () => command.id === null ? interval(state) : play(state, command.id, false));
  }
  return command.id === null ? interval(state) : play(state, command.id, command.boosted);
}
