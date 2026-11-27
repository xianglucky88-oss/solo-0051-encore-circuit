import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
export function replay(record) {
  if (record?.version !== 1 || !Array.isArray(record.commands) || record.commands.length > program.length * 2) {
    throw new Error('战报版本或节目指令无效。');
  }
  return record.commands.reduce(step, start(record.seed));
}
