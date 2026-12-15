function Ecran() {
  const F = useCollection("fiches"), D = useCollection("demandes");
  if (F.loading || D.loading) return html`<${ui.Loading}/>`;
  const pub = F.rows.filter((f) => f.statut === "publiee"), aValider = F.rows.filter((f) => f.statut === "a_valider");
  const d30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), mises = D.rows.filter((d) => String(d.date) >= d30);
  const parCat = catsDe(F.rows).map((c) => ({ label: c, valeur: D.rows.filter((d) => d.categorie === c).length })).filter((x) => x.valeur).slice(0, 6);
  const semaines = Array.from({ length: 8 }, (_, i) => { const fin = new Date(); fin.setDate(fin.getDate() - 7 * (7 - i)); const deb = new Date(fin); deb.setDate(deb.getDate() - 6); const a = deb.toISOString().slice(0, 10), b = fin.toISOString().slice(0, 10); return { label: deb.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }), valeur: D.rows.filter((d) => String(d.date) >= a && String(d.date) <= b).length }; });
  const top = pub.map((f) => ({ f, n: D.rows.filter((d) => d.fiche_nom === f.nom).length })).sort((a, b) => b.n - a.n).slice(0, 5);
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Votre annuaire, " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("pub_annuaire")}>Voir l'annuaire</${ui.Button}><${ui.Button} onClick=${() => go("fiches")}>Fiches</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="contacts" label=${V.pros + " en ligne"} valeur=${fmt.num(pub.length)} sous=${villesDe(pub).length + " ville(s)"}/>
      <${ui.Stat} icone="alerte" label="Inscriptions à valider" valeur=${fmt.num(aValider.length)}/>
      <${ui.Stat} icone="message" label="Mises en relation (30 j)" valeur=${fmt.num(mises.length)}/>
      <${ui.Stat} icone="tag" label="Catégories" valeur=${fmt.num(catsDe(F.rows).length)}/>
    </div>
    ${aValider.length > 0 && html`<div class="mt-4"><${ui.Card} titre=${"Inscriptions à valider (" + aValider.length + ")"}><div class="divide-y divide-slate-100">${aValider.map((f) => html`<div class="flex flex-wrap items-center justify-between gap-3 py-2.5"><div class="flex items-center gap-3"><${Avatar} nom=${f.nom}/><div><p class="font-medium">${f.nom}</p><p class="text-sm text-slate-500">${f.categorie} · ${f.ville}</p></div></div><div class="flex gap-2"><${ui.Button} variant="secondary" onClick=${() => F.update(f.id, { statut: "masquee" })}>Refuser</${ui.Button}><${ui.Button} onClick=${async () => { await F.update(f.id, { statut: "publiee" }); if (f.email) await email({ a: f.email, sujet: "Votre fiche est en ligne", texte: "Bonjour,\n\nVotre fiche « " + f.nom + " » est maintenant visible dans l'annuaire.\n\nÀ bientôt !" }); toast("Fiche publiée"); }}>Publier</${ui.Button}></div></div>`)}</div></${ui.Card}></div>`}
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <${ui.Card} titre="Mises en relation par semaine"><${ui.Bar} donnees=${semaines}/></${ui.Card}>
      <${ui.Card} titre="Les plus demandés"><div class="divide-y divide-slate-100">${top.map(({ f, n }) => html`<div class="flex items-center justify-between gap-3 py-2"><div class="min-w-0"><p class="truncate font-medium">${f.nom}</p><p class="text-xs text-slate-500">${f.categorie} · ${f.ville}</p></div><span class="font-semibold">${n}</span></div>`)}</div></${ui.Card}>
    </div>
  </${ui.Page}>`;
}
