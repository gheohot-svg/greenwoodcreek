/* GREENWOODCREEK – consent banner; loads Google Tag Manager only after opt-in (§ 25 TDDDG) */
(function () {
  var GTM_ID = "GTM-W62DWQW5";
  var ADS_ID = "AW-18625999970"; // Google Ads conversion tracking, loaded only after opt-in
  var ADS_LABEL = "YVzXCI3IusodEOLoyLFF"; // conversion action "Kontaktformular gesendet"
  var KEY = "gwc-consent";
  var MAX_AGE = 180 * 24 * 60 * 60 * 1000; // ask again after six months
  var loaded = false;
  var box = null;

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      return c && Date.now() - c.t < MAX_AGE ? c.s : null;
    } catch (e) { return null; }
  }

  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify({ s: state, t: Date.now() })); } catch (e) {}
  }

  // gtag.js only understands `arguments` objects pushed onto the dataLayer
  function gtag() {
    (window.dataLayer = window.dataLayer || []).push(arguments);
  }

  function loadGtm() {
    if (loaded) return;
    loaded = true;
    var dl = (window.dataLayer = window.dataLayer || []);
    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "granted",     // conversion measurement for Google Ads
      ad_user_data: "granted",
      ad_personalization: "denied"
    });
    gtag("js", new Date());
    dl.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
    document.head.appendChild(s);

    // Google tag for Google Ads (gtag.js); runs only after opt-in
    gtag("config", ADS_ID);
    var a = document.createElement("script");
    a.async = true;
    a.src = "https://www.googletagmanager.com/gtag/js?id=" + ADS_ID;
    document.head.appendChild(a);
  }

  // Called by contact-form.js after a successful submit; does nothing without opt-in
  window.gwcAdsConversion = function () {
    if (!loaded) return;
    gtag("event", "conversion", { send_to: ADS_ID + "/" + ADS_LABEL });
  };

  function dropGaCookies() {
    var parts = location.hostname.split(".");
    var domain = parts.slice(-2).join(".");
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name.indexOf("_ga") !== 0 && name.indexOf("_gcl") !== 0) return;
      var gone = name + "=; Max-Age=0; path=/";
      document.cookie = gone;
      document.cookie = gone + "; domain=." + domain;
    });
  }

  function close() {
    if (box) { box.remove(); box = null; }
  }

  function choose(state) {
    save(state);
    close();
    if (state === "yes") { loadGtm(); return; }
    dropGaCookies();
    if (loaded) location.reload();
  }

  var CSS =
    ".gwc-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:460px;" +
    "background:#fff;color:#111;border:1px solid rgba(0,0,0,.12);border-radius:16px;padding:20px;" +
    "box-shadow:0 18px 50px rgba(0,0,0,.18);font-family:'Instrument Sans',system-ui,sans-serif;font-size:14px;line-height:1.5}" +
    ".gwc-consent p{margin:0 0 14px;color:#111;font:inherit;text-align:left}" +
    ".gwc-consent p a{color:#111 !important;-webkit-text-fill-color:#111;opacity:1;text-decoration:underline}" +
    ".gwc-consent-row{display:flex;gap:10px}" +
    ".gwc-consent button{flex:1;min-height:44px;border:1px solid #111;border-radius:999px;background:#111;color:#fff;" +
    "font:600 14px 'Instrument Sans',system-ui,sans-serif;cursor:pointer}" +
    ".gwc-consent button:focus-visible{outline:3px solid #c8102e;outline-offset:2px}" +
    ".gwc-consent-link{background:none;border:0;padding:0;color:inherit;font:inherit;cursor:pointer}";

  function open() {
    if (box) return;
    box = document.createElement("div");
    box.className = "gwc-consent";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Cookie-Einstellungen");
    box.innerHTML =
      "<p>Dürfen wir Google Analytics und die Google-Ads-Erfolgsmessung (über den Google Tag Manager) einsetzen? " +
      "Dabei werden Cookies gesetzt und Daten an Google übertragen, damit wir sehen, welche Anzeigen zu Anfragen führen. " +
      "Die Website funktioniert auch ohne. " +
      "<a href='/datenschutz/#google'>Datenschutz</a> · <a href='/impressum/'>Impressum</a></p>" +
      "<div class='gwc-consent-row'><button type='button' data-c='no'>Ablehnen</button>" +
      "<button type='button' data-c='yes'>Akzeptieren</button></div>";
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-c]");
      if (b) choose(b.getAttribute("data-c"));
    });
    document.body.appendChild(box);
  }

  function init() {
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    // Withdrawal must be as easy as consent: reopen link in the footer
    var footer = document.querySelector(".footer-links");
    if (footer) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "gwc-consent-link";
      btn.setAttribute("data-gwc-consent-open", "");
      btn.innerHTML = "<p class='datenschutz-3'>Cookie-Einstellungen</p>";
      footer.appendChild(btn);
    }
    document.addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("[data-gwc-consent-open]")) open();
    });

    var state = read();
    if (state === "yes") loadGtm();
    else if (state === "no") dropGaCookies(); // GA may rewrite its cookie while unloading
    else open();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
