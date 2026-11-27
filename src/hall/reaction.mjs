import {sections} from './sections.mjs';
export function reaction(zone, memory, act, scene, bridge, encore) {
  const taste = zone.favorite === act.style ? 3 : 0;
  const focus = scene.focus === zone.id ? 2 : 0;
  const cooling = Math.floor(memory.heat / 5);
  const points = Math.max(0, act.power + taste + focus + bridge + encore - cooling);
  return {points, heat:Math.min(12, Math.max(0, memory.heat - 2) + Math.ceil(points / 2)), taste, focus, cooling};
}
export function reactAll(crowd, act, scene, bridge, encore) {
  const details = sections.map(zone => ({id:zone.id, ...reaction(zone, crowd[zone.id], act, scene, bridge, encore)}));
  return {details, crowd:Object.fromEntries(details.map(zone => [zone.id, {heat:zone.heat, total:crowd[zone.id].total + zone.points}]))};
}
