import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {canLong} from '../act/long.mjs';
import {node} from './dom.mjs';
export function drawHand(target, hand, selected, choose, state) {
  const pending = state?.pending;
  const truncated = state?.truncated;
  target.replaceChildren(...hand.map(id => {
    const act = findAct(id);
    const button = node('button', undefined, `card ${act.style}`);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(id === selected));
    const notes = [`体力 ${act.cost} · 基础 ${act.power}`];
    if (pending && id === pending.id) notes.push('长曲待续');
    else if (!pending && !truncated && canLong(act)) notes.push('可排长曲');
    if (truncated && !truncated.eligible.includes(id)) notes.push('本幕不可改唱');
    button.append(node('span', styles[act.style]), node('strong', act.name), node('small', notes.join(' · ')));
    if (pending || (truncated && !truncated.eligible.includes(id))) button.disabled = true;
    button.addEventListener('click', () => choose(id));
    return button;
  }));
}
