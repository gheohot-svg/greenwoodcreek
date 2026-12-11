(function () {
  var FORMSPREE_ENDPOINT = "https://formspree.io/f/mrenayyq";

  // Replaces the form with a large confirmation panel + direct contact data.
  function showThanks(form) {
    var panel = form.nextElementSibling;
    if (!panel || !panel.classList.contains("gwc-thanks")) {
      panel = document.createElement("div");
      panel.className = "gwc-thanks";
      panel.setAttribute("role", "status");
      panel.tabIndex = -1;
      panel.innerHTML =
        '<svg class="gwc-thanks-icon" viewBox="0 0 48 48" fill="none" aria-hidden="true">' +
        '<circle cx="24" cy="24" r="22" stroke="currentColor" stroke-width="2"/>' +
        '<path d="M14 25l7 7 13-15" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<h3 class="gwc-thanks-title">Vielen Dank für Ihre Nachricht!</h3>' +
        '<p class="gwc-thanks-text">Ihre Nachricht ist bei uns angekommen. Wir melden uns so schnell wie möglich bei Ihnen.</p>' +
        '<div class="gwc-thanks-urgent">' +
        '<p class="gwc-thanks-urgent-label">In dringenden Fällen erreichen Sie uns direkt</p>' +
        '<p class="gwc-thanks-links">' +
        '<a href="tel:+4915155828308">+49 151 55828308</a>' +
        '<a href="mailto:kontakt@greenwoodcreek.de">kontakt@greenwoodcreek.de</a></p></div>' +
        '<button type="button" class="gwc-thanks-again">Weitere Nachricht senden</button>';
      form.parentNode.insertBefore(panel, form.nextSibling);
      panel.querySelector(".gwc-thanks-again").addEventListener("click", function () {
        panel.hidden = true;
        form.hidden = false;
        var first = form.querySelector(".gwc-input");
        if (first) first.focus();
      });
    }
    form.hidden = true;
    panel.hidden = false;
    var rect = panel.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      panel.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    panel.focus({ preventScroll: true });
  }

  // Automatische Eingangsbestätigung über den eigenen Server.
  // Fehler hier stören die eigentliche Anfrage nicht.
  function sendAutoReply(form) {
    var email = form.querySelector('[name="email"]');
    var name = form.querySelector('[name="name"]');
    if (!email || !email.value) return;
    try {
      fetch("/api/kontakt-antwort", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name ? name.value : "", email: email.value }),
        keepalive: true,
      }).catch(function () {});
    } catch (e) {}
  }

  function handleSubmit(form) {
    form.setAttribute("action", FORMSPREE_ENDPOINT);
    form.addEventListener("submit", function (e) {
      var honeypot = form.querySelector('input[name="_gotcha"]');
      if (honeypot && honeypot.value) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      var status = form.querySelector(".gwc-status");
      var button = form.querySelector(".gwc-submit");

      button.disabled = true;
      status.textContent = "Wird gesendet...";
      status.className = "gwc-status";

      fetch(FORMSPREE_ENDPOINT, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      })
        .then(function (response) {
          if (response.ok) {
            status.textContent = "";
            sendAutoReply(form);
            if (window.gwcAdsConversion) window.gwcAdsConversion();
            form.reset();
            showThanks(form);
          } else {
            return response.json().then(function (data) {
              var msg =
                (data && data.errors && data.errors.map(function (e) { return e.message; }).join(", ")) ||
                "Fehler beim Senden.";
              throw new Error(msg);
            });
          }
        })
        .catch(function () {
          status.textContent =
            "Die Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder schreiben Sie direkt an kontakt@greenwoodcreek.de";
          status.classList.add("is-error");
        })
        .finally(function () {
          button.disabled = false;
        });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var forms = document.querySelectorAll(".gwc-form");
    forms.forEach(handleSubmit);
  });
})();
