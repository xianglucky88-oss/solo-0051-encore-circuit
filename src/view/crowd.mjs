import {sections} from '../hall/sections.mjs';
import {styles} from '../act/catalog.mjs';
import {node} from './dom.mjs';
export function drawCrowd(target, crowd, contract) {
  const marks = new Map((contract?.seats || []).map(seat => [seat.id, seat]));
  target.replaceChildren(...sections.map(zone => {
    const block = node('article', undefined, 'audience');
    const meter = node('meter');
    meter.max = 12;
    meter.value = crowd[zone.id].heat;
    meter.setAttribute('aria-label', `${zone.name}热度`);
    const seat = marks.get(zone.id);
    const tag = seat ? (seat.fulfilled ? ' · 合约已兑现' : contract.status === 'open' ? ` · 合约凭据${seat.evidence.points}分` : ' · 已签约') : '';
    block.append(node('h3', zone.name + tag), node('p', `偏好 ${styles[zone.favorite]} · ${crowd[zone.id].total} 分`), meter);
    return block;
  }));
}
