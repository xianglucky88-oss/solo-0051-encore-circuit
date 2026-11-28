import {node} from './dom.mjs';
import {initialStage} from '../stage/layout.mjs';
import {styles} from '../act/catalog.mjs';
const palette = ['#81c8bc', '#e4b084', '#b7a9ea', '#ffdf87', '#f29090', '#9cc7ff', '#c3e88d', '#e8a0d8'];
let timer = null;
function clearTimer() {
  if (timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}
function propIndex(layout, id) {
  return Math.max(0, layout.props.findIndex(prop => prop.id === id));
}
function drawBoard(target, layout, stage, options = {}) {
  const {goals = {}, paths = null, time = null} = options;
  target.replaceChildren();
  target.className = 'board';
  target.style.gridTemplateColumns = `repeat(${layout.width}, 1fr)`;
  const positions = paths && time !== null
    ? Object.fromEntries(Object.keys(paths).map(id => [id, paths[id][time]]))
    : (stage ?? {});
  const occupants = new Map();
  for (const [id, cell] of Object.entries(positions)) {
    if (!occupants.has(cell)) occupants.set(cell, []);
    occupants.get(cell).push(id);
  }
  const targets = new Map();
  for (const [id, cell] of Object.entries(goals)) {
    if (!targets.has(cell)) targets.set(cell, []);
    targets.get(cell).push(id);
  }
  const trails = new Map();
  if (paths && time !== null) {
    for (const [id, path] of Object.entries(paths)) {
      path.slice(0, time + 1).forEach((cell, t) => {
        if (!trails.has(cell)) trails.set(cell, []);
        trails.get(cell).push({id, t});
      });
    }
  }
  const blocked = new Set(layout.obstacles);
  const nameOf = Object.fromEntries(layout.props.map(prop => [prop.id, prop.name]));
  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      const key = `${x},${y}`;
      const cell = node('div', undefined, blocked.has(key) ? 'cell obstacle' : 'cell');
      if (blocked.has(key)) {
        cell.append(node('span', '▣', 'obstacle-mark'));
      }
      for (const mark of trails.get(key) ?? []) {
        const dot = node('span', String(mark.t), `trail p${propIndex(layout, mark.id) % palette.length}`);
        dot.title = `${nameOf[mark.id]} · 第 ${mark.t} 拍`;
        cell.append(dot);
      }
      for (const id of targets.get(key) ?? []) {
        cell.append(node('span', nameOf[id].slice(0, 2), 'target'));
      }
      for (const id of occupants.get(key) ?? []) {
        const chip = node('span', nameOf[id].slice(0, 2), `chip p${propIndex(layout, id) % palette.length}`);
        chip.title = nameOf[id];
        cell.append(chip);
      }
      target.append(cell);
    }
  }
}
export function drawStaticBoard(target, layout, stage, goals = {}) {
  drawBoard(target, layout, stage, {goals});
}
export function drawWalk(target, model) {
  clearTimer();
  const {layout, stage, paths, goals, beats, title} = model;
  target.replaceChildren();
  target.append(node('h3', title));
  const board = node('div');
  const controls = node('div', undefined, 'walk-controls');
  const label = node('span', `第 0 / ${beats} 拍`, 'beat-label');
  const slider = node('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(beats);
  slider.value = '0';
  slider.setAttribute('aria-label', '换景拍数');
  const playButton = node('button', '播放走位', 'primary');
  playButton.type = 'button';
  let time = 0;
  const paint = () => {
    drawBoard(board, layout, stage, {goals, paths, time});
    label.textContent = `第 ${time} / ${beats} 拍`;
    slider.value = String(time);
  };
  slider.addEventListener('input', () => {
    clearTimer();
    playButton.textContent = '播放走位';
    time = Number(slider.value);
    paint();
  });
  playButton.addEventListener('click', () => {
    if (timer !== null) {
      clearTimer();
      playButton.textContent = '播放走位';
      return;
    }
    if (time >= beats) {
      time = 0;
      paint();
    }
    playButton.textContent = '暂停';
    timer = setInterval(() => {
      time += 1;
      paint();
      if (time >= beats) {
        clearTimer();
        playButton.textContent = '重新播放';
      }
    }, 700);
  });
  controls.append(slider, playButton, label);
  target.append(board, controls);
  paint();
}
export function entryStage(state, index) {
  let stage = initialStage(state.scenery);
  for (let i = 0; i < index; i++) {
    const change = state.history[i].change;
    if (change) stage = Object.fromEntries(Object.entries(change.paths).map(([id, path]) => [id, path[change.beats]]));
  }
  return stage;
}
export function styleName(style) {
  return styles[style] ?? style;
}
