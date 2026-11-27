import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(entry => {
    if (entry.ids) {
      const text = `双人节目 ${entry.ids.map(id => findAct(id).name).join(' → ')}${entry.boosted ? '（加演）' : ''}`;
      return node('li', `${text} · 本幕 ${entry.details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
    }
    return node('li',
      `${entry.id === null ? '幕间休整' : findAct(entry.id).name}${entry.boosted ? '（加演）' : ''} · 本幕 ${entry.details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
  }));
}
