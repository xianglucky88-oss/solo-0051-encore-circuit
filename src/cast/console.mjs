import {createTimeline, appendSegment, sampleTimeline} from './timeline.mjs';
import {createCastChannel} from './channel.mjs';
import {sections} from '../hall/sections.mjs';
import {loadScenery} from './scenery.mjs';

const restoreKey = 'encore-circuit.cast.restore.v1';

function completedScene(timeline, state) {
  if (timeline?.version !== 1 || timeline.seed !== state.seed) return false;
  if (!timeline.baseline || !Array.isArray(timeline.segments)) return false;
  if (timeline.baseline.scene + timeline.segments.length !== state.scene) return false;
  const totals = Object.fromEntries(sections.map(({id}) => [id, Number(timeline.baseline.crowd?.[id]?.total ?? 0)]));
  for (const [index, segment] of timeline.segments.entries()) {
    if (segment.scene !== timeline.baseline.scene + index) return false;
    for (const zone of segment.zones) totals[zone.id] += Number(zone.points ?? 0);
  }
  return sections.every(({id}) => totals[id] === Number(state.crowd[id]?.total ?? 0));
}

function digest(state) {
  return JSON.stringify(state.history.map(({id, boosted}) => ({id, boosted})));
}

function restore(state) {
  try {
    const saved = JSON.parse(localStorage.getItem(restoreKey));
    if (!saved || saved.digest !== digest(state)) return null;
    return completedScene(saved.timeline, state) ? saved.timeline : null;
  } catch { return null; }
}

function persist(timeline, state) {
  try { localStorage.setItem(restoreKey, JSON.stringify({digest:digest(state), timeline})); }
  catch { /* 刷新后回落到当前状态即可。 */ }
}

/**
 * 控台里的投屏会话。时间线按提交顺序累积；控台遮断或投屏重开都只是
 * 重发同一条时间线，演出与战报不依赖任何投屏状态。
 */
export function createConsoleCast(state, now = Date.now()) {
  const channel = createCastChannel();
  let current = state;
  let timeline = restore(state) || createTimeline(state, now);
  let stage = loadScenery();
  const publish = () => {
    try { persist(timeline, current); } catch { /* 存档失败不影响投屏。 */ }
    try { channel.send(timeline, stage); } catch { /* 投屏出错不能阻断控台。 */ }
  };
  channel.respond(() => publish());
  publish();
  return {
    frame: (at = Date.now()) => {
      try { return sampleTimeline(timeline, at); } catch { return null; }
    },
    timeline: () => timeline,
    connected: channel.connected,
    /** 新场与战报导入都换一条时间线，旧灯光与排队立即作废。 */
    reset(next, at = Date.now()) {
      current = next;
      try { timeline = createTimeline(next, at); } catch { return; }
      publish();
    },
    commit(before, after, command, at = Date.now()) {
      current = after;
      try { timeline = appendSegment(timeline, before, after, command, at); }
      catch { return; }
      publish();
    },
    setStage(next) {
      stage = next;
      try { channel.send(timeline, stage); } catch { /* 摆位广播失败不影响演出。 */ }
    },
    republish: publish,
    shutdown: channel.shutdown,
    close: channel.close
  };
}
