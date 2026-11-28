export const keyOf = (x, y) => `${x},${y}`;
export const coordsOf = key => key.split(',').map(Number);
export function cellOf(value) {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isInteger)) {
    throw new Error('布景坐标须为两个整数组成的数组。');
  }
  return keyOf(value[0], value[1]);
}
export function inside(layout, key) {
  const [x, y] = coordsOf(key);
  return x >= 0 && y >= 0 && x < layout.width && y < layout.height;
}
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const neighborCache = new WeakMap();
// 邻接表按布景对象缓存，避免求解器在每拍 BFS 中重复重建障碍集合。
export function neighbors(layout) {
  const cached = neighborCache.get(layout);
  if (cached) return cached;
  const blocked = new Set(layout.obstacles);
  const table = new Map();
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      const key = keyOf(x, y);
      if (blocked.has(key)) continue;
      const cells = [];
      for (const [dx, dy] of directions) {
        const next = keyOf(x + dx, y + dy);
        if (inside(layout, next) && !blocked.has(next)) cells.push(next);
      }
      table.set(key, cells);
    }
  }
  neighborCache.set(layout, table);
  return table;
}
export function adjacent(layout, key) {
  return neighbors(layout).get(key) ?? [];
}
export function isAdjacent(a, b) {
  const [ax, ay] = coordsOf(a);
  const [bx, by] = coordsOf(b);
  return Math.abs(ax - bx) + Math.abs(ay - by) === 1;
}
