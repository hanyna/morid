const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.css':'text/css'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end();}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res)
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const ctx=await browser.newContext({viewport:{width:1366,height:900},permissions:['clipboard-read','clipboard-write']});let partial=false,fallback=0;
 const stats={version:'10.17',assets:{installer:{size:57760256,downloads:120},update:{size:43462656,downloads:300}},notices:[{title:'הודעת בדיקה',body:'מידע ציבורי'}],fetchedAt:'2026-12-29T12:00:00Z'};
 await ctx.route('**/api/website-info',route=>route.fulfill({json:partial?{version:null,assets:{},notices:stats.notices}:stats}));
 await ctx.route('https://api.github.com/repos/hanyna/morid/releases/latest',route=>{fallback++;return route.fulfill({json:{tag_name:'v10.17',assets:[{name:'morid_setup_10.17.exe',size:57760256,download_count:100},{name:'morid_update_10.17.exe',size:43462656,download_count:200}]}})});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const w of [320,390,768,1366]){
  await page.setViewportSize({width:w,height:900});await page.goto(origin);await page.locator('#guideSearch').waitFor();await page.locator('#downloadStats').waitFor({state:'visible'});
  const state=await page.evaluate(async()=>{await document.fonts.ready;return [document.documentElement.dir,document.documentElement.clientWidth,document.documentElement.scrollWidth]});
  assert.equal(state[0],'rtl');if(state[1]!==state[2])console.log(await page.evaluate(()=>[...document.querySelectorAll('body *:not(svg):not(svg *):not(.skip)')].map(e=>({tag:e.tagName,c:e.className?.baseVal||e.className,x:e.getBoundingClientRect().x,w:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth})).filter(x=>x.x< -1||x.x+x.w>innerWidth+1).slice(0,60)));assert.equal(state[1],state[2]);console.log('Layout',w,state);
 }
 await page.locator('#guideSearch').fill('נטפרי');assert.equal(await page.locator('#guideResults > li:visible').count(),1);
 await page.locator('#guideSearch').fill('zzzzzzzz');assert.equal(await page.locator('#guideEmpty').isVisible(),true);
 await page.locator('#guideClear').click();assert.equal(await page.locator('#guideResults > li:visible').count(),8);
 await page.locator('#faqSearch').fill('פלייליסט');assert.ok(await page.locator('#faqResults > details:visible').count()>0);await page.locator('#faqClear').click();assert.equal(await page.locator('#faqResults > details:visible').count(),10);
 await page.locator('#supportTopic').selectOption('התקנה או עדכון');await page.locator('#supportDetails').fill('בדיקת הפנייה');
 const href=decodeURIComponent(await page.locator('#supportMail').getAttribute('href'));assert.ok(href.includes('בדיקת הפנייה')&&href.includes('moridhashirim@gmail.com'));
 await page.locator('#supportCopy').click();assert.match(await page.locator('#supportStatus').innerText(),/הועתק/);
 await page.locator('.checks summary').click();await page.locator('[data-copy="installerHash"]').click();assert.match(await page.locator('#hashStatus').innerText(),/הועתק/);
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/^[a-f0-9]{64}$/);
 await page.setViewportSize({width:390,height:900});await page.locator('.mobile-nav summary').click();assert.equal(await page.locator('.mobile-nav').getAttribute('open'),'');await page.locator('.mobile-nav a[href="#guides"]').click();assert.equal(await page.locator('.mobile-nav').getAttribute('open'),null);
 partial=true;await page.goto(origin);await page.locator('#downloadStats').waitFor({state:'visible'});assert.equal(fallback,1);assert.match(await page.locator('#downloadStats').innerText(),/300/);assert.match(await page.locator('#websiteNotices').innerText(),/הודעת בדיקה/);
 assert.deepEqual(errors,[]);console.log('Search, support, clipboard, menu and partial-data fallback all passed');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
