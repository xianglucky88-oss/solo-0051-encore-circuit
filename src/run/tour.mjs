import {readSeed} from '../act/seed.mjs';
import {shuffle} from '../act/shuffle.mjs';
import {draw} from '../act/hand.mjs';
import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {initialCrowd} from '../hall/sections.mjs';
import {program} from '../hall/program.mjs';
import {relayPlan, relayCanFinish} from '../hall/relay.mjs';

// 按自己的场号洗牌，过滤掉首站已唱曲目，其余牌保持相对顺序后重新发牌。
export function openShow(seed, excluded = [], previous = null) {
  const deck = shuffle(seed).filter(id => !excluded.includes(id));
  const dealt = draw([], deck);
  return {seed, scene:0, hand:dealt.hand, deck:dealt.deck, stamina:6, crowd:initialCrowd(),
    previous, usedEncore:false, history:[]};
}

export function startTour(firstSeed, secondSeed) {
  const seeds = [readSeed(firstSeed), readSeed(secondSeed)];
  return {...openShow(seeds[0]), mode:'tour',
    tour:{seeds, station:0, sung:[], results:[], relay:null, log:[]}};
}

export function isTour(state) {
  return state.mode === 'tour';
}

export function pendingRelay(state) {
  return isTour(state) && state.tour.station === 1 && Boolean(state.tour.relay) && !state.tour.relay.complete;
}

// 首站选曲：把这一首当作末曲，核对次站用它自己的场号、手牌、实际补牌和体力能否兑现接力。
export function assertStationOneHandoff(state, act) {
  const sung = [...state.tour.sung, act.id];
  const required = relayPlan(act.style);
  const station = openShow(state.tour.seeds[1], sung);
  if (!relayCanFinish({scene:0, hand:station.hand, deck:station.deck,
    stamina:station.stamina, progress:0}, required)) {
    throw new Error(`《${act.name}》唱完后，次站无法用手牌、实际补牌和体力在前四幕内完成三幕接力。`);
  }
}

// 次站接力未完成时，只接受按原循环衔接、拿得到衔接分的实唱。
export function assertRelayStyle(state, act) {
  if (!pendingRelay(state)) return;
  const relay = state.tour.relay;
  if (state.scene >= 4) throw new Error('接力须在前四幕内完成，已经错过后无法再接上首站末曲。');
  const expected = relay.required[relay.progress];
  if (act.style !== expected) {
    throw new Error(`接力未完成：第 ${relay.progress + 1} 棒须为${styles[expected]}，当前曲目是${styles[act.style]}。`);
  }
  if (relay.progress === 0 && state.previous !== relay.from) {
    throw new Error('接力未完成：首棒必须从首站末曲按原循环衔接并拿到衔接分。');
  }
}

// 这一棒唱完后，剩余手牌、实际补牌和体力是否还撑得起接力。
export function assertRelayFeasible(state, act, resources) {
  if (!pendingRelay(state)) return;
  const relay = state.tour.relay;
  const progress = relay.progress + 1;
  if (progress < relay.required.length && !relayCanFinish({scene:state.scene + 1,
    hand:resources.hand, deck:resources.deck, stamina:resources.stamina, progress}, relay.required)) {
    throw new Error(`《${act.name}》唱完后，剩余手牌、实际补牌或体力不足以在第四幕前完成接力。`);
  }
}

// 次站接力未完成时，只接受仍能兑现交接的休整；接力一旦开始必须连续实唱。
export function assertStationTwoRest(state, stamina) {
  if (!pendingRelay(state)) return;
  if (state.tour.relay.progress > 0) throw new Error('接力已经开始，三幕必须连续实唱，不能休整。');
  if (!relayCanFinish({scene:state.scene + 1, hand:state.hand, deck:state.deck,
    stamina, progress:0}, state.tour.relay.required)) {
    throw new Error('此时休整会错过前四幕接力，无法再完成三幕连续实唱。');
  }
}

// 首站六幕结束，按首站末曲把交棒交给次站，并留存首站成绩。
function advanceStation(state) {
  const last = state.tour.sung.at(-1);
  const from = last ? findAct(last).style : null;
  const relay = from ? {from, required:relayPlan(from), progress:0, complete:false} : null;
  const result = {index:0, seed:state.seed, crowd:state.crowd, history:state.history};
  return {...state, ...openShow(state.tour.seeds[1], state.tour.sung, from), mode:'tour',
    tour:{...state.tour, station:1, results:[...state.tour.results, result], relay}};
}

// 归约一次合格动作后的巡演账目：记录指令、首站唱曲、推进接力、交站与落幕。
export function afterAction(before, after, command) {
  if (!isTour(before)) return after;
  let tour = {...before.tour, log:[...before.tour.log, command]};
  if (command.id !== null && tour.station === 0) tour = {...tour, sung:[...tour.sung, command.id]};
  if (command.id !== null && pendingRelay(before)) {
    const progress = tour.relay.progress + 1;
    tour = {...tour, relay:{...tour.relay, progress, complete:progress >= tour.relay.required.length}};
  }
  const next = {...after, tour};
  if (tour.station === 0 && after.scene === program.length) return advanceStation(next);
  if (tour.station === 1 && after.scene === program.length) {
    const result = {index:1, seed:next.seed, crowd:next.crowd, history:next.history};
    return {...next, tour:{...next.tour, results:[...next.tour.results, result]}};
  }
  return next;
}
