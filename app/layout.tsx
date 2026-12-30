import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Sora } from "next/font/google";
import PWAProvider from "@/components/providers/PWAProvider";
import "./globals.css";

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

const displayFont = Sora({
  subsets: ["latin"],
  variable: "--font-display",
});

const runtimeRecoveryScript = `
(function () {
  try {
    var recovering = false;
    var currentBuildId = "";

    try {
      currentBuildId =
        (window.__NEXT_DATA__ && window.__NEXT_DATA__.buildId) ||
        document.documentElement.getAttribute("data-next-build-id") ||
        "";
    } catch (_) {}

    var flagKey =
      "agendaku_runtime_reloaded_once_" + (currentBuildId || "unknown");

    function shouldRecover(message) {
      var msg = String(message || "");
      return (
        msg.indexOf("__webpack_modules__") !== -1 ||
        msg.indexOf("moduleId] is not a function") !== -1 ||
        msg.indexOf("ChunkLoadError") !== -1 ||
        msg.indexOf("Loading chunk") !== -1 ||
        msg.indexOf("Cannot find module './vendor-chunks") !== -1
      );
    }

    function hasBrokenGlobalStyles() {
      try {
        if (!document.body || !window.getComputedStyle) return false;

        var hasNextCssLink = Array.prototype.some.call(
          document.querySelectorAll('link[rel="stylesheet"]'),
          function (link) {
            try {
              var href = (link && link.getAttribute("href")) || "";
              return href.indexOf("/_next/static/css/") !== -1;
            } catch (_) {
              return false;
            }
          }
        );

        if (!hasNextCssLink) return false;

        var computed = window.getComputedStyle(document.body);
        if (!computed) return false;

        var hasDefaultMargin = computed.marginTop === "8px" && computed.marginLeft === "8px";
        var hasNoGradient = (computed.backgroundImage || "") === "none";
        var fontFamily = String(computed.fontFamily || "").toLowerCase();
        var missingBodyFont = fontFamily.indexOf("plus jakarta sans") === -1;

        return hasDefaultMargin && hasNoGradient && missingBodyFont;
      } catch (_) {
        return false;
      }
    }

    function hardReload() {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set("__agk_reload", String(Date.now()));
        window.location.replace(url.toString());
        return;
      } catch (_) {}
      window.location.reload();
    }

    function recoverNow() {
      if (recovering) return;
      recovering = true;

      try {
        if (sessionStorage.getItem(flagKey) === "1") return;
        sessionStorage.setItem(flagKey, "1");
      } catch (_) {}

      var tasks = [];

      try {
        if ("serviceWorker" in navigator) {
          tasks.push(
            navigator.serviceWorker
              .getRegistrations()
              .then(function (regs) {
                return Promise.all(
                  regs.map(function (reg) {
                    return reg.unregister();
                  })
                );
              })
              .catch(function () {})
          );
        }
      } catch (_) {}

      try {
        if ("caches" in window) {
          tasks.push(
            caches
              .keys()
              .then(function (keys) {
                return Promise.all(
                  keys.map(function (key) {
                    return caches.delete(key);
                  })
                );
              })
              .catch(function () {})
          );
        }
      } catch (_) {}

      try {
        if (currentBuildId && "localStorage" in window) {
          localStorage.setItem("agendaku_build_id", currentBuildId);
        }
      } catch (_) {}

      Promise.all(tasks).finally(function () {
        hardReload();
      });
    }

    function scheduleStyleRecoveryCheck() {
      function runCheck() {
        if (hasBrokenGlobalStyles()) recoverNow();
      }

      if (document.readyState === "complete") {
        setTimeout(runCheck, 260);
        return;
      }

      window.addEventListener("load", function onLoad() {
        window.removeEventListener("load", onLoad);
        setTimeout(runCheck, 260);
      });
    }

    try {
      if (currentBuildId && "localStorage" in window) {
        var lastBuildId = localStorage.getItem("agendaku_build_id");
        if (lastBuildId && lastBuildId !== currentBuildId) {
          recoverNow();
          return;
        }
        localStorage.setItem("agendaku_build_id", currentBuildId);
      }
    } catch (_) {}

    scheduleStyleRecoveryCheck();

    window.addEventListener("error", function (event) {
      var message = event && (event.message || (event.error && event.error.message));
      if (shouldRecover(message)) recoverNow();
    });

    window.addEventListener("unhandledrejection", function (event) {
      var reason = event && event.reason;
      var message = reason && reason.message ? reason.message : reason;
      if (shouldRecover(message)) recoverNow();
    });
  } catch (_) {}
})();
`;

const faviconSyncScript = `
(function () {
  try {
    try { localStorage.removeItem("agendaku_custom_logo_url"); } catch (_) {}
    var logoUrl = localStorage.getItem("agendaku_custom_logo_url_v2");
    if (!logoUrl || !logoUrl.trim()) return;
    logoUrl = logoUrl.trim();
    var head = document.head;
    if (!head) return;
    var oldLinks = head.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[data-agendaku-dynamic-icon="1"]');
    for (var i = 0; i < oldLinks.length; i++) {
      if (oldLinks[i].parentNode) oldLinks[i].parentNode.removeChild(oldLinks[i]);
    }
    var rels = ["icon", "shortcut icon", "apple-touch-icon"];
    for (var j = 0; j < rels.length; j++) {
      var link = document.createElement("link");
      link.rel = rels[j];
      link.type = "image/png";
      link.href = logoUrl;
      link.setAttribute("data-agendaku-dynamic-icon", "1");
      head.appendChild(link);
    }
    var oldManifests = head.querySelectorAll('link[rel="manifest"]');
    for (var k = 0; k < oldManifests.length; k++) {
      if (oldManifests[k].parentNode) oldManifests[k].parentNode.removeChild(oldManifests[k]);
    }
    var manifestLink = document.createElement("link");
    manifestLink.rel = "manifest";
    manifestLink.href = "/api/manifest?logo=" + encodeURIComponent(logoUrl);
    manifestLink.setAttribute("data-agendaku-dynamic-manifest", "1");
    head.appendChild(manifestLink);
  } catch (_) {}
})();
`;

export const metadata: Metadata = {
  title: {
    default: "AGENDAKU",
    template: "%s | AGENDAKU",
  },
  description: "Aplikasi Agenda Kegiatan Digital",
  manifest: "/api/manifest",
  icons: {
    icon: [
      { url: "/icons/agendaku-192.png?v=2", sizes: "192x192", type: "image/png" },
      { url: "/icons/agendaku-512.png?v=2", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png?v=2", sizes: "180x180", type: "image/png" }],
    shortcut: ["/icons/agendaku-192.png?v=2"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0d9488",
  interactiveWidget: "resizes-visual",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body className={`${bodyFont.variable} ${displayFont.variable}`}>
        <script id="runtime-recovery" dangerouslySetInnerHTML={{ __html: runtimeRecoveryScript }} />
        <script id="favicon-sync" dangerouslySetInnerHTML={{ __html: faviconSyncScript }} />
        <PWAProvider>{children}</PWAProvider>
      </body>
    </html>
  );
}
