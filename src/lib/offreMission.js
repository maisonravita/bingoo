const currency=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
export function offer(p){
  const t=p?.price;
  if(!t)return "";
  return ["Proposition pour "+p.name,"Prestation proposée · "+t.prestation,
    "Tarif indicatif · "+currency.format(t.prix)+" HT"+(t.mensuel?" + "+currency.format(t.mensuel)+" par mois":""),
    "Périmètre, délais et conditions à convenir ensemble."].join("\n");
}
export function matchingOffer(m,d){
  if(!d.pied||!d.fournisseur)return "";
  const matches=m.prospects?.filter(p=>p.name===d.fournisseur);
  if(matches?.length!==1||m.messages.filter(x=>x.fournisseur===d.fournisseur).length!==1)return "";
  return offer(matches[0]);
}
export function withOffer(html,p){
  const escaped=offer(p).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  return html.replace("</header>",()=>`</header><section style="width:min(90%,1100px);margin:24px auto;white-space:pre-line;overflow-wrap:anywhere;border:1px solid;padding:16px;box-sizing:border-box;border-radius:16px"><strong>Estimation commerciale · document de travail</strong>\n${escaped}</section>`);
}
