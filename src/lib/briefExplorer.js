export function scopeFor(ws,user){
  if(!ws||!user)return null;
  return "bingoo-explorer:"+JSON.stringify([ws,user])+":";
}
export function draftKey(scope,c){
  if(!scope)throw Error("Session indisponible");
  return scope+JSON.stringify(c.domaine?["entreprise",c.domaine]:["idee",c.titre,c.source,c.q,c.lieu,c.budget]);
}
export function brief(c){
  const clean=x=>typeof x==="string"?x.replace(/\s+/g," ").trim().slice(0,320):"";
  const ref=clean(c.fait)||clean(c.titre)||clean(c.nom);
  return [clean(c.q),ref&&"Concept à adapter · "+ref,clean(c.lieu)&&"Marché visé · "+clean(c.lieu),
    c.budget!=null&&String(c.budget).trim()&&Number.isFinite(+c.budget)&&+c.budget>=0?"Budget du projet · "+Number(c.budget)+" €":"",
    "Crée une version originale avec ses propres textes et son identité. Ne reprends aucune marque ni donnée commerciale de la référence."].filter(Boolean).join("\n");
}
export function projectId(previous,kind,text,uuid){
  return previous?.kind===kind&&previous.text===text&&previous.id?previous.id:uuid();
}