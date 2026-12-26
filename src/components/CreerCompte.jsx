import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { supabase } from "../lib/supabase";

const CLE = "bingoo-parcours-transfert";
/** Réponses emportées vers un compte qui existait déjà (une heure au plus, effacées à la première lecture). */
export function lireTransfert() {
  try { const x = JSON.parse(sessionStorage.getItem(CLE) ?? "null"); return x && Date.now() - x.at < 3600e3 ? x.draft : null; } catch { return null; }
}
export const oublierTransfert = () => { try { sessionStorage.removeItem(CLE); } catch { /* stockage indisponible */ } };

/** Compte demandé juste avant l'offre (26 déc. 2026) : l'adresse est rattachée à la visite en cours, toutes les réponses sont gardées. */
export default function CreerCompte({ draft, onEnCours, onFini }) {
  const [existe, setExiste] = useState(false), [email, setEmail] = useState(""), [mdp, setMdp] = useState(""), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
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
  return <form className="v7-goal v1-goal t-compte" onSubmit={envoyer}>
    <label className="v7-field">Ton e-mail<input type="email" required autoComplete="email" placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    <label className="v7-field">Mot de passe<input type="password" required minLength={8} autoComplete={existe ? "current-password" : "new-password"} value={mdp} onChange={(e) => setMdp(e.target.value)} /></label>
    {!existe && <small>8 caractères minimum.</small>}
    {msg && <p className="t-message" role="alert">{msg}</p>}
    <button className="v7-primary w-full" disabled={busy}>{busy ? "Un instant…" : existe ? "Me connecter et continuer" : "Créer mon compte et voir l’offre"} <ArrowRight size={17} /></button>
    <button type="button" className="v1-free-link" onClick={() => { setExiste(!existe); setMsg(""); }}>{existe ? "Créer un nouveau compte" : "J’ai déjà un compte"}</button>
    {!existe && <p className="v7-source-note">En créant un compte, tu acceptes les <a href="#/conditions">conditions d’utilisation</a> et la <a href="#/confidentialite">politique de confidentialité</a>.</p>}
  </form>;
}
