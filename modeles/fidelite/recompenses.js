function Ecran() {
  const R = useCollection("recompenses"), P = useCollection("passages");
  const [m, setM] = useState(null);
  if (R.loading) return html`<${ui.Loading}/>`;
  const offertes = (r) => P.rows.filter((p) => p.type === "utilisation" && p.libelle === r.nom).length;
  const enregistrer = async () => { const { id, created_at, updated_at, ...d } = m; if (!d.nom) { toast("Le nom est obligatoire", "bad"); return; } d.points = Number(d.points) || 0; if (id) await R.update(id, d); else await R.add(d); setM(null); toast("Enregistré"); };
  return html`<${ui.Page} titre="Récompenses" sous=${"Ce que vos " + V.clients.toLowerCase() + " gagnent avec leurs points (" + (V.points_par_euro || 1) + " point par euro dépensé)."} actions=${html`<${ui.Button} onClick=${() => setM({ nom: "", points: 100, description: "" })}>Ajouter une récompense</${ui.Button}>`}>
    ${!R.rows.length ? html`<${ui.Empty} texte="Ajoutez une première récompense."/>` : html`<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${[...R.rows].sort((a, b) => a.points - b.points).map((r) => html`<button onClick=${() => setM({ ...r })} class="text-left rounded-3xl border border-slate-200 bg-white p-6 transition hover:shadow-md"><span class="inline-flex rounded-full bg-[var(--c)]/10 px-3 py-1 text-sm font-semibold text-[var(--c)]">${fmt.num(r.points)} points</span><p class="mt-4 text-lg font-semibold">${r.nom}</p><p class="mt-1 text-sm text-slate-500">${r.description}</p><p class="mt-4 text-sm text-slate-500">${offertes(r)} fois offerte</p></button>`)}</div>`}
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre=${m?.id ? m.nom : "Ajouter une récompense"} actions=${html`${m?.id && html`<${ui.Button} variant="danger" onClick=${async () => { if (confirm("Supprimer ?")) { await R.remove(m.id); setM(null); } }}>Supprimer</${ui.Button}>`}<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Annuler</${ui.Button}><${ui.Button} onClick=${enregistrer}>Enregistrer</${ui.Button}>`}>
      ${m && html`<div class="grid gap-3"><${ui.Input} label="Récompense" value=${m.nom} onInput=${(v) => setM({ ...m, nom: v })}/><${ui.Input} label="Points nécessaires" type="number" value=${m.points} onInput=${(v) => setM({ ...m, points: v })}/><${ui.Textarea} label="Description" value=${m.description} onInput=${(v) => setM({ ...m, description: v })}/></div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
