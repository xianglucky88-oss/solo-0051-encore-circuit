import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {closedAt} from '../hall/closures.mjs';
import {node} from './dom.mjs';
export function drawCrowd(target, crowd, history, closures, sceneIndex) {
  const acted = Object.fromEntries(sections.map(zone => [zone.id,
    history.filter(entry => entry.id !== null && entry.details.some(detail => detail.id === zone.id && !detail.closed)).length]));
  const closed = closedAt(closures, sceneIndex);
  target.replaceChildren(...sections.map(zone => {
    const block = node('article', undefined, `audience${closed.has(zone.id) ? ' suspended' : ''}`);
    const meter = node('meter');
    meter.max = 12;
    meter.value = crowd[zone.id].heat;
    meter.setAttribute('aria-label', `${zone.name}热度`);
    block.append(
      node('h3', `${zone.name}${closed.has(zone.id) ? ' · 临时停开' : ''}`),
      node('p', `偏好 ${styles[zone.favorite]} · ${crowd[zone.id].total} 分 · 已实演 ${acted[zone.id]} 幕`),
      meter,
      node('p', closed.has(zone.id) ? '累计分与热度保留，重开后按原热度续算。' : '')
    );
    return block;
  }));
}
