const display=(s:string)=>String(s||"").replace(/[<>\[\]*_\x60\\#\u202a-\u202e]/gu," ").replace(/\s+/gu," ").trim().slice(0,100);
type MissionLead = {
  besoin?:string;nom?:string; ville?:string; source?:string;
  tarif?:{prestation:string;prix:number;couts:number;marge:number;mensuel:number;repere:boolean};
};


export function prospectCards(rows:MissionLead[],sector:unknown){
  if(!Array.isArray(rows))return [];
  const activity=typeof sector==="string"?display(sector):"";
  const seen=new Set<string>();
  const cards=[];
  for(const p of rows.slice(0,12)){
    if(typeof p?.nom!=="string")continue;
    const name=display(p.nom),city=display(typeof p.ville==="string"?p.ville:"");
    const key=name.toLocaleLowerCase("fr");
    if(!name||seen.has(key)||/@|https?:|www\./iu.test(name+" "+city+" "+activity))continue;
    let url=null;
    try{
      const source=new URL(p.source??"");
      if(["https:","http:"].includes(source.protocol)&&!source.username&&!source.password)url=source.href;
    }catch{ /* Aucune source navigable. */ }
    const t=p.tarif;
    const web=!!t&&/site|vitrine|refonte|boutique|e-?commerce/iu.test(t.prestation)&&!/appli/iu.test(t.prestation);
    const price=t&&typeof t.repere==="boolean" && [t.prix,t.couts,t.marge,t.mensuel].every(Number.isFinite)
      && t.prix>0&&t.couts>=0&&t.mensuel>=0&&Math.abs(t.prix-t.couts-t.marge)<=0.01
      && (web||/appli/iu.test(t.prestation))
      ? {repere:t.repere,prestation:t.prestation,prix:t.prix,mensuel:t.mensuel,couts:t.couts,marge:t.marge}:null;
    const card={name,city,activity,url,price,need:typeof p.besoin==="string"?display(p.besoin):"",
      demo:!!(url&&activity&&price&&web)};
    // Keep an eligible duplicate if an earlier row was incomplete.
    if(card.demo)seen.add(key);
    const i=cards.findIndex(c=>c.name.toLocaleLowerCase("fr")===key);
    if(i<0)cards.push(card);
    else if(card.demo)cards[i]=card;
  }
  return cards;
}
