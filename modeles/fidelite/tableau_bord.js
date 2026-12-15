function Ecran() {
  const C = useCollection("clients"), P = useCollection("passages"), R = useCollection("recompenses");
  const [busy, setBusy] = useState(false);
  if (C.loading || P.loading) return html`<${ui.Loading}/>`;
  const auj = new Date(), mois = auj.toISOString().slice(0, 7), d60 = new Date(auj - 60 * 864e5).toISOString().slice(0, 10);
  const gains = P.rows.filter((p) => p.type === "gain"), utilisations = P.rows.filter((p) => p.type === "utilisation");
  const ceMois = gains.filter((p) => String(p.date).startsWith(mois));
  const actifs = C.rows.filter((c) => String(c.derniere_visite) >= d60), endormis = C.rows.filter((c) => String(c.derniere_visite) < d60 && (Number(c.visites) || 0) >= 2);
  const semaines = Array.from({ length: 8 }, (_, i) => { const fin = new Date(auj); fin.setDate(fin.getDate() - 7 * (7 - i)); const deb = new Date(fin); deb.setDate(deb.getDate() - 6); const a = deb.toISOString().slice(0, 10), b = fin.toISOString().slice(0, 10); return { label: deb.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }), valeur: gains.filter((p) => String(p.date) >= a && String(p.date) <= b).length }; });
  const meilleurs = [...C.rows].sort((a, b) => (Number(b.depense_totale) || 0) - (Number(a.depense_totale) || 0)).slice(0, 5);
  const reveiller = async () => { const cibles = endormis.filter((c) => c.email); if (!cibles.length) { toast("Aucun e-mail pour ces " + V.clients.toLowerCase(), "bad"); return; } setBusy(true); try { for (const c of cibles.slice(0, 30)) await email({ a: c.email, sujet: "Vous nous manquez !", texte: "Bonjour " + c.nom + ",\n\nCela fait un moment ! Vous avez " + c.points + " points sur votre carte de fidélité.\nPassez nous voir : ils vous attendent.\n\nÀ très bientôt !" }); toast(cibles.length + " e-mail(s) envoyé(s)"); } finally { setBusy(false); } };
  return html`<${ui.Page} titre="Tableau de bord" sous=${"Votre programme de fidélité, " + auj.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} actions=${html`<${ui.Button} onClick=${() => go("caisse")}>Passage en caisse</${ui.Button}>`}>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <${ui.Stat} icone="contacts" label=${V.clients + " inscrits"} valeur=${fmt.num(C.rows.length)} sous=${actifs.length + " venus ces 60 jours"}/>
      <${ui.Stat} icone="panier" label="Passages ce mois" valeur=${fmt.num(ceMois.length)} sous=${fmt.eur(ceMois.reduce((s, p) => s + (Number(p.montant) || 0), 0)) + " d'achats"}/>
      <${ui.Stat} icone="tag" label="Récompenses offertes" valeur=${fmt.num(utilisations.length)}/>
      <${ui.Stat} icone="horloge" label="À faire revenir" valeur=${fmt.num(endormis.length)} sous="pas venus depuis 60 jours"/>
    </div>
    <div class="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
      <${ui.Card} titre="Passages par semaine"><${ui.Bar} donnees=${semaines}/></${ui.Card}>
      <${ui.Card} titre=${"Meilleurs " + V.clients.toLowerCase()}><div class="divide-y divide-slate-100">${meilleurs.map((c) => html`<div class="flex items-center justify-between gap-3 py-2"><div class="flex items-center gap-3"><${Avatar} nom=${c.nom}/><div><p class="font-medium">${c.nom}</p><p class="text-xs text-slate-500">${c.visites} visites</p></div></div><span class="font-semibold">${fmt.eur(c.depense_totale)}</span></div>`)}</div></${ui.Card}>
    </div>
    <div class="mt-4"><${ui.Card} titre=${"À faire revenir (" + endormis.length + ")"} actions=${endormis.length > 0 && html`<${ui.Button} disabled=${busy} onClick=${reveiller}>${busy ? "Envoi…" : "Leur écrire"}</${ui.Button}>`}>
      ${!endormis.length ? html`<p class="text-sm text-slate-500">Tous vos habitués sont venus récemment.</p>` : html`<div class="flex flex-wrap gap-2">${endormis.slice(0, 12).map((c) => html`<span class="inline-flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 text-sm"><${Avatar} nom=${c.nom} taille="w-6 h-6 text-[10px]"/>${c.nom} · ${fmt.num(c.points)} pts</span>`)}</div>`}
    </${ui.Card}></div>
  </${ui.Page}>`;
}
