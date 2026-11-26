import {program} from '../hall/program.mjs';
import {sections} from '../hall/sections.mjs';
import {node} from './dom.mjs';
export function drawProgram(target, current) {
  target.replaceChildren(...program.map((scene, index) => {
    const item = node('li', `${scene.name} · ${sections.find(zone => zone.id === scene.focus).name}`, index === current ? 'current' : '');
    if (index === current) item.setAttribute('aria-current', 'step');
    return item;
  }));
}
