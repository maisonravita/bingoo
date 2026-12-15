// --- Interventions : étapes, techniciens et semaine affichée ---
const ETAPES = [["a_planifier", "À planifier", "violet"], ["planifiee", "Planifiée", "bleu"], ["en_cours", "En cours", "orange"], ["terminee", "Terminée", "vert"], ["facturee", "Facturée", "gris"]];
const etapeDe = (k) => ETAPES.find((e) => e[0] === k) ?? ETAPES[0];
const aujISO = () => new Date().toISOString().slice(0, 10);
const lundiDe = (d) => { const x = new Date(d); const j = (x.getDay() + 6) % 7; x.setDate(x.getDate() - j); return x; };
const isoDe = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const TECH_COULEURS = ["#0369A1", "#BE185D", "#047857", "#B45309", "#6D28D9", "#B91C1C"];
const couleurTech = (T, nom) => { const i = T.findIndex((t) => t.nom === nom); return T[i]?.couleur || TECH_COULEURS[Math.max(0, i) % TECH_COULEURS.length]; };
function FicheIntervention({ x, T, set }) {
  return html`<div class="grid gap-3 sm:grid-cols-2">
    <div class="sm:col-span-2"><${ui.Input} label="Objet" value=${x.type} onInput=${(v) => set({ ...x, type: v })}/></div>
    <${ui.Input} label=${V.client} value=${x.client_nom} onInput=${(v) => set({ ...x, client_nom: v })}/><${ui.Input} label="Téléphone" value=${x.telephone} onInput=${(v) => set({ ...x, telephone: v })}/>
    <${ui.Input} label="E-mail" type="email" value=${x.email} onInput=${(v) => set({ ...x, email: v })}/><${ui.Input} label="Adresse" value=${x.adresse} onInput=${(v) => set({ ...x, adresse: v })}/>
    <${ui.Select} label=${V.technicien} value=${x.technicien} onChange=${(v) => set({ ...x, technicien: v })} options=${[["", "Non attribuée"], ...T.map((t) => [t.nom, t.nom])]}/><${ui.Select} label="Étape" value=${x.statut} onChange=${(v) => set({ ...x, statut: v })} options=${ETAPES.map(([k, l]) => [k, l])}/>
    <${ui.Input} label="Date" type="date" value=${x.date} onInput=${(v) => set({ ...x, date: v })}/><${ui.Input} label="Heure" type="time" value=${x.heure} onInput=${(v) => set({ ...x, heure: v })}/>
    <div class="sm:col-span-2"><${ui.Textarea} label="Ce qu'il faut faire" value=${x.description} onInput=${(v) => set({ ...x, description: v })}/></div>
    <div class="sm:col-span-2 rounded-2xl bg-slate-50 p-4"><p class="mb-3 text-sm font-semibold">Rapport d'intervention</p><div class="grid gap-3 sm:grid-cols-2"><div class="sm:col-span-2"><${ui.Textarea} label="Travaux réalisés" value=${x.rapport} onInput=${(v) => set({ ...x, rapport: v })}/></div><${ui.Input} label="Pièces et matériel" value=${x.materiel} onInput=${(v) => set({ ...x, materiel: v })}/><${ui.Input} label="Temps passé (h)" type="number" value=${x.temps_passe} onInput=${(v) => set({ ...x, temps_passe: v })}/><${ui.Input} label="Montant (€)" type="number" value=${x.montant} onInput=${(v) => set({ ...x, montant: v })}/><${ui.Input} label="Signé par le client (nom)" value=${x.signature_nom} onInput=${(v) => set({ ...x, signature_nom: v })}/></div></div>
  </div>`;
}
