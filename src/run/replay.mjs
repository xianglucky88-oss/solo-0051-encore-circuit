import {start} from './start.mjs';
import {startTour} from './tour.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
export function replay(record) {
  if (record?.version === 2) {
    if (!Array.isArray(record.seeds) || record.seeds.length !== 2 ||
        !Array.isArray(record.commands) || record.commands.length > program.length * 2) {
      throw new Error('战报版本或巡演指令无效。');
    }
    return record.commands.reduce(step, startTour(...record.seeds));
  }
  if (record?.version !== 1 || !Array.isArray(record.commands) || record.commands.length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  return record.commands.reduce(step, start(record.seed));
}
