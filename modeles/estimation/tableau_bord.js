function Ecran() {
  const D = useCollection("demandes"), T = useCollection("tarifs");
  if (D.loading || T.loading) return html`<${ui.Loading}/>`;
  const auj = new Date(), mois = auj.toISOString().slice(0, 7), moisAvant = new Date(auj.getFullYear(), auj.getMonth() - 1, 15).toISOString().slice(0, 7);
  const dateDe = (d) => String(d.date ?? d.created_at ?? "");
  const ce = D.rows.filter((d) => dateDe(d).startsWith(mois)), avant = D.rows.filter((d) => dateDe(d).startsWith(moisAvant));
  const fin = D.rows.filter((d) => ["gagnee", "perdue"].includes(d.statut)), taux = fin.length ? Math.round((100 * fin.filter((d) => d.statut === "gagnee").length) / fin.length) : 0;
  const somme = (xs) => xs.reduce((a, d) => a + (Number(d.total) || 0), 0);
  const gagne = somme(D.rows.filter((d) => d.statut === "gagnee" && dateDe(d).startsWith(mois)));
  const ouvertes = D.rows.filter((d) => ["nouvelle", "contactee"].includes(d.statut || "nouvelle"));
  const moyen = D.rows.length ? Math.round(somme(D.rows) / D.rows.length) : 0;
  const semaines = Array.from({ length: 8 }, (_, i) => { const fin = new Date(auj); fin.setDate(fin.getDate() - 7 * (7 - i)); const deb = new Date(fin); deb.setDate(deb.getDate() - 6); const a = deb.toISOString().slice(0, 10), b = fin.toISOString().slice(0, 10); return { label: deb.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }), valeur: D.rows.filter((d) => { const x = dateDe(d).slice(0, 10); return x >= a && x <= b; }).length }; });
  const parPresta = T.rows.map((t) => ({ label: t.nom, valeur: D.rows.filter((d) => d.tarif_id === t.id || d.tarif_nom === t.nom).length })).filter((x) => x.valeur).sort((a, b) => b.valeur - a.valeur).slice(0, 5);
  const nouvelles = [...D.rows].filter((d) => (d.statut || "nouvelle") === "nouvelle").sort((a, b) => dateDe(b).localeCompare(dateDe(a))).slice(0, 5);
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Vos estimations, " + auj.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("pub_estimer")}>Ma page publique</${ui.Button}><${ui.Button} onClick=${() => go("simulateur")}>Estimer un prix</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="message" label="Demandes ce mois" valeur=${fmt.num(ce.length)} tendance=${evol(ce.length, avant.length)}/>
      <${ui.Stat} icone="horloge" label="En cours" valeur=${fmt.eur(somme(ouvertes))} sous=${ouvertes.length + " demande(s) à suivre"}/>
      <${ui.Stat} icone="check" label="Gagné ce mois" valeur=${fmt.eur(gagne)} sous=${"Taux de réussite " + taux + " %"}/>
      <${ui.Stat} icone="tag" label="Estimation moyenne" valeur=${fmt.eur(moyen)}/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <${ui.Card} titre="Demandes par semaine"><${ui.Bar} donnees=${semaines}/></${ui.Card}>
      <${ui.Card} titre=${"Les " + V.prestas.toLowerCase() + " les plus demandées"}>${parPresta.length ? html`<${ui.Donut} donnees=${parPresta}/>` : html`<p class="text-sm text-slate-500">Pas encore de demande.</p>`}</${ui.Card}>
    </div>
    <div class="mt-4"><${ui.Card} titre=${"À rappeler (" + nouvelles.length + ")"} actions=${html`<button onClick=${() => go("demandes")} class="text-sm font-medium text-[var(--c)]">Tout voir →</button>`}>
      ${!nouvelles.length ? html`<p class="text-sm text-slate-500">Tout le monde a été recontacté. Bravo !</p>` : html`<div class="divide-y divide-slate-100">${nouvelles.map((d) => html`<div class="flex flex-wrap items-center justify-between gap-3 py-3"><div class="flex items-center gap-3"><${Avatar} nom=${d.client_nom}/><div><p class="font-medium">${d.client_nom}</p><p class="text-sm text-slate-500">${d.tarif_nom}${d.options?.length ? " + " + d.options.length + " option(s)" : ""} · ${ilya(d.created_at ?? d.date)}</p></div></div><div class="flex items-center gap-3"><span class="text-lg font-bold">${fmt.eur(d.total)}</span><${ui.Button} variant="secondary" onClick=${async () => { await D.update(d.id, { statut: "contactee" }); toast("Marquée contactée"); }}>C'est fait</${ui.Button}></div></div>`)}</div>`}
    </${ui.Card}></div>
  </${ui.Page}>`;
}
