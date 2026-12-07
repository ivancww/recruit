const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
let server, browser, baseUrl;
const browserAvailable = fs.existsSync(chromium.executablePath());

test.before(async () => {
  if (!browserAvailable) return;
  server = http.createServer((req, res) => {
    const requested = req.url === "/" ? "index.html" : req.url.split("?")[0].slice(1);
    const target = path.resolve(root, requested);
    if (!target.startsWith(root) || !fs.existsSync(target)) { res.writeHead(404).end(); return; }
    const type = target.endsWith(".png") ? "image/png" : target.endsWith(".js") ? "text/javascript" : target.endsWith(".css") ? "text/css" : target.endsWith(".json") ? "application/json" : "text/html";
    res.writeHead(200, { "content-type": type });
    fs.createReadStream(target).pipe(res);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ headless: true });
});

test.after(async () => { if (browser) await browser.close(); if (server) await new Promise(resolve => server.close(resolve)); });

test("guided flow reaches income result without console errors", async () => {
  if (!browserAvailable) return test.skip("Playwright Chromium executable is not installed in this environment");
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(baseUrl);
  await page.click('[data-step="welcome"] [data-next]');
  for (let i = 0; i < 3; i += 1) await page.locator("#idealOptions .option").nth(i).click();
  await page.click('[data-step="ideal"] [data-next]');
    await page.click('[data-step="rank"] [data-next]');
  await page.locator('#whyThreeFields [data-value-index="0"] .option').first().click();
  await page.click('[data-step="why-three"] [data-next]');
  await page.click('#employmentOptions [data-value="not-employed"]');
  await page.click('[data-step="employment"] [data-next]');
  await page.click('#desiredOptions [data-value="professional"]');
  await page.click('[data-step="desired-work"] [data-next]');
  await page.click('#interestOptions [data-value="maybe"]');
  await page.click('[data-step="change-interest"] [data-next]');
  for (const step of ["financial-work","financial-tradeoff","discovery-recap","industry-prospects","industry","ava-method","career-ladder","career-tradeoff"]) await page.click(`[data-step="${step}"] [data-next]`);
  await page.click('#pathOptions [data-value="flexible"]');
  await page.click('[data-step="path-choice"] [data-next]');
  await page.click('[data-step="paths"] [data-next]');
  await page.click('[data-step="package-guide"] [data-next]');
  await page.fill("#medInput", "600000");
  await page.click('[data-step="income-input"] [data-next]');
  assert.match(await page.locator("#incomeSummary").innerText(), /模擬總收入/);
  fs.mkdirSync(path.join(root,"ui-snapshots"),{recursive:true});
  await page.screenshot({path:path.join(root,"ui-snapshots","income-result-ipad-landscape.png"),fullPage:true});
  assert.equal(errors.length, 0, errors.join("\n"));
  await page.close();
});

for (const viewport of [{ name: "iPhone", width: 390, height: 844 }, { name: "Foldable", width: 717, height: 768 }, { name: "iPad portrait", width: 768, height: 1024 }, { name: "iPad landscape", width: 1024, height: 768 }, { name: "Desktop", width: 1440, height: 900 }]) {
  test(`no horizontal overflow at ${viewport.name}`, async () => {
    if (!browserAvailable) return test.skip("Playwright Chromium executable is not installed in this environment");
    const page = await browser.newPage({ viewport });
    await page.goto(baseUrl);
    const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    assert.ok(dimensions.scroll <= dimensions.client, `${dimensions.scroll} > ${dimensions.client}`);
    await page.close();
  });
}

for (const viewport of [
  {name:"Phone",width:390,height:844},
  {name:"Foldable unfolded",width:717,height:768},
  {name:"iPad portrait",width:768,height:1024},
  {name:"iPad landscape",width:1024,height:768}
]){
  test(`canonical AVA presentation primitives at ${viewport.name}`,async()=>{
    if (!browserAvailable) return test.skip("Playwright Chromium executable unavailable");
    const page=await browser.newPage({viewport});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(baseUrl);
    const shell=await page.evaluate(()=>{
      const root=getComputedStyle(document.documentElement);
      const body=getComputedStyle(document.body);
      const header=getComputedStyle(document.querySelector(".app-header"));
      const returnButton=document.getElementById("avaReturnButton");
      const control=getComputedStyle(returnButton);
      return {
        background:body.backgroundColor,
        text:body.color,
        font:body.fontFamily,
        officialBackground:root.getPropertyValue("--ava-color-background").trim(),
        officialText:root.getPropertyValue("--ava-color-text").trim(),
        header:header.backgroundColor,
        returnHeight:returnButton.getBoundingClientRect().height,
        returnWidth:returnButton.getBoundingClientRect().width,
        returnVisible:returnButton.getBoundingClientRect().width>0,
        returnLabel:returnButton.innerText.trim(),
        returnFocus:control.outlineStyle,
        scroll:document.documentElement.scrollWidth,
        client:document.documentElement.clientWidth
      };
    });
    assert.equal(shell.officialBackground,"#f6f8fb");
    assert.equal(shell.officialText,"#172033");
    assert.equal(shell.background,"rgb(246, 248, 251)");
    assert.equal(shell.text,"rgb(23, 32, 51)");
    assert.match(shell.font,/PingFang HK/);
    assert.equal(shell.header,"rgb(255, 255, 255)");
    assert.ok(shell.returnHeight>=44,`Return to AVA touch height: ${shell.returnHeight}`);
    assert.ok(shell.returnWidth>=44);
    assert.ok(shell.returnVisible);
    assert.match(shell.returnLabel,/返回 AVA/);
    assert.ok(shell.scroll<=shell.client,`shell overflow ${shell.scroll} > ${shell.client}`);
    await page.click('[data-step="welcome"] [data-next]');
    const card=await page.locator('[data-step="ideal"] .question-card').evaluate(el=>{
      const css=getComputedStyle(el);return{background:css.backgroundColor,radius:css.borderTopLeftRadius,width:el.getBoundingClientRect().width};
    });
    assert.equal(card.background,"rgb(255, 255, 255)");
    assert.equal(card.radius,"16px");
    assert.ok(card.width>280);
    fs.mkdirSync(path.join(root,"ui-snapshots"),{recursive:true});
    await page.screenshot({path:path.join(root,"ui-snapshots",`career-values-${viewport.name.toLowerCase().replace(/[^a-z0-9]+/g,"-")}.png`),fullPage:true});
    for(let i=0;i<3;i++)await page.locator("#idealOptions .option").nth(i).click();
    const selected=await page.locator("#idealOptions .option[aria-pressed='true']").count();
    assert.equal(selected,3);
    await page.click('[data-step="ideal"] [data-next]');
    await page.click('[data-step="rank"] [data-next]');
    assert.equal(await page.locator("#whyThreeFields textarea").count(),0);
    const dimensions=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
    assert.ok(dimensions.scroll<=dimensions.client,`interactive overflow ${dimensions.scroll} > ${dimensions.client}`);
    assert.deepEqual(errors,[]);
    await page.close();
  });
}

test("User Edit is the actual Frontstage, stages Preview and commits one local Save",async()=>{
 if(!browserAvailable) return test.skip("Playwright Chromium executable is not installed");
 const page=await browser.newPage({viewport:{width:768,height:1024}});
 const errors=[];page.on("pageerror",error=>errors.push(error.message));
 await page.goto(baseUrl+"/index.html?avaEntry=user");
 assert.equal(await page.locator(".recruit-user-edit-toolbar").isVisible(),true);
 await page.click('[data-step="welcome"] [data-next]');
 const title=page.locator('[data-step="ideal"] .question-card h2');
 const original=await title.innerText();
 await title.fill("我最重視嘅三項工作價值");
 await page.click("#recruitEditToggle");
 assert.equal(await title.innerText(),"我最重視嘅三項工作價值");
 assert.equal(await title.getAttribute("contenteditable"),"false");
 await page.click("#recruitEditToggle");
 await page.click("#recruitEditSave");
 await page.reload();
 await page.click('[data-step="welcome"] [data-next]');
 assert.equal(await page.locator('[data-step="ideal"] .question-card h2').innerText(),"我最重視嘅三項工作價值");
 await page.goto(baseUrl+"/index.html?avaEntry=frontend");
 await page.click('[data-step="welcome"] [data-next]');
 assert.equal(await page.locator('[data-step="ideal"] .question-card h2').innerText(),"我最重視嘅三項工作價值");
 assert.notEqual(original,"我最重視嘅三項工作價值");
 assert.deepEqual(errors,[]);
 await page.close();
});

test("Direct Admin URL cannot unlock local preview or protected official dataset",async()=>{
 if(!browserAvailable) return test.skip("Playwright Chromium executable is not installed");
 const page=await browser.newPage({viewport:{width:1024,height:768}});
 await page.goto(baseUrl+"/index.html?avaEntry=admin");
 await page.click("#settingsButton");
 assert.equal(await page.locator('[data-settings-tab="admin"]').isVisible(),false);
 assert.equal(await page.locator("#adminEditor").isVisible(),false);
 const local=await page.evaluate(()=>Object.keys(localStorage).filter(x=>x.includes("admin")));
 assert.deepEqual(local,[]);
 await page.close();
});

test("User Edit can add, preview, reorder, persist and remove custom Frontstage pages",async()=>{
 if(!browserAvailable)return test.skip("Playwright Chromium unavailable");
 const page=await browser.newPage({viewport:{width:768,height:1024}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(baseUrl+"/index.html?avaEntry=user");
 await page.click("#recruitPageAdd");
 assert.equal(await page.locator(".recruit-user-created-page.active").count(),1);
 const title=page.locator(".recruit-user-created-page.active .recruit-custom-title");
 await title.fill("招聘前先思考");
 await page.locator(".recruit-user-created-page.active .recruit-custom-body").fill("這是本機自訂文字頁");
 await page.click("#recruitEditToggle");
 assert.equal(await title.getAttribute("contenteditable"),"false");
 assert.equal(await title.innerText(),"招聘前先思考");
 await page.click("#recruitEditToggle");
 await page.click("#recruitEditSave");
 const firstId=await page.locator(".recruit-user-created-page.active").getAttribute("data-step");
 await page.reload();
 await page.click('[data-step="welcome"] [data-next]');
 assert.equal(await page.locator(".recruit-user-created-page.active").getAttribute("data-step"),firstId);
 assert.equal(await page.locator(".recruit-user-created-page.active .recruit-custom-title").innerText(),"招聘前先思考");
 await page.locator('.recruit-user-created-page.active [data-next]').click();
 assert.equal(await page.locator('[data-step="ideal"].active').count(),1);
 await page.goto(baseUrl+"/index.html?avaEntry=user");
 await page.click("#recruitPageAdd");
 const secondId=await page.locator(".recruit-user-created-page.active").getAttribute("data-step");
 assert.notEqual(secondId,firstId);
 await page.click("#recruitEditSave");
 await page.reload();
 await page.click('[data-step="welcome"] [data-next]');
 assert.equal(await page.locator(".recruit-user-created-page").count(),2);
 assert.equal(await page.locator(".recruit-user-created-page.active").getAttribute("data-step"),firstId);
 await page.click("#recruitEditToggle");
 await page.click("#recruitEditToggle");
 await page.click("#recruitPageDown");
 await page.click("#recruitEditSave");
 await page.reload();
 await page.click('[data-step="welcome"] [data-next]');
 assert.equal(await page.locator(".recruit-user-created-page.active").getAttribute("data-step"),secondId);
 await page.click("#recruitEditToggle");
 await page.click("#recruitEditToggle");
 page.once("dialog",dialog=>dialog.accept());
 await page.click("#recruitPageRemove");
 await page.click("#recruitEditSave");
 await page.reload();
 assert.equal(await page.locator(".recruit-user-created-page").count(),1);
 assert.deepEqual(errors,[]);
 await page.close();
});

test("AVA Studio Admin browser proof opens authorized Chinese Official editor and verifies real UI readback",async()=>{
 if(!browserAvailable)return test.skip("Playwright Chromium unavailable");
 const page=await browser.newPage({viewport:{width:768,height:1024}});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const names=["招聘流程","工作價值選項","探索提問","滿足程度選項","理想工作類型",
 "理財工作內容","理財工作取捨","行業前景","保障服務範疇",
 "職涯發展","發展方式","招聘方案","津貼金額選項","佣金計算參數",
 "年終獎勵級距","專業獎勵級距","續期佣金規則"];
 const editable={"探索提問":["問題","備註"],"理財工作內容":["工作內容","實際要求"],
 "理財工作取捨":["可能得到","需要付出"],"行業前景":["說明","提示"],
 "保障服務範疇":["範疇","資格提示"],"職涯發展":["主要工作","資格說明"],
 "發展方式":["可能得到","需要承擔"]};
 let newText="原始說明",writeCount=0;
 function dataset(){
  return {success:true,appId:"recruit",contract:"ava-admin-session-v1",
   data:{editable,tabs:Object.fromEntries(names.map((name,i)=>{
    const columns=["主題",...(editable[name]||[]),"紀錄代碼","修訂版"];
    return [name,{columns,rows:[Object.fromEntries(columns.map(field=>[
     field,field==="紀錄代碼"?String(i+1).padStart(2,"0")+"-0001":
     field==="修訂版"?(name==="理財工作取捨"&&writeCount?2:1):
     field==="可能得到"?newText:"測試資料"
    ]))]}]
   }))}};
 }
 await page.route("**/macros/s/**/exec",async route=>{
  if(route.request().method()!=="POST")return route.fulfill({status:405,body:"not allowed"});
  const body=route.request().postDataJSON();
  let payload;
  if(body.action==="exchangeAdminSession")
   payload={success:true,appId:"recruit",contract:"ava-admin-session-v1",
    adminSessionProof:"server-issued-browser-bound-proof",
    expiresAt:new Date(Date.now()+60000).toISOString()};
  else if(body.action==="adminRead")payload=dataset();
  else if(body.action==="adminUpdate"){
   assert.equal(body.appId,"recruit");
   assert.equal(body.tab,"理財工作取捨");
   assert.equal(body.recordId,"07-0001");
   assert.equal(body.expectedRevision,1);
   newText=body.fields["可能得到"];writeCount++;
   payload={success:true,appId:"recruit",contract:"ava-admin-session-v1",
    data:{tab:body.tab,recordId:body.recordId,recordRevision:2,
     fields:body.fields,verifiedFields:["可能得到"],authoritative:true,
     persisted:true,readAfterWrite:true}};
  }else payload={ok:false,error:{code:"UNKNOWN_ACTION"}};
  await route.fulfill({status:200,contentType:"application/json",
   headers:{"access-control-allow-origin":"*"},body:JSON.stringify(payload)});
 });
 const ticket="acceptance-ticket",nonce="acceptance-nonce";
 await page.goto("about:blank");
 await page.evaluate(([ticket,nonce])=>{
  window.name="ava-admin-session-v1:"+JSON.stringify({
   type:"ava-admin-session-context",appId:"recruit",launchTicket:ticket,
   launchNonce:nonce,browserProof:"browser-proof",expiresAt:new Date(Date.now()+60000).toISOString(),
   contract:"ava-admin-session-v1"
  });
 },[ticket,nonce]);
 await page.goto(baseUrl+"/index.html?avaEntry=admin&avaAdminLaunch="+ticket+"&avaAdminLaunchNonce="+nonce);
 await page.getByRole("tab",{name:"理財工作取捨"}).click();
 await page.getByRole("combobox",{name:"選擇官方紀錄"}).selectOption("07-0001");
 await page.getByRole("textbox",{name:"可能得到"}).fill("已驗證文字更新");
 await page.getByRole("button",{name:"確認發佈官方修改"}).click();
 await page.getByRole("status").filter({hasText:"重新讀取核對"}).waitFor({timeout:10000});
 assert.equal(writeCount,1);
 assert.equal(await page.getByRole("textbox",{name:"可能得到"}).inputValue(),"已驗證文字更新");
 assert.equal(new URL(page.url()).searchParams.has("avaAdminLaunch"),false);
 assert.deepEqual(errors,[]);
 await page.close();
});

for(const viewport of [
 {name:"phone",width:390,height:844},
 {name:"foldable-unfolded",width:717,height:768},
 {name:"ipad-portrait",width:768,height:1024},
 {name:"ipad-landscape",width:1024,height:768}
]){
 test("Frontstage has no settings or User Edit controls; return sits above the main card: "+viewport.name,async()=>{
  if(!browserAvailable)return test.skip("Chromium unavailable");
  const page=await browser.newPage({viewport:{width:viewport.width,height:viewport.height}});
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  await page.goto(baseUrl+"/index.html?avaEntry=frontend");
  assert.equal(await page.locator("body").getAttribute("data-ava-mode"),"frontend");
  for(const id of ["settingsButton","sessionsButton","modeButton"]){
   assert.equal(await page.locator("#"+id).isVisible(),false,id+" must be hidden from Frontstage");
  }
  assert.equal(await page.locator(".recruit-user-edit-toolbar").isVisible(),false);
  const outside=await page.evaluate(()=>{
   const button=document.getElementById("avaReturnButton");
   const card=document.querySelector(".flow-page.active .hero-card");
   const nav=button.closest(".recruit-global-nav");
   const rect=button.getBoundingClientRect(),cardRect=card.getBoundingClientRect();
   return {outside:!!nav&&!card.contains(button)&&document.querySelector(".app-header").contains(button),
     above:rect.bottom<=cardRect.top,contained:rect.left>=0&&rect.right<=innerWidth,
     touch:rect.height>=44,overflow:document.documentElement.scrollWidth>innerWidth};
  });
  assert.equal(outside.outside,true);
  assert.equal(outside.above,true);
  assert.equal(outside.contained,true);
  assert.equal(outside.touch,true);
  assert.equal(outside.overflow,false);
  await page.locator('[data-step="welcome"] [data-next]').click();
  assert.equal(await page.locator('[data-step="ideal"].active .page-control [data-back]').count(),1);
  const pageBack=await page.locator('[data-step="ideal"].active').evaluate(el=>{
   const back=el.querySelector(".page-control [data-back]");
   const card=el.querySelector(".question-card");
   return back.getBoundingClientRect().bottom<=card.getBoundingClientRect().top;
  });
  assert.equal(pageBack,true);
  await page.locator('[data-step="ideal"].active [data-back]').click();
  assert.equal(await page.locator('[data-step="welcome"].active').count(),1);
  assert.deepEqual(errors,[]);
  await page.close();
 });
}
test("User entry retains same Frontstage with in-place editor while Admin entry stays isolated",async()=>{
 if(!browserAvailable)return test.skip("Chromium unavailable");
 const page=await browser.newPage({viewport:{width:768,height:1024}});
 await page.goto(baseUrl+"/index.html?avaEntry=user");
 assert.equal(await page.locator("body").getAttribute("data-ava-mode"),"user");
 assert.equal(await page.locator(".recruit-user-edit-toolbar").isVisible(),true);
 assert.equal(await page.locator("#settingsButton").isVisible(),true);
 assert.equal(await page.locator("#avaReturnButton").getAttribute("href"),
   "https://ivancww.github.io/avaplatform/?avaSurface=user");
 await page.goto(baseUrl+"/index.html?avaEntry=frontend");
 assert.equal(await page.locator(".recruit-user-edit-toolbar").isVisible(),false);
 await page.close();
});

const reviewSizes = [
  ["ipad-portrait",768,1024], ["ipad-landscape",1024,768],
  ["mobile",390,844], ["v5-unfolded",717,768],
  ["v5-folded",360,800], ["desktop",1440,900]
];

for(const [device,width,height] of reviewSizes){
  test(`ranked discovery and card navigation at ${device}`,async()=>{
    assert.ok(browserAvailable,"Install Playwright Chromium for rendered acceptance");
    const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});
    const dir=path.join(root,"ui-snapshots");
    fs.mkdirSync(dir,{recursive:true});
    const capture=async name=>{
      await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
      await page.screenshot({path:path.join(dir,`${device}-${name}.png`),fullPage:true});
    };
    const next=()=>page.locator(".flow-page.active [data-next]").click();
    await page.goto(baseUrl+"/index.html?avaEntry=frontend");
    assert.equal(await page.locator(".brand-mark").innerText(),"R");
    assert.equal(await page.locator(".header-actions").isVisible(),false);
    await capture("header");
    await next();
    const options=page.locator("#idealOptions .option");
    assert.equal(await options.count(),10);
    assert.equal(await page.locator("#idealOptions").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length),width>650?2:1);
    const labels=await options.allTextContents();
    for(let i=0;i<3;i++){
      assert.equal(await page.locator(".flow-page.active [data-next]").isEnabled(),false);
      await options.nth(i).click();
    }
    await options.nth(3).click();
    assert.equal(await page.locator("#idealStatus").innerText(),"已選 3/3");
    await capture("values");
    await next();
    await page.getByRole("button",{name:"上移"+labels[2],exact:true}).click();
    await capture("ranking");
    await next();
    const headings=page.locator("#whyThreeFields h3");
    assert.deepEqual(await headings.allTextContents(),[labels[0],labels[2],labels[1]].map((v,i)=>`Top ${i+1} · ${v}`));
    assert.equal(await page.locator("#whyThreeFields textarea").count(),0);
    for(let i=0;i<3;i++)await page.locator(`#whyThreeFields [data-value-index="${i}"] .option`).nth(i).click();
    await capture("reasons");
    await page.locator(".flow-page.active [data-back]").click();
    await page.getByRole("button",{name:"上移"+labels[1],exact:true}).click();
    await next();
    await page.reload();
    await page.click("#resumeButton");
    assert.deepEqual(await page.locator('#whyThreeFields .option[aria-pressed="true"]').allTextContents(),["生活需要","長遠目標","個人發展"]);
    await next();
    await page.click('#employmentOptions [data-value="not-employed"]');
    await next();
    await next();
    await page.click('#interestOptions [data-value="maybe"]');
    for(let i=0;i<5;i++)await next();
    assert.equal(await page.locator("#industryGroups img").count(),1);
    await capture("scope");
    const failed=await page.evaluate(()=>{
      const pages=[...document.querySelectorAll(".flow-page")];
      const invalid=[];
      for(const page of pages.filter(p=>p.querySelector(".question-card"))){
        pages.forEach(p=>p.classList.toggle("active",p===page));
        const card=page.querySelector(".question-card").getBoundingClientRect();
        const buttons=page.querySelectorAll("[data-back]");
        const back=buttons[0].getBoundingClientRect();
        const next=page.querySelector("[data-next]").getBoundingClientRect();
        if(buttons.length!==1 || back.height<44 || back.top<document.querySelector("header").getBoundingClientRect().bottom ||
          back.bottom>card.top || Math.abs(back.left-card.left)>1 || next.top<card.bottom ||
          Math.abs(next.right-card.right)>1 || document.documentElement.scrollWidth>innerWidth)invalid.push(page.dataset.step);
      }
      return invalid;
    });
    assert.deepEqual(failed,[]);
    await page.close();
  });
}

test("v2.1.4 backup preserves legacy written reasons",async()=>{
 const page=await browser.newPage();
 const old={id:"legacy",name:"Legacy",step:"why-three",ideal:["工作穩定","時間自主","工作有意義"],reasons:{"工作穩定":"舊有文字"},satisfaction:{"時間自主":"yes"},stayReason:"舊有原因",updatedAt:"2026-11-20T12:00:00Z"};
 await page.goto(baseUrl+"/index.html?avaEntry=user");
 await page.click("#settingsButton");
 const backup=Buffer.from(JSON.stringify({type:"ava-recruit-backup",version:"v2.1.4",sessions:[old],activeId:"legacy",userOverrides:{}}));
 await Promise.all([page.waitForEvent("load"),page.locator("#importInput").setInputFiles({name:"backup.json",mimeType:"application/json",buffer:backup})]);
 await page.goto(baseUrl+"/index.html?avaEntry=frontend");await page.click("#resumeButton");
 await page.locator('#whyThreeFields [data-value-index="0"] .option').last().click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("ava:recruit:sessions:v2"))[0]);
 assert.equal(saved.reasons["工作穩定"],"舊有文字");assert.equal(saved.satisfaction["時間自主"],"yes");assert.equal(saved.stayReason,"舊有原因");
 assert.equal(await page.locator('.flow-page.active textarea').count(),0);
 await page.close();
});

test("v2.1.5 backup preserves conversation choices and legacy reasons",async()=>{
 const page=await browser.newPage();
 const old={id:"legacy",name:"Legacy",step:"why-three",ideal:["工作穩定","時間自主","工作有意義"],reasons:{"工作穩定":"舊有文字"},satisfaction:{"時間自主":"yes"},stayReason:"舊有原因",conversationReasons:{"時間自主":"個人發展"},conversationStay:"family",updatedAt:"2026-11-20T12:00:00Z"};
 await page.goto(baseUrl+"/index.html?avaEntry=user");
 await page.click("#settingsButton");
 const backup=Buffer.from(JSON.stringify({type:"ava-recruit-backup",version:"v2.1.5",sessions:[old],activeId:"legacy",userOverrides:{}}));
 await Promise.all([page.waitForEvent("load"),page.locator("#importInput").setInputFiles({name:"backup.json",mimeType:"application/json",buffer:backup})]);
 await page.goto(baseUrl+"/index.html?avaEntry=frontend");await page.click("#resumeButton");
 await page.locator('#whyThreeFields [data-value-index="0"] .option').last().click();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("ava:recruit:sessions:v2"))[0]);
 assert.equal(saved.reasons["工作穩定"],"舊有文字");assert.equal(saved.satisfaction["時間自主"],"yes");assert.equal(saved.stayReason,"舊有原因");assert.equal(saved.conversationReasons["時間自主"],"個人發展");assert.equal(saved.conversationStay,"family");
 assert.equal(await page.locator('.flow-page.active textarea').count(),0);
 await page.close();
});

test("older candidate keeps obsolete choice evidence but must consciously reselect a current value",async()=>{
 assert.ok(browserAvailable,"Browser regression requires Chromium");
 const page=await browser.newPage({viewport:{width:768,height:1024}});
 const old={
  id:"candidate-legacy-recruit-2026",name:"Legacy candidate",
  step:"why-three",updatedAt:"2026-11-20T12:00:00Z",
  ideal:["收入有上升空間","穩定收入","時間自主"],
  reasons:{"穩定收入":"原來嘅收入想法","時間自主":"舊想法"},
  satisfaction:{},employment:"",current:[],income:{packageId:"PA18",mbAmount:10000}
 };
 await page.addInitScript(saved=>{
  localStorage.setItem("ava:recruit:sessions:v2",JSON.stringify([saved]));
  localStorage.setItem("ava:recruit:active-session:v2",saved.id);
 },old);
 await page.goto(baseUrl+"/index.html?avaEntry=frontend");
 await page.click("#resumeButton");
 assert.equal(await page.locator('[data-step="ideal"].active').count(),1);
 assert.equal(await page.locator("#idealOptions .option").count(),10);
 assert.equal(await page.locator('#idealOptions [data-value="穩定收入"]').count(),0);
 assert.equal(await page.locator('#idealOptions [data-value="工作穩定"]').count(),1);
 assert.match(await page.locator("#legacyIdealNote").innerText(),/穩定收入/);
 assert.equal(await page.locator('#idealOptions .option[aria-pressed="true"]').count(),2);
 await page.locator('#idealOptions [data-value="工作穩定"]').click();
 await page.locator('[data-step="ideal"].active [data-next]').click();
 await page.locator('[data-step="rank"].active [data-next]').click();
 assert.equal(await page.locator('[data-step="why-three"].active').count(),1);
 const store=await page.evaluate(()=>{
  const item=JSON.parse(localStorage.getItem("ava:recruit:sessions:v2"))[0];
  return {ideal:item.ideal,retired:item.retiredIdealSelections,oldReason:item.reasons["穩定收入"]};
 });
 assert.ok(store.ideal.includes("工作穩定"));
 assert.ok(!store.ideal.includes("穩定收入"));
 assert.deepEqual(store.retired,["穩定收入"]);
 assert.equal(store.oldReason,"原來嘅收入想法");
 await page.close();
});


test("bottom shortcuts and optional conversations preserve sessions",async()=>{
 const page=await browser.newPage({viewport:{width:768,height:1024},reducedMotion:"reduce"});
 await page.goto(baseUrl+"/index.html?avaEntry=frontend");
 const errors=[];page.on("pageerror",error=>errors.push(error.message));
 assert.equal(await page.locator("#headerVersion").innerText(),"v2.1.8");
 await page.locator('[data-jump="industry-prospects"]').click();
 assert.equal(await page.locator('[data-step="industry-prospects"].active').count(),1);
 await page.locator('[data-jump="income-intro"]').click();
 assert.equal(await page.locator('[data-step="income-intro"].active').count(),1);
 await page.locator('.flow-page.active [data-back]').click();
 assert.equal(await page.locator('[data-step="industry-prospects"].active').count(),1);
 await page.locator('[data-jump="ideal"]').click();
 for(let i=0;i<3;i++)await page.locator('#idealOptions .option').nth(i).click();
 await page.locator('.flow-page.active [data-next]').click();await page.locator('.flow-page.active [data-next]').click();
 await page.locator('#whyThreeFields [data-value-index="0"] .option').last().click();
 assert.equal(await page.locator('.flow-page.active textarea, .flow-page.active input').count(),0);
 await page.screenshot({path:path.join(root,'ui-snapshots','v215-reasons.png'),fullPage:true});
 await page.locator('.flow-page.active [data-next]').click();await page.click('#employmentOptions [data-value="employed"]');await page.locator('.flow-page.active [data-next]').click();
 assert.equal(await page.locator('#satisfactionOptions .choice-card').count(),4);
 await page.screenshot({path:path.join(root,'ui-snapshots','v215-satisfaction.png'),fullPage:true});
 await page.locator('.flow-page.active [data-next]').click();
 assert.equal(await page.locator('#stayOptions .choice-card').count(),4);
 await page.screenshot({path:path.join(root,'ui-snapshots','v215-stay.png'),fullPage:true});
 await page.locator('#stayOptions [data-value="other"]').click();
 assert.equal(await page.locator('.flow-page.active textarea, .flow-page.active input').count(),0);
 await page.locator('.flow-page.active [data-next]').click();
 assert.equal(await page.locator('#desiredOptions .choice-card').count(),4);
 await page.locator('#desiredOptions [data-value="other"]').click();
 assert.equal(await page.locator('.flow-page.active textarea, .flow-page.active input').count(),0);
 assert.deepEqual(errors,[]);await page.close();
});

for (const viewport of [
  {name:"ipad-portrait",width:768,height:1024},
  {name:"ipad-landscape",width:1024,height:768},
  {name:"v5-unfolded",width:717,height:768},
  {name:"v5-folded",width:360,height:800},
  {name:"mobile",width:390,height:844},
  {name:"desktop",width:1440,height:900}
]) {
  test(`Stage 2 cards and navigation at ${viewport.name}`,async()=>{
    assert.ok(browserAvailable,"Chromium required for visual acceptance");
    const page=await browser.newPage({viewport:{width:viewport.width,height:viewport.height},reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.goto(baseUrl+"/index.html?avaEntry=frontend");
    await page.locator('[data-jump="industry-prospects"]').click();
    const captures=path.join(root,"ui-snapshots");fs.mkdirSync(captures,{recursive:true});
    const screens=["industry-prospects","industry","ava-method","career-ladder","career-tradeoff"];
    const expectedLinks=[
      "https://ivancww.github.io/medical/?avaEntry=frontend",
      "https://ivancww.github.io/critical-illness-/?avaEntry=frontend",
      "https://ivancww.github.io/5pay-saving-plan/?avaEntry=frontend",
      "https://ivancww.github.io/everbliss/?avaEntry=frontend"
    ];
    for(const step of screens){
      const current=page.locator(`[data-step="${step}"].active`);
      assert.equal(await current.count(),1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),step+" overflow");
      if(step==="industry-prospects"){
        assert.equal(await current.locator('.prospect-card').count(),3);
        assert.match(await current.innerText(),/專業認可，建立信任與轉介/);
        assert.equal(await current.locator('.prospect-caution').count(),0);
        const colors=await current.locator('.prospect-card').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).borderTopColor));
        assert.equal(new Set(colors).size,3);
      }
      if(step==="industry"){
        assert.equal(await current.locator('img').count(),1);
        await current.locator('img').evaluate(img=>img.decode());
        assert.ok(await current.locator('img').evaluate(img=>img.naturalWidth>0));
        assert.equal(await current.locator('.scope-note').count(),0);
      }
      if(step==="ava-method"){
        assert.equal(await current.locator('.method-card').count(),4);
        assert.deepEqual(await current.locator('.method-card h3').allTextContents(),["Medical","Critical Illness","Saving","退休管理"]);
        assert.deepEqual(await current.locator('.method-card a').evaluateAll(nodes=>nodes.map(n=>n.href)),expectedLinks.map(url=>url+"&avaFrom=recruit&avaRecruitPage=ava-method"));
        assert.equal(await current.locator('.method-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),viewport.width>650?2:1);
      }
      if(step==="career-ladder"){
        assert.equal(await current.locator('.ladder-step').count(),3);
        assert.equal(await current.locator('.disclaimer').count(),0);
      }
      if(step==="career-tradeoff"){
        assert.equal(await current.locator('img').count(),1);
        await current.locator('img').evaluate(img=>img.decode());
        assert.ok(await current.locator('img').evaluate(img=>img.naturalWidth>0));
        assert.match(await current.locator("img").getAttribute("alt"),/你的未來/);
        assert.match(await current.innerText(),/資格/);
      }
      await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
      await page.screenshot({path:path.join(captures,`v216-${viewport.name}-${step}.png`),fullPage:true});
      if(step!==screens[screens.length-1])await current.locator('[data-next]').click();
    }
    assert.deepEqual(errors,[]);
    await page.close();
  });
}

for (const viewport of [
 {name:"ipad-portrait",width:768,height:1024},
 {name:"ipad-landscape",width:1024,height:768},
 {name:"mobile",width:390,height:844},
 {name:"desktop",width:1440,height:900}
]) {
 test(`Career path and income presentation at ${viewport.name}`,async()=>{
  assert.ok(browserAvailable,"Chromium required");
  const page=await browser.newPage({viewport:{width:viewport.width,height:viewport.height},reducedMotion:"reduce"});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const dir=path.join(root,'ui-snapshots');fs.mkdirSync(dir,{recursive:true});
  const capture=async name=>{await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));await page.screenshot({path:path.join(dir,`round2-${viewport.name}-${name}.png`),fullPage:true})};
  await page.goto(baseUrl+'/index.html?avaEntry=frontend');
  await page.locator('[data-jump="industry-prospects"]').click();
  for(const name of ['industry-prospects','industry','ava-method','career-ladder','career-tradeoff'])await page.locator(`[data-step="${name}"] [data-next]`).click();
  await capture('path-choice');
  assert.equal(await page.locator('#pathOptions .choice-card').count(),3);
  await page.locator('#pathOptions [data-value="fulltime"]').click();
  await page.locator('[data-step="path-choice"] [data-next]').click();
  assert.equal(await page.locator('#pathCards .path-card').count(),1);
  assert.match(await page.locator('#pathCards').innerText(),/Full-time/);
  await capture('path-single');
  await page.locator('[data-step="paths"] [data-back]').click();
  await page.locator('#pathOptions [data-value="unknown"]').click();
  await page.locator('[data-step="path-choice"] [data-next]').click();
  assert.equal(await page.locator('#pathCards .path-card').count(),2);
  await capture('path-compare');
  await page.locator('#pathCards [data-path-switch="flexible"]').click();
  assert.equal(await page.locator('#pathCards .path-card').count(),1);
  await page.locator('[data-step="paths"] [data-next]').click();
  assert.equal(await page.locator('[data-step="package-guide"].active').count(),1);
  assert.equal(await page.locator('#packageCards .package-card').count(),1);
  await page.locator('[data-package="FP12"]').click();
  assert.match(await page.locator('#packageCards .package-card h3').innerText(),/FP12/);
  await capture('package');
  await page.locator('[data-step="package-guide"] [data-next]').click();
  assert.equal(await page.locator('#packageInput').inputValue(),'FP12');
  for(const [id,value] of [['medInput','1234567'],['ciInput','234567'],['savInput','345678']]){
   await page.locator('#'+id).fill(value);
   assert.equal(await page.locator('#'+id).inputValue(),Number(value).toLocaleString('en-US'));
  }
  await capture('inputs');
  assert.match(await page.locator('#continuousInput').locator('..').innerText(),/第 1 至第 7 年持續 MDRT/);
  await page.locator('#continuousInput').check();
  await page.locator('[data-step="income-input"] [data-next]').click();
  const incomeState=await page.evaluate(()=>JSON.parse(localStorage.getItem("ava:recruit:sessions:v2"))[0].income);
  assert.equal(incomeState.continuousMdrt,true);
  const E=require("../recruit-engine.js");
  const equalYears=Array.from({length:7},()=>({...incomeState.years[0]}));
  const expectedContinuous=E.calculate({...incomeState,years:equalYears,continuousMdrt:true});
  const expectedBasic=E.calculate({...incomeState,years:equalYears,continuousMdrt:false});
  const comparisonText=await page.locator('#mdrtComparison').innerText();
  assert.match(comparisonText,/第 1 至 7 年|首年及往後六年/);
  assert.ok(comparisonText.includes("$"+Math.round(expectedContinuous.cumulative).toLocaleString("en-US")));
  assert.ok(comparisonText.includes("$"+Math.round(expectedBasic.cumulative).toLocaleString("en-US")));
  assert.ok(comparisonText.includes("門檻"));
  for(let year=1;year<=7;year++)assert.ok(expectedContinuous.yearly[year].mdrt>=expectedBasic.yearly[year].mdrt);
  assert.equal(await page.locator('#incomeSummary .summary-card').count(),1);
  assert.equal(await page.locator('#incomeBreakdown .breakdown-item').count(),6);
  await capture('result');
  await page.locator('#longViewButton').click();await page.locator('#longView details summary').click();
  assert.equal(await page.locator('#incomeChart .stacked-bar').count(),7);
  assert.equal(await page.locator('#incomeTable .renewal-value').count(),7);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("ava:recruit:sessions:v2"))[0]);
  const calculation=require("../recruit-engine.js").calculate(saved.income);
  const rendered=await page.locator('#incomeTable tr').allTextContents();
  for(let i=0;i<7;i++){
   const row=calculation.yearly[i+1];
   assert.ok(rendered[i].includes("$"+Math.round(row.total).toLocaleString("en-US")));
   assert.ok(rendered[i].includes("$"+Math.round(row.rc+row.renewalBonus).toLocaleString("en-US")));
  }
  assert.equal(await page.locator('#incomeChart .segment-renewal').count(),7);
  const totals=await page.locator('#incomeChart .stacked-bar').evaluateAll(nodes=>nodes.map(el=>[...el.children].reduce((sum,part)=>sum+parseFloat(part.style.height),0)));
  for(const total of totals)assert.ok(total===0||Math.abs(total-100)<0.001);
  await capture('chart');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
  assert.deepEqual(errors,[]);await page.close();
 });
}

for(const device of [{name:'ipad',width:768,height:1024},{name:'v5-unfolded',width:717,height:1024},{name:'mobile',width:390,height:844},{name:'desktop',width:1440,height:900}]) test(`career comparison updates and respects choice on ${device.name}`,async()=>{
 const page=await browser.newPage({viewport:{width:device.width,height:device.height}});
 for(const [choice,expected] of [['flexible',['目前工作','Flexible Path']],['fulltime',['目前工作','Full-time Path']],['unknown',['目前工作','Flexible Path','Full-time Path']]]){
  await page.goto(baseUrl+'/index.html?avaEntry=frontend');await page.locator('[data-jump="industry-prospects"]').click();
  for(const name of ['industry-prospects','industry','ava-method','career-ladder','career-tradeoff'])await page.locator(`[data-step="${name}"] [data-next]`).click();
  await page.locator(`#pathOptions [data-value="${choice}"]`).click();await page.locator('[data-step="path-choice"] [data-next]').click();
  if(choice==='unknown')await page.locator('[data-path-switch="flexible"]').click();
  await page.locator('[data-step="paths"] [data-next]').click();await page.locator('[data-step="package-guide"] [data-next]').click();
  await page.locator('#medInput').fill('100000');await page.locator('[data-step="income-input"] [data-next]').click();await page.locator('[data-step="income-result"] [data-next]').click();
  assert.deepEqual(await page.locator('#careerComparison h3').allTextContents(),expected);
  await page.locator('#salaryInput').fill('30000');await page.locator('#growthInput').fill('10');await page.locator('#bonusInput').fill('1');
  const text=await page.locator('#careerComparison .current-job').innerText();assert.match(text,/390,000/);assert.match(text,/429,000/);assert.match(text,/570,999/);
  const flexible=page.locator('#careerComparison .flexible-comparison');
  if(choice==='flexible'||choice==='unknown'){
   assert.equal(await flexible.count(),1);
   const annual=await page.evaluate(()=>JSON.parse(localStorage.getItem('ava:recruit:sessions:v2'))[0].income);
   const simulation=require('../recruit-engine.js').calculate(annual);
   const currentSalaries=[390000,429000,390000*Math.pow(1.1,4)];
   const periods=flexible.locator('.flexible-income-period');
   assert.equal(await periods.count(),3);
   for(const [i,year] of [1,2,5].entries()){
    const expected=Math.round(currentSalaries[i]+simulation.yearly[year].total);
    const displayed=await periods.nth(i).locator('.flexible-income-total strong').innerText();
    assert.ok(displayed.includes(expected.toLocaleString('en-US')),`year ${year} expected ${expected}, got ${displayed}`);
   }
  }else assert.equal(await flexible.count(),0);
  assert.equal(await page.evaluate(()=>document.activeElement.id),'bonusInput');
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.screenshot({path:path.join(root,'ui-snapshots',`v218-comparison-${device.name}-${choice}.png`),fullPage:true});
 }
 await page.close();
});
