import {program} from '../hall/program.mjs';
import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {stakeRate} from '../hall/guarantee.mjs';
import {node} from './dom.mjs';

function describe(action) {
  const scene = program[action.scene];
  if (!scene) return '已落幕';
  if (action.id === null) return `${scene.name} · 休整一幕`;
  const act = findAct(action.id);
  return `${scene.name} · 演出《${act.name}》${styles[act.style]}${action.boosted ? '（加演）' : ''}`;
}

export function drawGuardians(select, survey, chosen) {
  const previous = chosen ?? select.value;
  select.replaceChildren(...(survey?.candidates ?? []).map(zone => {
    const option = node('option', `${zone.name}（实得 ${zone.total} 分${zone.feasible ? '' : ' · 不可担保'}）`);
    option.value = zone.id;
    option.disabled = !zone.feasible;
    return option;
  }));
  const pick = survey?.candidates?.find(zone => zone.id === previous && zone.feasible) ?? survey?.buildable?.[0];
  if (pick) select.value = pick.id;
  select.disabled = !survey?.ok || !survey.buildable.length;
}

export function drawRescue(target, survey, pledge) {
  if (!survey) { target.replaceChildren(); target.hidden = true; return; }
  target.hidden = false;
  if (!survey.ok) { target.replaceChildren(node('p', survey.reason)); return; }
  const parts = [];
  parts.push(node('p',
    `《${survey.act.name}》缺 ${survey.short} 点体力，由同一席每缺一点押 ${stakeRate} 分、共押 ${survey.stake} 分补足；唱完照发本幕恢复，救场全场一次，加演照原规则。`));
  const list = node('ul', undefined, 'guarantors');
  for (const zone of survey.candidates) {
    const item = node('li', '');
    item.className = zone.feasible ? 'ok' : 'no';
    item.append(
      node('strong', `${zone.name} · 开唱前实得 ${zone.total} 分`),
      zone.feasible
        ? node('span', zone.plan ? ` · 可担保，救场后按排法可守住 ${zone.plan.result.points} 分` : ' · 可担保')
        : node('span', ` · 不可担保：${zone.reason}`));
    list.append(item);
  }
  parts.push(list);
  const picked = survey.candidates.find(zone => zone.id === pledge?.guarantee?.section && zone.feasible);
  if (survey.target === null) {
    parts.push(node('p', '未设落幕目标：开唱前实得够押分即可担保。设了目标才会核算余下幕能否达标。'));
  } else if (picked?.plan?.actions.length) {
    parts.push(node('strong', `${picked.name} 守住 ${survey.target} 分的后续排法`));
    const steps = node('ol', undefined, 'plan');
    for (const action of picked.plan.actions) steps.append(node('li', describe(action)));
    parts.push(steps);
    parts.push(node('p', `照此落幕得 ${picked.plan.result.points} 分，达到 ${survey.target} 分；后续仍由你选曲。`));
  } else if (picked?.plan) {
    parts.push(node('p', `救场结算后有 ${picked.plan.result.points} 分，已在最后一幕达到 ${survey.target} 分。`));
  } else if (!survey.buildable.length) {
    parts.push(node('p', `目标 ${survey.target} 分没有可兑现的担保方，原因见各席说明；换目标或取消担保可返回选曲。`));
  } else {
    parts.push(node('p', `选中的席位达不到 ${survey.target} 分，可换用上面可担保的席位。`));
  }
  parts.push(node('p', '以上只是预览，体力、分数和加演名额都未变动。'));
  target.replaceChildren(...parts);
}
