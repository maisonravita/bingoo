import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ExternalLink, FileArchive, Loader2, Trash2, Upload } from "lucide-react";
import { fn, supabase } from "../lib/supabase";
import { lireZip, nomDuZip, trierSite, trierSources } from "../lib/importZip.js";

const MODES = [
  { id: "refaire", titre: "Le refaire dans Bingoo", texte: "Bingoo lit ton code et le reconstruit en SaaS Bingoo : comptes, paiements Stripe, vérification et hébergement compris." },
  { id: "site", titre: "Le mettre en ligne tel quel", texte: "Ton site déjà compilé (le dossier dist ou build, avec index.html) est en ligne tout de suite sur bingoo.fr. Sans comptes ni paiements Bingoo." },
];
const mo = (n) => `${(n / 1024 / 1024).toFixed(n > 10 * 1024 * 1024 ? 0 : 1).replace(".", ",")} Mo`;

// Bingoo Build : importer un projet fait ailleurs (export Lovable, Bolt, un site compilé…)
export default function ImportZip({ workspaceId, onLance }) {
  const [mode, setMode] = useState("refaire");
  const [etat, setEtat] = useState(null); // { phase, texte, ok, erreur, adresse }
  const [imports, setImports] = useState(null);
  const entree = useRef(null);
  const charger = useCallback(async () => {
    try { const r = await fn("v/import-zip", { workspace_id: workspaceId, action: "lister" }); setImports(r?.imports ?? []); } catch { setImports([]); }
  }, [workspaceId]);
  useEffect(() => { charger(); }, [charger]);

  const importer = async (fichier) => {
    if (!fichier) return;
    if (fichier.size > 60 * 1024 * 1024) { setEtat({ erreur: "Ce ZIP dépasse 60 Mo : retire les vidéos et les dossiers node_modules avant de l'exporter." }); return; }
    const nom = nomDuZip(fichier.name);
    try {
      setEtat({ phase: "lecture", texte: "Lecture du ZIP…" });
      const fichiers = lireZip(await fichier.arrayBuffer());
      if (mode === "refaire") {
        const s = trierSources(fichiers);
        setEtat({ phase: "envoi", texte: `Envoi de ${s.fichiers.length} fichiers de code à Bingoo…` });
        const r = await fn("v/import-zip", { workspace_id: workspaceId, action: "refaire", nom, fichiers: s.fichiers });
        setEtat({ ok: true, texte: r?.job?.deja ? "Ton code est enregistré, mais une construction est déjà en cours : relance-la quand elle sera finie." : `Bingoo reconstruit « ${nom} » (${s.fichiers.length} fichiers lus${s.ignores ? `, ${s.ignores} trop gros ignorés` : ""}). Suis la construction juste au-dessus.` });
        onLance?.();
      } else {
        const s = trierSite(fichiers);
        if (s.nonCompile) { setEtat({ erreur: "Ce ZIP contient le code source, pas le site compilé : son index.html charge des fichiers .jsx ou .tsx qu'un navigateur ne lit pas. Exporte le dossier « dist » (npm run build), ou choisis « Le refaire dans Bingoo »." }); return; }
        setEtat({ phase: "envoi", texte: `Préparation de ${s.fichiers.length} fichiers (${mo(s.octets)})…` });
        const p = await fn("v/import-zip", { workspace_id: workspaceId, action: "preparer", nom, fichiers: s.fichiers.map((f) => ({ chemin: f.chemin, taille: f.donnees.length })) });
        const parChemin = new Map(s.fichiers.map((f) => [f.chemin, f]));
        let faits = 0;
        const file = [...p.envois];
        const travailleur = async () => {
          for (let e = file.shift(); e; e = file.shift()) {
            const f = parChemin.get(e.chemin);
            const { error } = await supabase.storage.from("apps").uploadToSignedUrl(e.path, e.token, new Blob([f.donnees], { type: f.type }), { contentType: f.type, upsert: true });
            if (error) throw new Error(`L'envoi de ${e.chemin} a échoué. Relance l'import.`);
            faits++; setEtat({ phase: "envoi", texte: `Envoi des fichiers… ${faits} / ${p.envois.length}` });
          }
        };
        await Promise.all(Array.from({ length: 6 }, travailleur));
        const t = await fn("v/import-zip", { workspace_id: workspaceId, action: "terminer", id: p.id });
        setEtat({ ok: true, texte: `« ${nom} » est en ligne.`, adresse: t.adresse });
      }
      charger();
    } catch (e) { setEtat({ erreur: e?.message || "L'import n'a pas abouti. Réessaie." }); }
    finally { if (entree.current) entree.current.value = ""; }
  };
  const retirer = async (id) => {
    if (!window.confirm("Retirer ce projet importé ? Son site ne sera plus en ligne et ses fichiers seront supprimés.")) return;
    try { await fn("v/import-zip", { workspace_id: workspaceId, action: "retirer", id }); } finally { charger(); }
  };
  const occupe = etat?.phase === "lecture" || etat?.phase === "envoi";

  return <div className="rounded-2xl border border-[#E3E8F0] bg-white p-5">
    <p className="flex items-center gap-2 text-[16px] font-bold text-[#10243E]"><FileArchive size={18} className="text-[#1765E8]"/> Tu as déjà un projet fait ailleurs ? Importe-le en ZIP</p>
    <p className="mt-1 text-[13px] text-[#52647B]">Un export de Lovable, Bolt, Base44… ou un site déjà compilé.</p>
    <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Que faire du ZIP">
      {MODES.map((m) => <button key={m.id} role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)} className={`rounded-xl border p-3 text-left ${mode === m.id ? "border-[#1765E8] bg-[#F5F9FF]" : "border-[#D5E3F2] bg-white"}`}>
        <span className="block text-[14px] font-semibold text-[#10243E]">{m.titre}</span>
        <span className="mt-0.5 block text-[12px] leading-snug text-[#52647B]">{m.texte}</span>
      </button>)}
    </div>
    <input ref={entree} type="file" accept=".zip,application/zip" className="hidden" onChange={(e) => importer(e.target.files?.[0])}/>
    <button onClick={() => entree.current?.click()} disabled={occupe || !workspaceId} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60">{occupe ? <Loader2 size={16} className="animate-spin"/> : <Upload size={16}/>} Choisir mon fichier ZIP</button>
    {etat?.texte && <p role="status" className={`mt-3 flex items-center gap-2 text-[14px] ${etat.ok ? "font-semibold text-[#167A3E]" : "text-[#26476F]"}`}>{etat.ok ? <Check size={16}/> : <Loader2 size={15} className="animate-spin"/>} {etat.texte}{etat.adresse && <a href={etat.adresse} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex items-center gap-1 text-[#1765E8] underline">Ouvrir <ExternalLink size={13}/></a>}</p>}
    {etat?.erreur && <p role="alert" className="mt-3 rounded-xl bg-[#FFF4E5] px-4 py-3 text-[14px] text-[#7A4A00]">{etat.erreur}</p>}
    {imports?.length > 0 && <ul className="mt-4 space-y-2 border-t border-[#EEF2F7] pt-3">{imports.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
      <span><strong>{x.nom}</strong> <span className="text-[#52647B]">· {x.mode === "site" ? (x.statut === "en_ligne" ? "en ligne tel quel" : "envoi interrompu") : "refait par Bingoo"} · {x.fichiers} fichiers</span></span>
      <span className="flex items-center gap-3">
        {x.mode === "site" && x.statut === "en_ligne" && <a href={`https://www.bingoo.fr/#/site/${x.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#1765E8]">Ouvrir <ExternalLink size={13}/></a>}
        <button onClick={() => retirer(x.id)} className="inline-flex items-center gap-1 text-[13px] text-[#52647B]" aria-label={`Retirer ${x.nom}`}><Trash2 size={14}/> Retirer</button>
      </span>
    </li>)}</ul>}
  </div>;
}
