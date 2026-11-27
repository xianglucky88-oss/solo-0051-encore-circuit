export function groupReaction(group, zoneId, act, scene, bridge, encore) {
  const taste = group.favorite === act.style ? 3 : 0;
  const focus = scene.focus === zoneId ? 2 : 0;
  const cooling = Math.floor(group.heat / 5);
  const points = Math.max(0, act.power + taste + focus + bridge + encore - cooling);
  const heat = Math.min(12, Math.max(0, group.heat - 2) + Math.ceil(points / 2));
  return {id:group.id, name:group.name, home:group.home, favorite:group.favorite,
    power:act.power, style:act.style, bridge, taste, focus, cooling, points, heat};
}

export function reaction(zone, memory, act, scene, bridge, encore) {
  const groups = memory.groups.map(group => groupReaction(group, zone.id, act, scene, bridge, encore));
  const points = Math.round(groups.reduce((sum, group) => sum + group.points, 0) / groups.length);
  const heat = groups.reduce((sum, group) => sum + group.heat, 0) / groups.length;
  return {points, heat, focus:scene.focus === zone.id ? 2 : 0, groups};
}

export function seatGroups(groups) {
  return groups.map(({id, name, home, favorite, heat}) => ({id, name, home, favorite, heat}));
}
