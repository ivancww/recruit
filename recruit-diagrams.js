(function(root){
 "use strict";
 const business=`<svg viewBox="0 0 900 750" role="img" aria-label="多元業務發展，個人家庭、企業及旅遊樓宇車保"><defs><marker id="business-arrow" markerUnits="userSpaceOnUse" markerWidth="18" markerHeight="18" viewBox="0 0 10 10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10" fill="#9dbfd6"/></marker></defs><path d="M300 130 Q80 185 130 385" fill="none" stroke="#c7dae8" stroke-width="10" marker-end="url(#business-arrow)"/><path d="M285 695 Q450 760 605 708" fill="none" stroke="#c7dae8" stroke-width="10" marker-end="url(#business-arrow)"/><path d="M810 385 Q845 200 610 140" fill="none" stroke="#c7dae8" stroke-width="10" marker-end="url(#business-arrow)"/>
 <circle cx="450" cy="180" r="155" fill="#fff0df" stroke="#ecd2b0"/><circle cx="215" cy="540" r="165" fill="#eaf6ee" stroke="#c6dfce"/><circle cx="685" cy="540" r="165" fill="#f2edfc" stroke="#d8cdee"/><circle cx="450" cy="415" r="112" fill="#eff7ff" stroke="#b7d3eb" stroke-width="3"/>
 <text x="450" y="410" class="diagram-center" text-anchor="middle">多元業務</text><text x="450" y="449" class="diagram-center" text-anchor="middle">發展</text>
 <g text-anchor="middle"><text x="450" y="115" class="diagram-title">個人／家庭</text><text x="450" y="158">醫療 · 危疾 · 人壽</text><text x="450" y="195">意外 · 儲蓄 · 退休</text><text x="450" y="232">強積金 MPF</text>
 <text x="215" y="457" class="diagram-title">企業</text><text x="215" y="500">僱員福利 · 團體醫療</text><text x="215" y="537">商業保障 · 責任保障</text><text x="215" y="574">企業退休／MPF 安排</text>
 <text x="685" y="457" class="diagram-title">旅遊／樓宇／車保</text><text x="685" y="500">旅遊保險</text><text x="685" y="537">家居／樓宇保險</text><text x="685" y="574">汽車保險</text></g></svg>`;
 const segments=[
  ["收入成長","專業與業務成長","#e5f1ff","↗"],
  ["時間自主","靈活安排工作與生活","#e7f6ef","◷"],
  ["事業發展","專業及團隊發展","#eee9fa","◇"],
  ["個人與公司殊榮","爭取專業認可與獎項","#fff2d9","☆"],
  ["享受公司旅遊","合資格計劃參與機會","#e1f6f7","✈"],
  ["人脈資產","信任與長遠轉介機會","#f9eaf0","♧"]
 ];
 const icons=[
 '<path d="M3 20V4M3 20h18M6 15l5-5 4 3 6-8M16 5h5v5"/>',
 '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 '<path d="M3 21h18M5 21v-6h4v6M10 21V9h4v12M15 21V3h4v18"/>',
 '<path d="m12 3 3 6 6 1-4.5 4.5 1 6-5.5-3-5.5 3 1-6L3 10l6-1Z"/>',
 '<path d="m3 14 7-3V4c0-3 4-3 4 0v7l7 3v3l-7-2v5l3 2H7l3-2v-5l-7 2Z"/>',
 '<circle cx="9" cy="7" r="3"/><circle cx="18" cy="9" r="2"/><path d="M2 21v-4a7 7 0 0 1 14 0v4M16 14a5 5 0 0 1 6 5v2"/>'
 ];
 function future(){
  const point=(r,a)=>[450+r*Math.cos(a),450+r*Math.sin(a)];
  return `<svg viewBox="0 0 900 900" role="img" aria-label="你的未來，收入成長、時間自主、事業發展、個人與公司殊榮、享受公司旅遊、人脈資產">${segments.map(([title,text,color,icon],i)=>{
   const start=(i*60-120)*Math.PI/180,end=start+Math.PI/3,mid=(start+end)/2;
   const a=point(390,start),b=point(390,end),c=point(168,end),d=point(168,start),pos=point(280,mid);
   return `<path d="M${a} A390 390 0 0 1 ${b} L${c} A168 168 0 0 0 ${d}Z" fill="${color}" stroke="#fff" stroke-width="7"/><g text-anchor="middle"><g transform="translate(${pos[0]-20},${pos[1]-58}) scale(1.7)" fill="none" stroke="#59758d" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[i]}</g><text x="${pos[0]}" y="${pos[1]+10}" class="diagram-segment-title">${title}</text><text x="${pos[0]}" y="${pos[1]+43}" class="diagram-caption">${text}</text></g>`;
  }).join("")}<circle cx="450" cy="450" r="153" fill="#f6fbff" stroke="#c8dfef"/><text x="450" y="464" text-anchor="middle" class="diagram-center">你的未來</text></svg>`;
 }
 root.RecruitDiagrams=Object.freeze({business,future});
})(globalThis);
