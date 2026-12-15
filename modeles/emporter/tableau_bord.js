function Ecran() {
  const C = useCollection("commandes"), P = useCollection("produits");
  if (C.loading || P.loading) return html`<${ui.Loading}/>`;
  const auj = aujISO(), valides = C.rows.filter((c) => c.statut !== "annulee");
  const duJour = valides.filter((c) => c.date === auj), aFaire = duJour.filter((c) => ["recue", "preparation"].includes(c.statut));
  const ca = (xs) => xs.reduce((s, c) => s + (Number(c.total) || 0), 0);
  const jours = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); const iso = d.toISOString().slice(0, 10); return { label: d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }), valeur: Math.round(ca(valides.filter((c) => c.date === iso))) }; });
  const vendus = {}; valides.forEach((c) => (c.lignes ?? []).forEach((l) => { vendus[l.nom] = (vendus[l.nom] ?? 0) + (Number(l.qte) || 0); }));
  const top = Object.entries(vendus).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, valeur]) => ({ label, valeur }));
  const heures = {}; duJour.forEach((c) => { const h = String(c.retrait).slice(0, 2) + "h"; heures[h] = (heures[h] ?? 0) + 1; });
  const prochaines = aFaire.sort((a, b) => String(a.retrait).localeCompare(String(b.retrait))).slice(0, 6);
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Vos commandes à emporter, " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("pub_commander")}>Page de commande</${ui.Button}><${ui.Button} onClick=${() => go("commandes")}>Voir les commandes</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="panier" label="Commandes aujourd'hui" valeur=${fmt.num(duJour.length)}/>
      <${ui.Stat} icone="graphique" label="Ventes aujourd'hui" valeur=${fmt.eur(ca(duJour))}/>
      <${ui.Stat} icone="horloge" label="À préparer" valeur=${fmt.num(aFaire.length)} sous="reçues ou en préparation"/>
      <${ui.Stat} icone="tag" label="Panier moyen" valeur=${fmt.eur(valides.length ? ca(valides) / valides.length : 0)}/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <${ui.Card} titre="Ventes des 14 derniers jours"><${ui.Bar} donnees=${jours}/></${ui.Card}>
      <${ui.Card} titre="Les plus commandés">${top.length ? html`<${ui.Donut} donnees=${top}/>` : html`<p class="text-sm text-slate-500">Pas encore de commande.</p>`}</${ui.Card}>
    </div>
    <div class="mt-4"><${ui.Card} titre="Prochains retraits" actions=${html`<button onClick=${() => go("commandes")} class="text-sm font-medium text-[var(--c)]">Tout voir →</button>`}>
      ${!prochaines.length ? html`<p class="text-sm text-slate-500">Rien à préparer pour l'instant.</p>` : html`<div class="divide-y divide-slate-100">${prochaines.map((c) => html`<div class="flex flex-wrap items-center justify-between gap-3 py-2.5"><div class="flex items-center gap-3"><span class="rounded-lg bg-slate-100 px-2 py-1 text-sm font-bold">${c.retrait}</span><div><p class="font-medium">${c.numero} · ${c.client_nom}</p><p class="text-sm text-slate-500">${resume(c.lignes)}</p></div></div><div class="flex items-center gap-3"><${Pill} ton=${c.statut === "recue" ? "gris" : "orange"}>${c.statut === "recue" ? "Reçue" : "En préparation"}</${Pill}><span class="font-semibold">${fmt.eur(c.total)}</span></div></div>`)}</div>`}
    </${ui.Card}></div>
  </${ui.Page}>`;
}
