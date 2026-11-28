import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {score} from '../hall/score.mjs';
import {publicCrowd, publicHistory, publicShow, sceneLabel} from './public.mjs';

/** 每一幕（演出或休整）在投屏上停留的时间。 */
export const sceneDuration = 800;

export function newEpoch(seed, now = Date.now()) {
  const salt = globalThis.crypto?.randomUUID?.()
    ?? `${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  return `${seed}:${now}:${salt}`;
}

function totalMap(crowd) {
  return Object.fromEntries(sections.map(({id}) => [id, Number(crowd[id]?.total ?? 0)]));
}

/** 空场或导入后重建时间线：既有记录作为基线，不当作现场新演出播放。 */
export function createTimeline(state, now = Date.now(), epoch = newEpoch(state.seed, now)) {
  return {
    version:1,
    epoch,
    seed:state.seed,
    baseline:publicShow(state),
    segments:[],
    openedAt:now,
    updatedAt:now
  };
}

export function queueEnd(timeline) {
  return (timeline?.segments ?? []).reduce((end, segment) => Math.max(end, segment.startAt + segment.duration), 0);
}

/** 按提交顺序排队；后一幕等前幕播完再接播，期间控台仍可继续提交。 */
export function appendSegment(timeline, before, after, command, now = Date.now()) {
  const scene = before.scene;
  const slot = program[scene];
  if (!slot) throw new Error('巡演已落幕。');
  const entry = after.history.at(-1);
  const details = Array.isArray(entry?.details) ? entry.details : [];
  const zones = sections.map(({id}) => ({
    id,
    points:Number(details.find(zone => zone.id === id)?.points ?? 0)
  }));
  const from = Object.fromEntries(sections.map(({id}) => [id, Number(before.crowd[id]?.heat ?? 0)]));
  const endCrowd = publicCrowd(after.crowd);
  const to = Object.fromEntries(sections.map(({id}) => [id, Number(endCrowd[id].heat)]));
  const segment = {
    scene,
    name:slot.name,
    focus:slot.focus,
    label:sceneLabel(command),
    boosted:Boolean(command?.boosted),
    from,
    to,
    zones,
    points:zones.reduce((sum, zone) => sum + zone.points, 0),
    tally:score(endCrowd),
    endCrowd,
    startAt:Math.max(now, queueEnd(timeline)),
    duration:sceneDuration
  };
  return {...timeline, updatedAt:now, segments:[...timeline.segments, segment]};
}

function summary(segment) {
  return {
    scene:segment.scene,
    name:segment.name,
    focus:segment.focus,
    label:segment.label,
    boosted:segment.boosted,
    zones:segment.zones.map(zone => ({...zone})),
    points:segment.points,
    tally:{...segment.tally}
  };
}

function interpolate(from, to, progress) {
  return Object.fromEntries(sections.map(({id}) => {
    const start = Number(from?.[id] ?? 0);
    const end = Number(to?.[id] ?? 0);
    return [id, start + (end - start) * progress];
  }));
}

/**
 * 按现场时间取一帧。已播完的幕只并入记录；正在播的幕只给出匀速过渡中的
 * 热度，不公布本幕得分；尚未接播的幕不提前展示，也不会闪出最终热度。
 */
export function sampleTimeline(timeline, now = Date.now()) {
  if (!timeline || timeline.version !== 1 || !timeline.baseline) return null;
  const baseline = timeline.baseline;
  const baseCrowd = publicCrowd(baseline.crowd);
  let heat = Object.fromEntries(sections.map(({id}) => [id, baseCrowd[id].heat]));
  let totals = totalMap(baseCrowd);
  let tally = score(baseCrowd);
  const history = publicHistory(baseline.history ?? []);
  let active = null;
  let completed = 0;

  for (const segment of timeline.segments ?? []) {
    if (now >= segment.startAt + segment.duration) {
      heat = Object.fromEntries(sections.map(({id}) => [id, Number(segment.endCrowd?.[id]?.heat ?? 0)]));
      totals = totalMap(segment.endCrowd);
      tally = {...segment.tally};
      history.push(summary(segment));
      completed += 1;
      continue;
    }
    if (now >= segment.startAt) {
      const progress = Math.min(1, Math.max(0, (now - segment.startAt) / segment.duration));
      active = {
        scene:segment.scene,
        name:segment.name,
        focus:segment.focus,
        label:segment.label,
        boosted:segment.boosted,
        progress,
        heat:interpolate(segment.from, segment.to, progress),
        startAt:segment.startAt,
        endAt:segment.startAt + segment.duration
      };
      heat = active.heat;
    }
    break;
  }

  const pending = (timeline.segments ?? []).length - completed - (active ? 1 : 0);
  const announced = history.length;
  const ended = announced >= program.length;
  // 尚未接播的幕不提前露出；等待期间仍停在上一幕已兑现的画面。
  const shownScene = active?.scene
    ?? (announced ? history.at(-1).scene : Math.min(baseline.scene, program.length - 1));
  const focus = active?.focus
    ?? history.at(-1)?.focus
    ?? (ended ? program.at(-1).focus : program[Math.min(baseline.scene, program.length - 1)]?.focus)
    ?? program.at(-1).focus;
  return {
    version:1,
    epoch:timeline.epoch,
    seed:timeline.seed,
    now,
    scene:shownScene,
    name:active?.name ?? history.at(-1)?.name ?? program[shownScene]?.name ?? '落幕',
    focus,
    history,
    active,
    announced,
    pending,
    phase:active ? 'playing' : pending > 0 ? 'waiting' : ended ? 'ended' : 'idle',
    ended,
    crowd:Object.fromEntries(sections.map(({id}) => [id, {
      heat:Number(heat[id] ?? 0),
      total:Number(totals[id] ?? 0)
    }])),
    tally
  };
}
