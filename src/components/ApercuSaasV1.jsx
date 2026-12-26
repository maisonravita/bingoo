import { useEffect, useRef, useState } from "react";
import { Loader2, Maximize2, Monitor, Smartphone, X } from "lucide-react";
import AppCadre from "./AppCadre.jsx";

// Aperçu du SaaS du membre dans son bureau : la vraie page, rendue par le même moteur que le site en ligne,
// réduite pour tenir dans la carte. Mode aperçu : aucune visite n'est comptée, aucun traceur n'est chargé.
const TAILLES = { ordi: { l: 1280, h: 800 }, mobile: { l: 390, h: 760 } };

export default function ApercuSaasV1({ app }) {
  const [vue, setVue] = useState("accueil"), [ecran, setEcran] = useState(() => window.innerWidth < 640 ? "mobile" : "ordi"), [plein, setPlein] = useState(false);
  const boite = useRef(null), fermer = useRef(null);
  const [largeur, setLargeur] = useState(800);
  useEffect(() => {
    const el = boite.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setLargeur(e.contentRect.width));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // Le moteur garde la page masquée jusqu'à son premier rendu (6 s au plus) : un message évite un cadre blanc
  const [charge, setCharge] = useState(true);
  useEffect(() => { setCharge(true); const t = setTimeout(() => setCharge(false), 5500); return () => clearTimeout(t); }, [vue, ecran]);
  useEffect(() => { if (!plein) return; fermer.current?.focus(); const k = (e) => { if (e.key === "Escape") setPlein(false); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [plein]);
  const spec = app.spec ?? app.brouillon;
  if (!spec) return null;
  const t = TAILLES[ecran], ordi = ecran === "ordi";
  const echelle = Math.min(1, (ordi ? largeur : Math.min(largeur, 330)) / t.l);
  const cadre = (cle) => <AppCadre key={`${app.id}-${vue}-${cle}`} apercu tour={vue === "demo"} slug={app.slug} spec={spec} version={app.version} paiement={app.paiement} className="h-full w-full border-0"/>;
  const vues = <div className="e-segment" role="group" aria-label="Partie du SaaS"><button aria-pressed={vue === "accueil"} onClick={() => setVue("accueil")}>Page de vente</button><button aria-pressed={vue === "demo"} onClick={() => setVue("demo")}>Application</button></div>;
  return <div className="min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-2">{vues}
      <div className="e-segment" role="group" aria-label="Affichage"><button aria-pressed={ordi} onClick={() => setEcran("ordi")} aria-label="Vue ordinateur" title="Ordinateur"><Monitor size={18}/></button><button aria-pressed={!ordi} onClick={() => setEcran("mobile")} aria-label="Vue téléphone" title="Téléphone"><Smartphone size={18}/></button><button onClick={() => setPlein(true)} aria-label="Plein écran" title="Plein écran"><Maximize2 size={17}/></button></div>
    </div>
    <div ref={boite} className="mt-3 w-full">
      <div className="relative mx-auto overflow-hidden rounded-2xl" style={{ background: "#fff", width: t.l * echelle, height: t.h * echelle, boxShadow: "0 26px 70px rgba(2,8,26,.55)" }}>
        {charge && <div role="status" className="absolute inset-0 z-10 grid place-items-center text-[14px] font-semibold" style={{ background: "#fff", color: "#52647B" }}><span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin"/> Chargement de ton SaaS…</span></div>}
        <div style={{ width: t.l, height: t.h, transform: `scale(${echelle})`, transformOrigin: "top left" }}>{!plein && cadre("carte")}</div>
      </div>
    </div>
    {plein && <div className="e-ecran-plein" role="dialog" aria-modal="true" aria-label="Aperçu en plein écran"><header>{vues}<button ref={fermer} className="e-btn e-btn-2" onClick={() => setPlein(false)}><X size={17}/> Fermer</button></header>
      <div className="mx-auto min-h-0 w-full flex-1" style={{ background: "#fff", maxWidth: ordi ? "none" : 430 }}>{cadre("plein")}</div></div>}
  </div>;
}
