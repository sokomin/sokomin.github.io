self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const timer = new URL(self.registration.scope);
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = windows.find((client) => {
      const url = new URL(client.url);
      return url.origin === timer.origin && url.pathname === timer.pathname;
    });
    if (existing) await existing.focus();
    else await self.clients.openWindow(timer.href);
  })());
});
