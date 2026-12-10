/* Footer (#km-footer): KIVIMEDIA flies together on scroll, then blasts when the last letter lands.
   After that the letters lean away from the cursor, and a click sets the blast off again. */
(function () {
  var root = document.getElementById("km-footer");
  if (!root) return;
  var stage = root.querySelector(".kf-stage"), mark = root.querySelector(".kf-mark"), cv = root.querySelector(".kf-fx");
  var outers = [].slice.call(root.querySelectorAll(".kf-l")), inners = [].slice.call(root.querySelectorAll(".kf-li"));
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var INK = "#eef0f4", SIG = "#c6ff3d";

  // size the word to fill the width (measured from layout, so transforms don't matter)
  function fit() {
    mark.style.setProperty("--wm", "100px");
    var a = outers[0], b = outers[outers.length - 1];
    var w = (b.offsetLeft + b.offsetWidth - a.offsetLeft) || 1;
    mark.style.setProperty("--wm", (100 * stage.clientWidth * 0.97 / w).toFixed(2) + "px");
  }
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  if (reduced) { addEventListener("resize", fit); return; }

  function ready() {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function poll() {
        var libs = window.gsap && window.ScrollTrigger, prev = document.getElementById("km-res");
        var prevDone = libs && (!prev || ScrollTrigger.getAll().some(function (s) { return s.trigger === prev && s.pin; }));
        if (libs && (prevDone || Date.now() - t0 > 12000)) return res();
        if (Date.now() - t0 > 20000) return;
        setTimeout(poll, 120);
      })();
    });
  }

  ready().then(function () {
    gsap.registerPlugin(ScrollTrigger);
    var N = inners.length, mid = (N - 1) / 2, assembled = false, armed = true;
    function rnd(a, b) { return a + Math.random() * (b - a); }

    // ---- the fly-in, scrubbed by scroll ----
    var seeds = inners.map(function (_, i) {
      var near = i % 2 === 0;                      // alternate: some come from in front of the screen, some from deep behind
      return { x: (i - mid) * rnd(.6, 1.4), y: rnd(-1.6, -.5), r: rnd(-150, 150), rx: rnd(-90, 90), s: near ? rnd(2.2, 3.4) : rnd(.15, .4) };
    });
    var tl = gsap.timeline({
      scrollTrigger: {
        trigger: root, start: "top 80%", end: "bottom bottom", scrub: .55, invalidateOnRefresh: true,
        onUpdate: function (st) {
          assembled = st.progress > .985;
          if (assembled && armed) { armed = false; blast(); }
          if (st.progress < .8) armed = true;
        }
      }
    });
    inners.forEach(function (el, i) {
      var s = seeds[i];
      tl.fromTo(el,
        { x: function () { return s.x * el.offsetWidth * 1.6; }, y: function () { return s.y * el.offsetHeight; }, rotation: s.r, rotationX: s.rx, scale: s.s, opacity: 0 },
        { x: 0, y: 0, rotation: 0, rotationX: 0, scale: 1, opacity: 1, ease: "power4.in", duration: 1 },
        Math.abs(i - mid) * .07);
    });

    // ---- the blast: shockwave, debris, lime flash, a small kick ----
    var ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), parts = [], rings = [], flash = null, raf = 0;
    function sizeCanvas() { cv.width = root.clientWidth * dpr; cv.height = root.clientHeight * dpr; }
    sizeCanvas();

    function blast() {
      var R = root.getBoundingClientRect(), M = mark.getBoundingClientRect();
      var cx = M.left + M.width / 2 - R.left, cy = M.top + M.height * .45 - R.top, mobile = innerWidth < 760;
      rings.push({ x: cx, y: cy, t: 0, max: M.width * .8, w: 5 });
      rings.push({ x: cx, y: cy, t: -.1, max: M.width * .55, w: 3 });
      flash = { x: cx, y: cy, t: 0, r: M.width * .45 };
      outers.forEach(function (o) {
        var b = o.getBoundingClientRect(), n = mobile ? 14 : 32;
        for (var k = 0; k < n; k++) {
          var px = b.left - R.left + Math.random() * b.width, py = b.top - R.top + b.height * rnd(.15, .7);
          var ang = Math.atan2(py - cy, px - cx) + rnd(-.5, .5), sp = rnd(6, 24) * (mobile ? .6 : 1);
          parts.push({ x: px, y: py, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - rnd(5, 13), r: rnd(0, 6.28), vr: rnd(-.3, .3),
            w: rnd(4, 24), h: rnd(2.5, 7), life: 0, max: rnd(80, 140), c: Math.random() < .35 ? SIG : INK });
        }
      });
      gsap.fromTo(inners, { color: SIG }, { color: INK, duration: 1.4, ease: "power2.out", stagger: { each: .05, from: "center" }, overwrite: "auto" });
      gsap.fromTo(outers, { scale: 1.14 }, { scale: 1, duration: 1.1, ease: "elastic.out(1,.3)", stagger: { each: .035, from: "center" } });
      gsap.fromTo(mark, { scaleY: .86, y: 14 }, { scaleY: 1, y: 0, duration: 1, ease: "elastic.out(1,.32)", transformOrigin: "50% 100%" });
      gsap.fromTo(root.querySelector(".kf-wrap"), { y: -5 }, { y: 0, duration: .7, ease: "elastic.out(1,.25)" });
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function frame() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (flash) {
        flash.t += 1 / 22;
        if (flash.t >= 1) flash = null;
        else {
          var gr = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.r * (.6 + flash.t * .8));
          gr.addColorStop(0, "rgba(198,255,61," + (.32 * (1 - flash.t)).toFixed(3) + ")"); gr.addColorStop(1, "rgba(198,255,61,0)");
          ctx.fillStyle = gr; ctx.fillRect(0, 0, cv.width, cv.height);
        }
      }
      rings = rings.filter(function (g) {
        g.t += 1 / 45; if (g.t < 0) return true;
        var e = 1 - Math.pow(1 - Math.min(g.t, 1), 3);
        ctx.beginPath(); ctx.arc(g.x, g.y, 10 + e * g.max, 0, 6.2832);
        ctx.lineWidth = g.w * (1 - e) + .5; ctx.strokeStyle = "rgba(198,255,61," + (.85 * (1 - e)).toFixed(3) + ")"; ctx.stroke();
        return g.t < 1;
      });
      parts = parts.filter(function (p) {
        p.life++; p.vy += .42; p.vx *= .982; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        var a = 1 - p.life / p.max; if (a <= 0) return false;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = a; ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
        return true;
      });
      raf = (rings.length || parts.length || flash) ? requestAnimationFrame(frame) : 0;
      if (!raf) ctx.clearRect(0, 0, cv.width, cv.height);
    }

    // ---- after it lands: letters lean away from the cursor; click to blast again ----
    if (matchMedia("(pointer: fine)").matches) {
      var qy = outers.map(function (o) { return gsap.quickTo(o, "y", { duration: .5, ease: "power3.out" }); });
      var qr = outers.map(function (o) { return gsap.quickTo(o, "rotation", { duration: .6, ease: "power3.out" }); });
      stage.addEventListener("pointermove", function (e) {
        if (!assembled) return;
        var h = outers[0].offsetHeight;
        outers.forEach(function (o, i) {
          var b = o.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height * .5);
          var f = Math.max(0, 1 - Math.hypot(dx, dy) / (h * 1.1));
          qy[i](-f * f * h * .22); qr[i]((dx > 0 ? -1 : 1) * f * 9);
        });
      });
      stage.addEventListener("pointerleave", function () { qy.forEach(function (q) { q(0); }); qr.forEach(function (q) { q(0); }); });
    }
    stage.addEventListener("click", function () { if (assembled) blast(); });

    var lastW = innerWidth;
    ScrollTrigger.addEventListener("refreshInit", function () { if (innerWidth !== lastW) { lastW = innerWidth; fit(); } sizeCanvas(); });
    (window.kmSort ? kmSort() : ScrollTrigger.sort()); ScrollTrigger.refresh();
  });
})();
