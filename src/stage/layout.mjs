import {cellOf, inside} from './grid.mjs';
export const styleIds = ['beat', 'lyric', 'craft'];
export const sceneryTemplate = {
  version: 1,
  name: '展台示例布景',
  width: 5,
  height: 4,
  beats: 8,
  obstacles: [[0, 0]],
  props: [
    {id: 'lamp', name: '追光灯', start: [1, 0], targets: {beat: [3, 0], lyric: [0, 3], craft: [4, 3]}},
    {id: 'screen', name: '移动幕', start: [3, 2], targets: {beat: [1, 2], lyric: [3, 0], craft: [0, 1]}}
  ]
};
export function validateScenery(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('布景文件须为 JSON 对象。');
  if (input.version !== 1) throw new Error('布景版本不被支持。');
  const width = input.width;
  const height = input.height;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2 || width > 12 || height > 12) {
    throw new Error('舞台宽高须为 2 至 12 的整数。');
  }
  if (!Number.isInteger(input.beats) || input.beats < 1 || input.beats > 24) {
    throw new Error('布景规定拍数须为 1 至 24 的整数。');
  }
  if (!Array.isArray(input.obstacles)) throw new Error('固定障碍须为坐标数组。');
  if (!Array.isArray(input.props) || input.props.length < 1 || input.props.length > 8) {
    throw new Error('移动道具须为 1 至 8 件。');
  }
  const layout = {
    version: 1,
    name: typeof input.name === 'string' && input.name.trim() ? input.name : '自订布景',
    width, height, beats: input.beats, obstacles: [], props: []
  };
  const obstacles = new Set();
  for (const value of input.obstacles) {
    const key = cellOf(value);
    if (!inside(layout, key)) throw new Error('存在位于舞台外的固定障碍。');
    if (obstacles.has(key)) throw new Error('固定障碍坐标重复。');
    obstacles.add(key);
  }
  layout.obstacles = [...obstacles].sort();
  const starts = new Set();
  const propIds = new Set();
  for (const item of input.props) {
    if (!item || typeof item !== 'object') throw new Error('道具定义须为对象。');
    const id = item.id;
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,16}$/.test(id)) throw new Error('道具 id 须为 1 至 16 位字母、数字、下划线或连字符。');
    if (propIds.has(id)) throw new Error(`道具 id 重复：${id}。`);
    const name = typeof item.name === 'string' && item.name.trim() ? item.name : id;
    const start = cellOf(item.start);
    if (!inside(layout, start)) throw new Error(`道具 ${id} 的初位在舞台外。`);
    if (obstacles.has(start)) throw new Error(`道具 ${id} 的初位落在固定障碍上。`);
    if (starts.has(start)) throw new Error(`道具 ${id} 的初位与其他道具重合。`);
    starts.add(start);
    if (!item.targets || typeof item.targets !== 'object') throw new Error(`道具 ${id} 缺少目标位。`);
    const targets = {};
    for (const style of styleIds) {
      if (!(style in item.targets)) throw new Error(`道具 ${id} 缺少曲风 ${style} 的目标位。`);
      const target = cellOf(item.targets[style]);
      if (!inside(layout, target)) throw new Error(`道具 ${id} 的 ${style} 目标位在舞台外。`);
      if (obstacles.has(target)) throw new Error(`道具 ${id} 的 ${style} 目标位落在固定障碍上。`);
      targets[style] = target;
    }
    propIds.add(id);
    layout.props.push({id, name, start, targets});
  }
  for (const style of styleIds) {
    const cells = layout.props.map(prop => prop.targets[style]);
    if (new Set(cells).size !== cells.length) throw new Error(`曲风 ${style} 的目标位存在两件道具共用一格。`);
  }
  return layout;
}
export function parseScenery(text) {
  let input;
  try { input = JSON.parse(text); }
  catch { throw new SyntaxError('布景文件不是有效的 JSON。'); }
  return validateScenery(input);
}
export function targetMap(layout, style) {
  return Object.fromEntries(layout.props.map(prop => [prop.id, prop.targets[style]]));
}
export function initialStage(layout) {
  return Object.fromEntries(layout.props.map(prop => [prop.id, prop.start]));
}
export function sceneryToFile(layout) {
  return {
    version: layout.version,
    name: layout.name,
    width: layout.width,
    height: layout.height,
    beats: layout.beats,
    obstacles: layout.obstacles.map(key => key.split(',').map(Number)),
    props: layout.props.map(prop => ({
      id: prop.id,
      name: prop.name,
      start: prop.start.split(',').map(Number),
      targets: Object.fromEntries(Object.entries(prop.targets).map(([style, key]) => [style, key.split(',').map(Number)]))
    }))
  };
}
