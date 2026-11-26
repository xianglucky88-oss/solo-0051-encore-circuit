const bridges = {beat:'lyric', lyric:'craft', craft:'beat'};
export function transition(previous, next) {
  if (previous === next) return -2;
  return bridges[previous] === next ? 2 : 0;
}
