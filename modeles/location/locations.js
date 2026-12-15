function Ecran() {
  const M = useCollection("materiel"), L = useCollection("locations");
  const [m, setM] = useState(null), [onglet, setOnglet] = useState("demande"), [busy, setBusy] = useState(false);
  if (M.loading || L.loading) return html`<${ui.Loading}/>`;
  const X = [...L.rows].filter((l) => onglet === "toutes" || l.statut === onglet).sort((a, b) => String(a.debut).localeCompare(String(b.debut)));
  const n = (k) => L.rows.filter((l) => l.statut === k).length;
  const MAIL = { confirmee: (l) => ["Votre location est confirmée", "Votre location est confirmée : " + l.quantite + " × " + l.materiel_nom + " du " + fmt.date(l.debut) + " au " + fmt.date(l.fin) + ".\nMontant : " + fmt.eur(l.montant) + (Number(l.caution) ? " · caution : " + fmt.eur(l.caution) : "") + "."], rendue: (l) => ["Merci pour votre retour", "Nous avons bien récupéré " + l.materiel_nom + (Number(l.caution) ? ". Votre caution de " + fmt.eur(l.caution) + " vous est rendue." : ".")], annulee: (l) => ["Votre demande de location", "Désolés, " + l.materiel_nom + " n'est pas disponible du " + fmt.date(l.debut) + " au " + fmt.date(l.fin) + ". N'hésitez pas à choisir d'autres dates."] };
  const passer = async (l, statut) => { const mat = M.rows.find((x) => x.id === l.materiel_id || x.nom === l.materiel_nom); if (statut === "confirmee" && mat && Array.from({ length: nbJours(l.debut, l.fin) }, (_, i) => { const d = new Date(l.debut); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); }).some((j) => occupe(L.rows.filter((x) => x.id !== l.id), mat, j) + (Number(l.quantite) || 1) > (Number(mat.quantite) || 1))) { if (!confirm("Attention : pas assez de matériel libre sur ces dates. Confirmer quand même ?")) return; } setBusy(true); try { await L.update(l.id, { statut }); if (MAIL[statut] && l.email) { const [s, t] = MAIL[statut](l); await email({ a: l.email, sujet: s, texte: "Bonjour " + l.client_nom + ",\n\n" + t + "\n\nÀ bientôt !" }); } toast(etapeL(statut)[1]); setM(null); } finally { setBusy(false); } };
  const suite = { demande: [["annulee", "Refuser", "secondary"], ["confirmee", "Confirmer", "primary"]], confirmee: [["en_cours", "Matériel sorti", "primary"]], en_cours: [["rendue", "Matériel rendu", "primary"]] };
  const col = [
    { cle: "client_nom", label: "Client", rendu: (l) => html`<div><p class="font-medium">${l.client_nom}</p><p class="text-xs text-slate-500">${l.telephone || l.email}</p></div>` },
    { cle: "materiel_nom", label: V.materiel, rendu: (l) => (l.quantite > 1 ? l.quantite + " × " : "") + l.materiel_nom },
    { cle: "debut", label: "Du", rendu: (l) => fmt.date(l.debut) },
    { cle: "fin", label: "Au", rendu: (l) => fmt.date(l.fin) },
    { cle: "montant", label: "Montant", rendu: (l) => html`<span class="font-semibold">${fmt.eur(l.montant)}</span>` },
    { label: "Étape", rendu: (l) => html`<${Pill} ton=${etapeL(l.statut)[2]}>${etapeL(l.statut)[1]}</${Pill}>` },
  ];
  return html`<${ui.Page} titre="Locations" sous="Chaque location, de la demande au retour : le client est prévenu à chaque étape.">
    <div class="mb-4"><${ui.Tabs} valeur=${onglet} onChange=${setOnglet} onglets=${[["demande", "Demandes (" + n("demande") + ")"], ["confirmee", "Confirmées (" + n("confirmee") + ")"], ["en_cours", "Sorties (" + n("en_cours") + ")"], ["rendue", "Rendues"], ["toutes", "Toutes"]]}/></div>
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${X} onClick=${(l) => setM(l)} vide="Rien ici."/></${ui.Card}>
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre=${m ? m.client_nom : ""} actions=${m && html`<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Fermer</${ui.Button}>${(suite[m.statut] ?? []).map(([k, l, v]) => html`<${ui.Button} variant=${v} disabled=${busy} onClick=${() => passer(m, k)}>${l}</${ui.Button}>`)}`}>
      ${m && html`<div class="space-y-3 text-sm"><div class="rounded-2xl bg-slate-50 p-4"><p class="text-lg font-semibold">${m.quantite} × ${m.materiel_nom}</p><p class="text-slate-500">du ${fmt.date(m.debut)} au ${fmt.date(m.fin)} · ${nbJours(m.debut, m.fin)} jour(s)</p><p class="mt-2 text-2xl font-bold">${fmt.eur(m.montant)}</p>${Number(m.caution) ? html`<p class="text-slate-500">Caution : ${fmt.eur(m.caution)}</p>` : ""}</div><p><span class="text-slate-500">Contact :</span> ${m.email} · ${m.telephone || "—"}</p>${m.message && html`<p class="rounded-xl bg-amber-50 p-3">${m.message}</p>`}</div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
