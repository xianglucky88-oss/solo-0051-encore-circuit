import {node} from './dom.mjs';
import {styles} from '../act/catalog.mjs';
import {drawStaticBoard, styleName} from './stage.mjs';
export function drawScenery(target, model) {
  const {current, pending, stage, previewStyle, actions} = model;
  target.replaceChildren();
  target.append(node('h2', '自订布景'));
  if (!current && !pending) {
    target.append(node('p', '本场为普通场，照常演出。可导入本地布景文件，下一场开场时确认使用。', 'muted'));
  } else if (current) {
    const status = node('p', `本场已确认布景：${current.name} · ${current.width}×${current.height} 格 · ${current.beats} 拍换景`, 'scenery-live');
    target.append(status);
  }
  if (pending) {
    target.append(node('p', `待开场布景：${pending.name}（开启新场或导入其战报时启用，当前演出摆位保持原样）。`, 'scenery-pending'));
  }
  const layout = pending ?? current;
  if (layout) {
    const styleBar = node('div', undefined, 'style-bar');
    for (const style of Object.keys(styles)) {
      const button = node('button', styleName(style), previewStyle === style ? 'primary' : '');
      button.type = 'button';
      button.addEventListener('click', () => actions.pickStyle(style));
      styleBar.append(button);
    }
    const goals = Object.fromEntries(layout.props.map(prop => [prop.id, prop.targets[previewStyle]]));
    const board = node('div');
    drawStaticBoard(board, layout, pending ? Object.fromEntries(layout.props.map(prop => [prop.id, prop.start])) : stage, goals);
    const legend = node('p', `预览曲风 ${styleName(previewStyle)} 的目标位；方块为固定障碍，圆形为移动道具。`, 'muted');
    target.append(styleBar, board, legend);
  }
  const fileRow = node('div', undefined, 'scenery-files');
  const loadLabel = node('label', undefined, 'file');
  const fileInput = node('input');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';
  fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (file) actions.loadScenery(file);
  });
  loadLabel.append(node('span', '导入布景文件'), fileInput);
  const template = node('button', '下载布景模板');
  template.type = 'button';
  template.addEventListener('click', actions.downloadTemplate);
  fileRow.append(loadLabel, template);
  if (pending) {
    const discard = node('button', '撤下待开场布景');
    discard.type = 'button';
    discard.addEventListener('click', actions.discardPending);
    fileRow.append(discard);
  }
  target.append(fileRow);
}
