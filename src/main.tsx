import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import "./index.css";
import App from "./App";

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .then((reg) => {
        const sendLoadedAssets = (sw: ServiceWorker | null) => {
          if (!sw) return;
          const urls = performance
            .getEntriesByType("resource")
            .map((entry) => entry.name)
            .filter((name) => name.includes("/assets/"));
          if (urls.length) {
            sw.postMessage({ type: "CACHE_URLS", urls });
          }
        };
        if (reg.active) {
          sendLoadedAssets(reg.active);
        }
        navigator.serviceWorker.ready.then((readyReg) => {
          sendLoadedAssets(readyReg.active);
        });
      })
      .catch(() => {
        /* offline SW registration is optional */
      });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
