import {node} from './dom.mjs';
import {sections} from '../hall/sections.mjs';
import {findAct} from '../act/find.mjs';
import {styles} from '../act/catalog.mjs';
import {program} from '../hall/program.mjs';
import {evaluateOffer, lowestSection} from '../hall/rehearsal.mjs';

const zoneName = id => sections.find(zone => zone.id === id).name;

function offerLines(offer, beneficiary) {
  if (!offer.ok) {
    return ['当前约定下没有满足全部条件（让分、热度底线、加演保全）的改编；若仍安排，下一幕将结束安排并按原版照唱。'];
  }
  const lines = [`实际照灯：${zoneName(offer.focus)}`];
  for (const detail of offer.details) {
    const tag = detail.id === beneficiary ? '受益席，让入 4 分' : `帮场席，让出 ${detail.give} 分`;
    lines.push(`${zoneName(detail.id)}：毛分 ${detail.gross} → 实得 ${detail.points} 分，演后热度 ${detail.heat}（${tag}）`);
  }
  return lines;
}

export function mountRehearsal(ui, controller) {
  const panel = ui.rehearsePanel;
  let open = false;

  const currentBeneficiary = () => lowestSection(controller.state().crowd);
  const readPlan = () => {
    const state = controller.state();
    const beneficiary = currentBeneficiary();
    const helpers = sections.filter(zone => zone.id !== beneficiary);
    return {
      card: controller.selected(), relight: ui.relight.checked,
      floors: {[helpers[0].id]: ui.floorA.valueAsNumber || 0, [helpers[1].id]: ui.floorB.valueAsNumber || 0}
    };
  };

  function refreshOffer() {
    const plan = readPlan();
    if (!plan.card) {
      ui.rehearseOffer.textContent = '请先选择一首手牌作为专场曲目。';
      return;
    }
    const proposal = controller.previewPlan(plan);
    if (proposal.error) {
      ui.rehearseOffer.textContent = proposal.error;
      return;
    }
    ui.rehearseOffer.replaceChildren(...offerLines(proposal.offer, proposal.beneficiary).map(line => node('p', line)));
  }

  ui.rehearse.addEventListener('click', () => {
    const state = controller.state();
    const selected = controller.selected();
    if (!selected || state.rehearsal || state.rehearsalUsed || state.scene + 1 >= program.length) return;
    const act = findAct(selected);
    const beneficiary = currentBeneficiary();
    const helpers = sections.filter(zone => zone.id !== beneficiary);
    ui.labelA.textContent = `${zoneName(helpers[0].id)} 演后热度底线`;
    ui.labelB.textContent = `${zoneName(helpers[1].id)} 演后热度底线`;
    ui.rehearseBenefit.textContent =
      `曲目《${act.name}》（${styles[act.style]}）· 受益席：${zoneName(beneficiary)}（当前累计最低）· 占一幕，只领节目原定恢复，退热与曲风中断照常`;
    open = true;
    panel.hidden = false;
    refreshOffer();
  });
  for (const input of [ui.floorA, ui.floorB, ui.relight]) input.addEventListener('input', refreshOffer);
  ui.rehearseCancel.addEventListener('click', () => { open = false; panel.hidden = true; });
  panel.addEventListener('submit', event => {
    event.preventDefault();
    const plan = readPlan();
    if (!plan.card) { ui.status.textContent = '请先选择一首手牌作为专场曲目。'; return; }
    controller.change(() => controller.step({id: null, boosted: false, plan}));
    open = false;
    panel.hidden = true;
    ui.relight.checked = false;
    ui.floorA.value = 0;
    ui.floorB.value = 0;
  });

  return {
    render(state) {
      const ended = state.scene === program.length;
      ui.rehearse.disabled = ended || Boolean(state.rehearsal) || state.rehearsalUsed ||
        state.scene + 1 >= program.length || !state.hand.length || !controller.selected();
      if (state.rehearsal) {
        open = false;
        panel.hidden = true;
        ui.boost.checked = false;
      } else if (!open) {
        panel.hidden = true;
      } else if (!controller.selected()) {
        open = false;
        panel.hidden = true;
      } else {
        refreshOffer();
      }
      if (state.rehearsal) {
        const plan = state.rehearsal;
        const act = findAct(plan.card);
        const helpers = sections.filter(zone => zone.id !== plan.beneficiary).map(zone => zone.id);
        const floorText = helpers.map(id => `${zoneName(id)} ≥${plan.floors[id]}`).join('，');
        ui.pending.hidden = false;
        ui.pending.replaceChildren(
          node('strong', `待演专场：下一幕《${act.name}》→ ${zoneName(plan.beneficiary)}`),
          node('p', `让分 4 分（两个帮场席各让至少 1 分，不扣负）· 热度底线：${floorText} · ${plan.relight ? '可挪动聚光' : '保留原灯'} · 不加演`)
        );
      } else {
        ui.pending.hidden = true;
        ui.pending.replaceChildren();
      }
    },
    refreshOffer
  };
}
