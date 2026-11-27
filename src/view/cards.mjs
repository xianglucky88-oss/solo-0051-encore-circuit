import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {node} from './dom.mjs';
export function drawHand(target, hand, selected, choose) {
  target.replaceChildren(...hand.map(id => {
    const act = findAct(id);
    const button = node('button', undefined, `card ${act.style}`);
    button.type = 'button';
    const order = selected.indexOf(id);
    button.setAttribute('aria-pressed', String(order !== -1));
    button.append(node('span', styles[act.style]), node('strong', act.name), node('small', `体力 ${act.cost} · 基础 ${act.power}`));
    if (order !== -1) button.append(node('em', `第 ${order + 1} 首`, 'badge'));
    button.addEventListener('click', () => choose(id));
    return button;
  }));
}
