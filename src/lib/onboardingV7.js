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
export function selectCompanies(market,{ambition="",idea="",goal=0}={},now=Date.now()) {
 const cards=[...new Map((market?.rubriques||[]).flatMap(r=>r?.cartes||[]).filter(s=>s?.domaine&&verifiedValue(s)>0).map(s=>[s.domaine,s])).values()];
 const young=ambition==="Un petit SaaS qui monte";
 const target=Number(goal)||0;
 const matching=cards.filter(s=>verifiedValue(s)>=target);
 const result=young?matching.filter(s=>finite(s.croissance)&&Number(s.croissance)>0&&s.fonde&&Date.parse(s.fonde)>=now-365*864e5&&Date.parse(s.fonde)<=now):matching;
 const relevant=new Set((market?.rubriques||[]).find(r=>r.id==="pour_toi")?.cartes?.map(c=>c.domaine)||[]);
 return result.sort((a,b)=>(idea.trim()?Number(relevant.has(b.domaine))-Number(relevant.has(a.domaine)):0)||(young?Math.abs(verifiedValue(a)-target)-Math.abs(verifiedValue(b)-target)||Number(b.croissance)-Number(a.croissance):Math.abs(verifiedValue(a)-target)-Math.abs(verifiedValue(b)-target)));
}
