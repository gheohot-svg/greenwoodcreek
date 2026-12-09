(function () {
  var FORMSPREE = "https://formspree.io/f/mrenayyq";
  var API = "/api/bewertung";
  var SOURCES = [
    "/assets/data/bewertungen.json?v=2026-11-12"
  ];
  var GOOGLE = "/assets/data/google-bewertungen.json";
  var G_ICON = '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

  function stars(n) {
    var full = Math.max(0, Math.min(5, parseInt(n, 10) || 0));
    return "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full);
  }

  function formatDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    return m ? m[3] + "." + m[2] + "." + m[1] : "";
  }

  function fetchList(url) {
    return fetch(url, { headers: { Accept: "application/json" }, cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : { bewertungen: [] }; })
      .catch(function () { return { bewertungen: [] }; })
      .then(function (d) { return (d && d.bewertungen) || []; });
  }

  function loadAll() {
    return Promise.all(SOURCES.map(fetchList)).then(function (lists) {
      var seen = {}, out = [];
      lists.forEach(function (l) {
        l.forEach(function (b) {
          var key = (b.name || "") + "|" + (b.text || "");
          if (!seen[key]) { seen[key] = 1; out.push(b); }
        });
      });
      return out.sort(function (a, b) { return (b.datum || "").localeCompare(a.datum || ""); });
    });
  }

  function nameKey(n) {
    return (n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  }

  function loadGoogle() {
    if (!document.querySelector("[data-gwc-google]")) return Promise.resolve(null);
    return fetch(GOOGLE, { headers: { Accept: "application/json" }, cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  // Google-Rezensionen in die eigene Liste einfügen: gleiche Person = ein Eintrag mit Google-Hinweis
  function mergeGoogle(items, g) {
    if (!g || !g.bewertungen) return items;
    var out = items.map(function (b) { return Object.assign({}, b); });
    var byName = {};
    out.forEach(function (b) { byName[nameKey(b.name)] = b; });
    g.bewertungen.forEach(function (gb) {
      var hit = byName[nameKey(gb.name)];
      if (hit) {
        hit.google = true;
        if (!hit.text && gb.text) hit.text = gb.text;
      } else if (gb.text) {
        out.push({ name: gb.name, sterne: gb.sterne, datum: gb.datum, text: gb.text, google: true });
      }
    });
    return out.sort(function (a, b) { return (b.datum || "").localeCompare(a.datum || ""); });
  }

  function renderGoogle(g) {
    var els = document.querySelectorAll("[data-gwc-google-summary]");
    if (!els.length || !g || !(g.anzahl > 0)) return;
    var avg = (Math.round((Number(g.schnitt) || 0) * 10) / 10).toFixed(1).replace(".", ",");
    var label = g.anzahl === 1 ? "1 Rezension" : g.anzahl + " Rezensionen";
    els.forEach(function (el) {
      if (g.profil) el.href = g.profil;
      el.innerHTML = '<span class="gwc-bw-g">' + G_ICON + '</span>' +
        '<span class="gwc-bw-chip-body"><span class="gwc-bw-chip-label">Google</span>' +
        '<span class="gwc-bw-chip-score"><strong>' + avg + '</strong> <span class="gwc-bw-chip-stars" aria-hidden="true">' + stars(Math.round(g.schnitt)) + '</span></span>' +
        '<span class="gwc-bw-chip-count">' + label + '</span></span>';
      el.setAttribute("aria-label", "Google: durchschnittlich " + avg + " von 5 Sternen aus " + label);
      el.hidden = false;
    });
    document.querySelectorAll("[data-gwc-google-write]").forEach(function (a) {
      if (g.bewerten) { a.href = g.bewerten; a.hidden = false; }
    });
  }

  function renderSummary(items) {
    var els = document.querySelectorAll("[data-gwc-bw-summary]");
    if (!els.length || !items.length) return;
    var sum = 0;
    items.forEach(function (b) { sum += Math.max(1, Math.min(5, parseInt(b.sterne, 10) || 0)); });
    var avg = (Math.round((sum / items.length) * 10) / 10).toFixed(1).replace(".", ",");
    var label = items.length === 1 ? "1 Bewertung" : items.length + " Bewertungen";
    els.forEach(function (el) {
      if (el.hasAttribute("data-gwc-bw-chip")) {
        el.innerHTML = '<span class="gwc-bw-g gwc-bw-g--site" aria-hidden="true">GWC</span>' +
          '<span class="gwc-bw-chip-body"><span class="gwc-bw-chip-label">Website</span>' +
          '<span class="gwc-bw-chip-score"><strong>' + avg + '</strong> <span class="gwc-bw-chip-stars" aria-hidden="true">★★★★★</span></span>' +
          '<span class="gwc-bw-chip-count">' + label + '</span></span>';
      } else {
        el.textContent = "★ " + avg + " von 5 · " + label;
      }
      el.setAttribute("aria-label", "Durchschnittlich " + avg + " von 5 Sternen aus " + label);
      el.hidden = false;
    });
  }

  function renderList(items) {
    var list = document.getElementById("gwc-bw-list");
    var empty = document.getElementById("gwc-bw-empty");
    if (!list) return;
    list.textContent = "";
    if (!items.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    var max = parseInt(list.getAttribute("data-limit"), 10);
    if (max > 0) items = items.slice(0, max);
    items.forEach(function (b) {
      var li = document.createElement("li");
      li.className = "gwc-bw-item";

      var s = document.createElement("p");
      s.className = "gwc-bw-stars";
      s.setAttribute("aria-label", (parseInt(b.sterne, 10) || 0) + " von 5 Sternen");
      s.textContent = stars(b.sterne);

      var t = document.createElement("p");
      t.className = "gwc-bw-text";
      t.textContent = b.text || "";

      var m = document.createElement("p");
      m.className = "gwc-bw-meta";
      m.textContent = (b.name || "") + (b.datum ? ", " + formatDate(b.datum) : "");

      if (b.google) {
        li.className += " gwc-bw-item--google";
        var top = document.createElement("div");
        top.className = "gwc-bw-top";
        var badge = document.createElement("span");
        badge.className = "gwc-bw-src";
        badge.innerHTML = '<span class="gwc-bw-g">' + G_ICON + '</span>Google';
        badge.title = "Auch als Google-Rezension veröffentlicht";
        top.appendChild(s);
        top.appendChild(badge);
        li.appendChild(top);
      } else {
        li.appendChild(s);
      }
      li.appendChild(t);
      li.appendChild(m);
      list.appendChild(li);
    });
  }

  function refresh() {
    return Promise.all([loadAll(), loadGoogle()]).then(function (r) {
      var items = r[0], g = r[1];
      renderList(mergeGoogle(items, g));
      renderSummary(items);
      renderGoogle(g);
    });
  }

  function setStatus(el, text, cls) {
    el.textContent = text;
    el.className = "gwc-status" + (cls ? " " + cls : "");
  }

  function initForm() {
    var form = document.getElementById("gwc-bw-form");
    if (!form) return;
    var status = form.querySelector(".gwc-status");
    var button = form.querySelector(".gwc-submit");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var honeypot = form.querySelector('input[name="_gotcha"]');
      if (honeypot && honeypot.value) return;

      var checked = form.querySelector('input[name="sterne"]:checked');
      if (!checked) {
        setStatus(status, "Bitte wählen Sie eine Sternebewertung aus.", "is-error");
        return;
      }

      var payload = {
        name: form.elements["name"].value,
        text: form.elements["bewertung"].value,
        sterne: parseInt(checked.value, 10),
        einwilligung: form.elements["einwilligung"].checked === true,
        website: honeypot ? honeypot.value : ""
      };
      var mailCopy = new FormData(form);

      button.disabled = true;
      setStatus(status, "Wird gesendet...", "");

      var sendMail = function () {
        return fetch(FORMSPREE, { method: "POST", body: mailCopy, headers: { Accept: "application/json" } });
      };

      fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d }; });
        })
        .then(function (res) {
          if (res.status === 400 || res.status === 429) {
            setStatus(status, (res.data && res.data.fehler) || "Bitte prüfen Sie Ihre Angaben.", "is-error");
            return;
          }
          if (res.status === 200 && res.data && res.data.ok) {
            sendMail().catch(function () {});
            form.reset();
            if (res.data.status === "veroeffentlicht") {
              setStatus(status, "Vielen Dank für Ihre Bewertung. Sie ist jetzt auf dieser Seite sichtbar.", "is-success");
              refresh();
            } else {
              setStatus(status, "Vielen Dank für Ihre Bewertung. Sie erscheint nach einer kurzen Prüfung auf dieser Seite.", "is-success");
            }
            return;
          }
          throw new Error("api");
        })
        .catch(function () {
          // Dienst nicht erreichbar: Bewertung geht per Mail an uns und wird nach Prüfung veröffentlicht
          return sendMail().then(function (r) {
            if (!r.ok) throw new Error("mail");
            form.reset();
            setStatus(status, "Vielen Dank für Ihre Bewertung. Sie erscheint nach einer kurzen Prüfung auf dieser Seite.", "is-success");
          });
        })
        .catch(function () {
          setStatus(status, "Die Bewertung konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder schreiben Sie direkt an kontakt@greenwoodcreek.de", "is-error");
        })
        .finally(function () {
          button.disabled = false;
        });
    });
  }

  function prefillName() {
    var field = document.getElementById("gwc-bw-name");
    if (!field) return;
    fetch("/api/konto/ich", { credentials: "same-origin", headers: { "X-GWC": "1", Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.ok && d.name && !field.value) field.value = d.name; })
      .catch(function () {});
  }

  document.addEventListener("DOMContentLoaded", function () {
    refresh();
    initForm();
    prefillName();
  });
})();
