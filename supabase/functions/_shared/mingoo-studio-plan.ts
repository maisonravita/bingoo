import { HttpError } from "./http.ts";

type Choice = {topic:string;content:string};
const separator = "\n\nPlan validé par le membre, à suivre :\n";
const request = /^(?:maintenant[ ,]+)?(?:construis|construis-moi|applique|réalise) (?:tout ce qu['’]on (?:vient de décider|a décidé)|(?:toutes )?(?:les|mes|nos) décisions(?: confirmées)?)[. !]*$/iu;

// Convert only bounded, typed values into steps. Never pass arbitrary notes to a builder.
function step(row:Choice) {
  const key=row.topic.trim().toLowerCase();
  const v=row.content.trim();
  if (["prix","tarif","prix du menu","tarif du menu"].includes(key) && /^\d{1,6}(?:[.,]\d{1,2})? ?€$/u.test(v))
    return "Afficher le "+key+" de "+v+" sans changer la facturation.";
  if (["couleur","couleur principale","couleur de fond"].includes(key) &&
      /^(?:#[a-f0-9]{6}|bleu|rouge|orange|vert|noir|blanc|beige|rose|violet|jaune|gris|bleu marine)$/iu.test(v))
    return "Appliquer la "+key+" « "+v+" ».";
  if (["police","typographie"].includes(key) && /^(?:Inter|Roboto|Poppins|Montserrat|Lato|Open Sans|Arial|Georgia)$/iu.test(v))
    return "Utiliser la police « "+v+" ».";
  throw new HttpError(409,"Une décision nécessite une précision. Ce plan accepte un prix en euros, une couleur ou une police prise en charge. Aucun changement lancé.");
}

export async function studioDecisions(raw:string, phase:"plan"|"build", read:()=>Promise<Choice[]>) {
  const [title,...rest]=raw.split(separator);
  if (!request.test(title.trim())) return null;
  if (phase==="build" && rest.length!==1)
    throw new HttpError(409,"Active le mode plan pour relire tes décisions avant de construire.");
  if (phase==="plan" && rest.length) throw new HttpError(400,"Demande un nouveau plan.");
  const rows=await read();
  if (!rows.length) throw new HttpError(409,"Aucune décision confirmée pour ce projet. Confirme tes choix avant de construire.");
  if (rows.length>6) throw new HttpError(409,"Plus de six décisions actives. Précise les changements à apporter.");
  const etapes=rows.map(step);
  const keys=rows.map(r=>r.topic.trim().toLowerCase().replace(/^tarif/,"prix").replace(/^typographie$/,"police").replace(/^couleur principale$/,"couleur"));
  if (new Set(keys).size!==keys.length) throw new HttpError(409,"Deux décisions concernent le même réglage. Précise celle à conserver.");
  const expected=etapes.map((e,k)=>(k+1)+". "+e).join("\n");
  if (phase==="build" && rest[0]!==expected)
    throw new HttpError(409,"Les décisions ont changé. Génère un nouveau plan avant de construire.");
  return {resume:"Décisions confirmées pour ce projet",etapes,ecrans:[]};
}
