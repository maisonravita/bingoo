import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fn, supabase } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { useToast } from "../components/ui";

// Intégrations (13 déc. 2026, signalé par Jean : « Gérer » renvoyait vers Mes projets).
// La page « Connexions » avait été retirée le 14 nov. avec l'ancien Bingoo ; ses fonctions serveur sont restées :
// k/mailbox-save (boîte par mot de passe d'application ou SMTP), k/mailbox-remove, o/google-url, o/microsoft-url, o/status.
// L'état de chaque service vient de v/connecteurs (registre unique, rien d'annoncé « disponible » sans code testé).
const FOURNISSEURS = [
  ["ovh", "OVH", "ssl0.ovh.net"], ["ionos", "IONOS", "smtp.ionos.fr"], ["zoho", "Zoho Mail", "smtp.zoho.eu"], ["autre", "Autre (SMTP SSL, port 465)", ""],
];
const carte = "rounded-[22px] border border-[#E3E8F0] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(0,30,80,.5)]";
const champ = "w-full rounded-xl border border-[#D9E1EC] px-3.5 py-2.5 text-[15px] text-[#0B1B33] outline-none focus:border-[#1765E8]";
const bouton = "rounded-xl bg-[#0B1B33] px-4 py-2.5 text-[15px] font-semibold text-white transition hover:bg-[#1A2B45] active:scale-95 disabled:opacity-50";
const Pastille = ({ ok, texte }) => <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[13px] font-semibold ${ok ? "bg-[#DCFCE7] text-[#15803D]" : "bg-[#F1F5F9] text-[#475569]"}`}><span className={`h-2 w-2 rounded-full ${ok ? "bg-[#16A34A]" : "bg-[#94A3B8]"}`} aria-hidden />{texte}</span>;

function BoiteMail() {
  const { ws, reload } = useWs();
  const toast = useToast();
  const mb = ws.integrations?.mailbox;
  const [type, setType] = useState("gmail"), [occupe, setOccupe] = useState(false), [oauth, setOauth] = useState({});
  const [f, setF] = useState({ provider: "ovh", email: "", password: "", host: "" });
  useEffect(() => { fn("o/status", {}).then(setOauth, () => setOauth({})); }, []);
  // Retour de Google ou de Microsoft (#/connexions?gmail=ok → redirigé ici avec ses paramètres)
  useEffect(() => {
    const m = window.location.hash.match(/(gmail|outlook)=([a-z]+)/);
    if (!m) return;
    const nom = m[1] === "gmail" ? "Gmail" : "Outlook";
    const msg = { ok: [`${nom} connecté : les messages validés partiront de ta boîte.`, "good"], annule: [`Connexion ${nom} annulée.`, "bad"], droits: ["Coche l'autorisation d'envoi d'e-mails pour connecter ta boîte.", "bad"], admin: ["Ton entreprise demande l'accord de son administrateur Microsoft.", "bad"] }[m[2]] ?? [`Connexion ${nom} impossible, réessaie.`, "bad"];
    toast(msg[0], msg[1]); reload?.();
    window.history.replaceState(null, "", window.location.href.replace(/[?&](gmail|outlook)=[a-z]+/, ""));
  }, []);
  const officiel = async (qui) => { setOccupe(true); try { const r = await fn(`o/${qui}-url`, { workspace_id: ws.id }); window.location.href = r.url; } catch (e) { toast(e.message, "bad"); setOccupe(false); } };
  const enregistrer = async (e) => {
    e.preventDefault(); setOccupe(true);
    try { await fn("mailbox-save", { workspace_id: ws.id, ...f, provider: type === "gmail" ? "gmail" : f.provider }); toast("Boîte connectée : les messages validés partiront de ton adresse.", "good"); setF({ ...f, password: "" }); await reload?.(); }
    catch (x) { toast(x.message, "bad"); } finally { setOccupe(false); }
  };
  const retirer = async () => { if (!window.confirm("Déconnecter ta boîte mail ? Mingoo ne pourra plus envoyer les messages que tu valides.")) return; setOccupe(true); try { await fn("mailbox-remove", { workspace_id: ws.id }); await reload?.(); toast("Boîte déconnectée.", "good"); } catch (x) { toast(x.message, "bad"); } finally { setOccupe(false); } };

  return (
    <section className={carte}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="text-[19px] font-semibold text-[#0B1B33]">Ta boîte mail</h2>
          <p className="mt-0.5 max-w-[640px] text-[15px] text-[#3A4A60]">Les messages que tu valides partent de ta vraie adresse : ils apparaissent dans tes « Envoyés » et on te répond directement. Rien ne part sans ton accord.</p></div>
        <Pastille ok={!!mb?.ok} texte={mb?.ok ? "Connectée" : mb ? "À reconnecter" : "Non connectée"} />
      </div>
      {mb?.ok ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-[#F2F6FC] p-4">
          <p className="min-w-0 flex-1 text-[15px] text-[#0B1B33]">Envoi depuis <b className="break-all">{mb.email}</b>{mb.via === "oauth" ? (mb.provider === "microsoft" ? " (connexion Microsoft officielle)" : " (connexion Google officielle)") : ""}.</p>
          <button disabled={occupe} onClick={retirer} className="rounded-xl border border-[#D9E1EC] bg-white px-4 py-2 text-[14.5px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50">Déconnecter</button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {mb && !mb.ok && <p className="rounded-xl bg-[#FEF2F2] px-4 py-3 text-[14.5px] text-[#B91C1C]">L'accès à {mb.email} ne fonctionne plus (mot de passe changé ou autorisation retirée). Reconnecte ta boîte.</p>}
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Ta messagerie">
            {[["gmail", "Gmail", "ou Google Workspace"], ["outlook", "Outlook", "ou Microsoft 365"], ["autre", "Autre", "OVH, IONOS, Zoho…"]].map(([k, t, d]) => (
              <button key={k} role="radio" aria-checked={type === k} onClick={() => setType(k)} className={`rounded-xl border p-3 text-left transition ${type === k ? "border-[#0B1B33] bg-[#0B1B33] text-white" : "border-[#D9E1EC] bg-white hover:border-[#1765E8]"}`}>
                <span className="block text-[15.5px] font-semibold">{t}</span><span className={`block text-[13.5px] ${type === k ? "text-white/75" : "text-[#5B6B80]"}`}>{d}</span>
              </button>))}
          </div>
          {type === "gmail" && <form onSubmit={enregistrer} className="space-y-3 rounded-xl bg-[#F7F9FC] p-4">
            <ol className="space-y-2 text-[15px] text-[#0B1B33]">
              <li><b>1.</b> Active la <a href="https://myaccount.google.com/signinoptions/two-step-verification" target="_blank" rel="noopener noreferrer" className="text-[#1765E8] underline">validation en deux étapes</a> de ton compte Google (si ce n'est pas déjà fait).</li>
              <li><b>2.</b> Crée un <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="text-[#1765E8] underline">mot de passe d'application</a> nommé « Bingoo ». Google t'affiche 16 lettres.</li>
              <li><b>3.</b> Colle-les ici avec ton adresse Gmail.</li>
            </ol>
            <div className="grid gap-2 sm:grid-cols-2">
              <input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="ton.adresse@gmail.com" aria-label="Adresse Gmail" className={champ} autoComplete="email" />
              <input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Mot de passe d'application (16 lettres)" aria-label="Mot de passe d'application" className={champ} autoComplete="off" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button disabled={occupe} className={bouton}>{occupe ? "Vérification…" : "Connecter Gmail"}</button>
              {oauth.google && <button type="button" disabled={occupe} onClick={() => officiel("google")} className="text-[14.5px] font-semibold text-[#1765E8] hover:underline">ou avec la connexion Google (en test)</button>}
            </div>
            <p className="text-[13.5px] text-[#5B6B80]">Bingoo! vérifie l'accès tout de suite, puis garde le mot de passe chiffré. Tu peux le révoquer à tout moment depuis ton compte Google.</p>
          </form>}
          {type === "outlook" && <div className="space-y-3 rounded-xl bg-[#F7F9FC] p-4">
            <p className="text-[15px] text-[#0B1B33]">Microsoft n'accepte plus les mots de passe pour l'envoi : la connexion se fait par Microsoft, Bingoo! ne voit jamais ton mot de passe.</p>
            {oauth.microsoft ? <button disabled={occupe} onClick={() => officiel("microsoft")} className={bouton}>{occupe ? "Ouverture…" : "Connecter Outlook"}</button>
              : <p className="text-[14.5px] text-[#B45309]">La connexion Microsoft n'est pas encore ouverte sur Bingoo!. En attendant, utilise une autre adresse (Gmail, OVH, IONOS…).</p>}
          </div>}
          {type === "autre" && <form onSubmit={enregistrer} className="space-y-3 rounded-xl bg-[#F7F9FC] p-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <select value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} aria-label="Hébergeur" className={champ}>{FOURNISSEURS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
              {f.provider === "autre" && <input required value={f.host} onChange={(e) => setF({ ...f, host: e.target.value })} placeholder="Serveur SMTP (ex. smtp.monhebergeur.fr)" aria-label="Serveur SMTP" className={champ} />}
              <input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="contact@monentreprise.fr" aria-label="Adresse e-mail" className={champ} autoComplete="email" />
              <input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="Mot de passe de la boîte" aria-label="Mot de passe" className={champ} autoComplete="off" />
            </div>
            <button disabled={occupe} className={bouton}>{occupe ? "Vérification…" : "Connecter ma boîte"}</button>
            <p className="text-[13.5px] text-[#5B6B80]">Bingoo! teste l'envoi avant d'enregistrer, puis garde le mot de passe chiffré.</p>
          </form>}
        </div>
      )}
    </section>
  );
}

export default function Integrations() {
  const nav = useNavigate();
  const { ws } = useWs();
  const [liste, setListe] = useState(null), [nbProjets, setNbProjets] = useState(null);
  // Les connecteurs de projet se règlent dans un projet : sans projet, on le dit au lieu d'ouvrir une page vide (13 déc., Jean)
  // -1 = nombre inconnu (erreur) : on garde « Régler »
  useEffect(() => { supabase.from("saas_apps").select("id", { count: "exact", head: true }).eq("workspace_id", ws.id).not("statut", "in", "(remplace,retire)").then(({ count, error }) => setNbProjets(error ? -1 : (count ?? -1)), () => setNbProjets(-1)); }, [ws.id]);
  useEffect(() => { fn("v/connecteurs", { workspace_id: ws.id }).then((x) => setListe(x.connecteurs ?? []), () => setListe([])); }, [ws.id, ws.integrations?.mailbox?.ok]);
  const projet = (liste ?? []).filter((c) => ["webhook", "slack", "airtable"].includes(c.id));
  const bientot = (liste ?? []).filter((c) => c.statut === "bientot");
  return (
    <div className="mx-auto w-full max-w-[980px] space-y-4 py-4">
      <div><h1 className="text-[30px] font-semibold leading-tight text-[#0B1B33]">Intégrations</h1>
        <p className="mt-1 text-[15.5px] text-[#3A4A60]">Les outils que Mingoo peut utiliser pour toi. Chacun indique son vrai état.</p></div>
      <BoiteMail />
      <section className={carte}>
        <h2 className="text-[19px] font-semibold text-[#0B1B33]">Dans tes projets</h2>
        <p className="mt-0.5 text-[15px] text-[#3A4A60]">Préviens tes outils à chaque demande reçue ou fiche modifiée. Ça se règle projet par projet.</p>
        <ul className="mt-3 divide-y divide-[#EEF2F7]">{(liste === null ? [] : projet).map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-0 flex-1"><p className="text-[15.5px] font-semibold text-[#0B1B33]">{c.nom}</p><p className="text-[14px] text-[#5B6B80]">{c.mingoo}</p></div>
            <Pastille ok={c.connecte} texte={c.connecte ? "Branché" : "À brancher"} />
            {nbProjets !== 0 && <button disabled={nbProjets === null} onClick={() => nav("/explorer/reglages-saas?onglet=connecteurs")} className="rounded-xl border border-[#D9E1EC] px-3.5 py-2 text-[14.5px] font-semibold text-[#0B1B33] hover:bg-[#F2F6FC] disabled:opacity-50">Régler</button>}
          </li>))}
          {liste === null && <li className="py-3 text-[14.5px] text-[#8A96A8]">…</li>}</ul>
        {nbProjets === 0 && <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-[#F7F9FC] p-4">
          <p className="min-w-0 flex-1 text-[15px] text-[#3A4A60]">Ces branchements se règlent dans un projet. Crée d'abord ton site ou ton logiciel : tu pourras ensuite y brancher tes outils.</p>
          <button onClick={() => nav("/explorer/bureau")} className="rounded-xl bg-[#0B1B33] px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-[#1A2B45]">Créer mon projet</button>
        </div>}
      </section>
      {bientot.length > 0 && <section className={carte}>
        <h2 className="text-[19px] font-semibold text-[#0B1B33]">Bientôt</h2>
        <p className="mt-0.5 text-[15px] text-[#3A4A60]">Pas encore disponibles : chacun attend une autorisation du service concerné. Nous ne les ouvrirons qu'une fois testés.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">{bientot.map((c) => (
          <li key={c.id} className="rounded-xl bg-[#F7F9FC] px-4 py-3"><p className="text-[15px] font-semibold text-[#0B1B33]">{c.nom}</p><p className="text-[14px] text-[#3A4A60]">{c.mingoo}</p>{c.blocage && <p className="mt-1 text-[13.5px] text-[#8A96A8]">En attente : {c.blocage}</p>}</li>))}</ul>
      </section>}
    </div>
  );
}
