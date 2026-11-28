import {contractBonusPoints, brokenPromises} from './contract.mjs';

// 落幕先按原办法算基础分，两席确实都兑现才另加六分再分档。
export function settle(crowd, contract) {
  const totals = Object.values(crowd).map(zone => zone.total);
  const balance = Math.min(...totals);
  const base = totals.reduce((sum, value) => sum + value, 0) + balance;
  const bonus = contractBonusPoints(contract);
  const points = base + bonus;
  return {
    points, base, bonus, balance,
    rank:points >= 170 ? '满座返场' : points >= 125 ? '戏院常驻' : '继续磨合',
    broken:brokenPromises(contract)
  };
}
