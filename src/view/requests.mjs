import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {requestSlips} from '../hall/requests.mjs';
import {preview} from '../run/preview.mjs';

export function drawRequests(target, state, accept) {
  const slips = requestSlips(state);
  if (!slips.length) {
    target.replaceChildren();
    return;
  }
  target.replaceChildren(node('h2', '看台点唱单'), ...slips.map(slip => {
    const zone = sections.find(item => item.id === slip.zone);
    const proposal = preview(state, {id: slip.actId, boosted: true, zone: slip.zone});
    const block = node('article', undefined, 'slip');
    block.append(
      node('h3', `${zone.name}点唱 · ${styles[slip.act.style]}《${slip.act.name}》`),
      node('p', `热度 ${state.crowd[zone.id].heat} · 首演实得 ${slip.premiere} 分 · 当前普通版预计 ${slip.expected} 分 · 换幕 ${slip.bridge} · 费用体力 ${slip.act.cost}`),
      node('p', proposal.error || `接受后预览：${proposal.last.details.map(detail =>
        `${sections.find(item => item.id === detail.id).name} +${detail.points} 分`).join(' · ')}`),
      node('p', proposal.error ? '' : `演后体力 ${proposal.last.stamina} · 合计 ${proposal.result.points} 分（仅${zone.name}多得三分，接受后用掉本场加演）`)
    );
    if (!proposal.error) {
      const button = node('button', `接受${zone.name}点唱`, 'primary');
      button.type = 'button';
      button.addEventListener('click', () => accept(slip.zone, slip.actId));
      block.append(button);
    }
    return block;
  }));
}
