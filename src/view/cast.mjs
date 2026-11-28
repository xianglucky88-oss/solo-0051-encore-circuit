/** 控台里的投屏面板：开关、布景与连接状态，全都不写入演出与战报。 */
export function drawCastPanel(ui, frame, connected, stage) {
  ui.castState.textContent = describe(frame);
  ui.castOpen.setAttribute('aria-pressed', String(connected));
  ui.castOpen.textContent = connected ? '关闭投屏' : '打开投屏';
  ui.castBadge.textContent = connected ? '投屏已连接' : '投屏未连接';
  ui.castBadge.classList.toggle('on', Boolean(connected));
  ui.sceneryToggle.checked = stage.scenery.present;
  ui.sceneryHint.textContent = stage.scenery.present
    ? `布景在 (${Math.round(stage.scenery.x)}, ${Math.round(stage.scenery.y)})，可在台上拖动。`
    : '未放置布景：聚光不会被遮挡。';
}

function describe(frame) {
  if (!frame) return '尚未连上控台。';
  if (frame.active) return `正在播第 ${frame.active.scene + 1} 幕 · ${frame.active.name}`;
  if (frame.phase === 'ended') return '六幕已兑现，投屏停在落幕。';
  if (frame.pending > 0) return `排队 ${frame.pending} 幕，等前幕播完接播。`;
  return `现场停在第 ${frame.scene + 1} 幕。`;
}

