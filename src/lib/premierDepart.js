export function publicSite(value){
  const raw=value.trim();
  if(!raw||/[\s\\?#@]/.test(raw)||raw.startsWith("/")||/^(?!https?:)[a-z]+:/i.test(raw))return "";
  try{
    const u=new URL(/^https?:\/\//i.test(raw)?raw:"https://"+raw);
    if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port||!/^([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/i.test(u.hostname)||/\.(local|internal|localhost)$/i.test(u.hostname))return "";
    return u.href;
  }catch{return ""}
}
export function startPlan(mode,value){
  if(mode==="skip")return {text:""};
  if(mode==="site"){
    const url=publicSite(value);
    if(!url)return null;
    return {objectif:"diriger",text:"Analyse mon site "+url+" et propose trois améliorations prioritaires. Précise ce que tu as pu vérifier."};
  }
  if(!["idee","inspiration"].includes(mode)||value.trim().length<5||value.length>1500)return null;
  return {objectif:mode==="idee"?"creer":"idee",text:value.trim()};
}
export function firstText(state,ws,user){
  const d=state?.premier;
  return d&&ws&&user&&d.ws===ws&&d.user===user&&typeof d.text==="string"?d.text:"";
}