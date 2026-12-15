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
const {demoContent,demoReady}=await import("data:text/javascript;base64,"+Buffer.from(generated.outputFiles[0].contents).toString("base64"));
for(const [width,height,name] of [[320,568,"Atelier"+"x".repeat(90)],[390,740,"Crousty One"],[834,900,"Atelier de Lyon"],[1440,900,"Crousty One"]]){
const demo=demoContent({name,activity:"Restauration",city:"Paris"}).html;
if(!demoReady(demo)||demoReady(demo.replace('id="parcours"','id="absent"'))||demoReady(demo.replace('</body>','<form></form></body>')))throw Error("Contrôle HTML");
if(!demo.includes("script") && demo.includes("default-src 'none'")){
  const probe=`<script>
    const button=document.querySelector("a");
    const box=button.getBoundingClientRect();
    const readable=[...document.querySelectorAll("header span,small,p,summary,a,footer")].every(e=>parseFloat(getComputedStyle(e).fontSize)>=14);
    const targets=[...document.querySelectorAll("summary,a")].every(e=>e.getBoundingClientRect().height>=44);
    const topOK=box.top>=0 && box.bottom<=innerHeight;
    button.click();
    document.querySelectorAll("summary")[1].click();
    if(location.hash==="#parcours" && document.querySelectorAll("details[open]").length===2 &&
      document.documentElement.scrollWidth<=innerWidth && readable && targets && topOK){
      document.querySelector('a[href="#debut"]').click();
      if(location.hash==="#debut")parent.postMessage("DEMO_OK:"+innerWidth,"*");
    }
  </script>`;
  writeFileSync(join(dir,"demo.html"),demo.replace("default-src 'none';","default-src 'none'; script-src 'unsafe-inline';").replace("</body>",probe+"</body>"));
  writeFileSync(join(dir,"frame.html"),'<script>onmessage=e=>document.body.dataset.result=e.data</script><iframe width="'+width+'" height="'+height+'" src="demo.html"></iframe>');
    const doc=execFileSync("google-chrome",["--headless","--disable-gpu","--disable-background-networking","--window-size=1600,1100","--virtual-time-budget=1500","--user-data-dir="+join(dir,"profile"),"--dump-dom","file://"+join(dir,"frame.html")],{encoding:"utf8",timeout:30000});
    if(!doc.includes('data-result="DEMO_OK:'+width+'"'))throw Error("Demo "+width);
    console.log("Demo Chrome OK",width);
}else throw Error("Démo autonome attendue");

}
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

const handoff=await build({entryPoints:["src/lib/repriseStudio.js"],bundle:true,format:"iife",globalName:"Handoff",write:false});
writeFileSync(join(dir,"reprise.js"),handoff.outputFiles[0].contents);
writeFileSync(join(dir,"reprise.html"),`<!doctype html><body><script src="reprise.js"></script><script>
(async()=>{
 const {auditKey,slot,storeIdea,matchesIdea,firstLaunch,previewOnce}=Handoff;
 const key=auditKey("00000000-0000-4000-a000-000000000001","w","u");
 const other=auditKey("00000000-0000-4000-a000-000000000002","w","u");
 const idea={type:"site",texte:"ancre et libellé",at:1};
 storeIdea(localStorage,idea,key);
 const saved=JSON.parse(localStorage.getItem(slot("bingoo-idee",key)));
 saved.apercu={nom:"Brouillon modifié"};
 localStorage.setItem(slot("bingoo-idee",key),JSON.stringify(saved));
 const again=storeIdea(localStorage,{...idea,at:2},key);
 let calls=0;
 const request=async()=>++calls;
 const pair=await Promise.all([previewOnce(key,request),previewOnce(key,request)]);
 if(calls!==1||pair[1]!==1||again.at!==1||again.apercu.nom!=="Brouillon modifié")throw Error("reprise");
 if(!matchesIdea(again,key,"w","u")||matchesIdea(again,other,"w","u")||matchesIdea(again,key,"w","autre")||matchesIdea(again,key,"autre","u"))throw Error("scope");
 if(!firstLaunch(localStorage,key)||firstLaunch(localStorage,key)||!firstLaunch(localStorage,other))throw Error("doublon");
 if(storeIdea(localStorage,idea,other).apercu)throw Error("ancien aperçu");
 document.body.textContent="REPRISE_OK";
})().catch(e=>document.body.textContent=e.message);
</script></body>`);
const resumed=execFileSync("google-chrome",["--headless","--disable-gpu","--disable-background-networking","--user-data-dir="+join(dir,"profile"),"--dump-dom","file://"+join(dir,"reprise.html")],{encoding:"utf8",timeout:30000});
if(!resumed.includes("<body>REPRISE_OK</body>"))throw Error(resumed.slice(-300));
console.log("Reprise Chrome OK : aperçu conservé, double clic mutualisé, accès isolé");

// Exercise the same template conversion used by the Studio before saving the site.
const bundleSite=await build({entryPoints:["supabase/functions/_shared/site-depuis-modele.ts"],bundle:true,format:"esm",write:false});
const {specDepuisModele}=await import("data:text/javascript;base64,"+Buffer.from(bundleSite.outputFiles[0].contents).toString("base64"));
const formSection='<section id="message"><div data-bingoo="contact"></div></section>';
function convertSite(action,contact=formSection){
  const sections=[{id:"hero",html:'<section id="hero"><h1>Mon projet</h1>'+action+'</section>'},{id:"message",html:contact}];
  const model={nom:"Exemple",site:{page:{sections}}};
  return specDepuisModele(model,{id:"fixture"},{nom:"Atelier"},new Map()).site.page.sections.map(s=>s.html).join("");
}
const inherited='<a class="cta" href="mailto:test@example.invalid"><span>test@example.invalid</span></a>';
const phone="<a href='tel:+33000000000'>Appeler</a>";
const clean=convertSite(inherited+phone);
if(/example.invalid|33000000000|mailto:|tel:/i.test(clean))throw Error("Coordonnées héritées du modèle");
if(/href=/i.test(convertSite(inherited+phone,"")))throw Error("Lien sans destination");
if(convertSite('<a href="#message">Écrire</a>').match(/href="#message"/g)?.length!==1)throw Error("Contact en double");
if(convertSite("",formSection+formSection).includes('href="#message"'))throw Error("Destination ambiguë");
for(const [width,html] of [[320,convertSite("")],[390,clean],[834,convertSite(phone)],[1440,convertSite(inherited)]]){
  const check=`<script>
    const a=document.querySelector('a[href="#message"]');
    if(a && a.getBoundingClientRect().height>=44 && parseFloat(getComputedStyle(a).fontSize)>=16 &&
       document.documentElement.scrollWidth<=innerWidth){
      a.click();
      if(document.querySelector(':target [data-bingoo="contact"]'))parent.postMessage('CONTACT:'+innerWidth,'*');
    }
  </script>`;
  writeFileSync(join(dir,"site.html"),'<!doctype html><meta charset="utf-8">'+html+check);
  writeFileSync(join(dir,"contact.html"),'<script>onmessage=e=>document.body.dataset.result=e.data</script><iframe width="'+width+'" height="700" src="site.html"></iframe>');
  const doc=execFileSync("google-chrome",["--headless","--disable-gpu","--disable-background-networking","--virtual-time-budget=1200","--window-size=1600,900","--user-data-dir="+join(dir,"profile"),"--dump-dom","file://"+join(dir,"contact.html")],{encoding:"utf8",timeout:30000});
  if(!doc.includes('data-result="CONTACT:'+width+'"'))throw Error("Contact Studio "+width);
  console.log("Contact Studio Chrome OK",width);
}
