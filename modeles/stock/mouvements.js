function Ecran() {
  const A = useCollection("articles"), M = useCollection("mouvements");
  const [f, setF] = useState(null), [type, setType] = useState("tous");
  if (A.loading || M.loading) return html`<${ui.Loading}/>`;
  const L = [...M.rows].filter((m) => type === "tous" || m.type === type).sort((x, y) => String(y.date).localeCompare(String(x.date)) || String(y.created_at).localeCompare(String(x.created_at)));
  const valider = async () => { const a = A.rows.find((x) => x.id === f.article); if (!a) { toast("Choisissez un " + V.article.toLowerCase(), "bad"); return; } if (await mouvement(A, M, a, f.type, f.quantite, f.motif)) { toast("Mouvement enregistré"); setF(null); } };
  const col = [
    { cle: "date", label: "Date", rendu: (m) => fmt.date(m.date) },
    { cle: "article_nom", label: V.article, rendu: (m) => html`<span class="font-medium">${m.article_nom}</span>` },
    { cle: "type", label: "Type", rendu: (m) => { const t = TYPES_MVT.find((x) => x[0] === m.type) ?? TYPES_MVT[2]; return html`<${Pill} ton=${t[2]}>${t[1]}</${Pill}>`; } },
    { cle: "quantite", label: "Quantité", rendu: (m) => html`<span class=${"font-semibold " + (Number(m.quantite) < 0 ? "text-rose-700" : "text-emerald-700")}>${Number(m.quantite) > 0 ? "+" : ""}${fmt.num(m.quantite)}</span>` },
    { cle: "stock_apres", label: "Stock après" },
    { cle: "motif", label: "Motif" },
  ];
  return html`<${ui.Page} titre="Mouvements" sous="Le journal de toutes les entrées et sorties : qui a bougé quoi, et quand." actions=${html`<${ui.Button} onClick=${() => setF({ article: A.rows[0]?.id ?? "", type: "entree", quantite: 1, motif: "" })}>Nouveau mouvement</${ui.Button}>`}>
    <div class="mb-4"><${ui.Tabs} valeur=${type} onChange=${setType} onglets=${[["tous", "Tous"], ...TYPES_MVT.map(([k, l]) => [k, l + "s"])]}/></div>
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${L} vide="Aucun mouvement."/></${ui.Card}>
    <${ui.Modal} open=${!!f} onClose=${() => setF(null)} titre="Nouveau mouvement" actions=${html`<${ui.Button} variant="secondary" onClick=${() => setF(null)}>Annuler</${ui.Button}><${ui.Button} onClick=${valider}>Enregistrer</${ui.Button}>`}>
      ${f && html`<div class="space-y-4"><div class="flex flex-wrap gap-2">${TYPES_MVT.map(([k, l]) => html`<button onClick=${() => setF({ ...f, type: k })} aria-pressed=${f.type === k ? "true" : "false"} class=${"rounded-full border px-4 py-2 text-sm " + (f.type === k ? "border-[var(--c)] bg-[var(--c)] text-white" : "border-slate-200")}>${l}</button>`)}</div>
        <${ui.Select} label=${V.article} value=${f.article} onChange=${(v) => setF({ ...f, article: v })} options=${A.rows.map((a) => [a.id, a.nom + " (" + fmt.num(a.quantite) + " en stock)"])}/>
        <div class="grid gap-3 sm:grid-cols-2"><${ui.Input} label=${f.type === "ajustement" ? "Nouvelle quantité comptée" : "Quantité"} type="number" value=${f.quantite} onInput=${(v) => setF({ ...f, quantite: v })}/><${ui.Input} label="Motif" value=${f.motif} placeholder=${f.type === "entree" ? "Livraison fournisseur" : f.type === "sortie" ? "Vente, chantier, casse…" : "Inventaire"} onInput=${(v) => setF({ ...f, motif: v })}/></div></div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
