import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {styleName} from './stage.mjs';
export function drawPreview(target, proposal, actions = null) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || '选择一首歌查看各看台的预计反应。';
    return;
  }
  target.replaceChildren();
  const rows = proposal.last.details.map(zone => `${sections.find(item => item.id === zone.id).name} +${zone.points} 分`);
  target.append(node('strong', rows.join(' · ')));
  target.append(node('p', `演后体力 ${proposal.last.stamina} · 换幕 ${proposal.last.bridge} · 合计 ${proposal.result.points} 分`));
  if (proposal.change) {
    target.append(node('p', `布景换景：${styleName(proposal.change.style)} 目标位，全部道具可在 ${proposal.change.beats} 拍内同时到位。`, 'plan-ok'));
    if (actions) {
      const walk = node('button', '预演走位');
      walk.type = 'button';
      walk.addEventListener('click', () => actions.previewWalk());
      target.append(walk);
    }
  }
}
