import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../registry/index.json' with {type:'json'};
import {readManifest,stamp,stampedPaths} from '../scripts/library-manifest.mjs';

test('asset hashes are current (fix: npm run stamp)',async()=>{
 assert.deepEqual(await stamp('.',{check:true}),[]);
 assert((await stampedPaths('.')).length<=98);
});
test('the component list matches the registry (fix: npm run manifest)',async()=>{
 const {sets}=await readManifest('.');
 const text=c=>JSON.stringify([c.en,c.zh,c.dEn??c.description.en,c.dZh??c.description.zh,c.how??null]);
 assert.deepEqual(sets.flatMap(s=>s.items).map(text).sort(),data.components.map(text).sort());
});
