// 15 déc. 2026 (vision V7) : le Bureau s'ouvre sur le dossier actif (enregistré depuis Explorer ou Business Lens),
// puis la prochaine action. Correctif proposé par ChatGPT, repris au style Bingoo! (ciel, cartes blanches).
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";

const action = "inline-flex items-center justify-center rounded-xl bg-[#0B1B33] px-5 py-3 text-[15px] font-semibold text-white";
const panneau = "rounded-[22px] bg-white/95 p-5 text-[#0B1B33] shadow-[0_24px_60px_-30px_rgba(0,30,80,.6)] sm:p-7";
const rubriques = { clientele: "Clientèle", fonctionnalites: "Fonctionnalités", ecrans: "Écrans", tarifs: "Tarifs", differenciation: "Différenciation" };

export default function BureauDossiers({ workspace, fond, debutant, projets, projet, changerProjet, outils, ouvrirStudio }) {
  const [rows, setRows] = useState(null);
  const [erreur, setErreur] = useState(false);
  const [essai, setEssai] = useState(0);
  const cle = "bingoo-dossier-actif:" + workspace;
  const [id, choisir] = useState(() => { try { return sessionStorage.getItem(cle); } catch { return null; } });
  useEffect(() => {
    let actif = true;
    (async () => {
      setErreur(false);
      try {
        const { data, error } = await supabase.from("dossiers_projet")
          .select("id,origine,reference,concept,clientele,fonctionnalites,ecrans,tarifs,differenciation,created_at")
          .eq("workspace_id", workspace).order("created_at", { ascending: false }).limit(50);
        if (error) throw error;
        if (actif) setRows(data ?? []);
      } catch { if (actif) setErreur(true); }
    })();
    return () => { actif = false; };
  }, [workspace, essai]);
  // Compte tout neuf sans dossier : les premiers pas de Mingoo (Bureau habituel) restent l'accueil
  useEffect(() => { if (debutant && rows?.length === 0) outils(); }, [debutant, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const dossier = rows?.find(d => d.id === id) || rows?.[0];
  const titre = d => d.reference || d.concept.slice(0, 60);
  return <div className="min-h-full overflow-y-auto px-4 py-6 sm:py-8" style={{ background: fond }}>
    <main className="mx-auto max-w-3xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-semibold text-white drop-shadow">Bureau Mingoo</h1>
        <button onClick={outils} className="rounded-xl bg-white/90 px-4 py-2 text-[14.5px] font-semibold text-[#0B1B33]">Parler à Mingoo · mes outils</button>
      </header>
      {erreur ? <div role="alert" className={panneau}>Lecture des dossiers impossible. <button className="font-semibold underline" onClick={() => setEssai(essai + 1)}>Réessayer</button></div>
        : !rows ? <p role="status" className={panneau}>Chargement des dossiers…</p>
        : dossier && <section className={panneau}>
          {rows.length > 1 && <label className="block text-sm font-medium">Dossier actif <select className="ml-2 max-w-full rounded-lg border p-2" value={dossier.id} onChange={e => {
            choisir(e.target.value); try { sessionStorage.setItem(cle, e.target.value); } catch { /* sélection gardée pour la visite */ }
          }}>{rows.map(d => <option key={d.id} value={d.id}>{titre(d)}</option>)}</select></label>}
          <h2 className="mt-3 text-[22px] font-semibold">{titre(dossier)}</h2>
          <p className="text-sm text-slate-600">{dossier.origine === "lens" ? "Business Lens" : "Explorer"} · enregistré le {new Date(dossier.created_at).toLocaleDateString("fr-FR")}</p>
          <p className="my-4 whitespace-pre-wrap">{dossier.concept}</p>
          <dl className="mb-5 grid gap-3 sm:grid-cols-2">{Object.entries(rubriques).map(([k, label]) => <div key={k}><dt className="font-semibold">{label}</dt><dd className={"whitespace-pre-wrap " + (dossier[k] ? "" : "text-slate-400")}>{dossier[k] || "À préciser"}</dd></div>)}</dl>
          <Link className={action} to={"/explorer/connecteur?dossier=" + encodeURIComponent(dossier.id)}>Reprendre ce dossier avec mon IA</Link>
          <p className="mt-3 text-sm text-slate-600">Le rattachement à un SaaS et le suivi de ses revenus, clients, publicités et concurrents arrivent bientôt.</p>
        </section>}
      <section className={panneau}>
        <h2 className="mb-4 text-xl font-semibold">{rows?.length === 0 ? "Trouve ton premier business" : "Découvrir un autre business"}</h2>
        <Link to="/explorer/decouvrir" className={action}>Explorer les business</Link>
        <details className="mt-4"><summary className="cursor-pointer font-semibold">Analyser avec Business Lens</summary><p className="mt-2 text-[15px]">Ouvre le site à analyser dans Chrome, lance l’extension Business Lens et choisis « En faire mon projet » : son dossier se prépare ici.</p></details>
      </section>
      {projet && projets?.length > 0 && <section className={panneau}>
        <h2 className="text-xl font-semibold">Mes projets Studio</h2>
        {projets.length > 1 && <label className="my-3 block text-sm font-medium">Projet <select className="rounded-lg border p-2" value={projet.id} onChange={e => changerProjet(e.target.value)}>{projets.map(p => <option key={p.id} value={p.id}>{p.nom || p.metier || p.slug || "Projet"}</option>)}</select></label>}
        {projets.length === 1 && <p className="my-3">{projet.nom || projet.metier || projet.slug || "Projet"}</p>}
        <button onClick={ouvrirStudio} className={action}>Ouvrir dans le Studio</button>
      </section>}
      <Link className="inline-block text-[14.5px] font-semibold text-white underline drop-shadow" to="/explorer/activite">Missions et résultats de mon espace</Link>
    </main>
  </div>;
}
