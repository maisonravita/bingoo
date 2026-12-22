import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { cx } from "../lib/utils";
import CompanyLogo from "./CompanyLogo";

// « Bingoo! dans ton IA » (questions qui se tapent toutes seules, avec de vraies réponses).
const JK = { fontFamily: "'Plus Jakarta Sans', Geist, system-ui, sans-serif" };
const dollars = (n) => `${Math.round(Number(n) || 0).toLocaleString("fr-FR").replace(/\s/g, " ")} $`;
const pct = (n) => `${Number(n) > 0 ? "+" : ""}${Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

// Un seul appel partagé par les deux sections (données mises en cache côté base toutes les 3 heures)
let promesse = null;
function useVitrine() {
  const [v, setV] = useState(null);
  useEffect(() => {
    promesse ??= supabase.rpc("saas_accueil_vitrine").then(({ data }) => data ?? null, () => null);
    let ok = true; promesse.then((d) => ok && setV(d)); return () => { ok = false; };
  }, []);
  return v;
}

export function Badge({ children, sombre = false }) {
  return (
    <div className="flex items-center justify-center gap-4" style={JK}>
      <span className={cx("h-px w-10 sm:w-16", sombre ? "bg-white/25" : "bg-ink/15")} aria-hidden />
      <span className={cx("rounded-full border px-4 py-1.5 text-[13px] font-semibold", sombre ? "border-white/15 bg-white/[.06] text-white/85" : "border-black/[.08] bg-white text-ink-soft shadow-[0_2px_10px_-6px_rgba(0,0,0,.25)]")}>{children}</span>
      <span className={cx("h-px w-10 sm:w-16", sombre ? "bg-white/25" : "bg-ink/15")} aria-hidden />
    </div>
  );
}

const Mini = ({ valeurs }) => {
  const v = valeurs?.filter((x) => x != null) ?? [];
  if (v.length < 2) return null;
  const max = Math.max(...v, 1);
  const d = v.map((x, i) => `${i ? "L" : "M"}${(i / (v.length - 1)) * 100},${28 - (x / max) * 26}`).join(" ");
  return <svg viewBox="0 0 100 30" className="h-8 w-24 shrink-0" preserveAspectRatio="none" aria-hidden><path d={d} fill="none" stroke="#2BB673" strokeWidth="2.2" vectorEffect="non-scaling-stroke" /></svg>;
};

/* ---------- Bingoo! dans ton IA ---------- */
export function BingooIA({ go }) {
  const data = useVitrine();
  const qs = useMemo(() => (data?.questions ?? []).filter((q) => q?.saas?.length), [data]);
  const [qi, setQi] = useState(0);
  const [tape, setTape] = useState("");
  const [fini, setFini] = useState(false);
  const ref = useRef(null);
  const [vu, setVu] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!("IntersectionObserver" in window)) { setVu(true); return; }
    const io = new IntersectionObserver(([e]) => setVu(e.isIntersecting), { threshold: 0.3 });
    io.observe(el); return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!vu || !qs.length) return;
    const q = qs[qi % qs.length].q;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setTape(q); setFini(true); return; }
    setTape(""); setFini(false);
    let k = 0, t2;
    const t = setInterval(() => { k++; setTape(q.slice(0, k)); if (k >= q.length) { clearInterval(t); t2 = setTimeout(() => setFini(true), 450); } }, 38);
    return () => { clearInterval(t); clearTimeout(t2); };
  }, [qi, vu, qs]);
  useEffect(() => {
    if (!fini || qs.length < 2) return;
    const t = setTimeout(() => setQi((k) => (k + 1) % qs.length), 5200);
    return () => clearTimeout(t);
  }, [fini, qs.length]);
  const q = qs[qi % (qs.length || 1)];

  return (
    <section id="ia" ref={ref} className="reveal relative mx-2 sm:mx-3 overflow-hidden rounded-[22px] scroll-mt-24 bg-[#0B1B33] px-5 sm:px-10 py-20 sm:py-28 text-white" style={{ ...JK, backgroundImage: "radial-gradient(ellipse 55% 60% at 80% 40%, rgba(30,95,208,.55) 0, transparent 70%), radial-gradient(ellipse 40% 50% at 5% 95%, rgba(47,123,234,.35) 0, transparent 70%)" }}>
      <div className="relative z-[1] mx-auto max-w-[1200px]">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
          <div>
            <div className="flex lg:justify-start"><Badge sombre>Bingoo! dans ton assistant</Badge></div>
            <h2 className="mt-6 text-[34px] sm:text-[52px] font-medium leading-[1.04] tracking-[-.045em]">Demande à ton assistant.<br /><span className="text-[#D9F96B]">Elle fouille dans Bingoo!</span></h2>
            <p className="mt-5 max-w-[480px] text-[17px] leading-[1.55] text-white/70">Branche Bingoo! à ton assistant : Claude, ChatGPT, Le Chat, Gemini, Perplexity… Pose ta question comme tu la penses : ton assistant cherche dans les SaaS suivis et te répond avec leurs vrais chiffres.</p>
            <button onClick={go} className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#D9F96B] px-7 py-3.5 text-[15px] font-semibold text-[#0B1B33] hover:bg-[#E6FB92] transition" style={{ fontFamily: "'Plus Jakarta Sans', Geist, system-ui, sans-serif", textTransform: "uppercase", letterSpacing: ".12em", fontSize: 12 }}>Brancher Bingoo! à mon assistant →</button>
            <p className="mt-3 text-[13px] text-white/50">Essai gratuit, sans carte. Les chiffres complets sont inclus dans les offres payantes.</p>
          </div>

          <div className="min-w-0 rounded-2xl border border-white/10 bg-white/[.04] p-4 sm:p-5">
            <div className="flex items-start gap-3 rounded-2xl bg-white px-4 py-3.5 text-[#15171F]">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#15171F] text-[12px] font-bold text-white">Toi</span>
              <p className="min-h-[48px] text-[16px] sm:text-[17px] font-semibold leading-snug">{tape}<span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] bg-accent animate-pulse" aria-hidden /></p>
            </div>
            <div className="mt-4 space-y-2.5 min-h-[246px]">
              {fini && q?.saas.map((x, k) => (
                <div key={`${qi}-${x.domaine}`} className="land-in flex items-center gap-3 rounded-2xl bg-white/[.08] border border-white/10 px-3.5 py-3" style={{ animationDelay: `${k * 0.12}s` }}>
                  <CompanyLogo name={x.nom} url={`https://${x.domaine}`} className="h-10 w-10" />
                  <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-bold">{x.nom}</p><p className="text-[13px] text-white/60 tnum">{dollars(x.mrr)} / mois · <span className="text-[#5BD69A]">{pct(x.crois)}</span></p></div>
                  <Mini valeurs={x.courbe} />
                </div>
              ))}
              {!fini && <p className="px-1 pt-2 text-[13.5px] text-white/45">{tape ? "Ton assistant cherche dans Bingoo!…" : ""}</p>}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{qs.map((x, k) => <button key={x.q} onClick={() => setQi(k)} className={cx("rounded-full px-3 py-1.5 text-[12.5px] transition", k === qi % qs.length ? "bg-white text-[#15171F] font-semibold" : "bg-white/[.08] text-white/70 hover:bg-white/15")}>{x.q}</button>)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
