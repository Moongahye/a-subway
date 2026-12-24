'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const recommendations=require('./api/recommendations');
const search=require('./api/search');
const keyFile=path.join(__dirname,'.env.local');
const supplied=!!process.env.GENRANK_API_KEY;
if(!supplied&&fs.existsSync(keyFile))process.loadEnvFile(keyFile);
const port=Number(process.env.PORT||43457),host='127.0.0.1:'+port;
const token=crypto.randomBytes(32).toString('hex');
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
const app=http.createServer(async(req,res)=>{
 try{
  if(req.headers.host!==host)return json(res,403,{});
  const url=new URL(req.url,'http://'+host);
  if(req.headers.origin&&req.headers.origin!=='http://'+host)return json(res,403,{});
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; object-src 'none'; base-uri 'none'");
  if(url.pathname==='/api/trend')return await require('./api/trend')(req,res);
  if(/^\/(school|task|app|check)\//.test(url.pathname))return require('./api/page')(req,res);
  if(url.pathname==='/api/search')return await search(req,res);
  if(url.pathname==='/api/recommendations')return await recommendations(req,res);
  if(url.pathname==='/local/settings'){
   if(req.method==='GET')return json(res,200,{token,locked:supplied,hasKey:!!process.env.GENRANK_API_KEY});
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-config-token']!==token||req.headers['content-type']!=='application/json'||supplied)return json(res,403,{});
   let body='';for await(const part of req){body+=part;if(body.length>1500)return json(res,413,{})}
   const {key,remove}=JSON.parse(body);
   const prior=fs.existsSync(keyFile)?fs.readFileSync(keyFile,'utf8'):'';
   if(prior.trim()&&!/^GENRANK_API_KEY=[a-zA-Z0-9_.-]*$/.test(prior.trim()))return json(res,409,{error:'manual'});
   if(remove===true){
    if(fs.existsSync(keyFile))fs.unlinkSync(keyFile);
    delete process.env.GENRANK_API_KEY;
   }else{
    if(typeof key!=='string'||!/^grk_[a-zA-Z0-9_.-]{6,512}$/.test(key))return json(res,400,{error:'format'});
    fs.writeFileSync(keyFile,'GENRANK_API_KEY='+key+'\n',{mode:0o600});
    process.env.GENRANK_API_KEY=key;
   }
   recommendations.reset();search.reset();require('./api/trend').reset();return json(res,200,{saved:!!process.env.GENRANK_API_KEY})
  }
  const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
  const files={'campuses.js':'text/javascript','licenses.js':'text/javascript','guide.js':'text/javascript','share.png':'image/png','robots.txt':'text/plain','sitemap.xml':'application/xml','index.html':'text/html','style.css':'text/css','app.js':'text/javascript','catalog.js':'text/javascript','schools.js':'text/javascript','benefits.js':'text/javascript','data.js':'text/javascript','hero.svg':'image/svg+xml','icon.svg':'image/svg+xml'};
  if(req.method!=='GET'||!Object.hasOwn(files,file))return json(res,404,{});
  res.writeHead(200,{'Content-Type':files[file]+'; charset=utf-8','Cache-Control':'no-cache'});
  res.end(fs.readFileSync(path.join(__dirname,'dist',file)));
 }catch{if(!res.headersSent)json(res,500,{error:'failed'});else res.end()}
});
if(require.main===module)app.listen(port,'127.0.0.1',()=>{
 console.log('IMISATDA  http://'+host+'   (Ctrl+C to stop)');
 if(process.argv.includes('--open')&&process.platform==='win32')require('node:child_process').execFile('explorer.exe',['http://'+host],{windowsHide:true},()=>{});
});
module.exports=app;