export function score(crowd) {
  const zones = Object.values(crowd);
  const totals = zones.map(zone => zone.total);
  const compared = zones.map(zone => zone.total - (zone.stake ?? 0));
  const balance = Math.min(...compared);
  const points = totals.reduce((sum, value) => sum + value, 0) + balance;
  const rank = points >= 170 ? '满座返场' : points >= 125 ? '戏院常驻' : '继续磨合';
  return {points, balance, rank};
}
