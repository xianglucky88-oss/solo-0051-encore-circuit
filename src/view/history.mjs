import {findAct} from '../act/find.mjs';
import {sections} from '../hall/sections.mjs';
import {node} from './dom.mjs';
const zoneName = id => sections.find(zone => zone.id === id)?.name;
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(({id, details, boosted, light, fulfilled}) => {
    const base = id === null ? '幕间休整' : findAct(id).name;
    const extras = [boosted ? '加演' : '', light ? `合约灯照${zoneName(light)}${fulfilled ? '·已兑现' : '·未达凭据'}` : '']
      .filter(Boolean).join('，');
    return node('li', `${base}${extras ? `（${extras}）` : ''} · 本幕 ${details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
  }));
}
