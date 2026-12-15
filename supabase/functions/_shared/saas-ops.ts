// Changements d'un logiciel faits sans IA depuis le chat de l'atelier. Fonction pure : (spec, fiches) → nouvelle spec,
// fiches modifiées, constats. La route les enregistre ; le banc d'essai les rejoue en mémoire. Tout réussit ou rien ne change.
//   regle-unique   { col, champs, sauf? }      deux fiches ne peuvent pas avoir les mêmes valeurs (créneau)
//   regle-droits   { col, champ, qui }         un membre ne voit que ses fiches ; l'administrateur voit tout
//   archiver       { col, nom }                la fiche sort des listes sans être supprimée (liens gardés)
//   seuil-couleur  { seuil, couleur }          stock : à ce seuil ou moins, l'article s'affiche en rouge
//   statut-ajouter { libelle, apres, avant }   tableaux de projets : une colonne de plus, les cartes ne bougent pas
type Ligne = { id: string; espace_id: string; col: string; data: Record<string, any>; at?: string };
export class ErreurSaas extends Error {}
const n = (x: unknown) => String(x ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const RE_ETAT = /q <= 0 \? \["rupture", "En rupture", "rouge"\] : (?:q <= \d+ \? \["bas", "Stock bas", "rouge"\] : )?q <= s \?/;

export function executerSaas(spec0: any, lignes0: Ligne[] | null, ops: any[], { proprio = null as string | null } = {}) {
  const spec = JSON.parse(JSON.stringify(spec0)), lignes: Ligne[] = JSON.parse(JSON.stringify(lignes0 ?? [])), modifiees = new Set<string>(), constats: string[] = [];
  const regles = (spec.regles ??= {});
  const col = (c: string) => { const x = (spec.collections ?? []).find((y: any) => y.nom === c); if (!x) throw new ErreurSaas(`Collection « ${c} » introuvable`); return x; };
  for (const op of ops.slice(0, 10)) {
    if (op.op === "regle-unique") {
      const C = col(op.col); const champs = (op.champs ?? []).filter((c: string) => C.champs.some((x: any) => x.nom === c)); if (champs.length !== (op.champs ?? []).length || !champs.length) throw new ErreurSaas("Champs introuvables");
      regles.uniques = [...(regles.uniques ?? []).filter((r: any) => r.col !== op.col), { col: op.col, champs, ...(op.sauf ? { sauf: op.sauf } : {}) }];
      // Les fiches déjà en double ne sont pas supprimées : on les signale
      const vus = new Map<string, number>(); for (const l of lignes.filter((x) => x.col === op.col && !(op.sauf && (op.sauf.valeurs ?? []).includes(x.data?.[op.sauf.champ])))) { const k = `${l.espace_id}|${champs.map((c: string) => n(l.data?.[c])).join("|")}`; vus.set(k, (vus.get(k) ?? 0) + 1); }
      const doubles = [...vus.values()].filter((v) => v > 1).length; if (doubles) constats.push(`${doubles} créneau${doubles > 1 ? "x" : ""} déjà réservé${doubles > 1 ? "s" : ""} deux fois avant la règle : rien n'est supprimé, à régler à la main`);
    } else if (op.op === "regle-droits") {
      const C = col(op.col); if (!C.champs.some((x: any) => x.nom === op.champ)) throw new ErreurSaas("Champ introuvable");
      regles.droits = [...(regles.droits ?? []).filter((r: any) => r.col !== op.col), { col: op.col, champ: op.champ, qui: op.qui === "email" ? "email" : "nom" }];
    } else if (op.op === "archiver") {
      col(op.col); regles.archives = [...(regles.archives ?? []).filter((r: any) => r.col !== op.col), { col: op.col }];
      const cand = lignes.filter((l) => l.col === op.col && (!proprio || l.espace_id === proprio) && n(l.data?.nom ?? l.data?.client_nom ?? l.data?.titre) === n(op.nom));
      if (!cand.length) throw new ErreurSaas(`Je ne trouve pas « ${op.nom} » dans ta liste.`);
      if (cand.length > 1) throw new ErreurSaas(`Il y a ${cand.length} fiches « ${op.nom} » : précise laquelle.`);
      cand[0].data = { ...cand[0].data, _archive: true }; modifiees.add(cand[0].id);
    } else if (op.op === "seuil-couleur") {
      const N = Math.round(Number(op.seuil)); if (!(N >= 0 && N <= 100000)) throw new ErreurSaas("Seuil invalide");
      let k = 0;
      spec.ecrans = (spec.ecrans ?? []).map((e: any) => { const c = String(e.code ?? ""); if (!RE_ETAT.test(c)) return e; k++; return { ...e, code: c.replace(RE_ETAT, `q <= 0 ? ["rupture", "En rupture", "rouge"] : q <= ${N} ? ["bas", "Stock bas", "rouge"] : q <= s ?`) }; });
      if (!k) throw new ErreurSaas("Cette règle ne s'applique qu'au modèle de gestion de stock.");
      constats.push(`${k} écran${k > 1 ? "s" : ""} suivent la règle (liste, tableau de bord, à commander)`);
    } else if (op.op === "statut-ajouter") {
      const lib = String(op.libelle ?? "").trim().slice(0, 40); if (!lib) throw new ErreurSaas("Nom du statut manquant");
      const inserer = (cols: any[], objet: boolean) => {
        const i = cols.findIndex((c) => n(objet ? c.nom : c) === n(op.apres)), j = cols.findIndex((c) => n(objet ? c.nom : c) === n(op.avant));
        if (cols.some((c) => n(objet ? c.nom : c) === n(lib))) return { cols, fait: false };
        if (i < 0 || j < 0 || j <= i) return null; // juste avant le second (« entre En cours et Terminé », même s'il y a « En relecture » entre les deux)
        const nouveau = objet ? { id: `c${Math.random().toString(36).slice(2, 8)}`, nom: lib } : lib;
        return { cols: [...cols.slice(0, j), nouveau, ...cols.slice(j)], fait: true };
      };
      let modeles = 0, tableaux = 0;
      spec.vocab = spec.vocab ?? {};
      spec.vocab.modeles = (spec.vocab.modeles ?? []).map((m: any) => { const r = inserer(m.colonnes ?? [], false); if (r?.fait) modeles++; return r ? { ...m, colonnes: r.cols } : m; });
      for (const l of lignes.filter((x) => x.col === "tableaux")) { const c = l.data?.contenu; if (!c?.colonnes) continue; const r = inserer(c.colonnes, true); if (r?.fait) { l.data = { ...l.data, contenu: { ...c, colonnes: r.cols } }; modifiees.add(l.id); tableaux++; } }
      if (!modeles && !tableaux && !spec.vocab.modeles.some((m: any) => (m.colonnes ?? []).some((c: string) => n(c) === n(lib)))) throw new ErreurSaas(`Je ne trouve pas « ${op.apres} » puis « ${op.avant} » dans tes tableaux.`);
      constats.push(`${tableaux} tableau${tableaux > 1 ? "x" : ""} existant${tableaux > 1 ? "s" : ""} et ${modeles} modèle${modeles > 1 ? "s" : ""} de tableau ont la colonne « ${lib} » entre « ${op.apres} » et « ${op.avant} » ; aucune carte n'a changé de colonne`);
    } else throw new ErreurSaas(`Opération inconnue : ${String(op.op).slice(0, 30)}`);
  }
  return { spec, lignes, modifiees: [...modifiees], constats };
}
