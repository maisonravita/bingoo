function Ecran() {
  const T = useCollection("tarifs"), O = useCollection("options"), D = useCollection("demandes");
  const [choix, setChoix] = useState({ tarif: null, quantite: 1, options: [] }), [m, setM] = useState(null), [busy, setBusy] = useState(false);
  // Une offre choisie d'avance (la première au forfait) : le prix s'affiche dès l'ouverture
  useEffect(() => { if (choix.tarif || choix.vu) return; const a = T.rows.filter((x) => x.actif !== false); if (a.length) setChoix({ ...choix, tarif: (a.find((x) => !parUnite(x)) ?? a[0]).id, vu: true }); }, [T.rows.length]);
  if (T.loading || O.loading) return html`<${ui.Loading}/>`;
  const actifs = T.rows.filter((x) => x.actif !== false), opts0 = O.rows.filter((x) => x.actif !== false);
  const t = actifs.find((x) => x.id === choix.tarif) ?? null, opts = opts0.filter((o) => choix.options.includes(o.id));
  const enregistrer = async () => { if (!m?.client_nom) { toast("Indiquez au moins le nom du " + V.client.toLowerCase(), "bad"); return; } setBusy(true); try {
    await D.add({ client_nom: m.client_nom, client_email: m.client_email || "", telephone: m.telephone || "", tarif_id: t.id, tarif_nom: t.nom, quantite: Number(choix.quantite) || 1, options: opts.map((o) => o.nom), total: calculer(t, choix.quantite, opts).total, statut: "contactee", source: "Simulateur", message: m.message || "", date: new Date().toISOString().slice(0, 10) });
    toast("Estimation enregistrée dans les demandes"); setM(null); setChoix({ tarif: null, quantite: 1, options: [], vu: true }); } finally { setBusy(false); } };
  return html`<${ui.Page} titre="Estimer un prix" sous="Le calcul en direct, pendant que vous parlez avec votre client." actions=${html`<${ui.Button} variant="secondary" onClick=${() => go("pub_estimer")}>Voir ma page publique</${ui.Button}>`}>
    ${!actifs.length ? html`<${ui.Empty} texte="Ajoutez d'abord vos tarifs pour pouvoir estimer un prix."/>` : html`<div class="@container"><div class="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_340px] items-start">
      <div class="min-w-0"><${ui.Card}><${Choix} T=${actifs} O=${opts0} choix=${choix} setChoix=${setChoix}/></${ui.Card}></div>
      <div class="@4xl:sticky @4xl:top-4"><${Total} t=${t} quantite=${choix.quantite} opts=${opts}>${t && html`<button onClick=${() => setM({ client_nom: "", client_email: "", telephone: "", message: "" })} class="mt-6 w-full rounded-xl bg-white py-3 text-sm font-semibold text-slate-900">Enregistrer pour un ${V.client.toLowerCase()}</button>`}</${Total}></div>
    </div></div>`}
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre="Enregistrer l'estimation" actions=${html`<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Annuler</${ui.Button}><${ui.Button} disabled=${busy} onClick=${enregistrer}>Enregistrer</${ui.Button}>`}>
      ${m && html`<div class="grid gap-3 sm:grid-cols-2"><div class="sm:col-span-2"><${ui.Input} label="Nom" value=${m.client_nom} onInput=${(v) => setM({ ...m, client_nom: v })}/></div><${ui.Input} label="E-mail" type="email" value=${m.client_email} onInput=${(v) => setM({ ...m, client_email: v })}/><${ui.Input} label="Téléphone" value=${m.telephone} onInput=${(v) => setM({ ...m, telephone: v })}/><div class="sm:col-span-2"><${ui.Textarea} label="Note" value=${m.message} onInput=${(v) => setM({ ...m, message: v })}/></div></div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
