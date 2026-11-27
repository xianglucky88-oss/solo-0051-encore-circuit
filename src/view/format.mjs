import {sections} from '../hall/sections.mjs';
export const showHeat = value => Number.isInteger(value) ? String(value) : value.toFixed(1);
export function groupLabel(id) {
  const [zone, order] = id.split('-');
  return `${sections.find(item => item.id === zone)?.name ?? zone}${order === '1' ? '甲' : '乙'}`;
}
