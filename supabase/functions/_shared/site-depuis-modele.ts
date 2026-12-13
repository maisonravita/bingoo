// La construction d'un site à partir d'un modèle de la bibliothèque, sans IA (offre gratuite, mode secours) : la page du
// modèle, avec les textes du client quand ils ont été écrits, son nom partout, sa couleur, et ses prestations et ses prix
// mot pour mot (jamais les tarifs d'exemple du modèle). Fonction pure : la route l'enregistre ensuite.
import { executer } from "./atelier-commandes.ts";

export function specDepuisModele(modele: any, m: { id: string; nom?: string }, b: any, paires: Map<string, string>) {
  const nom = String(b.nom ?? "").replace(/[<>"\\]/g, "").replace(/\s+/g, " ").trim().slice(0, 40) || "Mon site";
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const norm = (t: string) => t.replace(/\s+/g, " ").trim();
  let spec = JSON.parse(JSON.stringify(modele));
  spec.site.page.sections = spec.site.page.sections.map((sec: any) => typeof sec?.html !== "string" ? sec : ({ ...sec, html: sec.html.replace(/>([^<]+)</g, (tout: string, txt: string) => {
    const n = paires.get(norm(txt)); if (!n) return tout;
    const [, avant, , apres] = txt.match(/^(\s*)([\s\S]*?)(\s*)$/) ?? [];
    return `>${avant ?? ""}${esc(n)}${apres ?? ""}<`;
  }) }));
  spec.site.page.nav = (spec.site.page.nav ?? []).map((x: any) => (x?.mot && paires.get(norm(String(x.mot))) ? { ...x, mot: paires.get(norm(String(x.mot))) } : x));
  // Le nom du modèle devient celui du client, partout
  const ancien = String(spec.nom ?? "").trim(), propre = nom.replace(/["\\]/g, "");
  // Toutes les formes du nom du modèle (« Capuche », « CAPUCHE », « capuche ») ; son adresse e-mail d'exemple et la
  // mention « modèle de la bibliothèque » disparaissent
  if (ancien.length >= 3) {
    const re = new RegExp(ancien.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    // Dans les textes seulement (jamais dans les adresses des photos, qui contiennent le nom du modèle en minuscules)
    const remplace = (t: string) => t.replace(re, (x: string) => (x === x.toUpperCase() ? propre.toUpperCase() : propre));
    spec.site.page.sections = spec.site.page.sections.map((sec: any) => typeof sec?.html !== "string" ? sec : ({ ...sec, html: sec.html.replace(/>([^<]+)</g, (_t: string, txt: string) => `>${remplace(txt)}<`).replace(/\b(alt|title|aria-label)="([^"]*)"/g, (_t: string, a: string, v: string) => `${a}="${remplace(v)}"`) }));
    spec.site.page.nav = (spec.site.page.nav ?? []).map((x: any) => (x?.mot ? { ...x, mot: remplace(String(x.mot)) } : x));
    for (const k of ["slogan", "pitch", "cible_courte"]) if (typeof spec[k] === "string") spec[k] = remplace(spec[k]);
  }
  repairTemplateContact(spec.site.page.sections);
  spec.site.page.sections = spec.site.page.sections.map((sec: any) => typeof sec?.html !== "string" ? sec : ({ ...sec, html: sec.html
    .replace(/\s*·\s*modèle de la bibliothèque Bingoo!/gi, "")
    .replace(/[\w.+-]+@[\w-]+\.(fr|com|net|io)\b/gi, "") }));
  spec.nom = nom;
  const c = String(b.couleur ?? "");
  if (/^#[0-9a-f]{6}$/i.test(c)) { spec.couleur = c; if (spec.design?.couleurs) spec.design.couleurs.primary = c; }
  spec.sans_badge = false; spec.offert = b.__offert === true; spec.site.modele_site = m.id;
  if (typeof b.apercu?.metier === "string" && b.apercu.metier.trim()) spec.site.metier = String(b.apercu.metier).trim().slice(0, 80);
  else if (spec.site) delete spec.site.metier; // sinon le métier du modèle (« Centre médical, imagerie ») partait dans le titre Google
  // Audit du 3 déc. 2026 : la fiche du modèle (présentation, accroche, atouts, FAQ, formules, données d'exemple) n'est jamais
  // celle du client. Avant, « Cabinet Kinésia » se présentait à Google comme « Maison Rive, agence immobilière à Biarritz »,
  // avec le téléphone d'exemple du modèle. On garde la page réécrite ; tout le reste part de ce que le client a dit.
  { const apx = (b.apercu && typeof b.apercu === "object") ? b.apercu : {} as any;
    const t = (x: unknown, n: number) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, n);
    // Présentation : celle de l'aperçu, sinon le premier paragraphe du premier écran du site (déjà réécrit pour le client)
    const h1 = spec.site.page.sections.find((x: any) => /<h1\b/i.test(String(x?.html ?? "")));
    const lead = h1 ? t((String(h1.html).match(/<p\b[^>]*>([^<]{25,300})<\/p>/i) ?? [])[1], 260) : "";
    spec.pitch = t(apx.pitch, 260) || lead || `${nom}${spec.site?.metier ? `, ${spec.site.metier}` : ""}`;
    spec.slogan = t(apx.slogan, 120); spec.cible_courte = t(apx.metier, 80); spec.cible = t(apx.cible, 120);
    spec.atouts = []; spec.faq = []; spec.formules = []; spec.probleme = "";
    const prixDe = (x: unknown) => { const n = Number(String(x ?? "").replace(",", ".").replace(/[^\d.]/g, "")); return n > 0 ? n : null; };
    const services = (Array.isArray(apx.services) ? apx.services : []).filter((x: any) => x?.titre).slice(0, 12)
      .map((x: any, i: number) => ({ titre: t(x.titre, 80), description: t(x.description, 200), prix: prixDe(x.prix), ordre: i + 1, visible: true }));
    spec.demo = { ...(spec.demo ?? {}), services, horaires: [], realisations: [], demandes: [], infos: [{ zone: t(apx.ville, 80), email: "", telephone: "", adresse: "" }] }; }
  // 4 déc. 2026 : l'espace gérant du modèle gardait le métier du modèle (« Agence immobilière de prestige » sur un site de coach)
  { const metier = String(spec.site?.metier || spec.cible_courte || "").trim().slice(0, 80);
    spec.ecrans = (spec.ecrans ?? []).map((e: any) => {
      const m0 = String(e.code ?? "").match(/^const V = (.*);\n/); if (!m0) return e;
      try { const V = JSON.parse(m0[1]); if (metier) V.metier = metier; else delete V.metier; return { ...e, code: String(e.code).replace(/^const V = .*;\n/, `const V = ${JSON.stringify(V)};\n`) }; } catch { return e; }
    }); }
  delete spec.gen;
  // Les prestations et les prix du client (« dès 45 €/jour », « Le menu à 9 € »), à la place de ceux du modèle
  const apx = (b.apercu && typeof b.apercu === "object") ? b.apercu : {} as any;
  if (apx.sans_ia || apx.sans_prix) {
    const S = Array.isArray(apx.services) ? apx.services : [];
    const avant = JSON.stringify(spec.site.page.sections);
    spec = appliquerPrestations(spec, S, apx.sans_prix === true);
    // Un modèle sans aucun prix dans sa page (« Tablée ») : les prestations du client ont leur propre partie, à ses couleurs
    if (JSON.stringify(spec.site.page.sections) === avant && S.some((x: any) => x?.titre)) {
      const c = spec.design?.couleurs ?? {}, p = spec.design?.polices ?? {};
      try { spec = executer(spec, [{ op: "partie-ajouter", genre: "tarifs", page: "accueil", contenu: { titre: "Nos prix", items: S.filter((x: any) => x?.titre).slice(0, 8).map((x: any) => [String(x.titre), "", apx.sans_prix ? "" : String(x.prix ?? "")]) }, theme: { fond: c.background, texte: c.foreground, accent: c.primary, surAccent: c.on_primary, titrePolice: p.titres, textePolice: p.texte } }]).spec; } catch { /* la page reste celle du modèle */ }
    }
  }
  return spec;
}

const PRIX = /(?:(?:dès|Dès|DÈS|à partir de|À partir de|a partir de|from)\s+)?\d+(?:[.,]\d{1,2})?\s?(?:€|euros?|EUR)(?:\s?(?:\/|par)\s?[\wéÉ.]+)?|(?:€|EUR)\s?\d+(?:[.,]\d{1,2})?/;
/** Dans la page du modèle, chaque prix d'exemple est remplacé : par le prix du client (dans l'ordre de ses prestations), le
 *  nom de la prestation juste avant ce prix par celui du client, et les prix d'exemple en trop par « Sur demande ». */
export function appliquerPrestations(spec: any, services: { titre?: string; prix?: string }[], sansPrix: boolean) {
  const S = services.filter((x) => x?.titre || x?.prix);
  if (!S.length && !sansPrix) return spec;
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let k = 0;
  const sections = spec.site.page.sections.map((sec: any) => {
    if (typeof sec?.html !== "string" || /<h1\b/i.test(sec.html) && !PRIX.test(sec.html.replace(/<[^>]+>/g, " "))) return sec;
    // Les nœuds de texte, dans l'ordre
    const parts = sec.html.split(/(>[^<]*<)/);
    const textes = parts.map((p: string, i: number) => (/^>[^<]*<$/.test(p) && p.slice(1, -1).trim() ? i : -1)).filter((i: number) => i >= 0);
    for (let n = 0; n < textes.length; n++) {
      const i = textes[n], t = parts[i].slice(1, -1); if (!PRIX.test(t) || t.trim().length > 60) continue;
      const svc = S[k], titreI = n > 0 ? textes[n - 1] : -1;
      const nouveauPrix = sansPrix || !svc?.prix ? "Sur demande" : svc.prix;
      parts[i] = ">" + t.replace(new RegExp(PRIX.source + "(?:\\s*[–-]\\s*" + PRIX.source + ")?"), esc(nouveauPrix)) + "<";
      if (svc?.titre && titreI >= 0 && !PRIX.test(parts[titreI]) && parts[titreI].slice(1, -1).trim().length <= 60) { const tt = parts[titreI].slice(1, -1), [, av, , ap] = tt.match(/^(\s*)([\s\S]*?)(\s*)$/) ?? []; parts[titreI] = ">" + (av ?? "") + esc(String(svc.titre)) + (ap ?? "") + "<"; }
      k++;
    }
    return { ...sec, html: parts.join("") };
  });
  return { ...spec, site: { ...spec.site, page: { ...spec.site.page, sections } } };
}

// Only on initial template copy. Never infer a client's phone number or address.
function repairTemplateContact(sections: {html?:string}[]) {
  const marker = /\sdata-bingoo\s*=\s*["']contact["']/i;
  const html = sections.map(s => typeof s.html==="string" ? s.html : "");
  const contacts = html.filter(h=>marker.test(h));
  const root = contacts.length===1 && contacts[0].match(/^\s*<(?:section|div|footer|article)\b[^>]*?\sid\s*=\s*["']([a-z][\w-]*)["']/i);
  const id = root && root[1];
  const unique = id && html.join("\n").match(new RegExp("\\sid\\s*=\\s*[\"']"+id+"[\"']","gi"))?.length===1;
  const hero = html.findIndex(h=>/<h1\b/i.test(h));
  const button = unique ? '<a href="#'+id+'" style="display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;max-width:100%;padding:10px 18px;font-size:16px;line-height:1.4;color:inherit;border:1px solid currentColor;border-radius:8px;overflow-wrap:anywhere">Nous contacter</a>' : "";
  for (let i=0;i<html.length;i++) {
    if (!html[i]) continue;
    let linked = unique && new RegExp("<a\\b[^>]*\\shref\\s*=\\s*[\"']#"+id+"[\"']","i").test(html[i]);
    let result=html[i].replace(/<a\b[^>]*\shref\s*=\s*(?:"\s*(?:mailto|tel):[^"]*"|'\s*(?:mailto|tel):[^']*'|(?:mailto|tel):[^\s>]+)[^>]*>[\s\S]*?<\/a\s*>/gi,()=>{
      if(linked || marker.test(html[i])) return "";
      linked=true;
      return button;
    });
    if (i===hero && button && !linked && !marker.test(result) && !/<(?:a|button)\b/i.test(result)) {
      result=result.replace(/<\/h1\s*>/i,end=>end+button);
    }
    sections[i].html=result;
  }
}
