/* =====================================================================
   KIVI MEDIA — header entrance (scoped to #km-header)
   The logo rises through a vertical mask with a soft fade; the links follow with a small stagger.
   Waits for the preloader's shutters if the preloader is playing. Reduced motion / no JS: static.
===================================================================== */
(function () {
  "use strict";
  var root = document.getElementById("km-header");
  if (!root || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
  var logo = root.querySelector(".kh-logo-i"), links = [].slice.call(root.querySelectorAll(".kh-nav a, .kh-book"));
  var t0 = Date.now();
  (function wait() {
    if (!window.gsap) { if (Date.now() - t0 < 12000) return setTimeout(wait, 80); return; }
    var pre = document.getElementById("km-pre");
    var lifting = !pre || pre.hidden || pre.classList.contains("kmp--lift");
    if (!lifting && Date.now() - t0 < 12000) {           // hide now, play when the shutters open
      gsap.set(logo, { yPercent: 110, opacity: 0 }); gsap.set(links, { y: 10, opacity: 0 });
      return setTimeout(wait, 80);
    }
    root.classList.remove("kh--static");
    gsap.timeline({ delay: pre && !pre.hidden ? .25 : .05 })
      .fromTo(logo, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: "expo.out" }, 0)
      .fromTo(links, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: "power3.out", stagger: .06 }, .15);
  })();
})();
