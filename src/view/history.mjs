import {findAct} from '../act/find.mjs';
import {sections} from '../hall/sections.mjs';
import {node} from './dom.mjs';
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(({id, details, boosted}) => {
    const zones = details.map(detail => {
      const name = sections.find(zone => zone.id === detail.id).name;
      if (detail.closed) return `${name}停演`;
      if (id === null) return `${name}休整`;
      return `${name}${detail.points}分`; // 实演得零分也如实记作 0 分，与停演/休整区分
    });
    return node('li',
      `${id === null ? '幕间休整' : findAct(id).name}${boosted ? '（加演）' : ''} · ${zones.join('、')}`);
  }));
}
