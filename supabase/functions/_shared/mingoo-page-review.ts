// Seuls les constats calculés sortent de cette fonction. Aucun texte importé ne sert de consigne.
function attr(tag:string,name:string){
  const found=tag.match(new RegExp("\\s"+name+"\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))","i"));
  return found?(found[1]??found[2]??found[3]??"").trim():null;
}
export function pageReview(source:string){
  const html=source.replace(/<!--[\s\S]*?-->/g," ").replace(/<(script|style|template|noscript|svg)\b[^>]*>[\s\S]*?<\/\1\s*>/gi," ");
  const body=html.split(/<body\b[^>]*>/i)[1]?.split(/<\/body>/i)[0]??"";
  const text=body.replace(/<[^<>]*>/g," ").replace(/&nbsp;|\s+/gi," ").trim();
  if(text.length<70||/just a moment|verify you are human|checking your browser|access denied|vérifiez que vous êtes humain/i.test(text.slice(0,500))||
     /<title[^>]*>\s*(just a moment|access denied|captcha)/i.test(html))
    return "Contenu lisible insuffisant. La page peut nécessiter JavaScript ou une vérification d’accès. Aucun diagnostic fiable.";
  const metas=html.match(/<meta\b[^<>]*>/gi)??[];
  const meta=(name:string)=>metas.some(t=>attr(t,"name")?.toLowerCase()===name&&!!attr(t,"content"));
  const images=body.match(/<img\b[^<>]*>/gi)??[];
  const missing=images.filter(i=>attr(i,"alt")===null).length;
  const action=(body.match(/<a\b[^<>]*>/gi)??[]).some(a=>/^(tel:|mailto:)|contact|reserv|rendez-vous|devis|booking|commande/i.test(attr(a,"href")??""));
  const checks=[
    [!!html.match(/<title\b[^>]*>([^<]*)<\/title>/i)?.[1]?.trim(),"Titre présent","Titre introuvable. Proposer un titre qui précise l’activité et la ville."],
    [meta("viewport"),"Paramètre mobile présent","Paramètre mobile introuvable. Vérifier la mise en page sur téléphone et définir la largeur du viewport."],
    [/<h1\b[^>]*>/i.test(body),"Titre principal H1 présent","Aucun H1 repéré. Clarifier l’offre avec un titre principal."],
    [meta("description"),"Description présente","Description absente ou vide. Résumer le service principal et sa zone."],
    [action||/<form\b/i.test(body),"Lien de contact, de commande ou formulaire repéré","Aucun lien de contact ou de réservation reconnu, ni formulaire. Vérifier le parcours avant de proposer un bouton visible."],
    ...(images.length?[[!missing,images.length+" image(s) avec attribut alt",missing+" image(s) sur "+images.length+" sans attribut alt. Décrire les images utiles et marquer les décoratives avec un texte alternatif vide."]]:[])
  ];
  const issues=checks.filter(c=>!c[0]).map(c=>"• "+c[2]);
  const ok=checks.filter(c=>c[0]).map(c=>c[1]);
  return [issues.length?"Pistes à vérifier\n"+issues.join("\n"):"Aucun manque repéré sur les critères examinés.",
    ok.length?"Éléments détectés · "+ok.join(" · "):"",
    "Lecture du HTML initial uniquement. Rendu mobile, vitesse et fonctionnement des boutons non testés. Besoin commercial à confirmer."].filter(Boolean).join("\n\n");
}
