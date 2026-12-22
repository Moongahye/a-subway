'use strict';
const {products}=require('../dist/data');
const {product}=require('./recommendations');
const terms=new Map(Object.entries({
 '포토샵':'Photoshop','포토숍':'Photoshop','포토샾':'Photoshop','엑셀':'Excel','파워포인트':'PowerPoint','워드':'Microsoft Word','어도비':'Adobe','일러스트레이터':'Adobe Illustrator','일러스트':'Adobe Illustrator','프리미어프로':'Adobe Premiere Pro','프리미어':'Adobe Premiere Pro','에펙':'Adobe After Effects','애프터이펙트':'Adobe After Effects','한글':'한컴오피스','한컴':'한컴오피스','오피스':'Microsoft 365','엠에스오피스':'Microsoft 365','마이크로소프트':'Microsoft 365','노션':'Notion','굿노트':'GoodNotes','지피티':'ChatGPT','제미나이':'Gemini','구글드라이브':'Google Drive','파이썬':'Python','비주얼스튜디오코드':'VS Code','팀즈':'Microsoft Teams','피그마':'Figma','캔바':'Canva','깃허브':'GitHub','코파일럿':'Copilot','클로드':'Claude','블렌더':'Blender','포토샵cc':'Photoshop','매트랩':'MATLAB','스케치업':'SketchUp','다빈치리졸브':'DaVinci Resolve','캡컷':'CapCut','ms365':'Microsoft 365','ppt':'PowerPoint'
}));
function canonical(q){
 const compact=q.toLowerCase().replace(/\s/g,'');
 if(terms.has(compact))return terms.get(compact);
 if(/[가-힣]/.test(q)){
  const match=Object.values(products).find(([title,,aliases])=>title.length>=2&&aliases.split(' ').includes(q));
  if(match)return match[0].split(' (')[0];
 }
 return q;
}
function summarize(payload,q){
 if(!Array.isArray(payload?.entities))throw Error('invalid');
 const result=[];
 for(const row of payload.entities){
  if(row.region_id!=null||typeof row.name!=='string'||typeof row.slug!=='string'||!row.slug||row.slug.length>260||row.name.length>130)continue;
  const cat=row.categories?.find(c=>/^software(?:-|$)/.test(c.key));
  const id=product(row.name);
  if(!cat&&!id)continue;
  const score=row.score_summary;
  const hits=Number.isInteger(score?.mentions_4w)?score.mentions_4w:null;
  const total=Number.isInteger(score?.trials_4w)?score.trials_4w:null;
  result.push({name:row.name,slug:row.slug,id:id||null,category:cat?.name_ko||products[id]?.[1]||'소프트웨어',hits,total});
 }
 result.sort((a,b)=>Number(b.name.toLowerCase()===q.toLowerCase())-Number(a.name.toLowerCase()===q.toLowerCase())||Number(!!b.id)-Number(!!a.id));
 return result.slice(0,5);
}
const cache=new Map(),running=new Map();
let nextAllowed=0,attempts=[],generation=0;
async function lookup(term,key){
 const r=await fetch('https://www.genrank.com/api/v2/entities/search?language=ko&limit=20&q='+encodeURIComponent(term),{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(6500)});
 if(r.status===429){nextAllowed=Date.now()+Math.min(3600,Math.max(30,Number(r.headers.get('Retry-After'))||60))*1000;throw Error('quota')}
 if(!r.ok)throw Error([401,403].includes(r.status)?'auth':'network');
 if(r.headers.get('X-GenRank-Stale'))throw Error('stale');
 return {items:summarize(await r.json(),term),checkedAt:new Date().toISOString()};
}
module.exports=async function search(req,res){
 const send=(code,payload)=>{
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control',code===200?'public, max-age=0, s-maxage=300':'no-store');
  res.statusCode=code;res.end(JSON.stringify(payload));
 };
 if(req.method!=='GET')return send(405,{error:'method'});
 if(req.headers?.['sec-fetch-site']==='cross-site')return send(403,{error:'origin'});
 const q=(new URL(req.url,'http://localhost').searchParams.get('q')||'').normalize('NFC').replace(/\s+/g,' ').trim();
 if(q.length<2||q.length>70||!/[a-zA-Z가-힣0-9]/.test(q)||/grk_|https?:|@|[\u0000-\u001f]/i.test(q))return send(400,{error:'query'});
 const key=process.env.GENRANK_API_KEY;if(!key)return send(503,{error:'key'});
 const term=canonical(q),k=term.toLowerCase(),now=Date.now(),hit=cache.get(k);
 if(hit?.expires>now)return send(200,hit.body);
 const epoch=generation;
 try{
  if(!running.has(k)){
   attempts=attempts.filter(t=>now-t<60000);
   if(nextAllowed>now||attempts.length>=8)return send(429,{error:'quota'});
   attempts.push(now);
   const request=lookup(term,key).then(body=>{
    if(epoch===generation){
     if(cache.size>=128)cache.delete(cache.keys().next().value);
     cache.set(k,{body,expires:Date.now()+300000});
    }
    return body;
   }).finally(()=>{if(epoch===generation)running.delete(k)});
   running.set(k,request);
  }
  return send(200,await running.get(k));
 }catch(e){
  const fault=['auth','quota','stale'].includes(e.message)?e.message:'network';
  return send(fault==='quota'?429:502,{error:fault});
 }
};
module.exports.reset=()=>{generation++;cache.clear();running.clear();nextAllowed=0;attempts=[]};
