import {findAct} from '../act/find.mjs';
import {sections} from '../hall/sections.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(({id, details, boosted, guarantee}) => {
    const name = id === null ? '幕间休整' : findAct(id).name;
    const boost = boosted ? '（加演）' : '';
    const pledge = guarantee
      ? `（${sections.find(zone => zone.id === guarantee.section).name}押 ${guarantee.stake} 分救场${guarantee.target === null ? '' : ` · 目标 ${guarantee.target} 分`}）`
      : '';
    const points = details.reduce((sum, zone) => sum + zone.points, 0);
    return node('li', `${name}${boost}${pledge} · 本幕 ${points} 分`);
  }));
}
