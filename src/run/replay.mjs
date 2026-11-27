import {start} from './start.mjs';
import {step} from './step.mjs';
import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {program} from '../hall/program.mjs';

function replayV1(record) {
  if (!Array.isArray(record.commands) || record.commands.length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  const reduceV1 = (state, command) => {
    if (!command || typeof command.boosted !== 'boolean' || 'ids' in command ||
      (command.id !== null && typeof command.id !== 'string')) {
      throw new Error('战报版本或节目指令无效。');
    }
    if (command.id === null) {
      if (command.boosted) throw new Error('幕间休整不能加演。');
      return interval(state);
    }
    return play(state, command.id, command.boosted);
  };
  return record.commands.reduce(reduceV1, start(record.seed));
}

export function replay(record) {
  if (!record || !Array.isArray(record.commands) || record.commands.length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  if (record.version === 1) return replayV1(record);
  if (record.version === 2) return record.commands.reduce(step, start(record.seed));
  throw new Error('战报版本或节目指令无效。');
}
