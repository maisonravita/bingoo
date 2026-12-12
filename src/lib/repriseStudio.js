// L’identité de la demande ne dépend ni de la date du clic ni du nom du site.
export function auditKey(id,workspace,user){
  if(!id)return null;
  if(!workspace||!user||!(/^[a-f0-9-]{36}$/i.test(id)))throw Error("Contexte du rapport indisponible");
  return ["bingoo-refonte",workspace,user,id].join(":");
}
export function storeIdea(storage,idea,key){
  let next=idea;
  if(key){
    const old=JSON.parse(storage.getItem("bingoo-idee")||"null");
    next=old?.auditKey===key&&old.texte===idea.texte&&old.type===idea.type?old:{...idea,auditKey:key};
  }
  storage.setItem("bingoo-idee",JSON.stringify(next));
  return next;
}
export function matchesIdea(idea,expected,workspace,user){
  if(!idea?.auditKey)return !expected;
  return !!workspace&&!!user&&(!expected||expected===idea.auditKey)&&idea.auditKey.startsWith("bingoo-refonte:"+workspace+":"+user+":");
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
