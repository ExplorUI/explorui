import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=new URL('../dist/',import.meta.url);
const files=new Map();
function walk(dir=''){
  for(const entry of readdirSync(new URL(dir,root),{withFileTypes:true})){
    const path=dir+entry.name;
    if(entry.isDirectory())walk(path+'/');
    else files.set('/'+path,readFileSync(new URL(path,root)));
  }
}
walk();
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const path=url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname;
  const file=files.get(path);
  if(!file){res.statusCode=404;res.end();return;}
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  res.setHeader('Content-Type',path.endsWith('.mjs')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.json')?'application/json':path.endsWith('.png')?'image/png':'text/html');
  res.end(file);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const base='http://127.0.0.1:'+server.address().port;
  const context=await browser.newContext({viewport:{width:375,height:812},colorScheme:'dark'});
  const page=await context.newPage();
  const errors=[],requests=[];
  page.on('pageerror',err=>errors.push(String(err)));
  page.on('request',req=>requests.push(req.url()));
  await page.goto(base+'/');
  await page.waitForFunction(()=>document.querySelectorAll('[data-explorui-mounted=true]').length===7);
  assert.equal(await page.locator('.hero .explorui select').count(),2);
  await page.locator('.hero .explorui select').first().selectOption('observation');
  await page.locator('.hero .explorui select').nth(1).selectOption('reviewed');
  assert.match(await page.locator('.hero .explorui [role=status]').textContent(),/total 11 Reviewed/);
  await page.locator('#home-research-architecture input').uncheck();
  assert.match(await page.locator('#home-research-architecture [role=status]').textContent(),/1 of 2/);
  assert.equal(await page.locator('img.brand-mark').evaluate(n=>n.complete&&n.naturalWidth===512),true);
  assert.equal(await page.locator('.hero .explorui select').first().evaluate(n=>getComputedStyle(n).colorScheme),'dark');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Home horizontal overflow');
  await page.goto(base+'/components/');
  await page.waitForFunction(()=>document.querySelectorAll('[data-explorui-mounted=true]').length===27);
  assert.equal(await page.locator('details.explorui__fallback').count(),27);
  await page.goto(base+'/playground/?example=conditional-write');
  await page.locator('#preview select').first().waitFor();
  assert.equal(await page.locator('#sample').inputValue(),'conditional-write');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Playground horizontal overflow');
  await context.setOffline(true);
  const before=requests.length;
  const original=JSON.parse(await page.locator('#spec').inputValue());
  await page.locator('#preview select').nth(2).selectOption('weak');
  assert.match(await page.locator('#preview [role=status]').textContent(),/^Failed/);
  await page.locator('#spec').fill(JSON.stringify({...original,title:'<img src=x onerror=alert(1)>'}));
  assert.equal(await page.locator('#preview select').count(),0);
  await page.locator('#run').click();
  assert.match(await page.locator('#validation').textContent(),/^Valid/);
  assert.equal(await page.locator('#preview h2').textContent(),'<img src=x onerror=alert(1)>');
  assert.equal(await page.locator('#preview img').count(),0);
  await page.locator('#spec').fill(JSON.stringify({...original,script:'alert(1)'}));
  await page.locator('#run').click();
  assert.match(await page.locator('#validation').textContent(),/^Cannot render/);
  assert.equal(await page.locator('#preview select').count(),0);
  await page.locator('#spec').fill('x'.repeat(65537));
  await page.locator('#run').click();
  assert.match(await page.locator('#validation').textContent(),/64 KiB/);
  await page.locator('#sample').selectOption('research-dashboard');
  assert.match(await page.locator('#validation').textContent(),/^Valid v2 dashboard/);
  await page.locator('#preview select').first().selectOption('observation');
  assert.equal(requests.length,before,'Offline interactions made a request');
  assert.deepEqual(errors,[]);
  await context.close();
  const noJs=await browser.newContext({javaScriptEnabled:false});
  const staticPage=await noJs.newPage();
  await staticPage.goto(base+'/components/');
  assert.equal(await staticPage.locator('details.explorui__fallback[open]').count(),27);
  await staticPage.goto(base+'/playground/');
  assert.match(await staticPage.locator('#preview').textContent(),/Static explanation/);
  assert.equal(await staticPage.locator('#run').isDisabled(),true);
  await noJs.close();
  console.log('Documentation browser smoke: 27 live examples; mobile dark theme; local playground, stale preview clearing, inert markup, invalid/oversized data, offline and JS-disabled fallback passed.');
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
