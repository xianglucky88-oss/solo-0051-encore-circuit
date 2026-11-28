import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {score} from '../hall/score.mjs';
import {findAct} from '../act/find.mjs';

/** 投屏只接收看台可见的场况：热度、累计分和已兑现的幕。 */
export function publicCrowd(crowd) {
  return Object.fromEntries(sections.map(({id}) => [id, {
    heat:Number(crowd?.[id]?.heat ?? 0),
    total:Number(crowd?.[id]?.total ?? 0)
  }]));
}

export function sceneLabel(command) {
  if (!command) return '幕间休整';
  if (typeof command.label === 'string') return command.label;
  if (command.id === null || command.id === undefined) return '幕间休整';
  const act = findAct(command.id);
  return `${act.name}${command.boosted ? '（加演）' : ''}`;
}

function tallyOf(totals) {
  return score(Object.fromEntries(sections.map(({id}) => [id, {heat:0, total:totals[id]}])));
}

/** 把已经兑现的幕整理成公开记录，附带逐区累计与当时的总分。 */
export function publicHistory(history) {
  const running = Object.fromEntries(sections.map(({id}) => [id, 0]));
  return (history || []).slice(0, program.length).map((entry, index) => {
    const source = Array.isArray(entry?.zones) ? entry.zones : Array.isArray(entry?.details) ? entry.details : [];
    const zones = sections.map(({id}) => ({
      id,
      points:Number(source.find(zone => zone.id === id)?.points ?? 0)
    }));
    for (const zone of zones) running[zone.id] += Number.isFinite(zone.points) ? zone.points : 0;
    return {
      scene:index,
      name:program[index]?.name ?? '',
      focus:program[index]?.focus ?? null,
      label:sceneLabel(entry),
      boosted:Boolean(entry?.boosted),
      zones,
      points:zones.reduce((sum, zone) => sum + zone.points, 0),
      totals:{...running},
      tally:tallyOf(running)
    };
  });
}

/** 权威快照不含手牌、待抽牌、试选或失败信息。 */
export function publicShow(state) {
  return {
    version:1,
    seed:state.seed,
    scene:state.scene,
    ended:state.scene >= program.length,
    crowd:publicCrowd(state.crowd),
    history:publicHistory(state.history),
    tally:score(state.crowd)
  };
}
