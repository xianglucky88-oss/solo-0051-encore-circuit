import {acts} from './catalog.mjs';
export function findAct(id) {
  const act = acts.find(item => item.id === id);
  if (!act) throw new Error('牌组中没有这首曲目。');
  return act;
}
