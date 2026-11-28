import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from './program.mjs';
import {sections} from './sections.mjs';
import {transition} from './transition.mjs';
import {reaction} from './reaction.mjs';
import {fatigue, maxStamina} from './fatigue.mjs';

const HEAT_MAX = 12;
const HEAT_DROP = 3;
const TRANSFER_TOTAL = 4;

export function lowestSection(crowd) {
  return sections.reduce((best, zone) => crowd[zone.id].total < crowd[best.id].total ? zone : best, sections[0]).id;
}

export function restHeat(heat) {
  return Math.max(0, heat - HEAT_DROP);
}

export function normalizeFloor(value) {
  if (value === undefined || value === null) return 0;
  if (!Number.isInteger(value) || value < 0 || value > HEAT_MAX) {
    throw new Error('演后热度底线须为 0 至 12 的整数。');
  }
  return value;
}

function helperIds(beneficiary) {
  return sections.filter(zone => zone.id !== beneficiary).map(zone => zone.id);
}

function focusChoices(plan, scene) {
  return plan.relight && plan.beneficiary !== scene.focus ? [scene.focus, plan.beneficiary] : [scene.focus];
}

function* splitChoices(helpers) {
  for (const give of [2, 1, 3]) yield {[helpers[0]]: give, [helpers[1]]: TRANSFER_TOTAL - give};
}

function nextHeat(memory, points) {
  return Math.min(HEAT_MAX, Math.max(0, memory - 2) + Math.ceil(points / 2));
}

function adaptDetails(state, base, act, bridge, focus, plan, split) {
  const details = [];
  for (const zone of sections) {
    const raw = base.find(item => item.id === zone.id);
    const memory = state.crowd[zone.id].heat;
    const lit = focus === zone.id;
    const gross = Math.max(0, act.power + raw.taste + (lit ? 2 : 0) + bridge - raw.cooling);
    const give = zone.id === plan.beneficiary ? 0 : split[zone.id];
    if (give > gross) return null;
    const points = zone.id === plan.beneficiary ? gross + TRANSFER_TOTAL : gross - give;
    details.push({
      id: zone.id, points, gross, give, heat: nextHeat(memory, points),
      taste: raw.taste, focus: lit ? 2 : 0, cooling: raw.cooling
    });
  }
  return details;
}

function canEncore(crowd) {
  return Object.values(crowd).filter(zone => zone.heat >= 4).length >= 2;
}

function restCrowd(crowd) {
  return Object.fromEntries(Object.entries(crowd).map(([id, zone]) => [id, {...zone, heat: restHeat(zone.heat)}]));
}

function playCrowd(crowd, act, scene, bridge) {
  const details = sections.map(zone => ({id: zone.id, ...reaction(zone, crowd[zone.id], act, scene, bridge, 0)}));
  return Object.fromEntries(details.map(detail => [detail.id, {
    heat: detail.heat, total: crowd[detail.id].total + detail.points
  }]));
}

// 从下下幕开场起穷举相同的普通唱曲/休整：原版某幕开场实际能加演，则改编同幕开场也必须能加演。
function preservesEncore(state, act, originalCrowd, adaptedCrowd) {
  const scene = program[state.scene];
  const stamina = fatigue(state.stamina, act.cost, scene.recovery);
  const hand = state.hand.filter(card => card !== state.rehearsal.card);
  const search = (index, crowdA, crowdB, currentStamina, currentHand, deck, previous) => {
    if (index >= program.length) return true;
    if (index >= 3 && canEncore(crowdA) && !canEncore(crowdB)) return false;
    const currentScene = program[index];
    const restedStamina = Math.min(maxStamina, currentStamina + 2 + currentScene.recovery);
    if (!search(index + 1, restCrowd(crowdA), restCrowd(crowdB), restedStamina, currentHand, deck, null)) return false;
    for (const id of currentHand) {
      const card = findAct(id);
      if (card.cost > currentStamina) continue;
      const bridge = transition(previous, card.style);
      const nextStamina = fatigue(currentStamina, card.cost, currentScene.recovery);
      const drawn = draw(currentHand.filter(item => item !== id), deck);
      if (!search(index + 1, playCrowd(crowdA, card, currentScene, bridge),
        playCrowd(crowdB, card, currentScene, bridge), nextStamina, drawn.hand, drawn.deck, card.style)) return false;
    }
    return true;
  };
  const postShow = draw(hand, state.deck);
  return search(state.scene + 1, originalCrowd, adaptedCrowd, stamina, postShow.hand, postShow.deck, act.style);
}

// 在待演状态下评估下一幕：枚举聚光（原灯优先）与让分（2/2、1/3、3/1），返回首个满足全部约定的改编。
export function evaluateOffer(state) {
  const plan = state.rehearsal;
  const scene = program[state.scene];
  const act = findAct(plan.card);
  const bridge = transition(state.previous, act.style);
  const base = sections.map(zone => ({id: zone.id, ...reaction(zone, state.crowd[zone.id], act, scene, bridge, 0)}));
  const helpers = helperIds(plan.beneficiary);
  const originalCrowd = Object.fromEntries(base.map(detail => [detail.id, {
    heat: detail.heat, total: state.crowd[detail.id].total + detail.points
  }]));
  for (const focus of focusChoices(plan, scene)) {
    for (const split of splitChoices(helpers)) {
      const details = adaptDetails(state, base, act, bridge, focus, plan, split);
      if (!details) continue;
      if (helpers.some(id => details.find(detail => detail.id === id).heat < plan.floors[id])) continue;
      const adaptedCrowd = Object.fromEntries(details.map(detail => [detail.id, {
        heat: detail.heat, total: state.crowd[detail.id].total + detail.points
      }]));
      if (!preservesEncore(state, act, originalCrowd, adaptedCrowd)) continue;
      return {ok: true, focus, split, bridge, details, originalCrowd, adaptedCrowd};
    }
  }
  return {ok: false};
}
