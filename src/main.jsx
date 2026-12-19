import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import "./index.css";
import { enregistrerSW } from "./lib/push";
import { chargerTraducteur } from "./lib/langue";

const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;
window.__bingooDemarre = true; // le filet anti-page blanche d'index.html n'a rien à faire
try { setTimeout(() => sessionStorage.removeItem("bingoo-filet"), 15000); } catch { /* stockage indisponible */ }
// Après une mise en ligne, un fichier de l'ancienne version peut manquer : on recharge une fois pour prendre la dernière
window.addEventListener("vite:preloadError", (e) => {
  let deja = false;
  try { deja = sessionStorage.getItem("bingoo-recharge") === "1"; sessionStorage.setItem("bingoo-recharge", "1"); } catch { /* stockage indisponible */ }
  if (!deja) { e.preventDefault(); window.location.reload(); }
});
try { setTimeout(() => sessionStorage.removeItem("bingoo-recharge"), 15000); } catch { /* stockage indisponible */ }
// Anciens liens (e-mails, favoris) en « /#/chemin » : convertis en vrai chemin quand le site n'utilise pas les ancres
if (!import.meta.env.VITE_HASH_ROUTER && window.location.hash.startsWith("#/")) {
  try { window.history.replaceState(null, "", window.location.hash.slice(1)); } catch { /* navigateur ancien */ }
}
// Liens directs sans ancre (bingoo.fr/explorer/cal.com) quand le site utilise les ancres : convertis en « /#/explorer/cal.com »
if (import.meta.env.VITE_HASH_ROUTER && /^\/(abonnement|admin|aide|app|equipe|explorer|reglages)(\/|$)/.test(window.location.pathname) && !window.location.hash) {
  try { window.history.replaceState(null, "", "/#" + window.location.pathname + window.location.search); } catch { /* navigateur ancien */ }
}
// Lien de parrainage (?parrain=code) : gardé jusqu'à la création du compte
try { const c = new URLSearchParams(window.location.search).get("parrain") || new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("parrain"); if (c && /^[a-z0-9]{4,16}$/i.test(c)) localStorage.setItem("bingoo-parrain", c.toLowerCase()); } catch { /* stockage indisponible */ }
chargerTraducteur();
ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><ErrorBoundary><Router><App /></Router></ErrorBoundary></React.StrictMode>,
);


// Notifications sur le téléphone (réponses chaudes) : le service worker ne garde rien en cache
enregistrerSW();

// Lumière qui suit la souris sur les éléments .fx-spot (accueil et parcours)
window.addEventListener("pointermove", (e) => { const el = e.target.closest?.(".fx-spot"); if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty("--mx", `${e.clientX - r.left}px`); el.style.setProperty("--my", `${e.clientY - r.top}px`); }, { passive: true });
