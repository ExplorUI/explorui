import {readdir,readFile} from 'node:fs/promises';
import {schema,schemaV2,validate} from '../src/interactive-core.mjs';
const root=new URL('../',import.meta.url);
const dir=new URL('examples/specs/',root);
const files=(await readdir(dir,{withFileTypes:true})).filter(f=>f.isFile());
for(const f of files){
  if(!/^[a-z][a-z0-9-]{0,39}\.json$/.test(f.name))throw new Error('Invalid specification filename: '+f.name);
  const raw=await readFile(new URL(f.name,dir),'utf8');
  try{if(Buffer.byteLength(raw)>65536)throw new Error('Specification exceeds 64 KiB');const spec=validate(JSON.parse(raw));if(Buffer.byteLength(JSON.stringify(spec))>98304)throw new Error('Invalid encoded size');}
  catch(e){throw new Error(f.name+': '+e.message);}
}
for(const [version,expected] of [[1,schema],[2,schemaV2]]){
  const published=JSON.parse(await readFile(new URL('schemas/interactive-v'+version+'.schema.json',root),'utf8'));
  if(JSON.stringify(expected)!==JSON.stringify(published))throw new Error('Published v'+version+' schema differs from runtime schema');
}
console.log('Validated '+files.length+' interactive specifications.');
