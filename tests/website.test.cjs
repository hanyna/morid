const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const handler=require('../api/website-info.js');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const manifest=require('../version.json');
const release={tag_name:'v'+manifest.version,assets:[{name:'morid_setup_'+manifest.version+'.exe',size:57760256,download_count:23},{name:'morid_update_'+manifest.version+'.exe',size:43462656,download_count:31}]};
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(x){this.data=x;return this}}}
test('homepage has RTL, unique IDs, release links and help controls',()=>{
 assert.match(html,/<html lang="he" dir="rtl">/);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 for(const id of ['guideSearch','faqSearch','supportForm','supportCopy','downloadStats','releaseStatus'])assert.ok(ids.includes(id));
 for(const k of ['installer','update','page'])assert.ok(html.includes(manifest[k]));for(const h of Object.values(manifest.sha256)){assert.match(h,/^[a-f0-9]{64}$/);assert.ok(html.includes(h));}
 const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];new Function(scripts.at(-1)[1]);
});
test('API returns real release plus public notices; tolerates partial upstream and rejects POST',async()=>{
 const real=global.fetch,oldUrl=process.env.SUPABASE_URL,oldKey=process.env.SUPABASE_PUBLISHABLE_KEY;
 process.env.SUPABASE_URL='https://example.invalid';process.env.SUPABASE_PUBLISHABLE_KEY='test-public-key';
 try{
  global.fetch=async url=>({ok:true,json:async()=>url.includes('api.github.com')?release:[{title:'notice',body:'text',private:'ignored'}]});
  let res=response();await handler({method:'GET'},res);assert.equal(res.code,200);assert.equal(res.data.version,manifest.version);assert.equal(res.data.assets.installer.downloads,23);assert.equal(res.data.assets.update.downloads,31);assert.deepEqual(res.data.notices,[{title:'notice',body:'text'}]);assert.ok(!isNaN(Date.parse(res.data.fetchedAt)));assert.match(res.headers['Cache-Control'],/s-maxage/);
  global.fetch=async url=>{if(url.includes('api.github.com'))throw Error('offline');return {ok:true,json:async()=>[{title:'notice',body:'text'}]}};
  res=response();await handler({method:'GET'},res);assert.equal(res.data.version,null);assert.equal(res.data.notices.length,1);assert.equal(res.headers['Cache-Control'],'no-store');
  global.fetch=async url=>({ok:true,json:async()=>url.includes('api.github.com')?{...release,assets:[release.assets[0]]}:[]});
  res=response();await handler({method:'GET'},res);assert.equal(res.headers['Cache-Control'],'no-store');
  res=response();await handler({method:'POST'},res);assert.equal(res.code,405);
 }finally{global.fetch=real;oldUrl===undefined?delete process.env.SUPABASE_URL:process.env.SUPABASE_URL=oldUrl;oldKey===undefined?delete process.env.SUPABASE_PUBLISHABLE_KEY:process.env.SUPABASE_PUBLISHABLE_KEY=oldKey;}
});
