const cycle = {beat:'lyric', lyric:'craft', craft:'beat'};
export function nextStyle(style) {
  return cycle[style];
}
export function transition(previous, next) {
  if (previous === next) return -2;
  return nextStyle(previous) === next ? 2 : 0;
}
