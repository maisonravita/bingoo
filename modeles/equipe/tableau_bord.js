function Ecran() {
  const E = useCollection("employes"), Cr = useCollection("creneaux"), A = useCollection("absences");
  if (E.loading || Cr.loading) return html`<${ui.Loading}/>`;
  const J = joursSemaine(0), auj = aujISO(), semaine = Cr.rows.filter((c) => J.includes(c.date));
  const total = semaine.reduce((s, c) => s + heures(c), 0), contrat = E.rows.reduce((s, e) => s + (Number(e.heures_semaine) || 35), 0);
  const duJour = Cr.rows.filter((c) => c.date === auj).sort((a, b) => String(a.debut).localeCompare(String(b.debut)));
  const absents = E.rows.filter((e) => absentLe(A.rows, e.nom, auj)), demandes = A.rows.filter((a) => a.statut === "demande");
  const parJour = J.map((j) => ({ label: new Date(j + "T12:00").toLocaleDateString("fr-FR", { weekday: "short" }), valeur: Math.round(Cr.rows.filter((c) => c.date === j).reduce((s, c) => s + heures(c), 0)) }));
  const sup = E.rows.filter((e) => semaine.filter((c) => c.employe_nom === e.nom).reduce((s, c) => s + heures(c), 0) > (Number(e.heures_semaine) || 35));
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Votre équipe, " + new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} onClick=${() => go("planning")}>Planning</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="contacts" label="Au travail aujourd'hui" valeur=${fmt.num(new Set(duJour.map((c) => c.employe_nom)).size)} sous=${"sur " + E.rows.length + " personnes"}/>
      <${ui.Stat} icone="horloge" label="Heures planifiées" valeur=${fmtH(total)} sous=${"cette semaine, contrats : " + contrat + " h"}/>
      <${ui.Stat} icone="agenda" label="Absents aujourd'hui" valeur=${fmt.num(absents.length)}/>
      <${ui.Stat} icone="alerte" label="Congés à valider" valeur=${fmt.num(demandes.length)}/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <${ui.Card} titre="Aujourd'hui">${!duJour.length ? html`<p class="text-sm text-slate-500">Personne de prévu aujourd'hui.</p>` : html`<div class="space-y-2">${duJour.map((c) => html`<div class="flex items-center gap-3 rounded-2xl bg-slate-50 p-3" style=${"border-left:4px solid " + couleurDe(E.rows, c.employe_nom)}><span class="w-28 text-sm font-semibold">${c.debut} – ${c.fin}</span><span class="flex-1 font-medium">${c.employe_nom}</span><span class="text-sm text-slate-500">${c.poste || ""}</span></div>`)}${absents.map((e) => html`<div class="flex items-center gap-3 rounded-2xl border border-dashed border-slate-200 p-3 text-sm text-slate-500"><span class="w-28">Absent(e)</span><span class="flex-1">${e.nom}</span><span>${absentLe(A.rows, e.nom, auj).type}</span></div>`)}</div>`}</${ui.Card}>
      <${ui.Card} titre="Heures par jour cette semaine"><${ui.Bar} donnees=${parJour}/>${sup.length > 0 && html`<p class="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">Au-delà du contrat : ${sup.map((e) => e.nom).join(", ")}.</p>`}</${ui.Card}>
    </div>
    ${demandes.length > 0 && html`<div class="mt-4"><${ui.Card} titre="Demandes de congés" actions=${html`<button onClick=${() => go("absences")} class="text-sm font-medium text-[var(--c)]">Valider →</button>`}><div class="divide-y divide-slate-100">${demandes.slice(0, 4).map((a) => html`<div class="flex justify-between py-2 text-sm"><span class="font-medium">${a.employe_nom} · ${a.type}</span><span class="text-slate-500">du ${fmt.date(a.debut)} au ${fmt.date(a.fin)}</span></div>`)}</div></${ui.Card}></div>`}
  </${ui.Page}>`;
}
