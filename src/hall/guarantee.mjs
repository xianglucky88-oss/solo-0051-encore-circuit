export const stakeRate = 6;

export function shortfall(stamina, cost) {
  return Math.max(0, cost - stamina);
}

export function stakeFor(stamina, cost) {
  return shortfall(stamina, cost) * stakeRate;
}
