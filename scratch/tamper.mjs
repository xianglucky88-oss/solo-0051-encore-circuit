import assert from 'node:assert/strict';
import {start} from '../src/run/start.mjs';
import {step} from '../src/run/step.mjs';
import {record} from '../src/run/record.mjs';
import {replay} from '../src/run/replay.mjs';
import {evaluateOffer, lowestSection} from '../src/hall/rehearsal.mjs';
import {sections} from '../src/hall/sections.mjs';
const fullFloors = state => Object.fromEntries(sections.map(z=>z.id).filter(id=>id!==lowestSection(state.crowd)).map(id=>[id,0]));
let seed=1,card;
for(;seed<5000;seed++){const s=start(seed);for(const c of s.hand){try{if(evaluateOffer(step(s,{id:null,boosted:false,plan:{card:c,relight:false,floors:fullFloors(s)}})).ok){card=c;break;}}catch{}}if(card)break;}
const s0=start(seed);
const planned=step(s0,{id:null,boosted:false,plan:{card,relight:false,floors:{}}});
const good=record(planned);
// 合法待演战报可还原
assert.ok(replay(JSON.parse(JSON.stringify(good))).rehearsal);
// 各种篡改
const tamper=(mutator,label)=>{
  const bad=JSON.parse(JSON.stringify(good));
  mutator(bad);
  assert.throws(()=>replay(bad), label);
};
tamper(b=>{b.commands[0].plan.relight='yes';},'relight 非布尔');
tamper(b=>{b.commands[0].plan.floors.ring=99;},'底线越界');
tamper(b=>{b.commands[0].plan.beneficiary='loft';},'受益席非最低');
tamper(b=>{delete b.commands[0].plan.card;},'缺 card');
tamper(b=>{b.commands[0].plan.floors.floor=0;},'底线含受益席');
tamper(b=>{b.commands[0].plan.floors.ring=-1;},'底线为负');
tamper(b=>{b.version=2;},'版本越版');
// 完整走场含 adapted 字段也能重放
const full=step(planned,{id:card,boosted:false});
assert.deepEqual(replay(record(full)),full);
console.log('篡改战报全部被拒绝，合法战报重放一致 ✔');
