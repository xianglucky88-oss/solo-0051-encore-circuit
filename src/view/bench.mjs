import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {node} from './dom.mjs';
import {program} from '../hall/program.mjs';
function line(id, state, choose, selected, selectable, prefix) {
  const act = findAct(id);
  const inHand = state.hand.includes(id);
  const affordable = act.cost <= state.stamina;
  const row = node('li', `${prefix}${act.name}（${styles[act.style]} · 体力 ${act.cost}）· ${inHand ? '在手里' : '候场'} · ${affordable ? '唱得起' : '体力不足'}`, inHand ? 'in-hand' : 'waiting');
  if (selectable) {
    const button = node('button', '点这首替演');
    button.type = 'button';
    button.disabled = !affordable;
    button.setAttribute('aria-pressed', String(Boolean(selected && selected.type === 'swap' && selected.id === id)));
    button.addEventListener('click', () => choose({type:'swap', id}));
    row.append(button);
  }
  return row;
}
export function drawBench(target, state, selected, actions, ended) {
  target.replaceChildren();
  if (ended) return;
  const reserve = state.reserve;
  const box = node('div', undefined, 'bench');
  if (reserve) {
    const due = state.scene === reserve.scene + 1;
    const anchor = findAct(reserve.anchor);
    box.append(node('h3', `候补预留 · 原定曲 ${anchor.name}${due ? '（本幕决定）' : '（下一幕生效）'}`));
    box.append(node('p', state.swapUsed ? '本场换曲机会已用，候补仍可作为普通手牌点唱。' : '只有成功替演才花掉全场一次换曲机会；直接点唱候补不花机会，也不退原定曲。'));
    const list = node('ul');
    list.append(...reserve.candidates.map(id => line(id, state, actions.choose, selected,
      due && !state.swapUsed && state.hand.includes(reserve.anchor), id === reserve.deferred ? '暂缓 · ' : '')));
    box.append(list);
    if (due && !state.hand.includes(reserve.anchor)) box.append(node('p', '原定曲已不在手牌，预留结束。'));
  } else if (state.scene < program.length - 1) {
    box.append(node('h3', state.swapUsed ? '换曲机会已用' : '临场换曲（待抽前两首）'));
    if (!state.swapUsed) {
      const list = node('ul');
      list.append(...state.deck.slice(0, 2).map(id => line(id, state, actions.choose, selected, true, '')));
      box.append(list, node('p', '也可先在手牌上为原定曲预留候补，下一幕再替演。'));
    }
  }
  target.append(box);
}
