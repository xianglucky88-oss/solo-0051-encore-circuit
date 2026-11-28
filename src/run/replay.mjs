import {start} from './start.mjs';
import {step} from './step.mjs';
import {program} from '../hall/program.mjs';

const isProgramCommand = command =>
  command && typeof command === 'object' && !command.type &&
  typeof command.boosted === 'boolean' && (command.id === null || typeof command.id === 'string');

// 没签约的旧战报按原办法结算；v1 指令只有选曲与加演，没有灯位。
export function replay(record) {
  if (!record || !Array.isArray(record.commands)) throw new Error('战报版本或节目指令无效。');
  if (record.version === 1) {
    if (record.commands.length > program.length ||
      record.commands.some(command => !isProgramCommand(command) || command.light)) {
      throw new Error('战报版本或节目指令无效。');
    }
    return record.commands.reduce(step, start(record.seed));
  }
  if (record.version === 2) {
    const programCount = record.commands.filter(command => !command.type).length;
    if (programCount > program.length ||
      record.commands.some(command => command.type !== 'sign' && command.type !== 'evidence' && !isProgramCommand(command))) {
      throw new Error('战报版本或节目指令无效。');
    }
    return record.commands.reduce(step, start(record.seed));
  }
  throw new Error('战报版本或节目指令无效。');
}
