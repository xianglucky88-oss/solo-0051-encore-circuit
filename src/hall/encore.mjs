import {averageHeat} from './seating.mjs';
export function encoreBonus(sceneIndex, crowd, boosted) {
  if (!boosted) return 0;
  if (sceneIndex < 3) throw new Error('返场加演在第四幕开启。');
  const warm = Object.values(crowd).filter(zone => (zone.groups ? averageHeat(zone.groups) : zone.heat) >= 4).length;
  if (warm < 2) throw new Error('至少两个看台需要达到四点热度。');
  return 3;
}
