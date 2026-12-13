// Business Lens : session Bingoo! du membre (envoyée par bingoo.fr), panneau latéral à l'ouverture,
// et, dans la version complète (config.js), pastille « revenu vérifié » sur l'icône et clic droit sur une pub.
importScripts("config.js");
const SB = "https://fbsjbnnmzazylmquzryo.supabase.co";
const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZic2pibm5temF6eWxtcXV6cnlvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyMDI3MTcsImV4cCI6MjEwODc3ODcxN30.Kd497ZtRT__Ovy-tIMt47iJkpGbRc30NlpPQWqORGH0";

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.type === "session" && /^https:\/\/(www\.)?bingoo\.fr\//.test(sender?.url ?? "")) { chrome.storage.local.set({ session: m.session ?? null }); return; }
  if (m?.type === "jeton") { jeton().then((t) => reply(t)); return true; }
});

async function jeton() {
  const { session } = await chrome.storage.local.get("session");
  if (!session?.access_token) return null;
  if ((session.expires_at ?? 0) * 1000 - Date.now() > 60000) return session.access_token;
  try {
    const r = await fetch(`${SB}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
    const j = await r.json();
    if (!r.ok || !j.access_token) { await chrome.storage.local.set({ session: null }); return null; }
    await chrome.storage.local.set({ session: { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at, email: session.email } });
    return j.access_token;
  } catch { return null; }
}

if (self.LENS_COMPLET) {
  // Pastille : le revenu vérifié du site ouvert, s'il est dans l'Explorer (gardé 24 h par domaine, rien n'est envoyé d'autre que le domaine)
  const court = (n) => n >= 1e6 ? (n / 1e6).toFixed(1).replace(".0", "") + "M" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(Math.round(n));
  async function pastille(tabId, url) {
    chrome.action.setBadgeText({ tabId, text: "" });
    let d; try { d = new URL(url).hostname.replace(/^www\./, ""); } catch { return; }
    if (!/^https?:/.test(url) || /(^|\.)bingoo\.fr$/.test(d)) return;
    const { cache = {} } = await chrome.storage.local.get("cache");
    let v = cache[d];
    if (!v || Date.now() - v.at > 864e5) {
      const t = await jeton(); if (!t) return;
      try {
        const r = await fetch(`${SB}/functions/v1/v/lens-badge`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${t}` }, body: JSON.stringify({ domaine: d }) });
        const j = await r.json(); v = { at: Date.now(), revenu: j?.revenu_30j ?? null };
      } catch { return; }
      const cles = Object.keys(cache); if (cles.length > 500) delete cache[cles[0]];
      cache[d] = v; await chrome.storage.local.set({ cache });
    }
    if (v.revenu) { chrome.action.setBadgeBackgroundColor({ tabId, color: "#15803D" }); chrome.action.setBadgeText({ tabId, text: "$" + court(Number(v.revenu)) }); chrome.action.setTitle({ tabId, title: `Revenu vérifié : ${Number(v.revenu).toLocaleString("fr-FR")} $ sur 30 jours — analyser avec Business Lens` }); }
  }
  chrome.tabs.onUpdated.addListener((id, info, tab) => { if (info.status === "complete" && tab.url) pastille(id, tab.url); });
  chrome.tabs.onActivated.addListener(({ tabId }) => chrome.tabs.get(tabId).then((t) => t.url && pastille(tabId, t.url)).catch(() => {}));

  // Clic droit sur une pub (ou un texte sélectionné) : le panneau s'ouvre et analyse la pub
  chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.create({ id: "pub", title: "Analyser cette pub avec Business Lens", contexts: ["selection", "image", "video"] }));
  chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== "pub" || !tab?.id) return;
    chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
    let texte = info.selectionText ?? "";
    if (!texte && info.srcUrl) {
      try {
        const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, args: [info.srcUrl], func: (src) => {
          const m = [...document.querySelectorAll("img, video")].find((e) => e.currentSrc === src || e.src === src);
          const bloc = m?.closest("[role=article], article, [data-pagelet], [data-testid]") ?? m?.parentElement?.parentElement?.parentElement;
          return (bloc?.innerText || "").replace(/\s+/g, " ").trim().slice(0, 4000);
        } });
        texte = result || "";
      } catch { /* page protégée */ }
    }
    await chrome.storage.session.set({ pubEnAttente: texte || " " });
    chrome.runtime.sendMessage({ type: "analyser-pub", texte: texte || " " }).catch(() => {});
  });
}
