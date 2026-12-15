function Ecran() {
  const C = useCollection("chantiers"), T = useCollection("taches"), D = useCollection("depenses");
  if (C.loading || T.loading || D.loading) return html`<${ui.Loading}/>`;
  const enCours = C.rows.filter((c) => c.statut !== "termine"), retard = enCours.filter((c) => etatDe(T.rows, c)[0] === "En retard");
  const budget = enCours.reduce((s, c) => s + (Number(c.budget) || 0), 0), dep = enCours.reduce((s, c) => s + depenseDe(D.rows, c), 0);
  const semaine = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), aFaire = T.rows.filter((t) => !t.fait && t.date && t.date <= semaine).sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(0, 7);
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Vos chantiers, " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} onClick=${() => go("chantiers")}>Chantiers</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="boite" label="Chantiers en cours" valeur=${fmt.num(enCours.length)}/>
      <${ui.Stat} icone="alerte" label="En retard" valeur=${fmt.num(retard.length)} sous="date de fin dépassée"/>
      <${ui.Stat} icone="graphique" label="Budget engagé" valeur=${fmt.eur(dep)} sous=${"sur " + fmt.eur(budget) + " prévus"}/>
      <${ui.Stat} icone="check" label="Tâches de la semaine" valeur=${fmt.num(aFaire.length)}/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <${ui.Card} titre="Avancement des chantiers"><div class="space-y-4">${enCours.map((c) => { const a = avancementDe(T.rows, c), d = depenseDe(D.rows, c), b = Number(c.budget) || 0, e = etatDe(T.rows, c); return html`<div><div class="mb-1 flex items-center justify-between gap-3"><div class="min-w-0"><p class="truncate font-medium">${c.nom}</p><p class="text-xs text-slate-500">${c.client} · fin prévue le ${fmt.date(c.fin_prevue)}</p></div><${Pill} ton=${e[1]}>${e[0]}</${Pill}></div><div class="grid grid-cols-2 gap-3 text-xs text-slate-500"><div><${Barre} v=${a}/><p class="mt-1">Avancement ${a} %</p></div><div><${Barre} v=${b ? (100 * d) / b : 0} ton=${d > b ? "bg-rose-500" : "bg-slate-400"}/><p class="mt-1">Budget ${b ? Math.round((100 * d) / b) : 0} % · ${fmt.eur(d)}</p></div></div></div>`; })}</div></${ui.Card}>
      <${ui.Card} titre="Cette semaine" actions=${html`<button onClick=${() => go("taches")} class="text-sm font-medium text-[var(--c)]">Tâches →</button>`}>${!aFaire.length ? html`<p class="text-sm text-slate-500">Rien de prévu cette semaine.</p>` : html`<div class="divide-y divide-slate-100">${aFaire.map((t) => html`<div class="flex items-center justify-between gap-3 py-2"><div class="min-w-0"><p class="truncate font-medium">${t.titre}</p><p class="truncate text-xs text-slate-500">${t.chantier_nom} · ${t.lot}</p></div><span class=${"shrink-0 text-xs " + (t.date < aujISO() ? "font-semibold text-rose-700" : "text-slate-500")}>${fmt.date(t.date)}</span></div>`)}</div>`}</${ui.Card}>
    </div>
  </${ui.Page}>`;
}
