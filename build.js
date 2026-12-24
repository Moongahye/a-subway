'use strict';
// Publish a sanitized edition only. Neither raw answers nor local configuration are exported.
const fs=require('node:fs'),path=require('node:path'),db=require('./dist/data.js');
const api=require('./api/recommendations.js');
const target=path.join(__dirname,'dist/index.html');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function sanitize(data){
 if(data.mode!=='live'||!/^\d{4}-\d{2}-\d{2}$/.test(data.week)||data.results?.length!==db.questions.length)throw Error('GenRank 응답을 확인하세요. 기존 공개본은 유지됩니다.');
 return {mode:'snapshot',week:data.week,results:db.questions.map((_,topic)=>{
 const r=data.results.find(x=>x.topic===topic);
 if(!r?.rows?.length)throw Error('질문 누락');
 return {topic,rows:r.rows.map(({name,items})=>{
 if(typeof name!=='string'||name.length>90||name.includes('grk_')||!Array.isArray(items))throw Error('잘못된 AI 이름 또는 항목');
 return {name,items:[...new Set(items.filter(x=>typeof x==='string'&&Object.hasOwn(db.products,x)))]}
 })};
 })};
}
async function getData(){
 if(process.argv.includes('--local')){
 const r=await fetch('http://127.0.0.1:'+Number(process.env.PORT||43457)+'/api/recommendations',{redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error('로컬 서버 확인 필요');
 return r.json();
 }
 if(!process.env.GENRANK_API_KEY&&fs.existsSync(path.join(__dirname,'.env.local')))process.loadEnvFile(path.join(__dirname,'.env.local'));
 return new Promise((resolve,reject)=>api({method:'GET'},{setHeader(){},end(content){resolve(JSON.parse(content))}}).catch(reject));
}
async function build(measured){
 const {render,sitemap}=require('./render');
 const offline=process.argv.includes('--offline');
 const seed=offline?require('./dist/edition.json'):null;
 const d=sanitize(seed?{...seed,mode:'live'}:measured||await getData());
 let trend=seed?.trend;
 if(!offline&&process.env.GENRANK_API_KEY){
  await require('./api/trend')({method:'GET',url:'/api/trend?topic=2'},{setHeader(){},end(v){trend=JSON.parse(v)}});
 }
 if(trend?.weeks?.[1]===d.week)d.trend=trend;
 const html=render(d);
 if(/grk_[\w.-]{6,}/i.test(html))throw Error('비밀 값 감지');
 fs.writeFileSync(path.join(__dirname,'dist/edition.json'),JSON.stringify(d));
 fs.writeFileSync(path.join(__dirname,'dist/sitemap.xml'),sitemap());
 fs.writeFileSync(target,html);
 console.log('Published edition',d.week,d.results.map(x=>x.rows.length));
}
if(require.main===module)build().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={sanitize,build};
