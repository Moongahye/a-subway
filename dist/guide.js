'use strict';
// The same decisions power server-rendered links and the interactive app.
const guide=((D,B)=>{
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const url=(href,label,cls='')=>'<a class="'+cls+'" target="_blank" rel="noopener noreferrer" href="'+esc(href)+'">'+esc(label)+'</a>';
 const states={yes:'학교 지원',ask:'조건부 지원',lab:'교내 한정',no:'대상 제외',unknown:'확인 필요'};
 const labels={now:'재학생',leave:'휴학생',grad:'졸업생'};
 const source=t=>'https://www.genrank.com/ko-kr/q/'+D.questions[t][0];
 const campus=s=>D.schools.find(row=>row[0]===s);
 const name=id=>D.products[id][0],slug=encodeURIComponent;
 const compact=s=>s.toLowerCase().replace(/[\s.·_\-]/g,'');
 function match(q){
  const text=compact(q);
  if(!text)return [];
  function rank(k){
   const [title,,aliases]=D.products[k];
   if(compact(title)===text)return 1;
   if(aliases.split(' ').some(a=>compact(a)===text))return 2;
   if(compact(title).includes(text))return 3;
   return compact(aliases).includes(text)?4:5;
  }
  return Object.keys(D.products).map(k=>[k,rank(k)]).filter(([,n])=>n<5).sort((a,b)=>a[1]-b[1]).map(x=>x[0]);
 }
 // Only names and specific aliases, never generic category words.
 const aliases={ms:'엑셀|파워포인트|워드|오피스365|Microsoft Excel|Word|Excel|PowerPoint|PPT|MS Office|Office 365|MS365',adobe:'포토샵|포토숍|일러스트레이터|포토샾|프리미어 프로|인디자인|Adobe Photoshop|Photoshop|Illustrator|InDesign|Premiere Pro|After Effects',han:'한컴오피스|아래한글|한글|HWP',docs:'한컴독스|Hancom Docs',matlab:'매트랩|시뮬링크|Simulink',spss:'SPSS',bi:'파워 BI',google:'구글 드라이브|구글 문서|Google Drive|Google Docs',notion:'노션',figma:'피그마',tableau:'태블로',canva:'캔바',python:'파이썬',stata:'스타타',libreoffice:'리브레오피스',chatgpt:'챗지피티',github:'깃허브',vscode:'VS Code'};
 const words=[];
 for(const [id,[label]] of Object.entries(D.products)){
  for(const key of new Set([label,...(aliases[id]||'').split('|')])){
   if(key.length<2||/^(Teams|Flow|Code|Artist|Pages|Craft|Box|Notepad|Make|Numbers|Linear|Drive|Tasks|Monday|Office|Meet)$/i.test(key))continue;
   const rx=key.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&').replace(/ +/g,'\\s*');
   words.push([id,new RegExp('(?<![a-z0-9가-힣])'+rx+'(?=$|[^a-z0-9가-힣]|[을를와과로에만도은는이의가랑나]|으로|에서|이나|용|실습|설치|사용|파일|필수|활용|[0-9]{1,4}\\b)','giu')]);
  }
 }
 function scan(text){
  const hits=[],value=text.normalize('NFC').slice(0,12000);
  for(const [id,regex] of words)for(const m of value.matchAll(regex))hits.push({id,pos:m.index,end:m.index+m[0].length});
  hits.sort((a,b)=>a.pos-b.pos||b.end-a.end);
  let end=0;const ids=new Set();
  for(const h of hits)if(h.pos>=end){end=h.end;ids.add(h.id)}
  return [...ids];
 }
 function kitLink(ids){
  const unique=[...new Set(ids.filter(k=>typeof k==='string'&&Object.hasOwn(D.products,k)))];
  return unique.length?'https://imisatda.vercel.app/#kit='+unique.map(slug).join(','):'';
 }
 function kitIds(hash){
  if(!hash?.startsWith('#kit=')||hash.length>9000)return [];
  try{
   const values=decodeURIComponent(hash.slice(5)).split(',');
   if(!values.length||values.some(k=>!Object.hasOwn(D.products,k)))return [];
   return [...new Set(values)];
  }catch{return []}
 }
 function group(data,t){
  const rows=data.results.find(x=>x.topic===t)?.rows||[],freq=new Map();
  for(const row of rows)for(const id of new Set(row.items)){
   if(!Object.hasOwn(D.products,id))continue;
   if(!freq.has(id))freq.set(id,[]);
   freq.get(id).push(row.name);
  }
  return {rows,freq,topic:t};
 }
 function best(data,id,preferred){
  let result=null,hits=0;
  for(const r of data.results){
   const count=r.rows.filter(m=>m.items.includes(id)).length;
   if(count&&r.topic===preferred)return preferred;
   if(count>hits){hits=count;result=r.topic}
  }
  return result;
 }
 const known=(s,id)=>Object.hasOwn(D.offers[s],id);
 function buckets(s,st,ids){
  const b={yes:[],ask:[],lab:[],no:[],unknown:[]};
  for(const id of ids)b[D.info(s,id,st).status].push(id);
  return b;
 }
 function altPriority(s,st,k){
  const status=D.info(s,k,st).status;
  if(status==='yes')return 0;
  if(B[k]?.[0]==='무료 도구')return 1;
  if(B[k]?.[0]==='학생 혜택'&&st==='now')return 2;
  if(status==='ask'||status==='lab')return 3;
  return 4;
 }
 function analyze(data,s,st,topic,id){
  const task=id?best(data,id,topic):topic;
  const {rows,freq}=group(data,task),ids=[...freq.keys()];
  const groups=buckets(s,st,ids);
  const supported=groups.yes.sort((a,b)=>freq.get(a).length-freq.get(b).length||a.localeCompare(b));
  const sortByHits=(a,b)=>freq.get(b).length-freq.get(a).length;
  const options=ids.slice().sort((a,b)=>altPriority(s,st,a)-altPriority(s,st,b)||sortByHits(a,b));
  const pick=id||supported[0]||groups.ask.sort(sortByHits)[0]||groups.lab.sort(sortByHits)[0]||options[0];
  const others=options.filter(k=>k!==pick&&altPriority(s,st,k)<4);
  return {s,st,task,rows,freq,groups,ids,pick,others,mentions:freq.get(pick)||[]};
 }
 const pathFor=(s,st,id,t,ai)=>'/check/'+slug(s)+'/'+st+'/'+slug(id)+(Number.isInteger(t)?'?topic='+t+(ai?'&ai='+slug(ai):''):'');
 function contactPosition(s,query){
  const selected=new URLSearchParams(query).get('campus');
  return Math.max(0,D.contacts[s].findIndex(c=>c[0]===selected));
 }
 function route(path){
  let p;try{p=decodeURIComponent(path).split('/').slice(1)}catch{return null}
  if(path==='/'||path==='/index.html')return {};
  const [kind,a,b,d]=p;
  if(p.length===4&&kind==='check'&&campus(a)&&Object.hasOwn(labels,b)&&Object.hasOwn(D.products,d))return {s:a,st:b,id:d};
  if(p.length!==2)return null;
  if(kind==='school'&&(D.slugs.has(a)||campus(a)))return {s:D.slugs.get(a)||a};
  if(kind==='app'&&Object.hasOwn(D.products,a))return {id:a};
  const t=D.questions.findIndex(q=>q[0]===a);
  if(kind==='task'&&t>=0)return {topic:t};
  return null;
 }
 function next(s,st,id){
  const r=D.info(s,id,st),vendor=B[id],have=known(s,id);
  if(!have&&vendor)return {title:vendor[1],detail:vendor[2],label:vendor[0]==='학생 혜택'?'학생 인증 안내 열기':vendor[0]==='무료 도구'?'무료 도구 공식 안내':'제작사 조건 확인',href:vendor[3],vendor:true};
  if(!have)return {title:'학교 공지를 먼저 확인하세요',detail:'아직 학교 지원 여부를 확인하지 못했어요. 공지에서 찾거나 학교 안내에서 문의 문구를 복사하세요.',label:'학교 공지 검색',href:D.schoolSearch(campus(s)[1],r.name),search:true};
  let step={title:r.title,detail:r.detail,href:r.url,label:({yes:'학교 신청 안내 열기',lab:'이용 장소 확인',ask:'신청 조건 확인',no:'제외 기준 확인',unknown:'학교 자격 확인'})[r.status]};
  if(s==='sk'&&st==='now'&&['sas','matlab','spss','adobe'].includes(id)){
   const keyword={sas:'SAS 라이선스 갱신 및 신규 이용 안내',matlab:'MATLAB 라이선스 갱신 및 신규 이용 안내',spss:'SPSS 라이선스 갱신 및 신규 이용 안내',adobe:'ADOBE 소프트웨어 라이선스 갱신 및 이용 안내'}[id];
   step={...step,keyword,href:'https://eportal.skku.edu/',label:'킹고 포털 열기',detail:'로그인 후 게시판 → 일반에서 아래 공지 제목을 검색하세요.'};
  }
  if(s==='ys'&&st==='now'&&id==='ms')step={...step,href:'https://o365.yonsei.ac.kr/',label:'학교 계정 만들기'};
  if(s==='ss'&&id==='docs'&&st==='now')step.keyword='한컴독스';
  if(s==='dk'&&id==='ms'&&st!=='grad')step.keyword='MS 365';
  return step;
 }
 const model=n=>n.replace(/Claude .*/,'Claude').replace(/Gemini .*/,'Gemini').replace(/^GPT-.*/,'ChatGPT').replace('Google AI Overviews','구글 AI 개요').replace('Naver AI Tab','네이버 AI탭').replace('Naver AI Briefing','네이버 브리핑');
 // Compare only products in this question's measured answers. Never count a missing response as a miss.
 const serviceKey=n=>({'ChatGPT':'gpt','Claude':'claude','Gemini':'gemini','네이버 브리핑':'briefing','네이버 AI탭':'naver','구글 AI 개요':'overview'})[model(n)]||n;
 function compare(a,wanted){
  if(!a||a.task==null||a.rows.length<2)return null;
  const answered=a.rows.filter(r=>Array.isArray(r.items)&&r.items.length);
  if(answered.length<2)return null;
  let row=answered.find(r=>serviceKey(r.name)===(wanted||'gpt'));
  if(!row&&wanted)return {unavailable:true};
  row=row||answered[0];
  const campusIds=[...a.groups.yes,...a.groups.ask,...a.groups.lab];
  const school=campusIds.length>0;
  const pool=school?campusIds:a.ids.filter(k=>B[k]?.[0]==='무료 도구'||(B[k]?.[0]==='학생 혜택'&&a.st==='now'));
  const missing=pool.filter(k=>!row.items.includes(k));
  const covered=pool.filter(k=>row.items.includes(k));
  return {school,pool,missing,covered,key:serviceKey(row.name),label:model(row.name),original:row.name};
 }
 function compareBox(a,view){
  if(!view)return '';
  if(view.unavailable)return '<div class="gapPanel quiet" role="status">선택한 AI의 비교 가능한 답변이 없어요. 위에서 다른 AI를 선택하세요.</div>';
  const {school,pool,covered,missing,label}=view;
  const family=school?'학교 안내':'제작사 혜택';
  const short=esc(label);
  if(!pool.length)return '<div class="gapPanel quiet" role="status">'+short+' 답변과 대조할 학교·제작사 이용 안내가 부족해요. 다른 과제도 확인해 보세요.</div>';
  const heading=missing.length?short+' 추천에 없던 '+missing.length+'개':short+' 답변에 모두 나왔어요';
  const after='<span class="gapCount">'+family+' '+pool.length+'개 중 '+covered.length+'개 언급</span>';
  const linkItem=k=>{
    const r=D.info(a.s,k,a.st),mentions=a.freq.get(k).map(model);
    const who=mentions.length>1?mentions[0]+' 외 '+(mentions.length-1)+'곳':mentions[0];
    return '<a data-pick="'+esc(k)+'" class="missingOption" href="'+esc(pathFor(a.s,a.st,k,a.task,view.key))+'"><b>'+esc(name(k))+'</b><small>'+esc(who)+' 언급</small><strong>'+esc(school?states[r.status]:B[k][0])+' →</strong></a>';
  };
  let display=missing.length?missing:covered;
  const additional=display.length>2?'<details><summary>나머지 '+(display.length-2)+'개 보기</summary>'+display.slice(2).map(linkItem).join('')+'</details>':'';
  return '<section class="gapPanel" aria-live="polite"><div class="gapHead"><h4>'+heading+'</h4>'+after+'</div>'+
   '<div class="gapBar" aria-hidden="true">'+pool.map((k,i)=>'<i class="'+(i<covered.length?'present':'absent')+'"></i>').join('')+'</div>'+
   (school?'':'<div class="vendorHint">이 질문에는 학교별 이용 안내가 없어 제작사의 무료 도구·학생 혜택을 비교해요.</div>')+
   display.slice(0,2).map(linkItem).join('')+additional+'</section>';
 }
 function evidence(a,data,wanted){
  if(a.task===null||!a.rows.length)return '<p class="muted">이번 주 분석한 질문에서 이 제품군을 찾지 못했어요. 학교 안내와 제작사 조건은 따로 확인할 수 있어요.</p>';
  const [,title,question]=D.questions[a.task],view=compare(a,wanted);
  const counts=Object.keys(a.groups).filter(k=>a.groups[k].length).map(k=>'<span>'+states[k]+' <b>'+a.groups[k].length+'</b></span>').join('');
  const buttons=a.rows.map(row=>{
   const mentioned=row.items.includes(a.pick),key=serviceKey(row.name),on=view&&view.key===key;
   const text=(mentioned?'✓ ':'– ')+esc(model(row.name));
   const style=mentioned?'hit':'miss';
   const description=esc(model(row.name)+' · '+name(a.pick)+(mentioned?' 언급':' 미언급')+' · 이 답변과 비교');
   return !view||!row.items.length?'<span class="'+style+'">'+text+'</span>':'<button type="button" class="'+style+'" data-ai-pick="'+esc(key)+'" aria-pressed="'+!!on+'" aria-label="'+description+'" title="'+esc(row.name)+'">'+text+'</button>';
  }).join('');
  return '<div class="evidenceHead"><b>'+esc(title)+' 질문</b>'+url(source(a.task),'GenRank.com ↗')+'</div>'+
   '<h3>“'+esc(question)+'”</h3><p class="answerLine">'+esc(name(a.pick))+' 언급 <b>'+a.mentions.length+' / '+a.rows.length+'곳</b>'+(view?'<small>비교할 AI를 눌러 보세요.</small>':'')+'</p>'+
   '<div class="matrix" role="group" aria-label="AI별 언급과 비교 기준">'+buttons+'</div>'+
   compareBox(a,view)+
   '<div class="tally"><b>AI 답변에서 확인한 '+a.ids.length+'개 제품군</b><div>'+counts+'</div></div>'+
   '<p class="definition">같은 질문의 답변별 앞 10개 추천을 제품군 단위로 한 번씩 셌어요.</p>'+
   '<p class="citation">출처: '+url(source(a.task),'GenRank.com ↗')+' · '+esc(data.week)+' 시작 주</p>';
 }
 function proof(a,data,explicit=false,wanted=''){
  const {s,st,task,rows,mentions,pick:id,others}=a;
  const college=campus(s)[1];
  if(!id)return '<div class="empty">이 과제와 연결된 제품군이 없어요. 다른 과제를 고르거나 앱 이름으로 검색하세요.</div>';
  const r=D.info(s,id,st),action=next(s,st,id),have=known(s,id);
  const mode=r.status,rare=mentions.length>0&&2*mentions.length<rows.length;
  const hook=(!explicit&&mode==='yes'&&rare)?'AI '+rows.length+'곳 중 '+mentions.length+'곳만 언급한 ':(!explicit&&mode==='yes'?'학교에서 지원하는 ':'');
  const badge='<span class="badge '+mode+'">'+states[mode]+'</span>';
  const hint=!have?'학교 계약 확인 필요'+(action.vendor?' · 제작사 별도 안내':''):esc(r.title);
  const cross=have?url(r.url,'학교 근거 ↗'):'<a href="#schoolHelp" data-contact>학교에 물어보기 ↓</a>';
  const app=esc(r.name);
  let extra='';
  if(others.length){
   const k=others[0],v=D.info(s,k,st);
   const option=v.status==='yes'?states.yes:altPriority(s,st,k)<3?B[k][0]:states[v.status];
   extra='<div class="instead"><span>같은 질문의 다른 선택</span> <a href="'+pathFor(s,st,k,task)+'" data-pick="'+k+'">'+esc(v.name)+' · '+option+' →</a><small>AI '+a.freq.get(k).length+'/'+rows.length+'곳 언급 · 기능과 수업 요건을 비교하세요.</small></div>';
  }
  let compare='';
  const peer=a.ids.find(k=>k!==id&&known(s,k)&&a.freq.get(k).length===mentions.length&&D.info(s,k,st).status!==mode);
  const opposite=st==='now'?'leave':'now',other=D.info(s,id,opposite);
  if(peer){
   const another=D.info(s,peer,st);
   compare='<button class="compare" data-pick="'+peer+'"><b>'+esc(another.name)+'도 '+mentions.length+'곳이 언급했어요.</b> '+esc(another.title)+' →</button>';
  }else if(have&&other.status!==mode){
   compare='<button class="compare" data-swap="'+opposite+'"><b>'+labels[opposite]+'이라면?</b> '+states[other.status]+' · 학적 바꿔 보기 →</button>';
  }
  return '<article class="ticket"><div class="decision"><div class="billHead"><span>'+esc(college)+' · '+labels[st]+'</span>'+badge+'</div>'+
   '<h2>'+(hook?'<small>'+hook+'</small>':'')+app+'</h2>'+
   '<h3>'+hint+'</h3>'+(action.vendor?'<p class="vendorTitle">'+esc(action.title)+'</p>':'')+
   '<p class="instructions">'+esc(action.detail)+'</p>'+
   (action.keyword?'<button class="keyword" data-copy="'+esc(action.keyword)+'" title="공지 검색어 복사"><span>'+esc(action.keyword)+'</span><b>복사</b></button>':'')+
   '<div class="cta">'+url(action.href,action.label+' ↗','main btn')+'<button class="sub" data-detail="'+id+'">조건·대안 보기</button></div>'+
   '<div class="tools">'+cross+'<button class="pin" data-bm="'+id+'">저장</button><button data-share="'+id+'">링크 복사</button></div>'+
   compare+(action.search?'<small>검색할 때 학교와 앱 이름이 Google에 전달돼요.</small>':'')+
   extra+'</div><div class="receipt">'+evidence(a,data,wanted)+'</div></article>';
 }
 function help(s,st,id,selected=0,expanded=false,custom=''){
  const row=campus(s),college=row[1],offered=Object.keys(D.offers[s]),locations=D.contacts[s];
  const place=locations[selected]||locations[0];
  const [code,campusName,phone,home]=place;
  const target=id?name(id):custom.slice(0,70);
  const product=target||'수업용 소프트웨어';
  const campusInfo=locations.length>1?' '+campusName.split(' · ')[0]:'';
  const officialName=college==='가야대학교(김해)'?'가야대학교':college;
  const request='안녕하세요. '+officialName+campusInfo+' '+labels[st]+'입니다. '+product+' 이용에 관해 문의드립니다. 제 학적으로 학교 라이선스를 이용할 수 있을까요? 가능하다면 개인 노트북 설치 여부와 신청 경로, 교내에서만 사용할 경우 실습실 위치를 알려주시면 감사하겠습니다.';
  const direct=url(D.disclosure(code),'대학알리미 공시 ↗');
  const shortcuts=offered.map(k=>'<a href="'+pathFor(s,st,k)+'" data-pick="'+k+'">'+esc(name(k))+' <span>'+states[D.info(s,k,st).status]+'</span></a>').join('');
  const selection=locations.length>1?'<label class="campusChoose">문의할 캠퍼스<select id="contactCampus">'+locations.map(([key,title],i)=>'<option value="'+i+'"'+(key===code?' selected':'')+'>'+esc(title)+'</option>').join('')+'</select></label>':'';
  const official=home?url(home,'학교 홈페이지 ↗','localLink'):'';
  const line=locations.length>1?'문의처만 변경돼요. 앱 이용 조건은 캠퍼스마다 다를 수 있으니 소속 캠퍼스에 확인하세요.':'대표번호에서 소프트웨어 담당 부서로 연결을 요청하세요.';
  const uncertain=!id||!known(s,id)||D.info(s,id,st).status==='unknown';
  return '<details class="schoolHelp" id="contacts"'+(expanded?' open':'')+'><summary><span><b>'+esc(college)+'</b> 안내</span><span class="contactSummary">'+(offered.length?'앱 '+offered.length+'건 · ':'')+'문의처</span></summary>'+
   (offered.length?'<section class="hasRules"><b>'+labels[st]+' 기준으로 본 학교 안내</b><div>'+shortcuts+'</div></section>':'<p class="notYet">이 학교의 앱별 계약은 아직 확인되지 않았어요. 지원 여부를 학교에 문의하거나 공식 공지를 찾아보세요.</p>')+
   '<div class="contactBody"><section class="addressBlock">'+
   (selection||'<div class="areaLabel">'+esc(row[4]+' · '+row[5]+' · '+campusName)+'</div>')+
   '<div class="contactNumber"><span>학교 대표</span><a href="tel:'+phone.replace(/-/g,'')+'">'+esc(phone)+'</a></div><p>'+line+'</p>'+
   '<div class="addressLinks">'+official+direct+'<a href="'+D.schoolPath(s)+(selected?'?campus='+code:'')+'#schoolHelp">학교별 페이지</a></div>'+
   '<div class="campusNotice">'+url(D.schoolSearch(college,target,selected),product+' 공지 검색 ↗')+'<small>학교와 앱 이름으로 Google에서 검색해요.</small></div>'+
   '</section><section class="askSchool"><h3>'+(uncertain?'학교에 지원 여부 물어보기':'이용 조건 더 물어보기')+'</h3>'+
   '<p id="askText">'+esc(request)+'</p><button type="button" class="sub" id="copyQuestion">문의 문구 복사</button><span role="status" id="askState"></span></section></div>'+
   '</details>';
 }
 function trend(a,data,stats){
  if(!stats||a.task!==stats.topic||stats.weeks[1]!==data.week)return '';
  const sorted=stats.items.filter(x=>a.freq.has(x.id)&&x.before!==x.now).sort((x,y)=>Number(known(a.s,y.id))-Number(known(a.s,x.id))||Math.abs(y.now-y.before)-Math.abs(x.now-x.before));
  const top=sorted[0],weeks=stats.weeks.map(w=>w.replaceAll('-','.')).join(' → ');
  if(!stats.items.some(x=>a.freq.has(x.id)))return '<div class="shift">두 주 모두 비교할 수 있는 앱이 없어요. '+url(source(a.task),'GenRank.com · '+weeks+' ↗')+'</div>';
  return '<div class="shift"><b>지난주와 달라진 점</b> '+(top?'<button data-pick="'+top.id+'">'+esc(top.name)+' '+top.before+'곳 → '+top.now+'곳</button> · '+states[D.info(a.s,top.id,a.st).status]+' <span>두 주 모두 측정한 AI '+top.total+'곳의 개별 앱 언급</span>':'비교 가능한 앱 중 언급 수가 바뀐 항목이 없어요.')+' '+url(source(a.task),'GenRank.com · '+weeks+' ↗')+'</div>';
 }
 return {esc,url,states,labels,kitLink,kitIds,serviceKey,compare,evidence,help,contactPosition,source,campus,match,scan,group,best,analyze,next,proof,trend,buckets,route,pathFor,known,model,altPriority};
})(typeof module!=='undefined'?require('./data'):db,typeof module!=='undefined'?require('./benefits'):benefits);
if(typeof module!=='undefined')module.exports=guide;
