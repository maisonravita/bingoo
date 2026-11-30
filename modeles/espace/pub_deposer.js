function Ecran() {
  const [f, setF] = useState({ nom: "", email: "", titre: "", lien: "", message: "" }), [ok, setOk] = useState(false), [busy, setBusy] = useState(false);
  const envoyer = async (e) => { e.preventDefault(); if (!f.nom || !f.email || !f.titre) { toast("Indiquez votre nom, votre e-mail et le document", "bad"); return; } if (f.lien && !/^https:\/\//.test(f.lien)) { toast("Le lien doit commencer par https://", "bad"); return; } setBusy(true); try {
    await db.add("pieces", { titre: f.titre, client_nom: f.nom, client_email: f.email, lien: f.lien, message: f.message, statut: "recue", recue_le: new Date().toISOString().slice(0, 10), echeance: "" }, { confirmation: { sujet: "Document bien reçu", texte: "Bonjour " + f.nom + ",\n\nNous avons bien reçu : " + f.titre + ".\nMerci, nous le traitons rapidement.\n\nBien cordialement" } });
    setOk(true); } catch (x) { toast(x.message, "bad"); } finally { setBusy(false); } };
  if (ok) return html`<div class="mx-auto max-w-lg px-4 py-16 text-center"><span class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</span><h1 class="mt-4 text-2xl font-bold">Bien reçu, merci !</h1><p class="mt-2 text-slate-500">Un e-mail de confirmation vient de vous être envoyé.</p><button onClick=${() => { setF({ ...f, titre: "", lien: "", message: "" }); setOk(false); }} class="mt-6 text-sm font-semibold text-[var(--c)]">Envoyer un autre document</button></div>`;
  return html`<div class="mx-auto max-w-2xl px-4 py-10">
    <p class="text-sm font-semibold text-[var(--c)]">Espace client</p><h1 class="mt-1 text-3xl font-bold tracking-tight">Transmettre un document</h1><p class="mt-2 text-slate-500">Indiquez de quoi il s'agit et collez le lien de partage de votre fichier (Google Drive, iCloud, WeTransfer…).</p>
    <form onSubmit=${envoyer} class="mt-8 space-y-4"><div class="grid gap-3 sm:grid-cols-2"><${ui.Input} label="Votre nom" value=${f.nom} onInput=${(v) => setF({ ...f, nom: v })} required/><${ui.Input} label="Votre e-mail" type="email" value=${f.email} onInput=${(v) => setF({ ...f, email: v })} required/></div>
      <${ui.Input} label="Quel document ?" placeholder=${(V.exemples_pieces ?? ["Relevé bancaire", "Pièce d'identité"]).join(", ") + "…"} value=${f.titre} onInput=${(v) => setF({ ...f, titre: v })} required/>
      <${ui.Input} label="Lien vers le fichier" type="url" placeholder="https://" value=${f.lien} onInput=${(v) => setF({ ...f, lien: v })}/>
      <${ui.Textarea} label="Message (facultatif)" value=${f.message} onInput=${(v) => setF({ ...f, message: v })}/>
      <${ui.Button} type="submit" disabled=${busy} class="w-full py-3 text-base">${busy ? "Envoi…" : "Transmettre"}</${ui.Button}></form></div>`;
}
