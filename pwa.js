/* LivingSeed · RLL Discipleship — installable app (PWA) helper.
   Shows "Install the app" on the sign-in screen, and "A new version is ready" inside the app.
   It only looks after this app's own folder: other installed apps are never touched. */
(function () {
  "use strict";
  var VERSION = "2026.12.11b"; /* set by build.py */
  var $ = function (s) { return document.querySelector(s); };
  var ver = $("#appVer"); if (ver && !ver.textContent) ver.textContent = "App version " + VERSION;

  var standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  var ua = navigator.userAgent || "";
  var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var iosNotSafari = ios && /crios|fxios|edgios|opios/i.test(ua);
  var box = $("#getApp"), btn = $("#installBtn"), how = $("#installHow"), deferred = null;

  if (!standalone && box) {
    box.hidden = false;
    how.hidden = false;
    if (iosNotSafari) how.innerHTML = "On iPhone: open this page in <b>Safari</b>, then tap <b>Share</b> → <b>Add to Home Screen</b>.";
    else if (ios) how.innerHTML = "On iPhone: tap <b>Share</b> (the square with an arrow) → <b>Add to Home Screen</b> → <b>Add</b>.";
    else how.innerHTML = "No Install button? Open the browser menu <b>⋮</b> and choose <b>Install app</b> or <b>Add to Home screen</b>.";
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); deferred = e;
    if (btn && !standalone) { btn.hidden = false; how.hidden = true; }
  });
  if (btn) btn.addEventListener("click", function () {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function (r) {
      deferred = null; btn.hidden = true; how.hidden = false;
      how.innerHTML = r.outcome === "accepted" ? "Installing… look for <b>RLL Disciples</b> on your home screen." : "You can install it later from the browser menu <b>⋮</b>.";
    });
  });
  window.addEventListener("appinstalled", function () { if (box) box.hidden = true; });

  if (!("serviceWorker" in navigator)) return;
  /* Updates install themselves: when a new version has downloaded, it is switched on at once if the app was
     just opened or is in the background, and nothing is being typed. Otherwise a bar offers "Update now".
     If switching ever stalls, the app starts over cleanly after a few seconds (only this app's own copy). */
  var reloading = false, opened = Date.now(), regRef = null;
  /* Version 6.0: people see that the app is updating (it used to reload without a word), and get a short
     "Updated" message when it opens again (see 03-help.js). */
  function showUpdating() {
    if (document.getElementById("updOv")) return;
    var d = document.createElement("div"); d.className = "updov"; d.id = "updOv"; d.setAttribute("role", "status"); d.setAttribute("aria-live", "assertive");
    d.innerHTML = '<span class="spin" aria-hidden="true"></span><b>Updating the app…</b><span>Getting the newest version of LivingSeed. It opens again by itself in a moment.</span>';
    (document.body || document.documentElement).appendChild(d);
    try { sessionStorage.setItem("rll-updated", "1"); } catch (e) {}
  }
  function reloadSoon() { reloading = true; if (document.visibilityState === "hidden") { location.reload(); return; } showUpdating(); setTimeout(function () { location.reload(); }, 1200); }
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    if (reloading) return;
    if (unsaved()) {   // the new version is on, but someone is typing: let them finish, then reload with one tap
      var bar = $("#updBar"); if (!bar) return;
      bar.hidden = false; bar.querySelector("span").textContent = "A new version of the app is ready. Save your work, then tap Reload.";
      $("#updBtn").textContent = "Reload"; $("#updBtn").onclick = function () { reloadSoon(); };
      $("#updLater").onclick = function () { bar.hidden = true; };
      return;
    }
    reloadSoon();
  });

  function unsaved() {
    try {
      return (typeof anyDirty === "function" && anyDirty()) || (typeof formTyped === "function" && formTyped());
    } catch (e) { return false; }
  }
  function apply() {
    var w = regRef && regRef.waiting;             // always the newest waiting version, never an older one
    if (!w) { reloadSoon(); return; }
    if (document.visibilityState !== "hidden") showUpdating();
    w.postMessage("SKIP_WAITING");
    setTimeout(function () {                      // still here: start over cleanly
      if (reloading) return; reloading = true;
      regRef.unregister().then(function () { location.reload(); }, function () { location.reload(); });
    }, 8000);
  }
  function offer() {
    if (!unsaved() && (Date.now() - opened < 20000 || document.visibilityState === "hidden")) { apply(); return; }
    var bar = $("#updBar"); if (!bar) { return; }
    bar.hidden = false;
    $("#updBtn").onclick = function () {
      if (unsaved() && !confirm("You have changes that are not saved yet. Marks are kept on this phone as a draft, but it is safest to save first.\n\nUpdate now anyway?")) return;
      bar.querySelector("span").textContent = "Updating…";
      apply();
    };
    $("#updLater").onclick = function () { bar.hidden = true; };
  }
  navigator.serviceWorker.register("sw.js", { scope: "./" }).then(function (reg) {
    regRef = reg;
    if (reg.waiting && navigator.serviceWorker.controller) offer();
    reg.addEventListener("updatefound", function () {
      var w = reg.installing; if (!w) return;
      w.addEventListener("statechange", function () { if (w.state === "installed" && navigator.serviceWorker.controller) offer(); });
    });
    var check = function () { reg.update().catch(function () {}); };
    check();
    setInterval(check, 30 * 60 * 1000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") check();
      else if (reg.waiting && !unsaved()) apply();   // going to the background: switch to the new version quietly
    });
  }).catch(function () {});
})();
