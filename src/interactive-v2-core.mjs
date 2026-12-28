// Portable v2 vocabulary. No DOM, network, dynamic code, or framework dependencies.
const text={type:'string',minLength:1,maxLength:500};
const id={type:'string',pattern:'^[a-z][a-z0-9-]{0,39}$'};
const number={type:'number',minimum:-1000000000,maximum:1000000000};
const nonnegative={type:'number',minimum:0,maximum:1000000000};
const unit={type:'integer',minimum:0,maximum:10};
const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const arr=(items,maxItems=48,minItems=1)=>({type:'array',items,minItems,maxItems});
const common={schemaVersion:{const:2},title:text,summary:text,fallback:arr(text,24)};
const variant=(type,fields)=>obj({...common,type:{const:type},...fields});
const option=obj({id,label:text});
const series=arr(option,8);
const point=obj({label:text,x:number,values:arr(number,8)});
const columns=arr(obj({id,label:text,kind:{enum:['text','number']}}),12);
const cell={oneOf:[text,number]};
const tableFields={columns,rows:arr(arr(cell,12),100)};
const panel=obj({title:text,body:text});
const graphNode=obj({id,label:text,x:{type:'integer',minimum:0,maximum:3},y:{type:'integer',minimum:0,maximum:3}});
const graphEdge=obj({from:id,to:id,label:text,requires:arr(id,8,0)});
const datasetRow=obj({label:text,category:id,values:arr(nonnegative,8)});
const view={oneOf:[obj({type:{const:'metric'},label:text}),obj({type:{const:'chart'},label:text}),obj({type:{const:'table'},label:text})]};
export const schemaV2={
  $schema:'https://json-schema.org/draft/2020-12/schema',
  title:'Declarative interactive publishing v2',
  oneOf:[
    variant('chart',{kind:{enum:['bar','line','scatter','stacked','histogram']},series,points:arr(point,60)}),
    variant('data-table',tableFields),
    variant('heatmap',{columns:arr(text,12),rows:arr(obj({label:text,values:arr(number,12)}),32)}),
    variant('weighted-decision',{criteria:arr(obj({id,label:text,weight:{type:'integer',minimum:1,maximum:10}}),8),choices:arr(obj({label:text,scores:arr(unit,8)}),16)}),
    variant('quiz',{questions:arr(obj({prompt:text,options:arr(option,8,2),correct:id,explanation:text}),20)}),
    variant('flashcards',{cards:arr(obj({front:text,back:text}),32)}),
    variant('panels',{kind:{enum:['tabs','carousel','comparison']},panels:arr(panel,12,2)}),
    variant('sequence-explorer',{actors:arr(option,8,2),steps:arr(obj({from:id,to:id,label:text,detail:text}),32)}),
    variant('architecture-explorer',{nodes:arr(graphNode,16,2),assumptions:arr(option,8,0),edges:arr(graphEdge,32)}),
    variant('tree-explorer',{nodes:arr(obj({id,label:text,parent:{oneOf:[{const:''},id]},detail:text}),48)}),
    variant('code-comparison',{lines:arr(obj({kind:{enum:['context','add','remove']},text:{type:'string',minLength:0,maxLength:500}}),80)}),
    variant('function-plot',{kind:{enum:['linear','quadratic','compound-probability']},parameter:obj({label:text,min:{type:'integer',minimum:0,maximum:100},max:{type:'integer',minimum:1,maximum:100},initial:{type:'integer',minimum:0,maximum:100}}),xMax:{type:'integer',minimum:1,maximum:100}}),
    variant('dashboard',{categories:arr(option,12),metrics:series,rows:arr(datasetRow,60),views:arr(view,8)})
  ]
};
function assert(ok,message){if(!ok)throw new Error(message);}
function index(items){const m=new Map();for(const item of items){assert(!m.has(item.id),'Duplicate identifier: '+item.id);m.set(item.id,item);}return m;}
const sameLength=(rows,len,get)=>rows.every(row=>get(row).length===len);
export function validateV2(spec,matches){
  assert(matches(schemaV2,spec),'Invalid v2 specification (unknown field, type, value or size)');
  switch(spec.type){
    case 'chart':
      index(spec.series);assert(sameLength(spec.points,spec.series.length,p=>p.values),'Chart series width mismatch');
      if(spec.kind==='stacked'||spec.kind==='histogram')assert(spec.points.every(p=>p.values.every(v=>v>=0)),'Stacked/histogram values must be non-negative');
      if(spec.kind==='line'||spec.kind==='scatter')assert(spec.points.every((p,i)=>i===0||p.x>=spec.points[i-1].x),'Numeric x values must be ordered');break;
    case 'data-table':
      index(spec.columns);assert(sameLength(spec.rows,spec.columns.length,r=>r),'Table row width mismatch');
      assert(spec.rows.every(r=>r.every((v,i)=>typeof v===(spec.columns[i].kind==='number'?'number':'string'))),'Table cell type mismatch');break;
    case 'heatmap':assert(sameLength(spec.rows,spec.columns.length,r=>r.values),'Heatmap row width mismatch');break;
    case 'weighted-decision':
      index(spec.criteria);assert(sameLength(spec.choices,spec.criteria.length,c=>c.scores),'Score width mismatch');break;
    case 'quiz':for(const q of spec.questions)assert(index(q.options).has(q.correct),'Unknown correct option');break;
    case 'sequence-explorer':{
      const actors=index(spec.actors);for(const s of spec.steps)assert(actors.has(s.from)&&actors.has(s.to),'Unknown sequence actor');break;
    }
    case 'architecture-explorer':{
      const nodes=index(spec.nodes), assumptions=index(spec.assumptions);
      assert(new Set(spec.nodes.map(n=>n.x+','+n.y)).size===spec.nodes.length,'Overlapping graph nodes');
      for(const e of spec.edges){assert(nodes.has(e.from)&&nodes.has(e.to)&&e.from!==e.to,'Invalid architecture edge');assert(e.requires.every(k=>assumptions.has(k)),'Unknown edge assumption');assert(new Set(e.requires).size===e.requires.length,'Duplicate edge assumption');}break;
    }
    case 'tree-explorer':{
      const nodes=index(spec.nodes);assert(spec.nodes.some(n=>n.parent===''),'Tree has no root');
      for(const n of spec.nodes){const seen=new Set([n.id]);let parent=n.parent;while(parent){assert(nodes.has(parent),'Unknown tree parent');assert(!seen.has(parent),'Tree cycle');seen.add(parent);parent=nodes.get(parent).parent;}}break;
    }
    case 'function-plot':{
      const p=spec.parameter;assert(p.min<=p.initial&&p.initial<=p.max,'Invalid function parameter range');break;
    }
    case 'dashboard':{
      const cats=index(spec.categories);index(spec.metrics);assert(sameLength(spec.rows,spec.metrics.length,r=>r.values),'Dashboard metric width mismatch');
      assert(spec.rows.every(r=>cats.has(r.category)),'Unknown dashboard category');break;
    }
  }
  return spec;
}
export function tableRows(spec,query='',column=0,ascending=true){
  const q=query.toLowerCase();
  return spec.rows.filter(row=>row.some(cell=>String(cell).toLowerCase().includes(q))).map((row,i)=>({row,i})).sort((a,b)=>{
    const x=a.row[column],y=b.row[column],cmp=typeof x==='number'?x-y:String(x).localeCompare(String(y),'en-GB');
    return (ascending?cmp:-cmp)||a.i-b.i;
  }).map(x=>x.row);
}
export function rankChoices(spec,weights){
  const total=spec.criteria.reduce((a,c)=>a+weights.get(c.id),0);
  return spec.choices.map((c,i)=>({label:c.label,index:i,score:c.scores.reduce((a,v,j)=>a+v*weights.get(spec.criteria[j].id),0)/total})).sort((a,b)=>b.score-a.score||a.index-b.index);
}
export function functionValue(kind,x,p){
  switch(kind){case 'linear':return p*x;case 'quadratic':return p*x*x;case 'compound-probability':return 100*(1-Math.pow(1-p/100,x));default:throw new Error('Unknown function');}
}
export function dashboardView(spec,category,metric){
  const i=spec.metrics.findIndex(m=>m.id===metric);
  assert(i>=0,'Unknown dashboard metric');
  const rows=spec.rows.filter(r=>!category||r.category===category).map(r=>({label:r.label,value:r.values[i]}));
  return {rows,total:rows.reduce((a,r)=>a+r.value,0)};
}
export function activeEdges(spec,enabled){return spec.edges.map(e=>({...e,active:e.requires.every(k=>enabled.has(k))}));}
