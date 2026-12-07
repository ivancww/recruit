(function () {
  "use strict";
  const C = window.RECRUIT_CONTENT, E = window.RecruitEngine;
  const avaEntry=new URLSearchParams(window.location.search).get("avaEntry")||"frontend";
  document.body.dataset.avaMode=["frontend","user","admin"].includes(avaEntry)?avaEntry:"frontend";
  // Presentation surface shows no session management or User/Admin settings.
  // These tools remain available only from their separate, explicit contexts.
  const isFrontstage=document.body.dataset.avaMode==="frontend";
  for(const id of ["modeButton","sessionsButton","settingsButton"]){
    if(isFrontstage)document.getElementById(id).hidden=true;
  }
  let cloudCatalog = null;
  let cloudStatus = "pending";
  const KEYS = { sessions: "ava:recruit:sessions:v2", active: "ava:recruit:active-session:v2", settings: "ava:recruit:user-settings:v2", admin: "ava:recruit:admin-preview:v2" };
  const steps = ["welcome","ideal","rank","why-three","employment","satisfaction","stay-reason","desired-work","change-interest","financial-work","financial-tradeoff","discovery-recap","industry-prospects","industry","ava-method","career-ladder","career-tradeoff","path-choice","paths","income-intro","package-guide","income-input","income-result","career-compare","reflection","complete"];
  const pages = {
    welcome:`<div class="hero-card"><span class="eyebrow">CAREER DISCOVERY</span><h1>先了解你想要嘅工作，<br>再了解保險業。</h1><p>呢個流程唔係要證明你適合。可能適合，亦可能唔適合；重點係將工作內容、可能得到嘅嘢同需要承擔嘅代價一齊看清楚。</p><div class="hero-actions"><button class="primary-button" data-next>開始探索</button><button class="secondary-button" id="resumeButton" hidden>繼續上次進度</button></div></div>`,
    ideal:q("01 · 我的理想工作","如果唔考慮工種，你理想中一份工作最重要係啲乜？","先揀最重要 3 項。選項只係幫你表達自己，冇標準答案。",`<div class="option-grid" id="idealOptions"></div><div class="selection-status" id="idealStatus">已選 0/3</div><p class="recruit-legacy-choice-note" id="legacyIdealNote" role="status" hidden></p>`,true,"排列 Top 3"),
    rank:q("01 · 我的理想工作","排列 Top 3","用上下箭嘴排列你揀嘅三項，將最重要嘅放喺第一位。",`<div class="rank-list" id="rankValues"></div>`,false,"繼續"),
    employment:q("02 · 現時工作","你而家有冇一份主要工作？","",`<div class="single-options" id="employmentOptions"><button class="choice-card" data-value="employed">有，目前有主要工作</button><button class="choice-card" data-value="not-employed">暫時冇主要工作</button><button class="choice-card" data-value="other">其他</button></div>`,true,"繼續"),
    "why-three":q("01 · 最重要嘅三點","點解呢 3 點對你咁重要？","試下講下原因，了解你重視乜，比單純揀選項更重要。",`<div id="whyThreeFields" class="interview-questions"></div>`,false,"了解現職情況",true),
    satisfaction:q("02 · 現時工作","你覺得而家份工，同你想要嘅工作有幾接近？","",`<div id="satisfactionOptions" class="single-options"><button class="choice-card" data-value="close">幾接近</button><button class="choice-card" data-value="partial">有啲地方未滿足</button><button class="choice-card" data-value="far">差距比較大</button><button class="choice-card" data-value="other">其他</button></div>`,false,"繼續",true),
    "stay-reason":q("02 · 現時工作","點解你依然選擇做呢份工？","",`<div id="stayOptions" class="single-options"><button class="choice-card" data-value="income">收入穩定</button><button class="choice-card" data-value="familiar">熟悉工作環境</button><button class="choice-card" data-value="family">家庭或生活需要</button><button class="choice-card" data-value="other">其他</button></div>`,false,"探索改變意願",true),
    "change-interest":q("03 · 轉變意願","如果有工作更接近呢三點，你會唔會想了解？","唔需要即刻決定轉工，冇標準答案。",`<div class="single-options" id="interestOptions"><button class="choice-card" data-value="yes">想，願意了解新機會</button><button class="choice-card" data-value="maybe">未決定，想了解多啲</button><button class="choice-card" data-value="no">暫時唔想轉變</button><button class="choice-card" data-value="other">其他</button></div>`,true,"了解理財策劃工作"),
    "desired-work":q("03 · 理想工作","邊種類型嘅工作最吸引你？","",`<div class="single-options" id="desiredOptions"><button class="choice-card" data-value="employee">受僱工作，制度及職責清晰</button><button class="choice-card" data-value="professional">專業顧問，以知識服務客戶</button><button class="choice-card" data-value="business">自主經營，建立個人事業</button><button class="choice-card" data-value="other">其他</button></div>`,false,"繼續",true),
    "financial-work":q("04 · 理財策劃工作","理財策劃工作，實際上係做乜？","認識工作內容後，再判斷有冇機會符合你嘅三項要求。",`<div class="prospect-grid"><article class="prospect-card"><h3>了解客戶</h3><p>聆聽人生目標、家庭需要及現有財務保障。</p></article><article class="prospect-card"><h3>分析及規劃</h3><p>理解醫療、危疾、儲蓄及退休需要，按規定提供合適方案。</p></article><article class="prospect-card"><h3>長期服務</h3><p>定期保障檢視、跟進變化、協助索償及維繫關係。</p></article></div><p class="disclaimer">工作亦涉及主動開拓客戶、專業學習、合規要求同不穩定收入。</p>`,false,"睇得到同付出",true),
    "financial-tradeoff":q("04 · 理財工作嘅取捨","可能得到啲乜？又需要付出啲乜？","同樣用「得到 × 代價」去了解理財工作，不預設你一定適合。",`<div id="firstCareerTradeoffs" class="comparison-grid"></div><p class="disclaimer">你可以選擇繼續了解，亦可以維持現況，唔需要作招聘承諾。</p>`,false,"整理探索結果",true),
    "discovery-recap":q("第一階段 · 職業探索","先整理你想要嘅工作，再了解另一個選擇","你所重視嘅價值，會係接落嚟判斷理財策劃工作係咪適合自己嘅參考，而唔係由 App 幫你評分。",`<div class="discovery-journey" aria-label="職業探索流程"><div class="discovery-node">理想工作<span>選出你最重視嘅三項</span></div><div class="discovery-node">現時工作<span>你已經擁有啲乜</span></div><div class="discovery-node">取捨分析<span>得到同代價一齊睇</span></div></div><div id="discoveryRecap" class="discovery-recap"></div><p class="disclaimer">以上係你自己嘅探索答案，冇自動配對結論。下一階段只係了解行業前景、職級及工作模式，唔代表轉工決定。</p>`,false,"了解理財策劃行業前景",true),
    "industry-prospects":q("第二階段 · 行業前景","理財策劃，點解有長期發展空間？","了解客戶需要與專業服務帶來嘅發展機會。",`<div class="prospect-grid"><article class="prospect-card"><h3>人生不同階段，都有唔同需要</h3><p>個人、家庭、醫療、教育、退休同企業需要，會隨人生階段改變。</p></article><article class="prospect-card"><h3>一次投保以外，仲有持續服務</h3><p>透過定期檢視、保單服務及索償支援，建立長遠客戶關係。</p></article><article class="prospect-card"><h3>專業認可，建立信任與轉介</h3><p>持續累積專業知識，以優質服務建立信譽與客戶信任，創造轉介機會。</p></article></div>`,false,"了解實際理財業務",true),
    industry:q("04 · 真正了解保險業","一份事業，多元服務機會","保險工作唔只係介紹一種產品，而係了解唔同客戶喺個人、家庭、生活同公司方面嘅保障需要。",`<div class="circular-diagram" id="industryGroups"></div>`,false,"睇 AVA 工作方法",true),
    "ava-method":q("04 · AVA 方法","將複雜問題，變成客戶容易理解嘅一步一步","AVA 唔只係 Apps；佢係由現況、目標、數字差距到自主決定嘅工作方法。",`<div class="method-grid" id="methodCards"></div>`,false,"了解職業發展路線",true),
    "career-ladder":q("第二階段 · 職級及發展","由學習專業，到個人業務，再到管理發展","先理解工作發展嘅方向，避免用未核實嘅職級名稱、晉升年期或收入承諾。",`<div class="career-ladder" id="careerLadder"><div class="ladder-step"><div class="ladder-index">01</div><div><h3>新人入門 · New Agent</h3><p>完成適用培訓及資格要求，學習產品、服務流程、客戶溝通與業務紀律。</p></div></div><div class="ladder-step"><div class="ladder-index">02</div><div><h3>個人業務發展</h3><p>建立客戶基礎、持續跟進、保障檢視、累積轉介及個人專業能力。</p></div></div><div class="ladder-step"><div class="ladder-index">03</div><div><h3>管理方向 · AUM／團隊發展</h3><p>有意向並符合公司正式要求，可進一步了解團隊、招聘、培訓與管理責任。</p></div></div></div>`,false,"看看事業發展機會",true),
    "career-tradeoff":q("05 · 事業發展","你的事業・收入持續累積","了解事業發展可能帶來嘅機會。",`<div class="circular-diagram" id="careerTradeoffs"></div>`,false,"睇如何開始",true),
    "path-choice":q("06 · 如何開始","如果你覺得呢個行業有值得了解嘅地方，你比較想用咩方式探索？","",`<div class="single-options" id="pathOptions"><button class="choice-card" data-value="flexible"><strong>漸進發展／Flexible Path</strong><small>保留主要收入來源，邊學習、邊體驗，再決定下一步。</small></button><button class="choice-card" data-value="fulltime"><strong>全力發展／Full-time Path</strong><small>將主要時間投入專業、客戶基礎及事業發展。</small></button><button class="choice-card" data-value="unknown"><strong>想了解兩種情況</strong><small>先用相同框架比較兩種模式。</small></button></div>`,true,"繼續"),
    paths:q("06 · 雙 Career Path","Career Path","了解你選擇嘅發展方式。",`<div class="path-grid" id="pathCards"></div>`,false,"選擇招聘方案",true),
    "income-intro":q("07 · Income Simulator","收入由邊度形成？","",`<div class="income-formula"><span>個人業務</span><b>＋</b><span>適用津貼</span><b>＋</b><span>持續發展收入</span><b>＋</b><span>適用獎勵／管理發展</span></div><p class="disclaimer">具體項目按現有正式 Recruit Engine、所選計劃及輸入假設計算。模擬結果並非收入保證。</p>`,false,"建立簡單情境"),
    "package-guide":q("07 · Recruitment Packages","三個招聘方案，先了解再選擇","比較津貼選項、入職資格與計算方式。以下根據現有 Recruit 資料展示，並非已核實的最新公司招聘條款。",`<div class="package-grid" id="packageCards" aria-label="招聘方案選擇"></div><p class="disclaimer">注意：方案資格須另經正式核實，程式不會自動判斷申請人是否合資格。TTFS 目前引擎未完整建模相關門檻與批核條件。所有金額只作情境示範，非收入承諾。</p>`,false,"使用所選方案計算",true),
    "income-input":q("07 · Simple Scenario","先建立第 1 年情境","預設唔放入任何收入假設，由你按實際情況輸入；如要保留原有逐年控制，可展開 7 年詳細設定。",`<div class="sim-grid"><label>Recruitment Package<select id="packageInput"></select></label><label>目標每月津貼（MB）<select id="mbInput"></select></label><label>醫療保費<input id="medInput" inputmode="numeric" value="0"></label><label>危疾保費<input id="ciInput" inputmode="numeric" value="0"></label><label>儲蓄保費<input id="savInput" inputmode="numeric" value="0"></label></div><div id="requirementSummary" class="callout"></div><div class="check-row"><label><input id="continuousInput" type="checkbox"> 假設第 1 至第 7 年持續 MDRT 達標</label><label><input id="excellentInput" type="checkbox"> 卓越顧問花紅</label></div><details id="yearEditor"><summary>查看／設定 7 年詳細業務</summary><div class="table-wrap"><table><thead><tr><th>年份</th><th>醫療</th><th>危疾</th><th>儲蓄</th></tr></thead><tbody id="yearInputs"></tbody></table></div></details>`,false,"計算情境",true),
    "income-result":q("07 · 模擬結果 × 形成條件","結果同要求，要一齊睇","按目前輸入及假設計算的模擬結果，並非收入保證。",`<div id="incomeSummary" class="summary-grid"></div><div id="incomeBreakdown" class="income-breakdown" aria-live="polite"></div><div id="incomeRequirements" class="callout"></div><section id="mdrtComparison"></section><button class="text-button" id="longViewButton">睇現有正式 7 年預測期</button><div id="longView" hidden><h3>目前輸入情境 · 七年收入組成</h3><div class="chart-legend" id="incomeChartLegend"></div><div class="chart" id="incomeChart"></div><details><summary>查看詳細計算</summary><div class="table-wrap"><table><thead><tr><th>年份</th><th>FYC</th><th>MB</th><th>YEB</th><th>MDRT</th><th class="renewal-value">續保</th><th>總收入</th><th>累積</th></tr></thead><tbody id="incomeTable"></tbody></table></div></details></div>`,false,"比較 Career Path",true,"修改情境"),
    "career-compare":q("08 · Career Path Comparison","唔只比較人工，亦比較發展結構","",`<div class="salary-inputs"><label>目前月薪<input id="salaryInput" type="number" min="0" inputmode="numeric" placeholder="可選填"></label><label>每年薪酬增長假設 %<input id="growthInput" type="number" min="-100" max="100" step="0.1" value="0"></label><label>每年 Bonus（月數）<input id="bonusInput" type="number" min="0" max="24" step="0.1" value="0"></label></div><div id="careerComparison" class="career-comparison"></div><p class="disclaimer">兩條路線沿用同一組招聘方案及業務模擬，並非各自預測；收入不保證，資格視乎實際情況。</p>`,false,"最後整理",true),
    reflection:q("09 · Reflection","回到你最重視嘅三樣嘢","",`<div id="idealRecap" class="rank-list compact"></div><div id="reflectionFrame" class="reflection-frame"></div><h3>睇完之後，你覺得邊一部分最值得再了解？</h3><div class="option-grid" id="reflectionOptions"></div>`,false,"保存今次探索",true),
    complete:`<div class="hero-card"><span class="eyebrow">REFLECTION SAVED</span><h1>可能適合，亦可能唔適合。</h1><p>你已經保存今次探索。下次可以由目前進度繼續，亦可以切換 Flexible／Full-time Path，前面嘅理想工作與現職資料會保留。</p><div class="hero-actions"><button class="primary-button" id="reviewButton">查看我的整理</button><button class="secondary-button" id="newSessionButton">建立另一個 Session</button></div></div>`
  };
  function q(label,title,support,body,disabled,next,wide,back="返回"){return `<div class="page-control"><button class="secondary-button" data-back>← ${back}</button><span class="page-count" aria-label="當前步驟"></span></div><div class="question-card${wide?" wide":""}"><span class="step-label">${label}</span><h2>${title}</h2>${support?`<p>${support}</p>`:""}${body}</div><div class="flow-actions flow-actions--below"><button class="primary-button" data-next ${disabled?"disabled":""}>${next}</button></div>`}
  const shell=document.getElementById("flowShell"); shell.innerHTML=steps.map(s=>`<section class="flow-page" data-step="${s}">${pages[s]}</section>`).join("")+`<nav id="journeyPhase" class="journey-phase" aria-label="快速前往"></nav>`;
  let sessions=read(KEYS.sessions,[]), activeId=localStorage.getItem(KEYS.active), mode="recruiter", step="welcome", result=null;
  let state=fresh();
  let shortcutReturn=null;
  let userEditor=null;
  function fresh(){return {id:`candidate-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:"Candidate",updatedAt:new Date().toISOString(),step:"welcome",ideal:[],employment:"",current:[],reasons:{},satisfaction:{},stayReason:"",changeInterest:"",desiredType:"",desiredDetail:"",path:"",availability:{},income:{packageId:"PA18",mbAmount:10000,years:Array.from({length:7},()=>({med:0,ci:0,sav:0})),continuousMdrt:false,excellentAgent:false},salary:{monthly:0,growth:0,bonus:0},reflection:[]}}
  function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
  function save(show=false){state.step=step;state.updatedAt=new Date().toISOString();const at=sessions.findIndex(s=>s.id===state.id);if(at>=0)sessions[at]=state;else sessions.unshift(state);localStorage.setItem(KEYS.sessions,JSON.stringify(sessions));localStorage.setItem(KEYS.active,state.id);activeId=state.id;if(show)toast("進度已保存喺呢部裝置")}
  function escape(s){const d=document.createElement("div");d.textContent=String(s??"");return d.innerHTML}
  function money(n){return "$"+Math.round(Number(n)||0).toLocaleString("en-US")}
  function flowSteps(){return userEditor?userEditor.sequence():steps;}
  function go(target, persist=true){
    const flow=flowSteps();
    if(!flow.includes(target))return;
    // Older candidate responses are evidence, not silently interchangeable values.
    // "穩定收入" is NOT auto-renamed to "工作穩定": their meanings differ.
    if(["ideal","rank","why-three"].includes(target)){
    const previous=Array.isArray(state.ideal)?state.ideal:[];
    const current=previous.map(value=>value==="工作與生活平衡"?"Work-Life Balance":value);
    const retired=previous.filter(value=>!C.idealValues.includes(value)&&value!=="工作與生活平衡");
    if(retired.length){
      state.retiredIdealSelections=[...new Set([...(state.retiredIdealSelections||[]),...retired])];
    }
    if(previous.includes("工作與生活平衡")){
      state.reasons ||= {};
      state.satisfaction ||= {};
      if(state.reasons["工作與生活平衡"] && !state.reasons["Work-Life Balance"])
        state.reasons["Work-Life Balance"]=state.reasons["工作與生活平衡"];
      if(state.satisfaction["工作與生活平衡"] && !state.satisfaction["Work-Life Balance"])
        state.satisfaction["Work-Life Balance"]=state.satisfaction["工作與生活平衡"];
    }
    state.ideal=[...new Set(current.filter(value=>C.idealValues.includes(value)))].slice(0,3);
    }
    if(["rank","why-three"].includes(target) && state.ideal.length!==3)
      target="ideal";
    if(target==="package-guide" && ["paths","income-intro"].includes(step))state.packageOrigin=step;
    step=target;
    const at=flow.indexOf(step);
    const anchor=steps.includes(step)?step:flow.slice(0,at).reverse().find(x=>steps.includes(x))||"welcome";
    const phase=document.getElementById("journeyPhase");
    const phaseIndex=steps.indexOf(anchor)<steps.indexOf("industry-prospects")?0:steps.indexOf(anchor)<steps.indexOf("income-intro")?1:2;
    phase.hidden=false;
    phase.innerHTML=["職業探索","行業前景／職級","方案及收入"].map((name,i)=>
      `<button type="button" class="journey-phase-item${i===phaseIndex?" current":""}" data-jump="${["ideal","industry-prospects","income-intro"][i]}"${i===phaseIndex?' aria-current="step"':""}>${name}</button>`).join("");
    phase.querySelectorAll("[data-jump]").forEach(button=>button.onclick=()=>{
      if(step==="welcome" && activeId){
        let returnCandidate=activeId;
    try{const context=JSON.parse(sessionStorage.getItem("ava:recruit:return-context:v1")||"null");if(context?.page==="ava-method" && sessions.some(session=>session.id===context.candidateId))returnCandidate=context.candidateId}catch{}
    const saved=sessions.find(session=>session.id===returnCandidate);
        if(saved)state=saved;
      }
      shortcutReturn={from:step,to:button.dataset.jump};
      go(button.dataset.jump);
    });
    document.querySelectorAll(".flow-page").forEach(p=>p.classList.toggle("active",p.dataset.step===step));
    document.querySelectorAll(`[data-step="${step}"] .page-count`).forEach(el=>{el.textContent=`${at} / ${flow.length-2}`});
    document.getElementById("progressFill").style.width=`${Math.max(0,at)/(flow.length-2)*100}%`;
    render();if(userEditor)userEditor.afterRender();if(persist)save();window.scrollTo({top:0,behavior:"smooth"});
  }
  function next(){
    shortcutReturn=null;
    const flow=flowSteps(),i=flow.indexOf(step);
    if(step==="ideal" && state.ideal.length!==3)return;
    if(step==="employment"&&state.employment!=="employed"){go("desired-work");return}
    if(step==="paths"){go("package-guide");return}
    if(step==="income-input")compute();
    go(flow[Math.min(i+1,flow.length-1)]);
  }
  function back(){
    if(shortcutReturn && step===shortcutReturn.to){
      const target=shortcutReturn.from;shortcutReturn=null;go(target);return;
    }
    const flow=flowSteps(),i=flow.indexOf(step);
    if(step==="desired-work"&&state.employment!=="employed"){go("employment");return}
    if(step==="package-guide"){go(["paths","income-intro"].includes(state.packageOrigin)?state.packageOrigin:"income-intro");return}
    go(flow[Math.max(i-1,0)]);
  }
  function optionButtons(items,selected){return items.map(x=>`<button class="option${selected.includes(x)?" selected":""}" data-value="${escape(x)}" aria-pressed="${selected.includes(x)}">${escape(x)}</button>`).join("")}
  function render(){
    if(step==="welcome"){const b=document.getElementById("resumeButton");b.hidden=!activeId;b.onclick=()=>{const s=sessions.find(x=>x.id===activeId);if(s){state=s;result=null;go(s.step==="complete"?"reflection":s.step)}}}
    if(step==="ideal"){
      renderMulti("idealOptions",cloudCatalog ? cloudCatalog.idealValues : C.idealValues,state.ideal,"idealStatus");
      const notice=document.getElementById("legacyIdealNote");
      const retired=Array.isArray(state.retiredIdealSelections)?state.retiredIdealSelections:[];
      notice.hidden=!retired.length||state.ideal.length===3;
      notice.textContent=notice.hidden?"":"舊版選項（"+retired.join("、")+"）已不再提供；原有原因仍保留於本機候選人備份。請從現有十項重新選滿三項。";
    }
    if(step==="employment")renderSingle("employmentOptions",state.employment);
    if(step==="rank")renderRanking();
    if(step==="why-three")renderWhyThree();
    if(step==="satisfaction")renderInterviewSingle("satisfactionOptions","conversationSatisfaction");
    if(step==="stay-reason")renderInterviewSingle("stayOptions","conversationStay");
    if(step==="change-interest")renderInterviewSingle("interestOptions","changeInterest");
    if(step==="desired-work")renderInterviewSingle("desiredOptions","desiredType");
    if(step==="financial-tradeoff")document.getElementById("firstCareerTradeoffs").innerHTML=(cloudCatalog ? cloudCatalog.careerTradeoffs : C.careerTradeoffs).map(([title,gain,cost])=>`<article class="comparison-card"><h3>${escape(title)}</h3><p class="gain"><strong>可能得到：</strong>${escape(gain)}</p><p class="cost"><strong>需要付出：</strong>${escape(cost)}</p></article>`).join("");
    if(step==="industry")document.getElementById("industryGroups").innerHTML=diagramPreview('<img src="assets/business-approved.png" alt="多元業務發展：個人家庭、企業、旅遊樓宇車保">',"多元業務發展")+'<p class="diagram-conditions">實際服務按適用牌照、資格及公司可提供範圍。</p>';
    if(step==="ava-method")document.getElementById("methodCards").innerHTML=C.avaMethods.map(x=>`<article class="method-card"><h3>${x.title}</h3><p>${x.text}</p><a href="${x.url}&avaFrom=recruit&avaRecruitPage=ava-method" data-recruit-launch target="${isFrontstage?"_self":"_blank"}" rel="noopener">開啟獨立 AVA Module ↗</a></article>`).join("");
    if(step==="career-tradeoff")document.getElementById("careerTradeoffs").innerHTML=diagramPreview('<img src="assets/future-approved.png" alt="你的未來：收入成長、時間自主、事業發展、個人與公司殊榮、享受公司旅遊、人脈資產">',"你的未來")+'<p class="diagram-conditions">收入並非保證；旅遊及獎項須符合適用公司計劃與資格。</p>';
    if(step==="path-choice")renderSingle("pathOptions",state.path==="other"?"unknown":state.path);
    if(step==="paths")renderPaths();
    if(step==="package-guide")renderPackageGuide();
    if(step==="discovery-recap")renderDiscoveryRecap();
    if(step==="income-input")renderIncomeInput();
    if(step==="income-result")renderIncomeResult();
    if(step==="career-compare")renderCareer();
    if(step==="reflection")renderReflection();
    bindPage();
  }
  function renderMulti(id,items,selected,statusId){const box=document.getElementById(id);box.innerHTML=optionButtons(items,selected);document.getElementById(statusId).textContent=`已選 ${selected.length}/3`;document.querySelector(`[data-step="${step}"] [data-next]`).disabled=selected.length!==3;box.querySelectorAll(".option").forEach(b=>b.onclick=()=>{const v=b.dataset.value,i=selected.indexOf(v);if(i>=0)selected.splice(i,1);else if(selected.length<3)selected.push(v);render();save()})}
  function renderSingle(id,value){const box=document.getElementById(id);box.querySelectorAll("[data-value]").forEach(b=>{b.classList.toggle("selected",b.dataset.value===value);b.setAttribute("aria-pressed",String(b.dataset.value===value));b.onclick=()=>{if(id==="employmentOptions")state.employment=b.dataset.value;else {state.path=b.dataset.value;state.pathComparisonChoice=b.dataset.value;}render();save()}});document.querySelector(`[data-step="${step}"] [data-next]`).disabled=!value}
  function renderRanking(){
    const list=document.getElementById("rankValues");
    list.replaceChildren();
    state.ideal.forEach((value,index)=>{
      const row=document.createElement("div");
      row.className="rank-item";
      const label=document.createElement("strong");
      label.textContent=`Top ${index+1} · ${value}`;
      row.append(label);
      for(const [delta,direction,arrow] of [[-1,"上移","↑"],[1,"下移","↓"]]){
        const to=index+delta;
        const button=document.createElement("button");
        button.className="secondary-button";
        button.textContent=arrow;
        button.setAttribute("aria-label",direction+value);
        button.disabled=to<0 || to>=state.ideal.length;
        button.onclick=()=>{
          [state.ideal[index],state.ideal[to]]=[state.ideal[to],value];
          save();renderRanking();
          list.children[to].querySelector("button:not(:disabled)").focus();
        };
        row.append(button);
      }
      list.append(row);
    });
  }
  function renderWhyThree(){
    const box=document.getElementById("whyThreeFields");
    const choices=["生活需要","個人發展","長遠目標","其他"];
    state.conversationReasons ||= {};
    box.innerHTML=state.ideal.map((value,index)=>`<div class="interview-question"><h3>Top ${index+1} · ${escape(value)}</h3><div class="satisfaction-options" data-value-index="${index}">${optionButtons(choices,[state.conversationReasons[value]])}</div></div>`).join("");
    box.querySelectorAll("[data-value-index] .option").forEach(button=>button.onclick=()=>{
      const value=state.ideal[Number(button.parentElement.dataset.valueIndex)];
      state.conversationReasons[value]=button.dataset.value;
      renderWhyThree();save();
    });
  }
  function renderInterviewSingle(id,key){
    const box=document.getElementById(id);
    box.querySelectorAll("[data-value]").forEach(button=>{const selected=state[key]===button.dataset.value;button.classList.toggle("selected",selected);button.setAttribute("aria-pressed",String(selected));button.onclick=()=>{state[key]=button.dataset.value;renderInterviewSingle(id,key);save()};});
    if(step==="change-interest")document.querySelector('[data-step="change-interest"] [data-next]').disabled=!state[key];
  }
  function renderPaths(){
    const comparison=!Object.hasOwn(C.paths,state.path);
    const entries=comparison?Object.entries(C.paths):[[state.path,C.paths[state.path]]];
    document.getElementById("pathCards").setAttribute("aria-label",comparison?"比較兩種發展方式":entries[0][1].title);
    document.querySelector('[data-step="paths"] [data-next]').hidden=comparison;
    document.getElementById("pathCards").innerHTML=entries.map(([id,p])=>`<article class="path-card"><h3>${escape(p.title)}</h3><p>${escape(p.intro)}</p>${comparison?`<button class="secondary-button full" data-path-switch="${id}">選擇呢條 Path</button>`:`<ol class="career-journey">${p.journey.map(x=>`<li>${escape(x)}</li>`).join("")}</ol>`}</article>`).join("");
  }
  function renderPackageGuide(){
    const box=document.getElementById("packageCards");
    const id=state.income.packageId;
    const selected=C.packages[id];
    const amounts=E.MB_OPTIONS[id];
    box.innerHTML=`<div class="package-tabs" role="group" aria-label="招聘方案">${Object.keys(C.packages).map(key=>`<button type="button" class="package-tab${key===id?" selected":""}" data-package="${key}" aria-pressed="${key===id}">${escape(key)}</button>`).join("")}</div><article class="package-card"><h3>${escape(selected.name)}</h3><p>每月 MB 可選金額</p><strong class="package-amount">${money(amounts[0])} – ${money(amounts[amounts.length-1])}</strong><h4>入職資格（待官方核實）</h4><p>${escape(selected.qualification)}</p><h4>計算方式</h4><p>${escape(selected.matching)}</p></article>`;
    box.querySelectorAll("[data-package]").forEach(button=>button.onclick=()=>{
      const choice=button.dataset.package;
      state.income.packageId=choice;
      if(!E.MB_OPTIONS[choice].includes(state.income.mbAmount))state.income.mbAmount=E.MB_OPTIONS[choice][0];
      save();renderPackageGuide();
    });
  }
  function renderDiscoveryRecap(){
    const box=document.getElementById("discoveryRecap");
    box.innerHTML=state.ideal.length ? `<div class="recap-column"><h3>你最重視嘅 Top 3</h3>${state.ideal.map((v,i)=>`<p><strong>Top ${i+1} · ${escape(v)}</strong></p>`).join("")}</div>` : "";
  }
  function renderIncomeInput(){const p=document.getElementById("packageInput");p.innerHTML=Object.keys(E.MB_OPTIONS).map(x=>`<option>${x}</option>`).join("");p.value=state.income.packageId;p.onchange=()=>{state.income.packageId=p.value;state.income.mbAmount=E.MB_OPTIONS[p.value][0];renderIncomeInput();save()};const mb=document.getElementById("mbInput");mb.innerHTML=E.MB_OPTIONS[p.value].map(x=>`<option value="${x}">${money(x)}</option>`).join("");mb.value=state.income.mbAmount;mb.onchange=()=>{state.income.mbAmount=Number(mb.value);requirements();save()};[["medInput","med"],["ciInput","ci"],["savInput","sav"]].forEach(([id,k])=>{const el=document.getElementById(id);el.value=Number(state.income.years[0][k]||0).toLocaleString("en-US");el.oninput=()=>{const digitsBefore=el.value.slice(0,el.selectionStart).replace(/\D/g,"").length;const digits=el.value.replace(/\D/g,"");state.income.years[0][k]=Number(digits)||0;el.value=digits?state.income.years[0][k].toLocaleString("en-US"):"";let pos=0,count=0;while(pos<el.value.length && count<digitsBefore){if(/\d/.test(el.value[pos]))count++;pos++}el.setSelectionRange(pos,pos);requirements();save()}});[["continuousInput","continuousMdrt"],["excellentInput","excellentAgent"]].forEach(([id,k])=>{const el=document.getElementById(id);el.checked=state.income[k];el.onchange=()=>{state.income[k]=el.checked;save()}});const rows=document.getElementById("yearInputs");rows.innerHTML=state.income.years.map((y,i)=>`<tr><td>第 ${i+1} 年</td>${["med","ci","sav"].map(k=>`<td><input data-year="${i}" data-kind="${k}" inputmode="numeric" value="${y[k]||0}" aria-label="第 ${i+1} 年 ${k}"></td>`).join("")}</tr>`).join("");rows.querySelectorAll("input").forEach(el=>el.oninput=()=>{const y=Number(el.dataset.year),k=el.dataset.kind;state.income.years[y][k]=Number(el.value.replace(/\D/g,""))||0;if(y===0){document.getElementById(k==="med"?"medInput":k==="ci"?"ciInput":"savInput").value=state.income.years[y][k].toLocaleString("en-US")}save()});requirements()}
  function requirements(){const p=state.income.packageId,mb=state.income.mbAmount;document.getElementById("requirementSummary").innerHTML=`<strong>${p} 形成條件</strong><br>${C.packages[p].matching}<br>目前所選 MB：${money(mb)}。<br><small>入職資格：${C.packages[p].qualification}</small>`}
  function compute(){const first={...state.income.years[0]};state.income.years=state.income.years.map((x,i)=>i===0?first:((x.med||x.ci||x.sav)?x:{...first}));result=E.calculate(state.income);save()}
  function renderIncomeResult(){if(!result)compute();
    const equalYears=Array.from({length:7},()=>({...state.income.years[0]}));
    const scenarioA=E.calculate({...state.income,years:equalYears,continuousMdrt:false});
    const scenarioB=E.calculate({...state.income,years:equalYears,continuousMdrt:true});
    document.getElementById("mdrtComparison").innerHTML=`<h3>相同年度新業務 · 七年情境比較</h3><div class="mdrt-comparison"><div><strong>A · 不假設持續 MDRT 額外花紅</strong><p>七年累計 ${money(scenarioA.cumulative)}</p></div><div><strong>B · 假設首年及往後六年持續 MDRT 達標</strong><p>七年累計 ${money(scenarioB.cumulative)}</p></div></div><p>對比假設七年均維持第一年相同新業務量。勾選 MDRT 即採用 B：第 1 至 7 年均套用現有連續 MDRT 額外花紅規則；實際金額仍按每年 FYC 門檻計算。A 同 B 均保留符合門檻時嘅基本 MDRT 獎勵；未達門檻時不會自動發放。呢個只係持續達標嘅模擬假設，唔代表公司已確認未來獎勵資格或保證收入。</p>`;
const y=result.yearly[1],renew=y.rc+y.renewalBonus;document.getElementById("incomeSummary").innerHTML=[["第 1 年模擬總收入",y.total]].map(x=>`<article class="summary-card"><span>${x[0]}</span><strong>${money(x[1])}</strong></article>`).join("");document.getElementById("incomeBreakdown").innerHTML=`<h3>收入組成（第 1 年）</h3><div class="breakdown-grid">${[["FYC 佣金",y.fyc],["MB 津貼",y.mb],["YEB 獎金",y.yeb],["MDRT 獎勵",y.mdrt],["續期佣金",y.rc],["續期獎金",y.renewalBonus]].map(([name,amount])=>`<div class="breakdown-item"><span>${name}</span><strong>${money(amount)}</strong></div>`).join("")}</div><p class="disclaimer">FYC 權重：醫療 25%／危疾 50%／儲蓄 25%。以上係現有引擎模擬，並非實際可獲批佣金、獎勵或津貼。</p>`;const inputs=state.income.years[0];document.getElementById("incomeRequirements").innerHTML=`<strong>形成呢個結果嘅輸入及條件</strong><br>醫療 ${money(inputs.med)} ／ 危疾 ${money(inputs.ci)} ／ 儲蓄 ${money(inputs.sav)}；按正式權重形成 FYC ${money(y.fyc)}。${C.packages[state.income.packageId].matching}`;const max=Math.max(...result.yearly.slice(1).map(x=>x.total),1);const parts=[["fyc","FYC"],["mb","MB"],["yeb","YEB"],["mdrt","MDRT"],["renewal","續保"]];
    document.getElementById("incomeChart").innerHTML=result.yearly.slice(1).map((row,i)=>{
      const values={fyc:row.fyc,mb:row.mb,yeb:row.yeb,mdrt:row.mdrt,renewal:row.rc+row.renewalBonus};
      return `<div class="bar-wrap"><small>${money(row.total)}</small><div class="bar stacked-bar" style="height:${row.total/max*170}px" aria-label="第 ${i+1} 年總收入 ${money(row.total)}">${parts.map(([key,label])=>`<div class="bar-segment segment-${key}" style="height:${row.total?values[key]/row.total*100:0}%" title="${label} ${money(values[key])}"></div>`).join("")}</div><span>Y${i+1}</span></div>`;
    }).join("");
    document.getElementById("incomeChartLegend").innerHTML=parts.map(([key,label])=>`<span><i class="segment-${key}"></i>${label}</span>`).join("");
    document.getElementById("incomeTable").innerHTML=result.yearly.slice(1).map((row,i)=>`<tr><td>第 ${i+1} 年</td>${[row.fyc,row.mb,row.yeb,row.mdrt,row.rc+row.renewalBonus,row.total,row.cumulative].map((n,index)=>`<td${index===4?' class="renewal-value"':""}>${money(n)}</td>`).join("")}</tr>`).join("");document.getElementById("longViewButton").onclick=()=>document.getElementById("longView").hidden=!document.getElementById("longView").hidden}
  function renderCareer(){
    if(!result)compute();
    const fields=[["salaryInput","monthly"],["growthInput","growth"],["bonusInput","bonus"]];
    const box=document.getElementById("careerComparison");
    function update(){
      const salary=Number(state.salary.monthly)||0,g=(Number(state.salary.growth)||0)/100,b=Number(state.salary.bonus)||0;
      const employed=n=>salary*Math.pow(1+g,n-1)*(12+b);
      const num=n=>"HK"+money(n)+" / 年";
      const choice=state.pathComparisonChoice || state.path;
      const both=choice==="unknown" || choice==="other";
      const selected=both?["flexible","fulltime"]:[choice==="fulltime"?"fulltime":"flexible"];
      const checkpoints=[["Today",1],["2 Years",2],["5 Years",5]];
      const current=`<article class="career-column current-job"><h3>目前工作</h3>${checkpoints.map(([label,n])=>`<div class="career-number"><span>${label}</span><strong>${salary?num(employed(n)):"輸入目前月薪"}</strong></div>`).join("")}</article>`;
      const flexible=`<article class="career-column career-path flexible-comparison"><h3>Flexible Path</h3><p class="comparison-intro">保留現職收入，同時建立額外保險收入來源</p>${checkpoints.map(([label,n])=>{
        const extra=result.yearly[n].total;
        return `<div class="flexible-income-period"><span class="career-period">${label}</span><div class="flexible-income-breakdown"><span>現職收入</span><strong>${salary?num(employed(n)):"請先輸入目前月薪"}</strong><span>額外保險收入（模擬）</span><strong>${num(extra)}</strong></div><div class="flexible-income-total"><span>合計年度收入</span><strong>${salary?num(employed(n)+extra):"請先輸入目前月薪"}</strong></div>${salary?`<small>較單靠現職增加 ${num(extra)}（模擬）</small>`:""}</div>`;
      }).join("")}<p class="comparison-note">額外保險收入沿用現有 Recruitment Package 及第 1、2、5 年業務假設；兼職實際可達業務量及方案資格未經核實。合計僅為情境示範，並非收入保證。</p></article>`;
      const fulltime=`<article class="career-column career-path"><h3>Full-time Path</h3><div class="career-number"><span>第 1 年模擬收入</span><strong>${num(result.yearly[1].total)}</strong></div><ul><li>New Agent · 建立專業與客戶基礎</li><li>個人業務 · 發展客戶服務</li><li>穩定發展 · 擴大收入來源</li><li>Management / AUM / 團隊方向</li></ul></article>`;
      box.innerHTML=current+selected.map(id=>id==="flexible"?flexible:fulltime).join("");
    }
    fields.forEach(([id,key])=>{const el=document.getElementById(id);el.value=state.salary[key]??0;el.oninput=()=>{state.salary[key]=Number(el.value)||0;update();save()}});update();
  }
  function renderReflection(){document.getElementById("idealRecap").innerHTML=state.ideal.map((x,i)=>`<div class="rank-item"><span class="rank-number">Top ${i+1}</span><strong>${escape(x)}</strong></div>`).join("");document.getElementById("reflectionFrame").innerHTML=`<div><strong>目前工作</strong><p>以你現時得到嘅價值、制度與相應 Trade-off 作判斷。</p></div><div><strong>Flexible Path</strong><p>保留主要收入來源，透過探索期實際驗證。</p></div><div><strong>Full-time Path</strong><p>集中投入，同時承擔收入波動及轉職壓力。</p></div>`;document.getElementById("reflectionOptions").innerHTML=optionButtons(C.reflectionOptions,state.reflection);document.querySelectorAll("#reflectionOptions .option").forEach(b=>b.onclick=()=>{const i=state.reflection.indexOf(b.dataset.value);i>=0?state.reflection.splice(i,1):state.reflection.push(b.dataset.value);renderReflection();save()})}
  function diagramPreview(svg,label){return `<button class="diagram-preview" type="button" aria-label="放大${label}">${svg}</button><span class="diagram-hint">點按圖像放大</span>`}
  function openDiagram(button){
    const dialog=document.createElement("dialog");dialog.className="diagram-dialog";dialog.setAttribute("aria-label",button.getAttribute("aria-label"));
    dialog.innerHTML='<button type="button" class="secondary-button diagram-close">關閉</button><div class="diagram-zoom-scroll">'+button.innerHTML+'</div>';
    document.body.append(dialog);dialog.querySelector("button").onclick=()=>dialog.close();
    dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close()});
    dialog.addEventListener("close",()=>{dialog.remove();button.focus()},{once:true});dialog.showModal();
  }
  function bindPage(){document.querySelectorAll(".diagram-preview").forEach(button=>button.onclick=()=>openDiagram(button));document.querySelectorAll("[data-recruit-launch]").forEach(link=>{const remember=()=>{if(!isFrontstage)return;save();try{sessionStorage.setItem("ava:recruit:return-context:v1",JSON.stringify({candidateId:state.id,page:step}))}catch{}};link.onclick=remember;link.onauxclick=remember;link.oncontextmenu=remember});document.querySelectorAll(`[data-step="${step}"] [data-next]`).forEach(b=>b.onclick=next);document.querySelectorAll(`[data-step="${step}"] [data-back]`).forEach(b=>b.onclick=back);document.querySelectorAll(".reveal-card button").forEach(b=>b.onclick=()=>b.parentElement.classList.toggle("revealed"));document.querySelectorAll("[data-path-switch]").forEach(b=>b.onclick=()=>{state.path=b.dataset.pathSwitch;save();renderPaths();bindPage()});const review=document.getElementById("reviewButton");if(review)review.onclick=()=>go("reflection");const newer=document.getElementById("newSessionButton");if(newer)newer.onclick=newSession}
  function openDrawer(id){document.getElementById("drawerBackdrop").hidden=false;document.getElementById(id).classList.add("open");document.getElementById(id).setAttribute("aria-hidden","false");if(id==="sessionDrawer")renderSessions()}
  function closeDrawers(){document.getElementById("drawerBackdrop").hidden=true;document.querySelectorAll(".drawer").forEach(x=>{x.classList.remove("open");x.setAttribute("aria-hidden","true")})}
  function renderSessions(){const box=document.getElementById("sessionList");box.innerHTML=sessions.map(s=>`<article class="session-card"><strong>${escape(s.name||"Candidate")}</strong><small>${new Date(s.updatedAt).toLocaleString("zh-HK")} · ${escape(s.step)}</small><div class="session-actions"><button data-load="${s.id}">繼續</button><button data-rename="${s.id}">改名</button><button data-delete="${s.id}">刪除</button></div></article>`).join("")||"<p>未有已保存 Session。</p>";box.querySelectorAll("[data-load]").forEach(b=>b.onclick=()=>{state=sessions.find(s=>s.id===b.dataset.load);activeId=state.id;result=null;closeDrawers();go(state.step)});box.querySelectorAll("[data-rename]").forEach(b=>b.onclick=()=>{const s=sessions.find(x=>x.id===b.dataset.rename),n=prompt("Session 名稱",s.name);if(n){s.name=n.trim().slice(0,50)||s.name;localStorage.setItem(KEYS.sessions,JSON.stringify(sessions));renderSessions()}});box.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{if(confirm("刪除呢個本機 Session？")){sessions=sessions.filter(s=>s.id!==b.dataset.delete);localStorage.setItem(KEYS.sessions,JSON.stringify(sessions));renderSessions()}})}
  function newSession(){state=fresh();result=null;activeId=state.id;save();closeDrawers();go("welcome")}
  function toast(msg){const t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
  document.getElementById("modeButton").onclick=()=>{mode=mode==="recruiter"?"candidate":"recruiter";document.getElementById("modeButton").textContent=mode==="recruiter"?"Recruiter Mode":"Candidate Mode";toast(mode==="recruiter"?"適合 iPad 面對面逐步講解":"內容改以自行探索方式顯示")};document.getElementById("sessionsButton").onclick=()=>openDrawer("sessionDrawer");document.getElementById("settingsButton").onclick=()=>openDrawer("settingsDrawer");document.getElementById("drawerBackdrop").onclick=closeDrawers;document.querySelectorAll(".drawer-close").forEach(b=>b.onclick=closeDrawers);document.getElementById("addSessionButton").onclick=newSession;
  document.querySelectorAll("[data-settings-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-settings-tab]").forEach(x=>x.classList.toggle("active",x===b));document.getElementById("userSettings").hidden=b.dataset.settingsTab!=="user";document.getElementById("adminSettings").hidden=b.dataset.settingsTab!=="admin"});
  const userSettings=read(KEYS.settings,{themeName:C.theme.name,defaultMode:"recruiter"});document.getElementById("brandName").textContent=isFrontstage?C.theme.name:userSettings.themeName;document.getElementById("themeNameInput").value=userSettings.themeName;document.getElementById("defaultModeInput").value=userSettings.defaultMode;mode=userSettings.defaultMode;document.getElementById("modeButton").textContent=mode==="recruiter"?"Recruiter Mode":"Candidate Mode";document.getElementById("versionText").textContent=C.version;document.getElementById("headerVersion").textContent=C.version;
  document.getElementById("saveUserSettings").onclick=()=>{const x={themeName:document.getElementById("themeNameInput").value.trim()||C.theme.name,defaultMode:document.getElementById("defaultModeInput").value};localStorage.setItem(KEYS.settings,JSON.stringify(x));document.getElementById("brandName").textContent=x.themeName;toast("個人設定已保存")};document.getElementById("resetUserSettings").onclick=()=>{localStorage.removeItem(KEYS.settings);document.getElementById("brandName").textContent=C.theme.name;document.getElementById("themeNameInput").value=C.theme.name;toast("已恢復系統預設")};
  document.getElementById("exportButton").onclick=()=>{const blob=new Blob([JSON.stringify({type:"ava-recruit-backup",version:C.version,sessions,activeId,userOverrides:userEditor?userEditor.getSaved():{}},null,2)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="ava-recruit-backup.json";a.click();URL.revokeObjectURL(a.href)};
  document.getElementById("importInput").onchange=event=>{
    const file=event.target.files[0];
    if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const data=JSON.parse(reader.result);
        if(data.type!=="ava-recruit-backup" || !Array.isArray(data.sessions))throw Error();
        const restored=data.sessions.find(session=>session.id===data.activeId)
          || data.sessions.find(session=>session.id===activeId) || data.sessions[0];
        sessions=data.sessions;
        localStorage.setItem(KEYS.sessions,JSON.stringify(sessions));
        if(restored)localStorage.setItem(KEYS.active,restored.id);
        else localStorage.removeItem(KEYS.active);
        if(data.userOverrides && window.RecruitUserEdit){
          const cleaned=window.RecruitUserEdit.normalise(data.userOverrides);
          localStorage.setItem(window.RecruitUserEdit.KEY,JSON.stringify(cleaned));
        }
        toast("本機備份已匯入");window.location.reload();
      }catch{toast("備份檔案格式不正確")}
    };
    reader.readAsText(file);
  };
  // Never expose local-only password previews as AVA Studio authorization.
  // Official Admin is disabled until server-side ava-admin-session-v1 verification
  // is implemented and production tested. ?avaEntry=admin is not a credential.
  const adminTab=document.querySelector('[data-settings-tab="admin"]');
  adminTab.hidden=true;
  document.getElementById("adminSettings").hidden=true;
  document.getElementById("unlockAdminButton").disabled=true;
  document.getElementById("saveAdminPreview").disabled=true;
  let worker;if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(reg=>reg.addEventListener("updatefound",()=>{worker=reg.installing;worker.addEventListener("statechange",()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller)document.getElementById("updateBanner").hidden=false})})).catch(()=>{}));document.getElementById("updateButton").onclick=()=>worker&&worker.postMessage({action:"skipWaiting"});
  if (window.RecruitUserEdit) {
    userEditor=window.RecruitUserEdit.create({
      window,document,storage:localStorage,currentStep:()=>step,
      navigateStep:target=>go(target),baseSteps:steps
    });
  }
  if(!sessions.some(s=>s.id===activeId))activeId=null;
  const resumeQuery=new URLSearchParams(window.location.search);
  if(isFrontstage && resumeQuery.get("avaResume")==="1" && resumeQuery.get("avaPage")==="ava-method"){
    let returnCandidate=activeId;
    try{const context=JSON.parse(sessionStorage.getItem("ava:recruit:return-context:v1")||"null");if(context?.page==="ava-method" && sessions.some(session=>session.id===context.candidateId))returnCandidate=context.candidateId}catch{}
    const saved=sessions.find(session=>session.id===returnCandidate);
    if(saved)state=saved;
    go("ava-method",Boolean(saved));
  }else go("welcome",false);
  if(window.RecruitReleases){
    window.RecruitReleases.create({
      window,document,storage:localStorage,
      currentVersion:C.version,
      getEditor:()=>userEditor
    });
  }
  // Cloud data may refresh presentation text only; it never changes Engine,
  // protected package rules, candidate answers, local overrides or the UI shell.
  if (window.RecruitCloud && typeof window.RecruitCloud.load === "function") {
    window.RecruitCloud.load(C).then(snapshot => {
      cloudStatus = snapshot.state;
      if (snapshot.state === "ready") {
        cloudCatalog = snapshot.data;
        if (step === "ideal" || step === "financial-tradeoff") render();
      }
      // Do not show a false "cloud synced" badge while CORS or live data
      // verification remains blocked. Status is for non-visual diagnostics.
      window.RECRUIT_CLOUD_STATUS = cloudStatus;
    }).catch(() => { window.RECRUIT_CLOUD_STATUS = "unavailable"; });
  }
  if(["frontend","user","admin"].includes(avaEntry)){
    const returnButton=document.getElementById("avaReturnButton");
    returnButton.hidden=false;
    returnButton.href=avaEntry==="frontend"?"https://ivancww.github.io/avaplatform/":`https://ivancww.github.io/avaplatform/?avaSurface=${avaEntry}`;
    if(avaEntry==="user" && userEditor) userEditor.start();
    if(avaEntry==="admin"){
      // No role or authority comes from this query string. RecruitAdmin
      // must exchange a one-time, browser-bound AVA Studio proof with GAS.
      if(window.RecruitAdmin)window.RecruitAdmin.open(window,document);
      else toast("Admin 授權模組未能載入");
    }
  }
})();
