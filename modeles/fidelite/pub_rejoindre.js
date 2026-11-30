function Ecran() {
  const R = useCollection("recompenses");
  const [f, setF] = useState({ nom: "", email: "", telephone: "" }), [ok, setOk] = useState(false), [busy, setBusy] = useState(false);
  if (R.loading) return html`<${ui.Loading}/>`;
  const envoyer = async (e) => { e.preventDefault(); if (!f.nom || !f.email) { toast("Indiquez votre nom et votre e-mail", "bad"); return; } setBusy(true); try {
    await db.add("clients", { ...f, points: Number(V.bienvenue) || 0, visites: 0, depense_totale: 0, derniere_visite: new Date().toISOString().slice(0, 10), depuis: new Date().toISOString().slice(0, 10) }, { confirmation: { sujet: "Bienvenue dans notre programme de fidélité", texte: "Bonjour " + f.nom + ",\n\nVotre carte de fidélité est créée" + (Number(V.bienvenue) ? " avec " + V.bienvenue + " points de bienvenue" : "") + ".\nÀ chaque passage, donnez simplement votre nom ou votre e-mail : vos points s'ajoutent tout seuls.\n\nÀ très bientôt !" } });
    setOk(true); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  if (ok) return html`<div class="mx-auto max-w-lg px-4 py-16 text-center"><span class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</span><h1 class="mt-4 text-2xl font-bold">Votre carte est créée</h1><p class="mt-2 text-slate-500">Donnez votre nom à votre prochain passage : vos points s'ajoutent tout seuls.</p></div>`;
  return html`<div class="mx-auto max-w-3xl px-4 py-10">
    <div class="rounded-3xl bg-[var(--c)] p-8 text-white"><p class="text-sm text-white/70">Programme de fidélité</p><h1 class="mt-1 text-3xl font-bold sm:text-4xl">Chaque passage vous rapporte</h1><p class="mt-2 text-white/85">${V.points_par_euro || 1} point par euro dépensé${Number(V.bienvenue) ? ", et " + V.bienvenue + " points offerts à l'inscription" : ""}.</p></div>
    <h2 class="mt-8 text-lg font-semibold">Ce que vous gagnez</h2>
    <div class="mt-3 grid gap-3 grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">${[...R.rows].sort((a, b) => a.points - b.points).map((r) => html`<div class="rounded-2xl border border-slate-200 bg-white p-4"><p class="text-sm font-semibold text-[var(--c)]">${fmt.num(r.points)} points</p><p class="mt-1 font-semibold">${r.nom}</p><p class="text-sm text-slate-500">${r.description}</p></div>`)}</div>
    <form onSubmit=${envoyer} class="mt-8 space-y-3"><h2 class="text-lg font-semibold">Créer ma carte</h2><div class="grid gap-3 sm:grid-cols-2"><${ui.Input} label="Nom et prénom" value=${f.nom} onInput=${(v) => setF({ ...f, nom: v })} required/><${ui.Input} label="E-mail" type="email" value=${f.email} onInput=${(v) => setF({ ...f, email: v })} required/><${ui.Input} label="Téléphone" value=${f.telephone} onInput=${(v) => setF({ ...f, telephone: v })}/></div><${ui.Button} type="submit" disabled=${busy} class="w-full py-3 text-base">${busy ? "Création…" : "Créer ma carte de fidélité"}</${ui.Button}></form>
  </div>`;
}
