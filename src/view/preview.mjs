import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {isCopy, baseId} from '../act/copy.mjs';
import {findAct} from '../act/find.mjs';
export function drawPreview(target, proposal) {
  if (!proposal || proposal.error) {
    target.textContent = proposal?.error || '选择一首歌查看各看台的预计反应。';
    return;
  }
  const entry = proposal.last;
  const rows = entry.details.map(zone => `${sections.find(item => item.id === zone.id).name} +${zone.points} 分`);
  const keyNote = entry.sungKey
    ? ` · 实唱 ${styles[entry.sungKey]}调${isCopy(entry.id) && entry.sungKey !== findAct(baseId(entry.id)).style ? '（改调）' : ''}`
    : '';
  target.replaceChildren(
    node('strong', rows.join(' · ')),
    node('p', `演后体力 ${entry.stamina} · 换幕 ${entry.bridge}${keyNote} · 合计 ${proposal.result.points} 分`)
  );
}
