function Ecran() {
  const A = useCollection("adherents"), F = useCollection("formules"), P = useCollection("paiements");
  const [m, setM] = useState(null), [filtre, setFiltre] = useState("tous");
  if (A.loading || F.loading) return html`<${ui.Loading}/>`;
  const L = A.rows.filter((a) => filtre === "tous" || statutDe(a)[0] === filtre).sort((x, y) => String(x.nom).localeCompare(String(y.nom), "fr"));
  const n = (k) => A.rows.filter((a) => statutDe(a)[0] === k).length;
  const nouveau = () => { const f = F.rows[0]; setM({ nom: "", email: "", telephone: "", formule: f?.nom ?? "", debut: aujISO(), fin: plusMois(aujISO(), f?.duree_mois ?? 12), notes: "", valide: true, _payer: true }); };
  const enregistrer = async () => { const { id, created_at, updated_at, _payer, ...d } = m; if (!d.nom) { toast("Le nom est obligatoire", "bad"); return; } if (id) await A.update(id, d); else { const r = await A.add(d); const f = F.rows.find((x) => x.nom === d.formule); if (_payer && f) await P.add({ adherent_id: r?.id ?? "", adherent_nom: d.nom, formule: f.nom, montant: Number(f.prix) || 0, date: aujISO(), moyen: "Sur place" }); } setM(null); toast("Enregistré"); };
  const col = [
    { cle: "nom", label: V.adherent, rendu: (a) => html`<div class="flex items-center gap-3"><${Avatar} nom=${a.nom}/><div><p class="font-medium">${a.nom}</p><p class="text-xs text-slate-500">${a.email || a.telephone || ""}</p></div></div>` },
    { cle: "formule", label: "Formule" },
    { cle: "debut", label: "Depuis le", rendu: (a) => fmt.date(a.debut) },
    { cle: "fin", label: "Jusqu'au", rendu: (a) => fmt.date(a.fin) },
    { label: "Statut", rendu: (a) => { const s = statutDe(a); return html`<${Pill} ton=${s[2]}>${s[1]}</${Pill}>`; } },
  ];
  const changeFormule = (v) => { const f = F.rows.find((x) => x.nom === v); setM({ ...m, formule: v, fin: plusMois(m.debut, f?.duree_mois ?? 12) }); };
  return html`<${ui.Page} titre=${V.adherents} sous="Toutes les adhésions, avec leur date de fin : vous voyez d'un coup d'œil qui est à jour." actions=${html`<${ui.Button} onClick=${nouveau}>Ajouter un ${V.adherent.toLowerCase()}</${ui.Button}>`}>
    <div class="mb-4"><${ui.Tabs} valeur=${filtre} onChange=${setFiltre} onglets=${[["tous", "Tous (" + A.rows.length + ")"], ["a_jour", "À jour (" + n("a_jour") + ")"], ["bientot", "À renouveler (" + n("bientot") + ")"], ["expiree", "Expirées (" + n("expiree") + ")"], ["a_valider", "À valider (" + n("a_valider") + ")"]]}/></div>
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${L} onClick=${(a) => setM({ ...a })} vide="Personne ici."/></${ui.Card}>
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre=${m?.id ? m.nom : "Ajouter un " + V.adherent.toLowerCase()} actions=${html`${m?.id && html`<${ui.Button} variant="danger" onClick=${async () => { if (confirm("Supprimer ?")) { await A.remove(m.id); setM(null); } }}>Supprimer</${ui.Button}>`}<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Annuler</${ui.Button}><${ui.Button} onClick=${enregistrer}>Enregistrer</${ui.Button}>`}>
      ${m && html`<div class="grid gap-3 sm:grid-cols-2"><div class="sm:col-span-2"><${ui.Input} label="Nom" value=${m.nom} onInput=${(v) => setM({ ...m, nom: v })}/></div><${ui.Input} label="E-mail" type="email" value=${m.email} onInput=${(v) => setM({ ...m, email: v })}/><${ui.Input} label="Téléphone" value=${m.telephone} onInput=${(v) => setM({ ...m, telephone: v })}/><${ui.Select} label="Formule" value=${m.formule} onChange=${changeFormule} options=${F.rows.map((f) => [f.nom, f.nom + " · " + fmt.eur(f.prix)])}/><${ui.Input} label="Début" type="date" value=${m.debut} onInput=${(v) => setM({ ...m, debut: v })}/><${ui.Input} label="Fin" type="date" value=${m.fin} onInput=${(v) => setM({ ...m, fin: v })}/>${!m.id && html`<label class="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked=${m._payer} onChange=${(e) => setM({ ...m, _payer: e.target.checked })}/>Cotisation payée</label>`}<div class="sm:col-span-2"><${ui.Textarea} label="Notes" value=${m.notes} onInput=${(v) => setM({ ...m, notes: v })}/></div></div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
