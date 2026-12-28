// Portable, dependency-free specification validation and v1 evaluators.
import {schemaV2,validateV2} from "./interactive-v2-core.mjs";
export {schemaV2} from "./interactive-v2-core.mjs";
const text = {type:'string', minLength:1, maxLength:500};
const id = {type:'string',pattern:'^[a-z][a-z0-9-]{0,39}$'};
const integer = {type:'integer',minimum:0,maximum:1000000};
const obj = (properties) => ({type:'object', properties, required:Object.keys(properties), additionalProperties:false});
const arr = (items,maxItems=24,minItems=1) => ({type:'array',items,minItems,maxItems});
const bool = {type:'boolean'};
const option = obj({id,label:text});
const choice = obj({id,label:text,options:arr(option,12),initial:id});
const common = {schemaVersion:{const:1},title:text,summary:text,fallback:arr(text,24)};
const variant = (type,fields) => obj({...common,type:{const:type},...fields});
const rule = obj({when:arr(obj({input:id,value:id}),12,0),result:text});
const rules = {inputs:arr(choice,8),rules:arr(rule,64),otherwise:text};
export const schema = {
  $schema:'https://json-schema.org/draft/2020-12/schema',
  title:'ExplorUI interactive specification v1',
  oneOf:[
    variant('requirements-explorer',rules),
    variant('trust-boundary-simulator',rules),
    variant('evidence-timeline',{categories:arr(option,12),events:arr(obj({time:text,category:id,title:text,detail:text,source:text}),48)}),
    variant('dependency-graph',{nodes:arr(obj({id,label:text,requires:arr(id,16,0)}),24)}),
    variant('protocol-state-explorer',{states:arr(option,16),initial:id,transitions:arr(obj({from:id,to:id,label:text}),48)}),
    variant('parameter-calculator',{operation:{enum:['sum','product','ratio']},inputs:arr(obj({id,label:text,min:integer,max:integer,initial:integer}),8),unit:text})
  ]
};
function matches(s,v) {
  if ('const' in s && v !== s.const) return false;
  if (s.enum && !s.enum.includes(v)) return false;
  if (s.oneOf && s.oneOf.filter(sub=>matches(sub,v)).length!==1) return false;
  if (s.type==='string') return typeof v==='string' && v.length >= (s.minLength??0) && v.length <= (s.maxLength??Infinity) && (!s.pattern || new RegExp(s.pattern).test(v));
  if (s.type==='boolean') return typeof v==='boolean';
  if (s.type==='number') return typeof v==='number' && Number.isFinite(v) && v>=s.minimum && v<=s.maximum;
  if (s.type==='integer') return Number.isSafeInteger(v) && v>=s.minimum && v<=s.maximum;
  if (s.type==='array') return Array.isArray(v) && v.length>=s.minItems && v.length<=s.maxItems && v.every(x=>matches(s.items,x));
  if (s.type==='object') return v!==null && typeof v==='object' && !Array.isArray(v) && Object.keys(v).length===s.required.length && s.required.every(k=>Object.hasOwn(v,k)&&matches(s.properties[k],v[k]));
  return true;
}
function ensure(ok,message){if(!ok)throw new Error(message);}
function index(items){const m=new Map();for(const item of items){ensure(!m.has(item.id),'Duplicate identifier: '+item.id);m.set(item.id,item);}return m;}
export function validate(spec){
  if(spec?.schemaVersion===2)return validateV2(spec,matches);
  ensure(matches(schema,spec),'Invalid v1 specification (unknown field, type, value or size)');
  switch(spec.type){
    case 'requirements-explorer': case 'trust-boundary-simulator': {
      const inputs=index(spec.inputs);const options=new Map();
      for(const i of spec.inputs){const opts=index(i.options);ensure(opts.has(i.initial),'Invalid initial option: '+i.id);options.set(i.id,opts);}
      for(const rule of spec.rules){const seen=new Set();for(const cond of rule.when){ensure(inputs.has(cond.input)&&options.get(cond.input).has(cond.value),'Unknown rule operand');ensure(!seen.has(cond.input),'Duplicate rule operand');seen.add(cond.input);}}
      break;
    }
    case 'evidence-timeline': {const cats=index(spec.categories);for(const e of spec.events)ensure(cats.has(e.category),'Unknown event category');break;}
    case 'dependency-graph':{
      const nodes=index(spec.nodes); const visiting=new Set(),done=new Set();
      function visit(k){ensure(nodes.has(k),'Unknown dependency: '+k);ensure(!visiting.has(k),'Dependency cycle: '+k);if(done.has(k))return;visiting.add(k);const req=nodes.get(k).requires;ensure(new Set(req).size===req.length,'Duplicate dependency');req.forEach(visit);visiting.delete(k);done.add(k);}
      nodes.forEach((_,k)=>visit(k));break;
    }
    case 'protocol-state-explorer':{const states=index(spec.states);ensure(states.has(spec.initial),'Unknown initial state');const seen=new Set();for(const t of spec.transitions){ensure(states.has(t.from)&&states.has(t.to),'Unknown transition state');const key=JSON.stringify([t.from,t.label]);ensure(!seen.has(key),'Ambiguous transition');seen.add(key);}break;}
    case 'parameter-calculator':index(spec.inputs);for(const i of spec.inputs)ensure(i.min<=i.initial&&i.initial<=i.max,'Initial number out of range');ensure(spec.operation!=='ratio'||spec.inputs.length===2,'Ratio requires exactly two inputs');break;
  }
  return spec;
}
export function evaluateRules(spec,state){return spec.rules.find(r=>r.when.every(c=>state.get(c.input)===c.value))?.result??spec.otherwise;}
export function evaluateGraph(spec,enabled){
  const nodes=index(spec.nodes), results=new Map();
  function visit(k){if(results.has(k))return results.get(k);const n=nodes.get(k);const yes=n.requires.length?n.requires.every(visit):enabled.has(k);results.set(k,yes);return yes;}
  spec.nodes.forEach(n=>visit(n.id));return results;
}
export function calculate(spec,values){
  const nums=spec.inputs.map(i=>values.get(i.id));
  if(nums.some((n,k)=>!Number.isSafeInteger(n)||n<spec.inputs[k].min||n>spec.inputs[k].max))return null;
  const result=spec.operation==='sum'?nums.reduce((a,b)=>a+b,0):spec.operation==='product'?nums.reduce((a,b)=>a*b,1):nums[1]===0?NaN:nums[0]/nums[1];
  return Number.isFinite(result)&&Math.abs(result)<=Number.MAX_SAFE_INTEGER?result:null;
}
export function filterEvents(spec,category){return spec.events.filter(e=>category===''||e.category===category);}
export function transitionsFrom(spec,state){return spec.transitions.filter(t=>t.from===state);}
export function decodeSpec(encoded){
  ensure(typeof encoded==='string'&&encoded.length<=131072,'Specification too large');
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)));
}
