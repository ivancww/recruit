// Real localhost service workers: cache new assets and retain local data offline.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),deps=process.env.AVA_INTEGRATION_ROOT||path.dirname(root);
(async()=>{
 const server=http.createServer((req,res)=>{
  const bits=new URL(req.url,'http://localhost').pathname.split('/').filter(Boolean),app=bits.shift();
  let base=app==='recruit'?root:path.join(deps,app||'');if(app==='everbliss')base=path.join(base,'dist');
  const file=path.resolve(base,bits.join('/')||'index.html');
  if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  const type=/\.(m?js)$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':file.endsWith('.svg')?'image/svg+xml':'text/html';
  res.writeHead(200,{'content-type':type+'; charset=utf-8'});fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch();
 try{for(const app of ['recruit','medical','critical-illness-','5pay-saving-plan','everbliss']){
  const context=await browser.newContext();await context.route('https://**/*',r=>r.abort());
  const page=await context.newPage();await page.goto(base+'/'+app+'/?avaEntry=frontend');
  await page.evaluate(()=>localStorage.setItem('ava:integration:preservation-sentinel','keep'));
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller),{},{timeout:20000});
  // Medical/CI may reload once on controllerchange. Await that handoff if it
  // supersedes this warm-up navigation; actual offline failures still fail below.
  try{await page.reload()}catch(error){if(!error.message.includes('net::ERR_ABORTED'))throw error;await page.waitForLoadState('load')}
  const asset=app==='recruit'?'recruit-diagrams.js':'recruit-return.js';
  await page.waitForFunction(async asset=>Boolean(await caches.match(new URL(asset,location.href).href)),asset);
  assert.ok(await page.evaluate(async asset=>Boolean(await caches.match(new URL(asset,location.href).href)),asset),app+' missing offline asset');
  await context.setOffline(true);await page.reload();await page.locator('header').waitFor();
  assert.equal(await page.evaluate(()=>localStorage.getItem('ava:integration:preservation-sentinel')),'keep');
  console.log('PASS '+app+' real SW controls shell; new asset cached; offline reload; Local Storage retained');await context.close();
 }}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1});
