import { Fragment, useEffect, useRef, useState } from "react";
import { useNavigate, NavLink } from "react-router-dom";
import { fn } from "../lib/supabase";
import { useWs } from "../lib/ws";
import { ideeAGarder } from "./Landing";
import VoixStudio from "../components/studio/VoixStudio";

// Mingoo : le partenaire business du membre, en une seule conversation.
// Il conseille (stratégie, marché, finances) et agit avec les outils de Bingoo! (création, prospection, missions).
// La conversation est gardée sur cet appareil ; ce qui doit être retenu partout passe par « Je confirme … : … ».
const GARDER = 40, ENVOYER = 12;
const cle = (id) => "bingoo-mingoo-" + id;
const lireFil = (id) => { try { const x = JSON.parse(localStorage.getItem(cle(id)) ?? "[]"); return Array.isArray(x) ? x.slice(-GARDER) : []; } catch { return []; } };
const garderFil = (id, f) => { try { localStorage.setItem(cle(id), JSON.stringify(f.slice(-GARDER))); } catch { /* stockage indisponible */ } };

const EXEMPLES = [
  ["Lancer un business", "J'ai 500 € de côté, je ne sais pas coder et j'aimerais lancer un business. Par où je commence ?"],
  ["Plus de clients", "Mon restaurant ne fait pas assez de chiffre d'affaires. Aide-moi à attirer plus de clients."],
  ["Trouver des prospects", "Trouve-moi des commerces qui n'ont pas de site internet pour que je puisse leur en vendre un."],
  ["Ma rentabilité", "Je vends un service à 900 € avec 300 € de coûts par vente et 5 000 € de charges fixes par mois. À partir de combien de ventes je suis rentable ?"],
];
const TYPE = { site: "le site", saas: "le SaaS", outil: "l'app web", blog: "le blog", video: "la vidéo" };

// Mise en forme légère des réponses (gras, titres ###, listes), sans HTML injecté
function enLigne(t) {
  return String(t).split(/(\*\*[^*]+\*\*)/g).map((p, i) => /^\*\*[^*]+\*\*$/.test(p) ? <strong key={i} className="font-semibold text-[#1A1A1A]">{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>);
}
export function Texte({ texte }) {
  const blocs = []; let liste = null;
  for (const brut of String(texte ?? "").split("\n")) {
    const l = brut.trimEnd();
    const puce = l.match(/^\s*(?:[-•*]|(\d+)[.)])\s+(.*)$/);
    if (puce) { const ordre = !!puce[1]; if (!liste || liste.ordre !== ordre) { liste = { ordre, items: [] }; blocs.push(liste); } liste.items.push(puce[2]); continue; }
    liste = null;
    if (!l.trim()) continue;
    const titre = l.match(/^#{1,4}\s+(.*)$/);
    blocs.push(titre ? { titre: titre[1] } : { p: l });
  }
  return <div className="space-y-2.5 text-[15px] leading-relaxed text-[#303030]">{blocs.map((b, i) => b.items
    ? (b.ordre ? <ol key={i} className="list-decimal space-y-1 pl-5">{b.items.map((x, j) => <li key={j}>{enLigne(x)}</li>)}</ol>
      : <ul key={i} className="list-disc space-y-1 pl-5">{b.items.map((x, j) => <li key={j}>{enLigne(x)}</li>)}</ul>)
    : b.titre ? <p key={i} className="pt-1 text-[15.5px] font-bold text-[#1A1A1A]">{enLigne(b.titre)}</p>
      : <p key={i}>{enLigne(b.p)}</p>)}</div>;
}

export default function Mingoo() {
  const { ws } = useWs();
  const nav = useNavigate();
  const [fil, setFil] = useState(() => lireFil(ws.id));
  const [saisie, setSaisie] = useState("");
  const [busy, setBusy] = useState(false);
  const bas = useRef(null), zone = useRef(null);
  useEffect(() => { garderFil(ws.id, fil); bas.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [fil, ws.id]);

  const envoyer = async (texte) => {
    const t = String(texte ?? saisie).trim();
    if (!t || busy) return;
    const avant = [...fil, { role: "user", text: t }];
    setFil(avant); setSaisie(""); setBusy(true);
    try {
      const r = await fn("a/chat", { workspace_id: ws.id, messages: avant.filter((m) => !m.erreur).slice(-ENVOYER).map(({ role, text }) => ({ role, text })) });
      setFil([...avant, { role: "assistant", text: r.reply, steps: r.steps ?? [], links: r.links ?? [], creations: r.creations ?? [] }]);
    } catch (e) {
      setFil([...avant, { role: "assistant", text: e.message, erreur: true }]);
    } finally { setBusy(false); setTimeout(() => zone.current?.focus(), 0); }
  };
  const lancer = (c) => {
    try {
      if (c.type === "video") { localStorage.setItem("bingoo-video-idee", c.idee); nav("/explorer/motion"); return; }
      localStorage.setItem("bingoo-idee", JSON.stringify(ideeAGarder(c.idee, c.type, c.nom ? { nom: c.nom } : {})));
    } catch { /* stockage indisponible : la page Créer reprendra sans l'idée */ }
    nav("/explorer/idee");
  };
  const dernier = [...fil].reverse().find((m) => m.role === "assistant" && !m.erreur);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-64px)] w-full max-w-3xl flex-col px-4 pb-4 pt-6 sm:px-6">
      {!fil.length ? (
        <div className="flex flex-1 flex-col justify-center py-10">
          <img src="/mingoo.png" alt="" className="mb-4 h-14 w-14 rounded-2xl object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
          <h1 className="text-[30px] font-black leading-tight tracking-tight text-[#1A1A1A] sm:text-[38px]" style={{ fontFamily: "var(--font-titre)" }}>Qu'est-ce qu'on construit aujourd'hui ?</h1>
          <p className="mt-2 max-w-xl text-[16px] text-[#616161]">Explique à Mingoo ce que tu veux accomplir. Il trouve l'idée, fait les calculs, crée ton site ou ton logiciel et cherche tes clients.</p>
          <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
            {EXEMPLES.map(([titre, texte]) => (
              <button key={titre} onClick={() => envoyer(texte)} className="rounded-xl border border-[#E3E3E3] bg-white p-3.5 text-left transition hover:border-[#1A1A1A]/40 hover:shadow-sm">
                <span className="block text-[14px] font-semibold text-[#1A1A1A]">{titre}</span>
                <span className="mt-1 block text-[13px] leading-snug text-[#6B6B6B]">{texte}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-5 pb-4" aria-live="polite">
          <div className="flex justify-end"><button onClick={() => { if (confirm("Effacer cette conversation sur cet appareil ? Les décisions confirmées restent en mémoire.")) setFil([]); }} className="text-[12.5px] text-[#6B6B6B] hover:text-[#1A1A1A] hover:underline">Nouvelle conversation</button></div>
          {fil.map((m, i) => m.role === "user" ? (
            <div key={i} className="flex justify-end"><p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[#1A1A1A] px-4 py-2.5 text-[15px] leading-relaxed text-white">{m.text}</p></div>
          ) : (
            <div key={i} className="flex gap-3">
              <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#D9F96B] text-[13px] font-black text-[#0B1B33]">M</span>
              <div className="min-w-0 flex-1">
                {!!m.steps?.length && <p className="mb-1.5 text-[12.5px] text-[#8A8A8A]">{[...new Set(m.steps.map((s) => s.label))].join(" · ")}</p>}
                {m.erreur ? <p className="rounded-xl border border-[#F3C9C5] bg-[#FDF3F2] px-3.5 py-2.5 text-[14.5px] text-[#B42318]">{m.text}</p> : <Texte texte={m.text} />}
                {!!m.creations?.length && m.creations.map((c, j) => (
                  <div key={j} className="mt-3 rounded-xl border border-[#E3E3E3] bg-white p-3.5">
                    <p className="text-[13px] font-semibold uppercase tracking-wide text-[#8A8A8A]">Prêt à construire {TYPE[c.type]}</p>
                    <p className="mt-1 text-[14.5px] text-[#303030]">{c.nom ? <strong>{c.nom} — </strong> : null}{c.idee}</p>
                    <button onClick={() => lancer(c)} className="mt-3 rounded-lg bg-[#1765E8] px-3.5 py-2 text-[14px] font-semibold text-white hover:brightness-110">Lancer la construction</button>
                  </div>
                ))}
                {!!m.links?.length && <div className="mt-2.5 flex flex-wrap gap-2">{m.links.map((l) => <NavLink key={l.to} to={l.to} className="rounded-lg border border-[#E3E3E3] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#1A1A1A] hover:border-[#1A1A1A]/40">{l.label} →</NavLink>)}</div>}
              </div>
            </div>
          ))}
          {busy && <div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#D9F96B] text-[13px] font-black text-[#0B1B33]">M</span><span className="text-[14px] text-[#6B6B6B]">Mingoo travaille…</span></div>}
          <div ref={bas} />
        </div>
      )}
      <div className="sticky bottom-0 bg-gradient-to-t from-[var(--paper,#F7F7F5)] via-[var(--paper,#F7F7F5)] to-transparent pt-3">
        <VoixStudio dernier={dernier ? { reponse: dernier.text } : null} ajouter={(t) => setSaisie((s) => (s ? s + " " : "") + t)} />
        <form onSubmit={(e) => { e.preventDefault(); envoyer(); }} className="flex items-end gap-2 rounded-2xl border border-[#D6D6D6] bg-white p-2 shadow-sm focus-within:border-[#1A1A1A]/50">
          <textarea ref={zone} value={saisie} onChange={(e) => setSaisie(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); envoyer(); } }}
            rows={1} maxLength={4000} placeholder="Demande ce que tu veux à Mingoo…" aria-label="Message à Mingoo"
            className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] outline-none placeholder:text-[#9A9A9A]" />
          <button type="submit" disabled={busy || !saisie.trim()} className="h-11 rounded-xl bg-[#1A1A1A] px-4 text-[14px] font-semibold text-white disabled:opacity-35">Envoyer</button>
        </form>
        <p className="mt-1.5 text-center text-[11.5px] text-[#8A8A8A]">Pour que Mingoo retienne une décision partout : « Je confirme le budget : 500 € ».</p>
      </div>
    </div>
  );
}
