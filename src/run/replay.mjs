import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
import {reconstruct} from './reconstruct.mjs';
export function replay(record) {
  if (record?.version === 2) {
    const result = reconstruct(record);
    if (result.status !== 'ready') {
      throw new Error(result.status === 'conflict'
        ? `部分战报在${result.sceneLabel}接不上：${result.conflicts.map(item => `${commandText(item.command)}，${item.message}`).join('；')}`
        : `部分战报仍有状态分歧：${result.differences.join('；')}`);
    }
    return result.state;
  }
  if (record?.version !== 1 || !Array.isArray(record.commands) || record.commands.length > program.length) {
    throw new Error('战报版本或节目指令无效。');
  }
  return record.commands.reduce(step, start(record.seed));
}
function commandText(command) {
  return command.id === null ? '幕间休整' : `演出 ${command.id}${command.boosted ? '（加演）' : ''}`;
}
