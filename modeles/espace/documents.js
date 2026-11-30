function Ecran() {
  const C = useCollection("clients"), D = useCollection("documents");
  const [m, setM] = useState(null), [busy, setBusy] = useState(false), [filtre, setFiltre] = useState("");
  if (C.loading || D.loading) return html`<${ui.Loading}/>`;
  const L = [...D.rows].filter((d) => !filtre || d.client_nom === filtre).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const partager = async () => { if (!m.titre || !m.client_nom || !m.url) { toast("Ajoutez un titre, un " + V.client.toLowerCase() + " et le fichier", "bad"); return; } setBusy(true); try { const c = C.rows.find((x) => x.nom === m.client_nom); await D.add({ titre: m.titre, client_nom: m.client_nom, categorie: m.categorie, url: m.url, date: aujISO(), envoye: !!c?.email }); if (c?.email) await email({ a: c.email, sujet: "Nouveau document : " + m.titre, texte: "Bonjour " + c.nom + ",\n\nUn nouveau document est disponible pour vous : " + m.titre + ".\nVous pouvez l'ouvrir ici : " + m.url + "\n\nBien cordialement" }); toast("Document partagé" + (c?.email ? " et envoyé par e-mail" : "")); setM(null); } finally { setBusy(false); } };
  const col = [
    { cle: "titre", label: "Document", rendu: (d) => html`<a href=${d.url} target="_blank" rel="noopener" onClick=${(e) => e.stopPropagation()} class="font-medium hover:text-[var(--c)]">📄 ${d.titre}</a>` },
    { cle: "client_nom", label: V.client },
    { cle: "categorie", label: "Catégorie" },
    { cle: "date", label: "Partagé le", rendu: (d) => fmt.date(d.date) },
    { label: "Envoi", rendu: (d) => html`<${Pill} ton=${d.envoye ? "vert" : "gris"}>${d.envoye ? "Envoyé par e-mail" : "Dans l'espace"}</${Pill}>` },
  ];
  return html`<${ui.Page} titre="Documents" sous="Ce que vous partagez avec vos clients : le fichier est rangé dans son dossier et le lien part par e-mail." actions=${html`<${ui.Button} onClick=${() => setM({ titre: "", client_nom: C.rows[0]?.nom ?? "", categorie: (V.categories ?? ["Document"])[0], url: "" })}>Partager un document</${ui.Button}>`}>
    <div class="mb-4 max-w-xs"><${ui.Select} label="Client" value=${filtre} onChange=${setFiltre} options=${[["", "Tous les " + V.clients.toLowerCase()], ...C.rows.map((c) => [c.nom, c.nom])]}/></div>
    <${ui.Card}><${ui.Table} colonnes=${col} lignes=${L} vide="Aucun document partagé."/></${ui.Card}>
    <${ui.Modal} open=${!!m} onClose=${() => setM(null)} titre="Partager un document" actions=${html`<${ui.Button} variant="secondary" onClick=${() => setM(null)}>Annuler</${ui.Button}><${ui.Button} disabled=${busy} onClick=${partager}>Partager</${ui.Button}>`}>
      ${m && html`<div class="grid gap-3 sm:grid-cols-2"><div class="sm:col-span-2"><${ui.Input} label="Titre" value=${m.titre} onInput=${(v) => setM({ ...m, titre: v })}/></div><${ui.Select} label=${V.client} value=${m.client_nom} onChange=${(v) => setM({ ...m, client_nom: v })} options=${C.rows.map((c) => [c.nom, c.nom])}/><${ui.Select} label="Catégorie" value=${m.categorie} onChange=${(v) => setM({ ...m, categorie: v })} options=${(V.categories ?? ["Document"]).map((x) => [x, x])}/><div class="sm:col-span-2"><${ui.Fichier} label="Fichier (PDF ou image)" value=${m.url ? { url: m.url, nom: m.titre } : null} onChange=${(f) => setM({ ...m, url: f?.url ?? "", titre: m.titre || (f?.nom ?? "") })}/></div></div>`}
    </${ui.Modal}>
  </${ui.Page}>`;
}
