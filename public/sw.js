// Bingoo! : reçoit les notifications (réponses chaudes) et ouvre la bonne page quand on les touche.
// Aucun cache : l'appli se charge toujours en ligne, à jour.
// 19 déc. 2026 : à l'activation, on efface tous les anciens caches (dont « bingoo-apps-v2 », laissé par sw-app.js
// quand une appli de membre était ouverte sur bingoo.fr). Une vieille copie de la page d'accueil pointait vers un code
// supprimé par la mise en ligne suivante : la page restait blanche. Seule la dernière version de Bingoo! est servie.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))).catch(() => null).then(() => self.clients.claim()),
));

self.addEventListener("push", (e) => {
  let n = { title: "Bingoo!", body: "Une réponse t'attend.", url: "/reponses" };
  try { n = { ...n, ...e.data.json() }; } catch { /* message vide */ }
  e.waitUntil(self.registration.showNotification(n.title, {
    body: n.body, tag: n.tag, renotify: Boolean(n.tag), icon: "/icon-192.png", badge: "/icon-192.png", data: { url: n.url },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = new URL("/#" + (e.notification.data?.url || "/reponses"), self.location.origin).href;
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of open) if (new URL(c.url).origin === self.location.origin && "focus" in c) { await c.navigate?.(target).catch(() => null); return c.focus(); }
    return self.clients.openWindow(target);
  })());
});
