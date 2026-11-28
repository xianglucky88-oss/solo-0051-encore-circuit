import {findAct} from '../act/find.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {transition} from '../hall/transition.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {reaction} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
// 按实唱曲目结算：体力费用、曲风衔接与看台反应都以实唱曲为准；
// 替演曲风与原定曲不同则撤掉本幕聚光（focus 得分归零）。
export function settle(state, id, {boosted = false, anchor = null} = {}) {
  const scene = program[state.scene];
  const act = findAct(id);
  const stamina = fatigue(state.stamina, act.cost, scene.recovery);
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, act.style);
  const loseFocus = Boolean(anchor && findAct(anchor).style !== act.style);
  const details = sections.map(zone => {
    const result = reaction(zone, state.crowd[zone.id], act, scene, bridge, encore);
    if (loseFocus && result.focus) return {...result, id:zone.id, focus:0, points:Math.max(0, result.points - result.focus)};
    return {...result, id:zone.id};
  });
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {heat:zone.heat, total:state.crowd[zone.id].total + zone.points}]));
  return {stamina, crowd, bridge, details, previous:act.style, style:act.style, loseFocus};
}
