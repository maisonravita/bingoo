// Business Lens, panneau latéral : reste ouvert pendant la navigation, garde chaque analyse (20 dernières, sur cet appareil).
// Lit la page ouverte ET, si elle existe, la page des tarifs du même site ; repère les outils utilisés ; analyse par Mingoo ;
// puis projet, conversation, surveillance (Espion) ou demande de devis (fournisseurs) dans Bingoo!.
const API = "https://fbsjbnnmzazylmquzryo.supabase.co/functions/v1/v/lens";
const SITE = "https://www.bingoo.fr";
const app = document.getElementById("app");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ul = (l) => (l?.length ? `<ul>${l.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="doux">Non affiché sur la page.</p>`);
const eur = (n) => Number(n).toLocaleString("fr-FR") + " €";
const hote = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const FOURNISSEURS = /(^|\.)(alibaba|1688|made-in-china|globalsources|dhgate|ankorstore|faire|europages|kompass|indiamart|tradeindia)\./;
const ouvrir = (chemin) => chrome.tabs.create({ url: `${SITE}/#/explorer/bureau?${chemin}` });

// Exécutée DANS la page visitée (même origine) : texte visible, prix, liens, outils repérés, et la page des tarifs si elle existe.
async function lireLaPage(selection) {
  const publique = (href) => {
    try {
      const u = new URL(href);
      return /^https?:$/.test(u.protocol) ? u.origin + u.pathname : "";
    } catch { return ""; }
  };
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
  const meta = (n) => document.querySelector(`meta[name="${n}" i], meta[property="${n}" i]`)?.getAttribute("content") ?? "";
  const prix = [...document.querySelectorAll("[class*=price i], [class*=prix i], [class*=tarif i], [class*=amount i]")].filter(vis).map((e) => e.innerText.trim()).filter((t) => /\d/.test(t) && t.length < 60).slice(0, 20);
  const liens = [...document.querySelectorAll("a[href], button")].filter(vis).map((a) => ({ texte: (a.innerText || a.getAttribute("aria-label") || "").trim().slice(0, 80), href: publique(a.href) })).filter((l) => l.texte).slice(0, 60);
  const html = document.documentElement.outerHTML.slice(0, 400000);
  const OUTILS = [["Stripe", /js\.stripe\.com|stripe\.network/], ["Shopify", /cdn\.shopify\.com|Shopify\.theme/], ["WordPress", /wp-content|wp-includes/], ["WooCommerce", /woocommerce/i],
    ["Webflow", /webflow\.(com|io)|data-wf-page/], ["Wix", /static\.wixstatic\.com|wix\.com/], ["Framer", /framerusercontent|framer\.com\/m\//], ["Squarespace", /squarespace\.com|static1\.squarespace/],
    ["Bubble", /bubble\.io|bubbleapps/], ["HubSpot", /js\.hs-scripts\.com|hubspot/i], ["Intercom", /widget\.intercom\.io|intercomcdn/], ["Crisp", /client\.crisp\.chat/], ["Calendly", /calendly\.com/],
    ["Google Analytics", /googletagmanager\.com|google-analytics\.com/], ["Meta Pixel", /connect\.facebook\.net|fbq\(/], ["TikTok Pixel", /analytics\.tiktok\.com/], ["Hotjar", /static\.hotjar\.com/],
    ["Lemon Squeezy", /lemonsqueezy/], ["Paddle", /cdn\.paddle\.com/], ["Mailchimp", /list-manage\.com|mailchimp/], ["Brevo", /sendinblue|brevo/], ["Next.js", /__NEXT_DATA__|\/_next\//], ["React", /data-reactroot|react-dom/]];
  const techno = OUTILS.filter(([, r]) => r.test(html)).map(([n]) => n);
  let tarifs = "", pageTarifs = "";
  const lienTarifs = [...document.querySelectorAll("a[href]")].map((a) => a.href).find((h) => { try { const u = new URL(h); return u.origin === location.origin && /\/(pricing|tarifs?|prix|plans?|abonnements?|offres?)(\/|$|\?|#)/i.test(u.pathname); } catch { return false; } });
  if (lienTarifs && lienTarifs.split("#")[0] !== location.href.split("#")[0]) {
    try {
      const r = await fetch(publique(lienTarifs), { credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
      const d = new DOMParser().parseFromString(await r.text(), "text/html");
      d.querySelectorAll("script, style, noscript, svg").forEach((e) => e.remove());
      tarifs = (d.body?.textContent || "").replace(/\s+/g, " ").trim().slice(0, 5000);
      pageTarifs = lienTarifs;
    } catch { /* page des tarifs illisible : on garde la page ouverte */ }
  }
  const texte = (document.body?.innerText || "").replace(/\s+/g, " ").slice(0, 12000);
  return { url: publique(location.href), titre: document.title, description: meta("description") || meta("og:description"), texte: selection ? String(selection).slice(0, 6000) : texte,
    prix, liens, techno, tarifs, page_tarifs: publique(pageTarifs), mode: selection ? "pub" : undefined };
}

async function jeton() { return await chrome.runtime.sendMessage({ type: "jeton" }); }
async function historique() { return (await chrome.storage.local.get("analyses")).analyses ?? []; }
async function garder(j) {
  const l = (await historique()).filter((x) => x.domaine !== j.domaine || x.mode !== j.mode);
  await chrome.storage.local.set({ analyses: [{ ...j, at: Date.now() }, ...l].slice(0, 20) });
}
async function ongletActif() { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); return t; }

let vue = "accueil";
async function accueil() {
  vue = "accueil";
  const tab = await ongletActif(), l = await historique();
  const site = tab?.url && /^https?:/.test(tab.url) && !/^https:\/\/(www\.)?bingoo\.fr/.test(tab.url) ? tab : null;
  const deja = site && l.find((x) => x.domaine === hote(site.url) && !x.mode);
  let h = site ? `<h1>Analyser ce business</h1><p class="doux">${esc(hote(site.url))}</p>
    <p class="doux">Bingoo! reçoit le texte visible, les liens, les prix et les outils repérés sur cette page et ses tarifs. Mingoo peut les analyser avec une IA. Utilise uniquement des pages publiques sans données sensibles.</p>
    <button class="bouton bleu" id="go">${deja ? "Analyser à nouveau" : "Analyser avec Mingoo"}</button>${deja ? `<button class="bouton clair" id="voir">Revoir l'analyse du ${new Date(deja.at).toLocaleDateString("fr-FR")}</button>` : ""}`
    : tab && !tab.url ? `<h1>Clique sur l'icône depuis la page</h1><p class="doux">Pour analyser ce site, clique sur l'icône Business Lens pendant que la page est ouverte : Chrome ne laisse lire que la page sur laquelle tu as cliqué.</p>`
    : `<h1>Ouvre un site à analyser</h1><p class="doux">Va sur le site d'une entreprise, d'un SaaS, d'une boutique ou d'un fournisseur, puis clique sur l'icône Business Lens.</p>`;
  if (l.length) h += `<div class="carte histo"><h2>Mes analyses</h2>${l.slice(0, 8).map((x, i) => `<button data-i="${i}"><b>${esc(x.nom)}</b> <small>${esc(x.domaine)}${x.mode === "pub" ? " · publicité" : ""} · ${new Date(x.at).toLocaleDateString("fr-FR")}</small></button>`).join("")}</div>`;
  app.innerHTML = h;
  document.getElementById("go")?.addEventListener("click", () => analyser(site));
  document.getElementById("voir")?.addEventListener("click", () => afficher(deja));
  app.querySelectorAll(".histo button").forEach((b) => b.addEventListener("click", () => afficher(l[Number(b.dataset.i)])));
}

async function analyser(tab, selection = "") {
  vue = "analyse";
  app.innerHTML = `<div class="carte chargement"><span class="rond"></span><span>Mingoo analyse ${esc(hote(tab.url))}… (jusqu'à une minute). Tu peux continuer à naviguer : le panneau reste ouvert.</span></div>`;
  try {
    let page;
    try { [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: lireLaPage, args: [selection] }); }
    catch { throw new Error("Bingoo! n'a pas pu lire cette page. Recharge-la, puis clique de nouveau sur l'icône Business Lens depuis cette page."); }
    const t = await jeton();
    if (!t) return connexion();
    const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${t}` }, body: JSON.stringify(page) });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) return connexion();
    if (!r.ok || j.error) throw new Error(j.error || `Bingoo! ne répond pas (${r.status})`);
    j.mode = page.mode; j.fournisseur = FOURNISSEURS.test(new URL(tab.url).hostname);
    await garder(j);
    afficher(j);
  } catch (e) {
    app.innerHTML = `<p class="erreur">${esc(e.message || e)}</p><button class="bouton clair" id="re">Réessayer</button><p><a class="lien" id="ret">Retour</a></p>`;
    document.getElementById("re").onclick = () => analyser(tab, selection);
    document.getElementById("ret").onclick = accueil;
  }
}

function afficher(j) {
  vue = "fiche";
  const a = j.analyse, c = j.constats ?? {};
  const v = j.verifie ? `<span class="pastille">Revenu vérifié : ${Number(j.verifie.revenu_30j).toLocaleString("fr-FR")} $ sur 30 jours${j.verifie.croissance_30j ? ` · ${esc(j.verifie.croissance_30j)}` : ""}</span>` : "";
  let h = `<p><a class="lien" id="ret">← Mes analyses</a></p><h1>${esc(j.nom)}</h1><p class="doux">${esc(j.domaine)}${j.mode === "pub" ? " · publicité" : ""}</p>${v}`;
  if (j.message) h += `<div class="note">${esc(j.message)}</div>`;
  h += `<div class="carte"><h2>Ce que la page montre</h2>
    <p>${esc(c.modele ?? "Modèle économique non visible sur cette page")}</p>
    ${c.prix?.length ? `<div class="prix">${c.prix.map((p) => `<span>${esc(p)}</span>`).join("")}</div>` : `<p class="doux">Aucun prix affiché.</p>`}
    ${c.page_tarifs ? `<p class="doux">Page des tarifs lue aussi.</p>` : ""}
    ${c.canaux?.length ? `<p class="doux">Canaux visibles : ${esc(c.canaux.join(", "))}</p>` : ""}
    ${c.techno?.length ? `<p class="doux" style="margin-bottom:0">Outils repérés :</p><div class="techno">${c.techno.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}</div>`;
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
  h += j.fournisseur ? `<button class="bouton clair" id="devis">Demander des devis à des fournisseurs comme lui</button>`
    : j.mode === "pub" ? "" : `<button class="bouton clair" id="espion">Surveiller ce concurrent</button>`;
  app.innerHTML = h;
  document.getElementById("ret").onclick = accueil;
  document.getElementById("projet").onclick = () => ouvrir(`idee=${encodeURIComponent(j.brief)}`);
  document.getElementById("mingoo").onclick = () => ouvrir(`mingoo=${encodeURIComponent(`J'ai analysé ${j.nom} (${j.domaine}) avec Business Lens. Aide-moi à décider si je lance une activité similaire, et comment faire mieux.\n${j.brief}`)}`);
  document.getElementById("espion")?.addEventListener("click", () => ouvrir(`mission=espion&texte=${encodeURIComponent(`Surveiller ${j.nom} (${j.domaine}) : prix, nouveautés, pubs et recrutements`)}`));
  document.getElementById("devis")?.addEventListener("click", () => ouvrir(`mission=fournisseurs&texte=${encodeURIComponent(`Trouver des fournisseurs comme ${j.nom} (${j.domaine}) et préparer des demandes de devis${c.prix?.length ? ` (prix vus : ${c.prix.slice(0, 3).join(", ")})` : ""}`)}`));
}

function connexion() {
  app.innerHTML = `<h1>Connecte-toi à Bingoo!</h1><p class="doux">Business Lens utilise ton compte Bingoo!. Ouvre bingoo.fr, connecte-toi, puis reviens ici.</p>
    <button class="bouton bleu" id="co">Ouvrir bingoo.fr</button><p><a class="lien" id="ret">Retour</a></p>`;
  document.getElementById("co").onclick = () => chrome.tabs.create({ url: `${SITE}/#/explorer/bureau` });
  document.getElementById("ret").onclick = accueil;
}

// L'onglet change : l'accueil suit (une analyse en cours ou affichée reste à l'écran)
chrome.tabs.onActivated.addListener(() => { if (vue === "accueil") accueil(); });
chrome.tabs.onUpdated.addListener((_id, info) => { if (vue === "accueil" && info.status === "complete") accueil(); });

// Version complète : clic droit « Analyser cette pub avec Business Lens » (le texte sélectionné ou celui de la pub)
chrome.runtime.onMessage.addListener((m) => { if (m?.type === "analyser-pub" && self.LENS_COMPLET) { chrome.storage.session.remove("pubEnAttente"); ongletActif().then((t) => t && analyser(t, m.texte || " ")); } });
chrome.storage.session?.get("pubEnAttente").then(async (v) => {
  if (self.LENS_COMPLET && v?.pubEnAttente) { await chrome.storage.session.remove("pubEnAttente"); const t = await ongletActif(); if (t) return analyser(t, v.pubEnAttente); }
  accueil();
}) ?? accueil();
