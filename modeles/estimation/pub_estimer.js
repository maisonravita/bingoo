function Ecran() {
  const T = useCollection("tarifs"), O = useCollection("options");
  const [choix, setChoix] = useState({ tarif: null, quantite: 1, options: [] }), [f, setF] = useState({ client_nom: "", client_email: "", telephone: "", message: "" }), [ok, setOk] = useState(null), [busy, setBusy] = useState(false);
  // Une offre choisie d'avance (la première au forfait) : le prix s'affiche dès l'ouverture
  useEffect(() => { if (choix.tarif || choix.vu) return; const a = T.rows.filter((x) => x.actif !== false); if (a.length) setChoix({ ...choix, tarif: (a.find((x) => !parUnite(x)) ?? a[0]).id, vu: true }); }, [T.rows.length]);
  if (T.loading || O.loading) return html`<${ui.Loading}/>`;
  const actifs = T.rows.filter((x) => x.actif !== false), opts0 = O.rows.filter((x) => x.actif !== false);
  const t = actifs.find((x) => x.id === choix.tarif) ?? null, opts = opts0.filter((o) => choix.options.includes(o.id)), total = calculer(t, choix.quantite, opts).total;
  const envoyer = async (e) => { e.preventDefault(); if (!t) { toast("Choisissez d'abord ce qui vous intéresse", "bad"); return; } if (!f.client_nom || !f.client_email) { toast("Indiquez votre nom et votre e-mail", "bad"); return; } setBusy(true); try {
    await db.add("demandes", { ...f, tarif_id: t.id, tarif_nom: t.nom, quantite: Number(choix.quantite) || 1, options: opts.map((o) => o.nom), total, statut: "nouvelle", source: "Page publique", date: new Date().toISOString().slice(0, 10) }, { confirmation: { sujet: "Votre estimation : " + fmt.eur(total), texte: "Bonjour " + f.client_nom + ",\n\nMerci pour votre demande. Voici votre estimation :\n\n" + t.nom + (parUnite(t) ? " × " + choix.quantite + " " + t.unite : "") + (opts.length ? "\nOptions : " + opts.map((o) => o.nom).join(", ") : "") + "\nTotal estimé : " + fmt.eur(total) + "\n\nNous revenons vers vous très vite pour confirmer.\n\nÀ bientôt !" } });
    setOk(total); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  if (ok != null) return html`<div class="mx-auto max-w-lg px-4 py-16 text-center"><span class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</span><h1 class="mt-4 text-2xl font-bold">Demande envoyée</h1><p class="mt-2 text-slate-500">Votre estimation de <strong class="text-slate-900">${fmt.eur(ok)}</strong> vient de vous être envoyée par e-mail. Nous vous recontactons très vite.</p></div>`;
  return html`<div class="mx-auto max-w-5xl px-4 py-10">
    <p class="text-sm font-semibold text-[var(--c)]">Simulateur de prix</p>
    <h1 class="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Votre prix en quelques clics</h1>
    <p class="mt-2 max-w-xl text-slate-500">Choisissez ce qui vous intéresse et vos options : le prix s'affiche tout de suite, sans engagement.</p>
    <div class="@container mt-8"><div class="grid gap-8 @4xl:grid-cols-[minmax(0,1fr)_360px] items-start">
      <div class="min-w-0"><${Choix} T=${actifs} O=${opts0} choix=${choix} setChoix=${setChoix} grand=${true}/></div>
      <form onSubmit=${envoyer} class="@4xl:sticky @4xl:top-4"><${Total} t=${t} quantite=${choix.quantite} opts=${opts}>
        ${t && html`<div class="mt-6 space-y-2 [&_label]:text-white/80"><input aria-label="Votre nom" placeholder="Votre nom" value=${f.client_nom} onInput=${(e) => setF({ ...f, client_nom: e.target.value })} class="w-full rounded-xl border-0 bg-white/10 px-3 py-2.5 text-sm text-white placeholder-white/50 outline-none"/><input aria-label="Votre e-mail" type="email" placeholder="Votre e-mail" value=${f.client_email} onInput=${(e) => setF({ ...f, client_email: e.target.value })} class="w-full rounded-xl border-0 bg-white/10 px-3 py-2.5 text-sm text-white placeholder-white/50 outline-none"/><input aria-label="Téléphone" placeholder="Téléphone (facultatif)" value=${f.telephone} onInput=${(e) => setF({ ...f, telephone: e.target.value })} class="w-full rounded-xl border-0 bg-white/10 px-3 py-2.5 text-sm text-white placeholder-white/50 outline-none"/>
          <button type="submit" disabled=${busy} class="mt-2 w-full rounded-xl bg-white py-3 text-sm font-semibold text-slate-900 disabled:opacity-60">${busy ? "Envoi…" : "Recevoir mon estimation"}</button></div>`}
      </${Total}></form>
    </div></div></div>`;
}
