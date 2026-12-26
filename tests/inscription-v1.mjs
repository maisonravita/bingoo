import test from "node:test";
import assert from "node:assert/strict";
import {CLE_DEPART_V7,CLE_CHAT_VISITEUR,CLE_INSCRIPTION_V1,VERS_INSCRIPTION_V1,preparerInscriptionV1,inscriptionV1Demandee,enregistrerEntreeV7,preparerEntreeV7,lireDepartV7} from "../src/lib/entreeV7.js";
const now=Date.parse("2026-12-17T00:00:00Z");
function storage(initial={}){
  const values=new Map(Object.entries(initial));
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k)};
}
test("inscription gratuite démarre le parcours V1 et efface uniquement les anciennes intentions de lancement",()=>{
  const s=storage({[CLE_DEPART_V7]:"ancien",[CLE_CHAT_VISITEUR]:"ancien","bingoo-idee":"ancien","bingoo-copie":"ancien","bingoo-mingoo-parcours":"conversation","bingoo-parrain":"parrain","kairo-ws":"workspace"});
  assert.equal(preparerInscriptionV1(s,now),VERS_INSCRIPTION_V1);
  assert.equal(VERS_INSCRIPTION_V1,"/connexion?mode=signup&parcours=v1");
  for(const key of [CLE_DEPART_V7,CLE_CHAT_VISITEUR,"bingoo-idee","bingoo-copie"])assert.equal(s.getItem(key),null);
  assert.equal(s.getItem("bingoo-mingoo-parcours"),"conversation");
  assert.equal(s.getItem("bingoo-parrain"),"parrain");
  assert.equal(s.getItem("kairo-ws"),"workspace");
  assert.equal(s.getItem("bingoo-connexion"),"1");
  assert.equal(inscriptionV1Demandee(s,"/connexion","?mode=signup&parcours=v1",now),true);
  // Le lien de confirmation par e-mail peut revenir sur la racine.
  assert.equal(inscriptionV1Demandee(s,"/","",now+60000),true);
  assert.equal(inscriptionV1Demandee(s,"/","",now+2*864e5),false);
});
test("une nouvelle intention explicite remplace le départ générique sans casser les liens Explorer",()=>{
  const s=storage();
  preparerInscriptionV1(s,now);
  const p=preparerEntreeV7("redak.io","adresse");
  enregistrerEntreeV7(s,p,now+1);
  assert.equal(s.getItem(CLE_INSCRIPTION_V1),null);
  assert.equal(inscriptionV1Demandee(s,"/","",now+1),false);
  assert.deepEqual(lireDepartV7(s,now+1)?.entree,p.entree);
});
test("route d'inscription explicite fonctionne sans stockage et pas sur un autre écran",()=>{
  assert.equal(inscriptionV1Demandee(null,"/connexion","?mode=signup&parcours=v1",now),true);
  assert.equal(inscriptionV1Demandee(null,"/","?parcours=v1",now),false);
  assert.equal(inscriptionV1Demandee(null,"/explorer/parcours","",now),true);
  assert.equal(inscriptionV1Demandee(null,"/connexion","?mode=login",now),false);
  assert.equal(inscriptionV1Demandee(storage({[CLE_INSCRIPTION_V1]:String(now+1)}),"/","",now),false);
});
