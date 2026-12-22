'use strict';
const $=x=>document.querySelector(x), esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
 settings:'M9 3h6l1 3 3-1 3 5-2 2 2 2-3 5-3-1-1 3H9l-1-3-3 1-3-5 2-2-2-2 3-5 3 1zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 save:'M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4z',school:'M2 8l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-3v9',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6',down:'M6 9l6 6 6-6',close:'M6 6l12 12M18 6 6 18',ok:'m5 12 5 5 9-10',box:'M4 4h16v16H4z',check:'M4 4h16v16H4zM8 12l3 3 5-6',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.2'};
const icon=(n,size=19,fill=false)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[n]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
function logo(id){
 const art={
 ms:'<path fill="#f35325" d="M4 4h14v14H4z"/><path fill="#81bc06" d="M21 4h14v14H21z"/><path fill="#05a6f0" d="M4 21h14v14H4z"/><path fill="#ffba08" d="M21 21h14v14H21z"/>',
 adobe:'<rect width="40" height="40" rx="9" fill="#f02c29"/><path d="M6 31 16 9h8l10 22h-7L20 15l-7 16zm10 0 4-9 4 9z" fill="white"/>',
 matlab:'<path d="m0 25 13-9 6 4-8 12Z" fill="#0a74a5"/><path d="M11 32 28 3l10 32-15-8Z" fill="#ef7018"/><path d="M12 31 28 3l-6 22Z" fill="#ab3216"/><path d="m22 25 6-22 5 17Z" fill="#ffb735"/>',
 figma:'<rect x="9" y="2" width="22" height="12" rx="6" fill="#fe5d43"/><circle cx="15" cy="20" r="6" fill="#a35ffa"/><circle cx="26" cy="20" r="6" fill="#25b9fe"/><circle cx="15" cy="32" r="6" fill="#00bd85"/>'
 };
 const [name,c]=({spss:['SP','#136fd2'],han:['한','#1777dc'],docs:['한','#4843da'],sas:['SAS','#136089'],canva:['C','#028eaa'],tableau:['T','#b85313'],bi:['BI','#9b6500'],google:['G','#3367dc']})[id]||[esc(db.products[id][0].slice(0,2)),['#155c88','#1d6970','#4e4892','#b55128','#334570','#7a386b'][id.charCodeAt(0)%6]];
 return `<span class="icon"><svg width="100%" height="100%" viewBox="0 0 40 40" aria-hidden="true">${art[id]||'<rect width="40" height="40" rx="9" fill="'+c+'"/><text x="20" y="26" font-size="'+(name.length===3?15:19)+'" font-weight="bold" text-anchor="middle" fill="white">'+name+'</text>'}</svg></span>`;
}
const states={yes:'학교 지원',ask:'조건부 지원',lab:'교내 한정',unknown:'확인 필요',no:'대상 제외'};
const edition=JSON.parse($('#edition')?.textContent||'null');
const modeLabel={snapshot:'API 측정 자료',live:'API 연결',cached:'이전 자료',sample:'추천 자료 없음'};
const local=location.hostname==='127.0.0.1'&&location.protocol==='http:';
const labels=['전체',...catalog.categories];
let take=12,perksOnly=false;
function alternatives(id){
 const items=new Map();
 for(const group of evidence(id))for(const row of group.rows)for(const k of row.items){
   if(k===id)continue;
   const supported=record(k).status==='yes',offer=benefits[k];
   if(!supported&&!offer)continue;
   const points=supported?100:offer[0]==='무료 도구'?50:offer[0]==='학생 혜택'?25:0;
   const prev=items.get(k)||{points,topic:group.topic,hits:0};
   prev.hits++;items.set(k,prev);
 }
 const pairs=[...items].sort(([,a],[,b])=>(b.points+b.hits)-(a.points+a.hits)).slice(0,3);
 if(!pairs.length)return '';
 return '<h3>같은 질문에 나온 다른 도구</h3><p class="small">용도와 세부 기능은 다를 수 있어요. 앱을 눌러 조건을 비교하세요.</p>'+pairs.map(([k,item])=>'<div class="alt"><button data-detail="'+k+'">'+esc(db.products[k][0])+' ›</button><span>'+(record(k).status==='yes'?'학교 지원':benefits[k][0])+'</span>'+link(slug(item.topic),db.questions[item.topic][1]+' · GenRank.com ↗')+'</div>').join('');
}
const dlg=$('#dlg');
let prefs={school:'sk',status:'now',book:[]},changed=false,tab=0,only=false,justAI=false,data=edition||{mode:'sample',week:'미확인',results:[]},setup=null,waiting=false,timer;
try{
 const v=JSON.parse(localStorage.getItem('imisatda1'));
 if(v&&db.schools.some(x=>x[0]===v.school)&&Array.isArray(v.book)&&['now','leave','grad'].includes(v.status)){prefs={school:v.school,status:v.status,book:v.book};changed=true;if(Object.keys(v).length>3)save()}
}catch{}
function save(){
 changed=true;
 try{localStorage.setItem('imisatda1',JSON.stringify(prefs))}catch{notify('브라우저 저장소를 쓸 수 없어 현재 화면에서만 유지돼요.')}
}
function notify(msg){clearTimeout(timer);$('#toast').hidden=false;$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').hidden=true,2400)}
const school=()=>db.schools.find(x=>x[0]===prefs.school);
const record=id=>db.info(prefs.school,id,prefs.status);
const slug=i=>'https://www.genrank.com/ko-kr/q/'+db.questions[i][0];
const link=(url,label,cls='')=>`<a href="${esc(url)}" class="${cls}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const code=id=>prefs.school+'|'+id;
const normalize=s=>s.toLowerCase().replace(/[ .·-]/g,'');
function evidence(id){
 return data.results.map(r=>({...r,sources:r.rows.filter(m=>m.items.includes(id)).map(m=>m.name)})).filter(r=>r.sources.length);
}
function focusAI(id){
 const r=evidence(id).sort((a,b)=>b.sources.length-a.sources.length);
 return r.find(x=>[1,2,3,4,4,5,5,5,5,2,2,6,6,6,7,7,3][x.topic]===tab)||r[0];
}
function order(id){
 const r=record(id),a=focusAI(id);
 const weight=({yes:0,ask:1,lab:2,no:7})[r.status]??({'학생 혜택':3,'무료 도구':4,'학생 할인':5,'교육용 확인':5,'공식 안내':6})[benefits[id]?.[0]]??8;
 return weight*100-(a?.sources.length||0);
}
const available=location.protocol!=='file:'&&!location.hostname.endsWith('.chatgpt.site');
let lookupTimer,lookupController,version=0,remote=null;
const activeQuery=()=>$('#query').value.trim();
function displayLive(){
 const box=$('#liveSearch'),term=activeQuery();
 box.hidden=!available||!term||!remote||remote.q!==term;
 if(box.hidden){box.replaceChildren();return}
 const stamp=remote.checkedAt?new Date(remote.checkedAt).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'}):'';
 const header='<div class="apiHead"><strong>GenRank 실시간 검색</strong><small>'+(stamp?esc(stamp)+' 조회 · 최근 4주 기준':'출처: GenRank.com')+'</small></div>';
 if(remote.message){box.innerHTML=header+'<p>'+esc(remote.message)+(remote.retry?' <button id="retryQ">다시 시도</button>':'')+'</p>';return}
 const entries=remote.items;
 box.innerHTML=header+(entries.length?entries.map(item=>{
   const known=item.id&&Object.hasOwn(db.products,item.id);
   const source='https://www.genrank.com/ko-kr/e/'+encodeURIComponent(item.slug);
   const steps=known?'<button data-detail="'+esc(item.id)+'">'+esc(states[record(item.id).status])+' · 조건 보기</button>':link(db.schoolSearch(school()[1],item.name),'학교 공지 검색 ↗');
   return '<div class="lookupRow"><strong>'+esc(item.name)+'</strong><span>'+esc(item.category)+(item.total>0&&item.hits!=null?' · AI 답변 '+Number(item.total)+'개 중 '+Number(item.hits)+'개 언급':'')+'</span>'+link(source,'GenRank.com ↗')+steps+'</div>';
 }).join(''):'<p>GenRank에서 일치하는 소프트웨어를 찾지 못했어요. 아래의 학교별 안내도 확인하세요.</p>');
}
function queryLive(now=false){
 const q=activeQuery(),id=++version;
 clearTimeout(lookupTimer);lookupController?.abort();remote=null;displayLive();
 if(!available||!q)return;
 if(q.length<2||q.length>70||/grk_|https?:|@/i.test(q)){
   remote={q,message:'앱 이름을 2~70자로 입력하세요. 학교 목록과 저장된 앱은 바로 검색할 수 있어요.'};displayLive();return;
 }
 remote={q,message:'최신 추천 기록을 조회하고 있어요…'};displayLive();
 lookupTimer=setTimeout(async()=>{
  const ctrl=lookupController=new AbortController();
  const timeout=setTimeout(()=>ctrl.abort(),9500);
  try{
   const res=await fetch('/api/search?q='+encodeURIComponent(q),{signal:ctrl.signal});
   const data=await res.json();
   if(!res.ok||!Array.isArray(data.items))throw Error(data.error||'network');
   if(id===version)remote={q,items:data.items,checkedAt:data.checkedAt};
  }catch(e){
   if(id!==version)return;
   const message={quota:'API 요청 한도에 도달했어요. 잠시 후 다시 시도하세요.',key:'API 키가 연결되지 않았어요.',auth:'API 인증을 확인할 수 없어요.',query:'앱 이름을 확인하세요.'}[e.message]||'GenRank에 연결하지 못했어요.';
   remote={q,message:message+' 저장된 자료는 계속 검색할 수 있어요.',retry:true};
  }finally{clearTimeout(timeout);if(id===version)displayLive()}
 },now?0:650);
}

function draw(){
 displayLive();
 const q=normalize($('#query').value.trim());
 $('#changeSchool').textContent=school()[1];
 $('#changeSchool').title=school()[1];
 const matches=id=>db.products[id].slice(0,3).some(str=>normalize(str).includes(q))||db.products[id][2].split(' ').some(v=>normalize(v)===q);
 const rank=id=>q&&normalize(db.products[id][0])===q?-3000:q&&db.products[id][2].split(' ').map(normalize).includes(q)?-2000:order(id);

 let ids=Object.keys(db.products).filter(id=>{
   const r=record(id);
   return (!tab||r.cat===labels[tab]||(id==='ms'&&tab===3))&&(!only||r.status==='yes')&&(!perksOnly||!!benefits[id])&&(!justAI||focusAI(id))&&
    (!q||matches(id));
 }).sort((a,b)=>rank(a)-rank(b));
 $('#savedN').textContent=prefs.book.length;
 $('#heading').innerHTML=school()[1]+' <span>검색 결과 '+ids.length+'개</span>';
 $('#source').innerHTML=icon('info',16)+' 출처: GenRank.com · '+(waiting?'불러오는 중':modeLabel[data.mode]+' · '+esc(data.week.replaceAll('-','.'))+' 주');
 $('#filter').innerHTML=labels.map((l,i)=>'<button data-tab="'+i+'" class="'+(tab===i?'active':'')+'" aria-pressed="'+(tab===i)+'">'+l+'</button>').join('')+
 '<button id="perks" class="'+(perksOnly?'active':'')+'" aria-pressed="'+perksOnly+'">제작사 안내</button><button id="aiOnly" class="'+(justAI?'active':'')+'" aria-pressed="'+justAI+'">AI 언급만</button><button id="only" class="only '+(only?'active':'')+'" aria-pressed="'+only+'">'+icon(only?'check':'box',17)+'학교 지원만</button>';
 const n=ids.filter(id=>focusAI(id)).length,m=ids.filter(id=>focusAI(id)&&record(id).status==='yes').length;
 $('#statusline').textContent=(data.fault?'API 확인 필요 · ':'')+(n?'AI가 언급한 제품군 '+n+'개 중 '+m+'개가 ‘학교 지원’ 조건에 맞아요.':'학교 안내에 따른 프로그램을 확인하세요.')+(changed?'':' 내 학교와 학적을 선택해 보세요.');
 if(!school()[2])$('#statusline').innerHTML='아직 이 학교의 계약을 확인하지 못했어요. '+link(db.schoolSearch(school()[1]),'학교 공지 검색 ↗');
 else if(!only&&!q&&!tab&&!perksOnly&&!justAI)$('#statusline').textContent=(data.fault?'API 확인 필요 · ':'')+'학교 안내 '+Object.keys(db.offers[prefs.school]).length+'개 중 '+ids.filter(id=>record(id).status==='yes').length+'개가 현재 학적의 학교 지원 조건에 맞아요. AI 언급 제품군은 '+n+'개예요.';
 if(perksOnly)$('#statusline').textContent='학생 인증, 할인, 무료 도구 등 제작사가 별도로 안내한 항목입니다. 학교 지원과 이용 조건이 달라요.';
 $('#more').hidden=ids.length<=take;
 $('#more').textContent='더 보기 · '+Math.min(take,ids.length)+' / '+ids.length;
 $('#cards').innerHTML=ids.slice(0,take).map(id=>{
  const r=record(id),on=prefs.book.includes(code(id)),a=focusAI(id),extra=benefits[id],useExtra=extra&&(r.status==='unknown'||perksOnly);
  return `<article class="card"><div class="top">${logo(id)}<button class="bm" data-bm="${id}" aria-label="${r.name} ${on?'저장 취소':'저장'}" aria-pressed="${on}">${icon('save',22,on)}</button></div>
  <h3><button data-detail="${id}">${esc(r.name)}</button></h3><p><span class="badge ${useExtra?'vendor':r.status}">${useExtra?extra[0]:states[r.status]}</span> ${useExtra?extra[1]:r.title}</p>
  ${a?'<a class="origin" href="'+slug(a.topic)+'" target="_blank" rel="noopener noreferrer">GenRank.com ↗ · '+esc(data.week)+' 시작 주</a>':''}
  <div class="foot"><button class="evidence" data-detail="${id}">${a?('AI '+a.sources.length+'곳 언급'):(db.offers[prefs.school][id]?'학교 안내':'이용 방법')} ${icon('info',14)}</button><button data-detail="${id}">${r.status==='yes'?'신청 방법':'조건 확인'}</button></div></article>`
 }).join('')||'<div class="empty"><h3>등록된 학교·앱 목록에는 일치하는 항목이 없어요.</h3><p>학교에서 제공하지 않는다는 뜻은 아니에요.</p><button class="sub" id="reset">검색 조건 초기화</button> '+link(school()[2]||db.schoolSearch(school()[1]),school()[2]?'학교 공식 안내':'학교 공지 검색','btn sub')+'</div>';
}
function reset(){clearTimeout(lookupTimer);lookupController?.abort();version++;remote=null;take=12;tab=0;only=justAI=perksOnly=false;$('#query').value='';draw()}
function panel(title,content){
 $('#panel').innerHTML='<div class="between"><h2 id="dlgTitle">'+title+'</h2><button class="close" aria-label="닫기" id="close">'+icon('close')+'</button></div>'+content;
 $('#close').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('close',()=>{$('#panel').replaceChildren()});
function detail(id){
 const r=record(id), ev=evidence(id),extra=benefits[id];
 panel(r.name,`<p class="intro">${school()[1]} · ${$('#status').selectedOptions[0].textContent}</p>
 <div class="soft"><span class="badge ${r.status}">${states[r.status]}</span><h3>${r.title}</h3><p>${r.detail}</p></div>
 ${db.offers[prefs.school][id]?link(r.url,'학교 공식 안내 열기','btn main wide'):link(db.schoolSearch(school()[1],r.name),'이 앱의 학교 공지 검색 ↗','btn sub wide')}
 ${prefs.school==='ys'&&id==='ms'&&prefs.status==='now'?link('https://o365.yonsei.ac.kr/','학교 계정 만들기','btn sub wide'):''}
 <p class="small">${db.offers[prefs.school][id]?'안내 확인 2026.12.22 · 학교에서 최종 확인하세요.':'학교 계약은 미확인 상태입니다. 검색하면 학교와 앱 이름이 Google에 전달됩니다.'}</p>
 ${extra?'<div class="vendorbox"><span class="badge vendor">'+extra[0]+'</span><h3>'+extra[1]+'</h3><p>'+extra[2]+'</p>'+link(extra[3],'제작사 공식 페이지 ↗','btn main wide')+'</div>':''}
 <h3>AI가 언급한 제품군</h3>
 ${ev.map(row=>'<div class="item">'+link(slug(row.topic),db.questions[row.topic][2])+'<p>'+row.sources.length+' / '+row.rows.length+'곳 · '+row.sources.map(esc).join(', ')+'</p></div>').join('')||'<p>현재 분석한 질문에서 직접 연결된 추천이 없어요.</p>'}
 <p class="small">출처: GenRank.com · ${esc(data.week)} 시작 주 · ${modeLabel[data.mode]}. 각 답변의 앞 10개 이름에서 앱을 제품군으로 묶었습니다. 개별 앱의 학교 지원은 별도로 확인하세요.</p>
 ${alternatives(id)}
 <button class="sub wide" data-bm="${id}" id="detailSave">${prefs.book.includes(code(id))?'저장 취소':'이 프로그램 저장'}</button>`);
}
function mine(){
 const rows=prefs.book.map(pair=>pair.split('|')).filter(([s,id])=>db.schools.some(x=>x[0]===s)&&Object.hasOwn(db.products,id));
 panel('저장함',rows.map(([s,id])=>'<div class="between item"><div><button data-open="'+s+'|'+id+'">'+db.products[id][0]+'</button><p>'+db.schools.find(x=>x[0]===s)[1]+'</p></div><button class="sub" data-del="'+s+'|'+id+'">삭제</button></div>').join('')||'<div class="empty intro">프로그램의 책갈피를 누르면 여기에 모여요.</div>');
}
function explain(){
 panel('결과를 보는 방법',`<p>2026.12.22에 확인한 34개 대학의 안내를 기준으로 표시합니다. 대학알리미의 403개 학교를 모두 검색할 수 있으며, 나머지 대학의 지원 여부는 확인이 필요합니다. 앱 이름은 제품군으로 묶고 학적과 사용 범위를 확인합니다.</p>
 <div class="soft"><strong>학교 지원</strong><p>선택한 학적에 대해 교외 이용 또는 개인 설치가 안내된 항목입니다. 비상업용 등 세부 조건이 있을 수 있어요.</p><strong>조건부 지원 · 교내 한정</strong><p>수량, 승인, 장소, 장비 제한이 있어요. 지원이 불분명한 항목은 ‘확인 필요’로 표시해요.</p></div>
 <h3>GenRank.com에서 확인한 질문</h3>
 ${db.questions.map((r,i)=>'<p>'+link(slug(i),r[2])+'</p>').join('')}
 <p>${esc(data.week)} 시작 주 · ${modeLabel[data.mode]}. 서비스별 답변의 첫 10개 이름 중 등록한 소프트웨어만 비교합니다. Word·Excel은 Microsoft 365, Photoshop·Illustrator 등은 Adobe 제품군으로 한 번만 집계해요.</p>
 <p>언급 수는 GenRank 종합 순위와 별개입니다. 제품별 주제 중 언급이 많은 주제를 카드에 표시하고, 선택한 분야의 질문을 우선합니다. 제작사 안내는 대학 계약과 별도로 확인하며, 학생 인증과 요금 조건은 해당 페이지에서 확인하세요. 학교·학적·저장함은 이 브라우저에만 저장됩니다. 앱 이름을 두 글자 이상 입력하면 검색어만 GenRank.com API에 전달합니다. 실시간 조회는 최근 4주 동안의 측정치를 보여 주며, 같은 검색어는 5분간 재사용합니다.</p>
 <button class="sub wide" id="forget">이 기기의 선택과 저장 내역 초기화</button>`);
 $('#forget').onclick=()=>{if(confirm('저장함, 학교, 학적을 지울까요? API 키는 유지됩니다.')){try{localStorage.removeItem('imisatda1')}catch{}location.reload()}};
}
const errors={auth:'인증이 거절됐어요. 키와 계정 상태를 확인하세요.',quota:'호출 한도에 도달했어요. 잠시 후 다시 확인하세요.',data:'주차 또는 질문 결과를 확인하지 못했어요.',network:'GenRank 서버에 연결하지 못했어요. 인터넷 연결을 확인하세요.',stale:'새 자료를 받지 못했어요.'};
let busy=false;
async function settings(note=''){
 if(local)try{const res=await fetch('/local/settings',{cache:'no-store'});setup=res.ok?await res.json():null}catch{setup=null}
 const form=local&&setup?.token&&!setup.locked;
 panel('GenRank API 설정',`<div class="soft"><strong>${waiting?'연결 확인 중':modeLabel[data.mode]}</strong><p>${esc(note||errors[data.fault]||('측정 주 '+data.week+' · '+(data.mode==='sample'?'학교의 공지 정보만 표시하고 있어요.':'마지막으로 확인된 질문 세트를 사용 중이에요.')))}</p></div>
 ${form?`<form id="keyform" autocomplete="off"><label>개인 API 키<input type="password" id="secret" autocomplete="off" placeholder="grk_ 로 시작하는 키" required maxlength="516" spellcheck="false"></label><p class="small">키는 이 PC의 프로젝트 폴더 안 .env.local에 평문으로 저장됩니다. 개인 PC에서만 사용하고 이 파일은 공유하지 마세요. 키 확인 요청은 GenRank에만 보냅니다.</p>
 <button type="submit" class="main wide">${setup.hasKey?'키 교체 후 연결 확인':'저장하고 연결 확인'}</button></form>
 ${setup.hasKey?'<button class="sub wide" id="remove">이 PC에서 키 삭제</button>':''}`:setup?.locked?'<p>관리자가 서버 환경 변수로 설정한 키입니다.</p>':'<h3>API 키는 내 PC에서만 입력해요.</h3><p>소스 ZIP의 압축을 풀고 Windows에서 <b>시작하기.cmd</b>를 실행하세요. 열린 브라우저에서 API 설정을 다시 누르면 입력할 수 있어요.</p><p>공개 화면에는 학교별 혜택과 측정된 결과만 표시됩니다.</p>'}
 <p class="small">AI 추천은 최근 완료된 주차의 답변을 사용합니다. 학교별 조건은 공식 공지를 별도로 확인한 자료입니다.</p>
 ${link('https://www.genrank.com/api-key','GenRank 키 관리','btn sub wide')}`);
 if(!form)return;
 $('#keyform').onsubmit=event=>{event.preventDefault();const key=$('#secret').value.trim();$('#secret').value='';changeKey({key})};
 if($('#remove'))$('#remove').onclick=()=>{if(confirm('이 컴퓨터의 저장된 키를 삭제할까요? GenRank에서 키 자체는 폐기되지 않습니다.'))changeKey({remove:true})};
}
let generation=0;
async function refresh(){
 const step=++generation;waiting=true;draw();
 try{
  const r=await fetch('/api/recommendations',{cache:'no-store',signal:AbortSignal.timeout(19000)});
  if(!r.ok)throw Error();
  const d=await r.json();
  if(step!==generation)return;
  data=d.results?.length?d:{...(edition||{mode:'sample',week:'미확인',results:[]}),fault:d.fault};
 }catch{if(step===generation)data={...(edition||{mode:'sample',week:'미확인',results:[]}),fault:'network'}}
 finally{if(step===generation){waiting=false;draw()}}
}
async function changeKey(body){
 if(busy)return;busy=true;
 const buttons=[...document.querySelectorAll('#panel button:not(#close)')];buttons.forEach(b=>b.disabled=true);
 if(buttons[0])buttons[0].textContent='처리 중…';
 try{
 const r=await fetch('/local/settings',{method:'POST',headers:{'Content-Type':'application/json','X-Config-Token':setup.token},body:JSON.stringify(body)});
 if(!r.ok){if(dlg.open)await settings(r.status===400?'키 형식을 확인하세요. 기존 키는 유지됩니다.':'설정을 저장할 수 없어요. .env.local 파일과 실행 상태를 확인하세요.');return}
 await refresh();queryLive(true);
 const msg=body.remove?'저장된 키를 삭제했어요.':data.mode==='live'?'GenRank 연결을 확인했어요.':'키는 저장됐지만 연결을 확인하지 못했어요. '+(errors[data.fault]||'다시 확인하세요.');
 if(dlg.open&&$('#keyform'))await settings(msg);else notify(msg);
 }catch{if(dlg.open)await settings('설정 서버를 확인해 주세요.')}finally{busy=false}
}
$('#school').innerHTML=db.schools.map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('');
$('#school').value=prefs.school;$('#status').value=prefs.status;
function apply(){take=12;prefs.school=$('#school').value;prefs.status=$('#status').value;save();draw()}
$('#school').onchange=apply;$('#status').onchange=apply;
$('#query').oninput=e=>{take=12;tab=0;only=justAI=perksOnly=false;draw();if(!e.isComposing)queryLive()};
$('#query').oncompositionend=()=>queryLive();
$('#query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('#go').click()};
$('#go').onclick=()=>{apply();queryLive(true);$('#results').scrollIntoView({block:'start'})};
$('#saved').onclick=mine;
$('#home').onclick=()=>{reset();scrollTo(0,0)};
$('#source').onclick=$('#how').onclick=explain;
const nicknames={서울대학교:'snu',한국과학기술원:'카이스트 kaist',한국외국어대학교:'외대 hufs',한양대학교:'hanyang',연세대학교:'연대 yonsei',고려대학교:'고대 korea',서울과학기술대학교:'서울과기대',서울시립대학교:'시립대 uos',포항공과대학교:'포스텍 postech',울산과학기술원:'유니스트 unist',한국방송통신대학교:'방통대',한국예술종합학교:'한예종',광주과학기술원:'지스트 gist',대구경북과학기술원:'디지스트 dgist',부산대학교:'부대 pnu',성균관대학교:'성대 skku',숙명여자대학교:'숙대 숙명여대',이화여자대학교:'이대 이화여대',경희대학교:'경희대'};
const schoolsAZ=[...db.schools].sort((a,b)=>a[1].localeCompare(b[1],'ko'));
function schoolDialog(){
 const areas=[...new Set(schoolsAZ.map(x=>x[4]))].sort();
 panel('우리 학교 찾기','<p class="small">학교명이나 줄임말로 검색하세요. 학교 안내를 확인한 곳은 따로 표시했어요.</p><div class="lookup"><input id="schoolQ" type="search" aria-label="학교 검색" placeholder="예: 연세대, 카이스트" autocomplete="off"><select id="area" aria-label="지역"><option value="">전국</option>'+areas.map(a=>'<option>'+a+'</option>').join('')+'</select></div><div class="between picks"><span id="count" role="status"></span><button id="specified" aria-pressed="false">학교 안내 있는 곳만</button></div><div id="schoolList"></div>');
 const search=$('#schoolQ'),area=$('#area'),list=$('#schoolList'),specified=$('#specified');
 let active=false;
 const compact=t=>normalize(t).replaceAll('대학교','대').replaceAll('여자대','여대').replace(/[()]/g,'');
 function show(){
 const needle=compact(search.value.trim());
 let rows=schoolsAZ.filter(([,name,url,,region,type])=>(!active||url)&&(!area.value||region===area.value)&&(!needle||compact(name+' '+(nicknames[name]||'')+' '+region+' '+type).includes(needle)||normalize(name).includes(normalize(search.value.trim()))));
 rows.sort((a,b)=>Number(compact(b[1])===needle)-Number(compact(a[1])===needle)||Number(!!b[2])-Number(!!a[2]));
 $('#count').textContent=rows.length+'곳';
 list.innerHTML=rows.map(([id,name,url,,region,type])=>'<button data-campus="'+id+'"><span>'+esc(name)+'<small>'+region+' · '+type+'</small></span>'+(url?'<b>학교 안내</b>':'')+'</button>').join('')||'<p>조건에 맞는 학교가 없어요. 지역을 바꾸거나 학교명 일부로 검색해 보세요.</p>';
 list.scrollTop=0;
 }
 search.oninput=area.onchange=show;
 search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)list.querySelector('button')?.click()};
 specified.onclick=()=>{active=!active;specified.setAttribute('aria-pressed',active);show()};
 list.onclick=e=>{const item=e.target.closest('[data-campus]');if(!item)return;$('#school').value=item.dataset.campus;dlg.close();only=false;apply();$('#changeSchool').focus()};
 show();search.focus();
}
$('#changeSchool').onclick=$('#other').onclick=schoolDialog;
$('#settings').hidden=!local;
$('#settings').onclick=()=>settings();
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.tab!==undefined){take=12;tab=+d.tab;draw()}
 if(b.id==='only'){take=12;only=!only;perksOnly=false;draw()}
 if(b.id==='perks'){take=12;perksOnly=!perksOnly;only=false;draw()}
 if(b.id==='aiOnly'){take=12;justAI=!justAI;draw()}
 if(b.id==='retryQ')queryLive(true);
 if(b.id==='more'){take+=12;draw()}
 if(b.id==='reset')reset();
 if(d.detail)detail(d.detail);
 if(d.bm){
 const key=code(d.bm),exists=prefs.book.includes(key);
 prefs.book=exists?prefs.book.filter(x=>x!==key):[key,...prefs.book];
 save();draw();if(dlg.open)detail(d.bm);else notify(exists?'저장함에서 삭제했어요.':'학교와 프로그램을 함께 저장했어요.');
 }
 if(d.del){prefs.book=prefs.book.filter(x=>x!==d.del);save();draw();mine()}
 if(d.open){const [s,id]=d.open.split('|');$('#school').value=s;apply();reset();detail(id)}
});
draw();
if(available)refresh();
