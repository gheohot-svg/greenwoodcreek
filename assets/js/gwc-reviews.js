(function () {
  "use strict";

  var ENDPOINT = "https://formspree.io/f/mrenayyq";
  var DATA_URL = "assets/data/reviews.json";
  var STAR_PATH = "M234.5,114.38l-45.1,39.36,13.51,58.6a16,16,0,0,1-23.84,17.34l-51.11-31-51,31a16,16,0,0,1-23.84-17.34L66.61,153.8,21.5,114.38a16,16,0,0,1,9.11-28.06l59.46-5.15,23.21-55.36a15.95,15.95,0,0,1,29.44,0h0L166,81.17l59.44,5.15a16,16,0,0,1,9.11,28.06Z";
  var HINTS = ["Leider nicht überzeugend", "Ausbaufähig", "In Ordnung", "Sehr gut", "Großartig, danke!"];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function starSvg(cls) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 256 256");
    svg.setAttribute("fill", "currentColor");
    svg.setAttribute("aria-hidden", "true");
    if (cls) svg.setAttribute("class", cls);
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", STAR_PATH);
    svg.appendChild(p);
    return svg;
  }

  function staticStars(avg) {
    var wrap = document.createElement("span");
    wrap.className = "gwc-rv-static";
    wrap.setAttribute("role", "img");
    wrap.setAttribute("aria-label", String(avg).replace(".", ",") + " von 5 Sternen");
    var fill = document.createElement("span");
    fill.className = "gwc-rv-static-fill";
    fill.style.width = Math.max(0, Math.min(100, (avg / 5) * 100)) + "%";
    for (var i = 0; i < 5; i++) {
      wrap.appendChild(starSvg());
      fill.appendChild(starSvg());
    }
    wrap.appendChild(fill);
    return wrap;
  }

  /* ---------------------------------------------------------------- Formular */
  function initForm(root) {
    var form = root.querySelector(".gwc-rv-form");
    var card = root.querySelector(".gwc-rv-card");
    var group = root.querySelector(".gwc-rv-stars");
    var labels = [].slice.call(group.querySelectorAll(".gwc-rv-star"));
    var inputs = [].slice.call(group.querySelectorAll("input"));
    var hint = root.querySelector(".gwc-rv-hint");
    var selected = 0;

    labels.forEach(function (l, i) { l.style.setProperty("--i", i); });

    function paint(hover) {
      var v = hover || selected;
      labels.forEach(function (l, i) {
        var n = i + 1;
        l.classList.toggle("is-on", n <= v);
        l.classList.toggle("is-hot", hover > 0 && n === hover);
        l.classList.toggle("is-near", hover > 0 && Math.abs(n - hover) === 1);
      });
      if (v > 0) {
        hint.textContent = HINTS[v - 1];
        hint.classList.remove("is-muted");
      } else {
        hint.textContent = "Tippen Sie auf einen Stern";
        hint.classList.add("is-muted");
      }
    }

    function burst(label) {
      if (reduce) return;
      for (var i = 0; i < 8; i++) {
        var b = document.createElement("span");
        var a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        var d = 34 + Math.random() * 18;
        b.className = "gwc-rv-burst";
        b.style.setProperty("--dx", Math.cos(a) * d + "px");
        b.style.setProperty("--dy", Math.sin(a) * d + "px");
        label.appendChild(b);
        setTimeout(function (el) { el.remove(); }, 750, b);
      }
    }

    labels.forEach(function (l, i) {
      l.addEventListener("pointerenter", function () { paint(i + 1); });
      l.addEventListener("click", function () {
        l.classList.remove("is-pop");
        void l.offsetWidth;
        l.classList.add("is-pop");
        burst(l);
      });
      l.addEventListener("animationend", function () { l.classList.remove("is-pop"); });
    });
    group.addEventListener("pointerleave", function () { paint(0); });
    group.addEventListener("focusout", function () { paint(0); });
    inputs.forEach(function (inp, i) {
      inp.addEventListener("change", function () {
        selected = i + 1;
        setError("rating", "");
        paint(0);
      });
      inp.addEventListener("focus", function () { if (!selected) paint(0); });
    });
    paint(0);

    var nameEl = form.elements.name;
    var textEl = form.elements.message;
    var counter = root.querySelector(".gwc-rv-count");
    textEl.addEventListener("input", function () {
      counter.textContent = textEl.value.length + " / " + textEl.maxLength;
      if (textEl.value.trim().length >= 5) setError("message", "");
    });
    nameEl.addEventListener("input", function () {
      if (nameEl.value.trim().length >= 2) setError("name", "");
    });

    function setError(field, msg) {
      var out = root.querySelector('[data-error="' + field + '"]');
      if (out) out.textContent = msg;
      var ctl = field === "name" ? nameEl : field === "message" ? textEl : null;
      if (ctl) {
        if (msg) ctl.setAttribute("aria-invalid", "true");
        else ctl.removeAttribute("aria-invalid");
      }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var hp = form.querySelector('input[name="_gotcha"]');
      if (hp && hp.value) return;

      var ok = true, first = null;
      if (!selected) {
        setError("rating", "Bitte wählen Sie zuerst Ihre Sterne.");
        group.classList.remove("is-shake"); void group.offsetWidth; group.classList.add("is-shake");
        ok = false; first = first || inputs[0];
      }
      if (nameEl.value.trim().length < 2) {
        setError("name", "Bitte geben Sie Ihren Namen ein.");
        ok = false; first = first || nameEl;
      }
      if (textEl.value.trim().length < 5) {
        setError("message", "Bitte schreiben Sie ein paar Worte zu Ihrem Erlebnis.");
        ok = false; first = first || textEl;
      }
      if (!ok) { first.focus(); return; }

      var button = form.querySelector(".gwc-rv-submit");
      var status = form.querySelector(".gwc-rv-status");
      button.disabled = true;
      status.textContent = "";

      var data = new FormData();
      data.append("_subject", "Neue Bewertung: " + selected + " von 5 Sternen");
      data.append("Sterne", selected + " von 5");
      data.append("name", nameEl.value.trim());
      data.append("message", textEl.value.trim());

      fetch(ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error("http " + r.status);
          showThanks(nameEl.value.trim(), selected);
        })
        .catch(function () {
          status.textContent = "Das hat leider nicht geklappt. Schreiben Sie uns Ihre Bewertung gern direkt an neumeyer.jan@web.de";
        })
        .then(function () { button.disabled = false; });
    });

    function showThanks(name, stars) {
      var box = root.querySelector(".gwc-rv-thanks-stars");
      box.textContent = "";
      for (var i = 0; i < 5; i++) {
        var s = starSvg(i < stars ? "" : "is-off");
        s.style.setProperty("--i", i);
        box.appendChild(s);
      }
      root.querySelector(".gwc-rv-thanks-name").textContent = "Vielen Dank, " + name + "!";
      card.classList.add("is-sent");
      var h = root.querySelector(".gwc-rv-thanks h3");
      h.setAttribute("tabindex", "-1");
      h.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------- Veröffentlichte Bewertungen */
  function initList(root) {
    var list = root.querySelector(".gwc-rv-list");
    var summary = root.querySelector(".gwc-rv-summary");
    fetch(DATA_URL, { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (raw) {
        var items = (Array.isArray(raw) ? raw : []).filter(function (x) {
          return x && typeof x.name === "string" && typeof x.text === "string" &&
            x.rating >= 1 && x.rating <= 5;
        });
        if (!items.length) return;

        var sum = items.reduce(function (a, x) { return a + Math.round(x.rating); }, 0);
        var avg = Math.round((sum / items.length) * 10) / 10;

        summary.textContent = "";
        var num = document.createElement("div");
        num.className = "gwc-rv-avg";
        num.textContent = avg.toFixed(1).replace(".", ",");
        var meta = document.createElement("div");
        meta.className = "gwc-rv-summary-meta";
        var cnt = document.createElement("span");
        cnt.className = "gwc-rv-summary-count";
        cnt.textContent = items.length === 1 ? "aus 1 Bewertung" : "aus " + items.length + " Bewertungen";
        meta.appendChild(staticStars(avg));
        meta.appendChild(cnt);
        summary.appendChild(num);
        summary.appendChild(meta);

        var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
          });
        }, { threshold: 0.15 }) : null;

        items.forEach(function (x, n) {
          var fig = document.createElement("figure");
          fig.className = "gwc-rv-item";
          fig.style.setProperty("--n", n % 3);
          fig.appendChild(staticStars(Math.round(x.rating)));
          var q = document.createElement("blockquote");
          q.textContent = "„" + x.text + "“";
          var cap = document.createElement("figcaption");
          var strong = document.createElement("strong");
          strong.textContent = x.name;
          cap.appendChild(strong);
          var d = x.date ? new Date(x.date) : null;
          if (d && !isNaN(d)) {
            cap.appendChild(document.createTextNode(", " + d.toLocaleDateString("de-DE", { month: "long", year: "numeric" })));
          }
          fig.appendChild(q);
          fig.appendChild(cap);
          list.appendChild(fig);
          if (io) io.observe(fig); else fig.classList.add("is-in");
        });
      })
      .catch(function () { /* Leerzustand bleibt stehen */ });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var root = document.querySelector(".gwc-rv");
    if (!root) return;
    initForm(root);
    initList(root);
  });
})();
