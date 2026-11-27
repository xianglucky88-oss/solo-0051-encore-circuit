import {maxStamina} from '../hall/fatigue.mjs';
import {program} from '../hall/program.mjs';
import {closedAt} from '../hall/closures.mjs';
export function interval(state) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  const closed = closedAt(state.closures ?? [], state.scene);
  const stamina = Math.min(maxStamina, state.stamina + 2 + scene.recovery);
  const details = Object.entries(state.crowd).map(([id, zone]) => closed.has(id)
    // 停开席休整同样不改变热度与累计分。
    ? {id, closed:true, points:0, heat:zone.heat}
    : {id, closed:false, points:0, heat:Math.max(0, zone.heat - 3)});
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {...state.crowd[zone.id], heat:zone.heat}]));
  return {...state, scene:state.scene + 1, stamina, crowd, previous:null,
    history:[...state.history, {id:null, boosted:false, stamina, bridge:0, details}]};
}
