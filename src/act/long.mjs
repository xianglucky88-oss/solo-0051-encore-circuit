export const longPower = 2;
export function canLong(act) {
  return act.power >= longPower;
}
export function segments(act) {
  const first = {cost:Math.ceil(act.cost / 2), power:Math.floor(act.power / 2)};
  const last = {cost:act.cost - first.cost, power:act.power - first.power};
  return {first, last};
}
