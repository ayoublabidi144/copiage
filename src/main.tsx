/// <reference types="vite-plugin-pwa/client" />
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Guard: never register SW inside iframes or Lovable preview
const isInIframe = (() => {
  try { return window.self !== window.top; } catch { return true; }
})();
const isPreviewHost =
  window.location.hostname.includes("id-preview--") ||
  window.location.hostname.includes("lovableproject.com");

// One-shot cleanup: wipe any old Service Worker + caches so the new /admin
// password gate is guaranteed to load on every device (no stale HTML).
// Bump RESET_KEY to force another global reset in the future.
const RESET_KEY = "sw_reset_v3_admin_gate";
async function purgeOldServiceWorkers() {
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    }
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n).catch(() => false)));
    }
  } catch {}
}

if (!isPreviewHost && !isInIframe) {
  (async () => {
    try {
      if (!localStorage.getItem(RESET_KEY)) {
        await purgeOldServiceWorkers();
        localStorage.setItem(RESET_KEY, "1");
        // Reload once so the page is served fresh from the network.
        location.reload();
        return;
      }
    } catch {}

    if ("serviceWorker" in navigator) {
      import("virtual:pwa-register").then(({ registerSW }) => {
        registerSW({ immediate: true });
      });
    }
  })();
}

createRoot(document.getElementById("root")!).render(<App />);
