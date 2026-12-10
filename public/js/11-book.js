/* Final CTA form (#km-cta). Posts to data-endpoint once a booking tool is chosen. */
(function () {
  var form = document.querySelector("#km-cta .kb-form");
  if (!form) return;
  var msg = form.querySelector(".kb-msg"), btn = form.querySelector(".kb-btn");

  function say(text, bad) { msg.textContent = text; msg.classList.toggle("is-bad", !!bad); }

  form.addEventListener("input", function (e) {
    var f = e.target.closest(".kb-f");
    if (f && e.target.checkValidity()) f.classList.remove("is-bad");
  });
  form.addEventListener("change", function (e) {
    var f = e.target.closest(".kb-f");
    if (f && e.target.checkValidity()) f.classList.remove("is-bad");
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var first = null;
    [].forEach.call(form.elements, function (el) {
      if (!el.name) return;
      var ok = el.checkValidity();
      el.closest(".kb-f").classList.toggle("is-bad", !ok);
      if (!ok && !first) first = el;
    });
    if (first) { say("Please fill in every field.", true); first.focus(); return; }

    var endpoint = form.getAttribute("data-endpoint");
    if (!endpoint) { say("Booking isn’t connected yet, so nothing was sent.", true); return; }

    btn.disabled = true; say("Sending…");
    fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        say("Thanks. We’ll email you to pick a time.");
      })
      .catch(function () { say("That didn’t go through. Please try again.", true); })
      .then(function () { btn.disabled = false; });
  });
})();
