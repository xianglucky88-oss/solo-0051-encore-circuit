import {sections} from './sections.mjs';

// 入算样本只取“当幕开放且实际演出”的反应：休整（id===null）与停开（closed）都不是实演样本；
// 开放席实演得零分（points===0）仍计入样本。共同实演指三区在同一幕都开放参演。
export function score(crowd, history = []) {
  const ids = sections.map(zone => zone.id);
  const samples = Object.fromEntries(ids.map(id => [id, []]));
  const common = [];
  history.forEach((entry, sceneIndex) => {
    if (entry.id === null) return; // 休整不是任何区的实演
    const open = entry.details.filter(detail => !detail.closed);
    const acted = open.map(detail => detail.id);
    open.forEach(detail => samples[detail.id].push({sceneIndex, points:detail.points}));
    if (ids.every(id => acted.includes(id))) {
      common.push(sceneIndex);
    }
  });

  const perZone = ids.map(id => {
    const list = samples[id];
    const samplePoints = list.reduce((sum, item) => sum + item.points, 0);
    return {
      id,
      actedScenes: list.map(item => item.sceneIndex),
      actedCount: list.length,
      earned: crowd[id].total,
      samplePoints,
      mean: list.length ? samplePoints / list.length : null
    };
  });

  const total = perZone.reduce((sum, zone) => sum + zone.earned, 0);
  const neverActed = perZone.filter(zone => zone.actedCount === 0).map(zone => zone.id);
  let guarantee;
  let basis;

  if (neverActed.length) {
    // 有席从未实演：缺少可比样本，保底待定，不发正式档位，只结实得。
    guarantee = null;
    basis = 'pending-never-acted';
  } else if (common.length) {
    // 有共同实演即具备同口径可比性：保底取各区累计实得（仅含实演分，
    // 停开与休整不产生分，实演零分已计入）的最低值，全程开放时与基线算法一致。
    guarantee = Math.min(...perZone.map(zone => zone.earned));
    basis = 'common';
  } else {
    // 无共同实演：用各区全部实演的场均分（零分样本已计入）作同口径折算，
    // 取最低场均并按最少实演幕数归一，得到可核验的依据型保底。
    const minMean = Math.min(...perZone.map(zone => zone.mean));
    const minCount = Math.min(...perZone.map(zone => zone.actedCount));
    guarantee = Math.round(minMean * minCount);
    basis = 'mean-fallback';
  }

  const points = total + (guarantee ?? 0);
  return {
    points,
    total,
    guarantee,
    basis,
    pending: guarantee === null,
    commonScenes: common,
    zones: perZone,
    rank: guarantee === null ? null : points >= 170 ? '满座返场' : points >= 125 ? '戏院常驻' : '继续磨合'
  };
}
