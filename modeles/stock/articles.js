function Ecran() {
  const A = useCollection("articles"), M = useCollection("mouvements"), F = useCollection("fournisseurs");
  const [m, setM] = useState(null), [filtre, setFiltre] = useState("tous");
  if (A.loading) return html`<${ui.Loading}/>`;
  const L = A.rows.filter((a) => filtre === "tous" || etatDe(a)[0] === filtre).sort((x, y) => String(x.nom).localeCompare(String(y.nom), "fr"));
  const n = (k) => A.rows.filter((a) => etatDe(a)[0] === k).length;
  const enregistrer = async () => { const { id, created_at, updated_at, ...d } = m; if (!d.nom) { toast("Le nom est obligatoire", "bad"); return; } for (const k of ["quantite", "seuil", "prix_achat", "prix_vente"]) d[k] = Number(d[k]) || 0; if (id) await A.update(id, d); else await A.add(d); setM(null); toast("Enregistré"); };
  const vite = async (a, type) => { if (await mouvement(A, M, a, type, 1, type === "entree" ? "Ajout rapide" : "Retrait rapide")) toast((type === "entree" ? "+1 " : "−1 ") + a.nom); };
  const col = [
    { cle: "nom", label: V.article, rendu: (a) => html`<div><p class="font-medium">${a.nom}</p><p class="text-xs text-slate-500">${[a.reference, a.categorie].filter(Boolean).join(" · ")}</p></div>` },
    { cle: "emplacement", label: "Emplacement" },
    { cle: "quantite", label: "Quantité", rendu: (a) => html`<div class="flex items-center gap-2" onClick=${(e) => e.stopPropagation()}><button aria-label=${"Retirer un " + a.nom} onClick=${() => vite(a, "sortie")} class="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50">−</button><span class="min-w-[3ch] text-center font-semibold">${fmt.num(a.quantite)}</span><button aria-label=${"Ajouter un " + a.nom} onClick=${() => vite(a, "entree")} class="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 hover:bg-slate-50">+</button><span class="text-xs text-slate-500">${a.unite || ""}</span></div>` },
    { cle: "seuil", label: "Seuil" },
    { cle: "prix_achat", label: "Valeur", rendu: (a) => fmt.eur(valeurDe(a)) },
    { label: "État", rendu: (a) => { const e = etatDe(a); return html`<${Pill} ton=${e[2]}>${e[1]}</${Pill}>`; } },
  ];
  return html`<${ui.Page} titre=${V.articles} sous="Tout ce que vous avez en stock, avec + et − pour noter une entrée ou une sortie en un clic." actions=${html`<${ui.Button} onClick=${() => setM({ nom: "", reference: "", categorie: "", quantite: 0, seuil: 5, unite: "pièce", prix_achat: 0, prix_vente: 0, emplacement: "", fournisseur: F.rows[0]?.nom ?? "" })}>Ajouter un ${V.article.toLowerCase()}</${ui.Button}>`}>
    <div class="mb-4"><${ui.Tabs} valeur=${filtre} onChange=${setFiltre} onglets=${[["tous", "Tous (" + A.rows.length + ")"], ["rupture", "En rupture (" + n("rupture") + ")"], ["bas", "Stock bas (" + n("bas") + ")"], ["ok", "En stock (" + n("ok") + ")"]]}/></div>
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${L} onClick=${(a) => setM({ ...a })} vide="Rien ici."/></${ui.Card}>
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre=${m?.id ? m.nom : "Ajouter un " + V.article.toLowerCase()} actions=${html`${m?.id && html`<${ui.Button} variant="danger" onClick=${async () => { if (confirm("Supprimer ?")) { await A.remove(m.id); setM(null); } }}>Supprimer</${ui.Button}>`}<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Annuler</${ui.Button}><${ui.Button} onClick=${enregistrer}>Enregistrer</${ui.Button}>`}>
      ${m && html`<div class="grid gap-3 sm:grid-cols-2"><div class="sm:col-span-2"><${ui.Input} label="Nom" value=${m.nom} onInput=${(v) => setM({ ...m, nom: v })}/></div><${ui.Input} label="Référence" value=${m.reference} onInput=${(v) => setM({ ...m, reference: v })}/><${ui.Input} label="Catégorie" value=${m.categorie} onInput=${(v) => setM({ ...m, categorie: v })}/><${ui.Input} label="Quantité en stock" type="number" value=${m.quantite} onInput=${(v) => setM({ ...m, quantite: v })}/><${ui.Input} label="Seuil d'alerte" type="number" value=${m.seuil} onInput=${(v) => setM({ ...m, seuil: v })}/><${ui.Input} label="Unité" value=${m.unite} onInput=${(v) => setM({ ...m, unite: v })}/><${ui.Input} label="Emplacement" value=${m.emplacement} onInput=${(v) => setM({ ...m, emplacement: v })}/><${ui.Input} label="Prix d'achat (€)" type="number" value=${m.prix_achat} onInput=${(v) => setM({ ...m, prix_achat: v })}/><${ui.Input} label="Prix de vente (€)" type="number" value=${m.prix_vente} onInput=${(v) => setM({ ...m, prix_vente: v })}/><div class="sm:col-span-2"><${ui.Select} label="Fournisseur" value=${m.fournisseur} onChange=${(v) => setM({ ...m, fournisseur: v })} options=${[["", "—"], ...F.rows.map((f) => [f.nom, f.nom])]}/></div></div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
