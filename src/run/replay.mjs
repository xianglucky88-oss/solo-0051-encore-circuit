import {start} from './start.mjs';
import {step, normalize} from './step.mjs';
import {program} from '../hall/program.mjs';
export function replay(record) {
  if (record?.version !== 1 || !Array.isArray(record.commands)
    || record.commands.filter(command => normalize(command)?.type !== 'reserve').length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  return record.commands.map(normalize).reduce(step, start(record.seed));
}
