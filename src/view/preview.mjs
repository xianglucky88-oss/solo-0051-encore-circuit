import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {showHeat} from './format.mjs';
const sign = value => `${value >= 0 ? '+' : ''}${value}`;
const place = id => sections.find(item => item.id === id)?.name ?? id;
function seatLine(group, zoneId) {
  const seat = group.home === zoneId ? '本席' : `来自${place(group.home)}`;
  return `${group.name}（${seat} · ${styles[group.favorite]}口味 · 热度 ${showHeat(group.heat)}）`;
}
function basisLine(group, zoneId) {
  return `${seatLine(group, zoneId)} 基础 ${group.power} 口味 ${sign(group.taste)} 聚光 ${sign(group.focus)} 衔接 ${sign(group.bridge)} 降温 ${sign(-group.cooling)} = ${group.points} 分`;
}
export function drawPreview(target, proposal) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || '选择一首歌查看各看台的预计反应。';
    return;
  }
  if (proposal.swap) {
    const rows = sections.map(zone => {
      const groups = proposal.crowd[zone.id].groups.map(group => seatLine(group, zone.id)).join('；');
      return `${zone.name} 均温 ${showHeat(proposal.crowd[zone.id].heat)} · 累计 ${proposal.crowd[zone.id].total} 分 · ${groups}`;
    });
    target.replaceChildren(
      node('strong', proposal.done ? '本幕换座后的去向：' : '换座后各席去向：'),
      node('p', rows.join(' — ')),
      node('p', '换座不演出、不换幕、不计分：累计分与聚光留在原席，偏好与热度随人移动。'));
    return;
  }
  const blocks = proposal.last.details.map(zone =>
    `${place(zone.id)} 本幕 +${zone.points} 分（均温 ${showHeat(zone.heat)}）· ${zone.groups.map(group => basisLine(group, zone.id)).join('；')}`);
  target.replaceChildren(node('p', blocks.join(' — ')),
    node('p', `演后体力 ${proposal.last.stamina} · 换幕 ${sign(proposal.last.bridge)} · 合计 ${proposal.result.points} 分`));
}
