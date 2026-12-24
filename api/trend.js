'use strict';
// Compare identical AI services for a single entity, never substitute a missing measurement with zero.
const {questions,products}=require('../dist/data');
const {product}=require('./recommendations');
function extract(payload,topic){
 if(payload?.question?.slug!==questions[topic][0]||!Array.isArray(payload.points)||!Array.isArray(payload.entities))throw Error('data');
 const points=payload.points.filter(p=>p.model_id && typeof p.mentioned==='boolean' && /^\d{4}-\d\d-\d\d$/.test(p.week_start));
 const weeks=[...new Set(points.map(p=>p.week_start))].sort().slice(-2);
 if(weeks.length!==2||Date.parse(weeks[1])-Date.parse(weeks[0])!==7*86400000)throw Error('data');
 const items=[];
 for(const entity of payload.entities){
  const id=product(entity.name);
  if(!id||!Object.hasOwn(products,id)||!entity.id||typeof entity.name!=='string'||entity.name.length>90||/grk_/i.test(entity.name))continue;
  const [a,b]=weeks.map(w=>new Map(points.filter(p=>p.week_start===w&&p.entity_id===entity.id).map(p=>[p.model_id,p.mentioned])));
  const same=[...a.keys()].filter(key=>b.has(key));
  if(!same.length)continue;
  items.push({id,name:entity.name,before:same.filter(k=>a.get(k)).length,now:same.filter(k=>b.get(k)).length,total:same.length});
 }
 return {topic,weeks,items};
}
const cache=new Map(),pending=new Map();
async function get(topic,key){
 const url='https://www.genrank.com/api/v2/questions/'+questions[topic][0]+'/history?language=ko&weeks=2';
 const res=await fetch(url,{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(6800)});
 if(!res.ok||res.headers.get('X-GenRank-Stale'))throw Error(res.status===429?'quota':'network');
 return extract(await res.json(),topic);
}
let generation=0;
module.exports=async(req,res)=>{
 const send=(status,value)=>{
  res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control',status===200?'public, s-maxage=21600, stale-while-revalidate=600':'no-store');
  res.end(JSON.stringify(value));
 };
 if(req.method!=='GET')return send(405,{error:'method'});
 const value=new URL(req.url,'http://localhost').searchParams.get('topic');
 if(!/^(0|[1-9]\d?)$/.test(value)||!questions[+value])return send(400,{error:'topic'});
 const key=process.env.GENRANK_API_KEY,topic=+value;
 if(!key)return send(503,{error:'key'});
 const hit=cache.get(topic);
 if(hit?.until>Date.now())return send(hit.code,hit.data);
 const epoch=generation;
 if(!pending.has(topic))pending.set(topic,get(topic,key).then(data=>({data,code:200,until:Date.now()+21600000})).catch(e=>({
  code:e.message==='quota'?429:502,data:{error:e.message==='quota'?'quota':'network'},until:Date.now()+60000
 })).finally(()=>{if(epoch===generation)pending.delete(topic)}));
 const answer=await pending.get(topic);
 if(epoch===generation)cache.set(topic,answer);
 send(answer.code,answer.data);
};
module.exports.extract=extract;
module.exports.reset=()=>{generation++;cache.clear();pending.clear()};
