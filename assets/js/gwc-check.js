/* Website-Check: asks /api/website-check and prefills the request form. */
(function () {
  "use strict";

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function init() {
    var root = document.getElementById("website-check");
    if (!root) return;
    var search = root.querySelector(".gwc-check-search");
    var input = search.querySelector("input");
    var button = search.querySelector("button");
    var status = root.querySelector(".gwc-check-status");
    var result = root.querySelector(".gwc-check-result");
    var request = root.querySelector(".gwc-check-request");

    // The page height changes, so scroll-driven sections below must be re-measured.
    function refresh() {
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    }

    function show(data) {
      result.setAttribute("data-level", data.level);
      result.querySelector(".gwc-check-score strong").textContent = data.score;
      result.querySelector(".gwc-check-verdict h3").textContent = data.headline;
      result.querySelector(".gwc-check-verdict p").textContent =
        data.domain + (data.limited ? " · Inhalte konnten nur teilweise automatisch geprüft werden." : "");
      var summary = result.querySelector(".gwc-check-summary");
      summary.textContent = data.summary || "";
      summary.hidden = !data.summary;

      var list = result.querySelector(".gwc-check-list");
      list.textContent = "";
      data.findings.forEach(function (finding) {
        var item = el("li", "gwc-check-item");
        item.setAttribute("data-severity", finding.severity);
        item.appendChild(el("strong", "", finding.title));
        item.appendChild(el("p", "", finding.detail));
        list.appendChild(item);
      });

      var good = result.querySelector(".gwc-check-good");
      good.textContent = data.good.length ? "Das passt schon: " + data.good.join(" · ") : "";

      var form = request.querySelector("form");
      var thanks = request.querySelector(".gwc-thanks");
      if (thanks) thanks.hidden = true;
      form.hidden = false;
      form.querySelector('[name="message"]').value = data.message;
      form.querySelector('[name="website"]').value = data.domain;
      form.querySelector('[name="_subject"]').value = "Website-Check: " + data.domain + " (" + data.score + "/100)";
      form.querySelector(".gwc-status").textContent = "";

      result.hidden = false;
      refresh();
      result.setAttribute("tabindex", "-1");
      result.focus({ preventScroll: true });
      if (window.gwcLenis) window.gwcLenis.scrollTo(result, { offset: -110 });
      else result.scrollIntoView({ block: "start" });
    }

    search.addEventListener("submit", function (event) {
      event.preventDefault();
      var domain = input.value.trim();
      if (!domain) return;
      button.disabled = true;
      result.hidden = true;
      status.className = "gwc-check-status";
      status.textContent = "Ihre Website wird geprüft, das dauert bis zu 30 Sekunden …";

      var controller = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (controller) controller.abort(); }, 60000);

      fetch("/api/website-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: domain }),
        signal: controller ? controller.signal : undefined,
      })
        .then(function (response) {
          return response.json().then(function (data) {
            if (!response.ok) {
              var error = new Error(data.error);
              error.visible = true;
              throw error;
            }
            return data;
          });
        })
        .then(function (data) {
          status.textContent = "";
          show(data);
        })
        .catch(function (error) {
          status.textContent = error.visible
            ? error.message
            : "Die Prüfung hat nicht geklappt. Schreiben Sie uns gern an kontakt@greenwoodcreek.de";
          status.classList.add("is-error");
          refresh();
        })
        .finally(function () {
          clearTimeout(timer);
          button.disabled = false;
        });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
