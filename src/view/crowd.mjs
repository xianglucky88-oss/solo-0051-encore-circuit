import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {node} from './dom.mjs';
import {showHeat as show} from './format.mjs';

export function drawCrowd(target, crowd, chosen = [], choose, locked = false) {
  target.replaceChildren(...sections.map(zone => {
    const block = node('article', undefined, 'audience');
    const meter = node('meter');
    meter.max = 12;
    meter.value = crowd[zone.id].heat;
    meter.setAttribute('aria-label', `${zone.name}平均热度`);
    block.append(node('h3', zone.name),
      node('p', `偏好 ${styles[zone.favorite]} · 累计 ${crowd[zone.id].total} 分 · 均温 ${show(crowd[zone.id].heat)}`),
      meter);
    const list = node('div', undefined, 'groups');
    for (const group of crowd[zone.id].groups) {
      const button = node('button', undefined, `group ${group.favorite}`);
      button.type = 'button';
      button.setAttribute('aria-pressed', String(chosen.includes(group.id)));
      const where = group.home === zone.id ? '本席' : `来自${sections.find(item => item.id === group.home).name}`;
      button.append(node('span', group.name), node('small', `${where} · 热度 ${show(group.heat)}`));
      button.disabled = locked;
      button.addEventListener('click', () => choose(group.id));
      list.append(button);
    }
    block.append(list);
    return block;
  }));
}
