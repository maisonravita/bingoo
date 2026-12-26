// Contrôle qualité d'une vidéo UGC avant livraison : script, voix, sous-titres, démonstrations, identité, format. Chaque contrôle est mesuré sur le fichier fini.
// remplacer : démonstrations à changer (réparation gratuite) ; refaire : le script ou la voix est en cause (nouveau rendu, compté dans le budget).
import { spawnSync } from "node:child_process";
import { fauxTemoignage } from "../supabase/functions/_shared/duree-ugc.mjs";
import { fonctionsProuvees, phrasesFausses } from "../supabase/functions/_shared/parcours.mjs";
import { accord } from "../supabase/functions/_shared/script-ugc.mjs";
import { signeSur } from "../supabase/functions/_shared/signe.mjs";
const lancer = (c, a) => { const r = spawnSync(c, a, { encoding: "utf8", maxBuffer: 1 << 26 }); return r.stdout + r.stderr; };
export const mesurerFichier = (f) => {
  const j = JSON.parse(spawnSync("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", f], { encoding: "utf8" }).stdout), v = j.streams.find((x) => x.codec_type === "video"), a = j.streams.find((x) => x.codec_type === "audio"), t = lancer("ffmpeg", ["-hide_banner", "-i", f, "-vf", "blackdetect=d=0.12:pix_th=0.06,freezedetect=n=0.0005:d=1.5", "-af", "ebur128=peak=true", "-f", "null", "-"]);
  const [n, d] = String(v?.avg_frame_rate ?? "0/1").split("/").map(Number);
  return { l: v?.width, h: v?.height, codec: v?.codec_name, pix: v?.pix_fmt, son: a?.codec_name ?? null, ips: Math.round(n / (d || 1)), duree: Number(j.format.duration), mo: Number(j.format.size) / 1e6, volume: Number(/I:\s+(-?[\d.]+) LUFS[^]*$/.exec(t.slice(t.lastIndexOf("Integrated loudness")))?.[1] ?? NaN), noir: (t.match(/black_start/g) ?? []).length, fige: (t.match(/freeze_start/g) ?? []).length };
};
/** La mention légale parle de la vidéo, pas du logiciel : elle a fait refaire deux bonnes vidéos payantes (Nonoon, 26 déc. 2026). */
export const MENTION_IA = /(?:présentat(?:eur|rice)|personnage|vidéo)[^.]{0,30}(?:générée?|créée?) par (?:l['’])?(?:IA|intelligence artificielle)\.?/gi;
/** Décision à partir de mesures (pure, testée) : { ok, controles, defauts, remplacer, refaire }. */
export function juger({ f, script, spec, plans, shots, rates, sousTitres, lignes, fidelite, cta, total }) {
  const C = [], dire = (nom, ok, mesure, quoi, action = "refaire", n = null) => C.push({ nom, ok: !!ok, mesure: String(mesure), ...(ok ? {} : { quoi, action, ...(n == null ? {} : { n }) }) });
  const textes = [script.accroche, script.texte_complet, script.legende], faux = spec.parcours?.length ? phrasesFausses(spec, textes.filter(Boolean).join(" ").replace(MENTION_IA, " ")) : [], vecu = fauxTemoignage(textes), D = plans.filter((p) => p.demo);
  dire("Format vertical 1080 × 1920", f.l === 1080 && f.h === 1920 && f.codec === "h264" && f.pix === "yuv420p" && f.son === "aac" && f.ips === 30, `${f.l} × ${f.h}, ${f.ips} images/s, ${f.codec}, son ${f.son}`, "Le format n'est pas publiable", "technique");
  dire("Durée 10 à 22 s", f.duree >= 10 && f.duree <= 22, `${f.duree.toFixed(1)} s`, "La durée sort du format court");
  dire("Son au niveau des réseaux", Math.abs(f.volume + 14) <= 2.5, `${f.volume} LUFS`, "Le volume est mal réglé", "technique");
  dire("Aucune image noire ou figée", !f.noir && !f.fige, `${f.noir} noire, ${f.fige} figée`, "Une image noire ou figée", "technique");
  dire("Accroche dite dans les 2 premières secondes", lignes[0]?.debut <= 0.4 && plans[0].fin <= 4.2 && lignes.some((l) => l.debut <= 0.4 && l.mots.length > 0), `voix à ${lignes[0]?.debut.toFixed(2)} s, accroche finie à ${plans[0].fin.toFixed(1)} s`, "L'accroche arrive trop tard");
  dire("Voix fidèle au script", fidelite == null || fidelite >= 0.85, fidelite == null ? "non mesurée" : `${Math.round(fidelite * 100)} % des mots reconnus`, "La voix ne dit pas le script");
  dire("Aucun faux témoignage", !vecu.length, vecu.length ? vecu.join(" | ") : "aucun", "Le présentateur parle comme un client : " + vecu.join(" | "));
  dire("Aucune promesse que le SaaS ne tient pas", !faux.length, faux.length ? faux.join(" | ") : `${fonctionsProuvees(spec).length} fonctions prouvées`, "Le script promet une fonction absente : " + faux.join(" | "));
  const largeur = Math.max(0, ...sousTitres.map((s) => s.d - s.g)), hors = sousTitres.filter((s) => s.g < 30 || s.d > 1050), dits = lignes.flatMap((l) => l.mots).length, trous = lignes.filter((l) => l.fin - l.debut < 0.18);
  dire("Sous-titres lisibles et complets", !hors.length && !trous.length && dits >= String(script.texte_complet ?? "").split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length * 0.95, `${lignes.length} lignes, ${dits} mots, ${Math.round(largeur)} px au plus large`, "Des sous-titres sortent du cadre ou passent trop vite", "technique");
  dire("Vraie démonstration du logiciel", D.length > 0, D.length ? D.map((p) => `« ${p.demo.geste} » sur ${p.demo.titre}`).join(" ; ") : "aucune", rates.length ? "La démonstration n'a pas pu être filmée : " + rates.map((r) => r.pourquoi).join(" ; ") : "Aucun geste du logiciel n'illustre le script");
  const part = D.reduce((n, p) => n + p.fin - p.debut, 0) / total; if (D.length) dire("Logiciel assez montré", part >= 0.22, `${Math.round(part * 100)} % de la vidéo`, "Le logiciel est à peine montré");
  for (const p of D) { const dit = script.plans[plans.indexOf(p)]?.a_dire ?? "", n = accord(p.demo, dit, script.plans[plans.indexOf(p)]?.a_montrer); dire(`L'image montre ce qui est dit (${p.demo.titre})`, n >= 3, `« ${dit.slice(0, 70)} » → ${p.demo.geste}, accord ${n}`, `L'écran « ${p.demo.titre} » ne montre pas ce qui est dit`, "remplacer", p.demo.n); }
  for (const s of shots) dire("Le geste change l'écran", s.change && s.neuf?.length, (s.neuf ?? []).slice(0, 2).join(" · ").slice(0, 90) || "rien", "Le geste ne montre aucun résultat", "remplacer", s.n);
  dire("Identité du SaaS", /^#[0-9a-f]{6}$/i.test(spec.design?.couleurs?.primary ?? spec.couleur ?? "") && spec.nom, `${spec.nom}, ${spec.design?.couleurs?.primary ?? spec.couleur}, logo ${signeSur(spec.signe) ? "dessiné" : "initiale"}`, "La couleur ou le nom du SaaS manque", "technique");
  dire("Appel à l'action visible", total - cta >= 1.8, `${(total - cta).toFixed(1)} s à la fin`, "L'appel à l'action passe trop vite");
  const defauts = C.filter((c) => !c.ok).map(({ nom, quoi, action, n }) => ({ nom, quoi, action, n }));
  return { ok: !defauts.length, controles: C, defauts, remplacer: defauts.filter((d) => d.action === "remplacer").map((d) => d.n), refaire: defauts.some((d) => d.action === "refaire"), le: new Date().toISOString() };
}
export const controler = async ({ sortie, ...x }) => juger({ f: mesurerFichier(sortie), ...x });
