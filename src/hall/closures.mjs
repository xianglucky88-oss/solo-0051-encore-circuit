import {program} from './program.mjs';
import {sections} from './sections.mjs';

// 开场前排定的六幕停开表：每个幕索引对应当幕停开的看台 id 列表。
export function defaultClosures() {
  return program.map(() => []);
}

export function normalizeClosures(value) {
  const table = defaultClosures();
  if (value === undefined || value === null) return table;
  if (!Array.isArray(value) || value.length !== program.length) {
    throw new Error('停开表须按六幕逐幕给出停开看台。');
  }
  value.forEach((closed, sceneIndex) => {
    if (!Array.isArray(closed) || closed.some(id => !sections.some(zone => zone.id === id))) {
      throw new Error(`第 ${sceneIndex + 1} 幕的停开看台无效。`);
    }
    if (new Set(closed).size !== closed.length) throw new Error(`第 ${sceneIndex + 1} 幕存在重复停开看台。`);
    if (closed.length >= sections.length) throw new Error(`第 ${sceneIndex + 1} 幕至少要保留一个开放看台。`);
    table[sceneIndex] = [...closed];
  });
  return table;
}

export function closedAt(closures, sceneIndex) {
  return new Set(closures[sceneIndex] ?? []);
}

export function openAt(closures, sceneIndex) {
  const closed = closedAt(closures, sceneIndex);
  return sections.map(zone => zone.id).filter(id => !closed.has(id));
}
