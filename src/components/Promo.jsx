// Style « Promo » (30 nov. 2026) : la pub verticale d'un jeu concours ou d'une offre, au rythme des pubs de grandes marques.
// Ses photos (celles de son site), les objets de son métier (créés une fois, gardés) et ses mots ; aperçu, puis MP4 vertical.
import { useEffect, useRef, useState } from "react";
import { fn } from "../lib/supabase";
import { exporterVideo } from "../lib/videoPub";
import { AMBIANCES } from "../lib/musiqueVideo";

const charger = (src) => new Promise((ok, ko) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ko(new Error("Image non chargée")); i.src = src; });
const MOIS = ["JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN", "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE"];
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

export default function Promo({ ws, app, fermer }) {
  const s = app?.spec ?? {}, nom = String(s.nom ?? ws?.name ?? "Mon commerce");
  const [f, setF] = useState({ gagne: "Gagne", lot: `1 ${String(s.site?.metier ?? "prestation").toLowerCase().includes("barb") ? "coupe" : "prestation"} offerte`, prix: "40 €", prixSous: "offerts", jour: "vendredi", action: "Réserve maintenant", semaines: 4 });
  const [etat, setEtat] = useState("prepa"), [erreur, setErreur] = useState(null), [prog, setProg] = useState(null), [musique, setMusique] = useState("energique"), [version, setVersion] = useState(0);
  const zone = useRef(null), V = useRef(null), res = useRef(null);
  const maj = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value.slice(0, 40) }));

  // Les photos de son site et les objets de son métier, une seule fois
  useEffect(() => {
    let vivant = true;
    (async () => {
      try {
        const urls = Object.values(s.site?.page?.images ?? {}).map((x) => x?.url).filter(Boolean).slice(0, 4);
        const [photos, ob] = await Promise.all([Promise.all(urls.map((u) => charger(u).catch(() => null))), fn("r/video-objets", { workspace_id: ws.id, app_id: app.id }).catch(() => ({ objets: [] }))]);
        const objets = (await Promise.all((ob.objets ?? []).map((u) => charger(u).catch(() => null)))).filter(Boolean);
        // Les polices des grands mots : la feuille de style d'abord, puis les polices elles-mêmes (sinon le texte sort dans une police de secours)
        const lien = document.createElement("link"); lien.rel = "stylesheet"; lien.href = "https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@600;700;800;900&display=swap";
        await new Promise((ok) => { lien.onload = ok; lien.onerror = ok; document.head.appendChild(lien); setTimeout(ok, 5000); });
        await Promise.race([Promise.all([document.fonts.load("400 100px Anton"), document.fonts.load("800 100px Inter"), document.fonts.load("700 100px Inter")]), new Promise((ok) => setTimeout(ok, 5000))]);
        if (!vivant) return; res.current = { photos: photos.filter(Boolean), objets }; setEtat("pret");
      } catch (x) { if (vivant) setErreur(x?.message ?? "La vidéo n'a pas pu être préparée."); }
    })();
    return () => { vivant = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // La vidéo, refaite quand les mots changent (après une petite pause de frappe)
  useEffect(() => {
    if (etat !== "pret") return;
    let vivant = true, raf = 0;
    const id = setTimeout(async () => {
      const { creerPromo } = await import("../lib/promo.js");
      if (!vivant) return;
      V.current?.liberer?.();
      const d = new Date(), m = (d.getMonth() + (d.getDate() > 20 ? 1 : 0)) % 12, an = d.getFullYear() + (m < d.getMonth() ? 1 : 0);
      const premier = (new Date(an, m, 1).getDay() + 6) % 7, jours = new Date(an, m + 1, 0).getDate(), jj = JOURS.indexOf(f.jour.toLowerCase());
      const marques = jj < 0 ? [] : Array.from({ length: jours }, (_, i) => i + 1).filter((n) => new Date(an, m, n).getDay() === jj).slice(0, Math.max(1, Number(f.semaines) || 4));
      const c = s.design?.couleurs?.primary;
      V.current = creerPromo({ ...res.current, couleurs: c ? { ciel: c } : {}, textes: {
        gagne: f.gagne, carte: f.lot, offre: f.lot, mois: MOIS[m], premier, jours, marques, geant1: (f.lot.split(" ").find((w) => w.length > 3) ?? f.lot).toUpperCase(), geant2: nom.toUpperCase(),
        prix: f.prix, prixSous: f.prixSous, semaines: [`${f.semaines} SEMAINES`, `${f.semaines} GAGNANTS`], jour: f.jour, action: f.action, finHaut: "rendez-vous chez", finNom: nom.toUpperCase() } });
      const cv = V.current.canvas; cv.className = "absolute inset-0 h-full w-full"; zone.current?.replaceChildren(cv);
      const t0 = performance.now();
      const tour = () => { if (!vivant) return; if (!V.current.enExport) V.current.dessinerA(((performance.now() - t0) / 1000) % V.current.duree, 30, true); raf = requestAnimationFrame(tour); };
      tour();
    }, 500);
    return () => { vivant = false; clearTimeout(id); cancelAnimationFrame(raf); };
  }, [etat, JSON.stringify(f), version]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => V.current?.liberer?.(), []);

  const telecharger = async () => {
    const v = V.current; if (!v) return; v.enExport = true; setProg(0);
    try {
      const { blob, ext } = await exporterVideo(v.canvas, (t) => v.dessinerA(t), setProg, musique === "aucune" ? null : musique, 0, v.duree);
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${nom.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-")}-promo.${ext}`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (x) { alert(x?.message ?? "Export impossible"); } finally { v.enExport = false; setProg(null); }
  };
  const champ = (k, l) => <label className="block"><span className="text-[12.5px] font-semibold text-ink-soft">{l}</span><input value={f[k]} onChange={maj(k)} disabled={prog != null} className="mt-0.5 w-full rounded-lg border border-line px-2.5 py-1.5 text-[14px]" /></label>;
  return (
    <div role="dialog" aria-modal="true" aria-label="Promo" className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4" onClick={(e) => { if (e.target === e.currentTarget && prog == null) fermer(); }}>
      <div className="w-full max-w-4xl rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-[12px] font-bold uppercase tracking-wide text-[#1765E8]">Nouveau · Promo</p><h2 className="text-[20px] font-bold">La pub de ton jeu concours</h2>
            <p className="mt-0.5 text-[13.5px] text-ink-soft">25 secondes en vertical pour TikTok, Reels et Stories : tes photos, les objets de ton métier, tes mots.</p></div>
          <button onClick={fermer} disabled={prog != null} className="rounded-lg border border-line px-2.5 py-1.5 text-[13px] font-semibold text-ink-soft hover:text-ink">Fermer</button>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-[300px_1fr]">
          <div ref={zone} className="relative mx-auto grid h-[533px] w-[300px] place-items-center overflow-hidden rounded-2xl bg-[#C9D8FF]">
            {etat !== "pret" && <div className="px-6 text-center text-[13.5px]">{erreur ? <p className="text-bad">{erreur}</p> : <><span className="mx-auto block h-7 w-7 animate-spin rounded-full border-[3px] border-[#1765E8] border-t-transparent" /><p className="mt-3 font-semibold">Je prépare tes photos et les objets de ton métier…</p></>}</div>}
          </div>
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">{champ("gagne", "Le premier mot")}{champ("lot", "Ce qu'on gagne")}{champ("prix", "Sa valeur")}{champ("prixSous", "Sous la valeur")}{champ("jour", "Jour du tirage")}{champ("semaines", "Nombre de semaines")}</div>
            {champ("action", "Le bouton de la fin")}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <select value={musique} onChange={(e) => setMusique(e.target.value)} disabled={prog != null} aria-label="Musique" className="rounded-lg border border-line bg-white px-2.5 py-2 text-[13.5px]">
                {Object.entries(AMBIANCES).map(([k, l]) => <option key={k} value={k}>Musique {l.toLowerCase()}</option>)}<option value="aucune">Sans musique</option></select>
              <button onClick={telecharger} disabled={etat !== "pret" || prog != null} className="rounded-xl bg-[#1765E8] px-5 py-2.5 text-[14px] font-bold text-white disabled:opacity-50">{prog != null ? `Export… ${Math.round(prog * 100)} %` : "Télécharger (MP4 vertical, 1080p)"}</button>
            </div>
            <p className="text-[12.5px] text-ink-soft">L'aperçu est allégé ; la vidéo téléchargée a le flou de mouvement complet. Les dates marquées sont les {f.jour}s du mois du tirage.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
