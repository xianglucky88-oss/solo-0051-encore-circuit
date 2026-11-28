import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {signContract, confirmEvidence} from './contracts.mjs';
import {contractOpenScene} from '../hall/contract.mjs';
import {sections} from '../hall/sections.mjs';

const validLight = value => value === null || sections.some(zone => zone.id === value);

export function step(state, command) {
  if (!command || typeof command !== 'object') throw new Error('节目指令格式无效。');
  let next;
  if (command.type === 'sign') {
    next = signContract(state, command.seats);
    return {...next, log:[...state.log, {type:'sign', seats:command.seats}]};
  }
  if (command.type === 'evidence') {
    next = confirmEvidence(state, command.picked);
    return {...next, log:[...state.log, {type:'evidence', picked:command.picked ?? null}]};
  }

  if (typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  const light = command.light === undefined ? null : command.light;
  if (!validLight(light)) throw new Error('灯位指令无效。');
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  if (command.id === null && light) throw new Error('幕间休整不能使用合约灯。');

  // 进入第四幕必须先确认凭据、开约或作废，才能继续排节目。
  if (state.scene === contractOpenScene && state.contract?.status === 'signed') {
    throw new Error('请先确认两席凭据再进入第四幕。');
  }

  next = command.id === null ? interval(state) : play(state, command.id, command.boosted, light);
  return {...next, log:[...state.log, {id:command.id, boosted:command.boosted, light}]};
}
