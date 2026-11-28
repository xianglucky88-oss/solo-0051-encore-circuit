import {joinCastChannel} from './channel.mjs';
import {sampleTimeline} from './timeline.mjs';
import {drawCast} from './board.mjs';
import {loadScenery} from './scenery.mjs';
import {normalizeStage} from './layout.mjs';

const ui = Object.fromEntries('canvas scene focus badge ticker bench announcement roll scores live'.split(' ')
  .map(id => [id, document.getElementById(id)]));
const link = joinCastChannel();
let latest = null;

function paint() {
  const frame = latest ? sampleTimeline(latest.timeline, Date.now()) : null;
  const stage = latest?.stage ? normalizeStage(latest.stage) : loadScenery();
  ui.badge.textContent = stopped ? '投屏已关闭' : frame ? '已接到现场' : '等待控台';
  ui.badge.classList.toggle('on', Boolean(frame));
  ui.live.textContent = frame?.active ? '直播' : frame?.phase === 'ended' ? '落幕' : '待机';
  drawCast(ui, frame, stage);
  document.title = frame?.active ? `返场巡演 · 第 ${frame.active.scene + 1} 幕` : '返场巡演 · 投屏';
}

let stopped = false;
function stop() {
  stopped = true;
  latest = null;
  try { globalThis.close(); } catch { /* 浏览器不允许关窗时留在待机画面。 */ }
  paint();
}

link.subscribe((payload, off) => {
  if (off) { stop(); return; }
  stopped = false;
  latest = payload;
  paint();
});
// 控台再次打开投屏时会重发时间线；停住的画面一旦收到更新就接回现场。
setInterval(() => { if (!stopped) paint(); }, 50);
addEventListener('resize', () => { if (!stopped) paint(); });
addEventListener('focus', () => { if (stopped) return; link.reload(); link.hello(); paint(); });
document.addEventListener('visibilitychange', () => {
  if (stopped || document.visibilityState !== 'visible') return;
  link.reload(); link.hello(); paint();
});
paint();
