import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {findAct} from '../act/find.mjs';
export function drawPreview(target, proposal) {
  if (!proposal || proposal.error) {
    target.replaceChildren(node('p', proposal?.error || '选择一首歌或候补曲，查看各看台的预计反应。'));
    return;
  }
  if (proposal.reserved) {
    target.replaceChildren(node('strong', '已记下预留安排：下一幕可在两首候补里替演，本幕仍照常选曲或休整。'));
    return;
  }
  const last = proposal.last;
  const rows = last.details.map(zone => `${sections.find(item => item.id === zone.id).name} +${zone.points} 分`);
  const tags = [
    last.swapped ? `替演${last.anchor ? `（原定 ${findAct(last.anchor).name}）` : ''}` : '',
    last.loseFocus ? '曲风不同，本幕聚光已撤' : ''
  ].filter(Boolean).join(' · ');
  target.replaceChildren(
    node('strong', rows.join(' · ')),
    node('p', `${tags ? `${tags} · ` : ''}演后体力 ${last.stamina} · 换幕 ${last.bridge} · 合计 ${proposal.result.points} 分`));
}
