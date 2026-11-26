export function score(crowd) {
  const totals = Object.values(crowd).map(zone => zone.total);
  const balance = Math.min(...totals);
  const points = totals.reduce((sum, value) => sum + value, 0) + balance;
  return {points, balance, rank:points >= 170 ? '满座返场' : points >= 125 ? '戏院常驻' : '继续磨合'};
}
