// Reusable browser views. All elements and presentation operators are trusted code;
// specification text is never interpreted as markup, CSS, selectors or JavaScript.
import {tableRows,rankChoices,functionValue,dashboardView,activeEdges} from './interactive-v2-core.mjs';
const NS='http://www.w3.org/2000/svg';
function el(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;}
function svg(tag,attrs={},text){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;}
function select(options,initial){const s=el('select');for(const o of options){const n=el('option',o.label);n.value=o.id;s.append(n);}s.value=initial;return s;}
function labelled(parent,label,control){const l=el('label');l.append(el('span',label),control);parent.append(l);}
function button(label,fn){const b=el('button',label);b.type='button';b.addEventListener('click',fn);return b;}
function controls(){const n=el('div');n.className='explorui__controls';return n;}
function results(){const n=el('div');n.className='explorui__results';return n;}
function status(){const n=el('p');n.className='explorui__status';n.setAttribute('role','status');n.setAttribute('aria-live','polite');return n;}
function fmt(n){return typeof n==='number'?n.toLocaleString('en-GB',{maximumFractionDigits:4}):String(n);}
function resetButton(panel,fn){panel.append(button('Reset',fn));}
function makeTable(headers,rows,caption='Data'){
  const wrap=el('div');wrap.className='explorui__table-wrap';const table=el('table');table.className='explorui__table';
  const cap=el('caption',caption);const thead=el('thead'),tr=el('tr');headers.forEach(h=>{const th=el('th',h);th.scope='col';tr.append(th);});thead.append(tr);
  const tbody=el('tbody');for(const row of rows){const r=el('tr');for(const v of row)r.append(el('td',fmt(v)));tbody.append(r);}
  table.append(cap,thead,tbody);wrap.append(table);return wrap;
}
function tableDetails(headers,rows){const d=el('details');d.append(el('summary','View chart data'),makeTable(headers,rows,'Chart values'));return d;}
function short(s,max=20){return s.length>max?s.slice(0,max-1)+'…':s;}
function chartSvg(kind,series,points,selected=0){
  const W=640,H=280,L=72,R=20,T=20,B=54,iw=W-L-R,ih=H-T-B;
  const graph=svg('svg',{viewBox:'0 0 640 280',class:'explorui__chart',role:'img','aria-label':kind+' chart; exact values available in data table'});
  if(!points.length){graph.append(svg('text',{x:W/2,y:H/2,'text-anchor':'middle',fill:'currentColor'},'No matching data'));return graph;}
  const stacked=kind==='stacked',numeric=kind==='line'||kind==='scatter';
  const vals=points.map(p=>stacked?p.values.reduce((a,b)=>a+b,0):p.values[selected]);
  let low=Math.min(0,...vals),high=Math.max(0,...vals);if(low===high)high=low+1;
  const sy=v=>T+(high-v)/(high-low)*ih;
  const xs=points.map(p=>p.x),xmin=Math.min(...xs),xmax=Math.max(...xs);
  const band=iw/points.length;
  const sx=(p,i)=>numeric?(xmin===xmax?L+iw/2:L+(p.x-xmin)/(xmax-xmin)*iw):L+(i+.5)*band;
  for(let i=0;i<=4;i++){const v=low+(high-low)*i/4,y=sy(v);graph.append(svg('line',{x1:L,y1:y,x2:W-R,y2:y,class:'explorui__gridline'}),svg('text',{x:L-8,y:y+4,'text-anchor':'end',class:'explorui__axis-label'},fmt(v)));}
  graph.append(svg('line',{x1:L,y1:sy(0),x2:W-R,y2:sy(0),class:'explorui__axis'}));
  if(kind==='line')graph.append(svg('polyline',{points:points.map((p,i)=>sx(p,i)+','+sy(vals[i])).join(' '),class:'explorui__series-0',fill:'none','stroke-width':3,'stroke-linejoin':'round'}));
  for(let i=0;i<points.length;i++){
    const p=points[i],x=sx(p,i);
    if(numeric){const n=svg('circle',{cx:x,cy:sy(vals[i]),r:4,class:'explorui__point'});n.append(svg('title',{},p.label+': '+fmt(vals[i])));graph.append(n);}
    else if(stacked){let running=0;p.values.forEach((v,j)=>{const n=svg('rect',{x:x-band*.35,y:sy(running+v),width:band*.7,height:Math.max(0,sy(running)-sy(running+v)),class:'explorui__bar explorui__series-'+j});n.append(svg('title',{},p.label+' / '+series[j].label+': '+fmt(v)));graph.append(n);running+=v;});}
    else{const v=vals[i],n=svg('rect',{x:x-band*.35,y:Math.min(sy(v),sy(0)),width:band*.7,height:Math.abs(sy(v)-sy(0)),class:'explorui__bar explorui__series-0'});n.append(svg('title',{},p.label+': '+fmt(v)));graph.append(n);}
    const step=Math.max(1,Math.ceil(points.length/6));if(i%step===0||i===points.length-1)graph.append(svg('text',{x,y:H-B+22,'text-anchor':'middle',class:'explorui__axis-label'},numeric?fmt(p.x):short(p.label,10)));
  }
  return graph;
}
function chartContent(kind,series,points,selected){
  const wrap=el('div');wrap.append(chartSvg(kind,series,points,selected));
  if(kind==='stacked'){const legend=el('ul');legend.className='explorui__legend';series.forEach((s,i)=>{const item=el('li',s.label),swatch=el('span');swatch.className='explorui__swatch explorui__series-'+i;swatch.setAttribute('aria-hidden','true');item.prepend(swatch);legend.append(item);});wrap.append(legend);}
  const numeric=kind==='line'||kind==='scatter';wrap.append(tableDetails(['Label',...(numeric?['X']:[]),...series.map(s=>s.label)],points.map(p=>[p.label,...(numeric?[p.x]:[]),...p.values])));
  return wrap;
}
function chartView(host,spec){
  const panel=controls(),out=results(),msg=status(),s=select(spec.series,spec.series[0].id);
  function update(){const i=spec.series.findIndex(x=>x.id===s.value);msg.textContent=spec.kind==='stacked'?'All series shown.':spec.series[i].label;out.replaceChildren(chartContent(spec.kind,spec.series,spec.points,i));}
  if(spec.kind!=='stacked'){labelled(panel,'Series',s);s.addEventListener('change',update);resetButton(panel,()=>{s.value=spec.series[0].id;update();});}
  host.append(panel,msg,out);update();
}
function dataTableView(host,spec){
  const panel=controls(),out=results(),msg=status(),query=el('input'),sort=select(spec.columns,spec.columns[0].id),direction=select([{id:'asc',label:'Ascending'},{id:'desc',label:'Descending'}],'asc');query.type='search';query.maxLength=100;
  labelled(panel,'Filter rows',query);labelled(panel,'Sort by',sort);labelled(panel,'Order',direction);
  function update(){const rows=tableRows(spec,query.value,spec.columns.findIndex(c=>c.id===sort.value),direction.value==='asc');out.replaceChildren(makeTable(spec.columns.map(c=>c.label),rows,'Filtered data'));msg.textContent=rows.length+' of '+spec.rows.length+' rows.';}
  query.addEventListener('input',update);sort.addEventListener('change',update);direction.addEventListener('change',update);
  resetButton(panel,()=>{query.value='';sort.value=spec.columns[0].id;direction.value='asc';update();});host.append(panel,msg,out);update();
}
function heatmapView(host,spec){
  const values=spec.rows.flatMap(r=>r.values),lo=Math.min(...values),hi=Math.max(...values);
  const wrap=makeTable(['Row',...spec.columns],spec.rows.map(r=>[r.label,...r.values]),'Heatmap: exact numeric values (darker accent = larger value)');
  const cells=wrap.querySelectorAll('tbody tr');spec.rows.forEach((r,i)=>r.values.forEach((v,j)=>{const level=hi===lo?2:Math.min(4,Math.floor((v-lo)/(hi-lo)*5));cells[i].children[j+1].classList.add('explorui__heat-'+level);}));
  host.append(wrap);
}
function decisionView(host,spec){
  const panel=controls(),out=results(),msg=status(),weights=new Map(),inputs=new Map();
  function update(){const ranked=rankChoices(spec,weights),best=ranked[0].score;msg.textContent='Highest score: '+ranked.filter(r=>Math.abs(r.score-best)<1e-10).map(r=>r.label).join(', ');out.replaceChildren(makeTable(['Option','Weighted score / 10'],ranked.map(r=>[r.label,r.score]),'Ranking'));
    const list=el('ul');list.className='explorui__bars';for(const r of ranked){const item=el('li'),label=el('span',r.label),meter=el('meter');meter.min=0;meter.max=10;meter.value=r.score;meter.setAttribute('aria-label',r.label);item.append(label,meter,el('span',fmt(r.score)));list.append(item);}out.append(list);}
  for(const c of spec.criteria){const wrap=el('div'),control=el('input'),val=el('output',String(c.weight));control.type='range';control.min='1';control.max='10';control.step='1';control.value=String(c.weight);weights.set(c.id,c.weight);inputs.set(c.id,{control,val});labelled(wrap,c.label,control);wrap.append(val);panel.append(wrap);control.addEventListener('input',()=>{weights.set(c.id,Number(control.value));val.textContent=control.value;update();});}
  resetButton(panel,()=>{for(const c of spec.criteria){weights.set(c.id,c.weight);const {control,val}=inputs.get(c.id);control.value=String(c.weight);val.textContent=String(c.weight);}update();});host.append(panel,msg,out);update();
}
function quizView(host,spec){
  const panel=controls(),out=results(),msg=status(),question=el('p'),choices=el('div'),prev=button('Previous',()=>{i--;show();}),next=button('Next',()=>{i++;show();});let i=0,answer='';
  const check=button('Check answer',()=>{const q=spec.questions[i];if(answer)msg.textContent=(answer===q.correct?'Correct. ':'Not quite. ')+q.explanation;});
  function show(){const q=spec.questions[i];question.textContent=q.prompt;answer='';check.disabled=true;choices.replaceChildren();const s=select([{id:'',label:'Choose an answer'},...q.options],'');labelled(choices,'Answer',s);s.addEventListener('change',()=>{answer=s.value;check.disabled=!answer;msg.textContent='Question '+(i+1)+' of '+spec.questions.length;});prev.disabled=i===0;next.disabled=i===spec.questions.length-1;msg.textContent='Question '+(i+1)+' of '+spec.questions.length;}
  panel.append(prev,next,check,button('Reset',()=>{i=0;show();}));out.append(question,choices);host.append(out,panel,msg);show();
}
function flashcardView(host,spec){
  const panel=controls(),msg=status(),out=results();let i=0,flipped=false;
  const prev=button('Previous',()=>{i--;flipped=false;update();}),next=button('Next',()=>{i++;flipped=false;update();}),flip=button('Reveal answer',()=>{flipped=!flipped;update();});
  function update(){const card=spec.cards[i];out.replaceChildren(el('p',flipped?card.back:card.front));flip.textContent=flipped?'Show question':'Reveal answer';flip.setAttribute('aria-pressed',String(flipped));prev.disabled=i===0;next.disabled=i===spec.cards.length-1;msg.textContent='Card '+(i+1)+' of '+spec.cards.length+' — '+(flipped?'answer':'question');}
  panel.append(prev,flip,next,button('Reset',()=>{i=0;flipped=false;update();}));host.append(out,panel,msg);update();
}
function panelView(host,spec){
  const bar=controls(),out=results(),msg=status();let i=0;
  function card(p){const n=el('section');n.className='explorui__tile';n.append(el('h4',p.title),el('p',p.body));return n;}
  if(spec.kind==='comparison'){const choices=spec.panels.map((p,k)=>({id:String(k),label:p.title}));const left=select(choices,'0'),right=select(choices,'1');labelled(bar,'First panel',left);labelled(bar,'Second panel',right);const update=()=>{out.className='explorui__results explorui__tiles';out.replaceChildren(card(spec.panels[Number(left.value)]),card(spec.panels[Number(right.value)]));msg.textContent='Comparing '+spec.panels[Number(left.value)].title+' and '+spec.panels[Number(right.value)].title;};left.addEventListener('change',update);right.addEventListener('change',update);resetButton(bar,()=>{left.value='0';right.value='1';update();});host.append(bar,msg,out);update();return;}
  let tabs=[],prev,next;function update(){out.replaceChildren(card(spec.panels[i]));msg.textContent=(i+1)+' of '+spec.panels.length+' — '+spec.panels[i].title;tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));if(prev){prev.disabled=i===0;next.disabled=i===spec.panels.length-1;}}
  if(spec.kind==='tabs'){tabs=spec.panels.map((p,k)=>button(p.title,()=>{i=k;update();}));bar.append(...tabs);}
  else{prev=button('Previous',()=>{i--;update();});next=button('Next',()=>{i++;update();});bar.append(prev,next);}
  resetButton(bar,()=>{i=0;update();});host.append(bar,msg,out);update();
}
function sequenceView(host,spec){
  const panel=controls(),msg=status(),out=results(),actors=new Map(spec.actors.map(a=>[a.id,a.label]));let i=0;
  const prev=button('Previous step',()=>{i--;update();}),next=button('Next step',()=>{i++;update();});
  function update(){const step=spec.steps[i],flow=el('div');flow.className='explorui__sequence';const arrow=el('span','→');arrow.setAttribute('aria-hidden','true');flow.append(el('strong',actors.get(step.from)),arrow,el('strong',actors.get(step.to)));out.replaceChildren(flow,el('p',step.label),el('p',step.detail));msg.textContent='Step '+(i+1)+' of '+spec.steps.length+': '+actors.get(step.from)+' to '+actors.get(step.to);prev.disabled=i===0;next.disabled=i===spec.steps.length-1;}
  panel.append(prev,next,button('Reset',()=>{i=0;update();}));host.append(panel,msg,out);update();
}
function architectureView(host,spec){
  const panel=controls(),msg=status(),out=results(),enabled=new Set(spec.assumptions.map(a=>a.id)),inputs=new Map(),nodes=new Map(spec.nodes.map(n=>[n.id,n]));
  function update(){
    const edges=activeEdges(spec,enabled),graph=svg('svg',{viewBox:'0 0 640 420',class:'explorui__chart',role:'img','aria-label':'Architecture diagram; edge states described below'});
    const pos=n=>[80+n.x*160,52+n.y*104];
    for(const e of edges){const [x1,y1]=pos(nodes.get(e.from)),[x2,y2]=pos(nodes.get(e.to)),dx=x2-x1,dy=y2-y1,dist=Math.hypot(dx,dy),ux=dx/dist,uy=dy/dist;const a=Math.min(68/Math.max(Math.abs(ux),.001),30/Math.max(Math.abs(uy),.001)),b=dist-a;const tx=x1+ux*b,ty=y1+uy*b,cls=e.active?'explorui__edge-active':'explorui__edge-inactive';graph.append(svg('line',{x1:x1+ux*a,y1:y1+uy*a,x2:tx,y2:ty,class:cls}),svg('path',{d:'M '+(tx-ux*10-uy*5)+' '+(ty-uy*10+ux*5)+' L '+tx+' '+ty+' L '+(tx-ux*10+uy*5)+' '+(ty-uy*10-ux*5),class:cls,fill:'none'}));}
    for(const n of spec.nodes){const [x,y]=pos(n);graph.append(svg('rect',{x:x-68,y:y-29,width:136,height:58,rx:8,class:'explorui__node'}),svg('text',{x,y:y+4,'text-anchor':'middle',class:'explorui__node-label'},short(n.label,17)));}
    const list=el('ul');list.className='explorui__edge-list';for(const e of edges)list.append(el('li',nodes.get(e.from).label+' → '+nodes.get(e.to).label+' · '+e.label+' — '+(e.active?'active':'inactive')));
    out.replaceChildren(graph,list);msg.textContent=edges.filter(e=>e.active).length+' of '+edges.length+' connections active.';
  }
  for(const a of spec.assumptions){const c=el('input');c.type='checkbox';c.checked=true;inputs.set(a.id,c);labelled(panel,a.label,c);c.addEventListener('change',()=>{if(c.checked)enabled.add(a.id);else enabled.delete(a.id);update();});}
  resetButton(panel,()=>{spec.assumptions.forEach(a=>{enabled.add(a.id);inputs.get(a.id).checked=true;});update();});host.append(panel,msg,out);update();
}
function treeView(host,spec){
  const panel=controls(),out=results(),details=[];
  function branch(parent){const list=el('ul');list.className='explorui__tree';list.setAttribute('role','list');for(const node of spec.nodes.filter(n=>n.parent===parent)){const li=el('li'),d=el('details');d.append(el('summary',node.label),el('p',node.detail));const children=spec.nodes.some(n=>n.parent===node.id);if(children)d.append(branch(node.id));details.push(d);li.append(d);list.append(li);}return list;}
  out.append(branch(''));panel.append(button('Expand all',()=>details.forEach(d=>d.open=true)),button('Collapse all',()=>details.forEach(d=>d.open=false)));host.append(panel,out);
}
function codeView(host,spec){
  const panel=controls(),out=results(),msg=status(),toggle=el('input');toggle.type='checkbox';labelled(panel,'Show changed lines only',toggle);
  function update(){const lines=spec.lines.filter(l=>!toggle.checked||l.kind!=='context'),pre=el('pre'),code=el('code');for(const l of lines){const line=el('span',(l.kind==='add'?'+ ':l.kind==='remove'?'− ':'  ')+l.text);line.className='explorui__diff-'+l.kind;code.append(line,document.createTextNode('\n'));}pre.className='explorui__diff';pre.append(code);out.replaceChildren(pre);msg.textContent=lines.length+' lines shown.';}
  toggle.addEventListener('change',update);resetButton(panel,()=>{toggle.checked=false;update();});host.append(panel,msg,out);update();
}
function functionView(host,spec){
  const panel=controls(),out=results(),msg=status(),p=spec.parameter,input=el('input');input.type='range';input.min=String(p.min);input.max=String(p.max);input.step='1';input.value=String(p.initial);labelled(panel,p.label,input);
  function update(){const value=Number(input.value),series=[{id:'y',label:spec.kind==='compound-probability'?'Probability (%)':'y'}],points=Array.from({length:Math.min(spec.xMax,50)+1},(_,i)=>{const x=spec.kind==='compound-probability'?Math.round(spec.xMax*i/Math.min(spec.xMax,50)):spec.xMax*i/Math.min(spec.xMax,50);return {x,label:fmt(x),values:[functionValue(spec.kind,x,value)]};});out.replaceChildren(chartContent('line',series,points,0));msg.textContent=p.label+': '+value+'; at x = '+spec.xMax+', result = '+fmt(functionValue(spec.kind,spec.xMax,value));}
  input.addEventListener('input',update);resetButton(panel,()=>{input.value=String(p.initial);update();});host.append(panel,msg,out);update();
}
function dashboard(host,spec){
  const panel=controls(),out=results(),msg=status(),cat=select([{id:'',label:'All categories'},...spec.categories],''),metric=select(spec.metrics,spec.metrics[0].id);
  labelled(panel,'Category',cat);labelled(panel,'Metric',metric);
  function update(){const view=dashboardView(spec,cat.value,metric.value),selected=spec.metrics.find(m=>m.id===metric.value);out.replaceChildren();for(const v of spec.views){const card=el('section');card.className='explorui__tile';card.append(el('h4',v.label));if(v.type==='metric'){const n=el('p',fmt(view.total)+' '+selected.label);n.className='explorui__metric';card.append(n);}else if(v.type==='chart'){card.append(chartContent('bar',[selected],view.rows.map((r,i)=>({x:i,label:r.label,values:[r.value]})),0));}else card.append(makeTable(['Item',selected.label],view.rows.map(r=>[r.label,r.value]),'Filtered values'));out.append(card);}msg.textContent=view.rows.length+' items; total '+fmt(view.total)+' '+selected.label;}
  cat.addEventListener('change',update);metric.addEventListener('change',update);resetButton(panel,()=>{cat.value='';metric.value=spec.metrics[0].id;update();});host.append(panel,msg,out);update();
}
const renderers=new Map([['chart',chartView],['data-table',dataTableView],['heatmap',heatmapView],['weighted-decision',decisionView],['quiz',quizView],['flashcards',flashcardView],['panels',panelView],['sequence-explorer',sequenceView],['architecture-explorer',architectureView],['tree-explorer',treeView],['code-comparison',codeView],['function-plot',functionView],['dashboard',dashboard]]);
export function renderV2(host,spec){const render=renderers.get(spec.type);if(!render)throw new Error('Unsupported v2 view');render(host,spec);}
