import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {node} from './dom.mjs';
export function drawCrowd(target, crowd) {
  target.replaceChildren(...sections.map(zone => {
    const block = node('article', undefined, 'audience');
    const meter = node('meter');
    meter.max = 12;
    meter.value = crowd[zone.id].heat;
    meter.setAttribute('aria-label', `${zone.name}热度`);
    block.append(node('h3', zone.name), node('p', `偏好 ${styles[zone.favorite]} · ${crowd[zone.id].total} 分`), meter);
    return block;
  }));
}
