function Ecran() {
  const B = useCollection("biens"), L = useCollection("loyers"), C = useCollection("candidatures");
  if (B.loading || L.loading) return html`<${ui.Loading}/>`;
  const m = moisISO(), duMois = L.rows.filter((l) => l.mois === m);
  const loues = B.rows.filter((b) => b.locataire), occ = B.rows.length ? Math.round((100 * loues.length) / B.rows.length) : 0;
  const encaisse = duMois.filter((l) => l.statut === "paye").reduce((s, l) => s + (Number(l.montant) || 0), 0);
  const retards = L.rows.filter((l) => statutLoyer(l)[0] === "En retard");
  const mois6 = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() - 5 + i); const k = moisISO(d); return { label: d.toLocaleDateString("fr-FR", { month: "short" }), valeur: L.rows.filter((l) => l.mois === k && l.statut === "paye").reduce((s, l) => s + (Number(l.montant) || 0), 0) }; });
  const payes = duMois.filter((l) => l.statut === "paye").length;
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Votre parc locatif, " + moisLib(m)} actions=${html`<${ui.Button} onClick=${() => go("loyers")}>Loyers du mois</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="boite" label="Biens en gestion" valeur=${fmt.num(B.rows.length)} sous=${"Occupation " + occ + " %"}/>
      <${ui.Stat} icone="contacts" label="Locataires" valeur=${fmt.num(loues.length)} sous=${(B.rows.length - loues.length) + " bien(s) vacant(s)"}/>
      <${ui.Stat} icone="check" label="Loyers encaissés" valeur=${fmt.eur(encaisse)} sous=${payes + " / " + duMois.length + " ce mois"}/>
      <${ui.Stat} icone="alerte" label="Loyers en retard" valeur=${fmt.eur(retards.reduce((s, l) => s + (Number(l.montant) || 0), 0))} sous=${retards.length + " loyer(s)"}/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <${ui.Card} titre="Loyers encaissés"><${ui.Bar} donnees=${mois6}/></${ui.Card}>
      <${ui.Card} titre="Ce mois-ci">${duMois.length ? html`<${ui.Donut} donnees=${[{ label: "Payés", valeur: payes }, { label: "En attente", valeur: duMois.filter((l) => statutLoyer(l)[0] === "En attente").length }, { label: "En retard", valeur: duMois.filter((l) => statutLoyer(l)[0] === "En retard").length }]}/>` : html`<p class="text-sm text-slate-500">Aucun loyer ce mois.</p>`}</${ui.Card}>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <${ui.Card} titre="Loyers en retard" actions=${html`<button onClick=${() => go("loyers")} class="text-sm font-medium text-[var(--c)]">Relancer →</button>`}>${!retards.length ? html`<p class="text-sm text-slate-500">Aucun retard. Tout est payé.</p>` : html`<div class="divide-y divide-slate-100">${retards.slice(0, 5).map((l) => html`<div class="flex items-center justify-between gap-3 py-2.5"><div class="flex items-center gap-3"><${Avatar} nom=${l.locataire_nom}/><div><p class="font-medium">${l.locataire_nom}</p><p class="text-sm text-slate-500">${l.bien_nom} · ${moisLib(l.mois)}</p></div></div><span class="font-semibold text-rose-700">${fmt.eur(l.montant)}</span></div>`)}</div>`}</${ui.Card}>
      <${ui.Card} titre=${"Candidatures (" + C.rows.filter((c) => c.statut !== "refusee").length + ")"} actions=${html`<button onClick=${() => go("biens")} class="text-sm font-medium text-[var(--c)]">Biens vacants →</button>`}>${!C.rows.length ? html`<p class="text-sm text-slate-500">Aucune candidature pour l'instant.</p>` : html`<div class="divide-y divide-slate-100">${C.rows.slice(0, 5).map((c) => html`<div class="flex items-center justify-between gap-3 py-2.5"><div class="flex items-center gap-3"><${Avatar} nom=${c.nom}/><div><p class="font-medium">${c.nom}</p><p class="text-sm text-slate-500">${c.bien_nom} · revenus ${fmt.eur(c.revenus)} / mois</p></div></div><${Pill} ton=${c.statut === "retenue" ? "vert" : c.statut === "refusee" ? "gris" : "violet"}>${c.statut === "retenue" ? "Retenue" : c.statut === "refusee" ? "Refusée" : "Nouvelle"}</${Pill}></div>`)}</div>`}</${ui.Card}>
    </div>
  </${ui.Page}>`;
}
