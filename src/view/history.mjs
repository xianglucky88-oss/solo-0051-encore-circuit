import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {showHeat, groupLabel} from './format.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(entry => {
    if (entry.swap) return node('li', `换座 · ${groupLabel(entry.swap[0])} ↔ ${groupLabel(entry.swap[1])}（不换幕、不计分）`);
    const line = `${entry.id === null ? '幕间休整' : findAct(entry.id).name}${entry.boosted ? '（加演）' : ''} · 本幕 ${entry.details.reduce((sum, zone) => sum + zone.points, 0)} 分`;
    const mix = entry.details.map(zone => {
      const place = sections.find(item => item.id === zone.id).name;
      return `${place} ${zone.groups.map(group => `${group.name} ${group.points}分/${showHeat(group.heat)}热`).join('、')}`;
    }).join(' · ');
    return node('li', `${line} · ${mix}`);
  }));
}
