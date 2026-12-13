export function demoLink(raw){
  try{
    const u=new URL(raw.trim());
    if(u.protocol==="https:"&&!u.username&&!u.password&&!u.search&&!u.hash&&u.hostname.includes(".")&&!/[\s<>]/.test(raw.trim()))return u.href;
  }catch{}
  return "";
}

export function relevantLead(items,project){
  const words=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .split(/[^a-z0-9]+/).map(x=>x.replace(/s$/,""));
  const areas=s=>{
    const a=words(s).join(" ");
    return [/\b(web|internet|vitrine|wordpress|referencement|seo|ecommerce)\b|site (marchand|en ligne)/,
      /\b(nettoyage|menage|proprete)\b/, /\b(restaurant|restauration|traiteur)\b/,
      /\b(immobilier|immobiliere|locatif)\b/,/\b(logiciel|saas|application)\b/].map(re=>re.test(a));
  };
  const profile=project?.metier||project?.pitch;
  if(!profile)return null;
  const tags=areas(profile);
  const specific=new Set(words(profile).filter(x=>x.length>=6&&!/^(service|entreprise|creation|agence|projet|client|solution|professionnel|france|gestion|commerce|activite|business)$/.test(x)));
  return items.find(item=>{
    if(!item.titre)return false;
    const target=areas(item.titre);
    if(tags.some(Boolean)&&target.some(Boolean))return tags.some((yes,i)=>yes&&target[i]);
    return words(item.titre).some(w=>specific.has(w));
  })||null;
}

export function totals(amount,rate){
  const cents=Math.round(amount*100),bps=Math.round(rate*100);
  if(!Number.isFinite(amount)||amount<0||!Number.isSafeInteger(cents*10000)||!Number.isFinite(rate)||rate<0||rate>100)throw Error("Montant ou taux invalide");
  const tax=Math.round(cents*bps/10000);
  return [cents,tax,cents+tax].map(x=>x/100);
}