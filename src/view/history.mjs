import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(({id, details, boosted}) => node('li',
    `${id === null ? '幕间休整' : findAct(id).name}${boosted ? '（加演）' : ''} · 本幕 ${details.reduce((sum, zone) => sum + zone.points, 0)} 分`)));
}
