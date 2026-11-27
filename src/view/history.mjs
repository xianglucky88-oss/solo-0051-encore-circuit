import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {isCopy, baseId, copyIndex} from '../act/copy.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(entry => {
    if (entry.release) return node('li', `解除约定 · 第 ${entry.scene + 1} 幕起约定不再约束`);
    const label = entry.id === null ? '幕间休整'
      : isCopy(entry.id) ? `${findAct(baseId(entry.id)).name}（谱${copyIndex(entry.id) === 1 ? '一' : '二'}）`
      : findAct(entry.id).name;
    const keyNote = entry.sungKey ? ` · ${styles[entry.sungKey]}调` : '';
    return node('li',
      `${label}${entry.boosted ? '（加演）' : ''}${keyNote} · 本幕 ${entry.details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
  }));
}
