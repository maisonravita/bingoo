// Lecture HTML publique rapide. Si les preuves sont insuffisantes, Chrome/REA reste nécessaire.
const PRODUIT=/pric|tarif|plan|feature|fonctionnal|product|produit|solution|how-it-works|comment|use-case|integrat|template|demo|faq|docs?\b|guide|aide|help/i;
const EXCLUS=/login|sign.?in|connexion|account|compte|legal|privacy|terms|cgu|cgv|cookie|blog\/|careers|jobs|press|status\.|logout|checkout|subscribe|\.(png|jpe?g|pdf|zip|svg)$/i;
const priorite=u=>/pric|tarif/i.test(new URL(u).pathname)?2:/feature|fonctionnal|product|produit|docs?\b|help|aide|guide/i.test(new URL(u).pathname)?1:0;
export const MAX_PAGES=20;
export function liensProduit(html,page,origine,profond=false){
  const liens=[];
  for(const m of html.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']([^"'<>]{1,300})["']/gi)){
    try{const u=new URL(m[1],page);if(u.origin!==origine||u.username||u.password||u.pathname==="/"||EXCLUS.test(u.pathname))continue;
    if(!PRODUIT.test(u.pathname)&&!(profond&&u.pathname.split("/").filter(Boolean).length>=2))continue;liens.push(u.origin+u.pathname);}catch{}
  }
  return [...new Set(liens)].sort((a,b)=>priorite(b)-priorite(a)).slice(0,profond?8:12);
}
export function extrairePage(html,url,texteDe){
  const nettoye=html.replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ");
  const texte=texteDe(nettoye).replace(/\s+/g," ").trim().slice(0,5000);
  const items=(re,limite)=>[...new Set([...nettoye.matchAll(re)].map(m=>texteDe(m[1]).replace(/\s+/g," ").trim().slice(0,200)).filter(Boolean))].slice(0,limite);
  const h=items(/<h[123]\b[^>]*>([\s\S]*?)<\/h[123]\s*>/gi,40);
  if(texte.length<500||h.length<2)return null;
  const titre=items(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/gi,1)[0]??h[0];
  const boutons=items(/<button\b[^>]*>([\s\S]*?)<\/button\s*>/gi,40);
  return {url,titre,visible:{h,boutons,formulaires:[],texte}};
}
export async function lirePagesRapides(domaine,charger,texteDe){
  const accueil=await charger("https://"+domaine+"/");
  if(!accueil?.html)return null;
  const origine=new URL(accueil.url).origin,home=extrairePage(accueil.html,accueil.url,texteDe);
  if(!home||home.visible.texte.length<900||home.visible.h.length<3)return null;
  const pages=[home],vues=new Set([accueil.url,origine+"/"]);
  let file=liensProduit(accueil.html,accueil.url,origine),requetes=1;
  while(file.length&&requetes<MAX_PAGES){
    const lot=[];
    while(file.length&&lot.length<5&&requetes+lot.length<MAX_PAGES){const u=file.shift();if(vues.has(u))continue;vues.add(u);lot.push(u);}
    if(!lot.length)break;requetes+=lot.length;
    const resultats=await Promise.all(lot.map(async u=>{try{return await charger(u)}catch{return null}}));
    for(const result of resultats){
      if(!result?.html||new URL(result.url).origin!==origine||pages.some(p=>p.url===result.url))continue;
      const p=extrairePage(result.html,result.url,texteDe);
      if(p){pages.push(p);file.push(...liensProduit(result.html,result.url,origine,true).filter(u=>!vues.has(u)));}
    }
  }
  if(pages.length<3||pages.reduce((n,p)=>n+p.visible.texte.length,0)<3500)return null;
  return {outil:"Lecture HTML publique",origine,pages,analyse_at:new Date().toISOString()};
}
