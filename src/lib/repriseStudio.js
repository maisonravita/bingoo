// L’identité de la demande ne dépend ni de la date du clic ni du nom du site.
export function auditKey(id,workspace,user){
  if(!id)return null;
  if(!workspace||!user||!(/^[a-f0-9-]{36}$/i.test(id)))throw Error("Contexte du rapport indisponible");
  return ["bingoo-refonte",workspace,user,id].join(":");
}
export function slot(name,key){
  return key?key+":"+name:name;
}
export function ownsKey(key,workspace,user){
  return !key||!!(workspace&&user&&typeof key==="string"&&key.startsWith("bingoo-refonte:"+workspace+":"+user+":")&&/^[a-f0-9-]{36}$/i.test(key.split(":").at(-1)));
}
export function storeIdea(storage,idea,key){
  let next=idea;
  if(key){
    const own=storage.getItem(slot("bingoo-idee",key));
    let old=null;
    try{old=JSON.parse(own??storage.getItem("bingoo-idee")??"null");}catch{ /* ancienne entrée illisible */ }
    const same=old?.auditKey===key&&old.texte===idea.texte&&old.type===idea.type;
    // Un second onglet ne doit pas réécrire un brouillon identique pendant la génération.
    if(same&&own!==null)return old;
    next=same?old:{...idea,auditKey:key};
  }
  storage.setItem(slot("bingoo-idee",key),JSON.stringify(next));
  return next;
}
export function matchesIdea(idea,expected,workspace,user){
  if(!idea?.auditKey)return !expected;
  return ownsKey(idea.auditKey,workspace,user)&&(!expected||expected===idea.auditKey);
}
// La construction automatique est facultative. En cas de doute, garder l’aperçu manuel.
export function firstLaunch(storage,key){
  if(!key)return true;
  try{
    if(storage.getItem(key))return false;
    storage.setItem(key,"1");
    return true;
  }catch{return false;}
}
const previews=new Map();
export function previewOnce(key,request){
  if(!key)return request();
  if(!previews.has(key))previews.set(key,Promise.resolve().then(request).finally(()=>previews.delete(key)));
  return previews.get(key);
}

// Garder le verrou jusqu’au tour suivant pour laisser le navigateur propager
// les écritures localStorage avant la lecture dans l’autre onglet.
function underLock(key,run){
  return navigator.locks.request(key,async()=>{
    const result=await run();
    await new Promise(resolve=>setTimeout(resolve,0));
    return result;
  });
}
export async function launchOnce(storage,key,launch){
  const run=()=>firstLaunch(storage,key)?launch():false;
  if(!key)return launch();
  if(!globalThis.navigator?.locks)return run();
  return underLock(key,run);
}
export function sharedPreview(storage,idea,rep,request){
  if(!idea.auditKey)return request();
  const id=JSON.stringify([idea.auditKey,idea.texte,rep,idea.modele_site]);
  const run=async()=>{
    const k=slot("bingoo-idee",idea.auditKey);
    const current=JSON.parse(storage.getItem(k)||"null");
    if(current?.auditKey!==idea.auditKey||current.texte!==idea.texte)throw Error("Rouvre le rapport dans Mingoo.");
    if(current.apercu?.nom)return {apercu:current.apercu,proches:current.proches??[]};
    const result=await request();
    if(result.apercu){
      const latest=JSON.parse(storage.getItem(k)||"null");
      if(latest?.auditKey!==idea.auditKey||latest.texte!==idea.texte)throw Error("Le brief a changé. Rouvre le rapport.");
      storage.setItem(k,JSON.stringify({...latest,apercu:result.apercu,proches:result.proches,reponses:rep}));
    }
    return result;
  };
  return previewOnce(id,()=>globalThis.navigator?.locks?underLock(idea.auditKey+":preview",run):run());
}

// La redirection de paiement ne transporte pas l’état React Router.
// Ne conserver que la référence du rapport dans cet onglet.
const returnKey="bingoo-retour-refonte";
export function rememberReturn(storage,key){
  if(key)storage.setItem(returnKey,key);
  else storage.removeItem(returnKey);
}
export function returnReport(location,storage){
  if(location.state&&Object.hasOwn(location.state,"auditKey"))return location.state.auditKey;
  if(!["ok","annule"].includes(new URLSearchParams(location.search).get("paiement")))return null;
  try{return storage.getItem(returnKey);}catch{return null;}
}

// Garder l’identifiant dès l’accusé de réception, avant le premier sondage.
export function resumeJob(storage,key,workspace,text){
  if(!key)return null;
  const job=JSON.parse(storage.getItem(slot("bingoo-chantier",key))||"null");
  if(job?.ws!==workspace||job.ideeTexte!==text||!job.idee)return null;
  return job.projet?.id||job.preparationId?job:null;
}
export async function prepareOnce(storage,key,workspace,text,request){
  if(!key)return request();
  const run=async()=>{
    const k=slot("bingoo-chantier",key);
    const previous=resumeJob(storage,key,workspace,text);
    if(previous)return {id:previous.projet?.id||previous.preparationId};
    const read=()=>{
      const job=JSON.parse(storage.getItem(k)||"null");
      if(!job?.idee||job.ws!==workspace||job.ideeTexte!==text)throw Error("La demande a changé. Reprends le projet depuis Mingoo.");
      return job;
    };
    read();
    const result=await request();
    if(result?.direct&&result.app_id)return result;
    if(!result?.id)throw Error("Aucun identifiant de projet reçu. Vérifie tes projets avant de relancer.");
    storage.setItem(k,JSON.stringify({...read(),preparationId:result.id}));
    return result;
  };
  return previewOnce("prepare:"+key,()=>globalThis.navigator?.locks?underLock(key+":prepare",run):run());
}
