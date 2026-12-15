import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "./supabase";
import { useWs } from "./ws";
import { cx } from "./utils";
import { lireDepartV7 } from "./entreeV7";

// « Commencer » sans compte : connexion anonyme Supabase. Le visiteur explore tout Bingoo! ;
// ce qui coûte de l'IA, envoie un message ou touche au paiement lui demande de créer son compte (le serveur refuse aussi).
export const estInvite = (session) => session?.user?.is_anonymous === true;
export const COMPTE_REQUIS = /^Crée ton compte/;
// Déconnexion : retour à l'accueil. Sans ça, se déconnecter depuis l'Explorer recréait aussitôt une visite sans compte
export const deconnecter = async () => {
  // Le drapeau empêche App de recréer une visite sans compte pendant la déconnexion (supprimé à la prochaine connexion ou à « Commencer »)
  try { localStorage.setItem("bingoo-connexion", "1"); } catch { /* stockage indisponible */ }
  await supabase.auth.signOut().catch(() => null);
  if (window.location.hash.startsWith("#/")) window.location.hash = "#/";
  else { window.history.replaceState(null, "", "/"); window.dispatchEvent(new PopStateEvent("popstate")); }
};
export const demanderCompte = (raison) => window.dispatchEvent(new CustomEvent("bingoo-compte", { detail: raison ?? null }));

// Mémoire légère du parcours Mingoo : elle suit l'utilisateur avant et après le compte.
// Elle ne remplace pas les données métier du projet ; elle permet à Mingoo de reprendre naturellement là où il s'est arrêté.
const CLE_MINGOO = "bingoo-mingoo-parcours";
export function memoriserMingoo(patch = {}) {
  try {
    const avant = JSON.parse(localStorage.getItem(CLE_MINGOO) ?? "null") ?? {};
    const apres = { ...avant, ...patch, at: Date.now() };
    localStorage.setItem(CLE_MINGOO, JSON.stringify(apres));
    window.dispatchEvent(new CustomEvent("bingoo-mingoo-parcours", { detail: apres }));
    return apres;
  } catch { return patch; }
}
export function parcoursMingoo() {
  try {
    const x = JSON.parse(localStorage.getItem(CLE_MINGOO) ?? "null");
    return x && Date.now() - Number(x.at ?? 0) < 7 * 864e5 ? x : null;
  } catch { return null; }
}
export function oublierParcoursMingoo() {
  try { localStorage.removeItem(CLE_MINGOO); } catch { /* stockage indisponible */ }
}
export function retenirDecisionMingoo(decision = {}) {
  const courant = parcoursMingoo() ?? {};
  const decisions = [...(Array.isArray(courant.decisions) ? courant.decisions : []), {
    demande: String(decision.demande ?? "").slice(0, 300),
    resultat: String(decision.resultat ?? "").slice(0, 500),
    type: ["modification", "undo", "redo", "preference"].includes(decision.type) ? decision.type : "modification",
    ecran: String(decision.ecran ?? "").slice(0, 80),
    version: Number.isInteger(decision.version) ? decision.version : null,
    versionAvant: Number.isInteger(decision.versionAvant) ? decision.versionAvant : null,
    direction: decision.direction === true,
    at: Date.now(),
  }].filter((x) => x.demande || x.resultat).slice(-5);
  // Les goûts visuels ne sont retenus qu'après une décision réellement confirmée.
  // On conserve des signaux simples et explicables plutôt qu'un profil opaque.
  const texte = `${decision.demande ?? ""} ${decision.resultat ?? ""}`.toLowerCase();
  const vocabulaire = [
    ["minimal", /\b(minimal|minimaliste|epure|épuré|sobre)\b/],
    ["premium", /\b(premium|haut de gamme|luxueux|elegant|élégant)\b/],
    ["aere", /\b(aere|aéré|respire|espacement|espace)\b/],
    ["compact", /\b(compact|dense|moins d'espace|moins d’espaces)\b/],
    ["moins-cartes", /\b(moins de cartes|moins de card|sans cartes|sans cards)\b/],
    ["plus-visuel", /\b(plus visuel|plus d'images|plus d’image|plus d'illustrations)\b/],
  ];
  const anciens = Array.isArray(courant.preferencesVisuelles) ? courant.preferencesVisuelles : [];
  const trouves = vocabulaire.filter(([, rx]) => rx.test(texte)).map(([nom]) => nom);
  const preferencesVisuelles = [...anciens.filter((x) => !trouves.includes(x)), ...trouves].slice(-6);
  return memoriserMingoo({ decisions, preferencesVisuelles });
}

export async function commencer(nav, chemin = "/explorer/idee") {
  try { localStorage.setItem("bingoo-guide", "en_cours"); localStorage.removeItem("bingoo-connexion"); } catch { /* stockage indisponible */ }
  // Déjà connecté (compte ou visite précédente) : on ne remplace jamais la session en cours
  const { data } = await supabase.auth.getSession();
  if (data.session) return nav(chemin);
  const { error } = await supabase.auth.signInAnonymously();
  // Connexion sans compte désactivée côté Supabase : on retombe sur l'inscription classique
  if (error) nav("/connexion");
  else nav(chemin);
}

const champ = "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] outline-none focus:border-accent focus:ring-4 focus:ring-accent/15";
const HF = { fontFamily: "var(--font-titre)" };

// Lien partagé vers Bingoo! (une fiche, une niche, le classement…) ouvert par un visiteur : on l'y emmène sans compte
export function EntreeInvite({ repli }) {
  const [ko, setKo] = useState(false);
  useEffect(() => { supabase.auth.signInAnonymously().then(({ error }) => { if (error) setKo(true); }); }, []);
  return ko ? repli : <div className="min-h-screen grid place-items-center bg-paper text-ink-soft text-[15px]">Ouverture de Bingoo!…</div>;
}

// Fenêtre « Crée ton compte » : rattache une adresse au visiteur, tout ce qu'il a fait est conservé
export function CompteModal() {
  const { ws, reload } = useWs();
  const [ouvert, setOuvert] = useState(false);
  const [raison, setRaison] = useState(null);
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const f = (e) => { setRaison(e.detail); setEtat(null); setOuvert(true); };
    window.addEventListener("bingoo-compte", f);
    return () => window.removeEventListener("bingoo-compte", f);
  }, []);
  if (!ouvert) return null;
  const envoyer = async (e) => {
    e.preventDefault(); setBusy(true); setEtat(null);
    const retour = window.location.href.split("#")[0];
    const { data: maj, error } = await supabase.auth.updateUser({ email: email.trim(), data: { mdp_a_definir: true } }, { emailRedirectTo: retour });
    if (error) { setBusy(false); setEtat({ ko: /already|registered|exists/i.test(error.message) ? "Cette adresse a déjà un compte : connecte-toi plutôt avec « Se connecter », en haut à droite." : error.message }); return; }
    // L'adresse est gardée tout de suite (les résultats se débloquent) ; le mot de passe se choisit après le clic dans l'e-mail
    if (ws?.id) await supabase.from("workspaces").update({ profile: { ...(ws.profile ?? {}), email_donne: email.trim().toLowerCase() } }).eq("id", ws.id);
    // Confirmation par e-mail désactivée (tests) : l'adresse est validée tout de suite, on passe au mot de passe
    if (maj?.user?.email && !maj.user.new_email) {
      await supabase.auth.refreshSession();
      await reload?.();
      setBusy(false); setOuvert(false);
      return;
    }
    await reload?.();
    setBusy(false);
    setEtat({ mail: true });
  };
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/40 p-4" onClick={() => setOuvert(false)}>
      <div className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-xl" onClick={(e) => e.stopPropagation()}>
        {etat?.ok ? (
          <><h2 className="text-[24px] font-black" style={HF}>C'est fait.</h2><p className="mt-2 text-ink-soft">Ton compte est créé et tout ce que tu as fait est gardé. Tu peux continuer.</p><button onClick={() => window.location.reload()} className="mt-5 w-full rounded-xl bg-accent text-white py-3 font-bold">Continuer</button></>
        ) : etat?.mail ? (
          <><h2 className="text-[24px] font-black" style={HF}>Regarde tes e-mails</h2><p className="mt-2 text-ink-soft">Bingoo! vient d'envoyer un lien à <b className="text-ink">{email}</b>. Clique dessus pour valider ton adresse : tu reviendras ici avec tout ce que tu as fait, tu choisiras ton mot de passe et tout sera débloqué.</p><button onClick={() => setOuvert(false)} className="mt-5 w-full rounded-xl border border-line py-3 font-semibold">Fermer</button></>
        ) : (
          <form onSubmit={envoyer}>
            <h2 className="text-[24px] font-black leading-tight" style={HF}>Crée ton compte</h2>
            <p className="mt-1.5 text-[14.5px] text-ink-soft">{raison ?? "Pour aller plus loin, il faut un compte."} Tes réponses et tes SaaS sont gardés.</p>
            <label className="mt-5 block text-[13.5px] font-semibold">Ton adresse e-mail</label>
            <input type="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={cx(champ, "mt-1")} />
            <p className="mt-1 text-[12.5px] text-ink-faint">Bingoo! t'envoie un lien : un clic, et tu choisis ton mot de passe.</p>
            {etat?.ko && <p className="mt-3 rounded-xl bg-[#FDF0EC] px-3 py-2 text-[13.5px] text-[#9A3412]">{etat.ko}</p>}
            <button disabled={busy} className="mt-5 w-full rounded-xl bg-accent text-white py-3 font-bold disabled:opacity-60">{busy ? "Création…" : "Créer mon compte"}</button>
            <button type="button" onClick={() => setOuvert(false)} className="mt-2 w-full py-2 text-[14px] text-ink-soft hover:text-ink">Plus tard</button>
          </form>
        )}
      </div>
    </div>
  );
}

// Retour du lien de validation : l'adresse est confirmée, on demande le mot de passe s'il manque
export function MotDePasseManquant() {
  const { session } = useWs();
  const [mdp, setMdp] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [fait, setFait] = useState(false);
  const u = session?.user;
  if (fait || !u || u.is_anonymous || !u.user_metadata?.mdp_a_definir) return null;
  const valider = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await supabase.auth.updateUser({ password: mdp, data: { mdp_a_definir: false } });
    setBusy(false);
    if (error) setErr(error.message); else setFait(true);
  };
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/40 p-4">
      <form onSubmit={valider} className="w-full max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-xl">
        <h2 className="text-[24px] font-black" style={HF}>Adresse validée</h2>
        <p className="mt-1.5 text-[14.5px] text-ink-soft">Dernière étape : choisis ton mot de passe pour te reconnecter plus tard.</p>
        <input type="password" required minLength={8} autoFocus value={mdp} onChange={(e) => setMdp(e.target.value)} autoComplete="new-password" className={cx(champ, "mt-4")} />
        {err && <p className="mt-2 text-[13.5px] text-[#9A3412]">{err}</p>}
        <button disabled={busy} className="mt-4 w-full rounded-xl bg-accent text-white py-3 font-bold disabled:opacity-60">{busy ? "Enregistrement…" : "Enregistrer"}</button>
      </form>
    </div>
  );
}

// Premier passage d'un visiteur sans compte : son espace Bingoo! est créé tout seul, en mode Explorer
export function EspaceInvite() {
  const { ws, create, reload } = useWs();
  const [err, setErr] = useState("");
  useEffect(() => {
    (async () => {
      try {
        const id = ws?.id ?? (await create("", ""));
        await supabase.from("workspaces").update({ onboarded: true, profile: { ...(ws?.profile ?? {}), mode: "explorer", type: "saas", invite: true } }).eq("id", id);
        await reload();
        if (!/explorer/.test(window.location.hash + window.location.pathname)) window.location.hash = "#/explorer/idee";
      } catch (x) { setErr(x.message || "Erreur"); }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const contexte = parcoursMingoo();
  const attente = contexte?.idee ? `Je garde ton idée en tête : « ${String(contexte.idee).slice(0, 90)}${String(contexte.idee).length > 90 ? "…" : ""} ». Je prépare ton espace et on continue juste après.` : "Je prépare ton espace. On continue juste après, sans repartir de zéro.";
  return <div className="min-h-screen grid place-items-center bg-paper px-6 text-ink"><div className="max-w-xl rounded-3xl border border-line bg-white p-7 shadow-sm"><p className="text-[12px] font-bold uppercase tracking-[.14em] text-ink-faint">Mingoo</p><p className="mt-2 text-[18px] font-semibold leading-relaxed">{err ? <>Je n'ai pas réussi à préparer ton espace. <button onClick={() => window.location.reload()} className="underline">Réessayer</button></> : attente}</p></div></div>;
}

// Idée ou adresse écrite sur l'accueil, puis compte créé : son espace est préparé tout seul et la construction démarre
export function departEnAttente() {
  try {
    const i = JSON.parse(localStorage.getItem("bingoo-idee") ?? "null"), c = JSON.parse(localStorage.getItem("bingoo-copie") ?? "null");
    const frais = (x) => x && Date.now() - Number(x.at ?? 0) < 2 * 864e5;
    // Le dernier choix explicite prime : un visiteur qui revient à l'accueil et choisit
    // Explorer ne doit pas voir une ancienne conversation démarrer à sa place.
    const chat = JSON.parse(localStorage.getItem("bingoo-mingoo-attente") ?? "null");
    const dep = JSON.parse(localStorage.getItem("bingoo-depart") ?? "null");
    const depValide = dep?.entree ? !!lireDepartV7(localStorage) : frais(dep) && /^\/explorer(\/[a-z0-9.-]+)?$/.test(dep.vers ?? "");
    if (depValide && (!frais(chat) || Number(dep.at) >= Number(chat.at))) return dep.vers;
    if (frais(chat)) return "/explorer/mingoo";
    if (frais(c) && (!frais(i) || c.at >= i.at)) return "/explorer/copie";
    if (frais(i) && i.texte) return i.type === "video" ? "/explorer/motion" : "/explorer/idee";
  } catch { /* stockage indisponible */ }
  return null;
}
export function EspaceDepart({ vers }) {
  const { ws, create, reload } = useWs();
  const nav = useNavigate();
  const [err, setErr] = useState("");
  useEffect(() => {
    (async () => {
      try {
        const id = ws?.id ?? (await create("", ""));
        await supabase.from("workspaces").update({ onboarded: true, profile: { ...(ws?.profile ?? {}), mode: "explorer", type: "saas" } }).eq("id", id);
        nav(vers, { replace: true });
        await reload();
      } catch (x) { setErr(x.message || "Erreur"); }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="min-h-screen grid place-items-center bg-paper text-ink-soft text-[15px]">{err ? <p>{err} <button onClick={() => window.location.reload()} className="underline">Réessayer</button></p> : "Bingoo! prépare ton espace…"}</div>;
}
