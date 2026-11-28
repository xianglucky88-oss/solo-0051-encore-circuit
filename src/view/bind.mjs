import {download} from '../support/download.mjs';
import {replay} from '../run/replay.mjs';
export function bind(ui, controller) {
  ui.boost.addEventListener('change', controller.render);
  ui.play.addEventListener('click', () => controller.commit(controller.selected(), ui.boost.checked));
  ui.rest.addEventListener('click', () => controller.commit(null, false));
  ui.reset.addEventListener('submit', event => {
    event.preventDefault();
    controller.startTour();
  });
  ui.single.addEventListener('click', controller.startSingle);
  ui.export.addEventListener('click', () => download(controller.state()));
  ui.input.addEventListener('change', async () => {
    const file = ui.input.files[0];
    ui.input.value = '';
    if (!file) return;
    const previous = controller.state();
    try {
      if (file.size > 16384) throw new Error('战报文件超过 16 KB。');
      const content = await file.text();
      if (controller.state() === previous) controller.change(() => replay(JSON.parse(content)));
    } catch (error) { ui.status.textContent = error.message; }
  });
}
