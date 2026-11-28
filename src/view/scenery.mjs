import {centerScenery, moveScenery, placeScenery} from '../cast/scenery.mjs';
import {canvasToWorld} from '../cast/stage.mjs';

/** 布景的开关与拖动只改舞台摆位，不触碰演出、战报或手牌。 */
export function bindScenery(ui, getStage, setStage) {
  ui.sceneryToggle.addEventListener('change', () => setStage(placeScenery(getStage(), ui.sceneryToggle.checked)));
  ui.sceneryCenter.addEventListener('click', () => setStage(centerScenery(getStage())));
  let dragging = false;
  const drag = event => {
    if (!dragging) return;
    setStage(moveScenery(getStage(), canvasToWorld(ui.castPreview, event.clientX, event.clientY)));
  };
  ui.castPreview.addEventListener('pointerdown', event => {
    if (!getStage().scenery.present) return;
    dragging = true;
    ui.castPreview.setPointerCapture?.(event.pointerId);
    drag(event);
  });
  ui.castPreview.addEventListener('pointermove', drag);
  ui.castPreview.addEventListener('pointerup', () => { dragging = false; });
  ui.castPreview.addEventListener('pointercancel', () => { dragging = false; });
}
