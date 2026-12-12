import React from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import {Chantier} from "../src/pages/Revelation.jsx";
import {memoryTurn} from "../supabase/functions/_shared/mingoo-chat-memory.ts";
import {studioDecisions} from "../supabase/functions/_shared/mingoo-studio-plan.ts";
import {executer} from "../supabase/functions/_shared/atelier-commandes.ts";

const app={id:"fixture",slug:"fixture",version:1,statut:"pret",spec:{nom:"Café test",type:"site",couleur:"#111111",site:{},ecrans:[{titre:"Accueil",slug:"accueil",sections:[{html:"<p>Café test</p>"}]}]}};
const notes=new Map();
const store={find:async k=>notes.get(k),list:async()=>[...notes.values()],save:async(topic,content)=>{notes.set(topic,{topic,content,revision:String(Date.now())});return true;}};
const check=(v,m)=>{if(!v)throw Error(m)};
let attempts=0,accepted=0;
window.fixtureCall=async(name,b)=>{
  if(name==="a/chat"){
    check(b.workspace_id==="demo" && b.project_key===app.id && b.memory_only,"scope");
    return {reply:await memoryTurn(b.messages[0].text,store)};
  }
  if(name==="r/saas-app-plan")return studioDecisions(b.demande,"plan",store.list);
  if(name==="r/saas-app-modifier"){
    attempts++;
    const plan=await studioDecisions(b.demande,"build",store.list);
    check(plan && b.app_id===app.id && b.workspace_id==="demo","invalid plan");
    // Simulate only the provider translating the validated step into a Studio operation.
    const couleur=plan.etapes[0].match(/#[a-f0-9]{6}/i)[0];
    app.spec=executer(app.spec,[{op:"reglage",couleur,ancien:app.spec.couleur}]).spec;
    accepted++;
    return {};
  }
  return {};
};
const sleep=()=>new Promise(resolve=>setTimeout(resolve,50));
async function until(test,label){
  for(let i=0;i<100;i++){if(test())return;await sleep()}
  throw Error(label+" "+document.body.innerText.slice(-650));
}
const button=()=>Array.from(document.querySelectorAll("button")).find(el=>el.textContent.trim()==="Construire ce plan"&&!el.disabled);
async function send(text){
  const field=document.querySelector("textarea[placeholder*='Mingoo']");
  check(field,"missing input");
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(field,text);
  field.dispatchEvent(new Event("input",{bubbles:true}));
  await sleep();
  field.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));
  await sleep();
}
async function run(){
  let mic, spoken, cancelled=0;
  Object.defineProperty(window,"SpeechRecognition",{configurable:true,value:class {
    start(){mic=this;}
    stop(){this.onend();}
    abort(){this.onend();}
  }});
  Object.defineProperty(window,"speechSynthesis",{configurable:true,value:{speak:s=>{spoken=s},cancel:()=>{cancelled++}}});
  Object.defineProperty(window,"SpeechSynthesisUtterance",{configurable:true,value:class {constructor(t){this.text=t}}});
  const press=async label=>{
    const locate=()=>Array.from(document.querySelectorAll("button")).find(el=>el.textContent.trim()===label);
    await until(locate,label);
    locate().click();
    await sleep();
  };
  createRoot(document.querySelector("#root")).render(<MemoryRouter><Chantier ws={{id:"demo",name:"Test"}} nav={()=>{}} init={{app,projet:{id:"project",nom:"Café test"}}} atelier /></MemoryRouter>);
  await until(()=>document.querySelector("textarea[placeholder*='Mingoo']"),"mount");
  await press("Dicter");
  check(!mic,"premature microphone");
  await press("Démarrer le micro");
  mic.onerror({error:"not-allowed"});
  await until(()=>document.body.innerText.includes("Micro refusé"),"denied microphone");
  await press("Dicter");
  await press("Démarrer le micro");
  const sentence="Je confirme la couleur : #225588";
  mic.onresult({results:[Object.assign([{transcript:sentence}],{isFinal:true})]});
  await press("Arrêter le micro");
  await press("Ajouter au message");
  const input=document.querySelector("textarea[placeholder*='Mingoo']");
  check(!notes.size && input.value===sentence,"voice must wait for review");
  input.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));
  await until(()=>notes.size===1,"confirmation");
  await press("Lire la réponse");
  check(spoken?.text.includes("Décision enregistrée"),"speech content");
  await press("Arrêter la lecture");
  check(cancelled===1,"speech cancelled");
  await send("Applique mes décisions");
  await until(button,"preview");
  check(!attempts,"early execution");
  await send("Je remplace la couleur : #225588 par #116644");
  await until(()=>notes.get("couleur")?.content==="#116644"&&button(),"replace");
  await send("Mes décisions");
  await until(()=>document.body.innerText.includes("couleur — #116644")&&button(),"recall");
  button().click();
  await until(()=>document.body.innerText.includes("Les décisions ont changé"),"stale");
  check(attempts===1&&!accepted&&app.spec.couleur==="#111111","stale write");
  await send("Maintenant, construis tout ce qu’on vient de décider.");
  await until(button,"new plan");
  button().click();
  await until(()=>accepted===1,"accept");
  check(attempts===2&&app.spec.couleur==="#116644","output");
  document.body.textContent="STUDIO_MEMORY_OK";
}
run().catch(e=>{document.body.textContent="TEST_ERROR "+e.stack});
