export function duetReaction(zone, memory, pair, scene, bridge, encore) {
  const taste = pair.some(act => zone.favorite === act.style) ? 3 : 0;
  const focus = scene.focus === zone.id ? 2 : 0;
  const cooling = Math.floor(memory.heat / 5);
  const power = pair.reduce((sum, act) => sum + act.power, 0);
  const points = Math.max(0, power + taste + focus + bridge + encore - cooling);
  return {points, heat:Math.min(12, Math.max(0, memory.heat - 2) + Math.ceil(points / 2)), taste, focus, cooling};
}
