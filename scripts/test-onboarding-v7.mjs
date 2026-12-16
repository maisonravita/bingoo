import test from "node:test";
import assert from "node:assert/strict";
import {readSeries,selectCompanies,verifiedValue} from "../src/lib/onboardingV7.js";
test("pas de revenu ou courbe inventés",()=>{
 assert.equal(verifiedValue({}),null);
 assert.equal(verifiedValue({revenu_30j:0}),0);
 assert.equal(readSeries({jours:[0,0,null]}),null);
 assert.equal(readSeries({jours:[null,"",5]}),null);
 assert.equal(readSeries({jours:[1,-1,3]}).points.length,2);
});
test("l'historique mensuel exclut le mois incomplet et conserve les dates",()=>{
 const series=readSeries({succes:{courbe:[{m:"2026-09",v:20},{m:"2026-10",v:40},{m:"2026-11",v:10}]}},new Date("2026-11-15"));
 assert.equal(series.daily,false);
 assert.deepEqual(series.points.map(p=>p.value),[20,40]);
});
test("sélection dédupliquée, pertinente, sans revenus absents",()=>{
 const a={domaine:"a.com",revenu_30j:2000,croissance:4,fonde:"2026-02-01"};
 const b={domaine:"b.com",revenu_30j:1000,croissance:8,fonde:"2026-03-01"};
 const c={domaine:"c.com",revenu_30j:20000,croissance:-2,fonde:"2020-03-01"};
 const data={rubriques:[{id:"pour_toi",cartes:[a]},{id:"gros",cartes:[a,b,c,{domaine:"missing.com"}]}]};
 assert.deepEqual(selectCompanies(data,{},Date.parse("2026-10-01")).map(s=>s.domaine),["b.com","a.com","c.com"]);
 assert.deepEqual(selectCompanies(data,{ambition:"Un petit SaaS qui monte"},Date.parse("2026-10-01")).map(s=>s.domaine),["b.com","a.com"]);
 assert.equal(selectCompanies(data,{idea:"mon idée"})[0].domaine,"a.com");
 assert.deepEqual(selectCompanies(data,{goal:5000}).map(s=>s.domaine),["c.com"]);
 assert.deepEqual(selectCompanies(data,{goal:5000,ambition:"Un petit SaaS qui monte"},Date.parse("2026-10-01")),[]);
});
