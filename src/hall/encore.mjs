import {openAt} from './closures.mjs';

export function encoreBonus(sceneIndex, crowd, boosted, closures = []) {
  if (!boosted) return 0;
  if (sceneIndex < 3) throw new Error('返场加演在第四幕开启。');
  // 热度资格只统计当幕开放席，停开席既不参演也不计入资格。
  const eligible = openAt(closures, sceneIndex).filter(id => crowd[id].heat >= 4);
  if (eligible.length < 2) throw new Error('至少两个开放看台需要达到四点热度。');
  return 3;
}
