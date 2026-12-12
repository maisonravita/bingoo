import { OFFRES } from "../lib/formules";

// La grille des offres, au design de Mingoo (fond clair, bleu Bingoo!). Utilisée partout où l'on choisit une offre.
export default function GrilleOffres({ onChoisir, actuel, busy, avecFree = true, ctaFree = "Commencer gratuitement" }) {
  const liste = OFFRES.filter((o) => avecFree || o.key !== "essai");
  return (
    <div>
      <div className={`grid gap-3 sm:grid-cols-2 ${liste.length >= 5 ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
        {liste.map((o) => {
          const courant = actuel === o.key;
          return (
            <div key={o.key} className={`flex flex-col rounded-[20px] border p-5 text-left ${o.vedette ? "border-[#1765E8] bg-[#F3F8FF] shadow-[0_0_0_3px_rgba(23,101,232,.12)]" : "border-[#E3ECF7] bg-white"}`}>
              <div className="flex min-h-[26px] items-center justify-between gap-2"><p className="text-[16.5px] font-semibold leading-tight text-[#0D0D0D]">{o.nom}</p>{o.vedette && <span className="shrink-0 rounded-full bg-[#1765E8] px-2 py-0.5 text-[11px] font-semibold text-white">Recommandé</span>}</div>
              <p className="mt-3"><span className="text-[32px] font-medium tracking-[-.04em] text-[#0D0D0D]">{o.prix}</span> <span className="text-[13px] text-[#5D5D5D]">{o.sous}</span></p>
              {o.note && <p className="mt-1 text-[12px] font-medium text-[#1765E8]">{o.note}</p>}
              <ul className="mt-4 flex-1 space-y-2">{o.points.map((p) => <li key={p} className="flex gap-2 text-[13.5px] leading-snug text-[#303030]"><svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-[#1765E8]" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>{p}</li>)}</ul>
              {courant
                ? <span className="mt-5 rounded-full border border-[#B7E4C7] bg-[#ECFDF3] py-2.5 text-center text-[14px] font-semibold text-[#067647]">Ton offre actuelle</span>
                : <button disabled={!!busy} onClick={() => onChoisir(o.key)} className={`mt-5 w-full rounded-full py-2.5 text-[14px] font-semibold transition disabled:opacity-60 ${o.vedette ? "bg-[#1765E8] text-white hover:brightness-110" : "bg-[#0B1B33] text-white hover:bg-[#13294a]"}`}>{busy === o.key ? "…" : o.key === "essai" ? ctaFree : `Choisir ${o.court ?? o.nom}`}</button>}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-center text-[12.5px] text-[#5D5D5D]">Prix TTC, sans engagement : tu changes d'offre ou tu arrêtes quand tu veux. Paiement sécurisé par Stripe.</p>
    </div>
  );
}
