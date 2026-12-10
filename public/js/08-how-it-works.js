/* How it works: one scrubbed timeline, in units of scroll.
   0-.6 closed · .6-1.8 opens · 1.8-7.8 six steps · 7.8-9.2 closes into one app · 9.2-9.8 hold */
(function () {
  "use strict";
  var root = document.getElementById("km-hiw");
  if (!root || root.__kw) return;
  root.__kw = true;
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; // static layout stays

  function ready() {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var libs = window.gsap && window.ScrollTrigger, prev = document.getElementById("km-ind");
        var prevPinned = libs && prev && (prev.classList.contains("ki--static") ||
          ScrollTrigger.getAll().some(function (st) { return st.trigger === prev && st.pin; }));
        if (libs && (!prev || prevPinned || Date.now() - t0 > 11000)) return res();
        if (!libs && Date.now() - t0 > 11000) return rej();
        setTimeout(poll, 120);
      })();
    });
  }
  ready().then(init).catch(function () { /* libraries missing: static layout stays */ });

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function init() {
    gsap.registerPlugin(ScrollTrigger);
    var stage = root.querySelector(".kw-stage");
    var view = root.querySelector(".kw-view");
    var scene = root.querySelector(".kw-scene");
    var spin = root.querySelector(".kw-spin");
    var plates = [].slice.call(root.querySelectorAll(".kw-plate"));
    var ideas = [].slice.call(root.querySelectorAll(".kw-ideas span"));
    var engines = root.querySelector(".kw-engine-row");
    var lede = root.querySelector(".kw-lede");
    var steps = [].slice.call(root.querySelectorAll(".kw-step"));
    var fin = root.querySelector(".kw-final");
    var railN = root.querySelector(".kw-rail-n b");
    var railBar = root.querySelector(".kw-rail-bar i");
    if (!stage || !scene || !spin || plates.length !== 7 || steps.length !== 6) return;

    root.classList.remove("kw--static");

    /* ---- geometry (re-measured on refresh) ---- */
    var S = 300, T = 15, G = 60, VH = 600, VW = 800;
    function measure() {
      S = plates[0].offsetWidth || 300;
      T = S * .05;
      VH = view.clientHeight || innerHeight * .7;
      VW = view.clientWidth || innerWidth * .5;
      var face = S * .75, zk = Math.sin(58 * Math.PI / 180);
      G = (VH * .84 - face - S * .3 * zk) / (zk * 6.6);
      G = clamp(G, T + 6, S * .34);
    }
    function closedZ(i) { return (6 - i) * (T + 2); }
    function openZ(i) { return (6 - i) * G + (i === 0 ? G * .6 : 0); }
    // keep the stack centred in the view: lift the scene by half the stack’s projected height
    function sceneY(open) {
      var zk = Math.sin(58 * Math.PI / 180), h = (open ? openZ(0) : closedZ(0)) * zk;
      return h / 2 - VH * .06;
    }
    var ideaPos = [];
    function placeIdeas() {
      // two loose columns either side of the stack, never over it
      var half = Math.ceil(ideas.length / 2), clear = S * .78;
      ideaPos = ideas.map(function (_, k) {
        var side = k % 2 ? 1 : -1, j = (k / 2) | 0, rows = side < 0 ? half : ideas.length - half;
        var fy = rows > 1 ? j / (rows - 1) : .5;                        // 0 → 1 top to bottom
        var x = side * Math.min(VW * .5 - 70, clear + 30 + Math.sin(fy * Math.PI) * VW * .06 + (j % 2) * 26);
        var y = (fy - .5) * VH * .78;
        return { x: x, y: y, rot: side * (2 + (k % 4) * 1.5) };
      });
    }
    measure(); placeIdeas();

    /* ---- scrubbed timeline ---- */
    var tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    tl.set({}, {}, 9.8);                                             // fix total length
    plates.forEach(function (p, i) {
      tl.fromTo(p, { z: function () { return closedZ(i); } }, { z: function () { return openZ(i); }, duration: 1.1, ease: "power3.inOut" }, .6 + (6 - i) * .015);
      tl.to(p, { z: function () { return closedZ(i) * .9; }, duration: 1.1, ease: "power3.inOut" }, 7.95 + i * .02);
    });
    tl.fromTo(scene, { y: function () { return sceneY(false); }, rotationX: 58, scale: 1 },
      { y: function () { return sceneY(true); }, scale: .96, duration: 1.1, ease: "power3.inOut" }, .6);
    tl.fromTo(spin, { rotationZ: -45 }, { rotationZ: -32, duration: 6.2 }, 1.6);          // a slow turn while you read
    tl.to(scene, { y: function () { return -VH * .02; }, rotationX: 0, scale: 1.02, duration: 1.2, ease: "power3.inOut" }, 8.0);
    tl.to(spin, { rotationZ: 0, duration: 1.2, ease: "power3.inOut" }, 8.0);

    ideas.forEach(function (el, k) {
      var at = .9 + (k % 7) * .05 + (k > 6 ? .08 : 0);
      tl.fromTo(el, { x: 0, y: 0, scale: 0, opacity: 0, rotation: 0 },
        { x: function () { return ideaPos[k].x; }, y: function () { return ideaPos[k].y; }, rotation: function () { return ideaPos[k].rot; },
          scale: 1, opacity: 1, duration: .9, ease: "expo.out" }, at);
      tl.to(el, { opacity: function () { return innerWidth < 901 ? .08 : .22; }, duration: .4 }, 2.1);                 // step back while the steps read
      tl.to(el, { opacity: 1, duration: .3 }, 3.8);                   // step 3 “We build”: the ideas light up
      tl.to(el, { opacity: function () { return innerWidth < 901 ? .08 : .22; }, duration: .3 }, 4.75);
      tl.to(el, { y: function () { return ideaPos[k].y + (k % 2 ? -14 : 14); }, duration: 5.8 }, 1.95);
      tl.to(el, { x: 0, y: 0, scale: 0, opacity: 0, rotation: 0, duration: .7, ease: "power2.in" }, 7.8 + (k % 5) * .04);
    });
    tl.fromTo(engines, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .6, ease: "power2.out" }, 8.9);

    /* ---- copy + slab states (discrete, from the timeline’s time) ---- */
    var state = null;
    function setState(s) {
      if (s === state) return;
      var prev = state; state = s;
      var show = s === "lede" ? lede : s === "fin" ? fin : steps[s];
      [lede, fin].concat(steps).forEach(function (el) {
        if (el !== show) { gsap.killTweensOf(el); gsap.set(el, { autoAlpha: 0 }); }
      });
      var down = typeof s === "number" && (prev === "lede" || (typeof prev === "number" && s > prev)) || s === "fin";
      gsap.killTweensOf(show);
      gsap.fromTo(show, { autoAlpha: 0, y: down ? 22 : -22 }, { autoAlpha: 1, y: 0, duration: .65, ease: "power3.out" });
      var parts = show.querySelectorAll("h3, p, .kw-step-n, .kw-tagline, .kw-cta");
      gsap.fromTo(parts, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .6, ease: "power3.out", stagger: .05 });
      plates.forEach(function (p, i) {
        var active = typeof s === "number" && i === s + 1;
        p.classList.toggle("is-active", active);
        p.classList.toggle("is-dim", typeof s === "number" && !active && i > 0);
        p.classList.toggle("is-above", typeof s === "number" && i < s + 1);   // layers above lift away to show the active one
      });
      if (railN) railN.textContent = s === "lede" ? "00" : s === "fin" ? "06" : ("0" + (s + 1)).slice(-2);
    }
    function render() {
      var t = tl.time();
      setState(t < 1.75 ? "lede" : t >= 8.15 ? "fin" : clamp(Math.floor(t - 1.8), 0, 5));
      if (railBar) railBar.style.transform = "scaleX(" + clamp((t - 1.8) / 6, 0, 1).toFixed(3) + ")";
    }
    tl.eventCallback("onUpdate", render);
    gsap.set(lede, { autoAlpha: 1 });

    var trig = ScrollTrigger.create({
      trigger: root, start: "top top",
      end: function () { return "+=" + (innerWidth < 901 ? 4.6 : 5.2) * innerHeight; },
      pin: stage, pinSpacing: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true,
      animation: tl,
      onRefreshInit: function () { measure(); placeIdeas(); }
    });
    render();

    // the nav link lands where the box has just opened
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href="#how-it-works"], a[href="#km-hiw"]');
      if (!a) return;
      e.preventDefault();
      window.scrollTo({ top: Math.round(trig.start + (1.9 / 9.8) * (trig.end - trig.start)), behavior: "smooth" });
    });

    (window.kmSort ? kmSort() : ScrollTrigger.sort()); ScrollTrigger.refresh();
  }
})();
