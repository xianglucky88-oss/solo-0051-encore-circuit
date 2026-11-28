import {sections} from '../hall/sections.mjs';
import {rhythmBeats, rhythmKeys, RHYTHM_DURATION, RHYTHM_WINDOW, RHYTHM_POINTS,
  judgeRhythm, encoreReady} from '../hall/rhythm.mjs';
import {node} from './dom.mjs';

const keyOfZone = Object.fromEntries(Object.entries(rhythmKeys).map(([key, zone]) => [zone, key]));

export function mountRhythm(ui, controller) {
  let session = null;

  function teardown() {
    if (!session) return;
    cancelAnimationFrame(session.frame);
    document.removeEventListener('keydown', session.onKey);
    document.removeEventListener('visibilitychange', session.onVisibility);
    window.removeEventListener('pagehide', session.onPageHide);
    session = null;
  }

  function drawLanes(elapsed, pressed) {
    const {verdict} = judgeRhythm(pressed);
    ui.rhythmLanes.replaceChildren(...rhythmBeats.map(beat => {
      const zone = sections.find(item => item.id === beat.zone);
      const laneVerdict = verdict.filter(item => item.zone === beat.zone);
      const hit = laneVerdict.some(item => item.hit);
      const lane = node('article', undefined, `lane ${hit ? 'hit' : ''} ${elapsed >= beat.at ? 'due' : ''}`);
      lane.append(
        node('h3', `${zone.name} · 按 ${keyOfZone[beat.zone].toUpperCase()}`),
        node('p', `拍点 ${beat.at}ms · 容差 ±${RHYTHM_WINDOW}ms`),
        node('p', hit ? `命中 +${RHYTHM_POINTS} 分`
          : laneVerdict.length ? `已击拍 ${laneVerdict.length} 次，暂未命中`
          : elapsed > beat.at + RHYTHM_WINDOW ? '拍点已错过' : '等待拍点'));
      return lane;
    }));
  }

  function drawTapping(pending, elapsed) {
    const act = controller.actName(pending.id);
    ui.rhythmTitle.textContent = `击拍应援 · ${act}`;
    ui.rhythmTip.textContent = `应援共 ${RHYTHM_DURATION} 毫秒，拍点可见；离开页面的时间不计入拍窗。`;
    ui.rhythmLog.textContent = `已进行 ${elapsed} / ${RHYTHM_DURATION} 毫秒 · 击拍 ${pending.pressed.length} 次`;
    ui.rhythmActions.replaceChildren();
    drawLanes(elapsed, pending.pressed);
  }

  function drawChoice(pending) {
    const act = controller.actName(pending.id);
    const hitCount = pending.rhythm.filter(item => item.points > 0).length;
    const gained = pending.rhythm.reduce((sum, item) => sum + item.points, 0);
    ui.rhythmTitle.textContent = `应援结算 · ${act}`;
    ui.rhythmTip.textContent = `命中 ${hitCount} 个看台，实得 ${gained} 分，热度已按退热与升温规则更新。`;
    ui.rhythmLanes.replaceChildren(...sections.map(zone => {
      const item = pending.rhythm.find(rhythm => rhythm.id === zone.id);
      const lane = node('article', undefined, `lane ${item.points > 0 ? 'hit' : 'miss'}`);
      lane.append(node('h3', zone.name),
        node('p', item.points > 0 ? `命中 +${item.points} 分` : '未命中，无加分'),
        node('p', `应援后热度 ${controller.heatOf(zone.id)} / 12`));
      return lane;
    }));
    const eligible = encoreReady(controller.crowd());
    ui.rhythmLog.textContent = eligible
      ? '当前热度满足加演条件（两个看台达到 4 点），可申请加演。'
      : '当前热度未达加演条件，本幕只能普通结算。';
    const yes = node('button', '申请加演后结算', 'primary');
    yes.type = 'button';
    yes.disabled = !eligible;
    yes.addEventListener('click', () => controller.resolve(true));
    const no = node('button', '不加演，直接结算');
    no.type = 'button';
    no.addEventListener('click', () => controller.resolve(false));
    ui.rhythmActions.replaceChildren(yes, no);
  }

  function startTapping(initialElapsed = 0) {
    teardown();
    const state = controller.state();
    const pending = state.pending;
    let elapsed = initialElapsed;
    let last = performance.now();
    ui.rhythm.hidden = false;
    drawTapping(pending, elapsed);

    const onKey = event => {
      const zone = rhythmKeys[event.key.toLowerCase()];
      if (!zone || event.repeat) return;
      event.preventDefault();
      const now = controller.state().pending;
      if (!now || now.stage !== 'tapping') return;
      const time = Math.max(0, Math.min(RHYTHM_DURATION, elapsed));
      controller.press([zone, time]); // 内部会立即存档，关页也能保留这笔击拍
    };
    const onVisibility = () => {
      if (document.hidden) {
        controller.persist();
      } else {
        last = performance.now(); // 隐藏经过的时间不并入应援计时
      }
    };
    const onPageHide = () => controller.persist();
    const tick = now => {
      const current = controller.state().pending;
      if (!current) { teardown(); ui.rhythm.hidden = true; return; }
      if (current.stage === 'choice') { teardown(); drawChoice(current); return; }
      elapsed = Math.min(RHYTHM_DURATION, elapsed + (now - last));
      last = now;
      drawTapping(current, elapsed);
      if (elapsed >= RHYTHM_DURATION) {
        controller.finish();
        return;
      }
      if (session) session.frame = requestAnimationFrame(tick);
    };
    session = {frame:0, onKey, onVisibility, onPageHide};
    session.frame = requestAnimationFrame(tick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide, {once:true});
  }

  function sync() {
    const pending = controller.state().pending;
    if (!pending) { teardown(); ui.rhythm.hidden = true; return; }
    if (pending.stage === 'tapping') startTapping();
    else { teardown(); ui.rhythm.hidden = false; drawChoice(pending); }
  }

  return {sync, teardown};
}
