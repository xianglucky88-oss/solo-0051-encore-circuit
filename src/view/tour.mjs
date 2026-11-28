import {styles} from '../act/catalog.mjs';
import {score} from '../hall/score.mjs';
import {node} from './dom.mjs';
function line(index, result) {
  const tally = score(result.crowd);
  return node('p', `${index === 0 ? '首站' : '次站'} · 场次 ${result.seed} · ${tally.points} 分 · ${tally.rank}`);
}
function relayLine(state) {
  const relay = state.tour.relay;
  if (!relay) {
    const text = state.tour.station === 0
      ? (state.tour.sung.length ? '首站进行中：末曲将决定次站的接力曲风。' : '首站尚未唱过，次站可自由开唱。')
      : '首站没有实唱，次站自由开唱。';
    return node('p', text);
  }
  if (relay.complete) return node('p', '交接已兑现：从首站末曲连续三幕接力完成。');
  const chain = [relay.from, ...relay.required].map(style => styles[style]).join(' → ');
  return node('p', `正在兑现的交接：${chain}，已完成 ${relay.progress} / ${relay.required.length} 幕。`);
}
export function drawTour(target, state) {
  if (state.mode !== 'tour') {
    target.replaceChildren(node('h3', '巡演战报'), node('p', '单站演出 · 战报仅记录本场。'));
    return;
  }
  const finished = state.tour.results.map(result => line(result.index, result));
  target.replaceChildren(node('h3', '巡演战报'), ...finished, relayLine(state));
}
