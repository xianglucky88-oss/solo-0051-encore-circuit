import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {plan} from './plan.mjs';
import {sing} from './sing.mjs';
import {settle} from './settle.mjs';
const reducers = {
  play:(state, command) => play(state, command.id, command.boosted),
  rest:state => interval(state),
  plan:(state, command) => plan(state, command.scene),
  sing:(state, command) => sing(state, command.id, command.boosted),
  settle:(state, command) => settle(state, command.take)
};
function normalize(command) {
  if (!command || typeof command !== 'object') throw new Error('节目指令格式无效。');
  if (command.type === undefined) {
    if (typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
      throw new Error('节目指令格式无效。');
    }
    if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
    return command.id === null ? {type:'rest'} : {type:'play', id:command.id, boosted:command.boosted};
  }
  switch (command.type) {
    case 'play':
    case 'sing':
      if (typeof command.id !== 'string' || typeof command.boosted !== 'boolean') throw new Error('节目指令格式无效。');
      return {type:command.type, id:command.id, boosted:command.boosted};
    case 'rest':
      return {type:'rest'};
    case 'plan':
      if (!Number.isInteger(command.scene)) throw new Error('节目指令格式无效。');
      return {type:'plan', scene:command.scene};
    case 'settle':
      if (command.take !== undefined && command.take !== 1 && command.take !== 2) throw new Error('节目指令格式无效。');
      return command.take === undefined ? {type:'settle'} : {type:'settle', take:command.take};
    default:
      throw new Error('节目指令格式无效。');
  }
}
export function step(state, command) {
  const normalized = normalize(command);
  const next = reducers[normalized.type](state, normalized);
  return {...next, commands:[...state.commands, normalized]};
}
