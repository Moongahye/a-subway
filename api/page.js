'use strict';
const {render}=require('../render');
const edition=require('../dist/edition.json');
module.exports=(req,res)=>{
 const url=new URL(req.url,'https://imisatda.vercel.app');
 const pathname=url.pathname.startsWith('/api/page')?url.searchParams.get('path'):url.pathname;
 const html=pathname&&pathname.startsWith('/')&&render(edition,pathname,url.search);
 res.setHeader('Content-Type','text/html; charset=utf-8');
 if(!html){res.statusCode=404;return res.end('<html lang="ko"><meta charset="utf-8"><h1>등록되지 않은 경로예요.</h1><a href="/">이미샀다로 돌아가기</a></html>')}
 res.setHeader('Cache-Control','public, max-age=0, s-maxage=3600');
 return res.end(html);
};