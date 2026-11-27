// 双谱：同一首起手曲的两份谱以“曲目id#谱号”标记，谱号 1、2 区分两份谱。
export const styleIds = ['beat', 'lyric', 'craft'];

export function tokenId(actId, copyIndex) {
  return `${actId}#${copyIndex}`;
}

export function isCopy(token) {
  return typeof token === 'string' && token.includes('#');
}

export function baseId(token) {
  const split = String(token).indexOf('#');
  return split < 0 ? token : token.slice(0, split);
}

export function copyIndex(token) {
  const split = String(token).indexOf('#');
  return split < 0 ? null : Number(token.slice(split + 1));
}

export function copyHistory(history, actId) {
  return history.filter(entry => entry.id && isCopy(entry.id) && baseId(entry.id) === actId);
}

// 第二份谱可唱的调式：原调始终可唱；其余调式不得等于正在承接的曲风。
export function legalKeys(actStyle, previous) {
  return [actStyle, ...styleIds.filter(style => style !== actStyle && style !== previous)];
}
