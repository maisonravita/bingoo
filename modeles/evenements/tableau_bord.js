function Ecran() {
  const E = useCollection("evenements"), B = useCollection("billets");
  if (E.loading || B.loading) return html`<${ui.Loading}/>`;
  const auj = aujISO(), avenir = E.rows.filter((e) => e.date >= auj).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const valides = B.rows.filter((b) => b.statut !== "annule"), mois = auj.slice(0, 7);
  const recette = valides.reduce((s, b) => s + (Number(b.montant) || 0), 0), ceMois = valides.filter((b) => String(b.date).startsWith(mois));
  const remplissage = avenir.length ? Math.round(avenir.reduce((s, e) => s + Math.min(1, vendus(B.rows, e) / Math.max(1, e.places)), 0) * 100 / avenir.length) : 0;
  const semaines = Array.from({ length: 8 }, (_, i) => { const fin = new Date(); fin.setDate(fin.getDate() - 7 * (7 - i)); const deb = new Date(fin); deb.setDate(deb.getDate() - 6); const a = deb.toISOString().slice(0, 10), b2 = fin.toISOString().slice(0, 10); return { label: deb.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }), valeur: valides.filter((b) => String(b.date) >= a && String(b.date) <= b2).reduce((s, b) => s + (Number(b.quantite) || 0), 0) }; });
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Vos " + V.evenements.toLowerCase() + ", " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("pub_billetterie")}>Billetterie en ligne</${ui.Button}><${ui.Button} onClick=${() => go("evenements")}>${V.evenements}</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="agenda" label=${V.evenements + " à venir"} valeur=${fmt.num(avenir.length)}/>
      <${ui.Stat} icone="tag" label="Places vendues ce mois" valeur=${fmt.num(ceMois.reduce((s, b) => s + (Number(b.quantite) || 0), 0))}/>
      <${ui.Stat} icone="graphique" label="Recette totale" valeur=${fmt.eur(recette)}/>
      <${ui.Stat} icone="contacts" label="Remplissage moyen" valeur=${remplissage + " %"} sous="des dates à venir"/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1fr_1.3fr]">
      <${ui.Card} titre="Prochaines dates"><div class="space-y-4">${avenir.slice(0, 5).map((e) => html`<div><div class="mb-1.5 flex items-center justify-between gap-3"><div><p class="font-medium">${e.titre}</p><p class="text-xs text-slate-500">${dateLongue(e)} · ${e.lieu}</p></div><span class="text-sm font-semibold">${fmt.eur(e.prix)}</span></div><${Jauge} n=${vendus(B.rows, e)} max=${Number(e.places) || 0}/></div>`)}</div></${ui.Card}>
      <${ui.Card} titre="Places vendues par semaine"><${ui.Bar} donnees=${semaines}/></${ui.Card}>
    </div>
  </${ui.Page}>`;
}
