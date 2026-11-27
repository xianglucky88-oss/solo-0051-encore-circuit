import {maxStamina} from '../hall/fatigue.mjs';
import {program} from '../hall/program.mjs';
import {averageHeat} from '../hall/seating.mjs';
import {seatGroups} from '../hall/reaction.mjs';
export function interval(state) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  const stamina = Math.min(maxStamina, state.stamina + 2 + scene.recovery);
  const details = Object.entries(state.crowd).map(([id, zone]) => {
    const groups = zone.groups.map(group => ({...group, heat:Math.max(0, group.heat - 3), points:0}));
    return {id, points:0, heat:averageHeat(groups), groups};
  });
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {
    ...state.crowd[zone.id], heat:zone.heat, groups:seatGroups(zone.groups)
  }]));
  return {...state, scene:state.scene + 1, stamina, crowd, previous:null, swapped:false,
    history:[...state.history, {id:null, boosted:false, stamina, bridge:0, details}]};
}
