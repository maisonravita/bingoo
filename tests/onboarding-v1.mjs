import { lirePreuve } from "../src/lib/preuve.js";
import test from "node:test";
import assert from "node:assert/strict";
import { lireApercu, nombreClients, parcoursPour, normaliserBrouillon, requeteApercu, OFFRES_V1, offreDisponible, resumeProjet, lireSelection, lireVitrine, lireCompteurCatalogue, proposerNomProjet, expliquerCarte, preparerProjet, pistesProjet, changerIdee, lireScore } from "../src/lib/onboardingV1.js";
import { apercuOnboarding, selectionOnboarding } from "../supabase/functions/_shared/onboarding-apercu.ts";

test("parcours Premium : profil, objectif, niche, opportunité, concept et offre directe ; parcours direct pour ads/concurrents", () => {
  assert.deepEqual(parcoursPour("idee"), ["experience","motivation","disponibilite","technique","ambition","marche","opportunites","projet","presentateur","offres"]);
  assert.deepEqual(parcoursPour(""), parcoursPour("idee"));
  assert.deepEqual(parcoursPour("validation"), parcoursPour("idee"));
  assert.deepEqual(parcoursPour("concurrents"), ["intention","marche","opportunites","offres"]);
  assert.deepEqual(parcoursPour("publicites"), parcoursPour("concurrents"));
});
test("prix, simulation et validation du brouillon", () => {
  assert.equal(nombreClients(10000,39),257);
  assert.equal(nombreClients(10000,0),null);
  assert.equal(nombreClients(10000,""),null);
  assert.equal(normaliserBrouillon({goal:0,price:-3,projectName:"x".repeat(900)}).projectName.length,100);
  assert.equal(normaliserBrouillon({selectedPlan:"entrepreneur"}).selectedPlan,null);
  assert.equal(requeteApercu({intent:"publicites",goal:10000},"ws").revenu_min,null);
  assert.equal(requeteApercu({intent:"idee",goal:10000,strategy:"jeune",category:"Marketing et SEO"},"ws").jeune,false);
  assert.equal(requeteApercu({intent:"idee",goal:10000},"ws").revenu_min,10000);
  assert.match(resumeProjet({projectName:"Mon projet",goal:10000}),/Mon projet/);
});
test("les nouvelles offres ne recyclent pas les anciens abonnements", () => {
  // 21 déc. 2026 : une seule offre payante, Premium à 29,99 €, limites affichées
  assert.equal(OFFRES_V1.length,1);
  assert.equal(OFFRES_V1[0].key,"bingoo_premium");
  assert.equal(OFFRES_V1[0].price,29.99);
  assert.ok(OFFRES_V1[0].limites.includes("3 constructions") && OFFRES_V1[0].limites.includes("3 vidéos UGC"));
  assert.equal(offreDisponible({payments:true,plans:[{key:"entrepreneur",label:"Entrepreneur",price:19.99}]},"bingoo_premium"),false);
  const plan={key:"bingoo_premium",label:"Bingoo Premium",price:29.99,periodes:[{key:"mois",parMois:29.99}]};
  assert.equal(offreDisponible({payments:true,plans:[plan]},"bingoo_premium"),true);
  assert.equal(offreDisponible({payments:true,plans:[{...plan,key:"biz",label:"Business"}]},"bingoo_premium"),false);
  assert.equal(offreDisponible({payments:false,plans:[plan]},"bingoo_premium"),false);
  assert.equal(offreDisponible({payments:true,plans:[{...plan,price:34.99}]},"bingoo_premium"),false);
  assert.equal(offreDisponible({payments:true,plans:[{...plan,periodes:[{key:"mois",parMois:9.99}]}]},"bingoo_premium"),false);
  // Pro et Build ne sont plus en vente
  assert.equal(offreDisponible({payments:true,plans:[{key:"bingoo_pro",label:"Bingoo Pro",price:9.99,periodes:[{key:"mois",parMois:9.99}]}]},"bingoo_pro"),false);
});
test("seuls agrégats autorisés, même lorsque l'API interne renvoie des fiches", () => {
  const premium={domaine:"secret.example",nom:"Secret",revenu_30j:555555,source:"https://secret.example",vignette:"https://secret.example/1.png",jours:[1,2],g:15,fonde:"2026-03-01"};
  const data={total:9,filtres:{categories:["Productivité","Productivité",null,{}]},lignes:[premium,{...premium,domaine:"www.secret.example"},{...premium,domaine:"ancien.example",fonde:"2020-03-01"},{...premium,domaine:"baisse.example",g:-5}],pour_toi:[premium]};
  assert.deepEqual(apercuOnboarding(data,false),{categories:["Productivité"],total:9});
  assert.deepEqual(apercuOnboarding(data,true,Date.parse("2026-12-16")),{categories:["Productivité"],total:1});
  assert.deepEqual(lireApercu({...data,categories:["Productivité"]}),{categories:["Productivité"],total:9});
  assert.equal(lireApercu({total:null}).total,null);
  assert.equal(apercuOnboarding({total:null},false).total,null);

});

test("deux SaaS au maximum, dans l'ordre du serveur, avec leur preuve et rien de privé", () => {
  const ligne = (domaine,nom) => ({domaine,nom,categorie:"Productivité",pays:"FR",fait:"Outil",pour_qui:"PME",revenu_30j:8000,verifie_at:"2026-12-15T00:00:00Z",vignette:"https://example.com/image.jpg",montant_affiche:"8 000 $ par mois",preuve:"fondateur",date_chiffre:"2026",source:"https://example.com/source",jours:[1,2],rapport:"secret"});
  const data={total:12,lignes:[{...ligne("sans-preuve.test","Sans preuve"),montant_affiche:""},{...ligne("not-verified.test","Sans date"),verifie_at:null},{...ligne("one.test","Premier"),revenu_30j:900000},ligne("www.one.test","Doublon"),{...ligne("two.test","Second"),categorie:"Autre"},ligne("three.test","Troisième")]};
  const result=selectionOnboarding(data,{categorie:"Productivité",jeune:false,objectif:3000},Date.parse("2026-12-16"));
  assert.deepEqual(result.cartes.map(c=>c.domaine),["one.test","two.test"]);
  assert.ok(result.cartes.every(c=>!("rapport" in c)&&!("jours" in c)&&c.g===null&&c.source==="https://example.com/source"&&c.preuve==="fondateur"));
  const lue=lireSelection({...result,cartes:[...result.cartes,ligne("three.test","Troisième")]}).cartes;
  assert.equal(lue.length,2); assert.equal(lue[0].montant_affiche,"8 000 $ par mois");
  assert.equal(normaliserBrouillon({inspiration:result.cartes[1]}).inspiration.nom,"Second");
  assert.match(resumeProjet({inspiration:result.cartes[1],clientele:"PME",difference:"Accessible"}),/Second \(two.test\)/);
  assert.match(resumeProjet({difference:"Accessible"}),/Accessible/);
});
test("preuve du revenu : comptes ou fondateur ; un ancien chiffre sans preuve ne s'affiche pas", () => {
  assert.equal(lirePreuve({revenu_30j:555}),null); assert.equal(lirePreuve({montant_affiche:"5 M€",preuve:"autre"}),null);
  const p=lirePreuve({montant_affiche:"2 M€ de chiffre d'affaires",preuve:"comptes",date_chiffre:"2024",source:"javascript:alert(1)"});
  assert.equal(p.court,"2 M€ de CA"); assert.equal(p.origine,"Comptes déposés"); assert.equal(p.source,null);
});

test("vitrine limitée et compteur global distinct du total filtré", () => {
  const data={total:394,lignes:Array.from({length:8},(_,i)=>({nom:"Test "+i,domaine:"test"+i+".example",categorie:"SEO",revenu_30j:5000+i,verifie_at:"2026-12-15T00:00:00Z",g:10,fait:"secret",jours:[1,2],rapport:"secret"}))};
  const cards=lireVitrine({cartes:data.lignes});
  assert.equal(cards.length,5);
  assert.ok(cards.every(c=>!("rapport" in c)&&!("jours" in c)&&!("fait" in c)));
  assert.equal(lireVitrine({cartes:[...cards,...cards]}).length,5);
  assert.equal(lireVitrine({cartes:[{...cards[0],mini:[0,20,50,80,100],rapport:"secret"}]})[0].mini.length,5);
  assert.equal(lireCompteurCatalogue("69389"),69389);
  assert.equal(lireCompteurCatalogue(null),null);
  assert.equal(lireCompteurCatalogue("inconnu"),null);
  assert.equal(lireApercu(data).total,394);
});

 test("nom proposé, clientèle identique et résumé du concept sans différenciation imposée",()=>{
 const source={domaine:"resto.test",nom:"Resto",revenu_30j:3000,verifie_at:"2026-12-17T00:00:00Z",categorie:"Commerce et restauration",pour_qui:"Restaurateurs",fait:"Gère les réservations de tables"};
 const draft=preparerProjet({goal:3000,clientele:"Autre",difference:"Ancienne"},source);
 assert.equal(draft.projectName,proposerNomProjet(source)); assert.notEqual(draft.projectName,source.nom);
 assert.equal(draft.clientele,"Restaurateurs"); assert.equal(draft.difference,"");
 assert.equal(preparerProjet({...draft,projectName:"MaTable"},source).projectName,"MaTable");
 assert.equal(normaliserBrouillon({...draft,clientele:"Autre"}).clientele,"Restaurateurs");
 assert.equal(normaliserBrouillon({inspiration:{...source,pour_qui:""},clientele:"Commerçants"}).clientele,"Commerçants");
 assert.match(resumeProjet(draft),/Gère les réservations de tables/); assert.match(resumeProjet(draft),/Pistes d’amélioration à valider/); assert.doesNotMatch(resumeProjet(draft),/Ma différenciation/);
 assert.equal(pistesProjet(source).length,3);
 });


import { appliquerMiniAnalyse, lireMiniAnalyse } from "../src/lib/onboardingV1.js";
import { carteReservee, donneesMini, secoursMini, nettoyerMini, promptMini } from "../supabase/functions/_shared/onboarding-mini.mjs";
import { autoriseRouteV1 } from "../supabase/functions/_shared/bingoo-v1-access.mjs";
test("mini-analyse limitée aux deux cartes réservées, jamais aux autres données",()=>{
 const a={domaine:"a.test",nom:"A",revenu_30j:3000,verifie_at:"2026-12-17T00:00:00Z",fait:"Slogan",pour_qui:""};
 const b={...a,domaine:"b.test"}, c={...a,domaine:"c.test"};
 assert.equal(carteReservee({version:3,verrouille:false,cartes:[a,b]},"a.test"),null);
 assert.equal(carteReservee({version:3,verrouille:true,cartes:[a,b,c]},"c.test"),null);
 assert.deepEqual(carteReservee({version:3,verrouille:true,cartes:[a,b]},"a.test"),a);
 const facts=donneesMini(a,{probleme:"Gère des flux CRM",prix:"privé"},{cible:"B2B",succes:"privé"});
 assert.equal(secoursMini("a.test",facts).clientele,"Entreprises et professionnels");
 assert.equal(secoursMini("a.test",facts).resume,"Gère des flux CRM");
 assert.doesNotMatch(promptMini(facts),/privé/);
 const m=nettoyerMini("a.test",{resume:"Gère les flux CRM",concept:"Gestion des processus CRM",clientele:"Équipes commerciales",pistes:["Tester un tableau de suivi"],secret:"non"},facts);
 assert.equal(m.clientele_inferree,true);
 assert.equal("secret" in m,false);
 assert.equal(nettoyerMini("a.test",{resume:"incomplet"},facts),null);
 const d=preparerProjet({},a);
 assert.equal(appliquerMiniAnalyse(d,m).clientele,"Équipes commerciales");
 assert.equal(appliquerMiniAnalyse({...d,clientele:"Ma cible"},m).clientele,"Ma cible");
 assert.equal(appliquerMiniAnalyse(preparerProjet(d,b),m).miniAnalyse,null);
 assert.equal(lireMiniAnalyse(m,"b.test"),null);
 assert.match(resumeProjet(appliquerMiniAnalyse(d,m)),/Gestion des processus CRM/);
 assert.equal(preparerProjet(appliquerMiniAnalyse(d,m),b).miniAnalyse,null);
 assert.equal(autoriseRouteV1("free","/functions/v1/v/onboarding-mini"),true);
 assert.equal(autoriseRouteV1("free","/functions/v1/v/explorer-fiche"),false);
});

import { INTENTIONS_ACCUEIL, lireCartesDecouverte } from "../src/lib/onboardingV1.js";
test("trois entrées et chemins dédiés, sans ancien bouton publicités",()=>{
 assert.deepEqual(INTENTIONS_ACCUEIL.map(i=>i.id),["idee","tendances","idee_personnelle"]);
 assert.deepEqual(parcoursPour("tendances"),["intention","tendances","projet","presentateur","offres"]);
 assert.deepEqual(parcoursPour("idee_personnelle"),["intention","idee","idee_resultats","presentateur","offres"]);
 assert.equal(normaliserBrouillon({intent:"idee_personnelle",idea:"Une idée de SaaS"}).idea,"Une idée de SaaS");
 const cartes=Array.from({length:8},(_,i)=>({nom:"Test"+i,domaine:"test"+i+".example",revenu_30j:1000,verifie_at:"2026-12-15T00:00:00Z",g:10,rapport:"secret"}));
 assert.equal(lireCartesDecouverte({cartes},"tendances").length,5);
 assert.equal(lireCartesDecouverte({cartes},"idee_personnelle").length,2);
 assert.ok(lireCartesDecouverte({cartes},"tendances").every(c=>!("rapport" in c)));
 assert.equal(autoriseRouteV1("free","/functions/v1/v/onboarding-decouverte"),true);
 assert.equal(autoriseRouteV1("free","/functions/v1/v/onboarding-amplifier"),false);
 assert.equal(autoriseRouteV1("pro","/functions/v1/v/onboarding-amplifier"),true);
 assert.equal(autoriseRouteV1("build","/functions/v1/v/onboarding-amplifier"),true);
});
test("texte d'origine en anglais repéré, français laissé tel quel", async () => {
  const { estAnglais } = await import("../src/lib/onboardingV1.js");
  assert.equal(estAnglais("Tired of searching through Facebook groups? Find your next rental with our app."), true);
  assert.equal(estAnglais("Free disposable temporary email that protects your privacy and blocks spam."), true);
  assert.equal(estAnglais("Un outil de réservation pour les restaurants qui réduit les absences."), false);
  assert.equal(estAnglais("Tired of searching through Facebook groups?"), true);
  assert.equal(estAnglais("Personnes cherchant une villa longue durée à Bali"), false);
  assert.equal(estAnglais(""), false);
});

test("nouveau compte sans intention : envoie bien l'objectif exigé par la sélection SQL", () => {
  const nouveau = normaliserBrouillon({goal:3000,category:"Marketing et SEO",strategy:"jeune"});
  assert.equal(nouveau.intent,"idee");
  assert.deepEqual(requeteApercu(nouveau,"ws"),{workspace_id:"ws",categorie:"Marketing et SEO",jeune:false,objectif:3000,revenu_min:3000});
});

test("les quatre réponses du membre survivent à la normalisation et alimentent le dossier",()=>{
  const answers={experience:"debutant",motivation:"independance",disponibilite:"30a60",technique:"aucune"};
  const draft=normaliserBrouillon({profilEntrepreneur:answers});
  assert.deepEqual(draft.profilEntrepreneur,answers);
  const dossier=resumeProjet(draft);
  for(const label of ["C’est ma première fois","Devenir indépendant","30 minutes à 1 heure par jour","aucune connaissance technique"]) assert.ok(dossier.includes(label));
  assert.deepEqual(normaliserBrouillon({profilEntrepreneur:{disponibilite:"3h",technique:"nocode"}}).profilEntrepreneur,{disponibilite:"temps_plein",technique:"outils"},"les anciennes réponses restent valables");
  assert.equal(lireScore({note:180}),null); assert.equal(lireScore({note:88,label:"Fort potentiel",axes:[{titre:"Concurrence",note:null}]}).axes[0].note,null);
  assert.deepEqual(normaliserBrouillon({profilEntrepreneur:{experience:"inconnu",secret:"invalide"}}).profilEntrepreneur,{});
});

test("aperçu gratuit : le nom, le concept, la clientèle et les tarifs ne sont pas affichés en clair",async()=>{
  const { detailsApercuProjet } = await import("../src/lib/onboardingV1.js");
  const source={domaine:"secret.test",nom:"Secret",revenu_30j:3000,verifie_at:"2026-12-17T00:00:00Z",fait:"Description privée",pour_qui:"Clientèle privée"};
  const draft={projectName:"Nom privé",price:39,clientele:"Clientèle privée",inspiration:source};
  const gratuit=detailsApercuProjet(draft,false);
  assert.deepEqual(gratuit,{masque:true,nom:null,concept:null,clientele:null,prix:null});
  const premium=detailsApercuProjet(draft,true);
  assert.deepEqual(premium,{masque:false,nom:"Nom privé",concept:"Description privée",clientele:"Clientèle privée",prix:39});
});

test("progression gardée, écran inconnu ignoré ; l'écart avec la demande est dit", () => {
  assert.equal(normaliserBrouillon({ etape: "marche" }).etape, "marche");
  assert.equal(normaliserBrouillon({ intent: "idee_personnelle", etape: "marche" }).etape, undefined);
  assert.equal(normaliserBrouillon({ intent: "idee_personnelle", etape: "idee", idea: "Un outil" }).etape, "idee");
  const c = { categorie: "BTP et artisans", revenu_30j: 500000 };
  assert.match(expliquerCarte(c, { category: "Santé", goal: 3000 }).ecart, /pas dans ton secteur : BTP et artisans.*dépasse de loin/);
  assert.equal(expliquerCarte({ ...c, revenu_30j: 4000 }, { category: "BTP et artisans", goal: 3000 }).ecart, "");
});
test("une autre idée est un autre projet : ni l'ancien nom, ni l'ancienne offre", () => {
  const a = { intent: "idee_personnelle", idea: "Un logiciel pour les ramoneurs", projectName: "Cartons", offre: "19 € par mois", category: "Logistique et transport", goal: 3000 };
  const b = changerIdee(a, "Un logiciel pour les déménageurs"); assert.deepEqual([b.projectName, b.offre, b.category, b.goal], ["", "", "", 3000]);
  assert.equal(changerIdee(a, " un logiciel pour les  ramoneurs ").projectName, "Cartons"); assert.equal(changerIdee(a, "").projectName, "Cartons");
});
