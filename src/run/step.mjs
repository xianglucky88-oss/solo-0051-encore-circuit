import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {rescueCheck} from './rescue.mjs';

function readGuarantee(command) {
  if (command.guarantee === undefined || command.guarantee === null) return null;
  const guarantee = command.guarantee;
  if (typeof guarantee !== 'object' || Array.isArray(guarantee)) throw new Error('担保条件格式无效。');
  if (typeof guarantee.section !== 'string') throw new Error('担保条件缺少席位。');
  if (guarantee.target !== null && guarantee.target !== undefined && !Number.isInteger(guarantee.target)) {
    throw new Error('落幕目标须为整数分。');
  }
  if (guarantee.stake !== undefined && guarantee.stake !== null && !Number.isInteger(guarantee.stake)) {
    throw new Error('担保押分格式无效。');
  }
  return {section:guarantee.section, target:guarantee.target ?? null, stake:guarantee.stake ?? null};
}

export function step(state, command) {
  if (!command || typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  if (command.id === null && command.guarantee) throw new Error('幕间休整不能担保。');
  const guarantee = readGuarantee(command);
  if (command.id === null) return interval(state);
  if (guarantee) {
    const check = rescueCheck(state, command.id, command.boosted, guarantee.section, guarantee.target);
    if (!check.ok) throw new Error(check.reason);
    if (guarantee.stake !== null && guarantee.stake !== check.stake) throw new Error('担保押分与当时条件不符。');
  }
  return play(state, command.id, command.boosted, guarantee);
}
