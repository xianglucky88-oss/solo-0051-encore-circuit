import {findAct} from '../act/find.mjs';
import {isCopy, baseId, copyHistory, legalKeys} from '../act/copy.mjs';

const programLength = 6;

function normalizeRange(range) {
  if (!range || !Number.isInteger(range.from) || !Number.isInteger(range.to)) throw new Error('约定的幕次范围无效。');
  const from = range.from;
  const to = range.to;
  if (from < 0 || to >= programLength || from > to) throw new Error('约定的幕次范围必须落在六幕之内。');
  return {from, to};
}

// 校验两份谱能合在一场并都能唱：安排两个不同幕次，且第二份的调式在当时合法。
export function feasiblePlan(state, ranges, keys) {
  if (!state.setup) throw new Error('还没有排定双谱。');
  const act = findAct(state.setup.actId);
  const first = normalizeRange(ranges[0]);
  const second = normalizeRange(ranges[1]);
  if (!Array.isArray(keys) || keys.length === 0) throw new Error('第二次至少要约定一个可接受的调式。');
  for (const key of keys) {
    if (!['beat', 'lyric', 'craft'].includes(key)) throw new Error('约定了不存在的调式。');
  }
  const uniqueKeys = [...new Set(keys)];
  for (let firstScene = first.from; firstScene <= first.to; firstScene++) {
    if (firstScene < state.scene) continue;
    for (let secondScene = second.from; secondScene <= second.to; secondScene++) {
      if (secondScene <= firstScene || secondScene < state.scene) continue;
      const previous = secondScene > firstScene + 1 ? null : act.style;
      const legal = legalKeys(act.style, previous);
      if (uniqueKeys.some(key => legal.includes(key))) {
        return {firstScene, secondScene, key: uniqueKeys.find(key => legal.includes(key))};
      }
    }
  }
  return null;
}

// 排演时约定两份谱各自能登台的幕次范围，并选定第二次可接受的调式。
export function confirmPact(state, ranges, keys) {
  if (!state.setup) throw new Error('先在开场排定双谱，再确认约定。');
  if (state.pact && !state.pact.released) throw new Error('已有约定在生效，先解除后才能改约。');
  if (copyHistory(state.history, state.setup.actId).length > 0) throw new Error('已有谱份登台后不能再确认约定。');
  const plan = feasiblePlan(state, ranges, keys);
  if (!plan) throw new Error('找不到两份谱合在一场并都能唱的排法，不能确认约定。');
  const pact = {
    actId: state.setup.actId,
    ranges: [normalizeRange(ranges[0]), normalizeRange(ranges[1])],
    keys: [...new Set(keys)],
    plan
  };
  return {...state, pact};
}

export function pactActive(state) {
  return Boolean(state.pact && !state.pact.released);
}

function pendingCopies(state) {
  if (!state.setup) return 0;
  return 2 - copyHistory(state.history, state.setup.actId).length;
}

// 当前状态下，剩余未唱的谱份是否还能在约定范围内找到不同幕次、且第二调式合法。
function remainingPlan(state, pact, sungCount) {
  const act = findAct(pact.actId);
  const scenesFrom = index => Array.from({length: programLength}, (_, scene) => scene)
    .filter(scene => scene >= state.scene && scene >= pact.ranges[index].from && scene <= pact.ranges[index].to);
  if (sungCount === 0) {
    for (const firstScene of scenesFrom(0)) {
      for (const secondScene of scenesFrom(1)) {
        if (secondScene <= firstScene) continue;
        const previous = secondScene > firstScene + 1 ? null : act.style;
        if (pact.keys.some(key => legalKeys(act.style, previous).includes(key))) {
          return {firstScene, secondScene};
        }
      }
    }
    return null;
  }
  // 已唱一份：只需第二份在范围内还有一个幕次，且至少一个约定调式在该承接下合法。
  for (const secondScene of scenesFrom(1)) {
    const previous = state.previous;
    if (pact.keys.some(key => legalKeys(act.style, previous).includes(key))) {
      return {secondScene};
    }
  }
  return null;
}

// 幕次范围是否还容得下剩余的谱份（每份需要一个不同的幕次，第二调式仍须合法）。
export function assertFulfillable(state) {
  if (!pactActive(state)) return;
  const pact = state.pact;
  const sungCount = copyHistory(state.history, pact.actId).length;
  if (sungCount >= 2) return;
  if (!remainingPlan(state, pact, sungCount)) {
    throw new Error('这步之后约定无法履行，请先明确解除约定。');
  }
}

// 登台前的约定校验：幕次范围、第二次调式，且未解除。
export function assertPactAction(state, token, scene, sungKey) {
  if (!isCopy(token) || !pactActive(state)) return;
  const pact = state.pact;
  if (baseId(token) !== pact.actId) return;
  const sung = copyHistory(state.history, pact.actId);
  const slot = sung.length === 0 ? 0 : 1;
  const range = pact.ranges[slot];
  if (scene < range.from || scene > range.to) {
    throw new Error(`这份谱约定只能在第 ${range.from + 1} 至 ${range.to + 1} 幕登台，请先解除约定。`);
  }
  if (slot === 1 && !pact.keys.includes(sungKey)) {
    throw new Error('这个调式不在第二次约定的调式内，请先解除约定。');
  }
}

export function releasePact(state) {
  if (!state.pact) throw new Error('当前没有生效的约定。');
  if (state.pact.released) throw new Error('约定已经解除。');
  const pact = {...state.pact, released: true, releasedScene: state.scene};
  return {
    ...state,
    pact,
    history: [...state.history, {release: true, scene: state.scene}]
  };
}

// 战报复原：每份谱的实唱调、约定与履行状态。
export function pactReport(state) {
  if (!state.setup) return null;
  const act = findAct(state.setup.actId);
  const sung = copyHistory(state.history, state.setup.actId);
  const copies = [1, 2].map(index => {
    const entry = sung.find(item => item.id.endsWith(`#${index}`));
    return {
      copy: index,
      status: entry ? 'fulfilled' : (state.pact?.released ? 'released' : 'pending'),
      sungKey: entry ? entry.sungKey : null,
      originalKey: act.style
    };
  });
  const pact = state.pact ? {
    ranges: state.pact.ranges,
    keys: state.pact.keys,
    plan: state.pact.plan,
    status: state.pact.released ? 'released' : (pendingCopies(state) === 0 ? 'fulfilled' : 'active')
  } : null;
  return {actId: state.setup.actId, pact, copies};
}
