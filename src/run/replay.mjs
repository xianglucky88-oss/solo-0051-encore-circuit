import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
import {normalizeClosures} from '../hall/closures.mjs';
export function replay(record) {
  if (record?.version !== 1 || !Array.isArray(record.commands) || record.commands.length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  // 旧战报没有停开表：归一为全程开放，成绩算法与基线完全一致。
  const initial = {...start(record.seed), closures:normalizeClosures(record.closures)};
  return record.commands.reduce(step, initial);
}
