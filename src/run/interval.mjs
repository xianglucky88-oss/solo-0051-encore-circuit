import {maxStamina} from '../hall/fatigue.mjs';
import {program} from '../hall/program.mjs';
import {contractOpenScene} from '../hall/contract.mjs';
import {confirmEvidence} from './contracts.mjs';
export function interval(state) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  let current = state;
  // 进入第四幕时若仍挂着待开约合约，按已确认凭据自动处理；交不上则合约作废。
  if (state.scene + 1 === contractOpenScene && state.contract?.status === 'signed') {
    current = confirmEvidence(state);
  }
  const stamina = Math.min(maxStamina, current.stamina + 2 + scene.recovery);
  const details = Object.entries(current.crowd).map(([id, zone]) => ({id, points:0, heat:Math.max(0, zone.heat - 3), taste:0, focus:0, cooling:0}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {...current.crowd[zone.id], heat:zone.heat}]));
  return {...current, scene:current.scene + 1, stamina, crowd, previous:null,
    history:[...current.history, {id:null, boosted:false, stamina, bridge:0, details, light:null, fulfilled:false}]};
}
