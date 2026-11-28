import {maxStamina} from '../hall/fatigue.mjs';
import {program} from '../hall/program.mjs';
import {isTour, pendingRelay} from './tour.mjs';
// 交界处休整只回体，不能清掉交棒：次站接力尚未开跑时保留首站末曲的衔接曲风。
function keepsHandoff(state) {
  return isTour(state) && pendingRelay(state) && state.tour.relay.progress === 0;
}
export function interval(state) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  const stamina = Math.min(maxStamina, state.stamina + 2 + scene.recovery);
  const details = Object.entries(state.crowd).map(([id, zone]) => ({id, points:0, heat:Math.max(0, zone.heat - 3)}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {...state.crowd[zone.id], heat:zone.heat}]));
  return {...state, scene:state.scene + 1, stamina, crowd, previous:keepsHandoff(state) ? state.previous : null,
    history:[...state.history, {id:null, boosted:false, stamina, bridge:0, details}]};
}
