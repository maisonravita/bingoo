function Ecran() {
  const A = useCollection("adherents"), P = useCollection("paiements"), F = useCollection("formules");
  if (A.loading || P.loading) return html`<${ui.Loading}/>`;
  const n = (k) => A.rows.filter((a) => statutDe(a)[0] === k).length;
  const actifs = n("a_jour") + n("bientot"), auj = new Date(), mois = auj.toISOString().slice(0, 7);
  const encaisse = (m) => P.rows.filter((p) => String(p.date).startsWith(m)).reduce((s, p) => s + (Number(p.montant) || 0), 0);
  const mois6 = Array.from({ length: 6 }, (_, i) => { const d = new Date(auj.getFullYear(), auj.getMonth() - 5 + i, 15); return { label: d.toLocaleDateString("fr-FR", { month: "short" }), valeur: encaisse(d.toISOString().slice(0, 7)) }; });
  const parFormule = F.rows.map((f) => ({ label: f.nom, valeur: A.rows.filter((a) => a.formule === f.nom && ["a_jour", "bientot"].includes(statutDe(a)[0])).length })).filter((x) => x.valeur);
  const nouveaux = A.rows.filter((a) => String(a.debut ?? "").startsWith(mois)).length;
  const aRelancer = A.rows.filter((a) => ["bientot", "expiree"].includes(statutDe(a)[0])).sort((x, y) => String(x.fin).localeCompare(String(y.fin))).slice(0, 6);
  const aValider = A.rows.filter((a) => a.valide === false);
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Vos " + V.adherents.toLowerCase() + ", " + auj.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("pub_inscription")}>Page d'inscription</${ui.Button}><${ui.Button} onClick=${() => go("adherents")}>Ajouter</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="contacts" label=${V.adherents + " actifs"} valeur=${fmt.num(actifs)} sous=${nouveaux + " nouveau(x) ce mois"}/>
      <${ui.Stat} icone="horloge" label="À renouveler sous 30 jours" valeur=${fmt.num(n("bientot"))}/>
      <${ui.Stat} icone="alerte" label="Adhésions expirées" valeur=${fmt.num(n("expiree"))} sous="à relancer"/>
      <${ui.Stat} icone="graphique" label="Encaissé ce mois" valeur=${fmt.eur(encaisse(mois))}/>
    </div>
    ${aValider.length > 0 && html`<div class="mt-4"><${ui.Card} titre=${"Inscriptions à valider (" + aValider.length + ")"}><div class="divide-y divide-slate-100">${aValider.map((a) => html`<div class="flex flex-wrap items-center justify-between gap-3 py-2.5"><div class="flex items-center gap-3"><${Avatar} nom=${a.nom}/><div><p class="font-medium">${a.nom}</p><p class="text-sm text-slate-500">${a.formule} · ${ilya(a.created_at ?? a.debut)}</p></div></div><div class="flex gap-2"><${ui.Button} variant="secondary" onClick=${async () => { await A.remove(a.id); toast("Inscription refusée"); }}>Refuser</${ui.Button}><${ui.Button} onClick=${async () => { await A.update(a.id, { valide: true }); const f = F.rows.find((x) => x.nom === a.formule); if (f) await P.add({ adherent_id: a.id, adherent_nom: a.nom, formule: f.nom, montant: Number(f.prix) || 0, date: aujISO(), moyen: "À la validation" }); toast("Bienvenue " + a.nom); }}>Valider</${ui.Button}></div></div>`)}</div></${ui.Card}></div>`}
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <${ui.Card} titre="Cotisations encaissées"><${ui.Bar} donnees=${mois6}/></${ui.Card}>
      <${ui.Card} titre="Par formule">${parFormule.length ? html`<${ui.Donut} donnees=${parFormule}/>` : html`<p class="text-sm text-slate-500">Pas encore d'adhésion.</p>`}</${ui.Card}>
    </div>
    <div class="mt-4"><${ui.Card} titre="À relancer" actions=${html`<button onClick=${() => go("cotisations")} class="text-sm font-medium text-[var(--c)]">Relancer →</button>`}>
      ${!aRelancer.length ? html`<p class="text-sm text-slate-500">Toutes les adhésions sont à jour.</p>` : html`<div class="divide-y divide-slate-100">${aRelancer.map((a) => { const s = statutDe(a); return html`<div class="flex items-center justify-between gap-3 py-2.5"><div class="flex items-center gap-3"><${Avatar} nom=${a.nom}/><div><p class="font-medium">${a.nom}</p><p class="text-sm text-slate-500">${a.formule} · fin le ${fmt.date(a.fin)}</p></div></div><${Pill} ton=${s[2]}>${s[1]}</${Pill}></div>`; })}</div>`}
    </${ui.Card}></div>
  </${ui.Page}>`;
}
