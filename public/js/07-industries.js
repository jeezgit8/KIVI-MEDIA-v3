/* Industries: scroll drives the dial; each stop swaps the panel. */
(function () {
  "use strict";
  var root = document.getElementById("km-ind");
  if (!root || root.__ki) return;
  root.__ki = true;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; // static layout stays

  // Wait for GSAP and for the Solutions pin, so ScrollTrigger measures in page order.
  function ready() {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var libs = window.gsap && window.ScrollTrigger, prev = document.getElementById("km-s34");
        var prevPinned = libs && prev && ScrollTrigger.getAll().some(function (st) { return st.trigger === prev && st.pin; });
        if (libs && (!prev || prevPinned || Date.now() - t0 > 10000)) return res();
        if (!libs && Date.now() - t0 > 10000) return rej();
        setTimeout(poll, 120);
      })();
    });
  }
  ready().then(init).catch(function () { /* libraries missing: static layout stays */ });

  var GLYPHS = "ABCDEFGHKMNPRSTUVWXYZ0123456789#/%&*+<>";
  function rnd() { return GLYPHS.charAt((Math.random() * GLYPHS.length) | 0); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(t) { t = clamp(t); return t * t * (3 - 2 * t); }

  /* ---- scramble decode: random glyphs resolve left → right into the real text (keeps inline tags) ---- */
  function decode(el, dur) {
    if (el.__dec) el.__dec();
    var html = el.__html || (el.__html = el.innerHTML);
    var cells = [];
    (function wrap(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split("").forEach(function (ch) {
            var s = document.createElement("span");
            s.textContent = ch;
            if (ch.trim()) cells.push({ el: s, ch: ch });
            frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) wrap(n);
      });
    })(el);
    var n = cells.length, t0 = performance.now(), raf, last = 0;
    cells.forEach(function (c, i) { c.at = (i / Math.max(1, n - 1)) * .62 + Math.random() * .3; c.el.className = "ki-ch-g"; c.el.textContent = rnd(); });
    function done() { cancelAnimationFrame(raf); el.innerHTML = html; el.__dec = null; }
    function step(now) {
      var p = (now - t0) / (dur * 1000), flick = now - last > 55;
      if (flick) last = now;
      cells.forEach(function (c) {
        if (c.ok) return;
        if (p >= c.at) { c.ok = true; c.el.className = ""; c.el.textContent = c.ch; }
        else if (flick) c.el.textContent = rnd();
      });
      if (p < 1.02) raf = requestAnimationFrame(step); else done();
    }
    raf = requestAnimationFrame(step);
    el.__dec = done;
  }

  /* ---- blinds: the incoming photo opens in vertical strips (one clip-path polygon) ---- */
  function blindsClip(p, n) {
    var d = .055, span = 1 - (n - 1) * d, pts = [];
    for (var i = 0; i < n; i++) {
      var pi = clamp((p - i * d) / span), h = (1 - Math.pow(1 - pi, 3)) * 100;
      var x0 = (i / n) * 100, x1 = ((i + 1) / n) * 100 + (i < n - 1 ? .02 : 0);
      pts.push(x0 + "% 0%", x0 + "% " + h + "%", x1 + "% " + h + "%", x1 + "% 0%");
    }
    return "polygon(" + pts.join(",") + ")";
  }

  function init() {
    gsap.registerPlugin(ScrollTrigger);
    var stage = root.querySelector(".ki-stage");
    var panels = [].slice.call(root.querySelectorAll(".ki-panel"));
    var tabs = [].slice.call(root.querySelectorAll(".ki-st"));
    var title = root.querySelector(".ki-title");
    var tuner = root.querySelector(".ki-tuner");
    var ticksBox = root.querySelector(".ki-ticks");
    var needle = root.querySelector(".ki-needle");
    var canvas = root.querySelector(".ki-scope");
    var N = panels.length;
    if (!stage || !N || N !== tabs.length) return;

    root.classList.remove("ki--static");
    root.classList.add("ki--pre");
    panels.forEach(function (p, i) {
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", tabs[i].id);
      p.setAttribute("tabindex", "-1");
    });

    /* pain lines → masked words */
    panels.forEach(function (p) {
      var q = p.querySelector(".ki-pain p");
      if (!q) return;
      q.setAttribute("aria-label", q.textContent.trim());
      q.innerHTML = q.textContent.trim().split(/\s+/).map(function (w) {
        return '<span class="ki-w" aria-hidden="true"><span class="ki-wi">' + w + "</span></span>";
      }).join(" ");
    });

    /* frequency scale ticks */
    var ticks = [], tickX = [];
    function buildTicks() {
      var want = Math.max(40, Math.min(150, Math.round(ticksBox.clientWidth / 11)));
      if (ticks.length === want) return;
      ticksBox.innerHTML = "";
      ticks = []; tickX = [];
      for (var i = 0; i < want; i++) {
        var t = document.createElement("i"), x = i / (want - 1);
        var nearSt = Math.min.apply(null, panels.map(function (_, k) { return Math.abs(x - (k + .5) / N); }));
        if (i % 5 === 0 || nearSt < .5 / want) t.className = "ki-major";
        ticksBox.appendChild(t);
        ticks.push(t); tickX.push(x);
      }
      lastNx = -1;
    }

    /* scroll → needle position (dwell on each station, then travel to the next) */
    var centres = panels.map(function (_, i) { return (i + .5) / N; });
    var DWELL = .58;
    function needleAt(s) {
      var u = clamp(s) * N, i = Math.min(N - 1, Math.floor(u)), t = u - i;
      if (i < N - 1 && t > DWELL) return centres[i] + (centres[i + 1] - centres[i]) * smooth((t - DWELL) / (1 - DWELL));
      return centres[i];
    }

    /* ---- panel switching ---- */
    var cur = -1, prevOn = null, clipTween = null;
    function partsOf(p) {
      return {
        name: p.querySelector(".ki-name"), sub: p.querySelector(".ki-sub"),
        words: p.querySelectorAll(".ki-wi"), sol: p.querySelector(".ki-sol"),
        photo: p.querySelector(".ki-photo")
      };
    }
    function show(i, instant, keepPhoto) {
      if (i === cur) return;
      var from = cur;
      cur = i;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
      });

      // the panel that was on stays visible underneath while the new photo opens over it
      panels.forEach(function (p, k) {
        p.classList.toggle("is-on", k === i);
        p.classList.toggle("is-out", k === from && !instant);
        if (k !== i) {
          var ph = p.querySelector(".ki-photo");
          ph.style.clipPath = ph.style.webkitClipPath = "";
        }
      });
      if (clipTween) clipTween.kill();
      var P = partsOf(panels[i]);
      gsap.killTweensOf([P.sub, P.words, P.sol]);
      if (instant) { P.photo.style.clipPath = P.photo.style.webkitClipPath = ""; return; }

      if (keepPhoto) P.photo.style.clipPath = P.photo.style.webkitClipPath = "";   // the gate's door has just landed on it
      else {
      var n = innerWidth < 761 ? 6 : 10, o = { p: 0 };
      P.photo.style.clipPath = P.photo.style.webkitClipPath = blindsClip(0, n);
      clipTween = gsap.to(o, {
        p: 1, duration: 1.05, ease: "power2.inOut",
        onUpdate: function () { P.photo.style.clipPath = P.photo.style.webkitClipPath = blindsClip(o.p, n); },
        onComplete: function () {
          P.photo.style.clipPath = P.photo.style.webkitClipPath = "";
          panels.forEach(function (p) { p.classList.remove("is-out"); });
        }
      });
      gsap.fromTo(P.photo.querySelectorAll("img"), { scale: 1.12 }, { scale: 1, duration: 1.6, ease: "expo.out" });
      }
      decode(P.name, .85);
      gsap.fromTo(P.sub, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: .6, ease: "power3.out" });
      gsap.fromTo(P.words, { yPercent: 115 }, { yPercent: 0, duration: .9, ease: "expo.out", stagger: .028, delay: .12 });
      gsap.fromTo(P.sol, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .8, ease: "power3.out", delay: .3 });
    }

    /* ---- oscilloscope ---- */
    var ctx = canvas.getContext("2d"), cw = 0, chh = 0, dpr = 1;
    var WAVES = [[3.0, .45, 7.1], [5.2, .3, 2.2], [2.1, .6, 9.3], [4.1, .38, 5.4]];  // base freq, harmonic mix, ripple
    function sizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = canvas.clientWidth; chh = canvas.clientHeight;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(chh * dpr);
    }
    function drawScope(time, nx, noise, mix) {
      if (!cw) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, chh);
      var mid = chh / 2, A = chh * .38, steps = Math.max(120, Math.round(cw / 3));
      // centre line
      ctx.strokeStyle = "rgba(238,240,244,.08)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, mid + .5); ctx.lineTo(cw, mid + .5); ctx.stroke();
      var a = WAVES[mix.a], b = WAVES[mix.b], m = mix.t;
      function y(x, phase) {
        var g = Math.exp(-Math.pow((x - nx) / .17, 2)), env = .14 + .86 * g;
        var f = a[0] + (b[0] - a[0]) * m, h = a[1] + (b[1] - a[1]) * m, r = a[2] + (b[2] - a[2]) * m;
        var X = x * Math.PI * 2 * 6, T = time * 2.4 + phase;
        var clean = Math.sin(X * f / 6 * 3 + T) * (1 - h) + Math.sin(X * f / 6 * 7.3 - T * 1.7) * h * .6 + Math.sin(X * r / 6 * 4 + T * .6) * .18;
        var stat = (Math.random() * 2 - 1) * (.35 + g * .9);
        return mid - (clean * (1 - noise * .75) + stat * noise) * A * env;
      }
      [[.2, 1, 0, 1.4, 0], [.9, 1.5, 0, 1.6, 0]].forEach(function (L, li) {
        ctx.strokeStyle = "rgba(198,255,61," + L[0] + ")";
        ctx.lineWidth = L[3] * (li ? 1 : .8);
        ctx.shadowBlur = 0;
        ctx.beginPath();
        for (var k = 0; k <= steps; k++) {
          var x = k / steps, yy = y(x, li ? 0 : 1.1);
          if (k) ctx.lineTo(x * cw, yy); else ctx.moveTo(0, yy);
        }
        ctx.stroke();
      });
      ctx.shadowBlur = 0;
    }

    /* ---- render loop (eased toward the scroll position) ---- */
    var target = 0, P = 0, lastNx = -1, visible = false, introDone = false;
    function frame(time, dt) {
      P += (target - P) * Math.min(1, (dt || 16) * .009);
      if (Math.abs(target - P) < 1e-5) P = target;
      if (!visible) return;
      var nx = needleAt(P);
      var dist = Math.min.apply(null, centres.map(function (c) { return Math.abs(nx - c); }));
      var noise = smooth(dist / (.5 / N) * 1.4);
      var near = Math.round(nx * N - .5); near = Math.max(0, Math.min(N - 1, near));
      if (introDone) show(near);
      var seg = Math.max(0, Math.min(N - 2, Math.floor(nx * N - .5)));
      var mix = { a: seg, b: seg + 1, t: clamp(nx * N - .5 - seg) };
      if (nx !== lastNx) {
        lastNx = nx;
        needle.style.transform = "translateX(" + (nx * ticksBox.clientWidth).toFixed(1) + "px)";
        stage.style.setProperty("--nx", (nx * 100).toFixed(2) + "%");
        for (var i = 0; i < ticks.length; i++) {
          var d = (tickX[i] - nx) / .045, s = .22 + .78 * Math.exp(-d * d);
          ticks[i].style.transform = "scaleY(" + s.toFixed(3) + ")";
        }
      }
      drawScope(time, nx, noise, mix);
    }

    var io = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { rootMargin: "80px 0px" });
    io.observe(root);

    /* ---- intro: decode the headline, tuner rises, first station opens ---- */
    function intro() {
      root.classList.remove("ki--pre");
      decode(title, 1.1);
      gsap.fromTo(tuner, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, ease: "expo.out", delay: .15 });
      gsap.fromTo(ticks, { scaleY: 0 }, { scaleY: .22, duration: .8, ease: "expo.out", stagger: { each: .006, from: "start" }, delay: .2,
        onComplete: function () { lastNx = -1; } });
      introDone = true;
      cur = -1;
      var first = Math.max(0, Math.round(needleAt(P) * N - .5));
      show(first, false, first === 0);
    }

    /* ---- the gate: Solutions ends on a round portal. Industries pins over it, the four industry doors
       dissolve in inside that circle, the circle opens to full screen as the camera pulls back, then the
       doors fold into the first photo. Nothing slides up: the screen never scrolls between the two. ---- */
    var mobile = innerWidth < 761;
    var gate = document.createElement("div");
    gate.className = "ki-gate"; gate.setAttribute("aria-hidden", "true");
    var doors = panels.map(function (p, i) {
      var img = p.querySelector(".ki-photo img"), d = document.createElement("div");
      d.className = "ki-door";
      d.innerHTML = '<img alt="" decoding="async"><span class="ki-door-sh"></span><span class="ki-door-lb"><b>0' + (i + 1) + "</b><strong></strong><em></em></span>";
      var im = d.querySelector("img");
      im.src = img.getAttribute("src"); im.style.setProperty("--op", img.style.getPropertyValue("--op") || "50% 50%");
      d.querySelector("strong").textContent = p.querySelector(".ki-name").textContent;
      d.querySelector("em").textContent = p.querySelector(".ki-sub").textContent.replace(/^0\d/, "");
      gate.appendChild(d);
      return { el: d, img: im, sh: d.querySelector(".ki-door-sh"), lb: d.querySelector(".ki-door-lb") };
    });
    stage.appendChild(gate);
    var ring = document.createElement("div");
    ring.className = "ki-ring"; ring.setAttribute("aria-hidden", "true");
    stage.appendChild(ring);
    var firstPhoto = panels[0].querySelector(".ki-photo");

    function renderGate(rise, g) {
      var c, i, b = 1 - Math.pow(1 - clamp((g - .32) / .68), 3);            // b: door 1 travels into the photo frame
      gate.style.visibility = g >= 1 ? "hidden" : "visible";
      if (g >= 1) return;
      for (i = 0; i < N; i++) {
        var d = doors[i], up = 1 - Math.pow(1 - clamp(rise * 1.25 - i * .08), 3);
        c = i ? smooth(clamp((g - (N - 1 - i) * .07) / .42)) : 0;              // the last door folds first
        d.el.style.flexGrow = i ? (1 - c).toFixed(4) : "1";
        d.el.style.transform = "translate3d(0," + ((1 - up) * (9 + i * 7) + c * 22).toFixed(2) + "%,0)";
        d.img.style.transform = "scale(" + (1.22 - .22 * up + .06 * (1 - b)).toFixed(4) + ")";
        d.lb.style.opacity = (i ? 1 - c * 1.6 : 1 - clamp((g - .22) / .25)) * clamp(up * 1.4 - .3) * smooth((openP - .45) / .4);   // no cut-off labels inside the small portal
        d.lb.style.transform = "translate3d(0," + ((1 - up) * 30).toFixed(1) + "px,0)";
      }
      var sr = stage.getBoundingClientRect(), r = firstPhoto.getBoundingClientRect();
      var t = (r.top - sr.top) * b, l = (r.left - sr.left) * b, rt = (sr.right - r.right) * b, bt = (sr.bottom - r.bottom) * b;
      gate.style.inset = t.toFixed(1) + "px " + rt.toFixed(1) + "px " + bt.toFixed(1) + "px " + l.toFixed(1) + "px";
      gate.style.borderRadius = (16 * b).toFixed(1) + "px";
      // colour grades down to the panel's midnight look as it lands
      doors[0].img.style.filter = "saturate(" + (1 - .45 * b).toFixed(3) + ") contrast(" + (1 + .08 * b).toFixed(3) + ") brightness(" + (1 - .18 * b).toFixed(3) + ")";
      doors[0].sh.style.opacity = (1 - b).toFixed(3);
      gate.style.opacity = (1 - clamp((g - .93) / .07)).toFixed(3);
    }

    /* ---- the portal: a circle the size of Solutions' last frame, opening to cover the screen ---- */
    var portal = window.kmPortal && window.kmPortal.stage && window.kmPortal.stage.isConnected ? window.kmPortal : null;
    if (portal) root.classList.add("ki--portal");
    function overlap() { return portal ? portal.tail * innerHeight : 0; }
    function easeIO(t) { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function renderPortal(op, fade) {
      if (!portal || op >= 1) {
        stage.style.clipPath = stage.style.webkitClipPath = "";
        stage.style.opacity = ""; stage.style.visibility = "";
        ring.style.opacity = "0"; gate.style.transform = "";
        return;
      }
      var W = innerWidth, H = innerHeight, e = easeIO(op);
      var R0 = portal.d() / 2, R1 = Math.hypot(W, H) / 2 + 2, R = R0 + (R1 - R0) * e;
      stage.style.clipPath = stage.style.webkitClipPath = "circle(" + R.toFixed(1) + "px at 50% 50%)";
      stage.style.opacity = fade.toFixed(3);
      stage.style.visibility = fade > .002 ? "visible" : "hidden";
      ring.style.width = ring.style.height = (R * 2).toFixed(1) + "px";
      ring.style.opacity = (.55 * fade * (1 - smooth((op - .25) / .6))).toFixed(3);
      gate.style.transform = "scale(" + (1 + .6 * (1 - e)).toFixed(4) + ")";     // close up inside the portal → the full four doors
    }

    var riseP = 0, gateP = 0, openP = 1, fadeP = 1;
    function introLen() { return overlap() + innerHeight * (mobile ? .9 : 1.15); }
    function mainLen() { return N * (mobile ? .8 : .9) * innerHeight; }
    function frac() { var I = introLen(); return I / (I + mainLen()); }
    function fromRaw(raw) {
      var I = introLen(), T = overlap(), a = raw * (I + mainLen());
      if (T) {
        fadeP = smooth((a - .08 * T) / (.24 * T));          // a short still beat first, so Solutions has settled; the swap happens at the portal's size
        openP = clamp((a - .28 * T) / (.72 * T));           // then it opens, fully open exactly as Solutions unpins underneath
        riseP = clamp((a - .1 * T) / (.85 * T));
      } else { fadeP = openP = riseP = 1; }
      gateP = clamp((a - T) / (I - T));
      var f = frac();
      return clamp((raw - f) / (1 - f));
    }
    function toRaw(s) { var f = frac(); return f + s * (1 - f); }
    function render() { renderPortal(openP, fadeP); renderGate(riseP, gateP); }

    // sit over Solutions' last screen plus its hold, so this pin starts as the hold starts
    function place() {
      if (!portal) return;
      root.style.marginTop = -Math.round(portal.stage.offsetHeight + overlap()) + "px";
    }
    ScrollTrigger.addEventListener("refreshInit", place);
    place();

    buildTicks(); sizeCanvas();
    show(0, true);
    var trig = ScrollTrigger.create({
      trigger: root, start: "top top",
      end: function () { return "+=" + Math.round(introLen() + mainLen()); },
      pin: stage, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (st) {
        target = fromRaw(st.progress); render();
        if (!introDone && gateP > .7) intro();
      },
      onRefresh: function (st) { target = fromRaw(st.progress); buildTicks(); sizeCanvas(); lastNx = -1; render(); },
      snap: {
        snapTo: [0].concat(centres.map(function (_, i) { return toRaw((i + .26) / N); }), [1]),   // both lengths scale with the viewport, so these hold
        duration: { min: .25, max: .7 }, delay: .18, ease: "power2.inOut", directional: true
      }
    });
    target = P = fromRaw(trig.progress);
    render();
    if (gateP > .7) intro();
    gsap.ticker.add(frame);

    /* ---- station buttons: jump to that industry ---- */
    function goTo(i) {
      var y = trig.start + toRaw((i + .26) / N) * (trig.end - trig.start);
      window.scrollTo({ top: Math.round(y), behavior: "smooth" });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { goTo(i); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, j = k === "ArrowRight" ? cur + 1 : k === "ArrowLeft" ? cur - 1 : k === "Home" ? 0 : k === "End" ? N - 1 : -9;
        if (j === -9) return;
        e.preventDefault();
        j = (j + N) % N;
        tabs[j].focus(); goTo(j);
      });
    });
    // the nav link lands on the first station
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href="#industries"], a[href="#km-ind"]');
      if (!a) return;
      e.preventDefault(); goTo(0);
    });

    var rz;
    addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { mobile = innerWidth < 761; buildTicks(); sizeCanvas(); lastNx = -1; render(); }, 120); });

    (window.kmSort ? kmSort() : ScrollTrigger.sort()); ScrollTrigger.refresh();
  }
})();
