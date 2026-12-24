'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const db=require('../dist/data'),api=require('../api/recommendations');
const week='2026-12-20';
const answer=slug=>({week_start:week,question:{slug,status:'active',region_id:null},models:[{model_id:'a',name:'A'},{model_id:'b',name:'B'}],responses:['a','b'].map(model_id=>({model_id,status:model_id==='a'?'ok':'failed',week_start:week,entities:['Excel','Microsoft 365','피그마','SAS'].map((name,i)=>({name,rank:i+1,role:i===3?'noise':'answer'}))}))});
function request(){
 return new Promise((resolve,reject)=>api({method:'GET'},{setHeader(){},end(v){resolve(JSON.parse(v))}}).catch(reject));
}
test('모든 대학과 학적의 기본 동작 및 신청 링크',()=>{
 for(const [s] of db.schools)for(const id of Object.keys(db.products))for(const st of ['now','leave','grad']){
 const info=db.info(s,id,st);a.match(new URL(info.url).hostname,/\.(ac\.kr|edu|re\.kr|kr|google\.com)$/);if(st==='grad')a.equal(info.status,s==='ss'&&id==='docs'?'no':'unknown');
 }
 a.equal(db.info('ss','docs','leave').status,'no');a.equal(db.info('ss','docs','now').status,'ask');
 a.equal(db.info('dk','ms','leave').status,'yes');a.equal(db.info('kw','adobe','now').status,'lab');
});
test('제품군 중복, 잘못된 주차와 실패 응답 제외',()=>{
 a.equal(api.product('포토샵 (Photoshop)'),'adobe');a.equal(api.product('한컴독스'),'docs');a.equal(api.product('MS Office'),'ms');
 const value=answer(db.questions[0][0]);a.deepEqual(api.normalize(value,week,0).rows,[{name:'A',items:['ms','figma']}]);
 a.throws(()=>api.normalize(value,'2026-12-13',0));a.throws(()=>api.normalize(value,week,1));
});
test('API 요청 합치기, 완료 주차와 캐시, 한도 및 인증 오류 표시',async t=>{
 const orig=process.env.GENRANK_API_KEY,old=global.fetch;let count=0;
 t.after(()=>{global.fetch=old;api.reset();if(orig===undefined)delete process.env.GENRANK_API_KEY;else process.env.GENRANK_API_KEY=orig});
 delete process.env.GENRANK_API_KEY;a.equal((await request()).mode,'sample');
 process.env.GENRANK_API_KEY='sample-key';
 global.fetch=async(url,opts)=>{
 count++;a.equal(opts.headers.Authorization,'Bearer sample-key');const u=new URL(url);a.equal(u.searchParams.get('language'),'ko');
 if(u.pathname.endsWith('/runs'))return Response.json({runs:[{status:'completed',scope:'national',week_start:week},{status:'running',scope:'national',week_start:'2026-12-27'}]});
 a.ok(u.pathname.endsWith('/questions/results'));return Response.json({results:u.searchParams.get('slugs').split(',').map(answer).reverse()});
 };
 const results=await Promise.all(Array.from({length:7},request));a.equal(results[0].mode,'live');a.equal(results[0].results.length,db.questions.length);a.equal((await request()).week,week);a.equal(count,2);
 a.ok(!JSON.stringify(results).includes('sample-key'));
 for(const [status,fault] of [[401,'auth'],[429,'quota'],[500,'network']]){
 api.reset();global.fetch=async()=>new Response('',{status});a.deepEqual(await request(),{mode:'sample',fault});
 }
});
test('임시 폴더에서 로컬 키 저장과 삭제, 외부 요청 차단',async t=>{
 const fs=require('node:fs'),path=require('node:path'),dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'imi-'));
 const old=process.env.GENRANK_API_KEY,port=process.env.PORT;
 delete process.env.GENRANK_API_KEY;process.env.PORT='43459';
 for(const name of ['server.js','api/trend.js','api/search.js','api/recommendations.js','dist/data.js','dist/catalog.js','dist/schools.js','dist/campuses.js','dist/licenses.js']){
 const f=path.join(dir,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.copyFileSync(path.join(__dirname,'..',name),f)}
 const server=require(path.join(dir,'server.js'));
 t.after(()=>{server.close();fs.rmSync(dir,{recursive:true,force:true});if(old===undefined)delete process.env.GENRANK_API_KEY;else process.env.GENRANK_API_KEY=old;if(port===undefined)delete process.env.PORT;else process.env.PORT=port});
 await new Promise((yes,no)=>server.once('error',no).listen(43459,'127.0.0.1',yes));
 const origin='http://127.0.0.1:43459',url=origin+'/local/settings',cfg=await (await fetch(url)).json();
 const post=(body,site=origin)=>fetch(url,{method:'POST',body:JSON.stringify(body),headers:{origin:site,'x-config-token':cfg.token,'content-type':'application/json'}});
 a.equal(cfg.hasKey,false);a.equal((await post({remove:true},'https://example.org')).status,403);
 a.equal((await post({key:'invalid'})).status,400);
 const key='grk_dummy_test_only';a.deepEqual(await (await post({key})).json(),{saved:true});
 a.equal((await fetch(origin+'/.env.local')).status,404);a.ok(!(await (await fetch(url)).text()).includes(key));
 a.deepEqual(await (await post({remove:true})).json(),{saved:false});a.ok(!fs.existsSync(path.join(dir,'.env.local')));
});
test('공개본에는 제품군, AI 이름, 측정 주만 전달하고 예시 자료와 민감한 값은 거절',()=>{
 const {sanitize}=require('../build');
 const d={mode:'live',week,results:db.questions.map((q,topic)=>({topic,rows:[{name:'A',items:['ms','unknown','ms'],secret:'no'}]}))};
 a.deepEqual(sanitize(d).results[0].rows,[{name:'A',items:['ms']}]);a.throws(()=>sanitize({...d,mode:'sample'}));
 d.results[0].rows[0].name='grk_dummy_credential';a.throws(()=>sanitize(d));
});
test('17개 주제와 앱 이름 연결, 일부 질문이 누락된 경우 갱신 거부',()=>{
 a.equal(db.questions.length,17);a.ok(Object.keys(db.products).length>=240);
 a.equal(api.product('Goodnotes 6'),'goodnotes');a.equal(api.product('GitHub Copilot'),'githubcopilot');
 a.throws(()=>api.normalizeBatch({results:[answer(db.questions[0][0])]},week));
});

test('대학알리미 전체 항목과 학교별 공지 구분',()=>{
 a.equal(db.schools.length,403);a.equal(new Set(db.schools.map(s=>s[0])).size,403);
 a.equal(db.schools.filter(s=>s[2]).length,db.schoolsWithRules);a.ok(db.schoolsWithRules>=155);
 for(const [id,name,url,,area] of db.schools){a.ok(area,name);if(!url)a.equal(db.info(id,'ms','now').status,'unknown')}
});

test('모든 제작사 안내는 등록 앱과 HTTPS 공식 주소에 연결',()=>{
 const offers=require('../dist/benefits.js');
 for(const [id,entry] of Object.entries(offers)){a.ok(db.products[id],id);a.equal(new URL(entry[3]).protocol,'https:')}
 a.equal(offers.notion[0],'학생 혜택');a.equal(db.info('sk','notion','now').status,'unknown');
});

test('실시간 조회는 앱 이름만 전달하고 한국어 별칭과 동시 요청을 통합한다',async t=>{
 const search=require('../api/search'),old=global.fetch,before=process.env.GENRANK_API_KEY;
 t.after(()=>{search.reset();global.fetch=old;if(before===undefined)delete process.env.GENRANK_API_KEY;else process.env.GENRANK_API_KEY=before});
 const call=q=>new Promise((resolve,reject)=>search({url:'/api/search?q='+encodeURIComponent(q),method:'GET'},{setHeader(){},end(text){resolve({status:this.statusCode,data:JSON.parse(text)})}}).catch(reject));
 delete process.env.GENRANK_API_KEY;
 a.equal((await call('Notion')).status,503);
 process.env.GENRANK_API_KEY='private-value';let count=0;
 global.fetch=async(url,opts)=>{
  count++;const u=new URL(url);
  a.equal(u.origin,'https://www.genrank.com');a.equal(u.searchParams.get('q'),'Photoshop');
  a.deepEqual([...u.searchParams.keys()],['language','limit','q']);a.equal(opts.headers.Authorization,'Bearer private-value');
  return Response.json({entities:[{slug:'a',name:'Photoshop',categories:[{key:'software-creative',name_ko:'디자인'}],score_summary:{mentions_4w:3,trials_4w:5}},{slug:'b',name:'노트북',categories:[{key:'products'}]}]});
 };
 const results=await Promise.all([call('포토샵'),call('Photoshop')]);
 a.equal(results[0].data.items[0].id,'adobe');a.equal(results[0].data.items.length,1);a.equal(results[0].data.items[0].hits,3);a.ok(!JSON.stringify(results).includes('private-value'));await call('포토샵');a.equal(count,1);
 a.equal((await call('a')).status,400);a.equal((await call('test@example.com')).status,400);
 global.fetch=async()=>new Response('private-value',{status:429});a.equal((await call('Notion')).status,429);a.deepEqual((await call('Excel')).data,{error:'quota'});
});
test('검색 화면 및 공개 JS에 계산기와 비공개 키가 없다',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const files=['index.html','app.js','style.css'].map(f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8')).join('');
 a.doesNotMatch(files,/절약 계산기|#savings|data-fee|grk_[a-zA-Z0-9]{9}/);a.match(files,/api\/search\?q=/);
});

test('질문별 추천이 바뀌면 선택, 근거, 조건별 수가 함께 달라진다',()=>{
 const g=require('../dist/guide'),data={week,results:[{topic:2,rows:[{name:'A',items:['ms','sas','sas','spss','python']},{name:'B',items:['ms']}]}]};
 const r=g.analyze(data,'sk','now',2);
 a.equal(r.pick,'sas');a.equal(r.mentions.length,1);a.equal(r.ids.length,4);a.equal(r.groups.yes.length,2);
 a.deepEqual(r.groups.ask,['spss']);a.deepEqual(r.others[0],'ms');
 a.match(g.proof(r,data),/킹고 포털 열기/);
 data.results[0].rows[0].items=['ms'];a.equal(g.analyze(data,'sk','now',2).pick,'ms');
 a.equal(g.analyze(data,'sk','now',2,'sas').task,null);
 a.equal(g.analyze(data,'sk','now',2,'sas').others.length,0);
 a.equal(g.next('ss','leave','docs').label,'제외 기준 확인');
});
test('강의계획서 속 한글 조사, 중복 제품명, 일반 단어 처리',()=>{
 const g=require('../dist/guide');
 a.deepEqual(g.scan('SAS와 IBM SPSS로 분석하고 엑셀, Word, PPT로 제출. 한컴독스 사용'),['sas','spss','ms','docs']);
 a.deepEqual(g.scan('통계 분석과 팀 프로젝트, 데이터 시각화. Excellent'),[]);
 a.deepEqual(g.scan('Photoshop 및 일러스트레이터와 매트랩 실습'),['adobe','matlab']);
 a.equal(g.match('엑셀')[0],'ms');a.equal(g.match('한컴독스')[0],'docs');
});
test('주간 비교는 같은 AI·연속 주의 명시된 값만 포함한다',()=>{
 const {extract}=require('../api/trend');
 const d={question:{slug:db.questions[2][0]},entities:[{id:'e',name:'IBM SPSS'}],points:[]};
 for(const [w,id,mentioned] of [['2026-12-13','A',false],[week,'A',true],[week,'B',true],[week,null,true]]){
  d.points.push({week_start:w,model_id:id,entity_id:'e',mentioned});
 }
 a.deepEqual(extract(d,2).items,[{name:'IBM SPSS',id:'spss',before:0,now:1,total:1}]);
 d.points[0].week_start='2026-12-06';a.throws(()=>extract(d,2));
});
test('공유 문서에는 스크립트 실행 전부터 학적별 판정, 신청, 측정 출처, 고유 주소가 들어간다',()=>{
 const {render,sitemap}=require('../render'),g=require('../dist/guide'),d=require('../dist/edition.json');
 const home=render(d);a.match(home,/class="decision"/);a.match(home,/class="receipt"/);
 a.doesNotMatch(home,/\{\{[a-z]+\}\}/);
 const doc=render(d,'/check/ss/leave/docs');a.match(doc,/<title>성신여자대학교 휴학생 · 한컴독스 · 대상 제외/);
 a.match(doc,/제외 기준 확인/);a.match(doc,/rel="canonical" href="https:\/\/imisatda.vercel.app\/check\/ss\/leave\/docs"/);
 a.match(render(d,'/check/dk/leave/ms'),/개인 PC에서 Office 이용/);
 a.match(render(d,'/app/notion'),/개인 워크스페이스/);
 a.match(render(d,'/task/'+db.questions[2][0]),/데이터 분석/);
 for(const part of ['/app/__proto__','/school/constructor','/check/ss/xxx/docs','/app/%2F','/app/%22%3E','/app/%E2'])a.equal(render(d,part),undefined);
 for(const [,u] of sitemap().matchAll(/<loc>https:\/\/imisatda.vercel.app([^<]+)</g))a.ok(g.route(u),u);
});

test('모든 학교와 캠퍼스의 공시 번호, 전화, 공식 출처, 학교별 링크가 고유하다',()=>{
 const g=require('../dist/guide'),seen=new Set(),paths=new Set();
 a.equal(db.countCampuses,456);a.ok(db.countRules>=233);
 for(const [s,college] of db.schools){
  const path=db.schoolPath(s);
  a.equal(g.route(path).s,s);a.ok(!paths.has(path));paths.add(path);
  const campuses=db.contacts[s];a.ok(campuses.length,college);
  for(const [index,[number,label,phone,home]] of campuses.entries()){
   a.match(number,/^\d{7}$/);a.ok(!seen.has(number));seen.add(number);
   a.ok(label);a.match(phone,/^(?:0\d{1,2}-\d{3,4}-\d{4}|1\d{3}-\d{4})$/);
   if(home)a.equal(new URL(home).protocol,'https:');
   const query='?campus='+number;
   a.equal(g.contactPosition(s,query),index);
   const help=g.help(s,'leave','ms',index,true);
   a.ok(help.includes('tel:'+phone.replaceAll('-',''))&&help.includes(db.disclosure(number)),college);
   a.match(help,/휴학생입니다/);a.match(help,/Microsoft 365/);
  }
  a.equal(g.contactPosition(s,'?campus=<wrong>'),0);
  for(const [id,row] of Object.entries(db.offers[s])){
   a.ok(!!db.products[id]&&row[2],s+' '+id);
   const url=new URL(db.info(s,id,'now').url);a.equal(url.protocol,'https:');
   a.doesNotMatch(url.href,/google\.com\/search|jsessionid|token=/i);
  }
 }
 a.equal(paths.size,403);a.equal(seen.size,456);
});
test('미확인 앱을 대학 계약으로 표시하지 않으며 내부 문의문은 안전하게 표시한다',()=>{
 const g=require('../dist/guide'),s='u_정석대학';
 a.equal(db.info(s,'ms','now').status,'unknown');
 const body=g.help(s,'now',null,0,true,'<script>test</script>');
 a.doesNotMatch(body,/<script>|href="http:\/\/"/);a.match(body,/&lt;script&gt;/);
 a.match(body,/02-2660-5390/);a.match(body,/아직 확인되지/);
 a.equal(db.info('u_가야대학교김해','ms','leave').status,'yes');
 a.equal(db.info('u_한경국립대학교','adobe','now').status,'lab');
 a.equal(db.info('u_한경국립대학교','adobe','leave').status,'unknown');
});
test('개별 학교·캠퍼스의 HTML은 접속 즉시 도움말과 신청 근거를 표시한다',()=>{
 const {render}=require('../render'),d=require('../dist/edition.json');
 const page=render(d,'/school/0002748');
 a.ok(page.includes('가야대학교(김해)')&&page.includes('055-330-1000'));
 a.match(page,/학교별 페이지/);a.match(page,/class="hasRules"/);a.ok(page.indexOf('id="schoolHelp"')<page.indexOf('id="proof"'));
 a.match(render(d,'/school/0000584','?campus=0002912'),/064-754-7100/);
 a.match(render(d,'/school/0000288'),/학.*대표번호/);
});

test('같은 질문·같은 주의 후보에서만 AI별 누락을 비교하며 조건부를 구분한다',()=>{
 const g=require('../dist/guide'),data={week,results:[{topic:2,rows:[
  {name:'GPT-6 Luna',items:['ms','ms']},
  {name:'Claude Haiku 5.5',items:['tableau']},
  {name:'Naver AI Briefing',items:['sas','spss','ms']}
 ]},{topic:0,rows:[{name:'GPT-6 Luna',items:['sas']}]}]};
 const entry=g.analyze(data,'sk','now',2),view=g.compare(entry,'gpt');
 a.deepEqual(view.covered,['ms']);a.deepEqual(view.missing,['sas','spss']);
 a.equal(g.compare(entry,'claude').missing.length,3);
 a.equal(g.compare(entry,'briefing').missing.length,0);
 a.equal(g.compare(entry,'gemini').unavailable,true);
 a.equal(g.compare({...entry,rows:entry.rows.slice(0,1)},'gpt'),null);
 const text=g.evidence(entry,data,'gpt');
 a.match(text,/ChatGPT 추천에 없던 2개/);a.match(text,/조건부 지원/);
 const unknown=g.compare(g.analyze(data,'u_정석대학','now',2),'gpt');
 a.equal(unknown.school,false);
 a.ok(!unknown.pool.includes('sas'));
 const empty=g.analyze({results:[{topic:2,rows:[{name:'GPT-6',items:[]},{name:'Gemini',items:['ms']}]}]},'sk','now',2);
 a.equal(g.compare(empty,'gpt'),null);
});
test('준비표는 체크한 제품군만 전달하고 미등록 코드·잘린 링크를 차단한다',()=>{
 const g=require('../dist/guide');
 const url=g.kitLink(['ms','sas','ms','개인 이름','__proto__','한컴타자']);
 const parsed=new URL(url);
 a.equal(parsed.pathname,'/');a.equal(parsed.search,'');
 a.deepEqual(g.kitIds(parsed.hash),['ms','sas','한컴타자']);
 a.deepEqual(g.kitIds(new URL(g.kitLink(Object.keys(db.products))).hash),Object.keys(db.products));
 for(const value of ['#kit=%','##kit=ms','#kit=ms,foo_fake','#kit=__proto__','#kit=constructor','#kit=','<script>'])a.deepEqual(g.kitIds(value),[]);
 a.equal(g.kitLink([]),'');
});
