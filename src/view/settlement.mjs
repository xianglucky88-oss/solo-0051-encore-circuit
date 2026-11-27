import {sections} from '../hall/sections.mjs';
import {node} from './dom.mjs';

const basisText = {
  common:'共同实演保底：三区至少有过一次同幕共同参演，具备同口径可比性，保底取各区累计实得的最低值（停开、休整不入算，实演零分入算）。',
  'mean-fallback':'无共同实演：按各区全部实演场均分（含实演零分）取最低，再按最少实演幕数折算的依据型保底。',
  'pending-never-acted':'保底待定：有看台从未实演，缺少可比样本，只结实得，不发正式档位。'
};

// 交代保底依据，以及每个区哪些幕的实演入算（休整、停开均不入算，实演零分入算）。
export function drawSettlement(target, tally, ended) {
  target.replaceChildren();
  target.append(node('h3', ended ? '落幕结算依据' : '当前结算口径（预览）'));
  for (const zone of tally.zones) {
    const meta = sections.find(item => item.id === zone.id);
    const scenes = zone.actedScenes.length ? zone.actedScenes.map(index => `第${index + 1}幕`).join('、') : '无实演';
    target.append(node('p',
      `${meta.name}：实演 ${zone.actedCount} 幕（${scenes}），入算实演分 ${zone.samplePoints}，累计实得 ${zone.earned} 分`));
  }
  const common = tally.commonScenes.length ? tally.commonScenes.map(index => `第${index + 1}幕`).join('、') : '无';
  target.append(node('p', `共同实演幕次：${common}`));
  target.append(node('p', basisText[tally.basis]));
  const guarantee = tally.pending ? '保底待定' : `保底 ${tally.guarantee} 分`;
  target.append(node('p', `三区实得之和 ${tally.total} 分 · ${guarantee} · 合计 ${tally.points} 分`));
  if (ended) target.append(node('strong', tally.rank ? `正式档位：${tally.rank}` : '保底待定，不发正式档位'));
}
