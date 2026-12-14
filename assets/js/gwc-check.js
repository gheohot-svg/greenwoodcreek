/* Website-Check: sends domain and e-mail; the result follows by mail. */
(function () {
  "use strict";

  function init() {
    var form = document.querySelector(".gwc-check-form");
    if (!form) return;
    var button = form.querySelector(".gwc-submit");
    var status = form.querySelector(".gwc-check-status");
    var done = document.querySelector(".gwc-check-done");

    function value(name) {
      return form.querySelector('[name="' + name + '"]').value.trim();
    }

    function fail(message) {
      status.textContent = message;
      status.classList.add("is-error");
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      status.textContent = "";
      status.classList.remove("is-error");
      var data = { domain: value("domain"), email: value("email"), name: value("name"), _gotcha: value("_gotcha") };
      if (!data.domain) return fail("Bitte geben Sie Ihre Domain ein.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) return fail("Bitte geben Sie eine gültige E-Mail-Adresse ein.");

      button.disabled = true;
      status.textContent = "Wird gesendet …";
      fetch("/api/website-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
        .then(function (response) {
          return response.json().then(function (body) {
            if (!response.ok) {
              var error = new Error(body.error);
              error.visible = true;
              throw error;
            }
          });
        })
        .then(function () {
          if (window.gwcAdsConversion) window.gwcAdsConversion();
          done.querySelector(".gwc-check-done-domain").textContent = data.domain;
          done.querySelector(".gwc-check-done-email").textContent = data.email;
          form.hidden = true;
          done.hidden = false;
          done.focus();
          if (window.ScrollTrigger) window.ScrollTrigger.refresh();
        })
        .catch(function (error) {
          status.textContent = "";
          fail(error.visible ? error.message : "Das hat nicht geklappt. Schreiben Sie uns gern an kontakt@greenwoodcreek.de");
        })
        .finally(function () {
          button.disabled = false;
        });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
