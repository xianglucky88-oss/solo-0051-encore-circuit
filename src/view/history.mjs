import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(entry => {
    const base = entry.id === null ? '幕间休整' : findAct(entry.id).name;
    const hits = entry.live ? entry.live.rhythm.filter(item => item.points > 0).length : 0;
    const tag = entry.live ? `（节拍实演 · 命中 ${hits} 区${entry.boosted ? ' · 加演' : ''}）`
      : entry.boosted ? '（加演）' : '';
    return node('li', `${base}${tag} · 本幕 ${entry.details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
  }));
}
