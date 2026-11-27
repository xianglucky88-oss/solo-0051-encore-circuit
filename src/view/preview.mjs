import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {findAct} from '../act/find.mjs';
const zoneName = id => sections.find(item => item.id === id).name;
const rows = details => details.map(zone => `${zoneName(zone.id)} +${zone.points} 分`).join(' · ');
export function drawPreview(target, proposal, state) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || hint(state);
    return;
  }
  const last = proposal.last;
  if (last.long) {
    const act = findAct(last.id);
    const finish = proposal.finish;
    target.replaceChildren(
      node('strong', `长曲《${act.name}》连演第 ${state.scene + 1}–${state.scene + 2} 幕，两段各占一幕`),
      node('p', `首段：付体力 ${last.cost} · 强度 ${last.power} · ${rows(last.details)} · 演后体力 ${last.stamina}`),
      node('p', finish
        ? `尾段（续唱，无换幕奖罚）：付体力 ${finish.last.cost} · 强度 ${finish.last.power} · ${rows(finish.last.details)} · 演后体力 ${finish.last.stamina} · 完演合计 ${finish.result.points} 分`
        : '尾段暂时无法预演。'),
      node('p', '截短代价：首段费用与实绩保留，本曲弃置补牌；尾幕只能改唱开场已在手的其他曲目且本幕不恢复体力，否则空过（不恢复也不计分）。'));
    return;
  }
  if (last.segment === '尾段') {
    target.replaceChildren(
      node('strong', `续唱尾段《${findAct(last.id).name}》：${rows(last.details)}`),
      node('p', `付体力 ${last.cost} · 强度 ${last.power} · 续唱无换幕奖罚 · 演后体力 ${last.stamina} · 合计 ${proposal.result.points} 分`),
      node('p', '也可截短：首段费用与实绩保留，本曲弃置补牌；本幕只能改唱已在手的其他曲目且不恢复体力，否则空过。'));
    return;
  }
  if (last.reSing) {
    target.replaceChildren(
      node('strong', `截短改唱《${findAct(last.id).name}》：${rows(last.details)}`),
      node('p', `本幕不恢复体力 · 演后体力 ${last.stamina} · 换幕 ${last.bridge} · 合计 ${proposal.result.points} 分`));
    return;
  }
  target.replaceChildren(node('strong', rows(last.details)),
    node('p', `演后体力 ${last.stamina} · 换幕 ${last.bridge} · 合计 ${proposal.result.points} 分`));
}
function hint(state) {
  if (state?.pending) return '长曲尾幕：完演本曲，或截短后改唱已在手的其他曲目。';
  if (state?.truncated) return '本幕已截短：选择开场已在手的曲目改唱（不恢复体力），或空过。';
  return '选择一首歌查看各看台的预计反应。';
}
