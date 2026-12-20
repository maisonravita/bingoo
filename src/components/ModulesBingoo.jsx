import { ArrowRight, BarChart3, Compass, Megaphone, Rocket, Video } from "lucide-react";
import { useWs } from "../lib/ws";
import { planV1 } from "../lib/bingooV1Access.js";
import QuotaBingoo from "./QuotaBingoo";

export const MODULES_BINGOO = [
  { id: "explorer", label: "Bingoo Explorer", icon: "search", Icon: Compass, to: "/explorer/decouvrir", description: "Découvre les SaaS aux revenus vérifiés et trouve ton prochain business.", actif: true },
  { id: "build", label: "Bingoo Build", icon: "rocket", Icon: Rocket, to: "/modules/build", description: "Prépare ton produit, puis construis-le avec ton IA ou laisse Bingoo le construire pour toi (Bingoo Build).", actif: true },
  { id: "studio", label: "Studio UGC", icon: "video", Icon: Video, to: "/modules/studio", description: "Vidéos UGC pour ton SaaS : scripts plan par plan à tourner, ou joués par un avatar (Bingoo Build).", actif: true },
  { id: "analytics", label: "Bingoo Analytics", icon: "chart", Icon: BarChart3, to: "/modules/analytics", description: "Suis les visiteurs, les inscriptions, les paiements et le revenu de tes SaaS au même endroit.", actif: true },
  { id: "publicite", label: "Bingoo Publicité", icon: "mega", Icon: Megaphone, to: "/modules/publicite", description: "Les publicités des SaaS qui marchent, pour préparer ta propre stratégie.", actif: true },
];

export function ModuleBingoo({ module, free = false, onOffers, onExplorer }) {
  const { ws } = useWs();
  const regime = planV1(ws);
  const { Icon } = module;
  const legacy = regime === "legacy";
  return <section className="rounded-2xl border border-[#E3E8F0] bg-white p-5 text-[#10243E] sm:p-8">
    <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#EAF2FF] text-[#1765E8]"><Icon size={28}/></div>
    <h1 className="text-[30px] font-bold tracking-tight sm:text-[38px]">{module.label}</h1>
    <p className="mt-2 max-w-xl text-[16px] leading-relaxed text-[#52647B]">{module.description}</p>
    {!module.actif ? <>
      <p className="mt-5 inline-flex rounded-full bg-[#EEF2F7] px-3 py-1 text-[13px] font-semibold text-[#52647B]">En développement</p>
      <p className="mt-3 text-sm text-[#52647B]">Cet espace n'est pas encore disponible.</p>
    </> : free ? <>
      <p className="mt-5 text-sm font-medium text-[#52647B]">Les fonctionnalités détaillées sont réservées aux abonnés Pro et Build.</p>
      <button onClick={onOffers} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 font-semibold text-white">Voir les offres <ArrowRight size={17}/></button>
    </> : <>
      {!legacy && module.id === "build" && <QuotaBingoo workspaceId={ws?.id} fields={["projets"]}/>}
      {!legacy && module.id === "publicite" && <QuotaBingoo workspaceId={ws?.id} fields={["publicites"]}/>}
      {module.id === "build" && <div className="mt-5 flex flex-wrap gap-3">
        <button onClick={onExplorer} className="inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 font-semibold text-white">Choisir mon business <ArrowRight size={17}/></button>
      </div>}
      {module.id === "publicite" && <>
        <p className="mt-5 rounded-xl bg-[#F0F6FE] p-3 text-[14px] leading-relaxed text-[#26476F]"><strong>Bientôt ici : toutes les pubs Meta des SaaS, au même endroit.</strong> Bingoo attend l'ouverture de son accès à la bibliothèque publicitaire de Meta. En attendant, les pubs déjà relevées sont dans Explorer, onglet « Pubs qui marchent ».</p>
        <p className="mt-3 text-sm text-[#52647B]">Ouvre une fiche dans Explorer, puis consulte ses publicités. {regime === "pro" ? "5 publicités par SaaS et 30 au total par mois." : regime === "build" ? "150 publicités au total par mois." : ""}</p>
        <button onClick={onExplorer} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 font-semibold text-white">Voir les pubs qui marchent <ArrowRight size={17}/></button>
      </>}
    </>}
  </section>;
}
