// Sur bingoo.fr : transmet la session du membre connecté à Business Lens (rien d'autre n'est lu).
(() => {
  const envoyer = () => {
    try {
      const brut = localStorage.getItem("sb-fbsjbnnmzazylmquzryo-auth-token");
      const s = brut ? JSON.parse(brut) : null;
      chrome.runtime.sendMessage({ type: "session", session: s?.access_token ? { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at, email: s.user?.email ?? "" } : null });
    } catch { /* page sans session */ }
  };
  envoyer();
  setInterval(envoyer, 60000);
})();
