import {download} from '../support/download.mjs';
import {replay} from '../run/replay.mjs';
import {start} from '../run/start.mjs';
export function bind(ui, controller) {
  ui.boost.addEventListener('change', controller.render);
  ui.play.addEventListener('click', () => controller.commit(controller.selected(), ui.boost.checked));
  ui.rest.addEventListener('click', () => controller.commit(null, false));
  ui.reset.addEventListener('submit', event => {
    event.preventDefault();
    controller.startNew(ui.seed.valueAsNumber);
  });
  ui.export.addEventListener('click', () => download(controller.state()));
  ui.input.addEventListener('change', async () => {
    const file = ui.input.files[0];
    ui.input.value = '';
    if (!file) return;
    const previous = controller.state();
    try {
      if (file.size > 65536) throw new Error('战报文件超过 64 KB。');
      const content = await file.text();
      if (controller.state() === previous) controller.importReport(JSON.parse(content));
    } catch (error) { ui.status.textContent = error instanceof SyntaxError ? '战报不是有效的 JSON。' : error.message; }
  });
}
