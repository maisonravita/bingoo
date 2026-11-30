// --- Estimateur de prix : calcul partagé par le simulateur, la page publique et les demandes ---
// Prix = prix de base × quantité (si l'unité n'est pas un forfait) + options à montant fixe, puis options en pourcentage
const parUnite = (t) => t && t.unite && t.unite !== "forfait";
function calculer(t, quantite, opts) {
  if (!t) return { base: 0, fixes: 0, pourcent: 0, total: 0 };
  const q = parUnite(t) ? Math.max(0, Number(quantite) || 0) : 1;
  const base = (Number(t.prix) || 0) * q;
  const fixes = opts.filter((o) => o.type !== "pourcent").reduce((a, o) => a + (Number(o.valeur) || 0), 0);
  const pourcent = opts.filter((o) => o.type === "pourcent").reduce((a, o) => a + (Number(o.valeur) || 0), 0);
  return { base, fixes, pourcent, total: Math.round((base + fixes) * (1 + pourcent / 100)) };
}
const STATUTS = [["nouvelle", "Nouvelle", "orange"], ["contactee", "Contactée", "bleu"], ["gagnee", "Gagnée", "vert"], ["perdue", "Perdue", "gris"]];
const statutDe = (k) => STATUTS.find((s) => s[0] === k) ?? STATUTS[0];
const optionTexte = (o) => o.type === "pourcent" ? (Number(o.valeur) >= 0 ? "+" : "") + o.valeur + " %" : (Number(o.valeur) >= 0 ? "+ " : "− ") + fmt.eur(Math.abs(Number(o.valeur) || 0));
// Le choix du client, réutilisable : prestation, quantité, options cochées, et le détail du prix
function Choix({ T, O, choix, setChoix, grand }) {
  const t = T.find((x) => x.id === choix.tarif) ?? null;
  const opts = O.filter((o) => (choix.options ?? []).includes(o.id));
  const bascule = (id) => setChoix({ ...choix, options: (choix.options ?? []).includes(id) ? choix.options.filter((x) => x !== id) : [...(choix.options ?? []), id] });
  const cats = [...new Set(T.map((x) => x.categorie || V.prestas))];
  return html`<div class="space-y-6">
    ${cats.map((c) => html`<div><p class="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">${c}</p><div class="grid gap-3 grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">${T.filter((x) => (x.categorie || V.prestas) === c).map((x) => html`<button type="button" onClick=${() => setChoix({ ...choix, tarif: x.id, quantite: choix.tarif === x.id ? choix.quantite : (parUnite(x) ? 1 : 1) })} aria-pressed=${choix.tarif === x.id ? "true" : "false"} class=${"text-left rounded-2xl border p-4 transition " + (choix.tarif === x.id ? "border-[var(--c)] ring-2 ring-[var(--c)]/20 bg-[var(--c)]/5" : "border-slate-200 bg-white hover:border-slate-300")}><p class="font-semibold">${x.nom}</p>${x.description && html`<p class="mt-1 text-sm text-slate-500 line-clamp-2">${x.description}</p>`}<p class="mt-3 text-lg font-bold">${fmt.eur(x.prix)}${parUnite(x) ? html`<span class="text-sm font-normal text-slate-500"> / ${x.unite}</span>` : html`<span class="text-sm font-normal text-slate-500"> forfait</span>`}</p></button>`)}</div></div>`)}
    ${t && parUnite(t) && html`<div class="max-w-xs"><${ui.Input} label=${"Quantité (" + t.unite + ")"} type="number" min="0" value=${choix.quantite} onInput=${(v) => setChoix({ ...choix, quantite: v })}/></div>`}
    ${O.length > 0 && html`<div><p class="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Options</p><div class="flex flex-wrap gap-2">${O.map((o) => html`<button type="button" onClick=${() => bascule(o.id)} aria-pressed=${(choix.options ?? []).includes(o.id) ? "true" : "false"} class=${"rounded-full border px-4 py-2 text-sm transition " + ((choix.options ?? []).includes(o.id) ? "border-[var(--c)] bg-[var(--c)] text-white" : "border-slate-200 bg-white hover:border-slate-300")}>${o.nom} <span class="opacity-75">${optionTexte(o)}</span></button>`)}</div></div>`}
  </div>`;
}
function Total({ t, quantite, opts, children }) {
  const c = calculer(t, quantite, opts);
  return html`<div class="rounded-3xl bg-slate-900 p-6 text-white">
    <p class="text-sm text-white/60">Estimation</p>
    <p class="mt-1 text-5xl font-bold tracking-tight">${fmt.eur(c.total)}</p>
    ${t ? html`<div class="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm"><div class="flex justify-between gap-3"><span class="text-white/70">${t.nom}${parUnite(t) ? " × " + (Number(quantite) || 0) + " " + t.unite : ""}</span><span>${fmt.eur(c.base)}</span></div>${opts.map((o) => html`<div class="flex justify-between gap-3"><span class="text-white/70">${o.nom}</span><span>${optionTexte(o)}</span></div>`)}</div>` : html`<p class="mt-4 text-sm text-white/60">Choisissez une ${V.presta.toLowerCase()} pour voir le prix.</p>`}
    ${children}
  </div>`;
}
