import {node} from '../view/dom.mjs';
import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {drawStage} from './stage.mjs';

const names = Object.fromEntries(sections.map(({id, name}) => [id, name]));

function drawBench(target, frame) {
  target.replaceChildren(...sections.map(({id, favorite}) => {
    const heat = frame?.crowd?.[id]?.heat ?? 0;
    const block = node('article', undefined, 'cast-zone');
    block.dataset.zone = id;
    const meter = node('meter');
    meter.max = 12;
    meter.value = Math.min(12, Math.max(0, heat));
    meter.setAttribute('aria-label', `${names[id]}热度`);
    block.append(
      node('h3', names[id]),
      node('p', `偏好 ${styles[favorite]} · 累计 ${frame?.crowd?.[id]?.total ?? 0} 分`),
      meter,
      node('small', `${Math.round(heat * 10) / 10} / 12`)
    );
    block.classList.toggle('lit', frame?.focus === id);
    return block;
  }));
}

function drawTicker(target, frame) {
  const active = frame?.active;
  if (active) {
    target.textContent = `${active.name} · ${active.label} · ${Math.round(active.progress * 100)}%`;
    return;
  }
  if (frame?.phase === 'ended') { target.textContent = '巡演落幕 · 记录已封存'; return; }
  if (frame?.pending > 0) { target.textContent = '等待下一幕接播…'; return; }
  target.textContent = frame?.name ? `第 ${frame.scene + 1} 幕 · ${frame.name} · 待演出` : '待演出';
}

function drawAnnouncement(target, frame) {
  const latest = frame?.history?.at(-1);
  if (!latest) { target.textContent = '本幕还在进行，得分将在播完后公布。'; return; }
  const focus = names[latest.focus];
  const zones = latest.zones.map(zone => `${names[zone.id]} +${zone.points}`).join(' · ');
  target.replaceChildren(
    node('strong', `第 ${latest.scene + 1} 幕 · ${latest.name} · ${latest.label}`),
    node('p', `${focus ? `聚光${focus}` : ''} ${zones}`),
    node('p', `本幕 ${latest.points} 分 · 合计 ${latest.tally.points} 分（保底 ${latest.tally.balance}）`)
  );
}

function drawRoll(target, frame) {
  const history = frame?.history ?? [];
  if (!history.length) {
    target.replaceChildren(node('li', '尚无已兑现的幕。', 'muted'));
    return;
  }
  target.replaceChildren(...history.map(entry => node('li',
    `第 ${entry.scene + 1} 幕 ${entry.name} · ${entry.label} · ${entry.points} 分 · 累计 ${entry.tally.points} 分`)));
}

function drawScores(target, frame) {
  if (!frame || frame.announced === 0) {
    target.replaceChildren(
      node('strong', '待第一幕播完'),
      node('p', '各区得分与累计只在本幕八百毫秒播完后公布。')
    );
    return;
  }
  const tally = frame.tally;
  const note = frame.ended ? '六幕已全部兑现。'
    : frame.active ? `第 ${frame.active.scene + 1} 幕计分中，播完再公布。`
    : `已兑现 ${frame.announced} 幕，待接播 ${frame.pending} 幕。`;
  target.replaceChildren(
    node('strong', `${tally.points} 分`),
    node('p', `保底 ${tally.balance} · ${tally.rank}`),
    node('p', note)
  );
}

/** 投屏画面只读取公开帧，不接触控台的手牌、试选或牌堆。 */
export function drawCast(ui, frame, stage) {
  drawStage(ui.canvas, frame, stage);
  ui.scene.textContent = !frame
    ? '等待控台'
    : frame.phase === 'ended'
      ? '落幕'
      : frame.active ? `第 ${frame.active.scene + 1} 幕 · ${frame.active.name}` : `第 ${frame.scene + 1} 幕 · ${frame.name}`;
  ui.focus.textContent = frame?.focus ? `聚光 ${names[frame.focus]}` : '聚光待定';
  drawTicker(ui.ticker, frame);
  drawBench(ui.bench, frame);
  drawAnnouncement(ui.announcement, frame);
  drawRoll(ui.roll, frame);
  drawScores(ui.scores, frame);
}
