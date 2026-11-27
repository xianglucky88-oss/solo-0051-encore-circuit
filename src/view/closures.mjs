import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {node} from './dom.mjs';

// 开场前排表：每幕可勾选停开看台，至少保留一个开放席；首个动作后锁定。
export function drawClosures(target, state, locked, onChange) {
  const table = state.closures;
  target.replaceChildren();
  const hint = node('p', locked
    ? '停开表已随开场锁定，战报与续演均按此表重放。'
    : '开场前排定每幕临时检修的看台：每幕至少留一个开放席，聚光落到停开席将空掉。');
  target.append(hint);
  program.forEach((scene, sceneIndex) => {
    const closed = new Set(table[sceneIndex]);
    const row = node('fieldset', undefined, 'closure-row');
    const legend = node('legend',
      `第 ${sceneIndex + 1} 幕 ${scene.name} · 聚光 ${sections.find(zone => zone.id === scene.focus).name}`);
    row.append(legend);
    sections.forEach(zone => {
      const label = node('label');
      const input = node('input');
      input.type = 'checkbox';
      input.checked = closed.has(zone.id);
      input.disabled = locked || (!input.checked && table[sceneIndex].length >= sections.length - 1);
      input.addEventListener('change', () => {
        const next = table.map(list => [...list]);
        next[sceneIndex] = input.checked ? [...next[sceneIndex], zone.id] : next[sceneIndex].filter(id => id !== zone.id);
        onChange(next);
      });
      label.append(input, document.createTextNode(`${zone.name}${scene.focus === zone.id ? '（聚光）' : ''}`));
      row.append(label);
    });
    if (closed.has(scene.focus)) row.append(node('span', '聚光落空', 'wasted'));
    target.append(row);
  });
}
