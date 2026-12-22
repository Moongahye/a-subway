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
 const info=db.info(s,id,st);a.match(new URL(info.url).hostname,/\.(ac\.kr|edu|re\.kr|kr|google\.com)$/);if(st==='grad')a.equal(info.status,'unknown');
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
 for(const name of ['server.js','api/recommendations.js','dist/data.js','dist/catalog.js','dist/schools.js']){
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
 a.equal(db.schools.filter(s=>s[2]).length,34);
 for(const [id,name,url,,area] of db.schools){a.ok(area,name);if(!url)a.equal(db.info(id,'ms','now').status,'unknown')}
});

test('모든 제작사 안내는 등록 앱과 HTTPS 공식 주소에 연결',()=>{
 const offers=require('../dist/benefits.js');
 for(const [id,entry] of Object.entries(offers)){a.ok(db.products[id],id);a.equal(new URL(entry[3]).protocol,'https:')}
 a.equal(offers.notion[0],'학생 혜택');a.equal(db.info('sk','notion','now').status,'unknown');
});
