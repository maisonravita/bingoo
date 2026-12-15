// Showreel et Lancement (30 nov. 2026) : deux films faits à partir du vrai site du membre, calculés dans son navigateur.
// 1. sa page est photographiée deux fois dans des cadres cachés : en entier sur ordinateur, et son premier écran sur téléphone
// 2. Showreel : ses blocs deviennent les écrans du mur, de la plongée et du carrousel
//    Lancement : sa phrase se tape dans le champ de Bingoo!, sa page se construit, défile, sort de l'écran, puis le téléphone
// 3. aperçu qui tourne, puis export MP4 image par image (rien côté serveur, aucun coût d'IA).
import { useEffect, useRef, useState } from "react";
import AppCadre from "./AppCadre";
import { exporterVideo } from "../lib/videoPub";
import { AMBIANCES } from "../lib/musiqueVideo";
import { garderVideo } from "../lib/garderVideo";

const charger = (src, cors = true) => new Promise((ok, ko) => { const i = new Image(); if (cors) i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ko(new Error("Image non chargée")); i.src = src; });
const NOMS_BLOCS = { hero: "Accueil", header: "Accueil", prestations: "Prestations", services: "Prestations", carte: "La carte", tarifs: "Tarifs", realisations: "Réalisations", galerie: "Galerie", methode: "Méthode", equipe: "L'équipe", avis: "Avis", questions: "Questions", faq: "Questions", contact: "Contact", footer: "Contact", atmosphere: "L'ambiance", apropos: "À propos" };
const STYLES = {
  showreel: { titre: "Showreel", sous: "Ton site en bande démo : un mur de tes pages, une plongée sur chacune, un carrousel, ta fin.", fichier: "showreel" },
  typo: { titre: "Typo cinétique", sous: "20 secondes façon affiche : ton nom en géant avec tes photos dans les lettres, tes rubriques, des bandes de texte, des coupes franches.", fichier: "typo" },
  lancement: { titre: "Lancement", sous: "30 secondes : ta phrase tapée au clavier, ton site qui se construit à l'écran, qui en sort, puis sur téléphone.", fichier: "lancement" },
};

export default function FilmSite({ ws, app, style = "showreel", fermer }) {
  const S = STYLES[style] ?? STYLES.showreel, s = app.spec ?? {}, nom = String(s.nom ?? "Mon site");
  const metier = String(s.site?.metier ?? "").toLowerCase(), ville = s.site?.ville ?? "";
  const [idee, setIdee] = useState(`Le site de mon ${metier || "activité"}${ville ? ` à ${ville}` : ""}`.slice(0, 90));
  const [pret, setPret] = useState(false), [erreur, setErreur] = useState(null), [prog, setProg] = useState(null), [musique, setMusique] = useState("energique"), [vertical, setVertical] = useState(false);
  const zone = useRef(null), V = useRef(null), pages = useRef({}), res = useRef(null);

  // 1. Les deux photos du site, envoyées par les cadres cachés
  useEffect(() => {
    const ecoute = (ev) => {
      const d = ev.data; if (d?.type !== "bingoo-page" || d?.slug !== app.slug) return;
      const k = d.tel ? "tel" : "page"; if (pages.current[k]) return;
      if (d.erreur || !d.svg) { if (k === "page") setErreur(`La photo de ton site n'a pas marché (${d.erreur ?? "vide"}). Réessaie dans un instant.`); else pages.current.tel = "rate"; }
      else pages.current[k] = d;
      if (pages.current.page && pages.current.tel) preparer();
    };
    window.addEventListener("message", ecoute);
    // Le téléphone est facultatif : sans lui au bout de 40 s, on part avec la page seule
    const attente = setTimeout(() => { if (pages.current.page && !pages.current.tel) { pages.current.tel = "rate"; preparer(); } }, 40000);
    const delai = setTimeout(() => { if (!pages.current.page) setErreur("La photo de ton site prend trop de temps. Réessaie dans un instant."); }, 70000);
    return () => { window.removeEventListener("message", ecoute); clearTimeout(attente); clearTimeout(delai); };
  }, [app.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2. Les images (page vectorielle redessinée en pixels), une seule fois
  async function preparer() {
    if (res.current) return;
    try {
      const p = pages.current.page, img = await charger(p.svg, false), H = p.blocs.hauteur;
      const page = Object.assign(document.createElement("canvas"), { width: 1440, height: H }); page.getContext("2d").drawImage(img, 0, 0, 1440, H);
      let telephone = null;
      if (pages.current.tel && pages.current.tel !== "rate") { const t = pages.current.tel, it = await charger(t.svg, false).catch(() => null);
        if (it) { const ht = Math.max(2532, Math.round(t.blocs.hauteur * 3)); telephone = Object.assign(document.createElement("canvas"), { width: 1170, height: ht }); const g = telephone.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1170, ht); g.drawImage(it, 0, 0, 1170, t.blocs.hauteur * 3); } }
      const sections = (p.blocs.sections ?? []).filter((x) => x.h > 200).slice(0, 8);
      const ecrans = (sections.length ? sections : [{ id: "hero", y: 0, h: 900 }]).map((x) => {
        const c = Object.assign(document.createElement("canvas"), { width: 1440, height: 900 }), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1440, 900);
        g.drawImage(page, 0, x.y, 1440, Math.min(900, H - x.y), 0, 0, 1440, Math.min(900, H - x.y));
        return { img: c, nom: NOMS_BLOCS[String(x.id).toLowerCase().replace(/[^a-z]/g, "")] ?? nom, quoi: nom };
      });
      const champ = await charger("/accueil/champ-lancement.jpg").catch(() => null);
      const police = "'Plus Jakarta Sans', system-ui, sans-serif";
      await Promise.race([Promise.all([800, 700, 500].map((w) => document.fonts?.load?.(`${w} 40px 'Plus Jakarta Sans'`))).catch(() => null), new Promise((ok) => setTimeout(ok, 3000))]);
      res.current = { page, telephone, ecrans, champ, police, blocs: sections.slice(0, 3).map((x) => [x.y, x.y + Math.min(x.h, 900)]) };
      setPret(true);
    } catch (x) { setErreur(x?.message ?? "La vidéo n'a pas pu être préparée."); }
  }

  // 3. Le film (refait quand le format ou la phrase change)
  useEffect(() => {
    if (!pret) return;
    let vivant = true, raf = 0;
    const id = setTimeout(async () => {
      const r = res.current, accent = s.design?.couleurs?.primary;
      const [largeur, hauteur] = vertical ? [1080, 1920] : [1920, 1080];
      V.current?.liberer?.();
      if (style === "lancement") {
        const { creerLancement } = await import("../lib/lancement.js"); if (!vivant) return;
        V.current = creerLancement({ largeur, hauteur, page: r.page, telephone: r.telephone, champ: r.champ, blocs: r.blocs, police: r.police,
          textes: { idee, nom, fin: nom, adresse: s.site?.domaine || "Nouveau site en ligne" } });
      } else if (style === "typo") {
        const { creerTypo } = await import("../lib/typo.js"); if (!vivant) return;
        const urls = Object.values(s.site?.page?.images ?? {}).map((x) => x?.url).filter(Boolean).slice(0, 8);
        const photos = [...(await Promise.all(urls.map((u) => charger(u).catch(() => null)))).filter(Boolean), ...r.ecrans.map((e) => e.img)];
        const mots = nom.split(" "), rubriques = [...new Set(r.ecrans.map((e) => e.nom).filter((x) => x && x !== nom))].slice(0, 5);
        const metierM = metier ? metier[0].toUpperCase() + metier.slice(1) : "";
        V.current = creerTypo({ largeur, hauteur, photos, police: r.police, couleurs: accent ? { vif: accent } : {},
          textes: { ouverture: mots.length > 1 ? [mots[0].toUpperCase(), mots.slice(1).join(" ").toUpperCase() + "."] : [nom.toUpperCase() + "."], geant: (mots.sort((a, b) => b.length - a.length)[0] ?? nom).toUpperCase(),
            liste: rubriques.length >= 3 ? rubriques : [metierM || nom, ville || "Près de chez vous", "En ligne"], listeTitre: nom, grille: [metierM || nom, ville || "Sur rendez-vous", "En ligne."].map((x) => x.endsWith(".") ? x : x + "."),
            bande: nom.toUpperCase(), bande2: (metierM || "Nouveau site").toUpperCase(), phrase: ["Découvre", ...nom.split(" ").slice(0, 3)].map((x, i, a) => i === a.length - 1 ? x + "." : x), accentPhrase: nom.split(" ")[0], adresse: s.site?.domaine || "Nouveau site en ligne" } });
      } else {
        const { creerShowreel } = await import("../lib/showreel.js"); if (!vivant) return;
        V.current = creerShowreel({ largeur, hauteur, ecrans: r.ecrans, telephones: r.telephone ? [r.telephone] : [], police: r.police, couleurs: accent ? { lueur: accent } : {},
          textes: { ouverture: [`${nom}.`, metier ? `${metier[0].toUpperCase()}${metier.slice(1)}${ville ? ` à ${ville}` : ""}.` : "Le site."], mot: "", murHaut: [metier, ville].filter(Boolean).join(" · ") || "Le site", murGrand: nom, carrou: "Toutes nos pages,", carrou2: "sur tous les écrans.", fin: "Découvre", fin2: `${nom}.`, adresse: s.site?.domaine || "Nouveau site en ligne" } });
      }
      const cv = V.current.canvas; cv.className = "block h-full w-full object-contain"; zone.current?.replaceChildren(cv);
      const t0 = performance.now();
      const tour = () => { if (!vivant) return; if (!V.current.enExport) V.current.dessinerA(((performance.now() - t0) / 1000) % V.current.duree, 30, true); raf = requestAnimationFrame(tour); };
      tour();
    }, 400);
    return () => { vivant = false; clearTimeout(id); cancelAnimationFrame(raf); };
  }, [pret, vertical, idee]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => V.current?.liberer?.(), []);

  const telecharger = async () => {
    const v = V.current; if (!v) return; v.enExport = true; setProg(0);
    try {
      const { blob, ext } = await exporterVideo(v.canvas, (t) => v.dessinerA(t), setProg, musique === "aucune" ? null : musique, 0, v.duree);
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${nom.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-")}-${S.fichier}.${ext}`; a.click();
      garderVideo(ws, blob, `${nom} · film`, vertical ? "9:16" : "16:9");
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (x) { alert(x?.message ?? "Export impossible"); } finally { v.enExport = false; setProg(null); }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={S.titre} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4" onClick={(e) => { if (e.target === e.currentTarget && prog == null) fermer(); }}>
      <div className="w-full max-w-5xl rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-[12px] font-bold uppercase tracking-wide text-[#1765E8]">Nouveau · {S.titre}</p><h2 className="text-[20px] font-bold">Le film de {nom}</h2>
            <p className="mt-0.5 text-[13.5px] text-ink-soft">{S.sous}</p></div>
          <button onClick={fermer} disabled={prog != null} className="rounded-lg border border-line px-2.5 py-1.5 text-[13px] font-semibold text-ink-soft hover:text-ink">Fermer</button>
        </div>
        <div className={`relative mx-auto mt-4 overflow-hidden rounded-xl bg-[#06142E] ${vertical ? "h-[560px] w-[315px]" : "w-full"}`} style={vertical ? undefined : { aspectRatio: "16/9" }}>
          <div ref={zone} className="absolute inset-0" />
          {!pret && <div className="absolute inset-0 grid place-items-center text-center text-white">
            {erreur ? <p className="max-w-md px-6 text-[14px] text-red-300">{erreur}</p>
              : <div><span className="mx-auto block h-8 w-8 animate-spin rounded-full border-[3px] border-[#D9F96B] border-t-transparent" /><p className="mt-3 text-[14px] font-semibold">Je photographie ton site, sur ordinateur et sur téléphone…</p><p className="mt-1 text-[12.5px] text-white/60">Moins d'une minute, une seule fois.</p></div>}
          </div>}
        </div>
        {style === "lancement" && <label className="mt-4 block"><span className="text-[12.5px] font-semibold text-ink-soft">La phrase tapée au clavier</span>
          <input value={idee} onChange={(e) => setIdee(e.target.value.slice(0, 90))} disabled={prog != null} className="mt-0.5 w-full rounded-lg border border-line px-2.5 py-1.5 text-[14px]" /></label>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-line p-0.5 text-[13px] font-semibold">{[[false, "16:9"], [true, "9:16"]].map(([v, l]) => <button key={l} onClick={() => setVertical(v)} disabled={prog != null} className={`rounded-md px-3 py-1.5 ${vertical === v ? "bg-ink text-white" : "text-ink-soft"}`}>{l}</button>)}</div>
          <select value={musique} onChange={(e) => setMusique(e.target.value)} disabled={prog != null} aria-label="Musique" className="rounded-lg border border-line bg-white px-2.5 py-2 text-[13.5px]">
            {Object.entries(AMBIANCES).map(([k, l]) => <option key={k} value={k}>Musique {l.toLowerCase()}</option>)}<option value="aucune">Sans musique</option></select>
          <button onClick={telecharger} disabled={!pret || prog != null} className="rounded-xl bg-[#1765E8] px-5 py-2.5 text-[14px] font-bold text-white disabled:opacity-50">{prog != null ? `Export… ${Math.round(prog * 100)} %` : "Télécharger la vidéo (MP4, 1080p)"}</button>
          <p className="text-[12.5px] text-ink-soft">L'aperçu est allégé ; la vidéo téléchargée a le flou de mouvement complet.</p>
        </div>
      </div>
      {!pages.current.page && !erreur && <AppCadre slug={app.slug} spec={app.spec} version={app.version ?? 1} capture={["__page__"]} className="fixed -left-[9999px] top-0 h-[900px] w-[1440px] pointer-events-none" />}
      {!pages.current.tel && !erreur && <AppCadre slug={app.slug} spec={app.spec} version={app.version ?? 1} capture={["__page_tel__"]} className="fixed -left-[9999px] top-0 h-[844px] w-[390px] pointer-events-none" />}
    </div>
  );
}
