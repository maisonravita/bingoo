import { useEffect, useRef, useState } from "react";
import { ExternalLink, Loader2, Monitor, Smartphone } from "lucide-react";
import AppCadre from "./AppCadre.jsx";

// Aperçu du SaaS du membre dans son bureau : la vraie page, rendue par le même moteur que le site en ligne,
// réduite pour tenir dans la carte. Mode aperçu : aucune visite n'est comptée, aucun traceur n'est chargé.
const TAILLES = { ordi: { l: 1280, h: 800 }, mobile: { l: 390, h: 760 } };

export default function ApercuSaasV1({ app, prive = false }) {
  const [vue, setVue] = useState("accueil");
  const [ecran, setEcran] = useState("ordi");
  const boite = useRef(null);
  const [largeur, setLargeur] = useState(800);
  useEffect(() => {
    const el = boite.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setLargeur(e.contentRect.width));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  // Le moteur garde la page masquée jusqu'à son premier rendu (6 s au plus) : un message évite un cadre blanc
  const [charge, setCharge] = useState(true);
  useEffect(() => { setCharge(true); const t = setTimeout(() => setCharge(false), 5500); return () => clearTimeout(t); }, [vue, ecran]);
  const spec = app.spec ?? app.brouillon;
  if (!spec) return null;
  const t = TAILLES[ecran];
  const echelle = Math.min(1, (ecran === "ordi" ? largeur : Math.min(largeur, 320)) / t.l);
  const adresse = `https://www.bingoo.fr/#/app/${app.slug}${vue === "demo" ? "?tour=1" : ""}`;
  const onglet = (actif) => `rounded-lg px-3 py-1.5 text-[13px] font-semibold ${actif ? "bg-white text-[#1765E8] shadow-sm" : "text-[#52647B]"}`;
  return <div className="mt-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex gap-1 rounded-xl bg-[#EEF2F7] p-1">
        <button className={onglet(vue === "accueil")} onClick={() => setVue("accueil")}>Page d'accueil</button>
        <button className={onglet(vue === "demo")} onClick={() => setVue("demo")}>L'application (démo)</button>
      </div>
      <div className="flex items-center gap-1 rounded-xl bg-[#EEF2F7] p-1">
        <button className={onglet(ecran === "ordi")} onClick={() => setEcran("ordi")} aria-label="Vue ordinateur"><Monitor size={16}/></button>
        <button className={onglet(ecran === "mobile")} onClick={() => setEcran("mobile")} aria-label="Vue téléphone"><Smartphone size={16}/></button>
        {!prive && <a href={adresse} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex items-center gap-1 px-2 text-[13px] font-semibold text-[#1765E8]">Plein écran <ExternalLink size={14}/></a>}
      </div>
    </div>
    <div ref={boite} className="mt-3 w-full">
      <div className="mx-auto overflow-hidden rounded-xl border border-[#D5E3F2] bg-white shadow-sm" style={{ width: t.l * echelle, height: t.h * echelle }}>
        <div className="flex h-7 items-center gap-1.5 border-b border-[#E3E8F0] bg-[#F4F6FA] px-3" style={{ display: ecran === "ordi" ? "flex" : "none" }}>
          <span className="h-2.5 w-2.5 rounded-full bg-[#E3E8F0]"/><span className="h-2.5 w-2.5 rounded-full bg-[#E3E8F0]"/><span className="h-2.5 w-2.5 rounded-full bg-[#E3E8F0]"/>
          <span className="ml-3 truncate text-[11px] text-[#7A8AA0]">bingoo.fr/app/{app.slug}</span>
        </div>
        <div className="relative">{charge && <div className="absolute inset-0 z-10 grid place-items-center bg-white text-[14px] font-semibold text-[#52647B]" style={{ height: t.h * echelle - (ecran === "ordi" ? 28 : 0) }}><span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin"/> Chargement de ton SaaS…</span></div>}
        <div style={{ width: t.l, height: t.h - (ecran === "ordi" ? 28 / echelle : 0), transform: `scale(${echelle})`, transformOrigin: "top left" }}>
          <AppCadre key={`${app.id}-${vue}`} apercu tour={vue === "demo"} slug={app.slug} spec={spec} version={app.version} paiement={app.paiement} className="h-full w-full border-0"/>
        </div></div>
      </div>
    </div>
  </div>;
}
