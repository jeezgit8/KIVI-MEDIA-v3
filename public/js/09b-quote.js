/* In their words (#km-say): one member quote lights up word by word as you scroll, a short line rises,
   then the crew photo is painted across the screen in broad strokes (midnight → lime duotone) and
   blooms into its real colours. The last frame is the plain <img>, so the photo ends untouched. */
(function () {
  "use strict";
  var root = document.getElementById("km-say");
  if (!root || root.__ks) return;
  root.__ks = true;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; // static layout stays

  // Wait for GSAP and for the Results pin, so ScrollTrigger measures in page order.
  function ready() {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var libs = window.gsap && window.ScrollTrigger, prev = document.getElementById("km-res");
        var prevDone = libs && prev && (prev.classList.contains("kr--static") ||
          ScrollTrigger.getAll().some(function (st) { return st.trigger === prev && st.pin; }));
        if (libs && (!prev || prevDone || Date.now() - t0 > 10000)) return res();
        if (!libs && Date.now() - t0 > 10000) return rej();
        setTimeout(poll, 120);
      })();
    });
  }
  ready().then(init).catch(function () { /* libraries missing: static layout stays */ });

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { t = clamp(t); return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function init() {
    gsap.registerPlugin(ScrollTrigger);
    var q = function (s) { return root.querySelector(s); };
    var stage = q(".ks-stage"), quote = q(".ks-quote"), para = q(".ks-quote p"), who = q(".ks-who");
    var lead = q(".ks-lead"), lis = root.querySelectorAll(".ks-li"), paint = q(".ks-paint"), art = q(".ks-art"), cv = q(".ks-canvas");
    if (!stage || !para || !cv.getContext) return;
    var ctx = cv.getContext("2d");

    /* words → spans (keeps the <em>) */
    (function wrap(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (tok) {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
            var s = document.createElement("span"); s.className = "ks-w"; s.textContent = tok; frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    })(para);
    var words = [].slice.call(para.querySelectorAll(".ks-w"));
    root.classList.add("ks--live");

    /* ---- the painting ---- */
    var mobile = innerWidth < 761, W = 0, H = 0, duo = null, strokes = [];
    var op = (art.style.getPropertyValue("--op") || "50% 50%").split(/\s+/).map(function (v) { return parseFloat(v) / 100; });

    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.round(stage.clientWidth * dpr); H = Math.round(stage.clientHeight * dpr);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      buildStrokes(); buildDuo();
    }
    // the photo, cover-fitted exactly like the <img> (object-position = --op), mapped to a midnight → lime duotone
    function buildDuo() {
      if (!art.naturalWidth || !W) { duo = null; return; }
      duo = duo || document.createElement("canvas");
      duo.width = W; duo.height = H;
      var d = duo.getContext("2d"), nw = art.naturalWidth, nh = art.naturalHeight;
      var k = Math.max(W / nw, H / nh), dw = nw * k, dh = nh * k;
      d.drawImage(art, (W - dw) * op[0], (H - dh) * op[1], dw, dh);
      try {
        var id = d.getImageData(0, 0, W, H), a = id.data;
        for (var i = 0; i < a.length; i += 4) {
          var L = Math.pow((.2126 * a[i] + .7152 * a[i + 1] + .0722 * a[i + 2]) / 255, 1.2);
          a[i] = 7 + 183 * L; a[i + 1] = 8 + 238 * L; a[i + 2] = 12 + 46 * L;
        }
        d.putImageData(id, 0, 0);
      } catch (e) { /* pixels unreadable: paint with the photo as it is */ }
    }
    // horizontal brush bands, painted middle-out, alternating direction, ragged edges and a jagged leading edge
    function buildStrokes() {
      var r = rng(11), n = mobile ? 8 : 9, hb = (H * 1.08 / (n - 1)) * 1.6, list = [];
      for (var i = 0; i < n; i++) list.push({ y: -.04 * H + i * (H * 1.08) / (n - 1) });
      list.sort(function (a, b) { return Math.abs(a.y - .6 * H) - Math.abs(b.y - .6 * H); });
      var S = Math.max(24, Math.round(W / 48)), cols = Math.ceil(W * 1.1 / S) + 2, dur = .36;
      strokes = list.map(function (s, k) {
        var p1 = r() * 6, p2 = r() * 6, top = [], bot = [], cap = [], streaks = [];
        for (var j = 0; j < cols; j++) {
          top.push(hb * (.05 * Math.sin(j * .33 + p1) + .03 * Math.sin(j * 1.27 + p2) + .03 * (r() - .5)));
          bot.push(hb * (.05 * Math.sin(j * .29 + p2) + .03 * Math.sin(j * 1.41 + p1) + .03 * (r() - .5)));
        }
        for (var c = 0; c <= 12; c++) cap.push((r() - .3) * W * .016);
        for (var t = 0; t < 6; t++) streaks.push({ o: (r() < .5 ? -1 : 1) * hb * (.5 + r() * .09), h: (1 + r() * 3) * (H / 900), l: .55 + r() * .45 });
        return { y: s.y, h: hb * (.94 + r() * .14), sl: (r() - .5) * H * .05, dir: k % 2 ? -1 : 1,
          t0: k * (1 - dur) / (n - 1), dur: dur, S: S, top: top, bot: bot, cap: cap, streaks: streaks };
      });
    }
    function drawStroke(s, q) {
      if (q <= 0) return;
      var x0 = -.05 * W, xe = x0 + 1.1 * W * q, S = s.S;
      var X = function (x) { return s.dir > 0 ? x : W - x; };
      var Y = function (x) { return s.y + s.sl * (x / W - .5); };
      ctx.beginPath();
      ctx.moveTo(X(x0), Y(x0) - s.h / 2 + s.top[0]);
      for (var j = 1; x0 + j * S < xe; j++) ctx.lineTo(X(x0 + j * S), Y(x0 + j * S) - s.h / 2 + s.top[j]);
      for (var c = 0; c <= 12; c++) ctx.lineTo(X(xe + s.cap[c]), Y(xe) - s.h / 2 + s.h * c / 12);
      for (j = Math.floor((xe - x0) / S); j >= 0; j--) ctx.lineTo(X(x0 + j * S), Y(x0 + j * S) + s.h / 2 + s.bot[j]);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = .55;                                     // dry-brush hairs along the edges
      s.streaks.forEach(function (st) {
        var xs = xe * st.l, a = X(x0), b = X(x0 + (xs - x0));
        ctx.fillRect(Math.min(a, b), Y(xs * .5) + st.o, Math.abs(b - a), st.h);
      });
      ctx.globalAlpha = 1;
    }

    var P = { p: 0, c: 0 };
    function draw() {
      var on = P.p > 0;
      paint.style.visibility = on ? "visible" : "hidden";
      art.style.opacity = P.p >= 1 ? "1" : "0";                   // the real photo waits underneath the finished painting
      cv.style.opacity = (1 - P.c).toFixed(3);                    // and the duotone lifts off it
      if (!on || !W) return;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      if (P.c >= 1) return;                                       // the real photo is fully up
      if (P.p >= 1) { if (duo) ctx.drawImage(duo, 0, 0); return; }
      ctx.fillStyle = "#000";
      strokes.forEach(function (s) { drawStroke(s, ease((P.p - s.t0) / s.dur)); });
      ctx.globalCompositeOperation = "source-in";
      if (duo) ctx.drawImage(duo, 0, 0); else { ctx.fillStyle = "#1c2410"; ctx.fillRect(0, 0, W, H); }
      ctx.globalCompositeOperation = "source-over";
    }
    if (!art.complete) art.addEventListener("load", function () { buildDuo(); draw(); });

    /* ---- the scrubbed timeline (units ≈ viewport heights) ---- */
    var tl = gsap.timeline({ defaults: { ease: "none" } });
    var FILL = 1.5;
    tl.to(words, { opacity: 1, duration: .3, stagger: (FILL - .3) / Math.max(1, words.length - 1) }, .05)
      .fromTo(who, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .3, ease: "power2.out" }, 1.25)
      .to(quote, { autoAlpha: 0, y: function () { return -innerHeight * .07; }, duration: .4, ease: "power2.in" }, 1.95)
      .fromTo(lis, { yPercent: 110 }, { yPercent: 0, duration: .45, stagger: .12, ease: "power3.out" }, 2.2)
      .to(P, { p: 1, duration: 1.6 }, 2.5)
      .to(lead, { autoAlpha: 0, duration: .35 }, 3.3)
      .to(P, { c: 1, duration: .45, ease: "power1.inOut" }, 4.05)
      .to({}, { duration: .35 }, 4.5);
    tl.eventCallback("onUpdate", draw);

    ScrollTrigger.create({
      trigger: root, start: "top top",
      end: function () { return "+=" + Math.round(tl.duration() * (mobile ? .8 : .9) * innerHeight); },
      pin: stage, pinSpacing: true, scrub: .8, anticipatePin: 1, invalidateOnRefresh: true,
      animation: tl,
      onRefresh: function () { mobile = innerWidth < 761; size(); draw(); }
    });
    size(); draw();

    (window.kmSort ? kmSort() : ScrollTrigger.sort()); ScrollTrigger.refresh();
  }
})();
