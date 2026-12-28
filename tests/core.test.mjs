import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {validate,evaluateRules,evaluateGraph,calculate,filterEvents,transitionsFrom,decodeSpec} from '../src/interactive-core.mjs';
const dir=new URL('../examples/specs/',import.meta.url);
const spec=id=>JSON.parse(readFileSync(new URL(id+'.json',dir),'utf8'));
test('all specifications validate and UTF-8 round-trip',()=>{
  for(const file of readdirSync(dir)){const s=JSON.parse(readFileSync(new URL(file,dir),'utf8'));assert.deepEqual(decodeSpec(Buffer.from(JSON.stringify(s)).toString('base64')),s);}
});
test('unknown version, fields, code and malformed base64 are rejected',()=>{
  const s=spec('conditional-write');for(const x of [{...s,schemaVersion:2},{...s,script:'alert(1)'},{...s,type:'arbitrary-html'}, {...s,title:''}])assert.throws(()=>validate(x));
  assert.throws(()=>decodeSpec('!'));assert.throws(()=>decodeSpec('a'.repeat(131073)));
});
test('conditional write: absent, strong, weak, mismatch, wildcard and missing representation',()=>{
  const s=spec('conditional-write'),state=new Map(s.inputs.map(i=>[i.id,i.initial]));
  assert.match(evaluateRules(s,state),/^Satisfied/);state.set('strength','weak');assert.match(evaluateRules(s,state),/^Failed/);
  state.set('strength','strong');state.set('match','no');assert.match(evaluateRules(s,state),/^Failed/);
  state.set('condition','star');assert.match(evaluateRules(s,state),/^Satisfied/);state.set('exists','no');assert.match(evaluateRules(s,state),/^Failed/);
  state.set('condition','absent');assert.match(evaluateRules(s,state),/^Not applicable/);
});
test('consent policy requires every predicate',()=>{
  const s=spec('broker-consent');
  for(const a of ['yes','no'])for(const b of ['yes','no'])for(const c of ['yes','no']){
    const r=evaluateRules(s,new Map([['classified',a],['policy',b],['consent',c]]));
    assert.equal(r.startsWith('Transfer permitted'),a===b&&b===c&&c==='yes');
  }
});
test('bad rule reference and duplicate choice fail validation',()=>{
  const s=spec('conditional-write');s.rules[0].when[0].input='missing';assert.throws(()=>validate(s),/operand/);
  const t=spec('conditional-write');t.inputs.push(t.inputs[0]);assert.throws(()=>validate(t),/Duplicate/);
});
test('timeline filters preserve source order and reject unknown category',()=>{
  const s=spec('synthetic-timeline');assert.equal(filterEvents(s,'').length,4);
  assert.deepEqual(filterEvents(s,'observation').map(e=>e.time),['09:00','09:06']);
  s.events[0].category='unknown';assert.throws(()=>validate(s),/category/);
});
test('dependency propagation and independent roots',()=>{
  const s=spec('assumptions');const enabled=new Set(['identity','revision','consent']);assert.equal(evaluateGraph(s,enabled).get('execution'),true);
  enabled.delete('revision');const r=evaluateGraph(s,enabled);assert.equal(r.get('execution'),false);assert.equal(r.get('binding'),false);assert.equal(r.get('consent'),true);
  assert.equal(evaluateGraph(s,new Set(['identity','revision','consent'])).get('execution'),true);
});
test('cycles and unknown dependencies rejected',()=>{
  const s=spec('assumptions');s.nodes[0].requires=['execution'];assert.throws(()=>validate(s),/cycle/);
  s.nodes[0].requires=['unknown'];assert.throws(()=>validate(s),/Unknown/);
});
test('state machine permits only authored transitions',()=>{
  const s=spec('proposal-state');assert.deepEqual(transitionsFrom(s,'pending').map(t=>t.to),['approved','rejected']);
  assert.deepEqual(transitionsFrom(s,'approved').map(t=>t.to),['executed','revoked']);assert.deepEqual(transitionsFrom(s,'executed'),[]);
  s.transitions.push({...s.transitions[0]});assert.throws(()=>validate(s),/Ambiguous/);
});
test('calculator bounds, operations and zero-division',()=>{
  const s=spec('token-budget'),v=new Map([['requests',100],['tokens',2000]]);assert.equal(calculate(s,v),200000);
  assert.equal(calculate({...s,operation:'sum'},v),2100);assert.equal(calculate({...s,operation:'ratio'},v),0.05);
  v.set('tokens',0);assert.equal(calculate({...s,operation:'ratio'},v),null);assert.equal(calculate(s,v),0);
  v.set('tokens',-1);assert.equal(calculate(s,v),null);v.set('tokens',NaN);assert.equal(calculate(s,v),null);
});
test('calculator rejects invalid ranges',()=>{const s=spec('token-budget');s.inputs[0].initial=10001;assert.throws(()=>validate(s),/range/);});
