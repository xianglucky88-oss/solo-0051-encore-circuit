export function readSeed(value) {
  if (!Number.isInteger(value) || value < 1 || value > 0xffffffff) throw new Error('场次编号须为 1 至 4294967295。');
  return value;
}
export function random(seed) {
  let state = readSeed(seed);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x100000000;
  };
}
