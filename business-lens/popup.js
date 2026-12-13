// Business Lens : lit la page ouverte (texte, prix, liens), l'envoie à Mingoo, affiche l'analyse, puis l'envoie dans Bingoo!.
const API = "https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/v/lens";
const SITE = "https://www.bingoo.fr";
const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ul = (l) => (l?.length ? `<ul>${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="doux">Non affiché sur la page.</p>`);
const eur = (n) => Number(n).toLocaleString("fr-FR") + " €";

// Exécutée DANS la page visitée : ne lit que ce qu'un visiteur voit
function lireLaPage() {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  const meta = (n) => document.querySelector(`meta[name="${n}" i], meta[property="${n}" i]`)?.getAttribute("content") ?? "";
  const prix = [...document.querySelectorAll("[class*=price i], [class*=prix i], [class*=tarif i], [class*=plan i] [class*=amount i]")].filter(vis).map((e) => e.innerText.trim()).filter((t) => /\d/.test(t) && t.length < 60).slice(0, 20);
  const liens = [...document.querySelectorAll("a[href], button")].filter(vis).map((a) => ({ texte: (a.innerText || a.getAttribute("aria-label") || "").trim().slice(0, 80), href: a.href || "" })).filter((l) => l.texte).slice(0, 60);
  return { url: location.href, titre: document.title, description: meta("description") || meta("og:description"), texte: (document.body?.innerText || "").replace(/\s+/g, " ").slice(0, 12000), prix, liens };
}

async function jeton() { return await chrome.runtime.sendMessage({ type: "jeton" }); }

function accueil(tab) {
  app.innerHTML = `<h1>Analyser ce business</h1><p class="doux">${esc(new URL(tab.url).hostname)}</p>
    <p class="doux">Mingoo lit la page ouverte et te dit comment ce business gagne de l'argent, ce qu'il fait bien, ce qu'il rate, et ce qu'il faudrait pour lancer mieux.</p>
    <button class="bouton bleu" id="go">Analyser avec Mingoo</button>`;
  document.getElementById("go").onclick = () => analyser(tab);
}

async function analyser(tab) {
  app.innerHTML = `<div class="carte chargement"><span class="rond"></span><span>Mingoo analyse ${esc(new URL(tab.url).hostname)}… (jusqu'à une minute)</span></div>`;
  try {
    const [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: lireLaPage });
    const t = await jeton();
    if (!t) return connexion();
    const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${t}` }, body: JSON.stringify(page) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) return connexion();
    if (!r.ok || j.error) throw new Error(j.error || `Bingoo! ne répond pas (${r.status})`);
    afficher(j);
  } catch (e) {
    app.innerHTML = `<p class="erreur">${esc(e.message || e)}</p><button class="bouton clair" id="re">Réessayer</button>`;
    document.getElementById("re").onclick = () => analyser(tab);
  }
}

function afficher(j) {
  const a = j.analyse, c = j.constats ?? {};
  const v = j.verifie ? `<span class="pastille">Revenu vérifié : ${Number(j.verifie.revenu_30j).toLocaleString("fr-FR")} $ sur 30 jours${j.verifie.croissance_30j ? ` · ${esc(j.verifie.croissance_30j)}` : ""}</span>` : "";
  let h = `<h1>${esc(j.nom)}</h1><p class="doux">${esc(j.domaine)}</p>${v}`;
  if (j.message) h += `<div class="note">${esc(j.message)}</div>`;
  h += `<div class="carte"><h2>Ce que la page montre</h2>
    <p>${esc(c.modele ?? "Modèle économique non visible sur cette page")}</p>
    ${c.prix?.length ? `<div class="prix">${c.prix.map((p) => `<span>${esc(p)}</span>`).join("")}</div>` : `<p class="doux">Aucun prix affiché sur cette page.</p>`}
    ${c.canaux?.length ? `<p class="doux">Canaux visibles : ${esc(c.canaux.join(", "))}</p>` : ""}</div>`;
  if (a) {
    h += `<div class="carte"><h2>Modèle économique</h2><p>${esc(a.modele_economique)}</p></div>`;
    if (a.produits?.length) h += `<div class="carte"><h2>Produits, services et tarifs</h2><ul>${a.produits.map((p) => `<li>${esc(p.nom)}${p.prix ? ` — ${esc(p.prix)}` : ""}</li>`).join("")}</ul></div>`;
    h += `<div class="carte"><h2>Clientèle cible</h2><p>${esc(a.cible || "Non précisée")}</p></div>`;
    h += `<div class="carte"><h2>Forces</h2>${ul(a.forces)}</div><div class="carte"><h2>Faiblesses</h2>${ul(a.faiblesses)}</div>`;
    h += `<div class="carte"><h2>Avantages concurrentiels</h2>${ul(a.avantages)}</div><div class="carte"><h2>Opportunités inexploitées</h2>${ul(a.opportunites)}</div>`;
    h += `<div class="carte"><h2>Budget pour lancer une activité similaire</h2>${a.budget?.max_eur ? `<p><b>${eur(a.budget.min_eur ?? 0)} à ${eur(a.budget.max_eur)}</b> (estimation)</p>` : ""}<p class="doux">${esc(a.budget?.detail || "")}</p></div>`;
    h += `<div class="carte"><h2>Comment faire mieux</h2>${ul(a.faire_mieux)}</div>`;
  }
  h += `<button class="bouton plein" id="projet">En faire mon projet sur Bingoo!</button><button class="bouton clair" id="mingoo">En parler avec Mingoo</button>`;
  app.innerHTML = h;
  document.getElementById("projet").onclick = () => chrome.tabs.create({ url: `${SITE}/#/explorer/bureau?idee=${encodeURIComponent(j.brief)}` });
  document.getElementById("mingoo").onclick = () => chrome.tabs.create({ url: `${SITE}/#/explorer/bureau?mingoo=${encodeURIComponent(`J'ai analysé ${j.nom} (${j.domaine}) avec Business Lens. Aide-moi à décider si je lance une activité similaire, et comment faire mieux.\n${j.brief}`)}` });
}

function connexion() {
  app.innerHTML = `<h1>Connecte-toi à Bingoo!</h1><p class="doux">Business Lens utilise ton compte Bingoo!. Ouvre bingoo.fr, connecte-toi, puis reviens ici.</p>
    <button class="bouton bleu" id="co">Ouvrir bingoo.fr</button>`;
  document.getElementById("co").onclick = () => chrome.tabs.create({ url: `${SITE}/#/explorer/bureau` });
}

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  if (!tab?.url || !/^https?:/.test(tab.url) || /^https:\/\/(www\.)?bingoo\.fr/.test(tab.url)) {
    app.innerHTML = `<h1>Ouvre un site à analyser</h1><p class="doux">Va sur le site d'une entreprise, d'un SaaS, d'une boutique ou d'un fournisseur, puis clique sur Business Lens.</p>`;
    return;
  }
  accueil(tab);
});
