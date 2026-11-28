import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {node} from './dom.mjs';
export function drawHand(target, hand, selected, choose, reserve, canReserve) {
  target.replaceChildren(...hand.map(id => {
    const act = findAct(id);
    const card = node('article', undefined, `card ${act.style}`);
    const button = node('button', undefined, 'card-main');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(Boolean(selected && selected.type === 'play' && selected.id === id)));
    button.append(node('span', styles[act.style]), node('strong', act.name), node('small', `体力 ${act.cost} · 基础 ${act.power}`));
    button.addEventListener('click', () => choose({type:'play', id}));
    card.append(button);
    if (canReserve) {
      const tag = node('button', '为它预留候补', 'reserve-tag');
      tag.type = 'button';
      tag.setAttribute('aria-pressed', String(Boolean(selected && selected.type === 'reserve' && selected.anchor === id)));
      tag.addEventListener('click', () => reserve(id));
      card.append(tag);
    }
    return card;
  }));
}
