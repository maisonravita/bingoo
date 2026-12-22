// ---------------------------------------------------------------- Page de vente « Design Engine »
// Quatre compositions, choisies par la direction artistique. Le produit montré est le VRAI écran du SaaS, avec ses données d'exemple,
// jamais une maquette dessinée. Source : modeles/_site.js (généré dans src/lib/siteProCode.js par scripts/modeles.mjs).
const COMPOSITION = { salon: "editorial", terroir: "editorial", carnet: "editorial", atelier: "bloc", logis: "bloc", club: "bloc", cabinet: "clair", clinique: "clair", campus: "clair", studio: "nuit", signal: "nuit", pilotage: "nuit" };
const COMPO = COMPOSITION[S.direction?.id] ?? "clair";
// Un exemple n'expose jamais une vraie personne : adresses, téléphones, IBAN et numéros sont remplacés, même si l'exemple en contenait
const FICTIF = (k, v) => typeof v === "string" ? v.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, (m) => m.split("@")[0].replace(/[^a-z.]/gi, "").slice(0, 24) + "@exemple.fr").replace(/\bFR\d{2}(?: ?[\dA-Z]{4}){5} ?[\dA-Z]{3}\b/g, "FR76 0000 0000 0000").replace(/(?:\+33|0033|0)[ .]?[1-9](?:[ .-]?\d{2}){4}\b/g, "06 00 00 00 00") : Array.isArray(v) ? v.map((x) => FICTIF(k, x)) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([c, x]) => [c, FICTIF(c, x)])) : v;
// Données d'exemple en mémoire, en lecture seule : la page de vente n'interroge jamais le serveur
let VITRINE = null;
const donneesVitrine = () => {
  if (VITRINE) return VITRINE;
  const refs = new Map(), out = {}; let n = 0;
  for (const [col, xs] of Object.entries(recaler(S.demo ?? {}, S.demo_ancre))) out[col] = (Array.isArray(xs) ? xs : []).slice(0, 40).map((x, i) => { const id = "d" + (++n); if (x?.ref != null) refs.set(String(x.ref), id); return { ...FICTIF("", x), id, created_at: new Date(Date.now() - i * 5e7).toISOString() }; });
  for (const xs of Object.values(out)) for (const x of xs) for (const k of Object.keys(x)) if (k !== "ref" && /_id$/.test(k) && refs.has(String(x[k]))) x[k] = refs.get(String(x[k]));
  return (VITRINE = out);
};
// ui.Fiches et les autres briques lisent les données par le chemin commun : la page de vente leur répond ici
const lireVitrine = (action, b) => action === "get" ? dbVitrine.get(b.col, b.id) : /^(public-)?list$/.test(action) ? dbVitrine.list(b.col, b.where) : {};
const rien = async () => ({}), dbVitrine = { list: async (c, w) => (donneesVitrine()[c] ?? []).filter((x) => Object.entries(w ?? {}).every(([k, v]) => String(x[k]) === String(v))), get: async (c, id) => (donneesVitrine()[c] ?? []).find((x) => x.id === id) ?? null, add: rien, update: rien, remove: rien };
class SansCasse extends Component { componentDidCatch() { this.setState({ non: true }); } render() { return this.state.non ? this.props.repli : this.props.children; } }
function EcranVivant({ e, haut = 640, menu = true }) {
  const boite = useRef(null), dedans = useRef(null), [l, setL] = useState(0), [plein, setPlein] = useState(0), petit = typeof innerWidth === "number" && innerWidth < 640;
  const base = petit ? 420 : menu ? 1200 : 980;
  useEffect(() => { const m = () => boite.current && setL(boite.current.clientWidth); m(); addEventListener("resize", m); return () => removeEventListener("resize", m); }, []);
  // La hauteur suit le contenu réel : jamais de grand vide sous un écran court
  useEffect(() => { const n = dedans.current; if (!n || typeof ResizeObserver !== "function") return; const o = new ResizeObserver(() => setPlein(n.offsetHeight)); o.observe(n); return () => o.disconnect(); }, []);
  const C = useMemo(() => { try { return e.f({ ...ctx, db: dbVitrine, useCollection: mkUseCollection(dbVitrine), go: () => {}, toast: () => {}, ia: refuse, email: refuse, annulerEmail: refuse, emailsEnvoyes: async () => [], lienAgenda: refuse, pdf: () => {}, user: { id: "v", nom: "Camille Martin", email: "camille@exemple.fr" }, params: null }); } catch (x) { return null; } }, [e]);
  const repli = html`<${MiniEcran} e=${e}/>`;
  if (S.importe) return null; // projet importé : ses exemples peuvent venir d'un vrai fichier client
  if (!C) return repli;
  const k = l / base || 0.001;
  haut = plein ? Math.max(petit ? 300 : 360, Math.min(haut, plein + 48)) : haut;
  return html`<${SansCasse} repli=${repli}><div ref=${boite} aria-hidden="true" inert class="sp-ecran pointer-events-none select-none relative w-full overflow-hidden text-left" style=${"height:" + Math.round(haut * k) + "px"}>
    <div class="sp-ecran-in absolute left-0 top-0 flex" style=${"width:" + base + "px;height:" + haut + "px;transform:scale(" + k + ");transform-origin:0 0;background:var(--ds-bg);color:var(--ds-fg)"}>
      ${menu && !petit && html`<div class="w-52 shrink-0 p-4" style=${COMPO === "nuit" ? "background:var(--ds-fg);color:var(--ds-bg)" : COMPO === "bloc" ? "background:var(--c);color:#fff" : "border-right:1px solid var(--ds-border)"}><p class="fh mb-6 flex items-center gap-2 font-bold"><${Logo} taille="w-7 h-7" clair=${COMPO !== "clair" && COMPO !== "editorial"}/>${S.nom}</p>${ECRANS.filter((x) => !x.public).map((x) => html`<p class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium" style=${x.id === e.id ? "background:color-mix(in srgb,currentColor 14%,transparent)" : "opacity:.72"}><${Icone} nom=${x.icone} class="w-4 h-4 shrink-0"/>${x.titre}</p>`)}</div>`}
      <div class="min-w-0 flex-1 overflow-hidden p-6"><div ref=${dedans}><${C} user=${{ id: "v", nom: "Camille Martin", email: "camille@exemple.fr" }} params=${null} espace="Atelier Exemple"/></div></div>
    </div></div></${SansCasse}>`;
}
function SitePro({ onAuth }) {
  useState(() => { VITRINE_ACTIVE = true; }); useEffect(() => () => { VITRINE_ACTIVE = false; }, []);
  useEffect(() => { if (!B.apercu) call("vue", { variante: VARIANTE, source: B.source }).catch(() => {}); }, []);
  const f = formulesPleines(S.formules ?? []), prives = ECRANS.filter((e) => !e.public && e.f);
  const secs0 = (S.page?.sections ?? []).filter((s) => s && s.type);
  const der = secs0.map((s) => s.type).lastIndexOf("cta");
  const secs = f.length && !secs0.some((s) => s.type === "tarifs") ? (der > 0 ? [...secs0.slice(0, der), { type: "tarifs" }, ...secs0.slice(der)] : [...secs0, { type: "tarifs" }]) : secs0;
  const essai = ESSAI ? "Essayer " + ESSAI + " jours gratuits" : "Commencer gratuitement";
  const Btn = ({ s, clair, large }) => html`<button onClick=${() => onAuth("signup")} class=${cls("sp-btn inline-flex min-h-[48px] items-center justify-center rounded-xl px-6 text-base font-semibold transition hover:opacity-90", large && "w-full")} style=${clair ? "background:var(--ds-bg);color:var(--ds-fg)" : "background:var(--c);color:var(--ds-onc)"}>${s?.bouton || essai}</button>`;
  const H2 = ({ children, c }) => html`<h2 class=${cls("fh sp-h2", c)}>${children}</h2>`;
  const L = "mx-auto w-full max-w-[1180px] px-5 sm:px-8", items = (s) => (s.items ?? []).filter((x) => x && (x.titre || x.texte));
  const Cadre = ({ e, haut, c, menu }) => html`<div class=${cls("overflow-hidden rounded-2xl", c)} style="border:1px solid var(--ds-border);background:var(--ds-bg)"><${EcranVivant} e=${e} haut=${haut} menu=${menu}/></div>`;
  let suivant = 1; // le premier écran est dans le haut de page ; chaque écran n'est montré qu'une fois
  const vus = new Set(), ancre = (t) => { if (!["fonctions", "tarifs", "faq"].includes(t) || vus.has(t)) return undefined; vus.add(t); return t; };
  const Lignes = ({ xs }) => html`<dl class="sp-lignes">${xs.map((x) => html`<div class="grid gap-x-10 gap-y-1 py-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"><dt class="fh text-lg font-semibold leading-snug">${x.titre}</dt><dd class="sp-doux leading-relaxed">${x.texte}</dd></div>`)}</dl>`;
  const Colonnes = ({ xs }) => html`<div class=${cls("grid gap-x-8 gap-y-10 sm:grid-cols-2", xs.length % 3 === 0 && "lg:grid-cols-3", xs.length % 4 === 0 && "lg:grid-cols-4")}>${xs.map((x) => html`<div style="border-top:3px solid var(--c)" class="pt-4"><p class="fh text-lg font-semibold leading-snug">${x.titre}</p><p class="sp-doux mt-2 leading-relaxed">${x.texte}</p></div>`)}</div>`;
  const enLignes = COMPO === "editorial" || COMPO === "clair";
  // Mosaïque (d'après Bento Grid, Magic UI, MIT) : des cases de tailles différentes, la première porte l'essentiel ; sans animation au survol
  const CASES = { 4: [4, 2, 2, 4], 5: [3, 3, 2, 2, 2], 6: [4, 2, 2, 2, 2, 6] };
  const Mosaique = ({ xs }) => { const ic = iconesUniques(xs); return html`<div class="grid gap-3 lg:grid-cols-6">${xs.map((x, k) => { const large = CASES[xs.length][k] > 3; return html`<div class=${cls("flex flex-col justify-between gap-8 rounded-2xl p-6", { 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4", 6: "lg:col-span-6" }[CASES[xs.length][k]])} style=${k === 0 ? "background:var(--c);color:var(--ds-onc)" : large ? "background:color-mix(in srgb,var(--c) 9%,var(--ds-card))" : "background:var(--ds-card);border:1px solid var(--ds-border)"}><${Icone} nom=${ic[k]} class=${large || k === 0 ? "h-9 w-9" : "h-7 w-7"}/><div><p class=${cls("fh font-semibold leading-snug", large || k === 0 ? "text-2xl" : "text-lg")}>${x.titre}</p><p class=${cls("mt-2 max-w-[52ch] leading-relaxed", k !== 0 && "sp-doux")}>${x.texte}</p></div></div>`; })}</div>`; };
  const Liste = ({ xs }) => enLignes ? html`<${Lignes} xs=${xs}/>` : CASES[xs.length] && xs.every((x) => x.titre && x.texte) ? html`<${Mosaique} xs=${xs}/>` : html`<${Colonnes} xs=${xs}/>`;
  const rendre = (s, i) => {
    const id = ancre(s.type), xs = items(s), fondu = i % 2 === 0 && COMPO !== "editorial" ? "sp-fondu" : "";
    if (s.type === "hero") {
      const t = s.titre || S.slogan || S.pitch, d = s.texte || S.pitch, e = prives[0];
      const note = ESSAI ? "Sans carte bancaire. Sans engagement." : "Sans engagement.";
      if (COMPO === "editorial") return html`<section><div class=${L + " pt-12 pb-20 sm:pt-20"}><div class="grid items-end gap-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]"><h1 class="fh sp-h1">${t}</h1><div class="pb-2"><p class="sp-doux text-lg leading-relaxed">${d}</p><div class="mt-6"><${Btn} s=${s}/></div><p class="sp-doux mt-3 text-sm">${note}</p></div></div>${e && html`<${Cadre} e=${e} haut=${660} c="mt-14"/>`}</div></section>`;
      if (COMPO === "bloc") return html`<section style="background:linear-gradient(var(--c),var(--c)) top/100% calc(100% - 9rem) no-repeat"><div class=${L + " pt-14 pb-16 sm:pt-20"}><div class="max-w-3xl" style="color:var(--ds-onc)"><h1 class="fh sp-h1">${t}</h1><p class="mt-6 max-w-xl text-lg leading-relaxed" style="opacity:.88">${d}</p><div class="mt-8 flex flex-wrap items-center gap-5"><${Btn} s=${s} clair/><p class="text-sm" style="opacity:.88">${note}</p></div></div>${e && html`<${Cadre} e=${e} haut=${640} c="mt-14"/>`}</div></section>`;
      if (COMPO === "nuit") return html`<section class="overflow-hidden" style="background:var(--ds-fg);color:var(--ds-bg)"><div class=${L + " pt-14 sm:pt-20"}><div class="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end"><h1 class="fh sp-h1">${t}</h1><div><p class="text-lg leading-relaxed" style="opacity:.8">${d}</p><div class="mt-6 flex flex-wrap items-center gap-5"><${Btn} s=${s}/><p class="text-sm" style="opacity:.75">${note}</p></div></div></div>${e && html`<${Cadre} e=${e} haut=${560} c="mt-14 !rounded-b-none !border-0"/>`}</div></section>`;
      return html`<section class="overflow-hidden"><div class=${L + " grid items-center gap-12 pt-12 pb-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:pt-16"}><div><h1 class="fh sp-h1 sp-h1-court">${t}</h1><p class="sp-doux mt-5 text-lg leading-relaxed">${d}</p><div class="mt-8"><${Btn} s=${s}/></div><p class="sp-doux mt-3 text-sm">${note}</p></div>${e && html`<div class="lg:-mr-[22%]"><${Cadre} e=${e} haut=${760}/></div>`}</div></section>`;
    }
    if (s.type === "fonctions") {
      if (!xs.length) return null;
      const e1 = prives[suivant] ? prives[suivant++] : null, e2 = xs.length > 4 && prives[suivant] ? prives[suivant++] : null;
      const tete = html`<${H2} c="max-w-3xl">${s.titre}</${H2}>${s.texte && html`<p class="sp-doux mt-4 max-w-2xl text-lg">${s.texte}</p>`}`;
      const bloc = (e, ys, inv) => html`<div class="mt-12 grid items-center gap-10 lg:grid-cols-12"><div class=${cls("lg:col-span-7", inv && "lg:order-2")}><${Cadre} e=${e} haut=${620} menu=${false}/></div><div class="space-y-7 lg:col-span-5">${ys.map((x) => html`<div><p class="fh text-xl font-semibold leading-snug">${x.titre}</p><p class="sp-doux mt-1.5 leading-relaxed">${x.texte}</p></div>`)}</div></div>`;
      const n1 = e1 ? Math.min(3, xs.length) : 0, n2 = e2 ? n1 + Math.min(3, xs.length - n1) : n1, reste = xs.slice(n2);
      return html`<section id=${id} class=${cls("py-20", fondu)}><div class=${L}>${tete}${e1 && bloc(e1, xs.slice(0, n1), COMPO === "clair")}${e2 && bloc(e2, xs.slice(n1, n2), COMPO !== "clair")}${reste.length > 0 && html`<div class="mt-12"><${Liste} xs=${reste}/></div>`}</div></section>`;
    }
    if (s.type === "etapes") {
      if (!xs.length) return null;
      return html`<section class=${cls("py-20", fondu)}><div class=${L}><${H2} c="max-w-3xl">${s.titre}</${H2}><ol class=${cls("mt-12 grid gap-8", xs.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3")}>${xs.map((x, k) => html`<li><span class="fh block text-4xl font-semibold leading-none text-[var(--c)]">${k + 1}</span><p class="fh mt-4 text-lg font-semibold leading-snug">${x.titre}</p><p class="sp-doux mt-1.5 leading-relaxed">${x.texte}</p></li>`)}</ol></div></section>`;
    }
    if (s.type === "avant_apres") {
      const ys = paires(xs);
      if (!ys.length) return null;
      return html`<section class=${cls("py-20", fondu)}><div class=${L}><${H2} c="max-w-3xl">${s.titre}</${H2}><div class="mt-10 overflow-hidden rounded-2xl" style="border:1px solid var(--ds-border)"><div class="hidden grid-cols-2 text-sm font-semibold md:grid"><p class="sp-doux px-6 py-3">Aujourd'hui</p><p class="px-6 py-3" style="background:var(--c);color:var(--ds-onc)">Avec ${S.nom}</p></div>${ys.map((x) => html`<div class="grid md:grid-cols-2" style="border-top:1px solid var(--ds-border)"><p class="sp-doux px-6 py-4">${x.titre}</p><p class="px-6 pb-4 font-medium md:py-4" style="background:color-mix(in srgb,var(--c) 7%,transparent)"><span class="block pt-3 text-sm text-[var(--c)] md:hidden">Avec ${S.nom}</span>${x.texte}</p></div>`)}</div></div></section>`;
    }
    if (["probleme", "cas_usage"].includes(s.type)) {
      if (!xs.length && !s.texte) return null;
      return html`<section class=${cls("py-20", fondu)}><div class=${L}><div class=${cls("grid gap-10", enLignes && "lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]")}><div class="max-w-3xl"><${H2} c=${enLignes ? "sp-h2-court" : ""}>${s.titre}</${H2}>${s.texte && html`<p class="sp-doux mt-4 text-lg leading-relaxed">${s.texte}</p>`}</div>${xs.length > 0 && html`<${Liste} xs=${xs}/>`}</div></div></section>`;
    }
    if (s.type === "integrations") return !xs.length ? null : html`<section class=${cls("py-16", fondu)}><div class=${L}><${H2}>${s.titre}</${H2}>${s.texte && html`<p class="sp-doux mt-3 text-lg">${s.texte}</p>`}<div class="mt-8"><${Liste} xs=${xs}/></div></div></section>`;
    if (s.type === "tarifs") {
      if (!f.length) return null;
      const mis = f.length > 1 ? 1 : 0;
      return html`<section id=${id} class=${cls("py-20 sp-fondu")}><div class=${L}><${H2}>${s.titre || "Tarifs"}</${H2}><p class="sp-doux mt-3 text-lg">${s.texte || "Sans engagement" + (ESSAI ? ", " + ESSAI + " jours d'essai gratuit" : "") + "."}</p>
        <div class=${cls("mt-10 grid gap-5", f.length > 2 ? "lg:grid-cols-3" : f.length === 2 ? "md:grid-cols-2" : "max-w-md")}>${f.map((x, k) => html`<div class="flex flex-col rounded-2xl p-7" style=${k === mis ? (COMPO === "nuit" ? "background:var(--ds-fg);color:var(--ds-bg)" : "background:var(--c);color:var(--ds-onc)") : "background:var(--ds-card);border:1px solid var(--ds-border)"}><p class="fh text-xl font-semibold">${x.nom}</p><p class="mt-1 text-sm">${x.pour}</p><p class="mt-6"><span class="fh text-5xl font-semibold tabular-nums">${x.prix} €</span> <span>par mois</span></p><ul class="mt-6 flex-1 space-y-2.5">${(x.inclus ?? []).map((t) => html`<li class="flex gap-2.5 leading-snug"><span class="mt-0.5 shrink-0"><${Icone} nom="check" class="w-4 h-4"/></span>${t}</li>`)}</ul><div class="mt-8"><${Btn} large clair=${k === mis} s=${{ bouton: "Choisir " + x.nom }}/></div></div>`)}</div></div></section>`;
    }
    if (s.type === "faq") {
      const qs = xs.length ? xs.map((x) => [x.titre, x.texte]) : (S.faq ?? []).filter((x) => x?.q && x?.r).map((x) => [x.q, x.r]);
      if (!qs.length) return null;
      return html`<section id=${id} class=${cls("py-20", fondu)}><div class=${L + " grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"}><${H2} c="sp-h2-court">${s.titre || "Questions fréquentes"}</${H2}><div class="sp-lignes">${qs.map(([q, r], k) => html`<details class="group py-1" open=${k === 0}><summary class="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">${q}<span class="shrink-0 text-2xl font-normal text-[var(--c)] transition group-open:rotate-45">+</span></summary><p class="sp-doux max-w-[65ch] pb-5 leading-relaxed">${r}</p></details>`)}</div></div></section>`;
    }
    if (s.type === "cta") {
      if (i < secs.length - 1) return null; // un seul appel final : deux bandeaux identiques lassent
      return html`<section style=${COMPO === "nuit" || COMPO === "clair" ? "background:var(--ds-fg);color:var(--ds-bg)" : "background:var(--c);color:var(--ds-onc)"}><div class=${L + " flex flex-wrap items-end justify-between gap-8 py-20"}><div class="max-w-2xl"><${H2}>${s.titre || "Essayez " + S.nom}</${H2}><p class="mt-4 text-lg leading-relaxed" style="opacity:.88">${s.texte || S.pitch}</p></div><${Btn} s=${s} clair/></div></section>`;
    }
    return null;
  };
  const corps = secs.map(rendre), nuit = COMPO === "nuit", plein = nuit || COMPO === "bloc";
  return html`<div class=${cls("sp min-h-screen sp-" + COMPO, "forme-" + (["carre", "pilule"].includes(S.forme) ? S.forme : "arrondi"))} style="background:var(--ds-bg);color:var(--ds-fg)">
    <header style=${nuit ? "background:var(--ds-fg);color:var(--ds-bg)" : plein ? "background:var(--c);color:var(--ds-onc)" : ""}><div class=${L + " flex items-center justify-between gap-4 py-4"}><div class="fh flex min-w-0 items-center gap-2.5 text-lg font-bold"><${Logo} clair=${plein}/><span class="truncate">${S.nom}</span></div>
      <nav class="hidden gap-7 text-sm font-medium md:flex">${vus.has("fonctions") && html`<a href="#fonctions">Fonctionnalités</a>`}${vus.has("tarifs") && html`<a href="#tarifs">Tarifs</a>`}${vus.has("faq") && html`<a href="#faq">Questions</a>`}</nav>
      <div class="flex shrink-0 items-center gap-1 whitespace-nowrap"><button class="min-h-[44px] rounded-xl px-3 text-sm font-semibold" onClick=${() => onAuth("login")}>Se connecter</button><button class="hidden min-h-[44px] rounded-xl px-4 text-sm font-semibold sm:block" style=${plein ? "background:var(--ds-bg);color:var(--ds-fg)" : "background:var(--c);color:var(--ds-onc)"} onClick=${() => onAuth("signup")}>Essayer</button></div></div></header>
    <main>${corps}${!secs.some((s, k) => s.type === "cta" && k === secs.length - 1) && rendre({ type: "cta" }, secs.length)}</main>
    <footer><div class=${L + " sp-doux flex flex-wrap items-center justify-between gap-4 py-8 text-sm"}><span class="fh flex items-center gap-2 font-semibold"><${Logo} taille="w-6 h-6"/>${S.nom}</span><${LiensLegaux}/><span>© ${new Date().getFullYear()} ${S.nom}, construit avec Bingoo!</span></div></footer></div>`;
}
