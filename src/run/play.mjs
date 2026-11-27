import {findAct} from '../act/find.mjs';
import {draw} from '../act/hand.mjs';
import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {transition} from '../hall/transition.mjs';
import {fatigue} from '../hall/fatigue.mjs';
import {reaction} from '../hall/reaction.mjs';
import {encoreBonus} from '../hall/encore.mjs';
import {stakeFor} from '../hall/guarantee.mjs';

export function play(state, id, boosted = false, guarantee = null) {
  const scene = program[state.scene];
  if (!scene) throw new Error('巡演已落幕。');
  if (!state.hand.includes(id)) throw new Error('这首曲目当前不在手牌中。');
  if (boosted && state.usedEncore) throw new Error('本场返场机会已经使用。');
  const act = findAct(id);
  const short = Math.max(0, act.cost - state.stamina);
  if (short > 0 && !guarantee) throw new Error('当前体力无法支持这首曲目。');
  if (short === 0 && guarantee) throw new Error('体力足够时无需担保。');
  let stake = 0;
  let section = null;
  if (guarantee) {
    if (state.usedRescue) throw new Error('本场已经成功救场，无法再次担保。');
    if (!sections.some(item => item.id === guarantee.section)) throw new Error('担保席位无效。');
    section = guarantee.section;
    stake = stakeFor(state.stamina, act.cost);
    if (guarantee.stake !== undefined && guarantee.stake !== null && guarantee.stake !== stake) {
      throw new Error('担保押分与当时条件不符。');
    }
    if (state.crowd[section].total < stake) {
      throw new Error(`${sections.find(item => item.id === section).name}开唱前实得 ${state.crowd[section].total} 分，不足以押 ${stake} 分。`);
    }
  }
  const stamina = fatigue(state.stamina + short, act.cost, scene.recovery);
  const encore = encoreBonus(state.scene, state.crowd, boosted);
  const bridge = transition(state.previous, act.style);
  const details = sections.map(zone => ({id:zone.id, ...reaction(zone, state.crowd[zone.id], act, scene, bridge, encore)}));
  const crowd = Object.fromEntries(details.map(zone => [zone.id, {
    heat:zone.heat,
    total:state.crowd[zone.id].total + zone.points,
    stake:(state.crowd[zone.id].stake ?? 0) + (zone.id === section ? stake : 0)
  }]));
  return {...state, ...draw(state.hand.filter(card => card !== id), state.deck),
    scene:state.scene + 1, stamina, crowd, previous:act.style,
    usedEncore:state.usedEncore || boosted, usedRescue:state.usedRescue || Boolean(guarantee),
    history:[...state.history, {id, boosted, stamina, bridge, details,
      guarantee:guarantee ? {section, target:guarantee.target ?? null, stake} : null}]};
}
