import { signeSur } from "../../supabase/functions/_shared/signe.mjs";
import { specDe } from "../lib/constructionDirecte.js";

const HEX = /^#[0-9a-f]{6}$/i;
/** La couleur du SaaS du membre, pour teinter son projet dans l'espace. */
export const marqueDe = (app) => { const c = specDe(app)?.design?.couleurs?.primary; return HEX.test(c ?? "") ? c : "#2467e6"; };
/** Le vrai logo du SaaS sur sa couleur ; sans signe dessiné, son initiale. */
export default function LogoSaas({ app, nom }) {
  const s = specDe(app), x = signeSur(s?.signe), sur = s?.design?.couleurs?.on_primary;
  return <span className="e-logo" aria-hidden="true" style={{ background: marqueDe(app), color: HEX.test(sur ?? "") ? sur : "#fff" }}>{x ? <svg viewBox="4 4 40 40" dangerouslySetInnerHTML={{ __html: x }}/> : (s?.nom ?? nom ?? "B").trim()[0]?.toUpperCase()}</span>;
}
