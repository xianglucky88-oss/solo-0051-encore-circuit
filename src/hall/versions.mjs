function pointsOf(version) {
  return Object.fromEntries(version.details.map(zone => [zone.id, zone.points]));
}
function summarize(points) {
  const values = Object.values(points);
  return {total: values.reduce((sum, value) => sum + value, 0), balance: Math.min(...values)};
}
export function compareVersions(first, second) {
  const zones = first.details.map(zone => zone.id);
  const one = pointsOf(first);
  const two = pointsOf(second);
  const secondBetter = zones.every(id => two[id] >= one[id]) && zones.some(id => two[id] > one[id]);
  const firstBetter = zones.every(id => one[id] >= two[id]) && zones.some(id => one[id] > two[id]);
  const totals = [summarize(one).total, summarize(two).total];
  const balances = [summarize(one).balance, summarize(two).balance];
  if (secondBetter) return {dominant:2, tie:false, totals, balances, reason:'第二版逐席不劣且至少一席更高，采用第二版。'};
  if (firstBetter) return {dominant:1, tie:false, totals, balances, reason:'第一版逐席不劣且至少一席更高，采用第一版。'};
  const tie = zones.every(id => one[id] === two[id]);
  return {dominant:null, tie, totals, balances};
}
export function adoptReason(comparison, take) {
  const other = take === 1 ? 2 : 1;
  const head = comparison.tie ? '两版逐席打平' : '两版各有得失';
  return `${head}，采用第${take}版（合计 ${comparison.totals[take - 1]} 分、保底 ${comparison.balances[take - 1]} 分），` +
    `放弃第${other}版（合计 ${comparison.totals[other - 1]} 分、保底 ${comparison.balances[other - 1]} 分）。`;
}
export function adoption(first, second, take) {
  const comparison = compareVersions(first, second);
  if (comparison.dominant) {
    if (take !== undefined && take !== comparison.dominant) {
      throw new Error(`第${comparison.dominant}版逐席不劣且至少一席更高，定稿应采用第${comparison.dominant}版。`);
    }
    return {index:comparison.dominant - 1, reason:comparison.reason};
  }
  if (take === undefined) {
    throw new Error(comparison.tie ? '两版逐席打平，定稿需指定采用版本。' : '两版各有得失，定稿需指定采用版本。');
  }
  return {index:take - 1, reason:adoptReason(comparison, take)};
}
