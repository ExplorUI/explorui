// User input remains data. No storage, network, HTML insertion or evaluation.
import {decodeSpec,validate,render} from '/src/index.mjs';
const sample=document.querySelector('#sample');
const editor=document.querySelector('#spec');
const run=document.querySelector('#run');
const reset=document.querySelector('#reset');
const status=document.querySelector('#validation');
const preview=document.querySelector('#preview');
const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const maxBytes=65536;
function show(){
  preview.replaceChildren();
  try{
    const raw=editor.value;
    if(raw.length>maxBytes||new TextEncoder().encode(raw).length>maxBytes)throw new Error('Specification exceeds 64 KiB.');
    const spec=validate(JSON.parse(raw));
    const section=node('section');section.className='explorui';
    const mount=node('div');const fallback=node('div');fallback.className='explorui__fallback';
    const list=node('ul');for(const item of spec.fallback)list.append(node('li',item));
    fallback.append(node('h3','Static explanation'),list);
    section.append(node('h2',spec.title),node('p',spec.summary),mount,fallback);
    render(mount,spec);
    preview.append(section);
    status.textContent='Valid v'+spec.schemaVersion+' '+spec.type+'. Preview updated.';
    status.dataset.error='false';
    editor.removeAttribute('aria-invalid');
  }catch(error){
    status.textContent='Cannot render: '+String(error.message||error).slice(0,300);
    status.dataset.error='true';
    editor.setAttribute('aria-invalid','true');
    preview.append(node('p','No preview. Correct the JSON and select Validate & render.'));
  }
}
function load(){
  const spec=decodeSpec(sample.selectedOptions[0].dataset.spec);
  editor.value=JSON.stringify(spec,null,2);
  show();
}
const requested=new URLSearchParams(location.search).get('example');
if(Array.from(sample.options).some(o=>o.value===requested))sample.value=requested;
sample.addEventListener('change',load);
run.addEventListener('click',show);
reset.addEventListener('click',load);
editor.addEventListener('input',()=>{
  preview.replaceChildren(node('p','Preview cleared. Select Validate & render to apply your edits.'));
  status.textContent='Unvalidated changes.';
  status.dataset.error='false';
  editor.removeAttribute('aria-invalid');
});
sample.disabled=run.disabled=reset.disabled=false;
load();
