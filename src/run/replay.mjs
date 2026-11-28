import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
export function replay(record) {
  if ((record?.version !== 1 && record?.version !== 2) || !Array.isArray(record.commands) || record.commands.length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  if (record.version === 1 && record.commands.some(command => 'zone' in command)) {
    throw new Error('战报版本或节目指令无效。');
  }
  return record.commands.reduce(step, start(record.seed));
}
