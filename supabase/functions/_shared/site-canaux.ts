// 7 déc. 2026 (brief de Jean : « le bouton de commande mène à la destination configurée », « Numéro WhatsApp à renseigner »).
// Sans IA : le brief du client décide du canal. Un numéro donné branche le bouton, un numéro absent est signalé dans l'atelier
// avec l'action pour le renseigner ; rien n'est jamais inventé.
export type ARenseigner = { id: string; texte: string; phrase: string };

const TEL = /(?:\+33\s?|0033\s?|0)[1-9](?:[\s.-]?\d{2}){4}/;
const sansAcc = (t: string) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export function brancherCanaux(spec: any, brief: string): void {
  const site = spec?.site; if (!site?.page?.sections) return;
  const b = String(brief ?? ""), reste: ARenseigner[] = [];
  if (/whats\s?app/i.test(b)) {
    const n = (b.match(TEL)?.[0] ?? "").replace(/\D/g, "");
    if (n.length >= 9) {
      const wa = `https://wa.me/${n.replace(/^00/, "").replace(/^0/, "33")}`;
      const parSections = [site.page.sections, ...(Array.isArray(site.pages) ? site.pages.map((p: any) => p.sections ?? []) : [])];
      for (const L of parSections) for (const s of L) {
        if (typeof s?.html !== "string") continue;
        s.html = s.html.replace(/<a\b([^>]*?)\shref="(#[a-z0-9:-]*)"([^>]*)>([\s\S]*?)<\/a>/gi, (m: string, a: string, _h: string, c: string, inner: string) => {
          const t = sansAcc(inner.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
          // « Commander sur WhatsApp » mène à WhatsApp ; « Comment commander » reste une ancre vers l'explication
          return /whatsapp/.test(t) || /^(commander|passer commande|je commande)\b/.test(t) ? `<a${a} href="${wa}" target="_blank" rel="noopener"${c}>${inner}</a>` : m;
        });
      }
      site.coordonnees = { ...(site.coordonnees ?? {}), whatsapp: n };
    } else {
      reste.push({ id: "whatsapp", texte: "Numéro WhatsApp à renseigner", phrase: "Mets mon WhatsApp au 06 " });
    }
  }
  if (reste.length) site.a_renseigner = reste; else delete site.a_renseigner;
}
