/* LivingSeed · RLL Discipleship — installable app (PWA) helper.
   Shows "Install the app" on the sign-in screen, and "A new version is ready" inside the app.
   It only looks after this app's own folder: other installed apps are never touched. */
(function () {
  "use strict";
  var VERSION = "2027.01.01b"; /* set by build.py */
  var $ = function (s) { return document.querySelector(s); };
  var ver = $("#appVer"); if (ver && !ver.textContent) ver.textContent = "App version " + VERSION;

  /* ---------- "Install the app" (Version 8.3): always there until the app is installed ----------
     On the sign-in screen and in the menu under the person's name. Where the browser lets a page install itself, one tap does it
     (beforeinstallprompt). iPhones, Firefox and some others never allow that: there the button opens the steps for that browser.
     The steps were checked on 1 Jan 2027; browsers move their buttons, so check them again now and then. */
  var mm = window.matchMedia("(display-mode: standalone)");
  var isApp = function () { return mm.matches || window.navigator.standalone === true; };
  var box = $("#getApp"), btn = $("#installBtn"), how = $("#installHow"), line = $("#mmInstall"), deferred = null, done = false;
  function browserKind(ua) {
    var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Messenger|TikTok|musical_ly|Line\//i.test(ua) || (/Android/i.test(ua) && /; wv\)/.test(ua))) return ios ? "ios-inside" : "inside";
    if (ios) return /crios/i.test(ua) ? "ios-chrome" : /fxios/i.test(ua) ? "ios-firefox" : /edgios/i.test(ua) ? "ios-edge" : /opios|opt\/|opx\//i.test(ua) ? "ios-other" : /safari/i.test(ua) && /version\//i.test(ua) ? "ios-safari" : "ios-inside";
    if (/Android/i.test(ua)) return /Opera Mini/i.test(ua) ? "mini" : /SamsungBrowser/i.test(ua) ? "samsung" : /Firefox/i.test(ua) ? "firefox" : /OPR\//i.test(ua) ? "opera" : /EdgA\//i.test(ua) ? "edge" : /Chrome\//i.test(ua) ? "chrome" : "other";
    return /Firefox/i.test(ua) ? (/Windows/i.test(ua) ? "pc-firefox" : "pc-none") : /Edg\//.test(ua) ? "pc-edge" : /OPR\//.test(ua) ? "pc-none" : /Chrome\//.test(ua) ? "pc-chrome" : /Safari/i.test(ua) && /Mac/i.test(ua) ? "mac-safari" : "pc-none";
  }
  var ADD = "Scroll down and tap <b>Add to Home Screen</b>.", DONE = "Tap <b>Add</b>. <b>RLL Disciples</b> is now on your home screen.", LINK = "Tap <b>Copy the link</b> below.";
  var STEPS = {
    "ios-safari": ["iPhone or iPad, in Safari", ["Tap <b>Share</b> (the square with an arrow pointing up). On newer iPhones tap <b>⋯</b> beside the address first, then <b>Share</b>.", ADD, "If you see <b>Open as Web App</b>, leave it on. " + DONE]],
    "ios-chrome": ["iPhone, in Chrome", ["Tap <b>Share</b> (the square with an arrow) in the address bar.", ADD, DONE], "Not in the list? Open this link in <b>Safari</b> instead."],
    "ios-firefox": ["iPhone, in Firefox", ["Tap the menu at the bottom, then <b>Share</b>.", ADD, DONE], "Not in the list? Open this link in <b>Safari</b> instead."],
    "ios-edge": ["iPhone, in Edge", ["Tap the menu <b>≡</b> at the bottom, then <b>Share</b>.", ADD, DONE], "Not in the list? Open this link in <b>Safari</b> instead."],
    "ios-other": ["iPhone", [LINK, "Open <b>Safari</b>, paste the link and go.", "Tap <b>⋯</b> or <b>Share</b>, then <b>Add to Home Screen</b>."], "", 1],
    "ios-inside": ["You are inside another app", ["The app cannot be installed from inside WhatsApp, Facebook or another app. " + LINK, "Open <b>Safari</b>, paste the link and go.", "Tap <b>Install the app</b> there for the next steps."], "", 1],
    "inside": ["You are inside another app", ["The app cannot be installed from inside WhatsApp, Facebook or another app. Tap <b>⋮</b> at the top and choose <b>Open in Chrome</b> (or <b>Open in browser</b>).", "Not there? " + LINK + " Open <b>Chrome</b> and paste it.", "Tap <b>Install the app</b> there."], "", 1],
    "chrome": ["Android phone, in Chrome", ["Tap the menu <b>⋮</b> at the top right.", "Tap <b>Install app</b> or <b>Add to Home screen</b>.", "Tap <b>Install</b>."], "Already installed on this phone? Look for <b>RLL Disciples</b> among your apps."],
    "edge": ["Android phone, in Edge", ["Tap the menu at the bottom.", "Tap <b>Add to phone</b>.", "Tap <b>Install</b> or <b>Add</b>."], "Not there? Open this link in <b>Chrome</b>."],
    "samsung": ["Samsung Internet", ["Look for the <b>install</b> sign (an arrow pointing down, or a plus) in the address bar and tap it. Not there? Tap the menu <b>≡</b>, then <b>Add page to</b> or <b>Add shortcut</b>, and choose <b>Home screen</b>.", "Tap <b>Install</b> or <b>Add</b>."], "Not working? Open this link in <b>Chrome</b>."],
    "firefox": ["Android phone, in Firefox", ["Tap the menu <b>⋮</b>.", "Tap <b>Install</b> or <b>Add app to Home screen</b>.", "Tap <b>Add</b>."], "Not there? Open this link in <b>Chrome</b>."],
    "opera": ["Android phone, in Opera", ["Tap the menu <b>⋮</b> beside the address.", "Tap <b>Home screen</b> (it can be under <b>Add to…</b>).", "Tap <b>Add</b>."], "Nothing happens? Allow <b>Home screen shortcuts</b> for Opera in the phone's settings, or open this link in <b>Chrome</b>."],
    "mini": ["Opera Mini cannot install apps", [LINK, "Open <b>Chrome</b>, paste the link and go.", "Tap <b>Install the app</b> there."], "", 1],
    "other": ["Android phone", ["Open your browser's menu and look for <b>Install app</b> or <b>Add to Home screen</b>.", "Not there? " + LINK + " Open <b>Chrome</b> and paste it."], "", 1],
    "pc-chrome": ["Computer, in Chrome", ["Click the install sign at the right end of the address bar. Not there? Menu <b>⋮</b> → <b>Cast, save and share</b> → <b>Install page as app</b>.", "Click <b>Install</b>."], "Already installed? Look for <b>RLL Disciples</b> among your programs."],
    "pc-edge": ["Computer, in Edge", ["Click the install sign in the address bar, or menu <b>…</b> → <b>Apps</b> → <b>Install this site as an app</b>.", "Click <b>Install</b>."]],
    "pc-firefox": ["Windows, in Firefox", ["Click the <b>web apps</b> sign in the address bar.", "Click <b>Add to taskbar</b>."], "No such sign? Update Firefox, or open this link in Chrome or Edge."],
    "mac-safari": ["Mac, in Safari", ["Click <b>File</b> at the top, then <b>Add to Dock</b>.", "Click <b>Add</b>."], "Not there? It needs macOS Sonoma or newer. Chrome can install it too."],
    "pc-none": ["This browser cannot install apps", [LINK, "Open <b>Chrome</b> or <b>Edge</b>, paste the link and go.", "Click <b>Install the app</b> there."], "", 1]
  };
  function showInstall() { var on = !isApp() && !done; if (box) box.hidden = !on; if (btn) btn.hidden = !on; if (line) line.hidden = !on; }
  function steps() {
    var s = STEPS[browserKind(navigator.userAgent || "")], link = location.origin + location.pathname.replace(/[^/]*$/, ""), h = $("#insSheet"); if (h) h.remove();
    h = document.createElement("div"); h.id = "insSheet"; document.body.appendChild(h);
    h.innerHTML = "<p><b>" + s[0] + "</b></p><ol class=\"insteps\">" + s[1].map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>" + (s[2] ? "<p class=\"note\">" + s[2] + "</p>" : "")
      + "<p class=\"note\">This browser does not let the app install itself, so these taps are yours.</p><div class=\"actions\"><button type=\"button\" class=\"btn" + (s[3] ? " primary" : "") + "\" id=\"insCopy\">Copy the link</button><button type=\"button\" class=\"btn\" data-popcancel>Close</button></div>";
    popify(h, "Install the app");
    var close = function () { h.remove(); }; h.querySelector(".popform")._close = close; h.querySelector("[data-popcancel]").onclick = close;
    $("#insCopy").onclick = function () { copyPlain(link).then(function () { toast("Link copied. Paste it in the browser."); }, function () { toast(link); }); };
  }
  window.rllInstall = function () {
    if (!deferred) { steps(); return; }
    var d = deferred; deferred = null;   // a browser lets each offer be used once
    d.prompt();
    d.userChoice.then(function (r) { if (r.outcome !== "accepted") return; if (how) { how.hidden = false; how.innerHTML = "Installing… look for <b>RLL Disciples</b> on your home screen."; } });
  };
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; showInstall(); });
  window.addEventListener("appinstalled", function () { done = true; showInstall(); });
  if (mm.addEventListener) mm.addEventListener("change", showInstall);
  if (btn) btn.addEventListener("click", window.rllInstall);
  showInstall();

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
