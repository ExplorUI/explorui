import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(readFileSync(join(root,'package.json'),'utf8'));
const allowed=[
  'LICENSE','README.md','SECURITY.md','brand/explorui-logo.png','package.json',
  'schemas/interactive-v1.schema.json','schemas/interactive-v2.schema.json',
  'src/explorui.css','src/index.mjs','src/interactive-core.mjs',
  'src/interactive-renderer.mjs','src/interactive-v2-core.mjs',
  'src/interactive-v2-views.mjs','src/mount.mjs'
];
const npm=(args,cwd)=>execFileSync(process.platform==='win32'?'npm.cmd':'npm',args,{cwd,encoding:'utf8'});

test('packaged alpha has exactly the intended files and works as an offline installation',()=>{
  assert.equal(manifest.name,'explorui');
  assert.match(manifest.version,/^0\.\d+\.\d+-alpha\.\d+$/);
  assert.notEqual(manifest.private,true);
  assert.deepEqual(manifest.publishConfig,{registry:'https://registry.npmjs.org',access:'public',tag:'alpha'});
  for(const key of ['dependencies','optionalDependencies','peerDependencies'])assert.deepEqual(manifest[key]??{},{});
  const dir=mkdtempSync(join(tmpdir(),'explorui-pack-'));
  try{
    const [pack]=JSON.parse(npm(['pack','--json','--ignore-scripts','--pack-destination',dir],root));
    assert.deepEqual(pack.files.map(f=>f.path).sort(),allowed.sort());
    writeFileSync(join(dir,'package.json'),JSON.stringify({private:true,type:'module'}));
    npm(['install','--offline','--ignore-scripts','--no-audit','--no-fund','--no-package-lock',join(dir,pack.filename)],dir);
    const check=`
      import assert from 'node:assert/strict';
      import {readFileSync} from 'node:fs';
      import {validate,render,schema,schemaV2} from 'explorui';
      import {mountAll} from 'explorui/mount';
      import {validate as coreValidate} from 'explorui/core';
      assert.equal(typeof render,'function');
      assert.equal(typeof mountAll,'function');
      assert.equal(validate,coreValidate);
      for(const [version,expected] of [[1,schema],[2,schemaV2]]){
        assert.deepEqual(JSON.parse(readFileSync(new URL(import.meta.resolve('explorui/schemas/interactive-v'+version+'.schema.json')))),expected);
      }
      assert.ok(readFileSync(new URL(import.meta.resolve('explorui/styles.css'))).length);
      const logo=new URL(import.meta.resolve('explorui/logo.png'));
      assert.deepEqual([...readFileSync(logo).subarray(0,8)],[137,80,78,71,13,10,26,10]);
      assert.equal(logo.href,new URL('../brand/explorui-logo.png',import.meta.resolve('explorui')).href);
    `;
    writeFileSync(join(dir,'check.mjs'),check);
    execFileSync(process.execPath,[join(dir,'check.mjs')],{cwd:dir,stdio:'pipe'});
  }finally{rmSync(dir,{recursive:true,force:true});}
});
