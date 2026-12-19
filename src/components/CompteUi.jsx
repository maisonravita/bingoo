// Briques simples des pages de compte (réglages, aide, abonnement, admin) — repris de l'ancien MonSaas.
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cx } from "../lib/utils";
import Logo from "./Logo";

const OMBRE = "shadow-[0_1px_0_0_rgba(26,26,26,.07),0_0_0_1px_rgba(26,26,26,.07)]";

export function Carte({ titre, sous, actions, children, className, pad = true }) {
  return (
    <section className={cx("rounded-xl bg-white", OMBRE, className)}>
      {(titre || actions) && (
        <div className="flex items-start justify-between gap-3 px-4 pt-4">
          <div className="min-w-0"><h2 className="text-[14px] font-semibold text-[#1A1A1A]">{titre}</h2>{sous && <p className="mt-0.5 text-[13px] text-[#616161]">{sous}</p>}</div>
          {actions}
        </div>
      )}
      <div className={cx(pad && "p-4")}>{children}</div>
    </section>
  );
}

export const Bouton = ({ principal, className, ...p }) => (
  <button {...p} className={cx("inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold transition disabled:opacity-50",
    principal ? "bg-[#303030] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_1px_0_rgba(0,0,0,.4)] hover:bg-[#1A1A1A]" : "bg-white text-[#303030] shadow-[0_1px_0_rgba(0,0,0,.08),0_0_0_1px_rgba(0,0,0,.12)] hover:bg-[#F7F7F7]", className)} />
);

export function Tete({ titre, sous, actions, icone }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      {icone}
      <div className="min-w-0 flex-1">
        <h1 className="text-[20px] font-bold leading-tight text-[#1A1A1A]">{titre}</h1>
        {sous && <div className="mt-0.5 text-[13px] text-[#616161]">{sous}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

// Cadre des pages de compte : le logo et le retour au bureau, rien de l'ancien Bingoo
export function CadreCompte({ children }) {
  const nav = useNavigate();
  return <div className="min-h-screen bg-[#F4F7FB] text-[#10243E]">
    <header className="border-b border-[#E3E8F0] bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <button onClick={() => nav("/")} className="flex items-center gap-2 font-bold"><Logo height={30}/> Bingoo!</button>
        <button onClick={() => nav("/")} className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] bg-white px-3 py-2 text-[14px] font-semibold text-[#164781]"><ArrowLeft size={16}/> Retour au bureau</button>
      </div>
    </header>
    <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
  </div>;
}
