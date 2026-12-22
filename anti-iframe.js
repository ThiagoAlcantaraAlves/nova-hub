(function () {
  if (window.top === window.self) return;

  var root = document.documentElement;
  root.style.setProperty("display", "none", "important");

  function isLovableHost(hostname) {
    return hostname === "lovable.dev" || hostname === "lovable.app"
      || hostname.endsWith(".lovable.dev") || hostname.endsWith(".lovable.app");
  }
  function allowedOrigin(origin) {
    try {
      var url = new URL(origin);
      return url.origin === location.origin || isLovableHost(url.hostname);
    } catch (e) {
      return false;
    }
  }

  var allowed = false;
  var origins = window.location.ancestorOrigins;
  if (origins && origins.length) {
    allowed = true;
    for (var i = 0; i < origins.length; i++) {
      if (!allowedOrigin(origins[i])) allowed = false;
    }
  } else {
    try { allowed = allowedOrigin(window.top.location.origin); } catch (e) { allowed = false; }
  }

  if (allowed) {
    root.style.removeProperty("display");
    return;
  }

  try { window.stop(); } catch (e) {}
  try { window.top.location.replace(window.location.href); } catch (e) {}
  function wipe() {
    try { document.documentElement.innerHTML = ""; } catch (e) {}
  }
  wipe();
  document.addEventListener("DOMContentLoaded", wipe);
})();
