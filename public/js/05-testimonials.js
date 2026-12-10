/* =====================================================================
   KIVI MEDIA — Section 6 · Testimonials · “Architectural Crossflow”
   Scoped to #km-t6. Uses the GSAP + ScrollTrigger already loaded by the hero block.

   The cards are the four original square testimonial graphics, animated only as whole images.
   One scrubbed timeline (scrub 1.2) runs from the moment the section's top enters the viewport
   to the end of its pin. The section overlaps Section 5's last screen in the same cinematic black
   (soft-faded top edge), so it reads as one continuous black space while Section 5's words leave.
     0–17%   continuous black; Section 5's words leave, then the masked “Built on trust.”
     15–25%  01 Wayne Moulton     bottom → centre      25–33% read
     33–44%  02 Kali Ann Moulton  left → centre        44–58% read (longer quote)
     58–69%  03 Matan Rosenberg   right → centre       69–77% read
     77–89%  04 Kyle Groves       left → centre (same move as Kali)      89–100% final stack + read
   Earlier cards recede into an architectural stack (94% / 88% / 82%, lifted, slightly dimmed).
   Static layout for reduced motion, missing libraries, or a viewport too short to pin comfortably.
===================================================================== */
(function () {
  "use strict";
  var root = document.getElementById("km-t6");
  if (!root) return;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;   // static layout stays

  var q = function (s, el) { return (el || root).querySelector(s); };
  var qa = function (s, el) { return [].slice.call((el || root).querySelectorAll(s)); };

  function ready() {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var libs = window.gsap && window.ScrollTrigger, prev = document.getElementById("km-brand");
        var prevPinned = libs && prev && ScrollTrigger.getAll().some(function (st) { return st.trigger === prev && st.pin; });
        if (libs && (!prev || prevPinned || Date.now() - t0 > 10000)) return res();
        if (!libs && Date.now() - t0 > 10000) return rej();
        setTimeout(poll, 120);
      })();
    });
  }
  ready().then(function () { return document.fonts && document.fonts.ready ? document.fonts.ready : 0; })
         .then(init).catch(function () { /* libraries missing: static layout stays */ });

  function init() {
    var stage = q(".k6-stage"), deck = q(".k6-deck"), cards = qa(".k6-card");
    var brand = document.getElementById("km-brand"), brandStage = brand && brand.querySelector(".kb-stage");
    var pinST = null, tl = null, lastW = 0, live = false;

    function overlap() {        // sit over Section 5's last screen, black on black (only when Section 5 is pinned)
      var on = live && brand && brand.classList.contains("kb--live") && brandStage;
      root.style.marginTop = on ? (-brandStage.offsetHeight) + "px" : "";
      root.classList.toggle("k6--overlap", !!on);
    }
    ScrollTrigger.addEventListener("refreshInit", overlap);

    function kill() {
      if (tl) { if (tl.scrollTrigger) tl.scrollTrigger.kill(); tl.kill(); tl = null; }
      if (pinST) { pinST.kill(true); pinST = null; }
      gsap.set(qa(".k6-card, .k6-ti, .k6-shade, .k6-bar i"), { clearProps: "all" });
    }

    function toStatic() {
      kill(); live = false; overlap(); root.setAttribute("data-k6-extra", 0);
      root.classList.add("k6--static"); root.classList.remove("k6--live");
      ScrollTrigger.refresh();
    }

    function build() {
      kill();
      root.classList.remove("k6--static"); root.classList.add("k6--live"); live = true;
      lastW = innerWidth;
      var phone = innerWidth < 900;

      // natural scrolling instead when the pinned composition cannot fit comfortably
      if (innerHeight < 500 || deck.clientHeight < 300) return toStatic();

      // square cards: as large as the space under the headline allows, never wider than the screen
      var side = Math.floor(Math.min(deck.clientHeight, innerWidth * (phone ? .94 : .88)));
      deck.style.setProperty("--side", side + "px");
      overlap();

      var PIN = phone ? 5 : 5.4;                                    // pinned distance in screens (≈ 500–540vh)
      // when the final CTA follows, keep the final card pinned under it for the CTA's takeover
      // (length set on the CTA block: data-hold / data-hold-phone). The testimonial animation itself is unchanged.
      var cta = document.getElementById("km-cta");
      var EXTRA = cta && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)
        ? parseFloat(cta.getAttribute(phone ? "data-hold-phone" : "data-hold")) || 0 : 0;
      root.setAttribute("data-k6-extra", EXTRA);
      var W = side, H = side, TILT = phone ? .5 : 1, LIFT = phone ? 10 : 16;
      var cur = q(".k6-cur"), bar = q(".k6-bar i"), lastIdx = -1;
      var P = cards.map(function () { return { e: 0 }; });
      var WIN = [[.15, .25], [.33, .44], [.58, .69], [.77, .89]];

      function render() {
        for (var i = 0; i < cards.length; i++) {
          var e = P[i].e, d = 0, from = cards[i].getAttribute("data-from");
          for (var j = i + 1; j < cards.length; j++) d += P[j].e;
          var tx = 0, ty = 0, rx = 0, ry = 0, s0 = 1, k = 1 - e;
          if (from === "bottom") { ty = k * 1.25 * H; rx = 10 * k * TILT; s0 = 1 - .05 * k; }
          else if (from === "left") { tx = -k * 1.25 * W; ry = 8 * k * TILT; }
          else { tx = k * 1.25 * W; ry = -8 * k * TILT; }
          var s = 1 - .06 * d, up = -((1 - s) * H / 2 + d * LIFT);
          rx += d * 1.2 * TILT;                                         // background cards lean back slightly
          var c = cards[i];
          c.style.visibility = e > .001 ? "visible" : "hidden";
          c.style.zIndex = String(i + 1);
          c.style.transform = "translate3d(" + tx.toFixed(1) + "px," + (ty + up).toFixed(1) + "px,0) rotateX(" + rx.toFixed(3) + "deg) rotateY(" + ry.toFixed(3) + "deg) scale(" + (s * s0).toFixed(4) + ")";
          q(".k6-shade", c).style.opacity = Math.min(.36, d * .12).toFixed(3);
        }
        var idx = 0; for (var n = 0; n < P.length; n++) if (P[n].e > .5) idx = n;
        if (idx !== lastIdx) { lastIdx = idx; cur.textContent = "0" + (idx + 1); }
        bar.style.transform = "scaleX(" + Math.min(1, Math.max(0, (tl.time() - .15) / .74)).toFixed(4) + ")";
      }

      tl = gsap.timeline({ defaults: { ease: "none" }, onUpdate: render });
      tl.set({}, {}, 1);                                              // timeline length = 1 (positions are fractions of the scroll)

      // continuous black → masked headline
      // (starts once Section 5's personality words have left the shared black space)
      gsap.set(qa(".k6-ti"), { yPercent: 112 });                   // hidden under its mask until the reveal
      tl.fromTo(qa(".k6-ti"), { yPercent: 112 }, { yPercent: 0, duration: .05, stagger: .012, ease: "power3.out", immediateRender: false }, .115);

      // each whole testimonial graphic enters with a magnetic settle; nothing inside the images is animated
      cards.forEach(function (c, i) { tl.to(P[i], { e: 1, duration: WIN[i][1] - WIN[i][0], ease: "power3.out" }, WIN[i][0]); });

      pinST = ScrollTrigger.create({
        trigger: root, start: "top top", end: function () { return "+=" + (PIN + EXTRA) * innerHeight; },
        pin: stage, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true, refreshPriority: -1
      });
      ScrollTrigger.create({
        animation: tl, trigger: root, start: "top bottom", end: function () { return "+=" + (1 + PIN) * innerHeight; },
        scrub: 1.2, refreshPriority: -2
      });
      render();
      ScrollTrigger.sort();                                          // refresh after the earlier sections' pins (priority -1 / -2)
      ScrollTrigger.refresh();
    }

    build();
    var rT;
    addEventListener("resize", function () {
      if (Math.abs(innerWidth - lastW) < 2) return;                 // ignore mobile toolbar height changes
      clearTimeout(rT); rT = setTimeout(build, 260);
    });
  }
})();
