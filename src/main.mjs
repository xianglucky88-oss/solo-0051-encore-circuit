import {start} from './run/start.mjs';
import {step} from './run/step.mjs';
import {preview} from './run/preview.mjs';
import {rescueSurvey} from './run/rescue.mjs';
import {findAct} from './act/find.mjs';
import {program} from './hall/program.mjs';
import {save, load} from './support/storage.mjs';
import {bind} from './view/bind.mjs';
import {drawScreen} from './view/screen.mjs';
const ui = Object.fromEntries('boost play rest reset seed export input status round score program crowd hand preview history rescue guardian target rescueToggle'.split(' ').map(id => [id, document.getElementById(id)]));
let state = load() || start(181);
let selected;
ui.seed.value = state.seed;

function readTarget() {
  const raw = ui.target.value.trim();
  if (raw === '') return {value:null, valid:true};
  const value = Number(raw);
  return {value, valid:/^\d+$/.test(raw) && Number.isSafeInteger(value) && value > 0};
}

function surveyFor(id, boosted) {
  if (id === undefined || state.scene >= program.length || state.usedRescue) return null;
  if (findAct(id).cost <= state.stamina) return null;
  const target = readTarget();
  if (!target.valid) return {ok:false, targetInvalid:true, reason:'落幕目标须为正整数，或留空不设目标。'};
  const survey = rescueSurvey(state, id, boosted, target.value);
  survey.options = {section:ui.guardian.value, target:target.value};
  return survey;
}

function chosenSection(survey) {
  if (!survey?.ok) return null;
  return survey.buildable.some(zone => zone.id === ui.guardian.value) ? ui.guardian.value : survey.buildable[0]?.id ?? null;
}

function render() {
  const boosted = ui.boost.checked;
  const survey = selected === undefined ? null : surveyFor(selected, boosted);
  const section = chosenSection(survey);
  if (ui.rescueToggle.checked && !section) ui.rescueToggle.checked = false;
  const canPledge = ui.rescueToggle.checked && Boolean(section);
  const guarantee = canPledge ? {section, target:survey.target, stake:survey.stake} : null;
  const proposal = selected === undefined ? null : preview(state, {id:selected, boosted, ...(guarantee ? {guarantee} : {})});
  if (survey?.targetInvalid) ui.status.textContent = survey.reason;
  drawScreen(ui, state, selected, proposal, survey, {guarantee}, id => {
    selected = id;
    render();
    ui.hand.querySelector('[aria-pressed="true"]')?.focus();
  });
}

function change(next) {
  let result;
  try { result = next(); }
  catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; return; }
  state = result;
  selected = undefined;
  ui.seed.value = state.seed;
  ui.boost.checked = false;
  ui.rescueToggle.checked = false;
  ui.status.textContent = save(state) ? '' : '浏览器无法保存战报，请下载副本。';
  render();
}

function commit(forced) {
  if (forced) { change(() => step(state, forced)); return; }
  if (selected === undefined) return;
  const boosted = ui.boost.checked;
  const survey = surveyFor(selected, boosted);
  const section = chosenSection(survey);
  const guarantee = ui.rescueToggle.checked && section
    ? {section, target:survey.target, stake:survey.stake}
    : null;
  change(() => step(state, {id:selected, boosted, ...(guarantee ? {guarantee} : {})}));
}

bind(ui, {render, change, commit, state:() => state});
render();
