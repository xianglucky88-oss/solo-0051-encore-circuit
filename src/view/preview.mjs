import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
export function drawPreview(target, proposal) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || '选择一首歌查看各看台的预计反应。';
    return;
  }
  const rows = proposal.last.details.map(zone => {
    const name = sections.find(item => item.id === zone.id).name;
    if (zone.closed) return `${name} 停演（热度保留 ${zone.heat}${zone.wastedFocus ? '，聚光落空' : ''}）`;
    return `${name} +${zone.points} 分`;
  });
  const result = proposal.result;
  const guarantee = result.pending ? '保底待定' : `保底 ${result.guarantee}`;
  target.replaceChildren(
    node('strong', rows.join(' · ')),
    node('p', `演后体力 ${proposal.last.stamina} · 换幕 ${proposal.last.bridge} · 实得之和 ${result.total} · ${guarantee} · 合计 ${result.points} 分`));
}
