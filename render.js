'use strict';
const fs=require('node:fs'),path=require('node:path'),db=require('./dist/data'),g=require('./dist/guide'),{esc}=g;
const base='https://imisatda.vercel.app';
const source=fs.readFileSync(path.join(__dirname,'template.html'),'utf8');
const schools=db.schools.filter(s=>s[2]),keys=Object.keys(db.products);
const options=(pairs,v)=>pairs.map(([key,value])=>'<option value="'+key+'"'+(v===key?' selected':'')+'>'+esc(value)+'</option>').join('');
const universities=schools.map(([s,college,href])=>'<p><a href="/school/'+s+'">'+esc(college)+'</a> · '+Object.keys(db.offers[s]).map(id=>'<a href="'+g.pathFor(s,'now',id)+'">'+esc(db.products[id][0])+'</a>').join(' · ')+' '+g.url(href,'공식 안내 ↗')+'</p>').join('');
const appLink=id=>'<a href="/app/'+encodeURIComponent(id)+'">'+esc(db.products[id][0])+'</a>';
function render(data,pathname='/',query=''){
 const params=g.route(pathname);
 if(!params)return;
 const {s='sk',st='now',id}=params;
 const q=new URLSearchParams(query).get('topic');
 const t=params.topic??(id&&q!==null&&/^\d+$/.test(q)&&db.questions[+q]?+q:id?null:2);
 const a=g.analyze(data,s,st,t,id);
 const college=g.campus(s)[1],product=id?db.products[id][0]:'',task=db.questions[a.task]?.[1];
 const r=db.info(s,a.pick||'ms',st);
 const title=pathname==='/'?'이미샀다 | 결제 전 우리 학교 소프트웨어 지원 확인':
  [params.s?college+' '+g.labels[st]:'',product||task,params.s?g.states[r.status]:'대학별 이용 조건','이미샀다'].filter(Boolean).join(' · ');
 const description=college+' '+g.labels[st]+' 기준 '+r.name+' · '+g.states[r.status]+'. '+r.detail+' '+(task?'GenRank.com '+task+' 질문의 AI 답변과 함께 확인하세요.':'제작사 안내와 학교 공지를 비교하세요.');
 const records=(id?[id,...a.others.slice(0,3)]:[...new Set([a.pick,...a.groups.yes,...a.groups.ask,...a.groups.lab,...a.others,...a.ids])].filter(Boolean).slice(0,8)).map(k=>{
   const info=db.info(s,k,st),act=g.next(s,st,k);
   return '<article class="card"><div><h3><a href="'+g.pathFor(s,st,k,a.task)+'">'+esc(info.name)+'</a></h3><p>'+g.states[info.status]+' · '+esc(info.title)+'</p></div><div>'+
   (a.freq.has(k)?g.url(g.source(a.task),'GenRank.com · '+a.freq.get(k).length+'/'+a.rows.length+'곳 언급 · '+data.week+' 시작 주'):'')+'</div>'+g.url(act.href,act.label+' ↗','btn sub')+'</article>';
 }).join('');
 const directory='<p>'+db.questions.map(([slug,label])=>'<a href="/task/'+slug+'">'+esc(label)+'</a>').join(' · ')+'</p><p>'+keys.filter(k=>a.freq.has(k)||k===id||g.known(s,k)).map(appLink).join(' · ')+'</p>';
 const slots={title:esc(title),description:esc(description),canonical:esc(base+pathname),college:esc(college),query:esc(product),
  statuses:options(Object.entries(g.labels),st),topics:options(db.questions.map((row,i)=>[i,row[1]]),a.task??2),
  hint:params.s?'선택한 학교 · '+esc(college):'예시 학교 · 내 학교를 선택해 보세요',
  proof:g.proof(a,data,!!id),trend:g.trend(a,data,data.trend),heading:esc((task||college)+' · 지원 조건 비교'),week:esc(data.week),
  records,universities,directory,edition:JSON.stringify(data).replaceAll('<','\\u003c')};
 return source.replace(/\{\{(\w+)\}\}/g,(_,key)=>slots[key]);
}
function sitemap(){
 const paths=['/',...schools.flatMap(([s])=>['/school/'+s,...Object.keys(db.offers[s]).flatMap(id=>Object.keys(g.labels).map(st=>g.pathFor(s,st,id)))]),
  ...db.questions.map(q=>'/task/'+q[0]),...keys.map(k=>'/app/'+encodeURIComponent(k))];
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+paths.map(p=>'<url><loc>'+base+p+'</loc></url>').join('\n')+'\n</urlset>\n';
}
module.exports={render,sitemap};
