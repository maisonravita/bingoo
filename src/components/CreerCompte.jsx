import { useState } from "react";
import { ArrowRight, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { typeLogiciel } from "../../supabase/functions/_shared/cibles-metier.mjs";

const CLE = "bingoo-parcours-transfert";
/** Réponses emportées vers un compte qui existait déjà (une heure au plus, effacées à la première lecture). */
export function lireTransfert() {
  try { const x = JSON.parse(sessionStorage.getItem(CLE) ?? "null"); return x && Date.now() - x.at < 3600e3 ? x.draft : null; } catch { return null; }
}
export const oublierTransfert = () => { try { sessionStorage.removeItem(CLE); } catch { /* stockage indisponible */ } };

/** Compte demandé juste avant l'offre (26 déc. 2026) : l'adresse est rattachée à la visite en cours, toutes les réponses sont gardées. */
export default function CreerCompte({ draft, objectif, onEnCours, onFini }) {
  const [existe, setExiste] = useState(false), [email, setEmail] = useState(""), [mdp, setMdp] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [vu, setVu] = useState(false);
  const creer = async () => {
    const { data, error } = await supabase.auth.updateUser({ email: email.trim() });
    if (error) { if (/already|registered|exists/i.test(error.message)) { setExiste(true); throw new Error("Cette adresse a déjà un compte : entre ton mot de passe pour continuer. Tes réponses sont gardées."); } throw error; }
    if (data.user?.new_email && !data.user.email) throw new Error("Regarde tes e-mails : clique sur le lien reçu pour confirmer ton adresse, puis reviens ici.");
    // Le mot de passe ne se règle qu'une fois l'adresse rattachée ; en cas d'échec, on reste ici et un nouvel essai reprend à cette étape
    const { error: e } = await supabase.auth.updateUser({ password: mdp }); if (e && e.code !== "same_password") throw e;
    await supabase.auth.refreshSession();
  };
  const connecter = async () => {
    try { sessionStorage.setItem(CLE, JSON.stringify({ draft, at: Date.now() })); } catch { /* sans stockage, le compte s'ouvre quand même */ }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: mdp });
    if (error) { oublierTransfert(); throw new Error(error.message === "Invalid login credentials" ? "E-mail ou mot de passe incorrect." : error.message); }
  };
  const envoyer = async (e) => {
    e.preventDefault(); if (busy) return; setBusy(true); setMsg(""); onEnCours(true);
    try { await (existe ? connecter() : creer()); onFini(); }
    catch (x) { setMsg(/password/i.test(x.message) ? "Choisis un mot de passe plus sûr, de 8 caractères au moins." : x.message || "Impossible de créer ton compte. Réessaie."); setBusy(false); }
  };
  const gardes = [objectif && `${new Intl.NumberFormat("fr-FR").format(draft.goal)} € par mois visés`, draft.category || null, draft.inspiration ? typeLogiciel(draft.inspiration) : draft.idea ? "Ton idée de SaaS" : null].filter(Boolean);
  return <form className="t-espace-membre" onSubmit={envoyer}>
    {gardes.length > 0 && <ul className="t-gardes" aria-label="Déjà enregistré">{gardes.map((x) => <li key={x}><Check size={16} aria-hidden="true" /> {x}</li>)}</ul>}
    <label className="t-champ"><span>Adresse e-mail</span><input type="email" required autoComplete="email" placeholder="toi@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    <label className="t-champ"><span>Mot de passe</span><span className="t-mdp"><input type={vu ? "text" : "password"} required minLength={8} aria-describedby={existe ? undefined : "t-mdp-aide"} autoComplete={existe ? "current-password" : "new-password"} value={mdp} onChange={(e) => setMdp(e.target.value)} />
      <button type="button" aria-label={vu ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setVu(!vu)}>{vu ? <EyeOff size={19} /> : <Eye size={19} />}</button></span></label>
    {!existe && <small id="t-mdp-aide" className={mdp.length >= 8 ? "ok" : ""}>{mdp.length >= 8 ? "Longueur suffisante." : "8 caractères minimum."}</small>}
    {msg && <p className="t-message" role="alert">{msg}</p>}
    <button className="v7-primary w-full" disabled={busy}>{busy ? <><Loader2 size={18} className="animate-spin" /> {existe ? "Connexion…" : "Création de ton espace…"}</> : <>{existe ? "Me connecter" : "Créer mon espace"} <ArrowRight size={17} /></>}</button>
    <p className="t-deja">{existe ? "Pas encore d’espace ?" : "Déjà membre ?"} <button type="button" disabled={busy} onClick={() => { setExiste(!existe); setMsg(""); }}>{existe ? "En créer un" : "Se connecter"}</button></p>
    {!existe && <p className="v7-source-note">En créant un compte, tu acceptes les <a href="#/conditions">conditions d’utilisation</a> et la <a href="#/confidentialite">politique de confidentialité</a>.</p>}
  </form>;
}
