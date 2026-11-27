import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {transition} from '../hall/transition.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {reaction} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
import {isCopy, baseId, copyHistory, legalKeys} from '../act/copy.mjs';
import {assertFulfillable, assertPactAction} from './pact.mjs';

export function play(state, id, boosted = false, key = undefined) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');

  const copy = isCopy(id);
  const act = findAct(baseId(id));
  let sungKey = act.style;
  if (copy) {
    const sung = copyHistory(state.history, baseId(id));
    if (sung.length === 0) {
      // 任一份先登台都唱原调。
      if (key !== undefined && key !== act.style) throw new Error('第一份登台的谱只能唱原调。');
    } else {
      // 第二次可唱原调，也可改成既不同于原调又不与承接曲风相同的调。
      const allowed = legalKeys(act.style, state.previous);
      sungKey = key === undefined ? act.style : key;
      if (!allowed.includes(sungKey)) throw new Error('第二份谱只能唱原调，或不同于原调且不与承接曲风相同的调。');
    }
  } else if (key !== undefined && key !== act.style) {
    throw new Error('只有双谱的第二份能改调。');
  }

  // 会失约的操作先被拦下，须由玩家明确解除约定才能做（以下校验均在消耗谱份之前）。
  assertPactAction(state, id, state.scene, sungKey);
  const prospective = {...state, scene: state.scene + 1, history: [...state.history, {id}]};
  assertFulfillable(prospective);

  const stamina = fatigue(state.stamina, act.cost, scene.recovery);
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, sungKey);
  const sungAct = {...act, style: sungKey};
  const details = sections.map(zone => ({id: zone.id, ...reaction(zone, state.crowd[zone.id], sungAct, scene, bridge, encore)}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {heat: zone.heat, total: state.crowd[zone.id].total + zone.points}]));
  return {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    scene: state.scene + 1, stamina, crowd, previous: sungKey, usedEncore: state.usedEncore || boosted,
    history: [...state.history, {id, boosted, stamina, bridge, details, scene: state.scene, ...(copy ? {sungKey} : {})}]};
}
