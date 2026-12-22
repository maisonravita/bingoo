import { OFFRES } from "../lib/formules";

const Coche = () => <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-[#1765E8]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>;

// Les offres, au design de Mingoo (fond clair, bleu Bingoo!), utilisées partout où l'on choisit une offre.
// Gratuit et Premium, deux cartes lisibles sur ordinateur et mobile.
export default function GrilleOffres({ onChoisir, actuel, busy, avecFree = true, ctaFree = "Commencer gratuitement" }) {
  const offres = OFFRES.filter((o) => avecFree || o.key !== "essai");
  const bouton = (o, cls) => actuel === o.key
    ? <span className={`rounded-full border border-[#B7E4C7] bg-[#ECFDF3] px-5 py-2.5 text-center text-[14px] font-semibold text-[#067647] ${cls}`}>Ton offre actuelle</span>
    : <button disabled={!!busy} onClick={() => onChoisir(o.key)} className={`rounded-full px-5 py-2.5 text-[14.5px] font-semibold transition disabled:opacity-60 ${o.vedette ? "bg-[#1765E8] text-white hover:brightness-110" : "bg-[#0B1B33] text-white hover:bg-[#13294a]"} ${cls}`}>{busy === o.key ? "…" : o.key === "essai" ? ctaFree : "Lancer mon SaaS"}</button>;
  return (
    <div className="space-y-4">
      <div className={`grid gap-4 ${avecFree ? "md:grid-cols-2" : ""}`}>
        {offres.map((o) => (
          <div key={o.key} className={`flex flex-col rounded-[22px] border p-6 ${o.vedette ? "border-[#1765E8] bg-[#F3F8FF] shadow-[0_0_0_3px_rgba(23,101,232,.12)]" : "border-[#E3ECF7] bg-white"}`}>
            <div className="flex min-h-[28px] flex-wrap items-center justify-between gap-2"><p className="text-[18px] font-semibold leading-tight text-[#0D0D0D]">{o.nom}</p>{o.vedette && <span className="rounded-full bg-[#1765E8] px-2.5 py-0.5 text-[11.5px] font-semibold text-white">Recommandé</span>}</div>
            <p className="mt-3 whitespace-nowrap"><span className="text-[36px] font-medium tracking-[-.04em] text-[#0D0D0D]">{o.prix}</span> <span className="text-[13.5px] text-[#5D5D5D]">{o.sous}</span></p>
            {o.note && <p className="mt-1 text-[12.5px] font-medium text-[#1765E8]">{o.note}</p>}
            <ul className="mt-4 flex-1 space-y-2.5">{o.points.map((p) => <li key={p} className="flex gap-2 text-[14px] leading-snug text-[#303030]"><Coche />{p}</li>)}</ul>
            {bouton(o, "mt-6 w-full")}
          </div>
        ))}
      </div>
      <p className="text-center text-[12.5px] text-[#5D5D5D]">Prix TTC, sans engagement. Paiement sécurisé par Stripe. Aucun revenu garanti.</p>
    </div>
  );
}
