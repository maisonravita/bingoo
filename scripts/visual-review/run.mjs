import {chromium} from "playwright-core";
import {get} from "node:https";
import {resolve4} from "node:dns/promises";
import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";

function measure(){
  const visible=e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility==="visible";
  const controls=[...document.querySelectorAll("button,a[href],input,select,textarea,summary")].filter(visible);
  const fields=[...document.querySelectorAll("textarea,select,input:not([type=hidden],[type=submit],[type=button],[type=image],[type=reset])")].filter(visible);
  const unlabeled=fields.filter(e=>!e.labels?.length&&!e.getAttribute("aria-label")?.trim()&&!e.getAttribute("aria-labelledby")?.split(/\s+/).some(id=>document.getElementById(id)?.textContent?.trim())&&!e.title).length;
  const anchors=[...document.querySelectorAll('a[href^="#"]')].filter(e=>visible(e)&&/^#[\w.-]+$/.test(e.getAttribute("href")));
  const missing=anchors.filter(e=>!document.getElementById(e.hash.slice(1))&&!document.getElementsByName(e.hash.slice(1)).length).length;
  const small=controls.filter(e=>{const r=e.getBoundingClientRect();return r.width<24&&r.height<24;}).length;
  const words=document.body.innerText.trim();
  const readable=Number(words.length>=60&&!/just a moment|verify you are human|access denied|vérifiez que vous êtes humain/i.test(document.title+" "+words.slice(0,200)));
  const doc=document.documentElement;
  return {readable,viewport:doc.clientWidth,overflow:Math.max(0,doc.scrollWidth-doc.clientWidth),controls:controls.length,small,fields:fields.length,unlabeled,anchors:anchors.length,missing};
}
function publicIP(ip){
  const [a,b]=ip.split(".").map(Number);
  return a>0&&a<224&&![10,127].includes(a)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&[0,168].includes(b))&&!(a===100&&b>=64&&b<=127)&&!(a===198&&[18,19].includes(b));
}
async function request(url,ip){
  return new Promise((resolve,reject)=>{
    const req=get(url,{agent:false,family:4,lookup:(_h,_o,cb)=>cb(null,ip,4),signal:AbortSignal.timeout(7000),
      headers:{"User-Agent":"BingooBot/1.0 (+https://bingoo.fr)",Accept:"*/*","Accept-Encoding":"identity"}},res=>{
      const chunks=[];let total=0;
      res.on("data",b=>{total+=b.length;if(total>8000000)res.destroy(new Error("size"));else chunks.push(b)});
      res.on("error",reject);
      res.on("end",()=>resolve({status:res.statusCode,body:Buffer.concat(chunks),contentType:res.headers["content-type"]||"",location:res.headers.location}));
    });
    req.on("error",reject);
  });
}
async function inspect(browser,origin,width,fixture){
  const ctx=await browser.newContext({viewport:{width,height:width===390?844:960},isMobile:width===390,hasTouch:width===390,serviceWorkers:"block",acceptDownloads:false,locale:"fr-FR"});
  try{
    const page=await ctx.newPage();
    let blocked=0,bytes=0,n=0,documentRead=false;
    const host=new URL(origin);
    if(host.protocol!=="https:"||host.origin!==origin||host.port||!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(host.hostname))throw Error("origin");
    const ip=fixture?null:(await resolve4(host.hostname)).find(publicIP);
    if(!ip&&!fixture)throw Error("address");
    await ctx.routeWebSocket(/.*/,socket=>socket.close());
    await ctx.route("**/*",async route=>{
      try{
        const r=route.request(),u=new URL(r.url()),doc=r.resourceType()==="document";
        if(r.method()!=="GET"||u.origin!==origin||u.username||u.password||++n>60||bytes>15000000||
          (doc?(documentRead||u.pathname!=="/"||u.search||r.frame()!==page.mainFrame()):
           !["script","stylesheet","image","font"].includes(r.resourceType())||!/[.](js|mjs|css|woff2?|ttf|svg|webp|png|jpe?g|avif|ico)$/i.test(u.pathname)))throw Error("skip");
        if(doc)documentRead=true;
        const response=fixture?{status:200,body:Buffer.from(fixture),contentType:"text/html; charset=utf-8"}:await request(u,ip);
        if(response.status!==200||doc&&!/text\/html/i.test(response.contentType))throw Error("response");
        bytes+=response.body.length;
        await route.fulfill({body:response.body,contentType:response.contentType,headers:{"Content-Security-Policy":"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'; form-action 'none'; frame-src 'none'; object-src 'none'; worker-src 'none'; base-uri 'none'"}});
      }catch{blocked++;await route.abort().catch(()=>{});}
    });
    await page.goto(origin+"/",{waitUntil:"domcontentloaded",timeout:15500});
    await page.waitForTimeout(fixture?100:2300);
    const data=await page.evaluate(measure);
    await page.keyboard.press("Tab");
    const focus=await page.evaluate(()=>Number(!!document.activeElement&&document.activeElement!==document.body));
    return {width,...data,focus,blocked};
  }finally{await ctx.close();}
}
const chrome=await chromium.launch({channel:"chrome",chromiumSandbox:true,env:{HOME:process.env.HOME,PATH:process.env.PATH,LANG:"C.UTF-8"},args:["--host-resolver-rules=MAP * ~NOTFOUND","--disable-background-networking","--disable-quic","--force-webrtc-ip-handling-policy=disable_non_proxied_udp"]});
async function check(origin,fixture){
  const out=[];
  for(const w of [390,1440])out.push(await inspect(chrome,origin,w,fixture));
  return out;
}
try{
  const fixed='<meta name="viewport" content="width=device-width"><p>Bienvenue sur la page de test de démonstration de la navigation du Studio.</p><a href="#offre">Voir notre offre</a><label>Nom<input></label><div id="offre">Offre</div>';
  const before=await check("https://example.org",fixed.replace('id="offre"','style="width:700px"').replace("<label>","").replace("</label>",""));
  const after=await check("https://example.org",fixed);
  assert.ok(before[0].overflow>0&&before[1].overflow===0&&before[0].missing===1&&before[0].unlabeled===1);
  assert.ok(after.every(x=>x.readable&&x.focus&&!x.overflow&&!x.missing&&!x.unlabeled));
  console.log("Chrome before / after",JSON.stringify([before,after]));
  if(["push","pull_request"].includes(process.env.GITHUB_EVENT_NAME)){
    try{console.log("Bingoo public",JSON.stringify(await check("https://bingoo.fr")))}catch{console.log("Bingoo public unavailable")}
  }
  if(process.env.GITHUB_EVENT_NAME!=="pull_request"){
    const dir=process.env.RUNNER_TEMP,results={};
    for(const job of JSON.parse(readFileSync(join(dir,"visual-jobs.json"),"utf8"))){
      try{results[job.id]=await check(job.origin)}catch{results[job.id]=null}
    }
    writeFileSync(join(dir,"visual-results.json"),JSON.stringify(results),{mode:0o600});
  }
}finally{await chrome.close();}
