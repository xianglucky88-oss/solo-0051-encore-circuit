import {findAct} from '../act/find.mjs';
import {program} from '../hall/program.mjs';
import {maxStamina} from '../hall/fatigue.mjs';
import {lowestSection, normalizeFloor, restHeat, evaluateOffer} from '../hall/rehearsal.mjs';
import {draw} from '../act/hand.mjs';

// 把一次幕间休整换成专场排练：只领节目原定恢复，退热如常，衔接曲风中断（previous 置空）。
export function planRehearsal(state, command) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (state.rehearsal) throw new Error('专场排练已经安排，下一幕走完前不能再安排。');
  if (state.rehearsalUsed) throw new Error('全场只能安排一次专场排练。');
  if (state.scene + 1 >= program.length) throw new Error('没有紧接的下一幕，无法安排专场排练。');
  const plan = command.plan;
  if (!plan || typeof plan !== 'object' || typeof plan.card !== 'string' || typeof plan.relight !== 'boolean'
    || !plan.floors || typeof plan.floors !== 'object') {
    throw new Error('专场排练指令格式无效。');
  }
  if (!state.hand.includes(plan.card)) throw new Error('这首曲目当前不在手牌中。');
  findAct(plan.card);
  const beneficiary = lowestSection(state.crowd);
  if (plan.beneficiary !== undefined && plan.beneficiary !== beneficiary) {
    throw new Error('受益席必须是当前累计最低的看台。');
  }
  const helperIds = Object.keys(state.crowd).filter(id => id !== beneficiary);
  if (Object.keys(plan.floors).some(id => !helperIds.includes(id))) {
    throw new Error('演后热度底线只能约定两个帮场席。');
  }
  const floors = Object.fromEntries(helperIds.map(id => [id, normalizeFloor(plan.floors[id])]));
  const stamina = Math.min(maxStamina, state.stamina + scene.recovery);
  const details = Object.entries(state.crowd).map(([id, zone]) => ({id, points: 0, heat: restHeat(zone.heat)}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {...state.crowd[zone.id], heat: zone.heat}]));
  const rehearsal = {card: plan.card, beneficiary, relight: plan.relight, floors};
  return {
    ...state, scene: state.scene + 1, stamina, crowd, previous: null, rehearsal,
    history: [...state.history, {id: null, boosted: false, plan: rehearsal, stamina, bridge: 0, details}]
  };
}

function commitAdapted(state, offer) {
  const plan = state.rehearsal;
  const act = findAct(plan.card);
  const scene = program[state.scene];
  const stamina = requireStamina(state, act, scene);
  return {
    ...state,
    ...draw(state.hand.filter(card => card !== plan.card), state.deck),
    scene: state.scene + 1, stamina, crowd: offer.adaptedCrowd, previous: act.style,
    rehearsal: null, rehearsalUsed: true,
    history: [...state.history, {
      id: plan.card, boosted: false, adapted: {focus: offer.focus, split: offer.split, beneficiary: plan.beneficiary},
      stamina, bridge: offer.bridge, details: offer.details
    }]
  };
}

function requireStamina(state, act, scene) {
  if (act.cost > state.stamina) throw new Error('当前体力无法支持这首曲目。');
  return Math.min(maxStamina, state.stamina - act.cost + scene.recovery);
}

// 下一幕真正走完才兑现或结束安排：约定全满足则兑现，否则结束安排并按所选操作照常演出。
export function resolveRehearsal(state, command, runNormal) {
  const plan = state.rehearsal;
  if (command.id === plan.card && command.boosted === false) {
    const offer = evaluateOffer(state);
    if (offer.ok) return commitAdapted(state, offer);
    const next = runNormal();
    return {...next, rehearsal: null};
  }
  const next = runNormal();
  return {...next, rehearsal: null};
}
