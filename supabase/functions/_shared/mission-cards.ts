// Public fields only. Never pass contacts or message drafts into the comparison.
type Card={group:string;title:string;description:string;url:string;facts:string[];score:number|null;cost:number|null;delay:number|null;time:number|null};
const str=(v:unknown)=>typeof v==="string"?v.trim():"";
const num=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:null;
function link(v:unknown){
  try{
    const u=new URL(str(v));
    if(["http:","https:"].includes(u.protocol)&&!u.username&&!u.password)return u.href;
  }catch{ /* source absente */ }
  return "";
}
const eur=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR",maximumFractionDigits:4});
function dated(v:unknown){
  const at=Date.parse(str(v));
  return Number.isFinite(at)?at:null;
}
export function missionCards(kind:string,r:Record<string,any>={}){
  const out:Card[]=[];
  function add(group:string,title:unknown,description:unknown,url:unknown,facts:string[],score?:unknown,cost?:unknown,delay?:unknown,when?:unknown){
    if(!str(title))return;
    const time=dated(when), rating=num(score);
    out.push({group,title:str(title),description:str(description),url:link(url),facts:facts.filter(Boolean),
      score:rating!==null&&rating<=100?rating:null,cost:num(cost),delay:num(delay),time});
  }
  const list=(v:unknown):any[]=>Array.isArray(v)?v.filter(x=>x&&typeof x==="object"):[];
  if(kind==="fournisseurs")for(const x of list(r.fournisseurs)){
    const price=num(x.prix_unitaire),min=num(x.moq),days=num(x.delai_jours);
    add("Fournisseurs",x.nom,x.pays,x.source,[
      price===null?"Prix à confirmer":eur.format(price)+" / unité",
      min===null?"Minimum non précisé":"Minimum "+min,
      days===null?"Délai à confirmer":days+" j",
      min&&price!==null&&Number.isFinite(min*price)?"Lot minimum estimé "+eur.format(min*price)+" hors frais":""
    ],x.score,price,days);
  }
  if(kind==="opportunites")for(const x of list(r.opportunites)){
    const cost=num(x.investissement),weeks=num(x.delai_semaines);
    add("Opportunités",x.titre,x.pourquoi,x.source,[
      cost===null?"Budget à estimer":"Investissement estimé "+eur.format(cost),
      weeks===null?"Délai à estimer":weeks+" sem."
    ],x.score,cost,weeks);
  }
  if(kind==="radar")for(const x of list(r.signaux)){
    const deadline=dated(x.deadline);
    add("Radar",x.title,x.why,x.url,[str(x.company),deadline===null?"":"Échéance "+new Date(deadline).toLocaleDateString("fr-FR",{timeZone:"Europe/Paris"})],x.note??x.score,null,null,x.created_at);
  }
  if(kind==="espion"){
    for(const x of list(r.veille?.changements))add("Changements",x.nom,x.resume,x.url,[],null,null,null,x.quand);
    for(const x of list(r.veille?.pubs))add("Publicités observées",x.marque,x.accroche,x.lien,[str(x.plateforme)],null,null,null,x.depuis);
  }
  return out;
}
