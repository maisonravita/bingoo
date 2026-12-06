// Les logiciels depuis le chat de l'atelier, sans IA : les changements que le serveur sait faire sur un projet (règles de
// données, statut de tableau, seuil d'alerte du stock, archivage) et les réponses tirées du projet lui-même (un champ qui
// existe déjà, un indicateur déjà affiché). Le reste est dit clairement (src/lib/conversation.js, SAAS).
const n = (x) => String(x ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const cite = (brut) => [...String(brut).matchAll(/[«“"]\s*([^»”"]+?)\s*[»”"]/g)].map((m) => m[1]);
const champsDe = (sp, col) => (sp.collections ?? []).find((c) => c.nom === col)?.champs ?? [];
const codeDe = (sp) => (sp.ecrans ?? []).map((e) => String(e.code ?? "")).join("\n");

export function comprendreSaas(d, brut, ctx = {}) {
  const sp = ctx.spec ?? {}, C = sp.collections ?? [], memo = ctx.saasMemo;
  const garde = (r) => ({ intention: "action", ...r });
  // La réponse à « Quel client ? »
  if (memo?.quoi === "archiver" && !/^(non|annule|laisse)/.test(d)) {
    const nom = cite(brut)[0] ?? brut.replace(/^(c'est|le client|la cliente|celui|celle)\s+/i, "").replace(/[.!?]+$/, "").trim();
    return garde({ saas: { ops: [{ op: "archiver", col: memo.col, nom }] }, faits: [`« ${nom} » archivé : il ne s'affiche plus dans la liste, ses ${memo.liens} restent et gardent son nom`] });
  }
  // Un champ ou une colonne : s'il existe déjà, on le dit (et où on le voit)
  const ch = d.match(/\b(?:colonne|champ)\s+(?:["“«]\s*)?([a-z' -]{3,30}?)(?:\s*["”»])?\s+(?:a|aux|dans|sur|pour)\b|\b(?:ajoute|rajoute)\s+(?:un|une)\s+(?:champ|colonne)\s+([a-z' -]{3,30}?)\s+(?:a|aux|dans|sur|pour)\b/);
  if (ch) {
    const nomC = n(ch[1] ?? ch[2]).replace(/^(le|la|un|une)\s+/, ""), cible = d.match(/\b(?:fiches?|liste)\s+(\w+)/)?.[1] ?? d.match(/\baux? (\w+)$/)?.[1] ?? "";
    for (const c of C) {
      const f = c.champs.find((x) => n(x.nom) === nomC || n(x.nom).startsWith(nomC.slice(0, 5)));
      if (f && (!cible || n(c.label).startsWith(cible.slice(0, 5)) || n(c.nom).startsWith(cible.slice(0, 5)) || /client|contact/.test(cible) && /client|contact/.test(c.nom))) {
        const ec = (sp.ecrans ?? []).filter((e) => new RegExp(`cle: "${f.nom}"`).test(String(e.code ?? ""))).map((e) => e.titre);
        return { reponse: `Le champ « ${f.nom.replace(/_/g, " ")} » existe déjà dans tes ${c.label.toLowerCase()} (facultatif : les fiches sans numéro restent valides)${ec.length ? ` et s'affiche en colonne dans l'écran ${ec.map((x) => `« ${x} »`).join(", ")}` : ""}. Il se remplit depuis la fiche (bouton « Modifier »).`, intention: "question" };
      }
    }
    return null;
  }
  // Le stock en rouge sous un seuil
  const seuil = d.match(/\b(\d+)\s*(?:ou moins|et moins|ou en dessous)\b|\b(?:inferieur|moins)\s+(?:ou egal\s+)?(?:a|de)\s+(\d+)\b|\bsous\s+(\d+)\b/);
  if (/\bstock\b/.test(d) && /\brouge\b/.test(d) && seuil) {
    const N = Number(seuil[1] ?? seuil[2] ?? seuil[3]), strict = /\binferieur a\b|\bmoins de\b/.test(d) && !/ou egal|ou moins/.test(d);
    if (!/q <= 0 \? \["rupture"/.test(codeDe(sp))) return null;
    const S = strict ? N - 1 : N;
    return garde({ saas: { ops: [{ op: "seuil-couleur", seuil: S }] }, faits: [`un article à ${S} ou moins en stock s'affiche en rouge (« Stock bas ») : ${S - 1} et ${S} en rouge, ${S + 1} non ; la règle s'applique aux articles existants et aux nouveaux`] });
  }
  // Chacun voit ses fiches, le responsable voit tout
  if (/\b(employes?|techniciens?|salaries?|equipe|chacun)\b/.test(d) && /\b(voient|voit|voir|acces)\b/.test(d) && /\b(leurs?|ses|sien|siennes?|propres?)\b/.test(d)) {
    for (const c of C) { const f = c.champs.find((x) => /^(technicien|responsable|employe|intervenant|assigne|assignee|commercial)$/.test(x.nom)); if (f) return garde({ saas: { ops: [{ op: "regle-droits", col: c.nom, champ: f.nom, qui: "nom" }] }, faits: [`dans « ${c.label} », un membre de l'équipe ne voit et ne modifie que les fiches où son nom est au champ « ${f.nom} » ; toi (administrateur), tu vois tout`, "le serveur applique la règle à chaque lecture et chaque modification : un lien direct vers la fiche d'un autre ne l'ouvre pas"] }); }
    return null;
  }
  // Un même créneau ne se réserve qu'une fois
  if (/\b(meme creneau|double reservation|deux (personnes|reservations)|chevauch|deja pris)\w*/.test(d)) {
    for (const c of C) { const F = c.champs.map((x) => x.nom); if (F.includes("date") && F.includes("heure")) return garde({ saas: { ops: [{ op: "regle-unique", col: c.nom, champs: ["date", "heure"], ...(F.includes("statut") ? { sauf: { champ: "statut", valeurs: ["annule"] } } : {}) }] }, faits: [`dans « ${c.label} », un même jour et une même heure ne peuvent plus être réservés deux fois (un rendez-vous annulé libère le créneau)`, "vérifié par le serveur à l'enregistrement, y compris quand deux personnes valident au même instant : la seconde reçoit « Ce créneau vient d'être pris »"] }); }
    return null;
  }
  // Un statut entre deux autres (colonnes des tableaux de projets)
  const st = brut.match(/statut\s+[«“"]?\s*([^»”"]{2,40}?)\s*[»”"]?\s+entre\s+[«“"]?([^»”",]{2,30}?)[»”"]?\s+et\s+[«“"]?([^»”".,]{2,30}?)[»”"]?\s*(?:[.!]|$)/i);
  if (st) {
    const M = sp.vocab?.modeles ?? []; if (!M.some((m) => (m.colonnes ?? []).some((c) => n(c) === n(st[2])))) return null;
    return garde({ saas: { ops: [{ op: "statut-ajouter", libelle: st[1].trim(), apres: st[2].trim(), avant: st[3].trim() }] }, faits: [`statut « ${st[1].trim()} » ajouté entre « ${st[2].trim()} » et « ${st[3].trim()} »`] });
  }
  // Un indicateur déjà affiché
  if (/\breste a encaisser\b/.test(d) && /Reste à encaisser/.test(codeDe(sp))) {
    const F = sp.demo?.factures ?? [], ttc = (x) => (x.lignes ?? []).reduce((a, l) => a + (Number(l.quantite) || 0) * (Number(l.prix) || 0), 0) * (1 + (Number(x.tva ?? 20) || 0) / 100);
    const ouvertes = F.filter((f) => f.statut !== "payee");
    return { reponse: `Ton tableau de bord l'affiche déjà : la carte « Reste à encaisser » fait le total TTC des factures qui ne sont pas « payées »${F.length ? ` (dans tes données d'exemple : ${ouvertes.length} facture${ouvertes.length > 1 ? "s" : ""}, ${Math.round(ouvertes.reduce((a, f) => a + ttc(f), 0)).toLocaleString("fr-FR")} €)` : ""}, avec le nombre de factures en retard. Les paiements partiels ne sont pas suivis par ton logiciel : une facture compte en entier tant qu'elle n'est pas marquée « payée ».`, intention: "question" };
  }
  // Retirer un client de la liste en gardant ses factures : l'archivage
  if (/\b(enleve|retire|supprime|archive|cache)\b.*\bclient/.test(d) && /\b(garde|garder|conserve)\w*\b/.test(d)) {
    const c = C.find((x) => /^(clients|contacts)$/.test(x.nom)); if (!c) return null;
    const liens = C.filter((x) => x.champs.some((f) => f.nom === `${c.nom.replace(/s$/, "")}_id` || f.nom === "client_id" || f.nom === "contact_id")).map((x) => x.label.toLowerCase());
    const noms = (sp.demo?.[c.nom] ?? []).map((x) => x.nom).filter(Boolean).slice(0, 4);
    return { question: `Quel ${c.nom === "contacts" ? "contact" : "client"} ? Je l'archive : il sort de la liste, rien n'est supprimé, ses ${liens.join(" et ") || "fiches liées"} restent.`, choix: [...noms.map((x) => ({ label: x, texte: x })), { label: "Écrire son nom", remplir: "" }], saasMemo: { quoi: "archiver", col: c.nom, liens: liens.join(" et ") || "fiches liées" }, intention: "action" };
  }
  return null;
}
