import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {reserve} from './reserve.mjs';
import {swap} from './swap.mjs';
function validate(command) {
  if (!command || typeof command !== 'object' || typeof command.type !== 'string') throw new Error('节目指令格式无效。');
  if (command.boosted !== undefined && typeof command.boosted !== 'boolean') throw new Error('节目指令格式无效。');
  if ((command.type === 'play' || command.type === 'swap') && typeof command.id !== 'string') throw new Error('节目指令格式无效。');
  if (command.type === 'reserve' && typeof command.anchor !== 'string') throw new Error('节目指令格式无效。');
  if (!['play', 'rest', 'reserve', 'swap'].includes(command.type)) throw new Error('节目指令格式无效。');
}
export function step(state, raw) {
  const command = normalize(raw);
  validate(command);
  const boosted = Boolean(command.boosted);
  if (command.type === 'rest' && boosted) throw new Error('幕间休整不能加演。');
  let next;
  if (command.type === 'play') next = play(state, command.id, boosted);
  else if (command.type === 'rest') next = interval(state);
  else if (command.type === 'reserve') next = reserve(state, command.anchor);
  else next = swap(state, command.id, boosted);
  return {...next, log:[...state.log, command]};
}
// 兼容旧版战报与调用：{id, boosted} 归一化为带 type 的指令。
export function normalize(command) {
  if (!command || typeof command !== 'object' || typeof command.type === 'string') return command;
  if (!('id' in command)) return command;
  return {type:command.id === null ? 'rest' : 'play', id:command.id, boosted:Boolean(command.boosted)};
}
