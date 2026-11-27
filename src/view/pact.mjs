import {node} from './dom.mjs';
import {styles} from '../act/catalog.mjs';
import {findAct} from '../act/find.mjs';
import {isCopy, baseId} from '../act/copy.mjs';
import {copyHistory} from '../act/copy.mjs';
import {feasiblePlan, pactActive, pactReport} from '../run/pact.mjs';

const styleIds = ['beat', 'lyric', 'craft'];
const sceneName = index => `第${['一', '二', '三', '四', '五', '六'][index]}幕`;

function select(value, options, onChange) {
  const element = node('select');
  for (const option of options) {
    const item = node('option', option.label);
    item.value = String(option.value);
    element.append(item);
  }
  element.value = String(value);
  element.addEventListener('change', () => onChange(element.value));
  return element;
}

function sceneRangeSelect(value, current, onChange) {
  const options = Array.from({length: 6}, (_, index) => ({value: index, label: sceneName(index)}))
    .filter(option => option.value >= current);
  return select(value, options, raw => onChange(Number(raw)));
}

// 开场排定双谱：选起手曲与另一张退到队尾的起手牌。
function drawOpening(target, state, controller) {
  const hand = state.hand;
  const options = hand.map(id => ({value: id, label: `${findAct(id).name}（${styles[findAct(id).style]}）`}));
  const draft = controller.draft('opening', {act: hand[0], returned: hand[1] ?? hand[0]});
  const actSelect = select(draft.act, options, value => {
    draft.act = value;
    if (draft.returned === value) draft.returned = hand.find(id => id !== value) ?? value;
    controller.render();
  });
  const returnOptions = options.filter(option => option.value !== draft.act);
  if (!returnOptions.some(option => option.value === draft.returned)) {
    draft.returned = returnOptions[0]?.value ?? draft.act;
  }
  const returnSelect = select(draft.returned, returnOptions, value => { draft.returned = value; controller.render(); });
  const apply = node('button', '带两份谱开场');
  apply.type = 'button';
  apply.addEventListener('click', () => controller.change(() => controller.setupDouble(draft.act, draft.returned)));
  target.replaceChildren(
    node('h3', '开场双谱（可选）'),
    node('p', '起手曲带两份谱，第二份占用另一张退回待抽队尾的起手牌；不分双谱则直接演出即可。'),
    node('label', '起手曲 '), actSelect,
    node('label', ' 退到队尾的牌 '), returnSelect,
    node('div', ''), apply
  );
}

// 排演约定：两份谱各自的幕次范围 + 第二次可接受的调式，并即时验证合演排法。
function drawPlanning(target, state, controller) {
  const act = findAct(state.setup.actId);
  const draft = controller.draft('pact', {
    firstFrom: state.scene, firstTo: state.scene,
    secondFrom: Math.min(state.scene + 1, 5), secondTo: 5,
    keys: new Set(styleIds)
  });
  const ranges = [{from: draft.firstFrom, to: draft.firstTo}, {from: draft.secondFrom, to: draft.secondTo}];
  const refresh = () => controller.render();
  let plan = null;
  let planError = '';
  try { plan = feasiblePlan(state, ranges, [...draft.keys]); }
  catch (error) { planError = error.message; }

  const planBox = node('p');
  if (plan) {
    planBox.textContent = `合演排法：谱一 ${sceneName(plan.firstScene)} 唱${styles[act.style]}调；谱二 ${sceneName(plan.secondScene)} 唱${styles[plan.key]}调，中间幕次可自由安排。`;
    planBox.className = 'ok';
  } else {
    planBox.textContent = planError || '当前范围与调式凑不出两份谱合演的排法。';
    planBox.className = 'warn';
  }

  const keyToggles = styleIds.map(style => {
    const label = node('label', ` ${styles[style]}`);
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = draft.keys.has(style);
    box.addEventListener('change', () => {
      if (box.checked) draft.keys.add(style); else draft.keys.delete(style);
      refresh();
    });
    label.prepend(box);
    return label;
  });

  const confirm = node('button', '确认约定');
  confirm.type = 'button';
  confirm.disabled = !plan;
  confirm.addEventListener('click', () =>
    controller.change(() => controller.confirmPact(ranges, [...draft.keys])));

  target.replaceChildren(
    node('h3', '排演约定'),
    node('p', `约定 ${act.name} 的两份谱各自登台的幕次范围，并选定第二次可接受的调式。确认前必须看得到两份谱合在一场并都能唱的排法。`),
    node('label', '谱一登台 '),
    sceneRangeSelect(draft.firstFrom, state.scene, value => { draft.firstFrom = value; draft.firstTo = Math.max(draft.firstTo, value); refresh(); }),
    node('span', ' 至 '),
    sceneRangeSelect(draft.firstTo, state.scene, value => { draft.firstTo = Math.max(value, draft.firstFrom); refresh(); }),
    node('div', ''),
    node('label', '谱二登台 '),
    sceneRangeSelect(draft.secondFrom, state.scene, value => { draft.secondFrom = value; draft.secondTo = Math.max(draft.secondTo, value); refresh(); }),
    node('span', ' 至 '),
    sceneRangeSelect(draft.secondTo, state.scene, value => { draft.secondTo = Math.max(value, draft.secondFrom); refresh(); }),
    node('div', ''),
    node('label', '第二次可接受调式'), node('div', ''), ...keyToggles,
    planBox, confirm
  );
}

function drawStatus(target, state, controller) {
  const report = pactReport(state);
  const act = findAct(report.actId);
  const lines = [];
  if (report.pact) {
    const [first, second] = report.pact.ranges;
    lines.push(node('p', `约定：谱一 ${sceneName(first.from)}–${sceneName(first.to)}；谱二 ${sceneName(second.from)}–${sceneName(second.to)}；第二次调式 ${report.pact.keys.map(key => styles[key]).join('、')}`));
    lines.push(node('p', `约定状态：${{active: '生效中', fulfilled: '已履行', released: '已解除'}[report.pact.status]}`));
  } else {
    lines.push(node('p', '当前没有约定：第二份谱的所有合法调式都可选。'));
  }
  for (const copy of report.copies) {
    const stateText = copy.status === 'fulfilled'
      ? `已登台 · 实唱 ${styles[copy.sungKey]}调`
      : copy.status === 'released' ? '约定解除后未登台' : '待登台';
    lines.push(node('p', `谱${copy.copy === 1 ? '一' : '二'}（原调 ${styles[copy.originalKey]}）：${stateText}`));
  }
  if (pactActive(state)) {
    const release = node('button', '解除约定');
    release.type = 'button';
    release.addEventListener('click', () => controller.change(() => controller.releasePact()));
    lines.push(release);
  }
  target.replaceChildren(node('h3', `双谱 · ${act.name}`), ...lines);
}

export function createPactPanel(target, controller) {
  return {
    update(state) {
      const ended = state.scene >= 6;
      const setupDone = Boolean(state.setup);
      if (!setupDone && !ended) return drawOpening(target, state, controller);
      if (setupDone && !state.pact && copyHistory(state.history, state.setup.actId).length === 0 && !ended) {
        return drawPlanning(target, state, controller);
      }
      if (setupDone) return drawStatus(target, state, controller);
      target.replaceChildren();
    }
  };
}

export function keyOptions(state, token) {
  if (!token || !isCopy(token)) return [];
  const act = findAct(baseId(token));
  const sung = copyHistory(state.history, state.setup?.actId).filter(entry => entry.id && isCopy(entry.id));
  const firstDone = sung.length >= 1;
  if (!firstDone) return [act.style];
  const legal = [act.style, ...styleIds.filter(style => style !== act.style && style !== state.previous)];
  if (pactActive(state)) return legal.filter(style => state.pact.keys.includes(style));
  return legal;
}
