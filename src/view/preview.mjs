import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
const zoneName = id => sections.find(item => item.id === id).name;
export function drawPreview(target, proposal) {
  if (!proposal) return target.textContent = '选择一首歌查看各看台的预计反应。';
  if (proposal.info) { target.replaceChildren(node('p', proposal.info)); return; }
  if (proposal.error) { target.textContent = proposal.error; return; }
  const rows = proposal.last.details.map(zone => `${zoneName(zone.id)} +${zone.points} 分`);
  const children = [node('strong', rows.join(' · '))];
  const notes = [`演后体力 ${proposal.last.stamina} · 换幕 ${proposal.last.bridge} · 合计 ${proposal.result.points} 分`];
  if (proposal.last.light) {
    notes.push(proposal.last.fulfilled ? `合约灯照${zoneName(proposal.last.light)}：本席兑现承诺。`
      : `合约灯照${zoneName(proposal.last.light)}：本席未超过凭据，不兑现（不花履约次数）。`);
  }
  // 有两全排法时给出一份。
  const both = proposal.lights?.contractLights.find(option => option.preservesBoth && option.fulfilled)
    || proposal.lights?.contractLights.find(option => option.preservesBoth);
  if (proposal.lights?.hasBothWays && both) notes.push(`可两全排法：合约灯照${zoneName(both.seat)}，剩余幕仍够两席各兑一次。`);
  else if (proposal.lights && proposal.lights.contractLights.length && !proposal.lights.hasBothWays) {
    notes.push('这首曲怎么照都保不住两份约：可先兑现眼前达标的一席，另一份无法按这次安排兑现。');
  }
  children.push(node('p', notes.join(' ')));
  target.replaceChildren(...children);
}
