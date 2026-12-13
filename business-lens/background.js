// Business Lens : garde la session Bingoo! du membre (envoyée par bingoo.fr) et la renouvelle quand elle expire.
const SB = "https://fbsjbnnmzazylmquzryo.supabase.co";
const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZic2pibm5temF6eWxtcXV6cnlvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyMDI3MTcsImV4cCI6MjEwODc3ODcxN30.Kd497ZtRT__Ovy-tIMt47iJkpGbRc30NlpPQWqORGH0";

chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m?.type === "session" && /^https:\/\/(www\.)?bingoo\.fr\//.test(sender?.url ?? "")) {
    chrome.storage.local.set({ session: m.session ?? null });
    return;
  }
  if (m?.type === "jeton") { jeton().then((t) => reply(t)); return true; }
});

async function jeton() {
  const { session } = await chrome.storage.local.get("session");
  if (!session?.access_token) return null;
  if ((session.expires_at ?? 0) * 1000 - Date.now() > 60000) return session.access_token;
  try {
    const r = await fetch(`${SB}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
    const j = await r.json();
    if (!r.ok || !j.access_token) { await chrome.storage.local.set({ session: null }); return null; }
    await chrome.storage.local.set({ session: { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at, email: session.email } });
    return j.access_token;
  } catch { return null; }
}
