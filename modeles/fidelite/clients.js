function Ecran() {
  const C = useCollection("clients"), P = useCollection("passages"), R = useCollection("recompenses");
  const [m, setM] = useState(null);
  if (C.loading) return html`<${ui.Loading}/>`;
  const col = [
    { cle: "nom", label: V.client, rendu: (c) => html`<div class="flex items-center gap-3"><${Avatar} nom=${c.nom}/><div><p class="font-medium">${c.nom}</p><p class="text-xs text-slate-500">${c.email || c.telephone || ""}</p></div></div>` },
    { label: "Niveau", rendu: (c) => { const n = niveauDe(c); return html`<${Pill} ton=${n[1]}>${n[0]}</${Pill}>`; } },
    { cle: "points", label: "Points", rendu: (c) => html`<span class="font-semibold">${fmt.num(c.points)}</span>` },
    { cle: "visites", label: "Visites" },
    { cle: "depense_totale", label: "Dépensé", rendu: (c) => fmt.eur(c.depense_totale) },
    { cle: "derniere_visite", label: "Dernière visite", rendu: (c) => fmt.date(c.derniere_visite) },
  ];
  const historique = m ? [...P.rows].filter((p) => p.client_id === m.id).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 8) : [];
  const enregistrer = async () => { const { id, created_at, updated_at, ...d } = m; await C.update(id, { nom: d.nom, email: d.email, telephone: d.telephone }); setM(null); toast("Enregistré"); };
  return html`<${ui.Page} titre=${V.clients} sous="Toutes les cartes de fidélité, avec les points, les visites et ce que chacun a dépensé.">
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${[...C.rows].sort((a, b) => String(b.derniere_visite).localeCompare(String(a.derniere_visite)))} onClick=${(c) => setM({ ...c })} vide="Aucune carte pour l'instant."/></${ui.Card}>
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre=${m?.nom ?? ""} actions=${html`<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Fermer</${ui.Button}><${ui.Button} onClick=${enregistrer}>Enregistrer</${ui.Button}>`}>
      ${m && html`<div class="space-y-4"><${CarteFidelite} c=${m} R=${R.rows}/><div class="grid gap-3 sm:grid-cols-2"><div class="sm:col-span-2"><${ui.Input} label="Nom" value=${m.nom} onInput=${(v) => setM({ ...m, nom: v })}/></div><${ui.Input} label="E-mail" value=${m.email} onInput=${(v) => setM({ ...m, email: v })}/><${ui.Input} label="Téléphone" value=${m.telephone} onInput=${(v) => setM({ ...m, telephone: v })}/></div>
        <div><p class="mb-2 text-sm font-semibold">Historique</p>${!historique.length ? html`<p class="text-sm text-slate-500">Aucun passage.</p>` : historique.map((p) => html`<div class="flex justify-between border-b border-slate-100 py-1.5 text-sm"><span>${fmt.date(p.date)} · ${p.libelle}${p.montant ? " · " + fmt.eur(p.montant) : ""}</span><span class=${"font-semibold " + (p.points < 0 ? "text-rose-700" : "text-emerald-700")}>${p.points > 0 ? "+" : ""}${p.points}</span></div>`)}</div></div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
