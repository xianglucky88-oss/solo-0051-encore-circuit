import {maxStamina} from '../hall/fatigue.mjs';
import {program} from '../hall/program.mjs';
export function interval(state) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  const stamina = Math.min(maxStamina, state.stamina + 2 + scene.recovery);
  const details = Object.entries(state.crowd).map(([id, zone]) => ({id, points:0, heat:Math.max(0, zone.heat - 3)}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {...state.crowd[zone.id], heat:zone.heat}]));
  // 下一幕休整：结束预留，暂缓牌按原相对位置回到正常补牌（牌队顺序未变）。
  const reserve = state.reserve && state.scene > state.reserve.scene ? null : state.reserve;
  return {...state, scene:state.scene + 1, stamina, crowd, previous:null, reserve,
    history:[...state.history, {id:null, boosted:false, stamina, bridge:0, details}]};
}
