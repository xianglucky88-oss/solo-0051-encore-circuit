import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {node} from './dom.mjs';
export function drawCrowd(target, crowd) {
  target.replaceChildren(...sections.map(zone => {
    const data = crowd[zone.id];
    const block = node('article', undefined, 'audience');
    const meter = node('meter');
    meter.max = 12;
    meter.value = data.heat;
    meter.setAttribute('aria-label', `${zone.name}热度`);
    const pledged = data.stake ? ` · 押 ${data.stake} 分` : '';
    block.append(node('h3', zone.name), node('p', `偏好 ${styles[zone.favorite]} · 实得 ${data.total} 分${pledged}`), meter);
    return block;
  }));
}
