function Ecran() {
  const E = useCollection("evenements"), B = useCollection("billets");
  const [eid, setEid] = useState(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  if (E.loading || B.loading) return html`<${ui.Loading}/>`;
  const auj = aujISO(), tri = [...E.rows].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const e = E.rows.find((x) => x.id === eid) ?? tri.find((x) => x.date >= auj) ?? tri[tri.length - 1];
  if (!e) return html`<${ui.Empty} texte="Créez d'abord une date."/>`;
  const L = B.rows.filter((b) => b.evenement_id === e.id || b.evenement_titre === e.titre).sort((a, b) => String(a.nom).localeCompare(String(b.nom), "fr"));
  const presents = L.filter((b) => b.statut === "present").reduce((s, b) => s + (Number(b.quantite) || 0), 0);
  const ecrireTous = async () => { const cibles = L.filter((b) => b.email && b.statut !== "annule"); if (!msg?.texte) { toast("Écrivez votre message", "bad"); return; } setBusy(true); try { for (const b of cibles.slice(0, 80)) await email({ a: b.email, sujet: msg.sujet || e.titre, texte: "Bonjour " + b.nom + ",\n\n" + msg.texte + "\n\nÀ bientôt !" }); toast(cibles.length + " e-mail(s) envoyé(s)"); setMsg(null); } finally { setBusy(false); } };
  const col = [
    { cle: "nom", label: "Participant", rendu: (b) => html`<div><p class="font-medium">${b.nom}</p><p class="text-xs text-slate-500">${b.email}</p></div>` },
    { cle: "quantite", label: "Places" },
    { cle: "code", label: "Billet", rendu: (b) => html`<span class="font-mono text-sm">${b.code}</span>` },
    { cle: "montant", label: "Montant", rendu: (b) => fmt.eur(b.montant) },
    { label: "Entrée", rendu: (b) => b.statut === "annule" ? html`<${Pill} ton="gris">Annulé</${Pill}>` : html`<span onClick=${(ev) => ev.stopPropagation()}><button onClick=${() => B.update(b.id, { statut: b.statut === "present" ? "confirme" : "present" })} class=${"rounded-full px-3 py-1 text-sm font-semibold " + (b.statut === "present" ? "bg-emerald-600 text-white" : "border border-slate-200 hover:bg-slate-50")}>${b.statut === "present" ? "✓ Présent" : "Pointer"}</button></span>` },
  ];
  return html`<${ui.Page} titre="Participants" sous=${e.titre + " · " + dateLongue(e)} actions=${html`<${ui.Button} variant="secondary" onClick=${() => setMsg({ sujet: e.titre + " : informations", texte: "" })}>Écrire à tous</${ui.Button}>`}>
    <div class="mb-4 flex flex-wrap items-end gap-3"><div class="min-w-[260px]"><${ui.Select} label="Date" value=${e.id} onChange=${setEid} options=${tri.map((x) => [x.id, fmt.date(x.date) + " · " + x.titre])}/></div><div class="flex gap-2 text-sm"><span class="rounded-full bg-slate-100 px-3 py-1.5">${vendus(B.rows, e)} / ${e.places} places</span><span class="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700">${presents} présent(s)</span></div></div>
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${L} vide="Aucun participant pour l'instant."/></${ui.Card}>
    <${ui.Modal} open=${!!msg} onClose=${() => setMsg(null)} titre="Écrire à tous les participants" actions=${html`<${ui.Button} variant="secondary" onClick=${() => setMsg(null)}>Annuler</${ui.Button}><${ui.Button} disabled=${busy} onClick=${ecrireTous}>Envoyer</${ui.Button}>`}>${msg && html`<div class="space-y-3"><${ui.Input} label="Objet" value=${msg.sujet} onInput=${(v) => setMsg({ ...msg, sujet: v })}/><${ui.Textarea} label="Message" rows="5" value=${msg.texte} onInput=${(v) => setMsg({ ...msg, texte: v })} placeholder="Horaires d'ouverture des portes, accès, ce qu'il faut apporter…"/></div>`}</${ui.Modal}>
  </${ui.Page}>`;
}
