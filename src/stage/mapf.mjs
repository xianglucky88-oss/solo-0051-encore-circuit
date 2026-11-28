import {adjacent, isAdjacent} from './grid.mjs';

// 单道具时间扩展 BFS：每拍可原地等候或挪到相邻格，遵守该道具的顶点/边约束，
// 在第 beats 拍恰好抵达目标。
export function findPath(layout, start, goal, beats, constraints = {}) {
  const vertex = constraints.vertex ?? new Map();
  const bannedEdge = constraints.edge ?? [];
  const stateOf = (time, cell) => `${time}|${cell}`;
  const parseState = key => {
    const index = key.indexOf('|');
    return [Number(key.slice(0, index)), key.slice(index + 1)];
  };
  const blocked = (time, cell) => Boolean(vertex.get(`${time}|${cell}`)?.size);
  const startKey = stateOf(0, start);
  const queue = [startKey];
  const parents = new Map([[startKey, null]]);
  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    const [time, cell] = parseState(current);
    if (time === beats) {
      if (cell === goal) break;
      continue;
    }
    const candidates = [cell, ...adjacent(layout, cell)];
    for (const next of candidates) {
      const nextKey = stateOf(time + 1, next);
      if (parents.has(nextKey) || blocked(time + 1, next)) continue;
      if (bannedEdge.some(([from, to, at]) => at === time + 1 && from === cell && to === next)) continue;
      parents.set(nextKey, current);
      queue.push(nextKey);
    }
  }
  const endKey = stateOf(beats, goal);
  if (!parents.has(endKey)) return null;
  const path = [];
  let nodeKey = endKey;
  while (nodeKey) {
    path.push(parseState(nodeKey)[1]);
    nodeKey = parents.get(nodeKey);
  }
  return path.reverse();
}

function firstConflict(paths, ids, beats) {
  for (let t = 1; t <= beats; t++) {
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i];
        const b = ids[j];
        if (paths[a][t] === paths[b][t]) {
          return {kind: 'vertex', time: t, cell: paths[a][t], agents: [a, b]};
        }
        if (paths[a][t - 1] === paths[b][t] && paths[a][t] === paths[b][t - 1]) {
          return {kind: 'edge', time: t, from: paths[a][t - 1], to: paths[a][t], agents: [a, b]};
        }
      }
    }
  }
  return null;
}

// 冲突约束搜索（CBS）：
// 高层节点携带各道具的顶点/边约束；低层独立规划，再按首个同格或对穿冲突分裂。
// 对 ≤12×12 网格、≤8 道具、≤24 拍的布景可在预算内求出含相互让行的方案。
export function solveStage(layout, stage, goals, beats = layout.beats) {
  const ids = layout.props.map(prop => prop.id);
  for (const id of ids) {
    if (!(id in stage) || !(id in goals)) return {ok: false, reason: '换景指令缺少道具或目标信息。'};
  }
  const plan = (vertex, edge) => {
    const paths = {};
    for (const id of ids) {
      const path = findPath(layout, stage[id], goals[id], beats, {
        vertex: new Map([...vertex].map(([key, set]) => [key, new Set([...set].filter(agent => agent === id))])),
        edge: edge.filter(([agent]) => agent === id).map(([, from, to, at]) => [from, to, at])
      });
      if (!path) return null;
      paths[id] = path;
    }
    return paths;
  };
  const rootVertex = new Map();
  const rootEdge = [];
  const rootPaths = plan(rootVertex, rootEdge);
  if (!rootPaths) return {ok: false, reason: '有道具在规定拍数内无法抵达目标。'};
  const queue = [{vertex: rootVertex, edge: rootEdge, paths: rootPaths}];
  const maxNodes = 4000;
  let visits = 0;
  while (queue.length) {
    const node = queue.shift();
    const conflict = firstConflict(node.paths, ids, beats);
    if (!conflict) return {ok: true, beats, paths: node.paths};
    if (++visits > maxNodes) return {ok: false, reason: '让行方案搜索超出限制，换景过于复杂。'};
    for (const agent of conflict.agents) {
      const vertex = new Map([...node.vertex].map(([key, set]) => [key, new Set(set)]));
      const edge = [...node.edge];
      if (conflict.kind === 'vertex') {
        const key = `${conflict.time}|${conflict.cell}`;
        if (!vertex.has(key)) vertex.set(key, new Set());
        vertex.get(key).add(agent);
      } else {
        edge.push(agent === conflict.agents[0]
          ? [agent, conflict.from, conflict.to, conflict.time]
          : [agent, conflict.to, conflict.from, conflict.time]);
      }
      const paths = plan(vertex, edge);
      if (paths) queue.push({vertex, edge, paths});
    }
  }
  return {ok: false, reason: '道具无法在规定拍数内同时抵达各自目标。'};
}

// 校验一份既定走位：每拍原地或相邻、不进障碍、不同格、不对穿、终点即目标。
export function validatePlan(layout, stage, goals, beats, paths) {
  if (!paths || typeof paths !== 'object') throw new Error('走位记录缺少道具路径。');
  const ids = layout.props.map(prop => prop.id);
  if (Object.keys(paths).sort().join(',') !== [...ids].sort().join(',')) throw new Error('走位记录与布景道具不一致。');
  for (const id of ids) {
    const path = paths[id];
    if (!Array.isArray(path) || path.length !== beats + 1) throw new Error(`道具 ${id} 的走位拍数与布景规定不符。`);
    if (path[0] !== stage[id]) throw new Error(`道具 ${id} 的走位起点与实际摆位不符。`);
    if (path[beats] !== goals[id]) throw new Error(`道具 ${id} 的走位终点不是目标位。`);
    const blocked = new Set(layout.obstacles);
    for (let t = 0; t <= beats; t++) {
      if (blocked.has(path[t])) throw new Error(`道具 ${id} 的走位进入固定障碍。`);
      if (t > 0 && path[t] !== path[t - 1] && !isAdjacent(path[t - 1], path[t])) {
        throw new Error(`道具 ${id} 出现跨格移动。`);
      }
    }
  }
  for (let t = 1; t <= beats; t++) {
    const cells = ids.map(id => paths[id][t]);
    if (new Set(cells).size !== cells.length) throw new Error('走位中出现两件道具同时占一格。');
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i];
        const b = ids[j];
        if (paths[a][t - 1] === paths[b][t] && paths[a][t] === paths[b][t - 1]) {
          throw new Error('走位中出现两件道具对向穿越同一条边。');
        }
      }
    }
  }
  return true;
}
