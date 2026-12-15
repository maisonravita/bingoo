function Ecran() {
  const C = useCollection("clients"), P = useCollection("pieces"), D = useCollection("documents");
  if (C.loading || P.loading) return html`<${ui.Loading}/>`;
  const attendues = P.rows.filter((p) => p.statut !== "recue"), retard = attendues.filter((p) => p.echeance && p.echeance < aujISO());
  const recues7 = P.rows.filter((p) => p.statut === "recue" && String(p.recue_le) >= new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10));
  const termines = C.rows.filter((c) => c.etape === etapesDe().slice(-1)[0]).length;
  const parEtape = etapesDe().map((e) => ({ label: e, valeur: C.rows.filter((c) => c.etape === e).length })).filter((x) => x.valeur);
  const bloques = C.rows.map((c) => ({ c, n: piecesDe(attendues, c).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 6);
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Vos dossiers, " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("pub_deposer")}>Page de dépôt</${ui.Button}><${ui.Button} onClick=${() => go("pieces")}>Pièces à fournir</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="contacts" label=${V.clients + " suivis"} valeur=${fmt.num(C.rows.length)} sous=${termines + " dossier(s) terminé(s)"}/>
      <${ui.Stat} icone="horloge" label="Pièces attendues" valeur=${fmt.num(attendues.length)} sous=${retard.length + " en retard"}/>
      <${ui.Stat} icone="check" label="Reçues cette semaine" valeur=${fmt.num(recues7.length)}/>
      <${ui.Stat} icone="fichier" label="Documents partagés" valeur=${fmt.num(D.rows.length)}/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <${ui.Card} titre="Dossiers bloqués par des pièces manquantes" actions=${html`<button onClick=${() => go("pieces")} class="text-sm font-medium text-[var(--c)]">Relancer →</button>`}>${!bloques.length ? html`<p class="text-sm text-slate-500">Aucune pièce en attente.</p>` : html`<div class="space-y-3">${bloques.map(({ c, n }) => html`<div class="rounded-2xl bg-slate-50 p-3"><div class="mb-2 flex items-center justify-between gap-3"><div class="flex items-center gap-3"><${Avatar} nom=${c.nom}/><div><p class="font-medium">${c.nom}</p><p class="text-xs text-slate-500">${c.dossier}</p></div></div><${Pill} ton="orange">${n} pièce(s)</${Pill}></div><${Progression} c=${c}/></div>`)}</div>`}</${ui.Card}>
      <${ui.Card} titre="Dossiers par étape">${parEtape.length ? html`<${ui.Donut} donnees=${parEtape}/>` : html`<p class="text-sm text-slate-500">Aucun dossier.</p>`}</${ui.Card}>
    </div>
  </${ui.Page}>`;
}
