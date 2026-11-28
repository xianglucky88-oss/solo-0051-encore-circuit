import {findAct} from '../act/find.mjs';
import {sections} from './sections.mjs';
import {transition} from './transition.mjs';
import {encoreBonus} from './encore.mjs';
import {reaction} from './reaction.mjs';

// 以指定聚光（灯位）预演一首曲目，返回与具体牌局状态无关的结算明细。
export function resolvePerformance(state, id, {boosted = false, focus} = {}) {
  const act = findAct(id);
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, act.style);
  const details = sections.map(zone =>
    ({id:zone.id, ...reaction(zone, state.crowd[zone.id], act, focus, bridge, encore)}));
  return {act, encore, bridge, details};
}
