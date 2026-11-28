import {findAct} from '../act/find.mjs';
import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
const zoneName = id => sections.find(zone => zone.id === id).name;
export function drawHistory(target, history) {
  target.replaceChildren(...history.map(({id, details, boosted, plan, adapted}) => {
    let title;
    if (plan) title = `专场排练安排（《${findAct(plan.card).name}》→ ${zoneName(plan.beneficiary)}）`;
    else if (adapted) title = `专场兑现《${findAct(id).name}》`;
    else title = id === null ? '幕间休整' : findAct(id).name;
    if (boosted) title += '（加演）';
    return node('li', `${title} · 本幕 ${details.reduce((sum, zone) => sum + zone.points, 0)} 分`);
  }));
}
