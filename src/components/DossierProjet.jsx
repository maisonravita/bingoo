import { useState } from "react";
import { supabase } from "../lib/supabase";

// Dossier de projet commun (V7, 14 déc. 2026 ; correctif préparé avec ChatGPT, repris et vérifié ici) : Explorer et Business Lens
// remplissent le même dossier, enregistré dans l'espace du membre ; Claude ou ChatGPT le rouvrent par le connecteur
// (outils mes_dossiers et ouvrir_dossier). Reprise en lecture pour l'instant.
const champs = { clientele: "Clientèle", fonctionnalites: "Fonctionnalités", ecrans: "Écrans", tarifs: "Tarifs", differenciation: "Différenciation" };

export default function DossierProjet({ workspace, origine, reference, concept, onSaved, initialDetails }) {
  const [details, setDetails] = useState(()=>Object.fromEntries(Object.keys(champs).map(k=>[k,typeof initialDetails?.[k]==='string'?initialDetails[k]:""])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [id] = useState(() => crypto.randomUUID());
  async function enregistrer() {
    setBusy(true);
    setError("");
    try {
      const propre = Object.fromEntries(Object.entries(details).map(([k, v]) => [k, String(v ?? "").trim().slice(0, 4000)]));
      const { error } = await supabase.from("dossiers_projet").insert({
        id, workspace_id: workspace, origine, reference: String(reference || "").slice(0, 300), concept: concept.trim().slice(0, 8000), ...propre,
      });
      if (error && error.code !== "23505") throw error;
      onSaved(id);
    } catch(e) {
      const quota = (e?.code === "P0001" || e?.code === "42501") && /^(Ton offre permet|Un abonnement Bingoo est requis)/.test(e?.message || "");
      setError(quota ? e.message : "Enregistrement impossible. Tes saisies sont conservées ici.");
    } finally { setBusy(false); }
  }
  return <section className="my-4 space-y-2 rounded-2xl border border-[#E3E8F0] p-3">
    <h3 className="font-semibold">Dossier partagé avec mon IA</h3>
    <p className="text-sm text-slate-600">Complète ce que tu sais déjà : Claude ou ChatGPT reprendront ce dossier tel quel, même si tu changes d'IA.</p>
    {Object.entries(champs).map(([key, label]) => <label key={key} className="block text-sm font-medium">{label}
      <textarea rows={2} maxLength={4000} className="mt-1 block w-full rounded-lg border p-2 font-normal" value={details[key] || ""} onChange={e => setDetails({ ...details, [key]: e.target.value })} />
    </label>)}
    <button type="button" disabled={busy || concept.trim().length < 10} onClick={enregistrer} className="rounded-xl bg-[#1765E8] px-4 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? "Enregistrement…" : "Enregistrer et ouvrir le connecteur"}</button>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </section>;
}
