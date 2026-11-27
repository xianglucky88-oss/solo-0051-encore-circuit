import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {releasePact} from './pact.mjs';
export function step(state, command) {
  if (!command || typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  if (command.id === null && command.release) return releasePact(state);
  if (command.release) throw new Error('解除约定指令不能携带曲目。');
  if (command.key !== undefined && !['beat', 'lyric', 'craft'].includes(command.key)) {
    throw new Error('节目指令中的调式无效。');
  }
  return command.id === null ? interval(state) : play(state, command.id, command.boosted, command.key);
}
