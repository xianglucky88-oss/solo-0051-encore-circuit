import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {closedAt} from '../hall/closures.mjs';
import {transition} from '../hall/transition.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {reaction} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
export function play(state, id, boosted = false) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const act = findAct(id);
  const stamina = fatigue(state.stamina, act.cost, scene.recovery);
  const closures = state.closures ?? [];
  const closed = closedAt(closures, state.scene);
  const encore = encoreBonus(state.scene, state.crowd, boosted, closures);
  const bridge = transition(state.previous, act.style);
  const details = sections.map(zone => {
    const memory = state.crowd[zone.id];
    if (closed.has(zone.id)) {
      // 停开席：聚光落空，不产生反应；累计分与热度原样保留，重开后按原热度继续。
      return {id:zone.id, closed:true, points:0, heat:memory.heat, taste:0, focus:0, cooling:0, wastedFocus:scene.focus === zone.id};
    }
    return {id:zone.id, closed:false, ...reaction(zone, memory, act, scene, bridge, encore)};
  });
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {
    heat:zone.heat, total:state.crowd[zone.id].total + zone.points
  }]));
  return {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    scene:state.scene + 1, stamina, crowd, previous:act.style, usedEncore:state.usedEncore || boosted,
    history:[...state.history, {id, boosted, stamina, bridge, details}]};
}
