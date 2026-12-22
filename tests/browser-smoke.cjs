/*
 * Optional real-browser test. Requires Playwright and its Chromium:
 * npm install --no-save playwright
 * npx playwright install chromium
 * node tests/browser-smoke.cjs
 * Screenshots are saved to tests/screenshots. Requires no Google account.
 */
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../docs'),out=path.join(__dirname,'screenshots');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.webp':'image/webp'};
const server=http.createServer((req,res)=>{const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\//,'')||'index.html',file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})}),errors=[];
 try{
  const p=await browser.newPage({viewport:{width:1440,height:1000}});p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.locator('h1',{hasText:'Обзор продаж'}).waitFor();await p.locator('.chart-bar').first().waitFor();
  await p.screenshot({path:path.join(out,'desktop-dashboard.png'),fullPage:true});
  await p.locator('.chart-bar').first().click();assert.ok(await p.locator('.chart-detail').isVisible());
  await p.locator('.nav [data-nav="data"]').click();await p.locator('#paste').fill('Линолеум A (1м)\t12,500\nЛинолеум A (1м)\t2,500\nЛинолеум A (2м)\t3,000');
  await p.locator('[data-act="preview"]').click();assert.match(await p.locator('main').innerText(),/Дубли: 1/);
  await p.locator('[data-act="commitImport"]').click();await p.locator('#modalForm button[type=submit]').click();await p.getByText('Сохранено 2 строк.',{exact:false}).waitFor();
  await p.screenshot({path:path.join(out,'desktop-import.png'),fullPage:true});
  await p.locator('.nav [data-nav="abc"]').click();await p.locator('h1',{hasText:'ABC-анализ'}).waitFor();await p.screenshot({path:path.join(out,'desktop-abc.png'),fullPage:true});
  await p.setViewportSize({width:390,height:844});await p.locator('.mobile-nav [data-nav="dashboard"]').click();await p.locator('h1',{hasText:'Обзор продаж'}).waitFor();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile root overflow');
  await p.screenshot({path:path.join(out,'mobile-dashboard.png'),fullPage:true});
  await p.locator('[data-details=periodA] summary').click();assert.ok(await p.locator('[data-details=periodA] .dropdown').isVisible());await p.screenshot({path:path.join(out,'mobile-calendar.png')});
  await p.locator('[data-details=periodA] [data-act=closeDetails]').click();await p.locator('.mobile-nav [data-act=moreNav]').click();await p.locator('.mobile-menu [data-nav=settings]').click();await p.locator('h1',{hasText:'Синхронизация'}).waitFor();
  assert.deepEqual(errors,[]);console.log('PASS: real browser desktop/mobile, charts, import, ABC, calendar, mobile nav and root width');
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);server.close();process.exitCode=1;});
