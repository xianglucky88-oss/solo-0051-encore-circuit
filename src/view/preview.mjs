import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {findAct} from '../act/find.mjs';
const zoneName = id => sections.find(item => item.id === id).name;
export function drawPreview(target, proposal) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || '点选一首歌查看预览，再点一首可组成双人节目。';
    return;
  }
  const last = proposal.last;
  if (!last.ids) {
    const rows = last.details.map(zone => `${zoneName(zone.id)} +${zone.points} 分`);
    target.replaceChildren(node('strong', rows.join(' · ')), node('p', `演后体力 ${last.stamina} · 换幕 ${last.bridge} · 合计 ${proposal.result.points} 分`));
    return;
  }
  const pair = last.ids.map(findAct);
  const encore = last.boosted ? 3 : 0;
  const power = pair.reduce((sum, act) => sum + act.power, 0);
  const basis = zone => `基础 ${power} · 曲风 +${zone.taste} · 聚光 +${zone.focus} · 换幕 ${last.bridge} · 加演 +${encore} · 降温 -${zone.cooling}`;
  target.replaceChildren(
    node('strong', `双人节目：${pair.map(act => act.name).join(' → ')}${last.boosted ? '（加演）' : ''}`),
    ...last.details.map(zone => node('p', `${zoneName(zone.id)} +${zone.points} 分（${basis(zone)}）`)),
    node('p', `演后体力 ${last.stamina} · 换幕 ${last.bridge} · 合计 ${proposal.result.points} 分`));
}
