import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(entry => {
    if (!entry.versions) return node('li', `幕间休整 · 本幕 ${entry.details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
    const points = entry.details.reduce((sum, zone) => sum + zone.points, 0);
    if (entry.versions.length === 1) {
      return node('li', `${findAct(entry.id).name}${entry.boosted ? '（加演）' : ''} · 本幕 ${points} 分`);
    }
    const names = entry.versions.map((version, index) =>
      `第${index + 1}版《${findAct(version.id).name}》${version.boosted ? '（加演）' : ''}`).join('，');
    const item = node('li');
    item.append(node('span', `${names} → 采用第${entry.take}版《${findAct(entry.id).name}》 · 本幕 ${points} 分`));
    if (entry.reason) item.append(node('small', entry.reason));
    return item;
  }));
}
