/* =====================================================================
   KIVI MEDIA — Section 3 + Section 4 choreography (GSAP + ScrollTrigger)
   One pinned stage, one scrubbed timeline:
   intro → ink panel wipe + card grows → 4 approach steps → circle reveal
   → Section 4: circular entrance, then a curved circular-thumbnail carousel that drives the
     full-screen crossfades, copy and counter for 5 services → frame settles into the next section.
   Reuses the GSAP that the Hero block loads; loads it only if it is missing.
===================================================================== */
(function () {
  "use strict";
  var root = document.getElementById("km-s34");
  if (!root || root.__k34) return;
  root.__k34 = true;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; // static layout stays

  var LIBS = {
    gsap: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js",
    st: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"
  };
  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.async = false; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  // Wait for the hero block (it loads GSAP and creates its pin first), then build ours after it.
  function ready() {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var hero = document.getElementById("km-cine");
        var libs = window.gsap && window.ScrollTrigger;
        var heroPinned = libs && hero && ScrollTrigger.getAll().some(function (st) { return st.trigger === hero; });
        var heroSettled = !hero || heroPinned || Date.now() - t0 > 9000;
        if (libs && heroSettled) return res();
        if (!libs && Date.now() - t0 > 9500) {
          return (window.gsap ? Promise.resolve() : load(LIBS.gsap))
            .then(function () { return window.ScrollTrigger ? 0 : load(LIBS.st); })
            .then(res, rej);
        }
        setTimeout(poll, 100);
      })();
    });
  }
  ready().then(init).catch(function () { /* libraries blocked: static layout stays */ });

  function init() {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.remove("k34--static");
    root.classList.add("k34--live");

    var q = function (s, el) { return (el || root).querySelector(s); };
    var qa = function (s, el) { return [].slice.call((el || root).querySelectorAll(s)); };
    var stage = q(".k34-stage"), s3 = q(".k34-s3"), panel = q(".k34-panel"), top3 = q(".k34-top"),
        statement = q(".k34-statement"), note = q(".k34-note"), card = q(".k34-card"),
        steps = qa(".k34-step"), caps = qa(".k34-cap"), ticks = qa(".k34-ticks i"), tickBox = q(".k34-ticks"),
        reveal = q(".k34-reveal"), head4 = q(".k34-s4-head"), slides = qa(".k34-slide"),
        car = q(".k34-car"), countCur = q(".k34-count-cur"), bar = q(".k34-bar i");

    // Without the Approach block (structure doc: Solutions follows Section 2 directly) the stage opens straight on
    // Solutions, through a gold iris that continues the hero's dive into the sphere.
    var hasS3 = !!(s3 && statement && card);
    var heroEl = document.getElementById("km-cine");
    function overlap() {          // sit over the hero's last screen, so our pin starts the instant the hero's pin ends
      var on = !hasS3 && heroEl && !heroEl.classList.contains("kmc--static") && ScrollTrigger.getAll().some(function (st) { return st.trigger === heroEl && st.pin; });
      root.style.marginTop = on ? (-innerHeight) + "px" : "";
      root.classList.toggle("k34--overlap", !!on);
    }
    if (!hasS3) { root.classList.add("k34--iris"); ScrollTrigger.addEventListener("refreshInit", overlap); overlap(); }

    /* ---- split the statement into masked words ---- */
    if (hasS3) (function split(p) {
      p.setAttribute("aria-label", p.textContent.replace(/\s+/g, " ").trim());
      var out = "";
      [].forEach.call(p.childNodes, function (n) {
        var txt = n.textContent, isEm = n.nodeType === 1 && n.tagName === "EM";
        txt.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { out += " "; return; }
          var inner = isEm ? "<em>" + w + "</em>" : w;
          out += '<span class="k34-w" aria-hidden="true"><span class="k34-wi">' + inner + "</span></span>";
        });
      });
      p.innerHTML = out;
    })(statement);
    var words = hasS3 ? qa(".k34-wi", statement) : [];

    /* ---- Section 4 carousel: one circular thumbnail per service, built from the slides (same photo, order, names) ---- */
    var thumbs = slides.map(function (sl, j) {
      var im = q(".k34-slide-img", sl), title = q(".k34-slide-title", sl).textContent.replace(/\s+/g, " ").trim();
      var b = document.createElement("button");
      b.type = "button"; b.className = "k34-th"; b.setAttribute("aria-label", "Show service " + (j + 1) + ": " + title);
      b.innerHTML = '<span class="k34-th-hov"><span class="k34-th-in"><img alt="" decoding="async"></span></span><span class="k34-th-name" aria-hidden="true"></span>';
      var ti = b.querySelector("img"); ti.src = im.currentSrc || im.src; ti.style.setProperty("--op", im.style.getPropertyValue("--op") || "50% 50%");
      b.querySelector(".k34-th-name").textContent = title;
      car.appendChild(b);
      return b;
    });
    // preload / pre-decode every service photo so the crossfades never flash
    slides.forEach(function (sl) { var im = q(".k34-slide-img", sl); im.loading = "eager"; if (im.decode) im.decode().catch(function () {}); });
    var goTo = function () {};                                       // set per breakpoint below
    thumbs.forEach(function (b, j) { b.addEventListener("click", function () { goTo(j); }); });

    /* ---- entrance: Section 3 slides over Section 2, copy rises in ---- */
    if (hasS3) gsap.from(words, {
      yPercent: 115, duration: 1.1, ease: "power3.out", stagger: .028,
      scrollTrigger: { trigger: root, start: "top 72%", toggleActions: "play none none reverse" }
    });
    if (hasS3) gsap.from([q(".k34-card-in"), top3], {
      y: 50, autoAlpha: 0, duration: 1.1, ease: "power3.out", stagger: .08,
      scrollTrigger: { trigger: root, start: "top 72%", toggleActions: "play none none reverse" }
    });

    /* ---- the pinned master timeline, rebuilt per breakpoint ---- */
    var mm = gsap.matchMedia();
    mm.add({ phone: "(max-width: 767px)", wide: "(min-width: 768px)" }, function (ctx) {
      var phone = ctx.conditions.phone;
      var FROM = phone ? { left: "6%", top: "20.5%", width: "88%", height: "30%" } : { left: "4%", top: "24%", width: "38%", height: "46%" };
      var TO = { left: "0%", top: "0%", width: "100%", height: "100%" };   // full-bleed: 100vw × 100svh, no frame, no corners
      if (hasS3) gsap.set(card, FROM);
      var img = function (k) { return q(".k34-shot img", steps[k]); };
      var parts = function (k) { return caps[k].children; };

      var tl = gsap.timeline({ defaults: { ease: "none" } });
      var t = 0, marks = [];
      var C = { a: 0, copy0: 0, intro: 0, out: 0, ex: 0, rec: 0, circ: 0, ir: 0 };
      if (hasS3) {

      // A · hold the intro, square off the sheet's top corners as it locks
      tl.to(stage, { borderRadius: 0, duration: .35 }, 0);
      t = .55;

      // B · ink panel wipes in from the left, statement leaves, Listen grows to full screen
      tl.to(panel, { scaleX: 1, duration: 1.4, ease: "power2.inOut" }, t)
        .to([statement, note], { autoAlpha: 0, y: -40, duration: .7, ease: "power1.in" }, t)
        .to(top3, { color: "#eef0f4", duration: .4 }, t + .55)
        .to(q(".k34-title"), { scale: phone ? .6 : .5, duration: 1.3, ease: "power2.inOut" }, t + .2)   // big on the ivory intro, settles to a label over the photos
        .fromTo(card, { borderRadius: 14 }, Object.assign({ borderRadius: 0, duration: 1.5, ease: "power2.inOut" }, TO), t + .15)
        .to(tickBox, { autoAlpha: 1, duration: .4 }, t + 1.3);
      t += 1.65;

      // C · four full-screen stages, equal length: crossfade, slow 1 → 1.05 zoom, copy rises in
      var STEP = 1.5, X = .8;                       // X = crossfade length
      for (var k = 0; k < steps.length; k++) {
        var s0 = t + k * STEP;                       // stage k is fully on screen from s0 to s0 + STEP
        if (k === 0) tl.fromTo(img(0), { scale: 1 }, { scale: 1.05, duration: STEP + X }, s0 - .6);
        else {
          tl.to(parts(k - 1), { autoAlpha: 0, y: -24, duration: .4, stagger: .04, ease: "power2.in" }, s0 - X)
            .set(steps[k], { visibility: "visible" }, s0 - X)
            .fromTo(q(".k34-shot", steps[k]), { opacity: 0 }, { opacity: 1, duration: X, ease: "power1.inOut" }, s0 - X)
            .fromTo(img(k), { scale: 1 }, { scale: 1.05, duration: STEP + X }, s0 - X)
            .set(steps[k - 1], { visibility: "hidden" }, s0);
        }
        tl.fromTo(parts(k), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .6, stagger: .09, ease: "power3.out" }, k === 0 ? s0 - .5 : s0 - X + .4)
          .fromTo(ticks[k], { scaleX: 0 }, { scaleX: 1, duration: STEP }, s0);
      }
      t += steps.length * STEP;
      }

      // D · circular entrance into Section 4 (a true clip-path mask from the viewport centre; Section 3 stays visible behind it)
      //     Without Section 3 this is the iris: a gold ring opens from the centre of the darkness the hero dived into.
      var R0 = hasS3 ? t + .1 : -.1, IR = hasS3 ? 1.45 : 1.4;
      if (hasS3) tl.to([parts(caps.length - 1), tickBox], { autoAlpha: 0, duration: .3 }, R0)
        .to(card, { scale: .94, duration: 1.35, ease: "power2.in" }, R0 + .1)
        .set(s3, { autoAlpha: 0 }, R0 + 1.6);
      tl.to(C, { ir: 1, duration: IR, ease: "power2.inOut" }, R0 + .1)
        .fromTo(q(".k34-slide-img", slides[0]), { scale: hasS3 ? 1.1 : 1.22 }, { scale: 1, duration: IR + .25, ease: "power2.out" }, R0 + .1)
        .fromTo(head4, { autoAlpha: 0, y: -16 }, { autoAlpha: 1, y: 0, duration: .5, ease: "power2.out" }, R0 + 1.2);
      var S0 = R0 + 1.2;

      // E · the carousel: C.a is the active position (0 → 4). Everything below is derived from it, so it all moves as one.
      var TR = 1.1, HOLD = 1.5, centres = [];
      tl.to(C, { copy0: 1, duration: .55, ease: "power2.out" }, R0 + 1.1)            // first title arrives as the circle nears full screen
        .to(C, { intro: 1, duration: .9, ease: "power2.out" }, R0 + 1.65);          // thumbnails glide in once the photo is established
      t = R0 + 1.65 + .9;
      centres.push(t);
      t += HOLD;                                                                       // reading interval
      for (var j = 1; j < slides.length; j++) {
        tl.to(C, { a: j, duration: TR, ease: "power2.inOut" }, t);
        t += TR; centres.push(t); t += HOLD;
      }
      var Send = t;

      // F · “The Cinematic Identity Portal” (Section 4 → 5). The last service has just held for HOLD (reading time), then:
      //   masked typography exit → circles drift up and shrink → photo recedes into 3D space (perspective 1200px, ≤ 7°)
      //   → rounded rectangle contracts into a centred circular portal sized to Section 5's sphere. Section 5 takes over from there.
      tl.to(C, { ex: 1, duration: .75, ease: "none" }, t)
        .to(C, { out: 1, duration: .6, ease: "none" }, t + .05)
        .to(head4, { autoAlpha: 0, duration: .55, ease: "power1.inOut" }, t + .1)
        .to(C, { rec: 1, duration: .95, ease: "power2.inOut" }, t + .55)
        .to(C, { circ: 1, duration: 1.05, ease: "power2.inOut" }, t + 1.3);
      t += 2.45;

      // G · the portal holds still while Industries pins over it and opens out of it (07-industries.js).
      //     TAILH is that overlap in viewport heights; Industries reads it to place itself.
      var TAILH = phone ? .9 : 1, TAIL = TAILH / (phone ? .46 : .5);
      tl.to({}, { duration: TAIL }, t);
      t += TAIL;
      window.kmPortal = { tail: TAILH, stage: stage, d: function () { return portalD(innerWidth, innerHeight); } };

      /* the invisible curve: x = ±Dx·d(1.15−.15d), y = Y0 + K·d^1.6  (d = distance from centre in slots) */
      var GEO = phone ? { Y0: .28, Dx: .34, K: .085 } : { Y0: .33, Dx: .27, K: .115 };
      var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
      var map01 = function (v, a, b) { return clamp((v - a) / (b - a)); };
      var E3 = function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
      // the portal's final diameter = Section 5's sphere at 85% of its size (it then moves forward to 100%), same camera maths as #km-brand
      var portalD = function (W, H) { var ph = W / H < .8, d = ph ? 15.5 : 12, r = 1.7 * (ph ? .82 : 1) * .85; return Math.tan(Math.asin(r / d)) / Math.tan(21 * Math.PI / 180) * H; };
      var dim = q(".k34-dim") || (function () { var e = document.createElement("div"); e.className = "k34-dim"; e.setAttribute("aria-hidden", "true"); reveal.insertBefore(e, car); return e; })();
      var iris = !hasS3 && (q(".k34-iris") || (function () { var e = document.createElement("div"); e.className = "k34-iris"; e.setAttribute("aria-hidden", "true"); stage.appendChild(e); return e; })());
      var ring = q(".k34-ring") || (function () { var e = document.createElement("div"); e.className = "k34-ring"; e.setAttribute("aria-hidden", "true"); stage.appendChild(e); return e; })();
      var shades = qa(".k34-slide-shade");
      // where the photo's focal point (data-focus, else its object-position) sits on screen → shift that brings it to the centre
      var focusShift = function (img, W, H) {
        var nw = img.naturalWidth, nh = img.naturalHeight; if (!nw || !nh) return [0, 0];
        var op = (img.style.getPropertyValue("--op") || "50% 50%").split(/\s+/).map(parseFloat), fo = (img.getAttribute("data-focus") || "").split(/\s+/).map(parseFloat);
        if (!(fo[0] >= 0)) fo = op;
        var k = Math.max(W / nw, H / nh), dw = nw * k, dh = nh * k, x0 = (W - dw) * op[0] / 100, y0 = (H - dh) * op[1] / 100;
        return [W / 2 - (x0 + dw * fo[0] / 100), H / 2 - (y0 + dh * fo[1] / 100)];
      };
      var lastImg = q(".k34-slide-img", slides[slides.length - 1]);
      var sc = function (d) { return d <= 1 ? 1 - .3 * d : d <= 2 ? .7 - .3 * (d - 1) : Math.max(.2, .4 - .14 * (d - 2)); };
      var lastIdx = -1, pad = function (n) { return (n < 10 ? "0" : "") + n; };
      function render() {
        var W = innerWidth, H = innerHeight, a = C.a, intro = C.intro;
        thumbs.forEach(function (b, j) {
          var u = j - a + (1 - intro) * 1.6, d = Math.abs(u), sg = u < 0 ? -1 : 1;   // during the intro every thumb slides in from the lower right along the same curve
          var x = W * (.5 + sg * GEO.Dx * Math.min(d, 3) * (1.15 - .15 * Math.min(d, 3)));
          var o = E3(clamp(C.out * 1.5 - Math.max(0, d) * .18));                         // nearer circles leave first
          var y = H * (GEO.Y0 + GEO.K * Math.pow(Math.min(d, 3), 1.6)) - o * H * .09;
          var k = sc(d) * (1 - .4 * o), op = clamp((2.7 - d) / .6) * clamp(intro * 1.4 - Math.max(0, j - a) * .12) * (1 - o);
          b.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + k.toFixed(4) + ")";
          b.style.opacity = op.toFixed(3);
          b.style.zIndex = String(100 - Math.round(d * 10));
          b.style.filter = d > .05 ? "brightness(" + (1 - .14 * Math.min(d, 2)).toFixed(3) + ")" : "none";
          b.style.setProperty("--inv", (1 / Math.max(k, .2)).toFixed(3));
          b.style.visibility = op > .02 ? "visible" : "hidden";
          b.tabIndex = op > .3 ? 0 : -1;
          b.setAttribute("aria-current", Math.round(a) === j ? "true" : "false");
        });
        // full-screen photos: the incoming one fades up over the outgoing one as its thumbnail climbs to the centre
        slides.forEach(function (sl, j) {
          var o = j === 0 ? 1 : clamp(a - (j - 1));
          o = o * o * (3 - 2 * o);
          sl.style.opacity = o.toFixed(3);
          sl.style.visibility = o > 0 && a > j - 1.001 ? "visible" : "hidden";
          if (j > 0 || a > 0) {
            var fsh = j === slides.length - 1 && C.circ > 0 ? focusShift(lastImg, innerWidth, innerHeight) : null, fc = E3(C.circ);
            q(".k34-slide-img", sl).style.transform = (fsh ? "translate(" + (fsh[0] * fc).toFixed(1) + "px," + (fsh[1] * fc).toFixed(1) + "px) " : "") + "scale(" + (1.06 - .06 * o + .02 * clamp(a - j)).toFixed(4) + ")";
          }
          // copy: outgoing fades out early, incoming fades in late, both in the same anchored spot
          var cv = j === 0 ? C.copy0 : 1, c = clamp(1 - (Math.abs(a - j) - .12) / .3) * cv;
          var kids = q(".k34-slide-copy", sl).children, dy = (j - a) * 26 + (1 - cv) * 30;
          for (var m = 0; m < kids.length; m++) {
            var xo = E3(clamp(C.ex * 1.55 - (kids.length > 3 ? Math.max(0, m - 1) : m) * .2)), mk = (xo * 104).toFixed(2);
            kids[m].style.opacity = c.toFixed(3);
            kids[m].style.visibility = c > .01 && xo < 1 ? "visible" : "hidden";
            kids[m].style.transform = "translateY(" + (dy * (1 + m * .18)).toFixed(1) + "px) translateY(" + (-xo * 104).toFixed(2) + "%)";
            kids[m].style.clipPath = kids[m].style.webkitClipPath = xo > 0 ? "inset(" + mk + "% -12% -12% -12%)" : "";
          }
        });
        var idx = Math.max(0, Math.min(slides.length - 1, Math.round(a)));
        if (idx !== lastIdx) { lastIdx = idx; countCur.textContent = pad(idx + 1); }
        bar.style.transform = "scaleX(" + clamp((tl.time() - S0) / (Send - S0)).toFixed(4) + ")";

        // ---- portal: recession (scale 1 → .85, tilt back ≤ 7°, rounding) then rectangle → circle at the exact centre ----
        if (hasS3) stage.style.background = tl.time() > R0 + 1.55 ? "#07080c" : "";      // near-black behind Section 4 — no ivory exposure
        var rec = C.rec, cc = C.circ, ir = C.ir;
        // ---- the iris: a circular mask from the viewport centre, its edge traced by a thin gold ring ----
        var irR = ir * Math.hypot(W, H) * .52;
        if (iris) {
          var ia = ir <= 0 || ir >= 1 ? 0 : Math.min(1, ir * 9) * (1 - E3(map01(ir, .55, 1)));
          iris.style.opacity = ia.toFixed(3);
          iris.style.visibility = ia > .002 ? "visible" : "hidden";
          iris.style.width = iris.style.height = (irR * 2).toFixed(1) + "px";
        }
        if (rec > 0 || cc > 0) {
          var D = portalD(W, H), sc0 = 1 - .15 * rec, scl = sc0 + (1 - sc0) * cc, rot = 7 * rec * (1 - cc);
          var ix = cc * (W - D) / 2, iy = cc * (H - D) / 2, r0 = 26 * rec, rad = r0 + cc * (D / 2 - r0);
          reveal.style.transform = "perspective(1200px) rotateX(" + rot.toFixed(3) + "deg) scale(" + scl.toFixed(4) + ")";
          reveal.style.clipPath = reveal.style.webkitClipPath = "inset(" + iy.toFixed(1) + "px " + ix.toFixed(1) + "px round " + rad.toFixed(1) + "px)";
          dim.style.opacity = (.22 * rec + .33 * cc).toFixed(3);                            // the photo darkens as it recedes
          shades.forEach(function (sh) { sh.style.opacity = (1 - cc).toFixed(3); });       // text scrims are no longer needed inside the portal
          var ro = E3(map01(cc, .55, 1)) * .55;
          ring.style.opacity = ro.toFixed(3);
          ring.style.width = ring.style.height = D.toFixed(1) + "px";
        } else {
          if (reveal.style.transform) {
            reveal.style.transform = ""; dim.style.opacity = "0"; ring.style.opacity = "0";
            shades.forEach(function (sh) { sh.style.opacity = ""; });
          }
          reveal.style.clipPath = reveal.style.webkitClipPath = ir >= 1 ? "none" : "circle(" + irR.toFixed(1) + "px at 50% 50%)";
        }
      }
      tl.eventCallback("onUpdate", render);

      var trig = ScrollTrigger.create({
        trigger: root, start: "top top",
        end: function () { return "+=" + (t * (phone ? .46 : .5)) * innerHeight; },
        pin: stage, pinSpacing: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
        animation: tl,
        onToggle: function (st) { root.classList.toggle("k34--in", st.isActive || st.progress > 0); },   // hidden while it slides over the hero's last screen
        onRefresh: function (st) { root.classList.toggle("k34--in", st.progress > 0); }
      });

      render();
      addEventListener("resize", render);

      // a thumbnail click scrolls smoothly to that service's reading position (the scrub keeps every layer in sync)
      goTo = function (j) {
        var y = trig.start + (centres[j] / tl.duration()) * (trig.end - trig.start);
        window.scrollTo({ top: Math.round(y), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      };
      function toFirst(e) {
        var a = e.target.closest && e.target.closest('a[href="#solutions"], a[href="#km-s34"]');
        if (!a) return;
        e.preventDefault(); goTo(0);
      }
      document.addEventListener("click", toFirst);
      return function () { removeEventListener("resize", render); document.removeEventListener("click", toFirst); goTo = function () {}; };
    });

    // Keep ScrollTrigger in page order: if the hero finishes setting up after us, re-measure.
    function resync() { (window.kmSort ? kmSort() : ScrollTrigger.sort()); ScrollTrigger.refresh(); }
    resync();
    // Safety net: if the hero's pin appears after ours (slow connection), fix the order once it does.
    var hero = document.getElementById("km-cine"), checks = 0;
    var guard = setInterval(function () {
      var h = hero && ScrollTrigger.getAll().filter(function (st) { return st.trigger === hero && st.pin; })[0];
      var mine = ScrollTrigger.getAll().filter(function (st) { return st.trigger === root && st.pin; })[0];
      if (h && mine && mine.start < h.end) { resync(); clearInterval(guard); }
      if (++checks > 60) clearInterval(guard);
    }, 250);
    window.addEventListener("load", resync);
  }
})();
