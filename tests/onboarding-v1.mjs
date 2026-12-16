import test from "node:test";
import assert from "node:assert/strict";
import { lireApercu, nombreClients, parcoursPour, normaliserBrouillon, requeteApercu, OFFRES_V1, offreDisponible, resumeProjet, DEMO_V1 } from "../src/lib/onboardingV1.js";
import { apercuOnboarding } from "../supabase/functions/_shared/onboarding-apercu.ts";

test("six étapes pour créer, parcours direct pour ads/concurrents", () => {
  assert.deepEqual(parcoursPour("idee"), ["intention","ambition","marche","opportunites","projet","offres"]);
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
  assert.equal(requeteApercu({intent:"idee",goal:10000,strategy:"jeune",category:"Marketing et SEO"},"ws").jeune,true);
  assert.equal(requeteApercu({intent:"idee",goal:10000},"ws").revenu_min,10000);
  assert.match(resumeProjet({projectName:"Mon projet",goal:10000}),/Mon projet/);
});
test("les nouvelles offres ne recyclent pas les anciens abonnements", () => {
  assert.equal(OFFRES_V1[0].price,19.99);
  assert.equal(OFFRES_V1[1].price,39.99);
  assert.equal(OFFRES_V1[0].cta,"Choisir Pro");
  assert.equal(OFFRES_V1[1].cta,"Choisir Build");
  assert.ok(OFFRES_V1[0].points.includes("10 rapports / mois"));
  assert.equal(offreDisponible({payments:true,plans:[{key:"entrepreneur",label:"Entrepreneur",price:19.99}]},"bingoo_pro"),false);
  const plan={key:"bingoo_pro",label:"Bingoo Pro",price:19.99,periodes:[{key:"mois",parMois:19.99}]};
  assert.equal(offreDisponible({payments:true,plans:[plan]},"bingoo_pro"),true);
  const build={key:"bingoo_build",label:"Bingoo Build",price:39.99,periodes:[{key:"mois",parMois:39.99}]};
  assert.equal(offreDisponible({payments:true,plans:[{...build,key:"biz",label:"Business"}]},"bingoo_build"),false);
  assert.equal(offreDisponible({payments:true,plans:[build]},"bingoo_build"),true);
  assert.equal(offreDisponible({payments:false,plans:[plan]},"bingoo_pro"),false);
  assert.equal(offreDisponible({payments:true,plans:[{...plan,price:29.99}]},"bingoo_pro"),false);
  assert.equal(offreDisponible({payments:true,plans:[{...plan,periodes:[{key:"mois",parMois:29.99}]}]},"bingoo_pro"),false);
});
test("seuls agrégats autorisés, même lorsque l'API interne renvoie des fiches", () => {
  const premium={domaine:"secret.example",nom:"Secret",revenu_30j:555555,source:"https://secret.example",vignette:"https://secret.example/1.png",jours:[1,2],g:15,fonde:"2026-03-01"};
  const data={total:9,filtres:{categories:["Productivité","Productivité",null,{}]},lignes:[premium,{...premium,domaine:"www.secret.example"},{...premium,domaine:"ancien.example",fonde:"2020-03-01"},{...premium,domaine:"baisse.example",g:-5}],pour_toi:[premium]};
  assert.deepEqual(apercuOnboarding(data,false),{categories:["Productivité"],total:9});
  assert.deepEqual(apercuOnboarding(data,true,Date.parse("2026-12-16")),{categories:["Productivité"],total:1});
  assert.deepEqual(lireApercu({...data,categories:["Productivité"]}),{categories:["Productivité"],total:9});
  assert.equal(lireApercu({total:null}).total,null);
  assert.equal(apercuOnboarding({total:null},false).total,null);
  assert.equal(DEMO_V1.revenu,10817);
});
