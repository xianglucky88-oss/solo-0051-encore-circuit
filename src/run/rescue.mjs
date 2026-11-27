import {findAct} from '../act/find.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {encoreBonus} from '../hall/encore.mjs';
import {shortfall, stakeFor} from '../hall/guarantee.mjs';
import {play} from './play.mjs';
import {searchPlan} from './plan.mjs';

const surveyCache = new WeakMap();
const planCache = new WeakMap();

function before(state, id, boosted) {
  if (state.scene >= program.length) return {ok:false, reason:'巡演已经落幕。'};
  if (!state.hand.includes(id)) return {ok:false, reason:'这首曲目当前不在手牌中。'};
  if (state.usedEncore && boosted) return {ok:false, reason:'本场返场机会已经使用。'};
  if (state.usedRescue) return {ok:false, reason:'本场已经成功救场一次，无法再次担保。'};
  const act = findAct(id);
  const short = shortfall(state.stamina, act.cost);
  if (short === 0) return {ok:false, reason:`体力够唱《${act.name}》，不需要担保。`};
  if (boosted) {
    try { encoreBonus(state.scene, state.crowd, true); }
    catch (error) { return {ok:false, reason:error.message}; }
  }
  return {ok:true, act, short, stake:stakeFor(state.stamina, act.cost)};
}

export function rescueSurvey(state, id, boosted = false, target = null) {
  const perState = surveyCache.get(state) ?? new Map();
  surveyCache.set(state, perState);
  const key = `${id}|${boosted}|${target}`;
  if (perState.has(key)) return perState.get(key);
  const base = before(state, id, boosted);
  if (!base.ok) { perState.set(key, base); return base; }
  const plans = planCache.get(state) ?? new Map();
  planCache.set(state, plans);
  const candidates = sections.map(zone => {
    const entry = {id:zone.id, name:zone.name, total:state.crowd[zone.id].total};
    if (entry.total < base.stake) {
      return {...entry, feasible:false, plan:null,
        reason:`开唱前实得 ${entry.total} 分，不够押 ${base.stake} 分。`};
    }
    let after;
    try { after = play(state, id, boosted, {section:zone.id, target, stake:base.stake}); }
    catch (error) { return {...entry, feasible:false, plan:null, reason:error.message}; }
    if (target === null) return {...entry, feasible:true, plan:null, reason:null};
    const planKey = `${zone.id}|${target}`;
    if (!plans.has(planKey)) plans.set(planKey, searchPlan(after, target));
    const search = plans.get(planKey);
    if (search.plan) return {...entry, feasible:true, plan:search.plan, reason:null};
    const top = search.best ? `最高只能到 ${search.best.points} 分` : '没有合法后续';
    return {...entry, feasible:false, plan:null,
      reason:`救场后余下 ${program.length - after.scene} 幕${top}，达不到 ${target} 分。`};
  });
  const result = {...base, target, candidates, buildable:candidates.filter(zone => zone.feasible)};
  perState.set(key, result);
  return result;
}

export function rescueCheck(state, id, boosted, section, target) {
  const info = rescueSurvey(state, id, boosted, target);
  if (!info.ok) return {ok:false, reason:info.reason};
  const zone = info.candidates.find(item => item.id === section);
  if (!zone) return {ok:false, reason:'担保席位无效。'};
  if (!zone.feasible) {
    const eligible = info.buildable.map(item => item.name);
    const suffix = eligible.length ? `可担保的席位是${eligible.join('、')}。` : '没有席位能担保这次救场。';
    return {ok:false, reason:`${zone.reason}${suffix}`};
  }
  return {ok:true, stake:info.stake, plan:zone.plan, survey:info};
}
