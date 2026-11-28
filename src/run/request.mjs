import {findAct} from '../act/find.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {reaction} from '../hall/reaction.mjs';
import {requestBonus, requestSlips} from '../hall/requests.mjs';

export function requestPlay(state, zoneId, id) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (state.usedEncore) throw new Error('本场返场机会已经使用。');
  if (!sections.some(zone => zone.id === zoneId)) throw new Error('点唱看台不存在。');
  const slip = requestSlips(state).find(item => item.zone === zoneId && item.actId === id);
  if (!slip) throw new Error('这张点唱单已失效，请按当前场况重新核对。');
  const act = findAct(id);
  const stamina = fatigue(state.stamina, act.cost, scene.recovery);
  const details = sections.map(zone => {
    const encore = zone.id === zoneId ? requestBonus : 0;
    return {id: zone.id, ...reaction(zone, state.crowd[zone.id], act, scene, slip.bridge, encore)};
  });
  const crowd = Object.fromEntries(details.map(zone =>
    [zone.id, {heat: zone.heat, total: state.crowd[zone.id].total + zone.points}]));
  return {...state,
    scene: state.scene + 1, stamina, crowd, previous: act.style, usedEncore: true,
    history: [...state.history, {id, boosted: true, request: zoneId, stamina, bridge: slip.bridge, details}]};
}
