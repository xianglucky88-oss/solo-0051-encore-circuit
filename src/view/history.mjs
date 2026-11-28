import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(({id, details, boosted, swapped, anchor}) => {
    const label = id === null ? '幕间休整' : `${findAct(id).name}${swapped ? ` 替演${anchor ? ` ↔ ${findAct(anchor).name}` : ''}` : ''}`;
    return node('li', `${label}${boosted ? '（加演）' : ''} · 本幕 ${details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
  }));
}
