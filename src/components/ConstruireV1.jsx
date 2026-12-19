import { useState } from "react";
import { Check, ChevronDown, Copy, ExternalLink, FileText, Rocket, UploadCloud } from "lucide-react";
import { dossierLancement, instructionsConstruction, IA_CONSTRUCTION } from "../lib/construireV1.js";
import { normaliserBrouillon } from "../lib/onboardingV1.js";

const fr = (n) => new Intl.NumberFormat("fr-FR").format(n);

// Copie synchrone d'abord (garde le clic de l'utilisateur, marche avant l'ouverture d'un onglet),
// puis l'API presse-papiers avec un délai maximal : elle peut rester bloquée selon le navigateur.
function copierSync(texte) {
  try {
    const t = document.createElement("textarea"); t.value = texte; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select(); const ok = document.execCommand("copy"); t.remove(); return ok;
  } catch { return false; }
}
async function copier(texte) {
  if (copierSync(texte)) return true;
  try {
    return await Promise.race([navigator.clipboard.writeText(texte).then(() => true, () => false), new Promise((r) => setTimeout(() => r(false), 1500))]);
  } catch { return false; }
}

function Etape({ n, titre, sousTitre, children, fait }) {
  return <section className="rounded-2xl border border-[#E3E8F0] bg-white p-5 sm:p-7">
    <div className="flex items-start gap-4">
      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[15px] font-bold ${fait ? "bg-[#E6F6EC] text-[#167A3E]" : "bg-[#EAF2FF] text-[#1765E8]"}`}>{fait ? <Check size={18}/> : n}</span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[20px] font-bold tracking-tight text-[#10243E] sm:text-[22px]">{titre}</h2>
        {sousTitre && <p className="mt-1 text-[15px] leading-relaxed text-[#52647B]">{sousTitre}</p>}
        <div className="mt-4">{children}</div>
      </div>
    </div>
  </section>;
}

function Bloc({ titre, items, texte }) {
  return <div className="rounded-xl bg-[#F5F8FC] p-4">
    <p className="text-[13px] font-semibold uppercase tracking-wide text-[#52647B]">{titre}</p>
    {texte && <p className="mt-1.5 text-[15px] leading-relaxed text-[#10243E]">{texte}</p>}
    {items && <ul className="mt-2 space-y-1.5">{items.map((x) => <li key={x} className="flex gap-2 text-[15px] leading-snug text-[#10243E]"><Check size={16} className="mt-0.5 shrink-0 text-[#1765E8]"/>{x}</li>)}</ul>}
  </div>;
}

export default function ConstruireV1({ draft: raw }) {
  const draft = normaliserBrouillon(raw);
  const dossier = dossierLancement(draft);
  const instructions = instructionsConstruction(draft);
  const [ouvert, setOuvert] = useState(false);
  const [voir, setVoir] = useState(false);
  const [envoye, setEnvoye] = useState(null);
  const [copie, setCopie] = useState(false);
  const build = ["bingoo_build", "bingoo_studio"].includes(draft.selectedPlan);

  const lancer = async (ia) => {
    // Copie pendant le clic, puis ouverture de l'IA (sinon le navigateur peut bloquer l'un ou l'autre)
    const sync = copierSync(instructions);
    window.open(ia.url, "_blank", "noopener,noreferrer");
    const ok = sync || await copier(instructions);
    setEnvoye({ nom: ia.nom, ok });
    if (!ok) setVoir(true);
  };
  const copierManuel = async () => { const ok = await copier(instructions); setCopie(ok); if (ok) setTimeout(() => setCopie(false), 2500); };

  return <div className="space-y-4 text-[#10243E]">
    <section className="rounded-2xl bg-[#0E2546] p-6 text-white sm:p-8">
      <p className="text-[13px] font-semibold uppercase tracking-wide text-[#9CC3FF]">Ton projet</p>
      <h1 className="mt-1 text-[32px] font-bold tracking-tight sm:text-[40px]">{dossier.nom}</h1>
      <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-[#D6E6FF]">{dossier.concept}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-[13px]">
        {dossier.inspiration && <span className="rounded-full bg-white/10 px-3 py-1">Inspiré de {dossier.inspiration.nom} · {fr(dossier.inspiration.revenu_30j)} $ encaissés sur 30 j</span>}
        {dossier.objectif.clients && <span className="rounded-full bg-white/10 px-3 py-1">Objectif {fr(dossier.objectif.ca)} €/mois · ≈ {fr(dossier.objectif.clients)} abonnés</span>}
      </div>
    </section>

    {build && <p className="rounded-xl border border-[#D5E3F2] bg-[#F5F9FF] px-4 py-3 text-[14px] leading-relaxed text-[#26476F]">
      <strong>Bingoo Build :</strong> la construction par Bingoo ouvre au lancement. En attendant, tu peux déjà construire ton SaaS avec ton IA ci-dessous.
    </p>}

    <Etape n={1} titre="Ton dossier de lancement" sousTitre="Tout ce qu'il faut savoir pour construire ton SaaS, préparé par Bingoo.">
      <button onClick={() => setOuvert((v) => !v)} className="inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] px-4 py-2.5 text-[15px] font-semibold text-[#164781]">
        <FileText size={17}/> {ouvert ? "Masquer le dossier" : "Voir le dossier"} <ChevronDown size={16} className={ouvert ? "rotate-180" : ""}/>
      </button>
      {ouvert && <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Bloc titre="Clientèle" texte={dossier.clientele}/>
        <Bloc titre="Modèle" texte={dossier.objectif.clients ? `${fr(dossier.objectif.prix)} €/mois · ≈ ${fr(dossier.objectif.clients)} abonnés pour ${fr(dossier.objectif.ca)} €/mois (objectif, non garanti)` : "Abonnement mensuel"}/>
        <Bloc titre="Fonctionnalités de la V1" items={dossier.fonctionnalites}/>
        <Bloc titre="Faire mieux que l'existant" items={dossier.ameliorations}/>
        <Bloc titre="Design" items={dossier.design}/>
        <Bloc titre="Technique" items={dossier.technique}/>
      </div>}
    </Etape>

    <Etape n={2} titre="Construis avec ton IA" sousTitre="Utilise ton abonnement ChatGPT ou Claude. Bingoo copie tout ce dont ton IA a besoin : tu n'as rien à écrire." fait={!!envoye?.ok}>
      <div className="grid gap-3 sm:grid-cols-2">
        {IA_CONSTRUCTION.map((ia) => <button key={ia.id} onClick={() => lancer(ia)} className="flex items-center justify-between gap-3 rounded-xl bg-[#1765E8] px-5 py-4 text-left font-semibold text-white hover:bg-[#1257cc]">
          <span><span className="block text-[17px]">Construire avec {ia.nom}</span><span className="block text-[13px] font-medium text-[#CFE0FF]">Avec ton abonnement existant</span></span>
          <ExternalLink size={19}/>
        </button>)}
      </div>
      {envoye && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-[15px] leading-relaxed ${envoye.ok ? "bg-[#E6F6EC] text-[#14532D]" : "bg-[#FFF4E5] text-[#7A4A00]"}`}>
        {envoye.ok
          ? <>C'est copié. Dans {envoye.nom}, colle simplement dans la conversation (<strong>Ctrl + V</strong>, ou <strong>Cmd + V</strong> sur Mac) puis envoie. Ton IA te guide ensuite étape par étape.</>
          : <>La copie automatique a été bloquée par ton navigateur. Copie les instructions ci-dessous, puis colle-les dans {envoye.nom}.</>}
      </p>}
      <button onClick={() => setVoir((v) => !v)} className="mt-3 text-[14px] font-semibold text-[#52647B] underline underline-offset-4">{voir ? "Masquer" : "Copier les instructions manuellement"}</button>
      {voir && <div className="mt-3">
        <textarea readOnly value={instructions} rows={10} className="w-full rounded-xl border border-[#D5E3F2] bg-[#F8FAFD] p-3 font-mono text-[12.5px] leading-relaxed text-[#26476F]" onFocus={(e) => e.target.select()}/>
        <button onClick={copierManuel} className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[#D5E3F2] px-4 py-2 text-[14px] font-semibold text-[#164781]">{copie ? <><Check size={16}/> Copié</> : <><Copy size={16}/> Copier</>}</button>
      </div>}
    </Etape>

    <Etape n={3} titre="Mets ton SaaS en ligne" sousTitre="Quand ton IA a terminé, elle te donne une archive ZIP. Tu la déposes ici : Bingoo la vérifie et met ton SaaS en ligne.">
      <div aria-disabled="true" className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[#D5E3F2] bg-[#F8FAFD] px-4 py-8 text-center">
        <UploadCloud size={28} className="text-[#9AAAC0]"/>
        <p className="text-[15px] font-semibold text-[#52647B]">Import du ZIP et mise en ligne : bientôt disponible</p>
        <p className="max-w-md text-[13px] text-[#7A8AA0]">Garde l'archive fournie par ton IA : tu pourras l'importer ici dès l'ouverture de la mise en ligne.</p>
      </div>
    </Etape>

    <p className="flex items-center gap-2 px-1 text-[13px] text-[#7A8AA0]"><Rocket size={14}/> Bingoo t'accompagne pour lancer ton produit. Aucun revenu n'est garanti.</p>
  </div>;
}
