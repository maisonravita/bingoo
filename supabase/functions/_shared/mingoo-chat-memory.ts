import { HttpError } from "./http.ts";

type RecordV1 = {topic:string; content:string; revision:string; obsolete:boolean};
type Store = {
  list():Promise<RecordV1[]>;
  find(topic:string):Promise<RecordV1|null>;
  save(topic:string, content:string, revision?:string):Promise<boolean>;
};
const guide = "Pour mémoriser une décision, écris « Je confirme le prix : 9 € ». Pour la modifier, écris « Je remplace le prix : 9 € par 10 € ». Pour les relire, demande « Qu’a-t-on décidé ? ».";
const normalize = (s:string) => s.trim().normalize("NFC").toLocaleLowerCase("fr").replace(/\s+/g," ").replace(/^(?:le |la |les |l['’])/u,"");

// Same settings as studioDecisions. Keep legacy keys when updating a revision.
const settings = [
  ["prix", "tarif"], ["prix du menu", "tarif du menu"],
  ["police", "typographie"], ["couleur", "couleur principale"],
];

export async function memoryTurn(text:string, store:Store):Promise<string|null> {
  const msg=text.trim();
  if (/^(?:aide mémoire|comment mémoriser une décision)\s*[?!.]?$/iu.test(msg)) return guide;
  if (/^(?:qu['’]a-t-on décidé|qu['’]est-ce qu['’]on a décidé|rappelle[- ]moi (?:nos|mes|les) décisions|mes décisions)\s*[?!.]?$/iu.test(msg)) {
    const rows=await store.list();
    if (!rows.length) return "Aucune décision active dans ce projet. "+guide;
    return "Décisions confirmées de ce projet"+(rows.length>20?" (20 plus récentes)":"")+"\n"+
      rows.slice(0,20).map(r=>"• "+r.topic+" — "+r.content).join("\n");
  }
  const m=msg.match(/^je (confirme|remplace) ([^:\r\n]+)\s*:\s*(.+)$/iu);
  if (!m) return /^je (?:confirme|remplace) [^:\n]*:/iu.test(msg) ? guide : null;
  const topic=normalize(m[2]);
  const replace=m[1].toLowerCase()==="remplace";
  const values=replace?m[3].split(/\s+par\s+/iu):[m[3]];
  if (!topic || topic.length>100 || /[?\r\n]/.test(msg) || values.length!==(replace?2:1)
      || values.some(v=>!v.trim() || v.length>500)) return guide;
  const next=values[values.length-1].trim();
  const keys=settings.find(group=>group.includes(topic)) ?? [topic];
  const matches=(await Promise.all(keys.map(k=>store.find(k))))
    .filter((r):r is RecordV1=>!!r);
  const active=matches.filter(r=>!r.obsolete);
  if (active.length>1) return "Deux décisions existent pour ce réglage. Relis tes décisions avant de le modifier.";
  const old=active[0] ?? matches[0];
  const compare=(value:string)=>keys[0].startsWith("prix") && keys.length===2
    ? value.replace(/^(\d{1,6}(?:[.,]\d{1,2})?)\s*€$/u,(_,n:string)=>n.replace(",",".")+"€") : value;
  if (old?.obsolete) return "Cette décision a été archivée. Je ne l’ai pas réactivée.";
  if (old && compare(old.content)===compare(next)) return "Déjà enregistré pour ce projet.";
  if (replace && (!old || compare(old.content)!==compare(values[0].trim())))
    return "La valeur précédente ne correspond pas. Relis tes décisions avant de modifier celle-ci.";
  if (old && !replace) return "Une décision existe déjà pour ce sujet. "+guide;
  if (!await store.save(old?.topic ?? keys[0],next,old?.revision))
    throw new HttpError(409,"La décision a changé. Relis-la avant de réessayer.");
  return "Décision enregistrée pour ce projet.";
}
