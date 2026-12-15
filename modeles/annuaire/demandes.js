function Ecran() {
  const D = useCollection("demandes"), F = useCollection("fiches");
  const [m, setM] = useState(null), [busy, setBusy] = useState(null);
  if (D.loading || F.loading) return html`<${ui.Loading}/>`;
  const transmettre = async (d) => { const pro = F.rows.find((f) => f.nom === d.fiche_nom); if (!pro?.email) { toast("Pas d'e-mail sur la fiche de " + d.fiche_nom, "bad"); return; } setBusy(d.id); try { await email({ a: pro.email, sujet: "Nouvelle demande de " + d.nom, texte: "Bonjour,\n\nUne personne vous a trouvé dans l'annuaire et souhaite vous contacter :\n\n" + d.nom + "\n" + d.email + (d.telephone ? "\n" + d.telephone : "") + "\n\nSa demande : " + d.message + "\n\nRépondez-lui directement. Bonne journée !" }); await D.update(d.id, { transmise: true, transmise_le: aujISO() }); toast("Transmise à " + d.fiche_nom); setM(null); } finally { setBusy(null); } };
  const enAttente = D.rows.filter((d) => !d.transmise);
  const col = [
    { cle: "date", label: "Date", rendu: (d) => fmt.date(d.date) },
    { cle: "nom", label: "Visiteur", rendu: (d) => html`<div><p class="font-medium">${d.nom}</p><p class="text-xs text-slate-500">${d.email}</p></div>` },
    { cle: "fiche_nom", label: V.pro, rendu: (d) => html`<div><p>${d.fiche_nom}</p><p class="text-xs text-slate-500">${d.categorie} · ${d.ville}</p></div>` },
    { label: "Transmise", rendu: (d) => d.transmise ? html`<${Pill} ton="vert">Transmise</${Pill}>` : html`<span onClick=${(e) => e.stopPropagation()}><${ui.Button} variant="secondary" disabled=${busy === d.id} onClick=${() => transmettre(d)}>Transmettre au pro</${ui.Button}></span>` },
  ];
  return html`<${ui.Page} titre="Mises en relation" sous=${enAttente.length + " demande(s) à transmettre : un clic envoie les coordonnées du visiteur au professionnel par e-mail."}>
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${[...D.rows].sort((a, b) => String(b.date).localeCompare(String(a.date)))} onClick=${(d) => setM(d)} vide="Aucune demande pour l'instant."/></${ui.Card}>
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre=${m ? m.nom + " → " + m.fiche_nom : ""} actions=${m && html`<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Fermer</${ui.Button}>${!m.transmise && html`<${ui.Button} disabled=${busy === m.id} onClick=${() => transmettre(m)}>Transmettre au pro</${ui.Button}>`}`}>${m && html`<div class="space-y-3 text-sm"><p><span class="text-slate-500">E-mail :</span> ${m.email} · <span class="text-slate-500">Téléphone :</span> ${m.telephone || "—"}</p><p class="rounded-xl bg-slate-50 p-3">${m.message}</p></div>`}</${ui.Modal}>
  </${ui.Page}>`;
}
