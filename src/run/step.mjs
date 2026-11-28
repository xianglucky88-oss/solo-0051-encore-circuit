import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {findAct} from '../act/find.mjs';
import {isTour, assertStationOneHandoff, assertRelayStyle, assertRelayFeasible, assertStationTwoRest, afterAction} from './tour.mjs';

// 只归约当前一站的这一幕，不推进巡演账目，供预览复用。
export function stepShow(state, command) {
  if (!command || typeof command.boosted !== 'boolean' || (command.id !== null && typeof command.id !== 'string')) {
    throw new Error('节目指令格式无效。');
  }
  if (command.id === null && command.boosted) throw new Error('幕间休整不能加演。');
  if (command.id === null) {
    const next = interval(state);
    if (isTour(state)) assertStationTwoRest(state, next.stamina);
    return next;
  }
  const act = findAct(command.id);
  if (isTour(state) && state.tour.station === 1 && state.hand.includes(command.id)) assertRelayStyle(state, act);
  const next = play(state, command.id, command.boosted);
  if (isTour(state) && state.tour.station === 0) assertStationOneHandoff(state, act);
  if (isTour(state) && state.tour.station === 1) assertRelayFeasible(state, act, next);
  return next;
}

export function step(state, command) {
  const next = stepShow(state, command);
  return isTour(state) ? afterAction(state, next, {id:command.id, boosted:command.boosted}) : next;
}
