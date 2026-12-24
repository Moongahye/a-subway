'use strict';
// Run after starting server.js. Default mode mocks all GenRank calls.
const {chromium}=require('playwright');
const fs=require('node:fs'),a=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined});
 try{
 const site=(process.argv[2]||'http://127.0.0.1:43457').replace(/\/$/,''),live=process.argv[3]==='live',errors=[];
 const p=await b.newPage({viewport:{width:1280,height:860},acceptDownloads:true,permissions:['clipboard-read','clipboard-write']});
 p.on('pageerror',e=>{errors.push(e.message);console.log('error',e.message)});
 p.on('request',r=>{if(decodeURIComponent(r.url()).includes('PRIVATE_SAMPLE'))errors.push('outbound syllabus')});
 const click=s=>p.locator(s).first().click(),txt=s=>p.locator(s).first().innerText();
 p.setDefaultTimeout(6000);
 const data={...require('../dist/edition.json'),mode:'live'};
 let issue='ok',search='ok';
 if(!live){
  await p.route('**/api/recommendations',async r=>{
   if(issue==='delay')await new Promise(x=>setTimeout(x,2700));
   await r.fulfill({json:issue==='broken'?{mode:'sample',fault:'quota'}:data})
  });
  await p.route('**/api/trend?*',r=>r.fulfill({json:{...data.trend,topic:+new URL(r.request().url()).searchParams.get('topic'),items:[]}}));
  await p.route('**/api/search?*',async r=>{
   if(search==='delay')await new Promise(x=>setTimeout(x,2700));
   await r.fulfill(search==='broken'?{status:429,json:{error:'quota'}}:{json:{items:[],checkedAt:new Date().toISOString()}})
  });
 }
 const navigate=async(u='')=>{let r=await p.goto(site+u,{waitUntil:'domcontentloaded',timeout:25000});a.equal(r.status(),200)};
 await navigate();
 if(!live&&data.week==='2026-12-20'){
  a.match(await txt('#proof'),/SAS/);a.equal(await p.locator('.matrix .hit').count(),1);
  await p.waitForSelector('#school option',{state:'attached'});
  a.match(await txt('.gapPanel'),/ChatGPT 추천에 없던 2개/);
  await click('[data-ai-pick="claude"]');a.match(await txt('.gapPanel'),/Claude 추천에 없던 3개/);
  await click('[data-ai-pick="briefing"]');a.match(await txt('.gapPanel'),/모두 나왔어요/);
  await click('[data-ai-pick="gpt"]');a.match(await txt('.gapPanel'),/조건부 지원/);
  await click('[data-share]');a.match(await p.evaluate(()=>navigator.clipboard.readText()),/ai=gpt/);
 }else a.ok((await txt('#proof')).length>30);
 for(const width of [320,360,390,540,700,820,1024,1280]){
  await p.setViewportSize({width,height:width<500?844:910});
  const overflow=await p.evaluate(()=>[document.documentElement.scrollWidth>innerWidth,...[...document.querySelectorAll('.ticket,.card,.controls,.nav')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.className)]);
  a.deepEqual(overflow,[false],width+'px overflow '+overflow.join('/'));
 }
 await click('[data-scan]');a.match(await txt('#panel'),/5개 제품군/);
 await p.fill('#syllText','PRIVATE_SAMPLE 통계 분석을 위해 SAS와 Excel을 설치해야 합니다.');await click('#parsePaper');
 a.equal(await p.locator('.paperRow').count(),2);
 await click('#sharePaper');const kit=await p.evaluate(()=>navigator.clipboard.readText());
 a.equal(kit,'https://imisatda.vercel.app/#kit=sas,ms');
 await click('#savePaper');
 a.match(await txt('#panel'),/저장함 · 2/);a.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes('PRIVATE_SAMPLE'));
 const up=p.waitForEvent('download');await click('[data-remind]');let dl=await up;a.ok((await fs.promises.readFile(await dl.path(),'utf8')).includes('BEGIN:VEVENT'));await dl.delete();
 await click('#close');await click('[data-case=ss]');a.match(await txt('#proof'),/조건부 지원/);await p.selectOption('#status','leave');a.match(await txt('#proof'),/대상 제외/);
 await click('[data-share]');const pasted=await p.evaluate(()=>navigator.clipboard.readText());a.match(pasted,/\/check\/ss\/leave\/docs/);
 await navigate('/check/dk/leave/ms');a.match(await txt('#proof'),/개인 PC에서 Office 이용/);
 await p.fill('#query','포토샵');await click('#go');await p.waitForFunction(()=>!document.querySelector('#liveSearch').textContent.includes('조회하고'),null,{timeout:11000});
 if(live)await p.waitForSelector('#liveSearch .lookupRow',{timeout:12500});
 await click('#changeSchool');await p.fill('#schoolQ','강원대');await click('#schoolList button');await p.selectOption('#status','now');a.match(await txt('#proof'),/교내 한정/);
 await p.selectOption('#task','0');await click('#switchTask');await click('#more');a.equal(await p.locator('#cards .card').count(),24);
 await click('#only');a.ok((await txt('#cards')).includes('학교 지원'));
 await p.fill('#query','---xxxxyyyzzqq---');await p.waitForSelector('.empty');
 if(!live){
  await click('#reset');issue='broken';await p.reload();await p.waitForSelector('#retryWeek');a.match(await txt('#notice'),/한도/);
  issue='delay';await click('#retryWeek');await p.getByText(/응답이 늦어지고/).first().waitFor();await p.waitForFunction(()=>document.querySelector('#notice').innerText==='');
  search='broken';await p.fill('#query','엑셀');await click('#go');await p.waitForSelector('#retryQ');a.match(await txt('#liveSearch'),/한도/);
  search='delay';await click('#retryQ');await p.getByText(/조회가 늦어지고/).first().waitFor();
  await p.fill('#query','노션');search='ok';await click('#go');await p.getByText(/일치하는 소프트웨어/).first().waitFor();
  await p.setViewportSize({width:375,height:844});await click('#changeSchool');await p.fill('#schoolQ','가야대');await click('#schoolList button');a.match(await txt('#proof'),/제작사/);await click('.decision [data-detail]');a.match(await txt('#panel'),/워크스페이스/);await click('#close');
 }
 await navigate('/school/0002748');
 await p.waitForFunction(()=>document.querySelectorAll('#school option').length===403);
 a.match(await txt('#schoolHelp'),/055-330-1000/);
 await click('#schoolHelp [data-pick="ms"]');await p.selectOption('#status','leave');
 a.match(await txt('#proof'),/휴학생은 학교 포털/);
 await click('#contactJump');await click('#copyQuestion');
 a.match(await p.evaluate(()=>navigator.clipboard.readText()),/휴학생.*Microsoft 365/);
 await click('#changeSchool');a.equal(await p.locator('#schoolList button').count(),403);
 await click('#specified');a.ok((await p.locator('#schoolList button').count())>=155);await click('#specified');
 await p.fill('#schoolQ','서울강서캠퍼스');await click('#schoolList button');await click('#contactJump');
 a.match(await txt('#contacts'),/02-2186-5800/);
 await p.selectOption('#contactCampus','3');a.match(await txt('#contacts'),/064-754-7100/);
 await click('#copyQuestion');a.match(await p.evaluate(()=>navigator.clipboard.readText()),/제주캠퍼스/);
 await navigate('/school/0000288');a.match(await txt('#contacts'),/02-2660-5390/);
 a.equal(await p.locator('.addressLinks .localLink').count(),0);
 await p.setViewportSize({width:360,height:844});
 await navigate('/#kit=docs,ms,figma');await p.waitForSelector('#kitSchool');
 await p.selectOption('#kitSchool','ss');await p.selectOption('#kitStatus','now');
 a.match(await txt('#sharedList'),/조건부 지원/);
 await p.locator('#sharedList input[value=figma]').uncheck();
 await p.selectOption('#kitStatus','leave');a.match(await txt('#sharedList'),/대상 제외/);
 a.ok(!(await p.locator('#sharedList input[value=figma]').isChecked()));
 await click('#sharePaper');a.equal(await p.evaluate(()=>navigator.clipboard.readText()),'https://imisatda.vercel.app/#kit=docs,ms');
 a.ok(await p.evaluate(()=>document.querySelector('#dlg').scrollWidth<=document.querySelector('#dlg').clientWidth+1));
 await click('#savePaper');a.match(await txt('#panel'),/저장함/);await click('#close');
 a.equal(await p.locator('#school').inputValue(),'ss');a.equal(await p.locator('#status').inputValue(),'leave');
 a.deepEqual(errors,[]);console.log('PASS',site,live, pasted);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
