import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {encoreOutlook, outlookText} from '../hall/rhythm.mjs';
export function drawPreview(target, proposal, state) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || '选择一首歌查看各看台的预计反应。';
    return;
  }
  const rows = proposal.last.details.map(zone => `${sections.find(item => item.id === zone.id).name} +${zone.points} 分`);
  target.replaceChildren(
    node('strong', rows.join(' · ')),
    node('p', `演后体力 ${proposal.last.stamina} · 换幕 ${proposal.last.bridge} · 合计 ${proposal.result.points} 分`),
    node('p', `节拍实演前景：${outlookText[encoreOutlook(state)]}`));
}
