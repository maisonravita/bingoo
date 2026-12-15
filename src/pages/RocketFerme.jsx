// Page « Rocket ferme ? » (1er déc. 2026, plan « Accueil ») : Rocket.new a annoncé le 28 novembre 2026 sa fermeture au 31 décembre.
// Ses clients doivent déplacer leur site. La page dit les faits, sans logo ni partenariat sous-entendu, et propose de refaire
// le site dans Bingoo! à partir de son adresse (le site Rocket reste en ligne jusqu'au 31). Elle dit aussi ce que Bingoo! ne fait pas.
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import mascotte from "../assets/mascotte-blanche.png";
import { IdeeHero } from "./Landing";

const JK = { fontFamily: "'Plus Jakarta Sans', Geist, system-ui, sans-serif" };

export default function RocketFerme() {
  const nav = useNavigate();
  useEffect(() => { document.title = "Rocket ferme le 31 décembre : garde ton site en ligne · Bingoo!"; }, []);
  const ETAPES = [
    ["Colle l'adresse de ton site Rocket", "Il reste en ligne jusqu'au 31 décembre : c'est le moment de t'en servir."],
    ["Bingoo! refait ton site à ton nom", "Il reprend son style et son organisation, puis tu remets tes textes et tes photos, ou Bingoo! les écrit pour ton activité."],
    ["Mets-le en ligne", "Hébergement compris. Avec l'offre Entrepreneur, tu branches ton propre nom de domaine."],
  ];
  const AVANT = [
    "Télécharge le code et les données de tes projets depuis Rocket.",
    "Note tes réglages : clés, adresses de retour, modèles d'e-mails.",
    "Prépare ton nom de domaine à pointer vers ton nouveau site avant le 31.",
  ];
  return (
    <div className="min-h-full bg-[#F6FAFF] text-ink" style={JK}>
      <header className="bg-[#0B3F8F] px-5 py-4 sm:px-10">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between">
          <button onClick={() => nav("/")} aria-label="Accueil de Bingoo!"><img src={mascotte} alt="Bingoo!" className="h-8 w-auto" /></button>
          <button onClick={() => nav("/")} className="rounded-full px-4 py-2 text-[13px] font-semibold text-white/90 hover:bg-white/15">Retour à l'accueil</button>
        </div>
      </header>
      <section className="bg-[#0B3F8F] px-5 pb-20 pt-10 text-center text-white sm:px-10">
        <p className="mx-auto inline-flex rounded-full bg-white/15 px-4 py-1.5 text-[13px]">Annoncé par Rocket le 28 novembre 2026</p>
        <h1 className="mx-auto mt-6 max-w-[860px] text-[36px] font-medium leading-[1.08] tracking-[-.04em] sm:text-[56px]">Rocket ferme le 31 décembre. Ton site, lui, peut rester en ligne.</h1>
        <p className="mx-auto mt-5 max-w-[620px] text-[17px] leading-relaxed text-white/85">Après le 5 décembre, on ne peut plus construire sur Rocket. Le 31 décembre, les comptes, les projets et les sites hébergés s'arrêtent. Colle l'adresse de ton site : Bingoo! en refait une version à ton nom.</p>
        <IdeeHero nav={nav} adresse />
      </section>

      <section className="mx-auto max-w-[1080px] px-5 py-16 sm:px-10">
        <h2 className="text-[28px] font-medium tracking-[-.03em] sm:text-[36px]">En trois étapes</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-3">
          {ETAPES.map(([t, d], i) => (
            <li key={t} className="rounded-2xl border border-line bg-white p-6">
              <span className="text-[13px] font-semibold text-[#1E8BEA]">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-6 text-[19px] font-semibold">{t}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto grid max-w-[1080px] gap-6 px-5 pb-16 sm:grid-cols-2 sm:px-10">
        <div className="rounded-2xl bg-white p-6 border border-line">
          <h2 className="text-[20px] font-semibold">Avant le 31 décembre, pense aussi à</h2>
          <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-soft">{AVANT.map((x) => <li key={x} className="flex gap-2"><span aria-hidden className="text-[#1E8BEA]">•</span>{x}</li>)}</ul>
        </div>
        <div className="rounded-2xl bg-white p-6 border border-line">
          <h2 className="text-[20px] font-semibold">Ce qu'il faut savoir avant de choisir Bingoo!</h2>
          <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-soft">
            <li className="flex gap-2"><span aria-hidden className="text-[#1E8BEA]">•</span>Ton projet t'appartient : tu peux envoyer son code sur ton GitHub quand tu veux.</li>
            <li className="flex gap-2"><span aria-hidden className="text-[#1E8BEA]">•</span>Bingoo! construit des sites, des blogs, des SaaS, des apps web et des vidéos.</li>
            <li className="flex gap-2"><span aria-hidden className="text-[#1E8BEA]">•</span>Bingoo! ne publie pas encore d'applis sur l'App Store ni sur Google Play.</li>
          </ul>
        </div>
      </section>

      <p className="mx-auto max-w-[1080px] px-5 pb-16 text-[12.5px] text-ink-faint sm:px-10">Bingoo! n'a aucun lien avec Rocket.new. Dates tirées de l'annonce faite par Rocket à ses utilisateurs le 28 novembre 2026, reprise par la presse.</p>
    </div>
  );
}
