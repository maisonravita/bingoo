import {chromium} from "playwright";
import {createServer} from "node:http";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const js=readFileSync("src/lib/repriseStudio.js");
const server=createServer((req,res)=>{
 if(req.url==="/reprise.js"){res.writeHead(200,{"content-type":"text/javascript"});return res.end(js);}
 res.end("<!doctype html><body>Studio</body>");
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const browser=await chromium.launch({executablePath:process.env.CHROME});
try{
 const ctx=await browser.newContext();
 const pages=await Promise.all([ctx.newPage(),ctx.newPage()]);
 let previews=0,launches=0;
 await ctx.exposeFunction("countPreview",()=>++previews);
 await ctx.exposeFunction("countLaunch",()=>++launches);
 await Promise.all(pages.map(async(page,i)=>{
   await page.goto("http://127.0.0.1:"+server.address().port);
   await page.evaluate(async i=>{
     const h=window.h=await import("/reprise.js");
     window.key=h.auditKey("00000000-0000-4000-a000-00000000000"+i,"ws","u");
     h.rememberReturn(sessionStorage,key);
     window.draft=h.storeIdea(localStorage,{texte:"Projet "+i,type:"site"},key);
     localStorage.setItem(h.slot("bingoo-chantier",key),"chantier "+i);
   },i);
 }));
 await Promise.all(pages.map((page,i)=>page.evaluate(async i=>{
   await h.sharedPreview(localStorage,draft,[],async()=>{
     await new Promise(ok=>setTimeout(ok,100-i*70));
     return {apercu:{nom:"Aperçu "+i}};
   });
 },i)));
 for(const [i,page] of pages.entries()){
   assert.equal(await page.evaluate(()=>h.returnReport({search:"?paiement=ok"},sessionStorage)===key&&h.returnReport({search:"?paiement=annule"},sessionStorage)===key&&!h.returnReport({search:""},sessionStorage)),true);
   assert.deepEqual(await page.evaluate(()=>[JSON.parse(localStorage.getItem(h.slot("bingoo-idee",key))).apercu.nom,
     localStorage.getItem(h.slot("bingoo-chantier",key)),h.ownsKey(key,"ws","autre"),localStorage.getItem("bingoo-idee")]),["Aperçu "+i,"chantier "+i,false,null]);
 }
 for(let round=1;round<=5;round++){
 await Promise.all(pages.map(page=>page.evaluate(async round=>{
   const k=h.auditKey("00000000-0000-4000-a000-00000000000"+(round+2),"ws","u");
   const shared=h.storeIdea(localStorage,{texte:"identique",type:"site"},k);
   await h.sharedPreview(localStorage,shared,[],async()=>{await countPreview();await new Promise(ok=>setTimeout(ok,100));return {apercu:{nom:"Unique"}}});
   await h.launchOnce(localStorage,k,()=>countLaunch());
 },round)));
 assert.equal(previews,round,"un aperçu par brief au tour "+round);
 assert.equal(launches,round,"un lancement par brief au tour "+round);
 }
 console.log("Chrome 2 onglets OK : 2 rapports isolés, 5 rapports partagés =",previews,"aperçu et",launches,"lancement");
}finally{await browser.close();server.close();}
