/* Results: vertical scroll slides the cards sideways. */
(function () {
  "use strict";
  var root = document.getElementById("km-res");
  if (!root || root.__kr) return;
  root.__kr = true;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; // static grid stays

  function ready() {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var libs = window.gsap && window.ScrollTrigger, prev = document.getElementById("km-hiw");
        var prevPinned = libs && prev && (prev.classList.contains("kw--static") ||
          ScrollTrigger.getAll().some(function (st) { return st.trigger === prev && st.pin; }));
        if (libs && (!prev || prevPinned || Date.now() - t0 > 12000)) return res();
        if (!libs && Date.now() - t0 > 12000) return rej();
        setTimeout(poll, 120);
      })();
    });
  }
  ready().then(init).catch(function () { /* libraries missing: static grid stays */ });

  function init() {
    gsap.registerPlugin(ScrollTrigger);
    var stage = root.querySelector(".kr-stage");
    var track = root.querySelector(".kr-track");
    var cards = [].slice.call(root.querySelectorAll(".kr-card"));
    var uiN = root.querySelector(".kr-ui-n b");
    var uiBar = root.querySelector(".kr-ui-bar i");
    if (!stage || !track || !cards.length) return;

    root.classList.remove("kr--static");

    /* quotes → masked words, hidden until their card arrives */
    var quotes = cards.map(function (c) {
      var q = c.querySelector(".kr-quote blockquote p, .kr-end-t");
      if (!q || q.querySelector("em")) return q ? { el: q, words: [q] } : null;
      q.setAttribute("aria-label", q.textContent.trim());
      q.innerHTML = q.textContent.trim().split(/\s+/).map(function (w) {
        return '<span class="kr-w" aria-hidden="true"><span class="kr-wi">' + w + "</span></span>";
      }).join(" ");
      return { el: q, words: q.querySelectorAll(".kr-wi") };
    });
    quotes.forEach(function (q) { if (q) gsap.set(q.words, { yPercent: 110 }); });
    var shown = cards.map(function () { return false; });

    function distance() {
      var padR = parseFloat(getComputedStyle(stage).paddingRight) || 0;
      return Math.max(0, track.scrollWidth - (stage.clientWidth - (parseFloat(getComputedStyle(stage).paddingLeft) || 0) - padR));
    }

    var tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    tl.fromTo(track, { x: 0 }, { x: function () { return -distance(); }, duration: 1 }, 0);

    var trig = ScrollTrigger.create({
      trigger: root, start: "top top",
      end: function () { return "+=" + Math.max(innerHeight, distance()); },
      pin: stage, pinSpacing: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
      animation: tl
    });

    /* focus, lean and arrivals: read the real card positions every frame while visible */
    var visible = false, skew = 0;
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { rootMargin: "60px 0px" }).observe(root);
    gsap.ticker.add(function () {
      if (!visible) return;
      var vw = innerWidth, mid = vw / 2;
      var vel = trig.isActive ? trig.getVelocity() : 0;
      skew += (Math.max(-6, Math.min(6, -vel / 260)) - skew) * .12;
      var nearest = 0, best = 1e9;
      cards.forEach(function (c, i) {
        var r = c.getBoundingClientRect(), cx = r.left + r.width / 2, d = Math.abs(cx - mid) / vw;
        if (Math.abs(cx - mid) < best) { best = Math.abs(cx - mid); nearest = i; }
        var f = Math.max(0, 1 - d * 1.15);
        c.style.transform = "skewX(" + skew.toFixed(2) + "deg) scale(" + (.94 + .06 * f).toFixed(3) + ")";
        c.style.setProperty("--dim", (.55 * (1 - Math.min(1, f * 1.4))).toFixed(3));
        if (!shown[i] && r.left < vw * .86) {
          shown[i] = true;
          var q = quotes[i];
          if (q) gsap.to(q.words, { yPercent: 0, duration: .9, ease: "expo.out", stagger: .03 });
        }
      });
      // the first cards are already in view at the start: count from the left edge until the track moves
      if (trig.progress < .02) nearest = 0;
      if (trig.progress > .98) nearest = cards.length - 1;
      if (uiN) uiN.textContent = ("0" + (nearest + 1)).slice(-2);
      if (uiBar) uiBar.style.transform = "scaleX(" + trig.progress.toFixed(3) + ")";
    });

    (window.kmSort ? kmSort() : ScrollTrigger.sort()); ScrollTrigger.refresh();
  }
})();
