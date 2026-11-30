function Ecran() {
  const M = useCollection("materiel"), L = useCollection("locations");
  if (M.loading || L.loading) return html`<${ui.Loading}/>`;
  const auj = aujISO(), mois = auj.slice(0, 7);
  const demandes = L.rows.filter((l) => l.statut === "demande"), sorties = L.rows.filter((l) => l.statut === "en_cours");
  const departs = L.rows.filter((l) => l.statut === "confirmee" && l.debut <= new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10)), retours = sorties.filter((l) => l.fin <= auj);
  const ca = (k) => L.rows.filter((l) => ["confirmee", "en_cours", "rendue"].includes(l.statut) && String(l.debut).startsWith(k)).reduce((s, l) => s + (Number(l.montant) || 0), 0);
  const parc = M.rows.reduce((s, m) => s + (Number(m.quantite) || 1), 0), occ = parc ? Math.round((100 * M.rows.reduce((s, m) => s + Math.min(Number(m.quantite) || 1, occupe(L.rows, m, auj)), 0)) / parc) : 0;
  const mois6 = Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(15); d.setMonth(d.getMonth() - 5 + i); return { label: d.toLocaleDateString("fr-FR", { month: "short" }), valeur: ca(d.toISOString().slice(0, 7)) }; });
  const Ligne = (l, quand) => html`<div class="flex items-center justify-between gap-3 py-2.5"><div><p class="font-medium">${l.client_nom}</p><p class="text-sm text-slate-500">${l.quantite} × ${l.materiel_nom}</p></div><span class="text-sm text-slate-500">${quand}</span></div>`;
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Votre parc, " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("pub_reserver")}>Page de réservation</${ui.Button}><${ui.Button} onClick=${() => go("planning")}>Disponibilités</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="message" label="Demandes à traiter" valeur=${fmt.num(demandes.length)}/>
      <${ui.Stat} icone="boite" label="Matériel sorti" valeur=${fmt.num(sorties.length)} sous=${"Occupation " + occ + " % aujourd'hui"}/>
      <${ui.Stat} icone="graphique" label="Chiffre du mois" valeur=${fmt.eur(ca(mois))}/>
      <${ui.Stat} icone="alerte" label="Retours attendus" valeur=${fmt.num(retours.length)} sous="à récupérer aujourd'hui ou en retard"/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-3">
      <${ui.Card} titre=${"Demandes (" + demandes.length + ")"} actions=${html`<button onClick=${() => go("locations")} class="text-sm font-medium text-[var(--c)]">Traiter →</button>`}>${demandes.length ? html`<div class="divide-y divide-slate-100">${demandes.slice(0, 5).map((l) => Ligne(l, fmt.date(l.debut)))}</div>` : html`<p class="text-sm text-slate-500">Aucune demande en attente.</p>`}</${ui.Card}>
      <${ui.Card} titre="Départs (48 h)">${departs.length ? html`<div class="divide-y divide-slate-100">${departs.slice(0, 5).map((l) => Ligne(l, fmt.date(l.debut)))}</div>` : html`<p class="text-sm text-slate-500">Aucun départ prévu.</p>`}</${ui.Card}>
      <${ui.Card} titre="Retours">${retours.length ? html`<div class="divide-y divide-slate-100">${retours.slice(0, 5).map((l) => Ligne(l, l.fin < auj ? "en retard" : "aujourd'hui"))}</div>` : html`<p class="text-sm text-slate-500">Aucun retour attendu.</p>`}</${ui.Card}>
    </div>
    <div class="mt-4"><${ui.Card} titre="Chiffre d'affaires par mois"><${ui.Bar} donnees=${mois6}/></${ui.Card}></div>
  </${ui.Page}>`;
}
