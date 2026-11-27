export function averageHeat(groups) {
  if (!groups.length) return 0;
  return groups.reduce((sum, group) => sum + group.heat, 0) / groups.length;
}

export function locateGroup(crowd, groupId) {
  if (typeof groupId !== 'string') return null;
  for (const [zoneId, zone] of Object.entries(crowd)) {
    const index = zone.groups.findIndex(group => group.id === groupId);
    if (index !== -1) return {zoneId, zone, index, group:zone.groups[index]};
  }
  return null;
}

export function moveGroups(crowd, firstId, secondId) {
  if (firstId === secondId) throw new Error('换座需要选择两组不同的观众。');
  const first = locateGroup(crowd, firstId);
  const second = locateGroup(crowd, secondId);
  if (!first || !second) throw new Error('没有这一组观众。');
  if (first.zoneId === second.zoneId) throw new Error('两组观众须来自不同看台。');
  const next = Object.fromEntries(Object.entries(crowd).map(([id, zone]) => [id, {
    ...zone, groups:zone.groups.map(group => ({...group}))
  }]));
  const firstSeat = next[first.zoneId].groups[first.index];
  const secondSeat = next[second.zoneId].groups[second.index];
  next[first.zoneId].groups[first.index] = {...secondSeat};
  next[second.zoneId].groups[second.index] = {...firstSeat};
  for (const zone of Object.values(next)) zone.heat = averageHeat(zone.groups);
  return next;
}
