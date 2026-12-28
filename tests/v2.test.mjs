import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {validate,decodeSpec} from '../src/interactive-core.mjs';
import {tableRows,rankChoices,functionValue,dashboardView,activeEdges} from '../src/interactive-v2-core.mjs';
const data=new URL('../examples/specs/',import.meta.url);
const spec=id=>JSON.parse(readFileSync(new URL('research-'+id+'.json',data)));
const bad=(id,mutate,pattern)=>{const s=spec(id);mutate(s);assert.throws(()=>validate(s),pattern);};
test('all v2 examples are valid and decode identically',()=>{
  const files=readdirSync(data).filter(f=>f.startsWith('research-'));assert.equal(files.length,21);
  const types=new Set();for(const file of files){const s=JSON.parse(readFileSync(new URL(file,data)));types.add(s.type);assert.deepEqual(decodeSpec(Buffer.from(JSON.stringify(s)).toString('base64')),validate(s));}
  assert.equal(types.size,13);
});
test('reject unknown fields, versions, invalid enum and oversized strings',()=>{
  bad('bar',s=>s.executor='alert(1)',/Invalid/);bad('bar',s=>s.schemaVersion=3,/Invalid|version/i);
  bad('bar',s=>s.kind='custom',/Invalid/);bad('bar',s=>s.title='x'.repeat(501),/Invalid/);
  bad('bar',s=>s.points[0].values[0]=Infinity,/Invalid/);
});
test('chart bounds, width and ordering',()=>{
  bad('bar',s=>s.points[0].values.pop(),/width/);
  bad('line',s=>s.points[1].x=-10,/ordered/);
  bad('stacked',s=>s.points[0].values[0]=-1,/non-negative/);
  bad('bar',s=>s.series[1].id=s.series[0].id,/Duplicate/);
});
test('table sorting, filtering, type and width',()=>{
  const s=spec('table');assert.deepEqual(tableRows(s,'observation',2,false).map(r=>r[0]),['C','A']);
  assert.deepEqual(tableRows(s,'absent'),[]);bad('table',s=>s.rows[0][2]='6',/type/);
  bad('table',s=>s.rows[0].pop(),/width/);
});
test('heatmap dimensions and decision sensitivity',()=>{
  bad('heatmap',s=>s.rows[0].values.pop(),/width/);
  const s=spec('decision');assert.equal(rankChoices(s,new Map([['isolation',8],['simplicity',4]]))[0].label,'Isolated worker');
  assert.equal(rankChoices(s,new Map([['isolation',1],['simplicity',10]]))[0].label,'Shared worker');
  s.choices[1].scores=s.choices[0].scores.slice();assert.deepEqual(rankChoices(s,new Map([['isolation',1],['simplicity',1]])).map(r=>r.index),[0,1]);
  bad('decision',s=>s.criteria[0].weight=0,/Invalid/);
});
test('quiz options and sequence actor references',()=>{
  bad('quiz',s=>s.questions[0].correct='missing',/Unknown/);
  bad('quiz',s=>s.questions[0].options[1].id=s.questions[0].options[0].id,/Duplicate/);
  bad('sequence',s=>s.steps[0].from='missing',/Unknown/);
});
test('architecture assumption changes and references',()=>{
  const s=spec('architecture');assert.deepEqual(activeEdges(s,new Set()).map(e=>e.active),[true,false]);
  assert.deepEqual(activeEdges(s,new Set(['consent'])).map(e=>e.active),[true,true]);
  bad('architecture',s=>s.edges[1].requires=['missing'],/Unknown/);
  bad('architecture',s=>s.nodes[1].x=0,/Overlapping/);
});
test('tree cycles and unknown parents',()=>{
  bad('tree',s=>s.nodes[2].parent='limits',/cycle/);
  bad('tree',s=>s.nodes[1].parent='missing',/Unknown/);
});
test('fixed formula evaluation and parameter ranges',()=>{
  assert.equal(functionValue('linear',10,3),30);assert.equal(functionValue('quadratic',10,2),200);
  assert.ok(Math.abs(functionValue('compound-probability',10,10)-65.13215599)<1e-8);
  assert.equal(functionValue('compound-probability',1,100),100);assert.equal(functionValue('compound-probability',1,0),0);
  bad('linear',s=>s.parameter.initial=21,/range/);
  assert.throws(()=>functionValue('custom',1,1),/Unknown/);
});
test('dashboard projections share filter and metric and reject references',()=>{
  const s=spec('dashboard');assert.equal(dashboardView(s,'','collected').total,18);
  assert.deepEqual(dashboardView(s,'observation','reviewed'),{rows:[{label:'A',value:4},{label:'B',value:7}],total:11});
  bad('dashboard',s=>s.rows[0].category='missing',/Unknown/);
  bad('dashboard',s=>s.views[0].type='script',/Invalid/);
});
test('arbitrary markup remains inert data; executable configuration rejected',()=>{
  const s=spec('code');s.lines[0].text='<img src=x onerror=alert(1)>';assert.equal(validate(s).lines[0].text,s.lines[0].text);
  bad('code',s=>s.lines[0].html='<img>',/Invalid/);
});
