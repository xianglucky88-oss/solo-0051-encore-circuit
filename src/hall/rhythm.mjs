import {sections} from './sections.mjs';

// 节拍实演的固定时间轴：应援共 400 毫秒，三个看台各有一个可见拍点。
export const RHYTHM_DURATION = 400;
export const RHYTHM_WINDOW = 60;
export const RHYTHM_POINTS = 8;
export const rhythmBeats = [
  {zone:'ring', at:100}, {zone:'loft', at:180}, {zone:'floor', at:300}
];
// 键盘按键与看台拍点的对应关系。
export const rhythmKeys = {j:'ring', k:'loft', l:'floor'};

export function isValidPress(value) {
  return Array.isArray(value) && value.length === 2
    && typeof value[0] === 'string' && rhythmBeats.some(beat => beat.zone === value[0])
    && Number.isInteger(value[1]) && value[1] >= 0 && value[1] <= RHYTHM_DURATION;
}

function normalize(presses) {
  return presses.map((press, index) =>
    Array.isArray(press) ? {zone:press[0], time:press[1], index} : {zone:press.zone, time:press.time, index});
}

// 判定规则（清楚且可重复）：
// 1. 一次按键只能认给本看台的拍点，且 |按键时间 - 拍点时间| <= 60ms 才可能命中；
// 2. 一个拍点至多认一次：同看台有多笔有效按键时，取离拍点最近的一笔，距离相同取较早者，再相同取先录入者；
// 3. 落选按键记为未命中，仍然只消耗一次，不会再占用其他拍点；
// 4. 不同看台的按键互不争用，只要落在各自窗口内都照认。
export function judgeRhythm(presses) {
  const list = normalize(presses);
  const hits = {};
  const verdict = list.map(press => ({...press, hit:false}));
  for (const beat of rhythmBeats) {
    const candidates = list
      .map((press, slot) => ({press, slot, distance:Math.abs(press.time - beat.at)}))
      .filter(item => item.press.zone === beat.zone && item.distance <= RHYTHM_WINDOW)
      .sort((a, b) => a.distance - b.distance || a.press.time - b.press.time || a.slot - b.slot);
    if (!candidates.length) { hits[beat.zone] = null; continue; }
    const winner = candidates[0];
    hits[beat.zone] = winner.press.time;
    verdict[winner.slot].hit = true;
  }
  return {hits, verdict};
}

// 命中看台各得 8 分并纳入累计；三区统一按原退热（热度 -2）与得分升温（ceil(得分/2)）规则更新。
export function applyRhythm(crowd, hits) {
  const rhythm = sections.map(zone => {
    const memory = crowd[zone.id];
    const points = hits[zone.id] === null || hits[zone.id] === undefined ? 0 : RHYTHM_POINTS;
    const heat = Math.min(12, Math.max(0, memory.heat - 2) + Math.ceil(points / 2));
    return {id:zone.id, points, heat};
  });
  const next = Object.fromEntries(rhythm.map(item =>
    [item.id, {heat:item.heat, total:crowd[item.id].total + item.points}]));
  return {crowd:next, rhythm};
}

export function heatAfterHit(heat) {
  return Math.min(12, Math.max(0, heat - 2) + Math.ceil(RHYTHM_POINTS / 2));
}

export function encoreReady(crowd) {
  return sections.filter(zone => crowd[zone.id].heat >= 4).length >= 2;
}

// 开唱前的加演前景：必定可用 / 要看击拍表现 / 本幕无法加演。
export function encoreOutlook(state) {
  if (state.scene < 3 || state.usedEncore) return 'unavailable';
  if (encoreReady(state.crowd)) return 'guaranteed';
  const possible = sections.filter(zone => heatAfterHit(state.crowd[zone.id].heat) >= 4).length;
  return possible >= 2 ? 'performance' : 'unavailable';
}

export const outlookText = {
  guaranteed:'加演必定可用：当前已有两个看台热度达到 4 点。',
  performance:'加演要看击拍表现：命中看台的热度都会升到 4 点，击拍命中两个看台即可申请加演。',
  unavailable:'本幕无法加演：第四幕才开启，且全场只能使用一次。'
};
