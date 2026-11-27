import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(entry => node('li', label(entry))));
}
function label(entry) {
  const {id, boosted, long, cut, segment, reSing, skipped, details} = entry;
  const points = details.reduce((sum, zone) => sum + zone.points, 0);
  if (cut) return '长曲截短 · 本曲弃置并补牌';
  if (skipped) return '截短空过 · 本幕未演出';
  const name = id === null ? '幕间休整' : findAct(id).name;
  const marks = [boosted && '加演', long && '长曲首段', segment === '尾段' && '长曲尾段', reSing && '截短改唱'].filter(Boolean).join('·');
  const spend = long || segment === '尾段' ? ` · 体力 ${entry.cost} · 强度 ${entry.power}` : '';
  return `${name}${marks ? `（${marks}）` : ''}${spend} · 本幕 ${points} 分`;
}
