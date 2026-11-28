import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {findAct} from '../src/act/find.mjs';
import {evaluateOffer} from '../src/hall/rehearsal.mjs';
import {record} from '../src/run/record.mjs';
import {replay} from '../src/run/replay.mjs';
import {score} from '../src/hall/score.mjs';
import {program} from '../src/hall/program.mjs';

// 体力不足：手工构造待演状态（体力 0，约定高费牌），兑现应抛错且待演保留
const stormy = start(1);
const expensive = stormy.hand.find(id => findAct(id).cost >= 3);
let planned = step(stormy, {id:null, boosted:false, plan:{card: expensive, relight:false, floors:{}}});
planned = {...planned, stamina: 0};
assert.throws(() => step(planned, {id: expensive, boosted:false}), /体力/);
assert.ok(planned.rehearsal, '体力不足失败不消耗待演');
const moved = step(planned, {id:null, boosted:false});
assert.equal(moved.rehearsal, null);
assert.equal(moved.rehearsalUsed, false);
console.log('体力不足回退验证通过');

// 完整六幕含一次成功排练，落幕后动作拒绝，战报重放一致
let seed = 1, card;
for (; seed < 5000; seed++) {
  const s = start(seed);
  for (const c of s.hand) {
    try { if (evaluateOffer(step(s, {id:null,boosted:false,plan:{card:c,relight:true,floors:{}}})).ok) { card = c; break; } } catch {}
  }
  if (card) break;
}
let g = start(seed);
g = step(g, {id:null, boosted:false, plan:{card, relight:true, floors:{}}});
g = step(g, {id:card, boosted:false});
assert.equal(g.rehearsalUsed, true);
for (let i = 2; i < program.length; i++) {
  const playable = g.hand.find(id => findAct(id).cost <= g.stamina);
  g = playable ? step(g, {id: playable, boosted:false}) : step(g, {id:null, boosted:false});
}
assert.equal(g.scene, program.length);
assert.throws(() => step(g, {id:null, boosted:false}), /落幕/);
assert.throws(() => step(g, {id:g.history[0].id, boosted:false}), /落幕/);
assert.deepEqual(replay(record(g)), g);
console.log('完整六幕总分', score(g.crowd).points, score(g.crowd).rank);

// 待演状态关页重开（走 storage 的 record/replay）后能接着选并兑现
const pending = step(start(seed), {id:null, boosted:false, plan:{card, relight:true, floors:{}}});
const restored = replay(JSON.parse(JSON.stringify(record(pending))));
assert.ok(restored.rehearsal);
const fulfilled = step(restored, {id:card, boosted:false});
assert.equal(fulfilled.rehearsalUsed, true);
console.log('额外边界验证全部通过 ✔');
