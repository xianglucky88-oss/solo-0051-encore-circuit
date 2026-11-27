import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
import {commandLabel} from '../run/partial.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map((entry, index) => {
    const item = node('li');
    if (entry.unknown) {
      item.className = 'unknown';
      item.append(node('span', `第 ${index + 1} 幕 · 缺项（${entry.id === null ? '休整或曲目未知' : '曲目未记'}）`));
      return item;
    }
    const text = `${entry.id === null ? '幕间休整' : findAct(entry.id).name}${entry.boosted ? '（加演）' : ''} · 本幕 ${entry.details.reduce((sum, zone) => sum + zone.points, 0)} 分`;
    item.append(node('span', text));
    return item;
  }));
}
