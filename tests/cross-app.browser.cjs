/* Actual five-App sources at their production origins. Cloud writes are blocked.
   Platform onboarding fixture represents an installed customer shell, never auth. */
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),deps=process.env.AVA_INTEGRATION_ROOT||path.dirname(root);
const platform=process.env.AVA_PLATFORM_ROOT||path.resolve(root,'../../platform-inspect');
const origin='https://ivancww.github.io',apps=['medical','critical-illness-','5pay-saving-plan','everbliss'];
const out=path.join(root,'integration-snapshots');fs.mkdirSync(out,{recursive:true});
const reports=[],errors=[];
(async()=>{
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
 await context.addInitScript(()=>{if(location.pathname.startsWith('/avaplatform/')){
  Object.defineProperty(navigator,'standalone',{value:true});
  localStorage.setItem('ava:platform:lifecycle-v1',JSON.stringify({initialized:true,onboardingCompleted:true,userName:'Integration QA'}));
 }});
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url());
  if(req.method()!=='GET')throw Error('Unexpected write: '+url.origin);
  if(url.origin!==origin)return route.abort();
  const bits=url.pathname.split('/').filter(Boolean),app=bits.shift();
  let base=app==='recruit'?root:app==='avaplatform'?platform:path.join(deps,app||'');
  if(app==='everbliss')base=path.join(base,'dist');
  const target=path.resolve(base,bits.join('/')||'index.html');
  if(!target.startsWith(base+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile())return route.fulfill({status:404,body:''});
  await route.fulfill({path:target,contentType:/\.(m?js)$/.test(target)?'text/javascript':target.endsWith('.css')?'text/css':target.endsWith('.json')?'application/json':target.endsWith('.svg')?'image/svg+xml':undefined});
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const active=step=>page.locator(`[data-step="${step}"].active`);
 const next=step=>active(step).locator('[data-next]').click();
 const platformLaunch=async id=>{
  await page.goto(origin+'/avaplatform/');
  await page.waitForFunction(()=>typeof openModule==='function');
  await page.evaluate(id=>openModule(id),id);
  await page.waitForURL(url=>!url.pathname.startsWith('/avaplatform/'));
 };
 const seed=async()=>{
  await platformLaunch('recruit');
  await page.locator('[data-jump="industry-prospects"]').click();
  await next('industry-prospects');await next('industry');
 };
 await seed();
 // Add only synthetic legacy values to this test browser's candidate record.
 await page.evaluate(()=>{const key='ava:recruit:sessions:v2',s=JSON.parse(localStorage.getItem(key));s[0].reasons={'時間自主':'legacy preserved'};localStorage.setItem(key,JSON.stringify(s));});
 await page.reload();await page.getByRole('button',{name:'繼續上次進度'}).click();
 for(let i=0;i<apps.length;i++){
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('ava:recruit:sessions:v2'))[0]);
  await page.locator('#methodCards a').nth(i).click();
  await page.waitForURL('**/'+apps[i]+'/**');
  const back=page.locator('header [data-recruit-return]');await back.waitFor();
  assert.equal(await back.innerText(),'返回 Recruit');
  assert.equal(new URL(page.url()).searchParams.get('avaEntry'),'frontend');
  await page.reload();await back.waitFor();
  // Another tab may change the global active candidate while a module is open.
  await page.evaluate(()=>localStorage.setItem('ava:recruit:active-session:v2','another-tab-candidate'));
  await back.click();await active('ava-method').waitFor();
  const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('ava:recruit:sessions:v2'))[0]);
  assert.equal(await page.evaluate(()=>localStorage.getItem('ava:recruit:active-session:v2')),before.id);
  const omit=o=>{const {updatedAt,...v}=o;return v};assert.deepEqual(omit(after),omit(before));
  await page.reload();await active('ava-method').waitFor();
  if(i===0){
   // Native browser Back reopens the module without redirect loops.
   await page.goBack();await page.waitForURL('**/medical/**');
   await page.locator('header [data-recruit-return]').click();await active('ava-method').waitFor();
   assert.equal(await page.evaluate(()=>localStorage.getItem('ava:recruit:active-session:v2')),before.id);
   reports.push('PASS native browser Back reopens module; contextual return restores original candidate');
  }
  reports.push('PASS Platform → Recruit → '+apps[i]+' → original Recruit page; reload; legacy session intact');
 }
 // New-tab launch returns to the already open Recruit tab where supported.
 const popupPromise=page.waitForEvent('popup');
 await page.evaluate(()=>window.open(document.querySelector('#methodCards a').href,'_blank'));
 const popup=await popupPromise;await popup.locator('header [data-recruit-return]').waitFor();
 await page.locator('[data-jump="industry-prospects"]').click();
 const closed=popup.waitForEvent('close');await popup.locator('header [data-recruit-return]').click();await closed;
 await active('ava-method').waitFor();assert.equal(await active('ava-method').count(),1);reports.push('PASS existing Recruit opener focused; no duplicate return tab');
 for(const [app,id] of apps.map((app,i)=>[app,['medical','critical-illness','5pay','everbliss'][i]])){
  await platformLaunch(id);assert.equal(await page.locator('[data-recruit-return]').count(),0);
  await page.locator('header a').filter({hasText:'返回 AVA'}).first().click();await page.waitForURL('**/avaplatform/**');
  reports.push('PASS Platform → '+app+' → Platform');
  await page.goto(origin+'/'+app+'/');assert.equal(await page.locator('[data-recruit-return]').count(),0);
  reports.push('PASS '+app+' standalone retains normal return');
  for(const query of ['avaEntry=frontend&avaFrom=recruit&avaRecruitPage=https://evil.example','avaEntry=admin&avaFrom=recruit&avaRecruitPage=ava-method']){
   await page.goto(origin+'/'+app+'/?'+query);await page.waitForTimeout(120);
   assert.equal(await page.locator('[data-recruit-return]').count(),0);
  }
  reports.push('PASS '+app+' invalid return and Admin context rejected');
 }
 for(const device of [{name:'ipad-portrait',width:768,height:1024},{name:'ipad-landscape',width:1024,height:768},{name:'v5-unfolded',width:717,height:1024},{name:'v5-folded',width:390,height:844},{name:'mobile',width:375,height:812},{name:'desktop',width:1440,height:900}]){
  await page.setViewportSize(device);await seed();
  const capture=async name=>{assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' page overflow');await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,device.name+'-'+name+'.png'),fullPage:true});};
  await active('ava-method').locator('[data-back]').click();await capture('business');
  await page.locator('#industryGroups .diagram-preview').click();await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'關閉',exact:true}).click();
  await next('industry');await next('ava-method');await next('career-ladder');await capture('future');
  await next('career-tradeoff');
  for(const choice of ['flexible','fulltime']){
   await page.locator('#pathOptions [data-value="'+choice+'"]').click();await next('path-choice');
   assert.equal(await page.locator('.career-journey li:visible').count(),5);
   assert.doesNotMatch(await active('paths').innerText(),/需要交換/);await capture(choice);
   await active('paths').locator('[data-back]').click();
  }
  await page.locator('#pathOptions [data-value="unknown"]').click();await next('path-choice');assert.equal(await page.locator('#pathCards .path-card').count(),2);
  await page.locator('[data-path-switch="fulltime"]').click();await next('paths');await next('package-guide');
  for(const id of ['medInput','ciInput','savInput']){await page.locator('#'+id).fill('1234567');assert.equal(await page.locator('#'+id).inputValue(),'1,234,567');}
  // Edit in the middle without replacing or moving the focused input.
  await page.locator('#medInput').evaluate(el=>{el.focus();el.setSelectionRange(2,2)});await page.keyboard.type('9');
  assert.equal(await page.locator('#medInput').inputValue(),'19,234,567');assert.equal(await page.locator('#medInput').evaluate(el=>el.selectionStart),2);
  // Screenshot scenario: synthetic annual premiums, never default sales claims.
  for(const [id,value] of [['medInput','200000'],['ciInput','400000'],['savInput','800000']])await page.locator('#'+id).fill(value);
  await next('income-input');
  const income=await page.evaluate(()=>JSON.parse(localStorage.getItem('ava:recruit:sessions:v2'))[0].income);
  const E=require('../recruit-engine.js'),years=Array.from({length:7},()=>({...income.years[0]}));
  for(const flag of [false,true]){const r=E.calculate({...income,years,continuousMdrt:flag});assert.ok((await page.locator('#mdrtComparison').innerText()).includes('$'+Math.round(r.cumulative).toLocaleString('en-US')));}
  await capture('mdrt');await page.locator('#longViewButton').click();await page.locator('#longView details summary').click();await capture('seven-year');
  const data=E.calculate(income);for(let i=1;i<=7;i++)assert.ok((await page.locator('#incomeTable tr').nth(i-1).innerText()).includes('$'+Math.round(data.yearly[i].total).toLocaleString('en-US')));
  await seed();for(let i=0;i<apps.length;i++){
   await page.locator('#methodCards a').nth(i).click();const back=page.locator('header [data-recruit-return]');await back.waitFor();await capture(apps[i]+'-return');await back.click();await active('ava-method').waitFor();
  }
  reports.push('PASS '+device.name+': diagrams, both journeys, cursor, MDRT preview, chart, four actual return buttons');
 }
 const userPage=await context.newPage();await userPage.goto(origin+'/recruit/?avaEntry=user');
 await userPage.locator('[data-jump="industry-prospects"]').click();
 for(const step of ['industry-prospects','industry'])await userPage.locator(`[data-step="${step}"].active [data-next]`).click();
 const draftTitle=userPage.locator('[data-step="ava-method"].active h2');await draftTitle.fill('未儲存的 User 草稿');
 const userPopup=userPage.waitForEvent('popup');await userPage.locator('#methodCards a').first().click();
 const previewApp=await userPopup;assert.equal(new URL(userPage.url()).searchParams.get('avaEntry'),'user');
 assert.equal(await draftTitle.innerText(),'未儲存的 User 草稿');await previewApp.close();await userPage.close();
 reports.push('PASS User Edit module preview opens separately and preserves unsaved presentation');
 await page.evaluate(()=>{localStorage.removeItem('ava:recruit:sessions:v2');localStorage.removeItem('ava:recruit:active-session:v2')});
 await page.goto(origin+'/recruit/?avaEntry=frontend&avaResume=1&avaPage=ava-method');await active('ava-method').waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('ava:recruit:sessions:v2')),null);reports.push('PASS missing session safely opens method page without overwriting storage');
 assert.deepEqual(errors,[]);await browser.close();
 fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({reports,pageErrors:errors,scope:'Actual source, routed production origins, cloud offline, Chromium; installed Platform shell fixture; service workers blocked'},null,2));console.log(reports.join('\n'));
})().catch(e=>{console.error(e);process.exitCode=1});
