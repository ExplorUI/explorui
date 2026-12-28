// Generate a static, CSP-friendly document with author-supplied text fallbacks.
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {validate} from '../src/index.mjs';
const root=new URL('../',import.meta.url);
const dir=new URL('examples/specs/',root);
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const parts=[];
for(const file of (await readdir(dir)).filter(f=>f.endsWith('.json')).sort()){
 const spec=validate(JSON.parse(await readFile(new URL(file,dir),'utf8')));
 const payload=Buffer.from(JSON.stringify(spec)).toString('base64');
 parts.push('<section class="explorui"><h2>'+escape(spec.title)+'</h2><p>'+escape(spec.summary)+'</p><div data-explorui="'+payload+'"></div><div class="explorui__fallback"><h3>Static explanation</h3><ul>'+spec.fallback.map(f=>'<li>'+escape(f)+'</li>').join('')+'</ul></div></section>');
}
await writeFile(new URL('examples/index.html',root),'<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'"><title>ExplorUI component catalogue</title><link rel="stylesheet" href="../src/explorui.css"><link rel="stylesheet" href="demo.css"><script type="module" src="../src/mount.mjs"></script></head><body><main><h1>ExplorUI component catalogue</h1><p>Synthetic data and illustrative public standards examples. Explore locally; no backend or model is required.</p>'+parts.join('\n')+'<a class="explorui-credit" data-explorui-credit href="https://explorui.dev/"><img src="../brand/explorui-logo.png" alt="" width="32" height="32">Powered by ExplorUI</a></main></body></html>\n');
console.log('Generated '+parts.length+' static examples.');
