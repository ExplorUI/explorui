// Trusted renderer, independent of Hugo and page discovery.
import {validate,evaluateRules,evaluateGraph,calculate,filterEvents,transitionsFrom} from './interactive-core.mjs';
import {renderV2} from './interactive-v2-views.mjs';
function el(tag,content){const n=document.createElement(tag);if(content!==undefined)n.textContent=content;return n;}
function button(label,fn){const b=el('button',label);b.type='button';b.addEventListener('click',fn);return b;}
function labelled(parent,label,control){const l=el('label');l.append(el('span',label),control);parent.append(l);}
function select(choices,initial){const s=el('select');for(const o of choices){const n=el('option',o.label);n.value=o.id;s.append(n);}s.value=initial;return s;}
// A single, trusted attribution per document, outside the caller-owned mount.
function ensureCredit(doc){
  if(doc.querySelector('a[data-explorui-credit]')||!doc.body)return;
  const link=doc.createElement('a');
  link.className='explorui-credit';link.dataset.exploruiCredit='';
  link.href='https://explorui.dev/';
  const logo=doc.createElement('img');
  logo.src=new URL('../brand/explorui-logo.png',import.meta.url).href;
  logo.alt='';logo.width=32;logo.height=32;
  link.append(logo,doc.createTextNode('Powered by ExplorUI'));
  (doc.querySelector('main')||doc.body).append(link);
}
export function render(host,spec){
  validate(spec);
  ensureCredit(host.ownerDocument);
  if(spec.schemaVersion===2){renderV2(host,spec);return;}
  const panel=el('div');panel.className='explorui__controls';
  const status=el('p');status.className='explorui__status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const content=el('div');content.className='explorui__results';
  let reset;
  switch(spec.type){
    case 'requirements-explorer':case 'trust-boundary-simulator':{
      const state=new Map(), controls=new Map();const update=()=>{status.textContent=evaluateRules(spec,state);};
      for(const i of spec.inputs){const s=select(i.options,i.initial);controls.set(i.id,s);state.set(i.id,i.initial);labelled(panel,i.label,s);s.addEventListener('change',()=>{state.set(i.id,s.value);update();});}
      reset=()=>{for(const i of spec.inputs){state.set(i.id,i.initial);controls.get(i.id).value=i.initial;}update();};update();break;
    }
    case 'evidence-timeline':{
      const s=select([{id:'',label:'All evidence'},...spec.categories],'');labelled(panel,'Filter by evidence category',s);
      function update(){const events=filterEvents(spec,s.value);const list=el('ol');list.className='explorui__timeline';list.setAttribute('role','list');for(const e of events){const item=el('li');const d=el('details'),h=el('summary',e.time+' — '+e.title);d.append(h,el('p',e.detail),el('p','Provenance: '+e.source));item.append(d);list.append(item);}content.replaceChildren(list);status.textContent=events.length+' event(s) shown.';}
      s.addEventListener('change',update);reset=()=>{s.value='';update();};update();break;
    }
    case 'dependency-graph':{
      const roots=spec.nodes.filter(n=>!n.requires.length),enabled=new Set(roots.map(n=>n.id)),controls=new Map();
      function update(){const values=evaluateGraph(spec,enabled);const list=el('ul');list.className='explorui__graph';for(const n of spec.nodes){const item=el('li');item.append(el('strong',n.label+' — '+(values.get(n.id)?'supported':'not supported')));if(n.requires.length)item.append(el('p','Depends on: '+n.requires.map(k=>spec.nodes.find(x=>x.id===k).label).join(', ')));list.append(item);}content.replaceChildren(list);status.textContent=spec.nodes.filter(n=>values.get(n.id)).length+' of '+spec.nodes.length+' nodes supported.';}
      for(const n of roots){const c=el('input');c.type='checkbox';c.checked=true;controls.set(n.id,c);labelled(panel,n.label,c);c.addEventListener('change',()=>{if(c.checked)enabled.add(n.id);else enabled.delete(n.id);update();});}
      reset=()=>{for(const n of roots){enabled.add(n.id);controls.get(n.id).checked=true;}update();};update();break;
    }
    case 'protocol-state-explorer':{
      let state=spec.initial; const choices=el('div');choices.className='explorui__actions';const s=el('select');labelled(panel,'Available transition',s);const go=button('Apply transition',()=>{const t=transitionsFrom(spec,state)[Number(s.value)];if(t){state=t.to;update();}});choices.append(go);panel.append(choices);
      function update(){const available=transitionsFrom(spec,state);s.replaceChildren();available.forEach((t,i)=>{const o=el('option',t.label);o.value=String(i);s.append(o);});s.disabled=go.disabled=!available.length;status.textContent='Current state: '+spec.states.find(x=>x.id===state).label+(available.length?'':' (no outgoing transition)');}
      reset=()=>{state=spec.initial;update();};update();break;
    }
    case 'parameter-calculator':{
      const state=new Map(),controls=new Map();
      function update(){const n=calculate(spec,state);status.textContent=n===null?'No valid result for these inputs.':n.toLocaleString('en-GB',{maximumFractionDigits:6})+' '+spec.unit;}
      for(const i of spec.inputs){const c=el('input');c.type='number';c.min=String(i.min);c.max=String(i.max);c.step='1';c.value=String(i.initial);state.set(i.id,i.initial);controls.set(i.id,c);labelled(panel,i.label+' ('+i.min+'–'+i.max+')',c);c.addEventListener('input',()=>{state.set(i.id,c.valueAsNumber);update();});}
      reset=()=>{for(const i of spec.inputs){controls.get(i.id).value=String(i.initial);state.set(i.id,i.initial);}update();};update();break;
    }
  }
  panel.append(button('Reset',reset));host.append(panel,status,content);
}
