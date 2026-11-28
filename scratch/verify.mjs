import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {preview} from '../src/run/preview.mjs';
import {record} from '../src/run/record.mjs';
import {replay} from '../src/run/replay.mjs';
import {score} from '../src/hall/score.mjs';
import {findAct} from '../src/act/find.mjs';
import {program} from '../src/hall/program.mjs';
import {sections} from '../src/hall/sections.mjs';
import {evaluateOffer, lowestSection} from '../src/hall/rehearsal.mjs';
import {transition} from '../src/hall/transition.mjs';
import {reaction} from '../src/hall/reaction.mjs';

function findViable() {
  for (let seed = 1; seed < 5000; seed++) {
    const s0 = start(seed);
    for (const card of s0.hand) {
      try {
        const planned = step(s0, {id:null, boosted:false, plan:{card, relight:true, floors:{}}});
        if (evaluateOffer(planned).ok) return {seed, card};
      } catch {}
    }
  }
  throw new Error('未找到可行场景');
}
const {seed, card} = findViable();
console.log('可行场景: seed =', seed, '牌 =', findAct(card).name);
const s0 = start(seed);

// 1. 安排排练：占一幕、只领节目原定恢复、退热-3、曲风中断、待演落盘
const planned = step(s0, {id:null, boosted:false, plan:{card, relight:true, floors:{}}});
assert.equal(planned.scene, 1);
assert.equal(planned.previous, null);
assert.equal(planned.stamina, Math.min(8, s0.stamina + program[0].recovery));
const rested = step(s0, {id:null, boosted:false});
assert.ok(planned.stamina < rested.stamina || program[0].recovery === 2, '排练不领休整的额外+2');
for (const zone of sections) assert.equal(planned.crowd[zone.id].heat, 0);
assert.ok(planned.rehearsal?.card === card);
assert.equal(planned.rehearsal.beneficiary, lowestSection(s0.crowd));

// 全场一次：待演期间再安排被拒绝
assert.throws(() => step(planned, {id:null, boosted:false, plan:{card:planned.hand[0], relight:false, floors:{}}}), /已经安排/);
// 待演幕加演拒绝；失败预览不消耗待演
assert.match(preview(planned, {id:card, boosted:true}).error, /不能加演/);
assert.ok(planned.rehearsal);
// 休整位加演仍拒绝
assert.throws(() => step(planned, {id:null, boosted:true}), /不能加演/);

// 2. 下一幕兑现：实际照灯、实得（毛分/让分）、让分后热度
const offer = evaluateOffer(planned);
assert.ok(offer.ok);
const adapted = step(planned, {id:card, boosted:false});
assert.equal(adapted.rehearsal, null);
assert.equal(adapted.rehearsalUsed, true);
const entry = adapted.history.at(-1);
assert.ok(entry.adapted);
assert.equal(entry.boosted, false, '改编不用加演');
const helpers = sections.filter(z => z.id !== planned.rehearsal.beneficiary).map(z => z.id);
for (const id of helpers) {
  const d = entry.details.find(x => x.id === id);
  assert.ok(d.give >= 1, '帮场席各让至少1分');
  assert.ok(d.points >= 0, '不能扣成负分');
  assert.equal(d.gross - d.give, d.points);
}
assert.equal(entry.details.reduce((sum, d) => sum + (d.give || 0), 0), 4, '合计让4分');
const ben = entry.details.find(d => d.id === planned.rehearsal.beneficiary);
assert.equal(ben.points, ben.gross + 4, '受益席收到4分');
for (const d of entry.details) {
  const expected = Math.min(12, Math.max(0, planned.crowd[d.id].heat - 2) + Math.ceil(d.points / 2));
  assert.equal(d.heat, expected, '热度按让分后实际分数更新');
}
// 聚光按实际照到的看台计分
const litZones = entry.details.filter(d => d.focus === 2).map(d => d.id);
assert.deepEqual(litZones, [offer.focus]);
assert.equal(adapted.hand.length, 4, '演后照常补牌');

// 3. 兑现后全场不能再排
assert.throws(() => step(adapted, {id:null, boosted:false, plan:{card:adapted.hand[0], relight:false, floors:{}}}), /只能安排一次/);

// 4. 下一幕选其他操作 → 结束安排；未兑现不计使用，之后还能再安排
const declined = step(planned, {id:null, boosted:false});
assert.equal(declined.rehearsal, null);
assert.equal(declined.rehearsalUsed, false);
const rePlan = step(declined, {id:null, boosted:false, plan:{card:declined.hand[0], relight:false, floors:{}}});
assert.ok(rePlan.rehearsal);

// 5. 加演机会保全：独立穷举两条时间线所有相同指令序列
const canEncore = c => Object.values(c).filter(z => z.heat >= 4).length >= 2;
const restC = c => Object.fromEntries(sections.map(z => [z.id, {...c[z.id], heat: Math.max(0, c[z.id].heat - 3)}]));
function playC(c, a, sc, prev) {
  const br = transition(prev, a.style);
  return Object.fromEntries(sections.map(z => {
    const r = reaction(z, c[z.id], a, sc, br, 0);
    return [z.id, {...c[z.id], heat: r.heat}];
  }));
}
function collect(state, variantCrowd) {
  const scene = program[state.scene];
  const act = findAct(card);
  const flags = [];
  const dfs = (index, crowd, st, h, deck, prev) => {
    if (index >= program.length) return;
    if (index >= 3) flags.push(canEncore(crowd));
    const sc = program[index];
    dfs(index + 1, restC(crowd), Math.min(8, st + 2 + sc.recovery), h, deck, null);
    for (const id of h) {
      const a = findAct(id);
      if (a.cost > st) continue;
      const drawn = draw2(h.filter(x => x !== id), deck);
      dfs(index + 1, playC(crowd, a, sc, prev), Math.min(8, st - a.cost + sc.recovery), drawn.hand, drawn.deck, a.style);
    }
  };
  const draw2 = (h, deck) => ({hand: h.concat(deck.slice(0, Math.max(0, 4 - h.length))), deck: deck.slice(Math.max(0, 4 - h.length))});
  const postShow = draw2(state.hand.filter(c => c !== card), state.deck);
  dfs(state.scene + 1, variantCrowd, Math.min(8, state.stamina - act.cost + scene.recovery),
    postShow.hand, postShow.deck, act.style);
  return flags;
}
const origFlags = collect(planned, offer.originalCrowd);
const adaptFlags = collect(planned, offer.adaptedCrowd);
assert.equal(origFlags.length, adaptFlags.length);
let violations = 0;
for (let i = 0; i < origFlags.length; i++) if (origFlags[i] && !adaptFlags[i]) violations++;
assert.equal(violations, 0, '原版能加演的每个未来开场，改编也必须能加演');
console.log(`加演保全：${origFlags.length} 个未来开场，原版可加演 ${origFlags.filter(Boolean).length}，违例 ${violations}`);

// 6. 热度底线达不到 → 无有效改编；兑现时回退为原版照唱
const highFloors = Object.fromEntries(helpers.map(id => [id, 12]));
const strict = step(s0, {id:null, boosted:false, plan:{card, relight:true, floors: highFloors}});
assert.equal(evaluateOffer(strict).ok, false);
const fallback = step(strict, {id:card, boosted:false});
assert.equal(fallback.rehearsal, null);
assert.equal(fallback.history.at(-1).adapted, undefined);
const normalPlay = step(step(s0, {id:null, boosted:false}), {id:card, boosted:false});
assert.equal(score(fallback.crowd).points, score(normalPlay.crowd).points);

// 7. 战报：待演可序列化并还原接着选；完整走场重放还原实际版本
const restored = replay(JSON.parse(JSON.stringify(record(planned))));
assert.ok(restored.rehearsal?.card === card, '关页停在待演时能接着选');
const full = step(restored, {id:card, boosted:false});
assert.deepEqual(replay(record(full)), full);
assert.ok(record(full).commands.at(-1).adapted);

// 8. 旧战报（version 1 无新字段）照常重放
const legacy = replay({version:1, seed, commands:[{id:null, boosted:false}, {id:card, boosted:false}]});
assert.equal(legacy.scene, 2);
assert.equal(legacy.rehearsalUsed, false);
assert.throws(() => replay({version:2, seed, commands:[]}), /版本/);

// 9. 末幕不能安排
let end = start(seed);
for (let i = 0; i < 5; i++) end = step(end, {id: end.hand.find(id => findAct(id).cost <= end.stamina) ?? null, boosted:false});
assert.equal(end.scene, 5);
assert.throws(() => step(end, {id:null, boosted:false, plan:{card:end.hand[0], relight:false, floors:{}}}), /没有紧接的下一幕/);

// 10. 预览等于实际（确认前亮出实际照灯、实得和热度）
const pv = preview(planned, {id:card, boosted:false});
assert.deepEqual(pv.last, full.history.at(-1));
assert.equal(pv.result.points, score(full.crowd).points);

// 11. 无效指令
assert.throws(() => step(s0, {id:null, boosted:false, plan:{card:'not-a-card', relight:false, floors:{}}}), /不在手牌|牌组/);
assert.throws(() => step(s0, {id:card, boosted:false, plan:{card, relight:false, floors:{}}}), /幕间/);
assert.throws(() => step(s0, {id:null, boosted:false, plan:{card, relight:false, floors:{ring:99}}}), /热度底线/);

console.log('全部核心约定验证通过 ✔');
