export const maxStamina = 8;
export function fatigue(stamina, cost, recovery) {
  if (cost > stamina) throw new Error('当前体力无法支持这首曲目。');
  return Math.min(maxStamina, stamina - cost + recovery);
}
