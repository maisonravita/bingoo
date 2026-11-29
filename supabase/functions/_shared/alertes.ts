// Alerte de panne (29 nov. 2026) : quand un service dont dépendent toutes les constructions tombe (crédit fal.ai épuisé,
// moteur de pages qui plante), Jean le sait tout de suite : une alerte dans l'administration et un e-mail, au plus une fois
// toutes les 3 heures par panne (sinon une boîte pleine pendant une panne longue).
import { admin } from "./core.ts";

export async function alerterPanne(cle: string, sujet: string, texte: string) {
  try {
    const nom = `panne_${cle.replace(/[^a-z0-9-]/gi, "").slice(0, 40)}_at`;
    const { data: der } = await admin.from("app_secrets").select("value").eq("name", nom).maybeSingle();
    if (der?.value && Date.now() - new Date(der.value).getTime() < 3 * 3600e3) return;
    await admin.from("app_secrets").upsert({ name: nom, value: new Date().toISOString() });
    await admin.from("admin_alertes").insert({ texte: `${sujet} : ${texte}`.slice(0, 1500) });
    const { data: to } = await admin.from("app_secrets").select("value").eq("name", "ia_alerte_email").maybeSingle();
    if (to?.value) {
      const { sendSystem } = await import("./mail.ts");
      await sendSystem({ to: to.value, subject: `Bingoo! · ${sujet}`, text: texte, key: `${nom}-${new Date().toISOString().slice(0, 13)}` }).catch(() => null);
    }
  } catch (e) { console.error("alerte de panne", e); }
}
