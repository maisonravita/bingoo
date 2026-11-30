function Ecran() {
  const F = useCollection("formules");
  const [f, setF] = useState({ nom: "", email: "", telephone: "", formule: "", message: "" }), [ok, setOk] = useState(false), [busy, setBusy] = useState(false);
  if (F.loading) return html`<${ui.Loading}/>`;
  const choisie = F.rows.find((x) => x.nom === f.formule);
  const envoyer = async (e) => { e.preventDefault(); if (!choisie) { toast("Choisissez une formule", "bad"); return; } if (!f.nom || !f.email) { toast("Indiquez votre nom et votre e-mail", "bad"); return; } setBusy(true); try {
    await db.add("adherents", { nom: f.nom, email: f.email, telephone: f.telephone, formule: choisie.nom, debut: aujISO(), fin: plusMois(aujISO(), choisie.duree_mois), notes: f.message, valide: false }, { confirmation: { sujet: "Votre inscription est bien reçue", texte: "Bonjour " + f.nom + ",\n\nNous avons bien reçu votre inscription (" + choisie.nom + ", " + fmt.eur(choisie.prix) + ").\nNous la validons très vite et vous confirmons tout par e-mail.\n\nÀ bientôt !" } });
    setOk(true); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  if (ok) return html`<div class="mx-auto max-w-lg px-4 py-16 text-center"><span class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</span><h1 class="mt-4 text-2xl font-bold">Inscription envoyée</h1><p class="mt-2 text-slate-500">Un e-mail de confirmation vient de vous être envoyé. Bienvenue !</p></div>`;
  return html`<div class="mx-auto max-w-3xl px-4 py-10">
    <p class="text-sm font-semibold text-[var(--c)]">Adhésion</p><h1 class="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Rejoignez-nous</h1><p class="mt-2 text-slate-500">Choisissez votre formule et laissez vos coordonnées : nous validons votre inscription très vite.</p>
    <form onSubmit=${envoyer} class="mt-8 space-y-6">
      <div class="grid gap-3 grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">${F.rows.map((x) => html`<button type="button" onClick=${() => setF({ ...f, formule: x.nom })} aria-pressed=${f.formule === x.nom ? "true" : "false"} class=${"text-left rounded-2xl border p-5 transition " + (f.formule === x.nom ? "border-[var(--c)] ring-2 ring-[var(--c)]/20 bg-[var(--c)]/5" : "border-slate-200 bg-white hover:border-slate-300")}><p class="font-semibold">${x.nom}</p><p class="mt-2 text-3xl font-bold">${fmt.eur(x.prix)}</p><p class="text-sm text-slate-500">${x.duree_mois >= 12 ? "pour un an" : "pour " + x.duree_mois + " mois"}</p><p class="mt-2 text-sm text-slate-500">${x.description}</p></button>`)}</div>
      <div class="grid gap-3 sm:grid-cols-2"><${ui.Input} label="Nom et prénom" value=${f.nom} onInput=${(v) => setF({ ...f, nom: v })} required/><${ui.Input} label="E-mail" type="email" value=${f.email} onInput=${(v) => setF({ ...f, email: v })} required/><${ui.Input} label="Téléphone" value=${f.telephone} onInput=${(v) => setF({ ...f, telephone: v })}/></div>
      <${ui.Button} type="submit" disabled=${busy} class="w-full py-3 text-base">${busy ? "Envoi…" : "M'inscrire" + (choisie ? " · " + fmt.eur(choisie.prix) : "")}</${ui.Button}>
    </form></div>`;
}
