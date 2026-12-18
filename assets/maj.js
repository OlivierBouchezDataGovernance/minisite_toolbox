/*
 * Mise à jour des pages quand une nouvelle version est publiée.
 * Version web (app installée avec Edge ou Chrome) : le service worker installe la nouvelle version en arrière-plan.
 * Application Windows : l'application télécharge les nouvelles pages et prévient la page (window.toolboxBureau).
 * Si l'utilisateur n'a encore rien fait sur la page, elle est rechargée tout de suite.
 * Sinon, un bandeau propose de recharger : un fichier ouvert n'est jamais perdu sans son accord.
 */
(function () {
  "use strict";
  const T = {
    fr: ["Une nouvelle version de la toolbox est disponible.", "Recharger", "Plus tard"],
    nl: ["Er is een nieuwe versie van de toolbox beschikbaar.", "Herladen", "Later"],
    en: ["A new version of the toolbox is available.", "Reload", "Later"],
    de: ["Eine neue Version der Toolbox ist verfügbar.", "Neu laden", "Später"]
  };
  let utilise = false, propose = false;
  for (const e of ["pointerdown", "keydown", "drop", "change", "paste"]) addEventListener(e, () => { utilise = true; }, true);

  function bandeau(recharger, version) {
    if (document.getElementById("majBandeau")) return;
    const t = T[(document.documentElement.lang || "en").slice(0, 2)] || T.en;
    const d = document.createElement("div");
    d.id = "majBandeau"; d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483647;display:flex;gap:12px;align-items:center;flex-wrap:wrap;"
      + "max-width:calc(100% - 24px);padding:12px 16px;border-radius:10px;background:#0d1b33;color:#fff;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)";
    const p = document.createElement("span"); p.textContent = t[0] + (version ? " (" + version + ")" : "");
    const b = document.createElement("button"); b.type = "button"; b.textContent = t[1];
    b.style.cssText = "border:0;border-radius:6px;padding:7px 14px;background:#b8933f;color:#fff;font:inherit;font-weight:600;cursor:pointer";
    const n = document.createElement("button"); n.type = "button"; n.textContent = t[2];
    n.style.cssText = "border:1px solid rgba(255,255,255,.5);border-radius:6px;padding:6px 12px;background:transparent;color:#fff;font:inherit;cursor:pointer";
    b.onclick = recharger; n.onclick = () => d.remove();
    d.append(p, b, n); document.body.appendChild(d); b.focus({ preventScroll: true });
  }
  function proposer(recharger, version) {
    if (propose) return; propose = true;
    if (!utilise) recharger(); else bandeau(recharger, version);
  }

  // version web : le nouveau service worker prend la main (skipWaiting + clients.claim)
  const sw = navigator.serviceWorker;
  if (sw && sw.controller && /^https?:$/.test(location.protocol) && !window.toolboxBureau) {
    // même script = nouvelle version ; autre script = un autre service worker prend la main (pas une mise à jour)
    const script = sw.controller.scriptURL;
    sw.addEventListener("controllerchange", () => { if (sw.controller && sw.controller.scriptURL === script) proposer(() => location.reload()); });
    const verifier = () => sw.getRegistration().then(r => r && r.update()).catch(() => {});
    setInterval(verifier, 60 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) verifier(); });
  }
  // application Windows
  if (window.toolboxBureau && window.toolboxBureau.surVersion) {
    window.toolboxBureau.surVersion(v => proposer(() => window.toolboxBureau.recharger(), v));
  }
  window.ToolboxMaj = { proposer };
})();
