import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
export function drawPreview(target, proposal) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || '选择一首歌查看各看台的预计反应。';
    return;
  }
  if (!proposal.last) {
    target.textContent = '选择一首歌查看各看台的预计反应。';
    return;
  }
  const rows = proposal.last.details.map(zone => `${sections.find(item => item.id === zone.id).name} +${zone.points} 分`);
  const lines = [node('strong', rows.join(' · '))];
  if (proposal.pending) {
    lines.push(node('p', `实唱后体力 ${proposal.last.stamina} · 换幕 ${proposal.last.bridge} · 定稿才入账 · 已入账 ${proposal.result.points} 分`));
  } else {
    lines.push(node('p', `定稿后体力 ${proposal.last.stamina} · 换幕 ${proposal.last.bridge} · 合计 ${proposal.result.points} 分`));
    if (proposal.last.versions?.length > 1) lines.push(node('p', `采用第${proposal.last.take}版 · ${proposal.last.reason}`));
  }
  target.replaceChildren(...lines);
}
