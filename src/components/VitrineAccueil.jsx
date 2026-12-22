import { cx } from "../lib/utils";

export function Fenetre({ children, className = "", titre }) {
  return (
    <div className={cx("fx-carte fx-spot overflow-hidden rounded-2xl border border-black/10 bg-white text-left text-ink shadow-[0_40px_90px_-45px_rgba(21,23,42,.55)]", className)} style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <div className="flex items-center gap-1.5 border-b border-line bg-[#FBFAF8] px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#E3E1D9]" /><span className="h-2.5 w-2.5 rounded-full bg-[#E3E1D9]" /><span className="h-2.5 w-2.5 rounded-full bg-[#E3E1D9]" />
        {titre && <span className="ml-3 truncate text-[12px] font-medium text-ink-faint">{titre}</span>}
        <span className="ml-auto hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-good"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-good opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-good" /></span></span>
      </div>
      <div className="fx-filet" aria-hidden />
      {children}
    </div>
  );
}
