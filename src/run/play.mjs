import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {transition} from '../hall/transition.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {reaction} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
import {targetMap} from '../stage/layout.mjs';
import {solveStage, validatePlan} from '../stage/mapf.mjs';
export function play(state, id, boosted = false, plan = null) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const act = findAct(id);
  let change = null;
  if (state.scenery) {
    const goals = targetMap(state.scenery, act.style);
    if (plan) {
      validatePlan(state.scenery, state.stage, goals, state.scenery.beats, plan);
      change = {beats: state.scenery.beats, paths: plan};
    } else {
      const result = solveStage(state.scenery, state.stage, goals);
      if (!result.ok) throw new Error(`布景换景阻塞：${result.reason}`);
      change = {style: act.style, goals, beats: result.beats, paths: result.paths};
    }
  }
  const stamina = fatigue(state.stamina, act.cost, scene.recovery);
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, act.style);
  const details = sections.map(zone => ({id:zone.id, ...reaction(zone, state.crowd[zone.id], act, scene, bridge, encore)}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {heat:zone.heat, total:state.crowd[zone.id].total + zone.points}]));
  const next = {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    scene:state.scene + 1, stamina, crowd, previous:act.style, usedEncore:state.usedEncore || boosted,
    history:[...state.history, {id, boosted, stamina, bridge, details}]};
  if (change) {
    const paths = change.paths;
    const stage = Object.fromEntries(Object.keys(paths).map(propId => [propId, paths[propId][change.beats]]));
    Object.assign(next, {stage});
    next.history[next.history.length - 1].change = {style: act.style, beats: change.beats, paths};
  }
  return next;
}
