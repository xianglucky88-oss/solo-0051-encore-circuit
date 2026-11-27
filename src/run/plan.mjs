import {program} from '../hall/program.mjs';
import {score} from '../hall/score.mjs';
import {play} from './play.mjs';
import {interval} from './interval.mjs';
import {canEncore} from './encoreGate.mjs';

// 单幕对总分的增量上限：三区各至多 8+3+2+2+3=18 分，最低区再算一遍。
const sceneCeiling = 72;

function moves(state) {
  const list = state.hand.map(id => ({id, boosted:false}));
  if (canEncore(state)) list.push(...state.hand.map(id => ({id, boosted:true})));
  list.push({id:null, boosted:false});
  return list;
}

function expand(state) {
  const nexts = [];
  for (const move of moves(state)) {
    try {
      const next = move.id === null ? interval(state) : play(state, move.id, move.boosted, null);
      nexts.push({move, next, points:score(next.crowd).points});
    } catch {}
  }
  nexts.sort((a, b) => b.points - a.points);
  return nexts;
}

// 分数只会随幕数增加，已经达标时用一条贪心线把余下幕走完即可作为达标排法。
function completion(state, path) {
  let current = state;
  const actions = [...path];
  while (current.scene < program.length) {
    const [best] = expand(current);
    if (!best) return null;
    actions.push({scene:current.scene, id:best.move.id, boosted:best.move.boosted});
    current = best.next;
  }
  return {actions, result:score(current.crowd)};
}

export function searchPlan(state, target) {
  let hit = null;
  let best = {points:-Infinity, actions:null, result:null};
  function record(current, path) {
    const now = score(current.crowd);
    if (now.points > best.points) best = {points:now.points, actions:path, result:now};
    return now;
  }
  function walk(current, path) {
    if (hit) return;
    const now = score(current.crowd);
    if (current.scene >= program.length) {
      record(current, path);
      if (now.points >= target) hit = {actions:path, result:now};
      return;
    }
    if (now.points >= target) { hit = completion(current, path); if (hit) return; }
    if (now.points + sceneCeiling * (program.length - current.scene) < target) return;
    for (const {move, next} of expand(current)) {
      walk(next, [...path, {scene:current.scene, id:move.id, boosted:move.boosted}]);
      if (hit) return;
    }
  }
  function settle(current, path) {
    if (hit) return;
    if (current.scene >= program.length) {
      const now = record(current, path);
      if (now.points >= target) hit = {actions:path, result:now};
      return;
    }
    if (score(current.crowd).points >= target) { hit = completion(current, path); return; }
    if (score(current.crowd).points + sceneCeiling * (program.length - current.scene) <= best.points) return;
    for (const {move, next} of expand(current)) {
      settle(next, [...path, {scene:current.scene, id:move.id, boosted:move.boosted}]);
      if (hit) return;
    }
  }
  walk(state, []);
  if (!hit) settle(state, []);
  return {plan:hit, best:best.actions ? best : null};
}
