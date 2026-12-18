import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const LABELS = { fiches: "Fiches", rapports: "Rapports", publicites: "Publicités", projets: "Projets enregistrés" };
export function actualiserQuotas() { window.dispatchEvent(new Event("bingoo-quota-v1")); }

export default function QuotaBingoo({ workspaceId, fields }) {
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    let active = true, seq = 0;
    setSnapshot(null);
    async function lire() {
      const current = ++seq;
      try {
        const { data, error } = await supabase.rpc("bingoo_v1_droits", { p_ws: workspaceId });
        if (active && current === seq) setSnapshot(!error ? { workspaceId, data } : null);
      } catch { if (active && current === seq) setSnapshot(null); }
    }
    if (!workspaceId) return;
    lire();
    window.addEventListener("focus", lire);
    window.addEventListener("bingoo-quota-v1", lire);
    return () => { active = false; window.removeEventListener("focus", lire); window.removeEventListener("bingoo-quota-v1", lire); };
  }, [workspaceId]);
  const data = snapshot && snapshot.workspaceId === workspaceId ? snapshot.data : null;
  if (!["pro", "build"].includes(data?.plan)) return null;
  const items = fields.filter(f => Number.isInteger(data.limites?.[f]) && Number.isInteger(data.utilisation?.[f]));
  if (!items.length) return null;
  return <section aria-label="Utilisation de ton abonnement" className="my-4 flex flex-wrap items-center gap-2 text-sm text-[#52647B]">
    {items.map(f => <div key={f} className="rounded-xl border border-[#E3E8F0] bg-white px-3 py-2">
      {LABELS[f]} : <strong className={data.utilisation[f] >= data.limites[f] ? "text-amber-700" : "text-[#10243E]"}>{data.utilisation[f]} / {data.limites[f]}</strong>{f !== "projets" ? " ce mois-ci" : ""}
    </div>)}
  </section>;
}
