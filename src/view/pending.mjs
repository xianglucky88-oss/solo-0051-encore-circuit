import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {sections} from '../hall/sections.mjs';
import {compareVersions} from '../hall/versions.mjs';
import {node} from './dom.mjs';
function versionBlock(version, index) {
  const act = findAct(version.id);
  const rows = version.details.map(part => `${sections.find(zone => zone.id === part.id).name} +${part.points}`).join(' · ');
  const block = node('article', undefined, 'take');
  block.append(node('h3', `第${index + 1}版 · ${act.name} · ${styles[version.style]}${version.boosted ? ' · 加演' : ''}`),
    node('p', rows), node('p', `实唱后体力 ${version.stamina} · 换幕 ${version.bridge}`));
  return block;
}
export function drawPending(target, state, take, adopt) {
  const pending = state.pending;
  target.replaceChildren();
  if (!pending) {
    target.hidden = true;
    return;
  }
  target.hidden = false;
  target.append(...pending.versions.map(versionBlock));
  if (pending.versions.length === 2) {
    const comparison = compareVersions(pending.versions[0], pending.versions[1]);
    if (comparison.dominant) {
      target.append(node('p', comparison.reason));
      return;
    }
    const box = node('div', undefined, 'adopt');
    box.append(node('p', comparison.tie ? '两版逐席打平，定稿前请选择采用版本。' : '两版各有得失，定稿前请选择采用版本。'));
    for (const value of [1, 2]) {
      const label = node('label');
      const radio = node('input');
      radio.type = 'radio';
      radio.name = 'take';
      radio.value = String(value);
      radio.checked = take === value;
      radio.addEventListener('change', () => adopt(value));
      label.append(radio, ` 采用第${value}版`);
      box.append(label);
    }
    target.append(box);
    return;
  }
  target.append(node('p', state.scene === state.retake
    ? '本幕可补演：直接定稿，或从手牌另选付得起的曲目接着实唱第二版。'
    : '本幕已实唱，定稿后入账并进入下一幕。'));
}
