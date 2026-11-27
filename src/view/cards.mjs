import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {isCopy, baseId, copyIndex} from '../act/copy.mjs';
import {node} from './dom.mjs';
export function drawHand(target, hand, selected, choose) {
  target.replaceChildren(...hand.map(token => {
    const act = findAct(baseId(token));
    const copy = isCopy(token);
    const button = node('button', undefined, `card ${act.style}`);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(token === selected));
    const title = copy ? `${act.name} · 谱${copyIndex(token) === 1 ? '一' : '二'}` : act.name;
    button.append(
      node('span', styles[act.style]),
      node('strong', title),
      node('small', `体力 ${act.cost} · 基础 ${act.power}${copy ? ` · 原调 ${styles[act.style]}` : ''}`)
    );
    button.addEventListener('click', () => choose(token));
    return button;
  }));
}
