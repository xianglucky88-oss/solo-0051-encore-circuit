export function encoreBonus(sceneIndex, crowd, boosted) {
  if (!boosted) return 0;
  if (sceneIndex < 3) throw new Error('返场加演在第四幕开启。');
  if (Object.values(crowd).filter(zone => zone.heat >= 4).length < 2) throw new Error('至少两个看台需要达到四点热度。');
  return 3;
}
