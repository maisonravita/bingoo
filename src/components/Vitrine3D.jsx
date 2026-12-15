// Vitrine 3D (29 nov. 2026) : la vidéo de présentation du site du membre, façon studio de motion design.
// 1. sa page entière est photographiée dans un cadre caché (mode capture « __page__ » de la coque)
// 2. les objets de son métier sont demandés au serveur (créés une fois par métier, gardés)
// 3. la vidéo se calcule dans son navigateur (three.js) : aperçu qui tourne, puis export MP4 image par image.
import { useEffect, useRef, useState } from "react";
import AppCadre from "./AppCadre";
import { fn } from "../lib/supabase";
import { exporterVideo } from "../lib/videoPub";
import { AMBIANCES } from "../lib/musiqueVideo";

const charger = (src, cors = true) => new Promise((ok, ko) => { const i = new Image(); if (cors) i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ko(new Error("Image non chargée")); i.src = src; });
const ETAPES = { page: "Je photographie ton site en entier…", objets: "Je prépare les objets de ton métier…", calcul: "Je monte la vidéo…" };

export default function Vitrine3D({ ws, app, fermer }) {
  const [etape, setEtape] = useState("page"), [pagePrete, setPagePrete] = useState(false), [erreur, setErreur] = useState(null), [prog, setProg] = useState(null), [musique, setMusique] = useState("energique");
  const zone = useRef(null), V = useRef(null), page = useRef(null);
  const s = app.spec ?? {};

  // 1. La page entière, envoyée par le cadre caché
  useEffect(() => {
    const ecoute = (ev) => {
      const d = ev.data; if (d?.type !== "bingoo-page" || d?.slug !== app.slug || d?.tel || page.current) return;
      if (d.erreur || !d.svg) { setErreur(`La photo de ton site n'a pas marché (${d.erreur ?? "vide"}). Réessaie dans un instant.`); return; }
      page.current = d; setEtape("objets"); setPagePrete(true);
    };
    window.addEventListener("message", ecoute);
    const delai = setTimeout(() => { if (!page.current) setErreur("La photo de ton site prend trop de temps. Réessaie dans un instant."); }, 60000);
    return () => { window.removeEventListener("message", ecoute); clearTimeout(delai); };
  }, [app.slug]);

  // 2 et 3. Les objets du métier, puis la vidéo
  useEffect(() => {
    if (!pagePrete) return; // une seule fois (l'étape change ensuite sans relancer ce montage)
    let vivant = true, raf = 0;
    (async () => {
      try {
        const [{ objets, metier }, img] = await Promise.all([fn("r/video-objets", { workspace_id: ws.id, app_id: app.id }), charger(page.current.svg, false)]);
        setEtape("calcul"); console.info("vitrine3d: objets", objets.length, "page", img.width, img.height);
        // La page vectorielle redessinée en image (la 3D a besoin de pixels)
        const H = page.current.blocs.hauteur, c = Object.assign(document.createElement("canvas"), { width: 1440, height: H });
        c.getContext("2d").drawImage(img, 0, 0, 1440, H);
        console.info("vitrine3d: page redessinée");
        const imgs = (await Promise.all(objets.map((u) => charger(u).catch(() => null)))).filter(Boolean);
        console.info("vitrine3d: objets chargés", imgs.length);
        const { creerVitrine3D } = await import("../lib/vitrine3d.js");
        console.info("vitrine3d: moteur chargé");
        if (!vivant) return;
        const police = `'${s.design?.polices?.titres ?? "Plus Jakarta Sans"}', 'Plus Jakarta Sans', system-ui, sans-serif`;
        await Promise.race([document.fonts?.load?.(`800 40px ${police}`).catch(() => null), new Promise((ok) => setTimeout(ok, 3000))]);
        console.info("vitrine3d: police prête");
        V.current = creerVitrine3D({ page: c, blocs: page.current.blocs, objets: imgs, titre: s.nom ?? "", badge: [s.site?.metier || metier, s.site?.ville].filter(Boolean).join(" · "), accent: s.design?.couleurs?.primary, police, largeur: 1920, hauteur: 1080 });
        const cv = V.current.canvas; cv.className = "block h-auto w-full rounded-xl"; zone.current?.replaceChildren(cv);
        setEtape("pret"); console.info("vitrine3d: prêt", V.current.duree);
        const t0 = performance.now();
        const tour = () => { if (!vivant) return; if (!V.current.enExport) V.current.dessinerA(((performance.now() - t0) / 1000) % V.current.duree, 30, true); raf = requestAnimationFrame(tour); };
        tour();
      } catch (x) { console.error("vitrine3d:", x); if (vivant) setErreur(x?.message ?? "La vidéo n'a pas pu être montée."); }
    })();
    return () => { vivant = false; cancelAnimationFrame(raf); };
  }, [pagePrete]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => V.current?.liberer?.(), []);

  const telecharger = async () => {
    if (!V.current) return;
    V.current.enExport = true; setProg(0);
    try {
      const { blob, ext } = await exporterVideo(V.current.canvas, (t) => V.current.dessinerA(t), setProg, musique === "aucune" ? null : musique, 0, V.current.duree);
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `${String(s.nom ?? "site").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-")}-vitrine-3d.${ext}`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (x) { alert(x?.message ?? "Export impossible"); } finally { V.current.enExport = false; setProg(null); }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Vitrine 3D" className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4" onClick={(e) => { if (e.target === e.currentTarget && prog == null) fermer(); }}>
      <div className="w-full max-w-5xl rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-[12px] font-bold uppercase tracking-wide text-[#1765E8]">Nouveau · Vitrine 3D</p><h2 className="text-[20px] font-bold">La vidéo de {s.nom ?? "ton site"}</h2>
            <p className="mt-0.5 text-[13.5px] text-ink-soft">Ton vrai site, filmé en 3D : survol, blocs qui se soulèvent, objets de ton métier, puis ta carte finale.</p></div>
          <button onClick={fermer} disabled={prog != null} className="rounded-lg border border-line px-2.5 py-1.5 text-[13px] font-semibold text-ink-soft hover:text-ink">Fermer</button>
        </div>
        <div className="relative mt-4 overflow-hidden rounded-xl bg-[#EEF3FA]" style={{ aspectRatio: "16/9" }}>
          <div ref={zone} data-vitrine3d className="absolute inset-0" />
          {etape !== "pret" && <div className="absolute inset-0 grid place-items-center text-center">
            {erreur ? <p className="max-w-md px-6 text-[14px] text-bad">{erreur}</p>
              : <div><span className="mx-auto block h-8 w-8 animate-spin rounded-full border-[3px] border-[#1765E8] border-t-transparent" /><p className="mt-3 text-[14px] font-semibold">{ETAPES[etape]}</p><p className="mt-1 text-[12.5px] text-ink-soft">Environ 30 secondes, une seule fois.</p></div>}
          </div>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select value={musique} onChange={(e) => setMusique(e.target.value)} disabled={prog != null} aria-label="Musique" className="rounded-lg border border-line bg-white px-2.5 py-2 text-[13.5px]">
            {Object.entries(AMBIANCES).map(([k, l]) => <option key={k} value={k}>Musique {l.toLowerCase()}</option>)}<option value="aucune">Sans musique</option>
          </select>
          <button onClick={telecharger} disabled={etape !== "pret" || prog != null} className="rounded-xl bg-[#1765E8] px-5 py-2.5 text-[14px] font-bold text-white disabled:opacity-50">{prog != null ? `Export… ${Math.round(prog * 100)} %` : "Télécharger la vidéo (MP4, 1080p)"}</button>
          <p className="text-[12.5px] text-ink-soft">L'aperçu est allégé ; la vidéo téléchargée a le flou de mouvement complet.</p>
        </div>
      </div>
      {!page.current && !erreur && <AppCadre slug={app.slug} spec={app.spec} version={app.version ?? 1} capture={["__page__"]} className="fixed -left-[9999px] top-0 h-[900px] w-[1440px] pointer-events-none" />}
    </div>
  );
}
