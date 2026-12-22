import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// Ce que Bingoo peut faire de chaque SaaS du catalogue. Une seule requête pour toutes les cartes affichées ensemble.
const connus = new Map(), attente = new Map();
let minuteur = null;
async function charger() {
  minuteur = null;
  const lot = [...attente.entries()].slice(0, 60); lot.forEach(([d]) => attente.delete(d));
  if (attente.size) minuteur = setTimeout(charger, 30);
  const { data, error } = await supabase.rpc("saas_niveaux", { p_domaines: lot.map(([d]) => d) });
  const par = new Map((data ?? []).map((x) => [x.domaine, x]));
  lot.forEach(([d, suite]) => { const v = par.get(d) ?? null; if (!error) connus.set(d, v); suite.forEach((f) => f(v)); });
}
export function useNiveau(domaine) {
  const [n, setN] = useState(() => connus.get(domaine) ?? null);
  useEffect(() => {
    if (!domaine) return;
    if (connus.has(domaine)) { setN(connus.get(domaine)); return; }
    let vivant = true; const f = (v) => vivant && setN(v);
    attente.set(domaine, [...(attente.get(domaine) ?? []), f]);
    minuteur ??= setTimeout(charger, 30);
    return () => { vivant = false; };
  }, [domaine]);
  return n;
}
const TXT = {
  constructible: ["Constructible", "bg-[#DCFCE7] text-[#14672F]", "Bingoo sait en construire une version complète et originale."],
  adaptable: ["Version simplifiée", "bg-[#FFEDD5] text-[#8A4B00]", "Bingoo te proposera une version plus simple et originale, décrite avant tout paiement."],
  non_constructible: ["Non constructible", "bg-[#FEE2E2] text-[#9B1C1C]", "Bingoo ne sait pas en livrer une bonne version : à étudier, pas à construire."],
};
export function Niveau({ n, detail = false }) {
  const t = TXT[n?.niveau]; if (!t) return null;
  const phrase = (n.adaptation ? `Version proposée : ${n.adaptation}` : t[2]) + (n.confirme ? "" : " Estimation : vérifiée avant tout paiement.");
  return detail ? <p className={"mt-4 rounded-xl p-3 text-sm " + t[1]}><strong>{t[0]}.</strong> {phrase}</p>
    : <span title={phrase} className={"rounded-md px-2 py-1 text-xs font-bold " + t[1]}>{t[0]}</span>;
}
