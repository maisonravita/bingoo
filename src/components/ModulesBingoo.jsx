import { ArrowRight, BarChart3, Compass, Megaphone, Rocket, ShoppingBag, Video } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useWs } from "../lib/ws";
import { planV1 } from "../lib/bingooV1Access.js";
import QuotaBingoo from "./QuotaBingoo";

export const MODULES_BINGOO = [
  { id: "explorer", label: "Bingoo Explorer", icon: "search", Icon: Compass, to: "/explorer/decouvrir", description: "Découvre les SaaS aux revenus vérifiés et trouve ton prochain business.", actif: true },
  { id: "build", label: "Bingoo Build", icon: "rocket", Icon: Rocket, to: "/modules/build", description: "Prépare ton produit et construis-le avec ton IA. La construction intégrée par Bingoo est en développement.", actif: true },
  { id: "studio", label: "Bingoo Studio", icon: "video", Icon: Video, to: "/modules/studio", description: "Crée des vidéos, des avatars et des créateurs UGC pour tes business.", actif: false },
  { id: "commerce", label: "Bingoo Commerce", icon: "shop", Icon: ShoppingBag, to: "/modules/commerce", description: "Découvre des opportunités e-commerce et prépare le lancement de ta boutique.", actif: false },
  { id: "analytics", label: "Bingoo Analytics", icon: "chart", Icon: BarChart3, to: "/modules/analytics", description: "Suis les revenus, les abonnements et la croissance de tes produits au même endroit.", actif: false },
  { id: "publicite", label: "Bingoo Publicité", icon: "mega", Icon: Megaphone, to: "/modules/publicite", description: "Étudie les publicités disponibles des SaaS pour préparer ta propre stratégie.", actif: true },
];

export function ModuleBingoo({ module, free = false, onOffers }) {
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
      {module.id === "studio" && legacy && !free && <Link className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] px-4 py-2.5 font-semibold" to="/explorer/motion">Accéder aux vidéos existantes <ArrowRight size={17}/></Link>}
    </> : free ? <>
      <p className="mt-5 text-sm font-medium text-[#52647B]">Les fonctionnalités détaillées sont réservées aux abonnés Pro et Build.</p>
      <button onClick={onOffers} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 font-semibold text-white">Voir les offres <ArrowRight size={17}/></button>
    </> : <>
      {!legacy && module.id === "build" && <QuotaBingoo workspaceId={ws?.id} fields={["projets"]}/>}
      {!legacy && module.id === "publicite" && <QuotaBingoo workspaceId={ws?.id} fields={["publicites"]}/>}
      {module.id === "build" && <div className="mt-5 flex flex-wrap gap-3">
        <Link to={legacy ? "/explorer/projets" : "/explorer/decouvrir"} className="inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 font-semibold text-white">{legacy ? "Mes projets" : "Préparer mon projet"} <ArrowRight size={17}/></Link>
      </div>}
      {module.id === "publicite" && <>
        <p className="mt-5 text-sm text-[#52647B]">Ouvre une fiche dans Explorer, puis consulte ses publicités. {regime === "pro" ? "5 publicités par SaaS et 30 au total par mois." : regime === "build" ? "150 publicités au total par mois." : ""}</p>
        <Link to="/explorer/decouvrir" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1765E8] px-5 py-3 font-semibold text-white">Choisir un SaaS <ArrowRight size={17}/></Link>
      </>}
    </>}
  </section>;
}

export default function PageModuleBingoo() {
  const { moduleId } = useParams();
  const module = MODULES_BINGOO.find(m => m.id === moduleId);
  if (!module) return <Navigate to="/explorer/bureau" replace/>;
  if (module.id === "explorer") return <Navigate to={module.to} replace/>;
  return <ModuleBingoo module={module}/>;
}
