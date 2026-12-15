function Ecran() {
  const I = useCollection("interventions"), T = useCollection("techniciens");
  if (I.loading || T.loading) return html`<${ui.Loading}/>`;
  const auj = aujISO(), mois = auj.slice(0, 7);
  const duJour = I.rows.filter((x) => x.date === auj && x.statut !== "a_planifier").sort((a, b) => String(a.heure).localeCompare(String(b.heure)));
  const n = (k) => I.rows.filter((x) => x.statut === k).length;
  const faites = I.rows.filter((x) => ["terminee", "facturee"].includes(x.statut) && String(x.date).startsWith(mois));
  const aFacturer = I.rows.filter((x) => x.statut === "terminee");
  const mois6 = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() - 5 + i); const m = d.toISOString().slice(0, 7); return { label: d.toLocaleDateString("fr-FR", { month: "short" }), valeur: I.rows.filter((x) => ["terminee", "facturee"].includes(x.statut) && String(x.date).startsWith(m)).length }; });
  const charge = T.rows.map((t) => ({ label: t.nom, valeur: I.rows.filter((x) => x.technicien === t.nom && ["planifiee", "en_cours"].includes(x.statut)).length }));
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Vos interventions, " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("interventions")}>Toutes les interventions</${ui.Button}><${ui.Button} onClick=${() => go("planning")}>Planning</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="agenda" label="Aujourd'hui" valeur=${fmt.num(duJour.length)} sous="interventions prévues"/>
      <${ui.Stat} icone="alerte" label="À planifier" valeur=${fmt.num(n("a_planifier"))} sous="demandes en attente"/>
      <${ui.Stat} icone="check" label="Terminées ce mois" valeur=${fmt.num(faites.length)} sous=${fmt.eur(faites.reduce((s, x) => s + (Number(x.montant) || 0), 0))}/>
      <${ui.Stat} icone="panier" label="À facturer" valeur=${fmt.eur(aFacturer.reduce((s, x) => s + (Number(x.montant) || 0), 0))} sous=${aFacturer.length + " intervention(s)"}/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <${ui.Card} titre="La journée">${!duJour.length ? html`<p class="text-sm text-slate-500">Rien de prévu aujourd'hui.</p>` : html`<div class="space-y-2">${duJour.map((x) => { const e = etapeDe(x.statut); return html`<div class="flex items-center gap-3 rounded-2xl bg-slate-50 p-3" style=${"border-left:4px solid " + couleurTech(T.rows, x.technicien)}><span class="w-12 text-sm font-semibold">${x.heure}</span><div class="min-w-0 flex-1"><p class="truncate font-medium">${x.type}</p><p class="truncate text-sm text-slate-500">${x.client_nom}${x.adresse ? " · " + x.adresse : ""}</p></div><span class="hidden text-sm text-slate-500 sm:block">${x.technicien}</span><${Pill} ton=${e[2]}>${e[1]}</${Pill}></div>`; })}</div>`}</${ui.Card}>
      <${ui.Card} titre=${"Charge des " + V.techniciens.toLowerCase()}><div class="space-y-3">${charge.map((c) => html`<div><div class="flex justify-between text-sm"><span class="flex items-center gap-2"><span class="h-2.5 w-2.5 rounded-full" style=${"background:" + couleurTech(T.rows, c.label)}></span>${c.label}</span><span class="font-semibold">${c.valeur}</span></div><div class="mt-1 h-2 rounded-full bg-slate-100"><div class="h-2 rounded-full" style=${"width:" + Math.min(100, c.valeur * 10) + "%;background:" + couleurTech(T.rows, c.label)}></div></div></div>`)}</div></${ui.Card}>
    </div>
    <div class="mt-4"><${ui.Card} titre="Interventions terminées par mois"><${ui.Bar} donnees=${mois6}/></${ui.Card}></div>
  </${ui.Page}>`;
}
