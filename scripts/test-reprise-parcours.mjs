import {chromium} from "playwright";
import {build} from "esbuild";
import {createServer} from "node:http";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const bundle=await build({entryPoints:["scripts/reprise-parcours.jsx"],bundle:true,jsx:"automatic",write:false,
 loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},
 define:{"import.meta.env":"{}","process.env.NODE_ENV":'"production"'},
 plugins:[{name:"offline",setup(b){
 b.onLoad({filter:/\/lib\/ws\.jsx$/},a=>({loader:"jsx",contents:readFileSync(a.path,"utf8").replace("export const useWs = () => useContext(Ctx);","export const useWs = () => window.testWs;")}));
 b.onLoad({filter:/\/ai-ctx\.ts$/},()=>({contents:"export const aiCtx={};"}));
 b.onLoad({filter:/\/lib\/supabase\.js$/},()=>({contents:`
 export const supabase={rpc:async()=>({data:null,error:null}),from(table){
   const filters={};
   const chain=new Proxy({}, {get:(_,key)=>key==="then"?resolve=>resolve(window.queryFixture(table,filters)):(k,v)=>{if(key==="eq")filters[k]=v;return chain}});
   return chain;
 },auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}};
 export const fn=(...args)=>window.fixtureCall(...args),fnAtelier=async()=>({}),quotaLeft=async()=>100;`}));
 }}]});
const server=createServer((req,res)=>{
 if(req.url==="/app.js"){res.writeHead(200,{"content-type":"text/javascript"});return res.end(bundle.outputFiles[0].contents);}
 res.end('<!doctype html><meta charset="utf-8"><div id="root"></div><script src="/app.js"></script>');
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
const browser=await chromium.launch({executablePath:process.env.CHROME});
const page=await browser.newPage();
const origin="http://127.0.0.1:"+server.address().port;
await page.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
page.setDefaultTimeout(15000);
const errors=[];
page.on("pageerror",err=>{errors.push(err.message);console.error(err.message,err.stack?.slice(0,320));});
try{
 await page.goto(origin+"/#/chat?c=test");
 await page.getByRole("button",{name:"Lancer la construction"}).click();
 await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith(":bingoo-chantier")&&JSON.parse(localStorage[k]).preparationId==="projet-test"));
 await page.evaluate(()=>sessionStorage.fail="1");
 await page.reload();
 await page.getByText("Impossible de vérifier la construction existante.",{exact:false}).first().waitFor();
 assert.equal(await page.evaluate(()=>localStorage["r/saas-construire"]),undefined);
 await page.evaluate(()=>sessionStorage.fail="0");
 await page.reload();
 await page.waitForFunction(()=>localStorage["r/saas-construire"]==="1");
 const counts=await page.evaluate(()=>["r/saas-idee-apercu","r/saas-lancer-idee","r/saas-construire"].map(k=>Number(localStorage[k])));
 assert.deepEqual(counts,[1,1,1]);
 assert.deepEqual(errors,[]);
 console.log("Mingoo > Idee > Revelation OK",counts,"deux rechargements, panne simulée");
}catch(e){console.error(page.url(),(await page.locator("body").innerText()).slice(0,450));throw e;}
finally{await browser.close();server.close();}
