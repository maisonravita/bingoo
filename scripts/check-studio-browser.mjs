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
