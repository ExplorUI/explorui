import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const read=p=>readFile(new URL(p,root));
const pages=['index.html','components/index.html','playground/index.html','docs/index.html','schemas/index.html'];
test('static docs build is deterministic, self-contained and publishes only permitted files',async()=>{
  const build=()=>execFileSync(process.execPath,['scripts/build-site.mjs'],{cwd:fileURLToPath(root)});
  build();
  const first=await Promise.all(pages.map(p=>read('dist/'+p)));
  build();
  for(let i=0;i<pages.length;i++)assert.deepEqual(await read('dist/'+pages[i]),first[i]);
  assert.deepEqual((await readdir(new URL('dist/',root))).sort(),['LICENSE','badges','brand','components','docs','examples','explorui-logo.png','index.html','playground','playground.mjs','schemas','site.css','src']);
  for(const file of await readdir(new URL('src/',root)))assert.deepEqual(await read('dist/src/'+file),await read('src/'+file));
  for(const file of await readdir(new URL('schemas/',root)))assert.deepEqual(await read('dist/schemas/'+file),await read('schemas/'+file));
  assert.deepEqual(await read('dist/LICENSE'),await read('LICENSE'));
  assert.deepEqual(await read('dist/explorui-logo.png'),await read('brand/explorui-logo.png'));
  for(const p of pages){
    const html=(await read('dist/'+p)).toString();
    assert.match(html,/Content-Security-Policy/);
    assert.equal((html.match(/<a\b[^>]*data-explorui-credit href=/g)||[]).length,1);
    assert.match(html,/data-explorui-credit href="https:\/\/explorui.dev\/"/);
    assert.match(html,/connect-src &#39;none&#39;/);
    assert.doesNotMatch(html,/unsafe-inline|unsafe-eval/);
    assert.doesNotMatch(html,/<script(?![^>]*src="\/)/);
    for(const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[?#][^"]*)?"/g)){
      const target=m[1].endsWith('/')?m[1]+'index.html':m[1];
      assert.ok((await read('dist'+target)).length,'Broken local link: '+target);
    }
  }
  const home=first[0].toString();
  assert.equal((home.match(/data-explorui="/g)||[]).length,7);
  for(const id of ["research-architecture","research-decision","research-compound-probability","synthetic-timeline","proposal-state","research-quiz"])assert.ok(home.includes("id=\"home-"+id+"\""));
  const catalogue=first[1].toString();
  assert.equal((catalogue.match(/data-explorui="/g)||[]).length,27);
  assert.equal((catalogue.match(/Static explanation/g)||[]).length,27);
  assert.match(first[2].toString(),/JavaScript is required for live validation/);
  const docs=first[3].toString();
  assert.doesNotMatch(docs,/<script type="module" src=/);
  assert.ok(docs.includes('npm install --save-exact --ignore-scripts explorui@'+JSON.parse(await read('package.json')).version));
  assert.match(docs,/source: node_modules\/explorui/);
  assert.match(docs,/git clone https:\/\/github.com\/ExplorUI\/explorui.git/);
  const readme=(await read('README.md')).toString();
  for(const file of ['index.html','example.mjs']){
    const sample=(await read('examples/npm-quickstart/'+file)).toString().trim();
    assert.ok(readme.includes(sample),'README quick start differs from '+file);
  }
});
