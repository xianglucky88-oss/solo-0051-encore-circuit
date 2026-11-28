import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';
function typed(command) {
  if (!command || typeof command.type !== 'string') throw new Error('战报版本或节目指令无效。');
  return command;
}
export function replay(report) {
  if (!report || (report.version !== 1 && report.version !== 2) || !Array.isArray(report.commands)) {
    throw new Error('战报版本或节目指令无效。');
  }
  const cap = report.version === 1 ? program.length : program.length * 2 + 2;
  if (report.commands.length > cap) throw new Error('战报版本或节目指令无效。');
  const commands = report.version === 1 ? report.commands : report.commands.map(typed);
  return commands.reduce(step, start(report.seed));
}
