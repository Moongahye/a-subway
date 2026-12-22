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
 const d=sanitize(measured||await getData());
 const schools=db.schools.filter(s=>s[2]).map(([s,name,url])=>'<p><a href="'+url+'" target="_blank" rel="noopener">'+esc(name)+'</a>'+Object.keys(db.offers[s]).map(id=>esc(db.products[id][0])).join(' · ')+'</p>').join('');
 const records=d.results.map(({topic,rows})=>{
 const [slug,,question]=db.questions[topic],items=[...new Set(rows.flatMap(r=>r.items))];
 return '<article class="card"><h3>'+esc(question)+'</h3><p>'+items.map(id=>esc(db.products[id][0])).join(', ')+'</p><a href="https://www.genrank.com/ko-kr/q/'+slug+'">출처: GenRank.com · '+d.week+' 시작 주</a></article>';
 }).join('');
 const source=fs.readFileSync(path.join(__dirname,'template.html'),'utf8');
 const html=source.replace('id="edition">null',()=> 'id="edition">'+JSON.stringify(d).replaceAll('<','\\u003c')).replace('<!--records-->',records).replace('<!--universities-->',schools);
 if(/grk_[\w.-]{6,}/i.test(html))throw Error('비밀 값 감지');
 fs.writeFileSync(target,html);
 console.log('Published edition',d.week,d.results.map(x=>x.rows.length));
}
if(require.main===module)build().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={sanitize,build};
