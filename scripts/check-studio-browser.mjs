import {build} from "esbuild";
import {mkdtempSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {execFileSync} from "node:child_process";

const dir=mkdtempSync(join(tmpdir(),"studio-check-"));
await build({entryPoints:["scripts/studio-memory-browser.jsx"],outfile:join(dir,"test.js"),bundle:true,jsx:"automatic",
  loader:{".png":"dataurl",".svg":"dataurl",".webp":"dataurl",".jpg":"dataurl"},
  banner:{js:`window.onerror=(msg)=>{document.body.dataset.error=msg}`},
  define:{"import.meta.env":"{}","process.env.NODE_ENV":'"production"'},
  plugins:[{name:"offline",setup(b){
    b.onLoad({filter:/\/ai-ctx\.ts$/},()=>({contents:"export const aiCtx={};"}));
    b.onLoad({filter:/\/lib\/supabase\.js$/},()=>({contents:`
      const q=new Proxy({}, {get:(_,key)=>key==="then"?(resolve)=>resolve({data:null}):()=>q});
      export const supabase=q, fn=(...args)=>window.fixtureCall(...args),fnAtelier=async()=>({}),quotaLeft=async()=>100;`}));
  }}]});
writeFileSync(join(dir,"index.html"),`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; connect-src 'none'; style-src 'unsafe-inline'"><div id="root"></div><script src="test.js"></script>`);
const html=execFileSync("google-chrome",["--headless","--disable-gpu","--disable-background-networking","--window-size=1600,1000","--user-data-dir="+join(dir,"profile"),"--virtual-time-budget=30000","--dump-dom","file://"+join(dir,"index.html")],{encoding:"utf8",timeout:60000,maxBuffer:16000000});
if(!html.includes("<body>STUDIO_MEMORY_OK</body>"))throw Error(html.slice(0,480)+" ... "+html.slice(-1000));
console.log("Studio memory OK");

const generated=await build({entryPoints:["supabase/functions/_shared/mingoo-demo.ts"],bundle:true,format:"esm",write:false});
const {demoContent}=await import("data:text/javascript;base64,"+Buffer.from(generated.outputFiles[0].contents).toString("base64"));
const demo=demoContent({name:"Crousty One",activity:"Restauration",city:"Paris"}).html;
if(!demo.includes("script") && demo.includes("default-src 'none'")){
  const probe=`<script>
    document.querySelector("a").click();
    document.querySelectorAll("summary")[1].click();
    if(location.hash==="#parcours" && document.querySelectorAll("details[open]").length===2 &&
      document.documentElement.scrollWidth<=innerWidth)document.body.dataset.result="DEMO_OK";
  </script>`;
  writeFileSync(join(dir,"demo.html"),demo.replace("default-src 'none';","default-src 'none'; script-src 'unsafe-inline';").replace("</body>",probe+"</body>"));
  for(const width of [390,834,1440]){
    const doc=execFileSync("google-chrome",["--headless","--disable-gpu","--disable-background-networking","--window-size="+width+",900","--user-data-dir="+join(dir,"profile"),"--dump-dom","file://"+join(dir,"demo.html")],{encoding:"utf8",timeout:30000});
    if(!doc.includes('data-result="DEMO_OK"'))throw Error("Demo "+width);
    console.log("Demo Chrome OK",width);
  }
}else throw Error("Démo autonome attendue");

const {mesuresParcours}=await import("./mesures-parcours.mjs");
const avant='<div style="width:700px"><input><a href="#offre">Offre</a></div>';
const apres='<div id="offre" style="max-width:100%"><label>Nom<input></label><a href="#offre">Offre</a></div>';
for(const width of [390,1366]){
  const frame='<iframe style="border:0;width:'+width+'px;height:720px"></iframe>';
  const probe='<script>const doc=document.querySelector("iframe").contentDocument;const lire=()=>{const document=doc,getComputedStyle=doc.defaultView.getComputedStyle.bind(doc.defaultView);return ('+mesuresParcours.toString()+')()};doc.body.innerHTML='+JSON.stringify(avant)+';const a=lire();doc.body.innerHTML='+JSON.stringify(apres)+';const b=lire();document.body.textContent=JSON.stringify([a,b]);</script>';
  writeFileSync(join(dir,"corrections.html"),"<!doctype html><meta charset=utf-8>"+frame+probe);
  const dom=execFileSync("google-chrome",["--headless","--disable-gpu","--disable-background-networking","--window-size=1440,900","--user-data-dir="+join(dir,"profile"),"--dump-dom","file://"+join(dir,"corrections.html")],{encoding:"utf8",timeout:30000});
  const [a,b]=JSON.parse(dom.match(/<body>(.+)<\/body>/)[1]);
  if(a.sans_nom!==1||a.absentes!==1||(a.debordement_px>0)!==(width===390)||b.sans_nom||b.absentes||b.debordement_px||b.champs!==1||b.ancres!==1)throw Error(JSON.stringify([a,b]));
  console.log("Studio corrections OK",width,JSON.stringify([a,b]));
}
