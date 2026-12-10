/* =====================================================================
   KIVI MEDIA — Section 7 · Final CTA “Layered Cinematic Takeover”
   Scoped to #km-cta. Uses the GSAP + ScrollTrigger + Three.js already on the page.
   Transition: Horizontal Mask Expansion (replaces the earlier floating-card takeover).

   One scrubbed master timeline (scrub 1.1, ≈150vh desktop / 140vh phone):
     0–15%   Testimonials' final card holds; the CTA waits behind a clipping mask (inset(0 0 0 100%))
     15–30%  a narrow vertical panel of the CTA appears along the right edge
     30–65%  the mask widens right → left until it covers Testimonials (which never moves); the CTA itself
             stays at full-screen size the whole time (scale 1) — it is revealed, not enlarged
     65–80%  full screen; the cube field settles
     80–95%  eyebrow, headline lines (each through its mask), description, button
     95–100% hold
   Then, still in the same pinned stage and master timeline — the closing signature:
     the headline lines exit upward through their masks; description + button fade;
     #kc-horizon (the same element) rises and shrinks into Section 2's circle, centred, its gold top
     edge giving way to Section 2's soft all-round rim; the pin then ends — the page ends here.
   From that point the circle follows the cursor (or a finger) with soft magnetic inertia and works
   as a lens: the KIVI MEDIA wordmark is invisible except where the circle passes, letter by letter,
   in metallic champagne gold, with a sheen that follows the circle, a gentle lift / scale / tilt and
   a wave travelling in the cursor's direction. When the cursor stops or leaves, it dissolves back.
===================================================================== */
(function () {
  "use strict";
  var root = document.getElementById("km-cta");
  if (!root) return;

  var q = function (s) { return root.querySelector(s); };
  var qa = function (s) { return [].slice.call(root.querySelectorAll(s)); };
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;   // → static composition (one still frame)

  function ready() {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var libs = window.gsap && window.ScrollTrigger, prev = document.getElementById("km-res");
        var prevDone = libs && prev && (prev.classList.contains("kr--static") && Date.now() - t0 > 1500 ||
          ScrollTrigger.getAll().some(function (st) { return st.trigger === prev && st.pin; }));
        if (libs && (!prev || prevDone || Date.now() - t0 > 12000)) return res();
        if (!libs && Date.now() - t0 > 12000) return rej();
        setTimeout(poll, 120);
      })();
    });
  }

  /* ---------- Section 2's background scene (same seed, materials, lights and fog) ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function buildBG(canvas, box, mobile) {
    var T = window.THREE; if (!T) return null;
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !mobile, alpha: true, powerPreference: "high-performance" }); } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    var scene = new T.Scene(); scene.fog = new T.Fog(0x0b0a09, 9, 32);
    var cam = new T.PerspectiveCamera(42, 1, .1, 80); cam.position.set(0, 0, 12);
    scene.add(new T.AmbientLight(0xfff1dc, .35));
    var key = new T.DirectionalLight(0xffd9a3, 1.15); key.position.set(0, 8, 4); scene.add(key);
    var rim = new T.DirectionalLight(0xbfc8d6, .55); rim.position.set(-6, -2, -6); scene.add(rim);
    var R = rng(5), i;
    var gc = document.createElement("canvas"); gc.width = gc.height = 128;
    var gx = gc.getContext("2d"); gx.fillStyle = "#26231f"; gx.fillRect(0, 0, 128, 128);
    for (i = 0; i < 1100; i++) { var v = (40 + Math.random() * 170) | 0; gx.fillStyle = "rgb(" + v + "," + ((v * .94) | 0) + "," + ((v * .86) | 0) + ")"; gx.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); }
    var gtex = new T.CanvasTexture(gc);
    var world = new T.Group(); scene.add(world);
    var N = mobile ? 60 : 150, data = [];
    var cubes = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: gtex, color: 0x8d847a, roughness: .5, metalness: .55 }), N);
    cubes.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (i = 0; i < N; i++) {
      var x = (R() * 2 - 1) * 15, y = (R() * 2 - 1) * 8.5, z = -22 + R() * 20;
      if (Math.abs(x) < 3.4 && Math.abs(y) < 3.2 && z > -10) x += (x < 0 ? -1 : 1) * 3.6;   // keep the headline clear
      data.push({ x: x, y: y, z: z, s: .2 + R() * .55, sp: .12 + R() * .4, ax: R() * 2 - 1, ay: R() * 2 - 1, ph: R() * 6.28 });
    }
    world.add(cubes);
    var D = mobile ? 260 : 700, pos = new Float32Array(D * 3);
    for (i = 0; i < D; i++) { pos[i * 3] = (R() * 2 - 1) * 16; pos[i * 3 + 1] = (R() * 2 - 1) * 9; pos[i * 3 + 2] = -24 + R() * 30; }
    var dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(pos, 3));
    var dust = new T.Points(dg, new T.PointsMaterial({ color: 0xd8cbb6, size: .045, transparent: true, opacity: .55, depthWrite: false }));
    world.add(dust);
    function size() {
      var w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = cam.aspect < .8 ? 15.5 : 12; cam.updateProjectionMatrix();
    }
    size(); addEventListener("resize", size);
    var M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), P = new T.Vector3(), EU = new T.Euler();
    return function (t, push) {             // t: time (drift), push: 0..1 depth, driven by the CTA timeline
      for (var i = 0; i < N; i++) {
        var d = data[i];
        P.set(d.x + Math.sin(t * .1 + d.ph) * .3, d.y + Math.sin(t * d.sp * .5 + d.ph) * .4, d.z);
        EU.set(t * d.sp * d.ax + d.ph, t * d.sp * d.ay + d.ph, t * d.sp * .3);
        Q.setFromEuler(EU); S.setScalar(d.s); M.compose(P, Q, S); cubes.setMatrixAt(i, M);
      }
      cubes.instanceMatrix.needsUpdate = true;
      world.position.z = 7 * (.55 + .45 * push);                 // Section 2's settled depth, then a gentle push in
      world.rotation.z = .05 * (.55 + .45 * push);
      dust.rotation.y = t * .01;
      renderer.render(scene, cam);
    };
  }

  ready().then(init).catch(function () { /* libraries missing: static layout stays */ });

  function init() {
    var stage = q(".kc-stage"), card = q(".kc-card"), canvas = q(".kc-gl"), btnWrap = q(".kc-btn-wrap");
    var par = q(".kc-par"), sphere = q(".kc-sphere"), rim = q(".kc-rim"), ring = q(".kc-ring"), amb = q(".kc-amb"), line = q(".kc-line");
    var wmG = q(".kc-wm--gold"), wmLetters = qa(".kc-wm-l");
    var logo = q(".kc-logo"), logoIn = q(".kc-logo-i"), rule = q(".kc-rule"), credit = q(".kc-ci");
    var mobile = innerWidth < 768;
    var draw = buildBG(canvas, card, mobile), C = { push: 0 }, onScreen = true;
    if (!draw) canvas.style.display = "none";
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; }).observe(root);
    if (reduced) { if (draw) draw(40, 1); return; }                     // reduced motion: one still frame of the background, no takeover
    var t0 = performance.now();

    var t6 = document.getElementById("km-t6"), t6Stage = t6 && t6.querySelector(".k6-stage");
    var t6Layers = t6 ? [].slice.call(t6.querySelectorAll(".k6-head, .k6-deck, .k6-ui")) : [];
    var footer = document.getElementById("km-footer");
    var tl = null, pinST = null, lastW = 0, G = null;
    root.classList.remove("kc--static"); root.classList.add("kc--live");
    if (footer) footer.classList.add("kf--merged");                    // the wordmark lives here now, not in the footer's static copy

    function hold() { return t6 ? parseFloat(t6.getAttribute("data-k6-extra") || 0) : 0; }
    function takeover() { return !!(t6 && t6.classList.contains("k6--live") && t6Stage && hold() > 0); }
    function overlap() {          // begin where Testimonials' held final card begins, so both are on screen together
      if (takeover()) { root.style.marginTop = (-(t6Stage.offsetHeight + hold() * innerHeight)) + "px"; root.classList.add("kc--overlap"); }
      else { root.style.marginTop = ""; root.classList.remove("kc--overlap"); }
    }
    ScrollTrigger.addEventListener("refreshInit", overlap);

    function kill() {
      if (tl) { if (tl.scrollTrigger) tl.scrollTrigger.kill(); tl.kill(); tl = null; }
      if (pinST) { pinST.kill(true); pinST = null; }
      gsap.set([card, btnWrap, sphere, rim, ring, amb, line, wmG, par, logoIn, rule, credit].concat(qa(".kc-i"), wmLetters, t6Layers), { clearProps: "all" });
    }

    var LC = [];                  // each letter's resting centre (in the wordmark's box)
    function fitWordmark() {      // single line, ≈92vw wide
      wmG.style.setProperty("--wm-size", "100px");
      var kids = wmG.children, w = (kids[kids.length - 1].getBoundingClientRect().right - kids[0].getBoundingClientRect().left) || 1;   // the letters, not the box
      wmG.style.setProperty("--wm-size", (100 * (innerWidth * .92) / w).toFixed(2) + "px");
      var g = wmG.getBoundingClientRect();
      LC = wmLetters.map(function (l) { var r = l.parentNode.getBoundingClientRect(); return { x: r.left + r.width / 2 - g.left, y: r.top + r.height / 2 - g.top, w: r.width, v: 0 }; });
    }

    function build() {
      kill();
      lastW = innerWidth;
      var phone = innerWidth < 768, on = takeover();
      overlap();
      fitWordmark();
      var D = on ? (phone ? 1.4 : 1.5) : .9;                         // CTA part (screens)
      var HOLD = .45, F = phone ? 2.1 : 2.3;                          // reading hold, then the closing transition (same speed as before)
      var TT = D + HOLD + F * .5;                                     // the pin ends right after the circle settles — no empty scroll after it
      var c = function (p) { return p * D; }, f = function (p) { return D + HOLD + p * F; };
      tl = gsap.timeline({ defaults: { ease: "none" } });
      tl.set({}, {}, TT);

      // ===== CTA: horizontal mask expansion (unchanged) =====
      if (on) {
        tl.fromTo(card, { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 88%)", duration: c(.15), ease: "power2.out" }, c(.15))
          .to(card, { clipPath: "inset(0% 0% 0% 0%)", duration: c(.35), ease: "power3.inOut" }, c(.3))
          .set(card, { clipPath: "none" }, c(.66));
      }
      tl.fromTo(C, { push: 0 }, { push: 1, duration: c(on ? .5 : .5), ease: "power1.inOut" }, c(on ? .3 : 0));

      var ti = qa(".kc-i"), a0 = on ? .8 : .2, k = on ? .75 : 2.6;
      // (start at 140%: the masks leave room for descenders, so 110% would let the tops of letters peek out)
      tl.fromTo(ti[0], { yPercent: 140, opacity: 0 }, { yPercent: 0, opacity: 1, duration: c(.05 * k), ease: "power2.out" }, c(a0))
        .fromTo(ti[1], { yPercent: 140 }, { yPercent: 0, duration: c(.07 * k), ease: "power3.out" }, c(a0 + .03 * k))
        .fromTo(ti[2], { yPercent: 140 }, { yPercent: 0, duration: c(.07 * k), ease: "power3.out" }, c(a0 + .07 * k))
        .fromTo(ti[3], { yPercent: 140, opacity: 0 }, { yPercent: 0, opacity: 1, duration: c(.04 * k), ease: "power3.out" }, c(a0 + .15 * k))
        .fromTo(btnWrap, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: c(.04 * k), ease: "power3.out" }, c(a0 + .175 * k));

      // ===== footer transition =====
      // 01 · CTA content exits (headline up through its masks; description + button fade)
      tl.to(ti[0], { yPercent: -140, opacity: 0, duration: F * .08, ease: "power2.in" }, f(0))
        .to(ti[1], { yPercent: -140, duration: F * .1, ease: "power3.in" }, f(.02))
        .to(ti[2], { yPercent: -140, duration: F * .1, ease: "power3.in" }, f(.05))
        .to([ti[3], btnWrap], { opacity: 0, y: -12, duration: F * .08, ease: "power1.in" }, f(0))
        .set(q(".kc-content"), { visibility: "hidden" }, f(.16));

      // 02 · the horizon (same element) rises and shrinks into Section 2's circle, centred
      var Hh = stage.clientHeight, Wd = stage.clientWidth;
      var dS = sphere.offsetWidth, cy = -20 + sphere.offsetTop + dS / 2;        // .kc-par is inset −20px
      var aspectPhone = Wd / Hh < .8, Dt = (aspectPhone ? .2352 : .3727) * Hh;  // Section 2's sphere on screen (same camera maths)
      var sc = Dt / dS;
      ring.style.setProperty("--k", (1 / sc).toFixed(3));
      tl.to(sphere, { y: Hh / 2 - cy, scale: sc, duration: F * .25, ease: "power3.inOut" }, f(.15))
        .to(amb, { opacity: 0, duration: F * .1 }, f(.15))
        .to(rim, { opacity: 0, duration: F * .1 }, f(.3))
        .fromTo(ring, { opacity: 0 }, { opacity: 1, duration: F * .1 }, f(.28));

      // 03 · the hidden wordmark is armed (it stays invisible until the circle uncovers it);
      //      the KM logo rises through its mask above the circle, then the divider + design credit finish the page
      tl.set(wmG, { visibility: "visible" }, f(.4));
      logo.style.setProperty("--logo-top", Math.round(Hh / 2 - Dt / 2 - Math.max(48, Math.min(96, Hh * .09))) + "px");
      tl.fromTo(logoIn, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: F * .05, ease: "power3.out" }, f(.4))
        .fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: F * .05, ease: "power3.inOut" }, f(.42))
        .fromTo(credit, { yPercent: 115 }, { yPercent: 0, duration: F * .04, ease: "power3.out" }, f(.45));

      G = { lensOn: f(.4), from: f(.42), ctaEnd: f(0) };
      pinST = ScrollTrigger.create({ trigger: root, start: "top top", end: function () { return "+=" + TT * innerHeight; }, pin: stage, pinSpacing: true, anticipatePin: 1, refreshPriority: -3 });
      ScrollTrigger.create({ animation: tl, trigger: root, start: "top top", end: function () { return "+=" + TT * innerHeight; }, scrub: 1.1, refreshPriority: -4 });
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    }
    build();

    // ===== pointer: CTA parallax (subtle) → the interactive lens (from the moment the circle settles to the end of the page) =====
    var fine = window.matchMedia && matchMedia("(pointer: fine)").matches;
    if (!fine) root.classList.add("kc--touch");
    var px = gsap.quickTo(par, "x", { duration: .55, ease: "power3.out" }), py = gsap.quickTo(par, "y", { duration: .55, ease: "power3.out" });
    var mouse = null, lastMove = 0, lastTX = 0, lastTY = 0, act = 0, pcx = null, vx = 0, dir = 1;
    function track(e) { mouse = { x: e.clientX, y: e.clientY }; lastMove = performance.now(); }
    stage.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || e.pointerType === "pen" || e.buttons || e.pointerType === "touch") track(e); });
    stage.addEventListener("pointerdown", track);
    stage.addEventListener("pointerleave", function () { mouse = null; });
    stage.addEventListener("pointerup", function (e) { if (e.pointerType === "touch") mouse = null; });
    stage.addEventListener("pointercancel", function () { mouse = null; });

    gsap.ticker.add(function () {
      if (draw && onScreen) draw((performance.now() - t0) / 1000 + 40, C.push);
      if (!tl || !G) return;
      var t = tl.time(), now = performance.now(), tx = 0, ty = 0, inter = t >= G.from - 1e-3;
      if (mouse) {
        if (inter) {                                                      // the circle follows the cursor / finger
          var r = stage.getBoundingClientRect();
          tx = mouse.x - (r.left + r.width / 2); ty = mouse.y - (r.top + r.height / 2);
        } else if (fine && t < G.ctaEnd && innerWidth >= 768) {          // the CTA's subtle parallax (±10px / ±6px)
          tx = ((mouse.x / innerWidth) - .5) * -20; ty = ((mouse.y / innerHeight) - .5) * -12;
        }
      }
      if (Math.abs(tx - lastTX) > .5 || Math.abs(ty - lastTY) > .5) { lastTX = tx; lastTY = ty; px(tx); py(ty); }
      if (t < G.lensOn) {
        if (act > 0 || wmG.style.clipPath !== "circle(0px at 50% 50%)") {
          act = 0; wmG.style.clipPath = wmG.style.webkitClipPath = "circle(0px at 50% 50%)";
          wmLetters.forEach(function (l, i) { l.style.opacity = 0; if (LC[i]) LC[i].v = 0; });
        }
        return;
      }
      // the lens follows the circle's actual rendered position
      var b = sphere.getBoundingClientRect(), g = wmG.getBoundingClientRect(), R = b.width / 2;
      var cx = b.left + R - g.left, cy = b.top + b.height / 2 - g.top;
      wmG.style.clipPath = wmG.style.webkitClipPath = "circle(" + R.toFixed(1) + "px at " + cx.toFixed(1) + "px " + cy.toFixed(1) + "px)";
      // states: idle (hidden) → movement → reveal → dissolve when the pointer rests or leaves
      var moving = inter && mouse && now - lastMove < 420;
      act += ((moving ? 1 : 0) - act) * (moving ? .12 : .035);
      if (pcx !== null) vx += ((cx - pcx) - vx) * .2;
      pcx = cx; if (Math.abs(vx) > .3) dir = vx > 0 ? 1 : -1;
      var speed = Math.min(1, Math.abs(vx) / 22), time = now / 1000;
      for (var i = 0; i < wmLetters.length; i++) {
        var L = LC[i]; if (!L) continue;
        var d = Math.sqrt((L.x - cx) * (L.x - cx) + (L.y - cy) * (L.y - cy));
        var prox = Math.max(0, Math.min(1, 1 - (d - R * .15) / (R * 1.35))); prox = prox * prox * (3 - 2 * prox);
        var target = act * prox;
        L.v += (target - L.v) * (target > L.v ? .2 - i * .008 : .06);   // neighbours follow a touch later
        var v = L.v, el = wmLetters[i];
        if (v < .002) { if (el.style.opacity !== "0") { el.style.opacity = "0"; el.style.transform = ""; } continue; }
        var wave = Math.sin(time * 6.5 - i * .75 * dir) * 3 * (.35 + .65 * speed);
        var lift = -(4 + 6 * speed) * v + wave * v;
        var rx = Math.max(-1, Math.min(1, (cy - L.y) / R)) * 3 * v, ry = Math.max(-1, Math.min(1, (L.x - cx) / R)) * -3 * v;
        el.style.opacity = v.toFixed(3);
        el.style.transform = "translate3d(0," + lift.toFixed(2) + "px,0) perspective(600px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) scale(" + (1 + .04 * v).toFixed(4) + ")";
        el.style.setProperty("--sx", (50 + ((cx - L.x) / L.w) * 32).toFixed(1) + "%");   // the sheen travels with the circle
      }
    });

    // restrained magnetic pull on the CTA button (fine pointers only)
    if (fine) {
      var btn = q(".kc-btn"), bx = gsap.quickTo(btn, "x", { duration: .5, ease: "power3.out" }), by = gsap.quickTo(btn, "y", { duration: .5, ease: "power3.out" });
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        bx((e.clientX - (r.left + r.width / 2)) * .18); by((e.clientY - (r.top + r.height / 2)) * .28);
      });
      btn.addEventListener("pointerleave", function () { bx(0); by(0); });
    }

    var rT;
    addEventListener("resize", function () {
      if (Math.abs(innerWidth - lastW) < 2) return;
      clearTimeout(rT); rT = setTimeout(build, 300);
    });
  }
})();
