import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history, onReview = null) {
  target.replaceChildren(...history.map((entry, index) => {
    const item = node('li',
      `${entry.id === null ? '幕间休整' : findAct(entry.id).name}${entry.boosted ? '（加演）' : ''} · 本幕 ${entry.details.reduce((sum, zone) => sum + zone.points, 0)} 分${entry.change ? ' · 含换景走位' : ''}`);
    if (entry.change && onReview) {
      const button = node('button', '复盘走位');
      button.type = 'button';
      button.addEventListener('click', () => onReview(index));
      item.append(button);
    }
    return item;
  }));
}
