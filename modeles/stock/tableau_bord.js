function Ecran() {
  const A = useCollection("articles"), M = useCollection("mouvements");
  if (A.loading || M.loading) return html`<${ui.Loading}/>`;
  const valeur = A.rows.reduce((s, a) => s + valeurDe(a), 0);
  const ruptures = A.rows.filter((a) => etatDe(a)[0] === "rupture"), bas = A.rows.filter((a) => etatDe(a)[0] === "bas");
  const auj = new Date(), d30 = new Date(auj - 30 * 864e5).toISOString().slice(0, 10);
  const sorties30 = M.rows.filter((m) => m.type === "sortie" && String(m.date) >= d30).reduce((s, m) => s + Math.abs(Number(m.quantite) || 0), 0);
  const semaines = Array.from({ length: 8 }, (_, i) => { const fin = new Date(auj); fin.setDate(fin.getDate() - 7 * (7 - i)); const deb = new Date(fin); deb.setDate(deb.getDate() - 6); const a = deb.toISOString().slice(0, 10), b = fin.toISOString().slice(0, 10); return { label: deb.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }), valeur: M.rows.filter((m) => m.type === "sortie" && String(m.date) >= a && String(m.date) <= b).reduce((s, m) => s + Math.abs(Number(m.quantite) || 0), 0) }; });
  const parCat = [...new Set(A.rows.map((a) => a.categorie || "Autres"))].map((c) => ({ label: c, valeur: Math.round(A.rows.filter((a) => (a.categorie || "Autres") === c).reduce((s, a) => s + valeurDe(a), 0)) })).filter((x) => x.valeur).sort((x, y) => y.valeur - x.valeur).slice(0, 5);
  const alertes = [...ruptures, ...bas].slice(0, 6);
  const recents = [...M.rows].sort((x, y) => String(y.created_at ?? y.date).localeCompare(String(x.created_at ?? x.date))).slice(0, 5);
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Votre stock, " + auj.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("a_commander")}>À commander</${ui.Button}><${ui.Button} onClick=${() => go("mouvements")}>Entrée ou sortie</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="boite" label="Valeur du stock" valeur=${fmt.eur(valeur)} sous=${A.rows.length + " " + V.articles.toLowerCase()}/>
      <${ui.Stat} icone="alerte" label="En rupture" valeur=${fmt.num(ruptures.length)} sous="à réapprovisionner vite"/>
      <${ui.Stat} icone="horloge" label="Stock bas" valeur=${fmt.num(bas.length)} sous="sous le seuil d'alerte"/>
      <${ui.Stat} icone="graphique" label="Sorties sur 30 jours" valeur=${fmt.num(sorties30)} sous="unités"/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <${ui.Card} titre="Sorties par semaine"><${ui.Bar} donnees=${semaines}/></${ui.Card}>
      <${ui.Card} titre="Valeur par catégorie">${parCat.length ? html`<${ui.Donut} donnees=${parCat}/>` : html`<p class="text-sm text-slate-500">Ajoutez vos prix d'achat pour voir la valeur.</p>`}</${ui.Card}>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <${ui.Card} titre=${"Alertes (" + (ruptures.length + bas.length) + ")"} actions=${html`<button onClick=${() => go("a_commander")} class="text-sm font-medium text-[var(--c)]">Préparer la commande →</button>`}>
        ${!alertes.length ? html`<p class="text-sm text-slate-500">Tout est en stock. Rien à commander.</p>` : html`<div class="divide-y divide-slate-100">${alertes.map((a) => { const e = etatDe(a); return html`<div class="flex items-center justify-between gap-3 py-2.5"><div><p class="font-medium">${a.nom}</p><p class="text-xs text-slate-500">${a.reference || ""}${a.fournisseur ? " · " + a.fournisseur : ""}</p></div><div class="flex items-center gap-3"><span class="text-sm"><strong>${fmt.num(a.quantite)}</strong> / seuil ${fmt.num(a.seuil)}</span><${Pill} ton=${e[2]}>${e[1]}</${Pill}></div></div>`; })}</div>`}
      </${ui.Card}>
      <${ui.Card} titre="Derniers mouvements" actions=${html`<button onClick=${() => go("mouvements")} class="text-sm font-medium text-[var(--c)]">Tout voir →</button>`}>
        ${!recents.length ? html`<p class="text-sm text-slate-500">Aucun mouvement pour l'instant.</p>` : html`<div class="divide-y divide-slate-100">${recents.map((m) => { const t = TYPES_MVT.find((x) => x[0] === m.type) ?? TYPES_MVT[2]; return html`<div class="flex items-center justify-between gap-3 py-2.5"><div><p class="font-medium">${m.article_nom}</p><p class="text-xs text-slate-500">${m.motif || t[1]} · ${fmt.date(m.date)}</p></div><span class=${"font-semibold " + (Number(m.quantite) < 0 ? "text-rose-700" : "text-emerald-700")}>${Number(m.quantite) > 0 ? "+" : ""}${fmt.num(m.quantite)}</span></div>`; })}</div>`}
      </${ui.Card}>
    </div>
  </${ui.Page}>`;
}
