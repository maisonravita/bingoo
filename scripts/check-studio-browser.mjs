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
