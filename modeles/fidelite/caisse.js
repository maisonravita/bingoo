function Ecran() {
  const C = useCollection("clients"), R = useCollection("recompenses"), P = useCollection("passages");
  const [q, setQ] = useState(""), [cid, setCid] = useState(null), [montant, setMontant] = useState(""), [nouveau, setNouveau] = useState(null);
  // Le dernier client venu est choisi d'avance : la carte et les récompenses s'affichent tout de suite
  useEffect(() => { if (!cid && C.rows.length) setCid([...C.rows].sort((a, b) => String(b.derniere_visite).localeCompare(String(a.derniere_visite)))[0].id); }, [C.rows.length]);
  if (C.loading || R.loading) return html`<${ui.Loading}/>`;
  const ql = q.trim().toLowerCase();
  const trouves = ql ? C.rows.filter((c) => [c.nom, c.email, c.telephone].some((x) => String(x || "").toLowerCase().includes(ql))).slice(0, 6) : [...C.rows].sort((a, b) => String(b.derniere_visite).localeCompare(String(a.derniere_visite))).slice(0, 6);
  const c = C.rows.find((x) => x.id === cid);
  const crediter = async () => { const m = Number(montant) || 0; if (!c || m <= 0) { toast("Indiquez le montant de l'achat", "bad"); return; } const pts = pointsPour(m); await C.update(c.id, { points: (Number(c.points) || 0) + pts, visites: (Number(c.visites) || 0) + 1, depense_totale: (Number(c.depense_totale) || 0) + m, derniere_visite: aujISO() }); await P.add({ client_id: c.id, client_nom: c.nom, montant: m, points: pts, type: "gain", libelle: "Achat", date: aujISO() }); setMontant(""); toast("+" + pts + " points pour " + c.nom); };
  const utiliser = async (r) => { if ((Number(c.points) || 0) < r.points) return; await C.update(c.id, { points: (Number(c.points) || 0) - r.points }); await P.add({ client_id: c.id, client_nom: c.nom, montant: 0, points: -r.points, type: "utilisation", libelle: r.nom, date: aujISO() }); toast(r.nom + " offert à " + c.nom); };
  const creer = async () => { if (!nouveau?.nom) { toast("Le nom est obligatoire", "bad"); return; } const r = await C.add({ ...nouveau, points: 0, visites: 0, depense_totale: 0, derniere_visite: aujISO(), depuis: aujISO() }); setNouveau(null); if (r?.id) setCid(r.id); toast("Bienvenue " + nouveau.nom); };
  return html`<${ui.Page} titre="Passage en caisse" sous=${"Retrouvez le " + V.client.toLowerCase() + ", tapez le montant : les points s'ajoutent tout seuls (" + (V.points_par_euro || 1) + " point par euro)."} actions=${html`<${ui.Button} variant="secondary" onClick=${() => setNouveau({ nom: "", email: "", telephone: "" })}>Nouveau ${V.client.toLowerCase()}</${ui.Button}>`}>
    <div class="grid gap-6 lg:grid-cols-[1fr_380px] items-start">
      <${ui.Card}>
        <${Recherche} valeur=${q} onInput=${setQ} placeholder="Nom, e-mail ou téléphone…"/>
        <div class="mt-3 divide-y divide-slate-100">${trouves.map((x) => { const n = niveauDe(x); return html`<button onClick=${() => setCid(x.id)} class=${"flex w-full items-center justify-between gap-3 rounded-xl px-2 py-2.5 text-left " + (cid === x.id ? "bg-[var(--c)]/10" : "hover:bg-slate-50")}><div class="flex items-center gap-3"><${Avatar} nom=${x.nom}/><div><p class="font-medium">${x.nom}</p><p class="text-xs text-slate-500">${x.visites} visite(s) · ${x.telephone || x.email || ""}</p></div></div><div class="flex items-center gap-2"><${Pill} ton=${n[1]}>${n[0]}</${Pill}><span class="whitespace-nowrap font-semibold">${fmt.num(x.points)} pts</span></div></button>`; })}</div>
      </${ui.Card}>
      <div class="space-y-4">${c ? html`<${CarteFidelite} c=${c} R=${R.rows}/>
        <${ui.Card} titre="Ajouter un achat"><div class="flex gap-2"><input type="number" min="0" aria-label="Montant de l'achat" placeholder="Montant (€)" value=${montant} onInput=${(e) => setMontant(e.target.value)} class="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2"/><${ui.Button} onClick=${crediter}>Créditer${montant > 0 ? " " + pointsPour(montant) + " pts" : ""}</${ui.Button}></div></${ui.Card}>
        <${ui.Card} titre="Récompenses"><div class="space-y-2">${[...R.rows].sort((a, b) => a.points - b.points).map((r) => { const ok = (Number(c.points) || 0) >= r.points; return html`<div class="flex items-center justify-between gap-3"><div><p class="font-medium">${r.nom}</p><p class="text-xs text-slate-500">${fmt.num(r.points)} points</p></div><${ui.Button} variant=${ok ? "primary" : "secondary"} disabled=${!ok} onClick=${() => utiliser(r)}>${ok ? "Offrir" : "Bientôt"}</${ui.Button}></div>`; })}</div></${ui.Card}>`
      : html`<${ui.Empty} texte=${"Choisissez un " + V.client.toLowerCase() + " dans la liste."}/>`}</div>
    </div>
    <${ui.Modal} open=${!!nouveau} onClose=${() => setNouveau(null)} titre=${"Nouveau " + V.client.toLowerCase()} actions=${html`<${ui.Button} variant="secondary" onClick=${() => setNouveau(null)}>Annuler</${ui.Button}><${ui.Button} onClick=${creer}>Créer sa carte</${ui.Button}>`}>
      ${nouveau && html`<div class="grid gap-3 sm:grid-cols-2"><div class="sm:col-span-2"><${ui.Input} label="Nom" value=${nouveau.nom} onInput=${(v) => setNouveau({ ...nouveau, nom: v })}/></div><${ui.Input} label="E-mail" type="email" value=${nouveau.email} onInput=${(v) => setNouveau({ ...nouveau, email: v })}/><${ui.Input} label="Téléphone" value=${nouveau.telephone} onInput=${(v) => setNouveau({ ...nouveau, telephone: v })}/></div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
