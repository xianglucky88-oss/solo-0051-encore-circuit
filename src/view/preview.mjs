import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
const zoneName = id => sections.find(item => item.id === id).name;
function adaptedLines(last) {
  const focus = sections.find(zone => last.details.some(detail => detail.id === zone.id && detail.focus === 2));
  const lines = [`专场改编 · 实际照灯：${focus ? zoneName(focus.id) : '无'}`];
  for (const detail of last.details) {
    const tag = detail.give ? `帮场让出 ${detail.give} 分` : '受益席让入 4 分';
    lines.push(`${zoneName(detail.id)}：毛分 ${detail.gross} → 实得 ${detail.points}，演后热度 ${detail.heat}（${tag}）`);
  }
  return lines;
}
export function drawPreview(target, proposal) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || '选择一首歌查看各看台的预计反应。';
    return;
  }
  const {last} = proposal;
  if (last.adapted) {
    target.replaceChildren(...adaptedLines(last).map(line => node('p', line)),
      node('p', `演后体力 ${last.stamina} · 换幕 ${last.bridge} · 合计 ${proposal.result.points} 分`));
    return;
  }
  const rows = last.details.map(zone => `${zoneName(zone.id)} +${zone.points} 分`);
  target.replaceChildren(node('strong', rows.join(' · ')), node('p', `演后体力 ${last.stamina} · 换幕 ${last.bridge} · 合计 ${proposal.result.points} 分`));
}
