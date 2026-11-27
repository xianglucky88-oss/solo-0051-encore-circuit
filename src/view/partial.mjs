import {node} from './dom.mjs';
import {commandLabel} from '../run/partial.mjs';
import {program} from '../hall/program.mjs';

function clearNode(target) {
  target.replaceChildren();
  return target;
}

function sceneTitle(index) {
  const scene = program[index];
  return `第 ${index + 1} 幕${scene ? ` · ${scene.name}` : ''}`;
}

export function drawPartialResult(target, result) {
  clearNode(target);
  if (!result) {
    target.append(node('p', '粘贴或录入手抄的部分战报（version 2），核对相容演法后可保留原场继续。'));
    return;
  }
  if (result.status === 'conflict') {
    target.className = 'partial-result conflict';
    target.append(node('h3', `没有相容演法：${result.sceneLabel}第一次接不上`));
    const list = node('ul');
    for (const conflict of result.conflicts) {
      list.append(node('li', `${commandLabel(conflict.command)}：${conflict.message}`));
    }
    target.append(list);
    return;
  }
  const perScene = node('ul');
  for (const item of result.perScene) {
    if (item.determined) {
      perScene.append(node('li', `${sceneTitle(item.sceneIndex)}：可确定 → ${commandLabel(item.command)}`));
    } else {
      perScene.append(node('li', `${sceneTitle(item.sceneIndex)}：仍有 ${item.options.length} 种选择（${item.options.map(commandLabel).join('、')}）`));
    }
  }
  target.append(node('h3', `共 ${result.variants} 种相容演法`), perScene);
  if (result.status === 'diverged') {
    target.className = 'partial-result diverged';
    target.append(node('p', '状态仍有分歧，暂不能合并为一场继续。差别在：'));
    const differences = node('ul');
    for (const difference of result.differences) differences.append(node('li', difference));
    target.append(differences);
    return;
  }
  target.className = 'partial-result ready';
  target.append(node('p', '有序手牌、待抽队列、体力、上次曲风、加演消耗、各席热度和累计均一致，可保留原来在玩的场继续演出。'));
}
