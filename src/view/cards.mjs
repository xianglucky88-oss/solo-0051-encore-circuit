import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {node} from './dom.mjs';
export function drawHand(target, hand, selected, choose, disabled = false) {
  target.replaceChildren(...hand.map(id => {
    const act = findAct(id);
    const button = node('button', undefined, `card ${act.style}`);
    button.type = 'button';
    button.disabled = disabled;
    button.setAttribute('aria-pressed', String(id === selected));
    button.append(node('span', styles[act.style]), node('strong', act.name), node('small', `体力 ${act.cost} · 基础 ${act.power}`));
    button.addEventListener('click', () => choose(id));
    return button;
  }));
}
