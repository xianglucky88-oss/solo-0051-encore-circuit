import {findAct} from '../act/find.mjs';
import {sections} from '../hall/sections.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(({id, details, boosted, request}) => {
    const zone = request ? sections.find(item => item.id === request).name : '';
    const tag = request ? `（${zone}点唱）` : boosted ? '（加演）' : '';
    return node('li',
      `${id === null ? '幕间休整' : findAct(id).name}${tag} · 本幕 ${details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
  }));
}
