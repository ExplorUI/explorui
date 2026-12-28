// Optional browser smoke test. Playwright is a test-only tool, not a site dependency.
// This fixture exercises the exact runtime and CSP without requiring Hugo.
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,mkdtempSync,writeFileSync,cpSync,mkdirSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root));
const ids=['conditional-write','synthetic-timeline','assumptions','broker-consent','proposal-state','token-budget','conditional-write','research-bar','research-table','research-heatmap','research-decision','research-quiz','research-flashcards','research-tabs','research-sequence','research-architecture','research-tree','research-code','research-linear','research-dashboard'];
const specs=ids.map(id=>JSON.parse(read('examples/specs/'+id+'.json')));
specs[17].lines[0].text='<img src=x onerror=alert(1)>';
specs[1].events[0].detail='<img src=x onerror=alert(1)>';
const html='<!doctype html><html lang="en"><head><meta charset="UTF-8"><link rel="stylesheet" href="/src/explorui.css"><script type="module" src="/src/mount.mjs"></script></head><body><article class="explorui-demo">'+specs.map((s,i)=>'<section id="c'+i+'" class="explorui"><div data-explorui="'+Buffer.from(JSON.stringify(s)).toString('base64')+'"></div><p>Static explanation</p></section>').join('')+'</article></body></html>';
// Exercise the documented npm route using this candidate's packed archive,
 // without depending on a registry version already being published.
const temp=mkdtempSync(join(tmpdir(),'explorui-npm-browser-'));
const npm=(args,cwd)=>execFileSync('npm',args,{cwd,encoding:'utf8'});
let quickstart;
try{
  const [pack]=JSON.parse(npm(['pack','--json','--ignore-scripts','--pack-destination',temp],fileURLToPath(root)));
  writeFileSync(join(temp,'package.json'),'{"private":true}');
  npm(['install','--offline','--ignore-scripts','--no-audit','--no-fund','--no-package-lock',join(temp,pack.filename)],temp);
  quickstart=join(temp,'public');
  mkdirSync(join(quickstart,'explorui','brand'),{recursive:true});
  cpSync(join(temp,'node_modules/explorui/src'),join(quickstart,'explorui/src'),{recursive:true});
  cpSync(join(temp,'node_modules/explorui/brand/explorui-logo.png'),join(quickstart,'explorui/brand/explorui-logo.png'));
  cpSync(join(temp,'node_modules/explorui/LICENSE'),join(quickstart,'explorui/LICENSE'));
  for(const name of ['index.html','example.mjs'])cpSync(new URL('examples/npm-quickstart/'+name,root),join(quickstart,name));
}catch(e){rmSync(temp,{recursive:true,force:true});throw e;}
const quickFiles=new Map([['/npm-quickstart/','index.html'],['/npm-quickstart/example.mjs','example.mjs'],['/npm-quickstart/explorui/brand/explorui-logo.png','explorui/brand/explorui-logo.png'],...['explorui.css','index.mjs','mount.mjs','interactive-core.mjs','interactive-renderer.mjs','interactive-v2-core.mjs','interactive-v2-views.mjs'].map(name=>['/npm-quickstart/explorui/src/'+name,'explorui/src/'+name])]);
const server=createServer((req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'");
  if(quickFiles.has(req.url)){
    const path=quickFiles.get(req.url);
    const mime=path.endsWith('.mjs')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.png')?'image/png':'text/html';
    res.setHeader('Content-Type',mime);res.end(readFileSync(join(quickstart,path)));
  }
  else if(['/src/mount.mjs','/src/index.mjs','/src/interactive-core.mjs','/src/interactive-renderer.mjs','/src/interactive-v2-core.mjs','/src/interactive-v2-views.mjs'].includes(req.url)){res.setHeader('Content-Type','text/javascript');res.end(read(req.url.slice(1)));}
  else if(req.url==='/brand/explorui-logo.png'){res.setHeader('Content-Type','image/png');res.end(read('brand/explorui-logo.png'));}
  else if(req.url==='/src/explorui.css'){res.setHeader('Content-Type','text/css');res.end(read('src/explorui.css'));}
  else if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);}
  else {res.statusCode=404;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const context=await browser.newContext({viewport:{width:375,height:800}});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  const requests=[];page.on('request',r=>requests.push(r.url()));
  const url='http://127.0.0.1:'+server.address().port+'/';
  await page.goto(url);await page.locator('#c6 [role=status]').waitFor();
  const timeline=page.locator('#c1 .explorui__timeline');
  assert.equal(await timeline.getAttribute('role'),'list');
  assert.equal(await timeline.locator('li').first().evaluate(n=>getComputedStyle(n).listStyleType),'none');
  assert.equal(await timeline.locator('summary').first().evaluate(n=>getComputedStyle(n).display),'grid');
  assert.equal(await page.locator('#c1 select').evaluate(n=>getComputedStyle(n).appearance),'none');
  await page.locator('body').evaluate(n=>n.classList.add('dark'));
  assert.equal(await page.locator('#c1 select').evaluate(n=>getComputedStyle(n).colorScheme),'dark');
  const credit=page.locator('a[data-explorui-credit]');
  assert.equal(await credit.count(),1);
  assert.equal(await credit.getAttribute('href'),'https://explorui.dev/');
  await credit.locator('img').evaluate(n=>n.decode());
  assert.equal(await credit.locator('img').evaluate(n=>n.naturalWidth),512);
  await context.setOffline(true);const before=requests.length;
  const status=i=>page.locator('#c'+i+' [role=status]').textContent();
  await page.locator('#c0 select').nth(2).selectOption('weak');assert.match(await status(0),/^Failed/);assert.match(await status(6),/^Satisfied/);
  await page.locator('#c0 button').click();assert.match(await status(0),/^Satisfied/);
  await page.locator('#c1 select').selectOption('observation');assert.equal(await page.locator('#c1 details').count(),2);
  await page.locator('#c1 summary').first().click();assert.match(await page.locator('#c1 details').first().textContent(),/<img src=x/);assert.equal(await page.locator('#c1 img').count(),0);
  await page.locator('#c2 input').nth(0).uncheck();assert.match(await status(2),/^2 of 5/);assert.match(await page.locator('#c2 li').last().textContent(),/not supported/);
  await page.locator('#c3 select').nth(2).selectOption('yes');assert.match(await status(3),/^Transfer permitted/);
  await page.locator('#c4 select').selectOption('0');await page.locator('#c4 button').first().click();assert.match(await status(4),/Approved/);
  await page.locator('#c4 select').selectOption('1');await page.locator('#c4 button').first().click();assert.match(await status(4),/Revoked/);
  await page.locator('#c4 button').last().click();assert.match(await status(4),/Pending/);
  await page.locator('#c5 input').first().fill('5');assert.match(await status(5),/10,000 tokens/);
  await page.locator('#c5 input').first().fill('');assert.match(await status(5),/No valid result/);
  await page.locator('#c7 select').selectOption('reviewed');assert.match(await status(7),/Reviewed/);
  await page.locator('#c8 input').fill('inference');assert.match(await status(8),/1 of 3/);
  assert.equal(await page.locator('#c9 tbody td').count(),8);
  await page.locator('#c10 input').first().fill('1');await page.locator('#c10 input').nth(1).fill('10');assert.match(await status(10),/Shared worker/);
  await page.locator('#c11 select').selectOption('relation');await page.locator('#c11 button').filter({hasText:'Check answer'}).click();assert.match(await status(11),/Correct/);
  await page.locator('#c12 button').filter({hasText:'Reveal answer'}).click();assert.match(await status(12),/answer/);
  await page.locator('#c13 button').filter({hasText:'Inference'}).click();assert.match(await status(13),/Inference/);
  await page.locator('#c14 button').filter({hasText:'Next step'}).click();assert.match(await status(14),/Step 2/);
  await page.locator('#c15 input').uncheck();assert.match(await status(15),/1 of 2/);
  await page.locator('#c16 button').filter({hasText:'Expand all'}).click();assert.equal(await page.locator('#c16 details[open]').count(),4);
  assert.equal(await page.locator('#c17 img').count(),0);assert.match(await page.locator('#c17 code').textContent(),/<img src=x/);
  await page.locator('#c17 input').check();assert.match(await status(17),/2 lines/);
  await page.locator('#c18 input').fill('4');assert.match(await status(18),/result = 40/);
  await page.locator('#c19 select').first().selectOption('observation');await page.locator('#c19 select').nth(1).selectOption('reviewed');assert.match(await status(19),/total 11 Reviewed/);
  assert.equal(await page.locator('article > section').count(),ids.length);assert.equal(requests.length,before,'Interactions caused network requests');
  assert.deepEqual(errors,[]);
  const noJs=await browser.newContext({javaScriptEnabled:false});
  const staticPage=await noJs.newPage();await staticPage.goto(url);
  assert.equal(await staticPage.getByText('Static explanation',{exact:true}).count(),ids.length);assert.equal(await staticPage.locator('button').count(),0);
  await staticPage.goto(url+'npm-quickstart/');
  assert.match(await staticPage.locator('main').textContent(),/2 workshops × 10 seats = 20 seats/);
  assert.equal(await staticPage.locator('a[data-explorui-credit]').count(),1);
  assert.equal(await staticPage.locator('button').count(),0);
  await noJs.close();
  await context.setOffline(false);
  await page.goto(url+'npm-quickstart/');
  await page.locator('#mount [role=status]').waitFor();
  assert.match(await page.locator('#mount [role=status]').textContent(),/20 seats/);
  assert.equal(await page.locator('a[data-explorui-credit]').count(),1);
  await page.locator('.explorui-credit img').evaluate(n=>n.decode());
  assert.equal(await page.locator('.explorui-credit img').evaluate(n=>n.naturalWidth),512);
  await context.setOffline(true);const quickBefore=requests.length;
  await page.locator('#mount input').first().fill('3');
  await page.locator('#mount input').nth(1).fill('15');
  assert.match(await page.locator('#mount [role=status]').textContent(),/45 seats/);
  assert.equal(requests.length,quickBefore);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Packaged npm quick start: copied assets, 45 seats, offline controls, static fallback and one linked logo passed.');
  console.log('Browser smoke: all 19 component types, duplicate isolation, inert markup, reset, offline interactions, no interaction requests and no-JS fallback passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));rmSync(temp,{recursive:true,force:true});}
