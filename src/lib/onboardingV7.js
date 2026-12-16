// L'onboarding ne calcule aucun revenu et ne fabrique aucune courbe.
const finite = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
export function verifiedValue(company) {
 const raw=company?.revenu_30j??company?.succes?.revenu_30j;
 return finite(raw)&&Number(raw)>=0?Number(raw):null;
}
export function readSeries(company,now=new Date()) {
 const daySeries=Array.isArray(company?.jours)?company.jours:[];
 const monthSeries=Array.isArray(company?.succes?.courbe)?company.succes.courbe:[];
 function parse(values,daily) {
  const points=values.flatMap((p,index)=>{
   const raw=p&&typeof p==="object"?p.v:p;
   const date=p&&typeof p==="object"?(daily?p.d:p.m):null;
   if(!finite(raw)||Number(raw)<0||(!daily&&typeof date==="string"&&date>=now.toISOString().slice(0,7)))return [];
   return [{index,value:Number(raw),date:typeof date==="string"?date:null}];
  });
  return points.length>=2&&points.some(p=>p.value>0)?{points,daily}:null;
 }
 return parse(daySeries,true)||parse(monthSeries,false);
}
export function selectCompanies(market,{ambition="",idea="",goal=null}={},now=Date.now()) {
 const cards=[...new Map((market?.rubriques||[]).flatMap(r=>r?.cartes||[]).filter(s=>s?.domaine&&verifiedValue(s)>0).map(s=>[s.domaine,s])).values()];
 const young=ambition==="Un petit SaaS qui monte";
 const result=young?cards.filter(s=>finite(s.croissance)&&Number(s.croissance)>0&&s.fonde&&Date.parse(s.fonde)>=now-365*864e5&&Date.parse(s.fonde)<=now):cards;
 const relevant=new Set((market?.rubriques||[]).find(r=>r.id==="pour_toi")?.cartes?.map(c=>c.domaine)||[]);
 // L'objectif est un repère de classement, jamais un seuil : une entreprise
 // légèrement au-dessous reste visible. Les revenus source sont en dollars.
 const distance=s=>finite(goal)&&Number(goal)>0?Math.abs(Math.log(verifiedValue(s)/Number(goal))):0;
 return result.sort((a,b)=>(idea.trim()?Number(relevant.has(b.domaine))-Number(relevant.has(a.domaine)):0)||
  (finite(goal)&&Number(goal)>0?distance(a)-distance(b):0)||
  (young?Number(b.croissance)-Number(a.croissance)||verifiedValue(a)-verifiedValue(b):verifiedValue(b)-verifiedValue(a)));
}
