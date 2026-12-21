import { useState } from "react";
import { Check, ExternalLink, Loader2 } from "lucide-react";
import { IA_CONSTRUCTION } from "../lib/construireV1.js";
import { copierEtOuvrir, demandeCorrection } from "../lib/presse.js";
import { etatVerif } from "../lib/verifRobot.js";

// Ce que le robot de Bingoo! a trouvé en ouvrant chaque écran, et la demande de correction à envoyer à l'IA du membre
// (elle lit le détail avec voir_saas, puis corrige avec ecrire_ecran).
// Le constat du robot en mots simples (le détail technique reste pour la correction, lue par l'IA)
const clair = (p) => {
  const t = String(p ?? "");
  if (/bloc reste vide|ne trouve rien|bloc vide/i.test(t)) return "une partie de l'écran reste vide avec les données d'exemple.";
  if (/erreur|exception|undefined|is not|cannot/i.test(t)) return "l'écran affiche une erreur à l'ouverture.";
  if (/bouton|clic|ne fait rien/i.test(t)) return "un bouton ne réagit pas.";
  if (/lisib|contraste/i.test(t)) return "un texte est difficile à lire.";
  return t.split(/(?<=[.!?])\s/)[0].slice(0, 140);
};

export default function VerifRobot({ app, nom, onBingoo = null }) {
  const { etat, a_corriger } = etatVerif(app);
  const [copie, setCopie] = useState(null);
  if (etat === "attente") return <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#F5F9FF] px-4 py-3 text-[14px] text-[#26476F]"><Loader2 size={15} className="animate-spin"/> Le robot de Bingoo ouvre chaque écran pour vérifier qu'il marche : les résultats s'affichent ici dès que le test complet est terminé.</p>;
  if (etat === "ok") return <p className="mt-3 flex items-center gap-2 rounded-xl bg-[#EAF7EF] px-4 py-3 text-[14px] font-semibold text-[#167A3E]"><Check size={16}/> Vérifié : tous les écrans s'ouvrent sans erreur.</p>;
  const corriger = async (ia) => setCopie(await copierEtOuvrir(demandeCorrection(nom, app.id), ia.url) ? ia.nom : "echec");
  return <div className="mt-3 rounded-xl border border-[#F3C9C2] bg-[#FFF5F3] p-4">
    <p className="text-[15px] font-bold text-[#A3321F]">{a_corriger.length} écran{a_corriger.length > 1 ? "s" : ""} à corriger</p>
    <ul className="mt-2 space-y-1.5 text-[14px] text-[#5B2A22]">{a_corriger.map((x) => <li key={x.id}><strong>{x.titre}</strong>{x.probleme ? ` : ${clair(x.probleme)}` : ""}</li>)}</ul>
    {onBingoo && <div className="mt-3">{onBingoo === "encours" ? <p className="flex items-center gap-2 text-[14px] font-semibold text-[#5B2A22]"><Loader2 size={15} className="animate-spin"/> Bingoo corrige ton SaaS…</p>
      : <button onClick={onBingoo} className="inline-flex items-center gap-2 rounded-xl bg-[#A3321F] px-4 py-2.5 text-[14px] font-semibold text-white">Faire corriger par Bingoo</button>}</div>}
    <p className="mt-3 text-[14px] text-[#5B2A22]">{onBingoo ? "Ou corrige avec ton IA : " : ""}Bingoo copie la demande de correction et ouvre ton IA : colle et envoie.</p>
    <div className="mt-2 flex flex-wrap gap-2">{IA_CONSTRUCTION.map((ia) => <button key={ia.id} onClick={() => corriger(ia)} className="inline-flex items-center gap-2 rounded-xl bg-[#A3321F] px-4 py-2.5 text-[14px] font-semibold text-white">Corriger avec {ia.nom} <ExternalLink size={14}/></button>)}</div>
    {copie && <p className="mt-2 text-[13px] text-[#5B2A22]">{copie === "echec" ? "La copie n'a pas marché : demande à ton IA « Corrige les écrans signalés par le robot de Bingoo! sur mon SaaS »." : `Demande copiée : colle-la dans ${copie}.`}</p>}
  </div>;
}

