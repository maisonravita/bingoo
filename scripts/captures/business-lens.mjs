// Capture réelle du panneau de Business Lens (business-lens/panel.html), avec les API Chrome simulées et une réponse
// d'exemple du serveur (même forme que POST /v/lens). Les captures sont écrites dans le journal (JOURNAL=1).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const DOSSIER = path.resolve("business-lens");
const REPONSE = {
  url: "https://www.planity.com/pro", domaine: "planity.com", nom: "Planity", verifie: null, message: null,
  constats: { modele: "Abonnement, avec essai gratuit", prix: ["49 € / mois", "99 € HT / mois"], actions: ["Essai gratuit"], canaux: ["LinkedIn", "Instagram", "Blog (référencement)"], techno: ["Stripe", "Next.js", "HubSpot", "Meta Pixel"], page_tarifs: "https://www.planity.com/pro/tarifs" },
  analyse: {
    modele_economique: "Abonnement mensuel payé par chaque salon ; la réservation est gratuite pour les clients finaux.",
    produits: [{ nom: "Formule Solo", prix: "49 € / mois" }, { nom: "Formule Équipe", prix: "99 € HT / mois" }],
    cible: "Salons de coiffure, instituts de beauté et barbiers en France, de 1 à 10 employés.",
    forces: ["Annuaire grand public qui apporte des clients aux salons", "Réservation 24 h/24 sans appel"], faiblesses: ["Prix élevé pour un indépendant seul", "Peu de personnalisation de la page du salon"],
    avantages: ["Notoriété auprès des clientes", "Effet réseau : plus de salons, plus de clientes"], opportunites: ["Offre pour les indépendants à domicile", "Rappels SMS inclus sans supplément"],
    budget: { min_eur: 3000, max_eur: 12000, detail: "Une version simple pour une ville : site de réservation, paiement en ligne et prospection des 50 premiers salons." },
    faire_mieux: ["Prix fixe sans commission, à 19 € par mois", "Commencer par une niche oubliée : les coiffeuses à domicile"],
  },
  brief: "Lancer une activité inspirée de Planity (www.planity.com)…",
};
const nav = await chromium.launch();
const HISTO = [{ ...REPONSE, at: Date.now() - 864e5 }, { ...REPONSE, nom: "Alibaba", domaine: "alibaba.com", fournisseur: true, at: Date.now() - 3 * 864e5 }, { ...REPONSE, nom: "Salonkee", domaine: "salonkee.fr", mode: "pub", at: Date.now() - 5 * 864e5 }];
for (const [etat, h] of [["accueil", 520], ["analyse", 900]]) {
  const page = await (await nav.newContext({ viewport: { width: 400, height: h }, deviceScaleFactor: 2 })).newPage();
  await page.addInitScript(([rep, histo]) => {
    const ev = { addListener: () => {} };
    const stock = { analyses: histo };
    window.chrome = {
      tabs: { query: async () => [{ id: 1, url: "https://www.planity.com/pro" }], create: () => {}, onActivated: ev, onUpdated: ev },
      runtime: { sendMessage: async () => "jeton-demo", onMessage: ev },
      storage: { local: { get: async (k) => ({ [k]: stock[k] }), set: async (o) => Object.assign(stock, o) }, session: { get: async () => ({}), remove: async () => {} } },
      scripting: { executeScript: async () => [{ result: { url: "https://www.planity.com/pro", titre: "Planity", texte: "x".repeat(200), prix: [], liens: [], techno: [] } }] },
    };
    const f = window.fetch; window.fetch = async (u, o) => (String(u).includes("/v/lens") ? new Response(JSON.stringify(rep), { status: 200 }) : f(u, o));
  }, [REPONSE, HISTO]);
  await page.goto("file://" + DOSSIER + "/panel.html");
  if (etat === "analyse") { await page.click("#go"); await page.getByText("Comment faire mieux").waitFor({ timeout: 8000 }); }
  else await page.getByText("Mes analyses").waitFor({ timeout: 8000 });
  const b64 = (await page.screenshot({ type: "jpeg", quality: 70, fullPage: true })).toString("base64");
  for (let i = 0, n = 0; i < b64.length; i += 4000, n++) console.log(`CAPTURE lens-${etat} ${String(n).padStart(3, "0")} ${b64.slice(i, i + 4000)}`);
  console.log("lens", etat, "ok");
}
await nav.close();
