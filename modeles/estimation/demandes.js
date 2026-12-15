function Ecran() {
  const D = useCollection("demandes");
  const [onglet, setOnglet] = useState("nouvelle"), [m, setM] = useState(null), [busy, setBusy] = useState(false);
  if (D.loading) return html`<${ui.Loading}/>`;
  const tri = [...D.rows].sort((a, b) => String(b.date ?? b.created_at).localeCompare(String(a.date ?? a.created_at)));
  const L = onglet === "toutes" ? tri : tri.filter((d) => (d.statut || "nouvelle") === onglet);
  const n = (k) => D.rows.filter((d) => (d.statut || "nouvelle") === k).length;
  const passer = async (d, statut) => { await D.update(d.id, { statut }); if (m?.id === d.id) setM({ ...m, statut }); toast("Demande : " + statutDe(statut)[1].toLowerCase()); };
  const ecrire = async (d) => { if (!d.client_email) { toast("Pas d'e-mail pour cette demande", "bad"); return; } setBusy(true); try { await email({ a: d.client_email, sujet: "Votre estimation : " + fmt.eur(d.total), texte: "Bonjour " + (d.client_nom || "") + ",\n\nSuite à votre demande, voici votre estimation pour " + (d.tarif_nom || "votre projet") + (d.options?.length ? " (" + d.options.join(", ") + ")" : "") + " : " + fmt.eur(d.total) + ".\n\nSouhaitez-vous que nous fixions une date ? Répondez simplement à cet e-mail.\n\nBien à vous" }); if ((d.statut || "nouvelle") === "nouvelle") await D.update(d.id, { statut: "contactee" }); toast("E-mail envoyé"); setM(null); } finally { setBusy(false); } };
  const col = [
    { cle: "client_nom", label: V.client, rendu: (d) => html`<div><p class="font-medium">${d.client_nom}</p><p class="text-xs text-slate-500">${d.client_email || d.telephone || "—"}</p></div>` },
    { cle: "tarif_nom", label: V.presta, rendu: (d) => html`<div><p>${d.tarif_nom}</p>${d.options?.length ? html`<p class="text-xs text-slate-500">+ ${d.options.join(", ")}</p>` : ""}</div>` },
    { cle: "total", label: "Estimation", rendu: (d) => html`<span class="font-semibold">${fmt.eur(d.total)}</span>` },
    { cle: "date", label: "Reçue le", rendu: (d) => fmt.date(d.date ?? d.created_at) },
    { cle: "statut", label: "Statut", rendu: (d) => { const s = statutDe(d.statut); return html`<${Pill} ton=${s[2]}>${s[1]}</${Pill}>`; } },
  ];
  return html`<${ui.Page} titre=${V.demandes} sous="Chaque estimation faite sur votre page arrive ici, avec le prix calculé." actions=${html`<${ui.Button} onClick=${() => go("simulateur")}>Nouvelle estimation</${ui.Button}>`}>
    <div class="mb-4"><${ui.Tabs} valeur=${onglet} onChange=${setOnglet} onglets=${[...STATUTS.map(([k, l]) => [k, l + " (" + n(k) + ")"]), ["toutes", "Toutes"]]}/></div>
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${L} onClick=${(d) => setM(d)} vide="Aucune demande ici pour l'instant."/></${ui.Card}>
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre=${m ? m.client_nom : ""} actions=${m && html`<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Fermer</${ui.Button}><${ui.Button} disabled=${busy || !m.client_email} onClick=${() => ecrire(m)}>Envoyer l'estimation par e-mail</${ui.Button}>`}>
      ${m && html`<div class="space-y-5">
        <div class="rounded-2xl bg-slate-900 p-5 text-white"><p class="text-sm text-white/60">Estimation</p><p class="text-4xl font-bold">${fmt.eur(m.total)}</p><p class="mt-2 text-sm text-white/70">${m.tarif_nom}${m.quantite > 1 ? " × " + m.quantite : ""}${m.options?.length ? " · " + m.options.join(", ") : ""}</p></div>
        <div class="grid gap-3 text-sm sm:grid-cols-2"><div><p class="text-slate-500">E-mail</p><p class="font-medium">${m.client_email || "—"}</p></div><div><p class="text-slate-500">Téléphone</p><p class="font-medium">${m.telephone || "—"}</p></div><div><p class="text-slate-500">Reçue le</p><p class="font-medium">${fmt.date(m.date ?? m.created_at)}</p></div><div><p class="text-slate-500">Origine</p><p class="font-medium">${m.source || "Page publique"}</p></div></div>
        ${m.message && html`<p class="rounded-xl bg-slate-50 p-3 text-sm">${m.message}</p>`}
        <div><p class="mb-2 text-sm text-slate-500">Où en est cette demande ?</p><div class="flex flex-wrap gap-2">${STATUTS.map(([k, l]) => html`<button onClick=${() => passer(m, k)} aria-pressed=${(m.statut || "nouvelle") === k ? "true" : "false"} class=${"rounded-full border px-3 py-1.5 text-sm " + ((m.statut || "nouvelle") === k ? "border-[var(--c)] bg-[var(--c)] text-white" : "border-slate-200 hover:border-slate-300")}>${l}</button>`)}</div></div>
      </div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
