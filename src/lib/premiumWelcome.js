// Activation Premium confirmée par l'état Stripe synchronisé dans le workspace.
// Le paramètre de retour du navigateur ne suffit jamais.
import { planV1 } from "./bingooV1Access.js";
export function premiumActivationConfirmee(ws, now=Date.now()) {
  return ws?.plan==="bingoo_premium" && ws.plan_status==="active" &&
    !!String(ws.stripe_subscription??"").trim() && Date.parse(ws.period_end??"")>now &&
    planV1(ws,now)==="build";
}
