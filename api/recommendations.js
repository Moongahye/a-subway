'use strict';
const {questions}=require('../dist/data.js');
const catalog=require('../dist/catalog');
const byName=new Map([...Object.entries(catalog.products).map(([id,[label]])=>[label,id]),...Object.entries(catalog.names)].map(([k,v])=>[k.trim().toLowerCase(),v]));
const aliases={
 ms:/^(마이크로소프트365|microsoft365|오피스365|office365|microsoftoffice365|msoffice365|microsoftoffice|msoffice|microsoftexcel|microsoftword|microsoftpowerpoint|엑셀|excel|powerpoint|파워포인트|word)$/,
 adobe:/^(adobe|어도비)?(creativecloud|creativecloudcc|photoshop|포토샵|illustrator|일러스트레이터|indesign|인디자인|aftereffects|애프터이펙트|premierepro|프리미어프로|adobexd|포토숍)$/,
 han:/^(한글과컴퓨터|한컴)?(한글|한컴오피스|아래한글|hancomoffice)$/,docs:/^(한컴독스|hancomdocs)$/,
 sas:/^sas(statisticalsoftware)?$/,spss:/^(ibm)?spss(statistics)?$/,matlab:/^(mathworks)?matlab$/,
 figma:/^(figma|피그마)$/,canva:/^(canva|캔바)$/,bi:/^(microsoft)?powerbi$/,tableau:/^(tableau|태블로)$/,google:/^(googleworkspace|구글워크스페이스)$/
};
function product(value){
 const exact=byName.get(String(value).trim().toLowerCase());if(exact)return exact;
 const parts=String(value).split(/[()（）]/);
 for(const part of parts){
  const word=part.toLowerCase().replace(/[\s.·/-]+/g,'');
  for(const [id,re] of Object.entries(aliases))if(re.test(word))return id;
 }
}
function normalize(data,week,topic){
 if(data.week_start!==week||data.question?.slug!==questions[topic][0]||data.question.status!=='active'||data.question.region_id!=null)throw Error('data');
 const rows=[];
 for(const model of data.models){
   const answer=data.responses.find(r=>r.model_id===model.model_id&&r.status==='ok'&&r.week_start===week);
   if(!answer||!Array.isArray(answer.entities)||!answer.entities.length)continue;
   const items=[...new Set(answer.entities.filter(e=>e.role==='answer').sort((a,b)=>a.rank-b.rank).slice(0,10).map(e=>product(e.name)).filter(Boolean))];
   rows.push({name:model.name,items});
 }
 if(!rows.length)throw Error('data');
 return {topic,rows};
}
function normalizeBatch(payload,week){
 if(!Array.isArray(payload?.results))throw Error('data');
 return questions.map(([slug],i)=>{
  const row=payload.results.find(val=>val.question?.slug===slug);
  if(!row)throw Error('data');
  return normalize(row,week,i);
 });
}
async function call(path,key){
 const r=await fetch('https://www.genrank.com/api/v2'+path,{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(8000),redirect:'error'});
 if(!r.ok){const error=Error([401,403].includes(r.status)?'auth':r.status===429?'quota':'network');error.delay=Number(r.headers.get('Retry-After'))||0;throw error}
 if(r.headers.get('X-GenRank-Stale'))throw Error('stale');
 return r.json();
}
let snapshot,pending,next=0,fault;
function clear(){snapshot=undefined;pending=null;next=0;fault=null}
async function refresh(key,epoch){
 try{
  const data=await call('/runs?language=ko&scope=national',key);
  const week=data.runs.filter(r=>r.status==='completed'&&r.scope==='national'&&/^\d{4}-\d{2}-\d{2}$/.test(r.week_start)).map(r=>r.week_start).sort().at(-1);
  if(!week)throw Error('data');
  let value=snapshot;
  if(!value||week!==value.week){
   const payload=await call('/questions/results?language=ko&slugs='+questions.map(q=>encodeURIComponent(q[0])).join(','),key);
   const results=normalizeBatch(payload,week);
   value={week,results,mode:'live'};
  }
  if(epoch!==generation)return;
  snapshot=value;fault=null;next=Date.now()+21600000;
 }catch(e){
  if(epoch!==generation)return;
  fault=['auth','quota','data','stale'].includes(e.message)?e.message:'network';
  next=Date.now()+Math.max(900,e.delay||0)*1000;
 }
}
let generation=0;
async function serve(req,res){
 if(req.method!=='GET'){res.writeHead(405);res.end();return}
 res.setHeader('Content-Type','application/json; charset=utf-8');
 res.setHeader('Cache-Control','no-store');
 const key=process.env.GENRANK_API_KEY;
 if(!key)return res.end(JSON.stringify({mode:'sample'}));
 if(Date.now()>=next){
   const epoch=generation;
   if(!pending)pending=refresh(key,epoch).finally(()=>{if(epoch===generation)pending=null});
   await pending;
 }
 if(!fault&&snapshot)res.setHeader('Cache-Control','public, s-maxage=3600');
 return res.end(JSON.stringify(fault?{...snapshot,mode:snapshot?'cached':'sample',fault}:snapshot||{mode:'sample'}));
}
module.exports=serve;
module.exports.reset=()=>{generation++;clear()};
module.exports.normalize=normalize;
module.exports.product=product;
module.exports.normalizeBatch=normalizeBatch;
