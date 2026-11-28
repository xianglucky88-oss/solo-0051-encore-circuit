import {program} from '../hall/program.mjs';
import {node} from './dom.mjs';
export function drawPlan(target, state, plan) {
  target.replaceChildren();
  if (state.retake !== null) {
    target.append(node('p', `补演幕：第 ${state.retake + 1} 幕 · ${program[state.retake].name}（可试唱第二版）`));
    return;
  }
  if (state.commands.length > 0) return;
  const label = node('label', '开场前指定补演幕 ');
  const select = node('select');
  select.setAttribute('aria-label', '补演幕');
  program.forEach((scene, index) => {
    const option = node('option', `第 ${index + 1} 幕 · ${scene.name}`);
    option.value = String(index);
    select.append(option);
  });
  const button = node('button', '指定补演幕');
  button.type = 'button';
  button.addEventListener('click', () => plan(Number(select.value)));
  label.append(select);
  target.append(label, button);
}
