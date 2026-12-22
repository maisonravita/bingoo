// Accueil d'un métier de sessions : ce qui attend quelqu'un d'abord, puis ce qui arrive, puis les chiffres qui aident à décider
function Ecran() {
  const S = useCollection("sessions"), I = useCollection("inscriptions"), C = useCollection("conventions"), auj = jourISO(new Date()), [vue, setVue] = useState("jour");
  if (S.loading || I.loading || C.loading) return html`<${ui.Loading}/>`;
  const inscrits = (s) => I.rows.filter((i) => i.session === s.intitule && i.statut !== "Annulé"), venir = S.rows.filter((s) => (s.date_fin || s.date_debut) >= auj && s.statut !== "Annulée").sort((a, b) => a.date_debut.localeCompare(b.date_debut));
  const signer = async (c) => { await C.update(c.id, { statut: "Signée" }); toast("Convention signée"); };
  const taches = [
    ...C.rows.filter((c) => c.statut === "À signer").map((c) => ({ id: "c" + c.id, titre: "Convention à faire signer", detail: c.entreprise + ", " + fmt.eur(c.montant), date: c.date_limite, action: ["Marquer signée", () => signer(c)] })),
    ...I.rows.filter((i) => i.statut === "Demande reçue").map((i) => ({ id: "i" + i.id, titre: "Demande d'inscription de " + i.stagiaire, detail: i.session, date: String(i.created_at).slice(0, 10), action: ["Voir la session", () => go("sessions", { id: S.rows.find((s) => s.intitule === i.session)?.id })] })),
  ];
  const prochaines = venir.slice(0, 4), mois = auj.slice(0, 7), ca = C.rows.filter((c) => c.statut === "Signée").reduce((t, c) => t + (Number(c.montant) || 0), 0), places = venir.reduce((t, s) => t + (Number(s.places) || 0), 0), pris = venir.reduce((t, s) => t + inscrits(s).length, 0);
  const onglets = html`<div class="mb-5"><${Onglets} valeur=${vue} onChange=${setVue} options=${[["jour", "À faire"], ["conventions", "Conventions"]]}/></div>`;
  if (vue === "conventions") return html`<div>${onglets}<${Gestion} col="conventions"/></div>`;
  return html`<div class="anim">${onglets}<${Entete} titre="Aujourd'hui" sous=${(taches.length ? taches.length + (taches.length > 1 ? " points" : " point") + " à régler, " : "Rien en attente, ") + venir.length + (venir.length > 1 ? " sessions" : " session") + " à venir."}><${Bouton} onClick=${() => go("sessions")}>Ouvrir le planning</${Bouton}></${Entete}>
    <div class="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"><${AFaire} taches=${taches}/>
      <${Carte} titre="Prochaines sessions"><ul class="grid gap-4">${prochaines.map((s) => { const j = Math.round((new Date(s.date_debut) - new Date(auj)) / 864e5); return html`<li key=${s.id}><button type="button" onClick=${() => go("sessions", { id: s.id })} class="w-full cursor-pointer text-left"><span class="flex flex-wrap items-baseline justify-between gap-x-3"><b class="min-w-0 break-words font-semibold">${s.intitule}</b><span class="text-sm text-slate-500">${j <= 0 ? "en cours" : j === 1 ? "demain" : "dans " + j + " jours"}</span></span><span class="mb-2 block break-words text-sm text-slate-500">${s.formateur}, ${s.lieu}</span><${Remplissage} pris=${inscrits(s).length} total=${s.places}/></button></li>`; })}</ul></${Carte}></div>
    <div class="mt-5 grid gap-4 sm:grid-cols-3"><${Kpi} icone="contacts" label="Stagiaires inscrits à venir" valeur=${pris}/><${Kpi} icone="agenda" label="Places encore libres" valeur=${Math.max(0, places - pris)}/><${Kpi} icone="carte" label="Conventions signées" valeur=${fmt.eur(ca)}/></div></div>`;
}
