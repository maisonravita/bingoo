import { ArrowRight, BarChart3, Compass, Megaphone, Rocket, Video } from "lucide-react";
import { useWs } from "../lib/ws";
import QuotaBingoo from "./QuotaBingoo";
import PremiersClientsV1 from "./PremiersClientsV1.jsx";

export const MODULES_BINGOO = [
  { id: "explorer", label: "Explorer", Icon: Compass, to: "/explorer/decouvrir", description: "Découvre des SaaS aux revenus prouvés et trouve ton prochain business.", actif: true },
  { id: "build", label: "Mon SaaS", Icon: Rocket, to: "/modules/build", description: "Ton logiciel : le voir, le modifier, le publier et encaisser.", actif: true },
  { id: "studio", label: "Studio UGC", Icon: Video, to: "/modules/studio", description: "Les vidéos de lancement de ton SaaS.", actif: true },
  { id: "analytics", label: "Analytics", Icon: BarChart3, to: "/modules/analytics", description: "Les visites, les inscriptions et les revenus de tes SaaS.", actif: true },
  { id: "publicite", label: "Acquisition", Icon: Megaphone, to: "/modules/publicite", description: "Où trouver tes premiers clients, quoi leur dire, et les publicités qui durent dans ton marché.", actif: true },
];

/** Acquisition : le plan du projet et les publicités relevées, tels qu'ils existent aujourd'hui. Et l'écran d'un module sans projet ou sans abonnement. */
export function ModuleBingoo({ module, free = false, projet = false, onOffers, onExplorer, onStudio }) {
  const { ws } = useWs();
  return <section>
    <header className="e-tete"><div><h1>{module.label}</h1><p>{module.description}</p></div></header>
    {free ? <div className="e-bloc"><h2>Compris dans Bingoo Premium</h2><p className="mt-1">Le détail de cet espace s'ouvre avec ton abonnement.</p><button onClick={onOffers} className="e-btn mt-4">Voir Bingoo Premium <ArrowRight size={17}/></button></div>
      : module.id !== "publicite" ? <div className="e-bloc"><h2>Choisis d'abord ton projet</h2><p className="mt-1">Explorer te montre les opportunités qui correspondent à ton profil.</p><button onClick={onExplorer} className="e-btn mt-4">Voir les opportunités <ArrowRight size={17}/></button></div>
      : <div className="e-pile">
        {projet && <PremiersClientsV1 workspaceId={ws?.id} onPubs={onExplorer} onStudio={onStudio}/>}
        <div className="e-bloc"><h2>Les publicités qui marchent</h2><p className="mt-1">Bingoo attend l'ouverture de son accès à la bibliothèque publicitaire de Meta. Les publicités déjà relevées sont dans Explorer.</p>
          <QuotaBingoo workspaceId={ws?.id} fields={["publicites"]}/><button onClick={onExplorer} className="e-btn e-btn-2 mt-1">Voir les publicités <ArrowRight size={17}/></button></div>
      </div>}
  </section>;
}
