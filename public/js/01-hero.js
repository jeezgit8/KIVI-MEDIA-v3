(function () {
  "use strict";
  var root = document.getElementById("km-cine");
  if (!root || root.__kmc) return;
  root.__kmc = true;
  (function heroImage() {
    var src = (root.getAttribute("data-hero-img") || "").trim(), img = root.querySelector(".kmc-hero-img");
    if (!src || !img) return;
    img.src = src; img.alt = "Kivi Media"; img.hidden = false;
    root.classList.add("kmc--img");
    if ((root.getAttribute("data-hero-fit") || "") === "portrait") root.classList.add("kmc--portrait");
    if (/\.jpe?g(\?|#|$)/i.test(src)) root.classList.add("kmc--jpg");   // soft-edge a JPG so it melts into the dark
    img.onerror = function () { img.hidden = true; root.classList.remove("kmc--img", "kmc--jpg", "kmc--portrait"); };
  })();
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return; // keep static layout

  /* ---------- preloader: counter follows real loading (portrait, fonts, animation libraries), paced with an expo curve ---------- */
  var pre = document.getElementById("km-pre"), preOn = !!(pre && !pre.hidden), heroGo = null, heroPending = false, libsState = 0;
  var libProg = function () {};
  function startHero() { if (heroGo) heroGo(); else heroPending = true; }
  if (preOn) (function () {
    var nEl = pre.querySelector(".kmp-n"), bar = pre.querySelector(".kmp-bar"), skip = pre.querySelector(".kmp-skip");
    var t0 = performance.now(), shown = 0, done = false, R = { img: 0, font: 0, libs: 0 };
    var img = root.querySelector(".kmc-hero-img");
    var imgOk = function () { R.img = 1; };
    if (!img || img.hidden || (img.complete && img.naturalWidth)) imgOk(); else { img.addEventListener("load", imgOk, { once: true }); img.addEventListener("error", imgOk, { once: true }); }
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { R.font = 1; });
    libProg = function (v) { R.libs = Math.max(R.libs, v); };
    setTimeout(function () { R.img = R.font = R.libs = 1; }, 9000);                       // never hold the visitor hostage
    function frame(now) {
      if (done) return;
      var real = (R.img * .4 + R.font * .2 + R.libs * .4) * 100;
      var pace = 100 * (1 - Math.pow(2, -10 * Math.min(1, (now - t0) / 1650)));       // expo pacing: ~1.6 s when everything is ready
      shown += (Math.min(real, pace) - shown) * .16;
      if (real >= 100 && pace > 99.3 && shown > 99.3) shown = 100;
      nEl.textContent = ("00" + Math.round(shown)).slice(-3);
      bar.style.setProperty("--p", (shown / 100).toFixed(4));
      if (shown >= 100) { done = true; setTimeout(leave, 180); return; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    skip.addEventListener("click", function () { if (done) return; done = true; nEl.textContent = "100"; bar.style.setProperty("--p", 1); leave(); });
    function leave() {
      try { sessionStorage.setItem("kmPreSeen", "1"); } catch (e) {}
      pre.classList.add("kmp--out");                                                    // type + counter exit through their masks
      var w0 = Date.now();
      (function wait() {                                                                  // the shutters open once the hero is ready underneath
        if (libsState === 0 && Date.now() - w0 < 3000) return setTimeout(wait, 50);
        setTimeout(function () {
          pre.classList.add("kmp--lift");                                                 // five panels retract upward, staggered (expo.inOut)
          document.documentElement.classList.remove("kmp-lock");
          if (window.ScrollTrigger) ScrollTrigger.refresh();
          setTimeout(startHero, 260);                                                     // the hero starts while the curtain is still opening
          setTimeout(function () { pre.hidden = true; }, 1800);
        }, 420);
      })();
    }
  })();

  var LIBS = {
    gsap: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js",
    st: "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js",
    three: "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"
  };
  function load(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; s.async = false; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  var chain = Promise.resolve();
  if (!window.gsap) chain = chain.then(function () { return load(LIBS.gsap); });
  chain = chain.then(function () { libProg(.4); return window.ScrollTrigger ? 0 : load(LIBS.st); });
  chain = chain.then(function () { libProg(.7); return window.THREE ? 0 : load(LIBS.three).catch(function () {}); });
  chain.then(function () { init(); libsState = 1; libProg(1); })
       .catch(function () { libsState = -1; libProg(1); /* libraries blocked: static layout stays */ });

  /* ---------- helpers ---------- */
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function map(p, a, b) { return clamp((p - a) / (b - a)); }
  var E = {
    io: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    in: function (t) { return t * t * t; },
    expo: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  };
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function esc(c) { return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c; }

  function init() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    root.classList.remove("kmc--static");
    root.classList.add("kmc--live");

    var q = function (s) { return root.querySelector(s); };
    var stage = q(".kmc-stage"), core = q(".kmc-core"), title = q(".kmc-title"),
        lift = q(".kmc-lift"), meta = q(".kmc-meta"),
        prog = q(".kmc-progress i"), cta2 = q(".kmc-cta2"), s2 = q(".kmc-s2");
    var mobile = window.innerWidth < 768;

    /* ---------- text decode (scramble) ---------- */
    var GLY = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=<>/";
    function rg() { return GLY[(Math.random() * GLY.length) | 0]; }
    function paint(fx, p) {
      var t = fx._t, n = t.length, W = 9, head = p * (n + W), out = "";
      for (var i = 0; i < n; i++) {
        var c = t[i];
        if (i < head - W) out += esc(c);
        else if (i < head) {
          if (c === " ") out += " ";
          else { var r = Math.random(); out += r < .16 ? '<span class="kmc-g">▪</span>' : r < .3 ? '<span class="kmc-g">' + rg() + "</span>" : rg(); }
        } else break;
      }
      fx.innerHTML = out;
    }
    var fxs = [].slice.call(root.querySelectorAll(".kmc-fx"));
    fxs.forEach(function (fx) { fx._t = fx.getAttribute("data-text"); fx._p = 0; });
    function decode(fx, to, dur, delay) {
      if (fx._tw) fx._tw.kill();
      fx._tw = gsap.to(fx, { _p: to, duration: dur, delay: delay || 0, ease: to ? "none" : "power1.in", onUpdate: function () { paint(fx, fx._p); } });
    }
    var chapters = [].slice.call(root.querySelectorAll(".kmc-ch"));
    var blocks = chapters.concat([s2]);
    chapters.forEach(function (b) {
      [].forEach.call(b.querySelectorAll(".kmc-fx"), function (fx) {
        fx.innerHTML = fx._t.split(/\s+/).map(function (w) { return '<span class="kmc-wm"><span class="kmc-wi">' + w.split("").map(esc).join("") + "</span></span>"; }).join(" ");
      });
      gsap.set(b.querySelectorAll(".kmc-wi"), { yPercent: 112 });
    });
    function showChapter(b) {
      gsap.set(b, { opacity: 1, overwrite: true });
      gsap.fromTo(b.querySelectorAll(".kmc-wi"), { yPercent: 112 }, { yPercent: 0, duration: 1.05, ease: "expo.out", stagger: .012, overwrite: true });
    }
    function hideChapter(b) {
      gsap.to(b.querySelectorAll(".kmc-wi"), { yPercent: -112, duration: .5, ease: "power3.in", stagger: .004, overwrite: true });
      gsap.to(b, { opacity: 0, duration: .01, delay: .62, overwrite: true });
    }
    function showBlock(b) {
      if (chapters.indexOf(b) >= 0) return showChapter(b);
      gsap.to(b, { opacity: 1, duration: .25, overwrite: true });
      [].forEach.call(b.querySelectorAll(".kmc-fx"), function (fx, i) {
        decode(fx, 1, Math.min(1.5, Math.max(.45, fx._t.length * .011)), i * .18);
      });
    }
    function hideBlock(b) {
      if (chapters.indexOf(b) >= 0) return hideChapter(b);
      [].forEach.call(b.querySelectorAll(".kmc-fx"), function (fx) { decode(fx, 0, .38, 0); });
      gsap.to(b, { opacity: 0, duration: .3, delay: .3, overwrite: true });
    }
    var CH = [[.065, .22], [.24, .41], [.43, .585]];   // first chapter waits for the hero copy and cards to clear
    var current = -1;
    function setActive(i) {
      if (i === current) return;
      if (current >= 0) hideBlock(blocks[current]);
      current = i;
      if (i >= 0) showBlock(blocks[i]);
    }

    /* ---------- filmstrip cards: the three service photographs (shared by the 3D strip) ----------
       Order KEA → BAC → FSP. Photos are preloaded once and painted cover-cropped into the 512×310 card
       (no stretching, no overlays); until a photo has loaded its card is a plain dark tile. */
    var SCH = [
      { k: "KEA", src: "assets/image-10.jpg", fx: .44, fy: .30 },
      { k: "BAC", src: "assets/image-11.jpg", fx: .52, fy: .40 },
      { k: "FSP", src: "assets/image-12.jpg", fx: .40, fy: .34 }
    ];
    (function () {                           // take the exact URLs the showcase cards use (so WordPress media URLs work too)
      var imgs = root.querySelectorAll(".kmc-svc-media img");
      SCH.forEach(function (s, i) { if (imgs[i] && imgs[i].getAttribute("src")) s.src = imgs[i].currentSrc || imgs[i].src; });
    })();
    var photoWaiters = [];
    SCH.forEach(function (s) {
      var im = new Image(); im.decoding = "async"; s.img = im;
      im.onload = function () { s.ok = true; photoWaiters.forEach(function (f) { f(); }); };
      im.src = s.src;
    });
    function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
    function paintCard(x, s) {           // draws in 512×310 card units (scale the context for higher resolution)
      x.clearRect(0, 0, 512, 310);
      x.save(); rr(x, 2, 2, 508, 306, 16); x.clip();
      if (s.ok) {
        var iw = s.img.naturalWidth, ih = s.img.naturalHeight, k = Math.max(508 / iw, 306 / ih), dw = iw * k, dh = ih * k;
        x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
        x.drawImage(s.img, 2 + (508 - dw) * s.fx, 2 + (306 - dh) * s.fy, dw, dh);
      } else { x.fillStyle = "#12151b"; x.fillRect(0, 0, 512, 310); }
      x.restore();
    }

    /* ---------- WebGL scene ---------- */
    var gl = window.THREE ? buildGL() : null;

    function buildGL() {
      var T = window.THREE, canvas = q(".kmc-gl"), renderer;
      try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !mobile, alpha: true, powerPreference: "high-performance" }); }
      catch (e) { return null; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
      renderer.setClearColor(0x000000, 0);
      var scene = new T.Scene();
      scene.fog = new T.Fog(0x07080c, 9, 32);
      var cam = new T.PerspectiveCamera(42, 1, .1, 80);
      cam.position.set(0, 0, 12);
      scene.add(new T.AmbientLight(0xf2f4f8, .35));
      var key = new T.DirectionalLight(0xe8ecf4, 1.15); key.position.set(0, 8, 4); scene.add(key);
      var rim = new T.DirectionalLight(0xbfc8d6, .55); rim.position.set(-6, -2, -6); scene.add(rim);
      var R = rng(5);

      // glitter texture for the cubes
      var gc = document.createElement("canvas"); gc.width = gc.height = 128;
      var gx = gc.getContext("2d"); gx.fillStyle = "#1b1f27"; gx.fillRect(0, 0, 128, 128);
      for (var i = 0; i < 1100; i++) { var v = (40 + Math.random() * 170) | 0; gx.fillStyle = "rgb(" + ((v * .9) | 0) + "," + ((v * .94) | 0) + "," + v + ")"; gx.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); }
      var gtex = new T.CanvasTexture(gc);

      var world = new T.Group(); scene.add(world);
      var N = mobile ? 60 : 150, data = [];
      var cubes = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: gtex, color: 0x7d8390, roughness: .5, metalness: .55 }), N);
      cubes.instanceMatrix.setUsage(T.DynamicDrawUsage);
      var order = []; for (i = 0; i < N; i++) order.push(i);
      order.sort(function () { return R() - .5; });
      for (i = 0; i < N; i++) {
        var x = (R() * 2 - 1) * 15, y = (R() * 2 - 1) * 8.5, z = -22 + R() * 20;
        if (Math.abs(x) < 3.4 && Math.abs(y) < 3.2 && z > -10) x += (x < 0 ? -1 : 1) * 3.6;   // keep the title clear
        data.push({ x: x, y: y, z: z, s: .2 + R() * .55, th: order[i] / N * .95 - .06, sp: .12 + R() * .4, ax: R() * 2 - 1, ay: R() * 2 - 1, ph: R() * 6.28 });
      }
      world.add(cubes);

      // dust
      var D = mobile ? 260 : 700, pos = new Float32Array(D * 3);
      for (i = 0; i < D; i++) { pos[i * 3] = (R() * 2 - 1) * 16; pos[i * 3 + 1] = (R() * 2 - 1) * 9; pos[i * 3 + 2] = -24 + R() * 30; }
      var dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(pos, 3));
      var dust = new T.Points(dg, new T.PointsMaterial({ color: 0xc9ced8, size: .045, transparent: true, opacity: .55, depthWrite: false }));
      world.add(dust);

      // sphere with rim light. uNow (Section 2 “Then → Now”): the rim turns gold, a fine system grid lights up and a
      // scan band sweeps the surface — the same object, now running.
      var sphereU = { uNow: { value: 0 }, uT: { value: 0 }, uDive: { value: 0 } };
      var sphere = new T.Mesh(new T.SphereGeometry(1.7, 96, 64), new T.ShaderMaterial({
        uniforms: sphereU,
        vertexShader: "varying vec3 vN;varying vec2 vUv;varying vec3 vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
        fragmentShader: "uniform float uNow;uniform float uT;uniform float uDive;varying vec3 vN;varying vec2 vUv;varying vec3 vV;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec3 n=normalize(vN);float fr=pow(1.-max(dot(n,vV),0.),2.6);float dif=max(dot(n,normalize(vec3(.35,.85,.45))),0.);float g=h(floor(vUv*vec2(900.,450.)));vec3 col=vec3(.018,.02,.028)+dif*vec3(.05,.058,.075)+g*.03;vec3 gold=vec3(.776,1.,.239);col+=fr*mix(vec3(.55,.58,.64)*.85,vec3(.93,.94,.96),uNow);float la=abs(fract(vUv.y*16.)-.5),lo=abs(fract(vUv.x*32.)-.5);float grid=max(smoothstep(.465,.5,la),smoothstep(.47,.5,lo));float scan=exp(-pow((fract(vUv.y-uT*.05)-.5)*22.,2.));col+=uNow*gold*(grid*(.08+.22*uDive)*(.35+dif+fr)+scan*.13*(.25+dif));col=mix(col,vec3(.0275,.0314,.047),smoothstep(.86,1.,uDive));gl_FragColor=vec4(col,1.);}"
      }));
      sphere.position.set(0, -10, 0); sphere.visible = false;
      scene.add(sphere);

      // film-strip ribbon of the three schools, wrapped around the sphere
      var maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
      var texs = SCH.map(function () {
        var c = document.createElement("canvas"); c.width = 1024; c.height = 620;       // 2× card resolution: sharp photos on the strip
        var t = new T.CanvasTexture(c); t.anisotropy = Math.min(8, maxAniso); t.minFilter = T.LinearMipmapLinearFilter;
        return { c: c, t: t };
      });
      function drawCards() {
        texs.forEach(function (o, i) { var x = o.c.getContext("2d"); x.setTransform(2, 0, 0, 2, 0, 0); paintCard(x, SCH[i]); o.t.needsUpdate = true; });
      }
      drawCards();
      photoWaiters.push(drawCards);                                                    // repaint as each photo finishes loading

      var ribbon = new T.Group(); ribbon.visible = false; scene.add(ribbon);
      var K = 15, RAD = mobile ? 2.2 : 2.75, cardGeo = new T.PlaneGeometry(1.98, 1.2);
      var backMat = new T.MeshBasicMaterial({ color: 0x0b0d12, side: T.BackSide, fog: false });
      for (i = 0; i < K; i++) {
        var u = i / (K - 1), a = u * Math.PI * 3.2;
        var m = new T.Mesh(cardGeo, new T.MeshBasicMaterial({ map: texs[i % 3].t, side: T.FrontSide, transparent: true, fog: false }));
        m.add(new T.Mesh(cardGeo, backMat));          // dark back face, like the reference strip
        m.position.set(Math.cos(a) * RAD, (u - .5) * -6.6, Math.sin(a) * RAD);
        m.lookAt(m.position.x * 2, m.position.y, m.position.z * 2);
        ribbon.add(m);
      }

      function size() {
        var w = stage.clientWidth, h = stage.clientHeight;
        renderer.setSize(w, h, false);
        cam.aspect = w / h; cam.position.z = cam.aspect < .8 ? 15.5 : 12;
        cam.updateProjectionMatrix();
      }
      size();
      if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener("resize", size);

      var M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), P = new T.Vector3(), EU = new T.Euler();
      return function update(t, s) {
        var keep = map(s.P, .7, .78);
        for (var i = 0; i < N; i++) {
          var d = data[i], vis = Math.max(E.io(map(s.chaos, d.th, d.th + .12)), keep);
          P.set(d.x + Math.sin(t * .1 + d.ph) * .3, d.y + Math.sin(t * d.sp * .5 + d.ph) * .4, d.z);
          EU.set(t * d.sp * d.ax + d.ph, t * d.sp * d.ay + d.ph, t * d.sp * .3);
          Q.setFromEuler(EU); S.setScalar(Math.max(d.s * vis, 1e-4));
          M.compose(P, Q, S); cubes.setMatrixAt(i, M);
        }
        cubes.instanceMatrix.needsUpdate = true;
        cam.position.x = s.px * .45; cam.position.y = -s.py * .28; cam.lookAt(0, 0, 0);   // pointer parallax: the 3D world answers the mouse
        sphereU.uNow.value = s.now; sphereU.uT.value = t; sphereU.uDive.value = s.dive;
        world.position.z = s.push * 7 + s.dive * s.dive * 9;   // camera push through the scene (and on through the dive)
        world.rotation.z = s.push * .05;
        dust.rotation.y = t * .01;
        sphere.visible = s.rise > .001;
        sphere.position.y = -10 + s.rise * 10.15 + (cam.aspect < .8 ? 1.1 : 0);
        sphere.scale.setScalar(cam.aspect < .8 ? .82 - .16 * s.now : 1);   // phones: make room for the stacked Then/Now rows
        if (cam.aspect < .8) sphere.position.y -= s.now * .9;
        if (s.dive > 0) {                                                  // the dive: centre, then grow until the camera is inside the rim
          var dz = s.dive * s.dive * (3 - 2 * s.dive), base = sphere.scale.x;
          sphere.position.y *= 1 - dz;
          sphere.scale.setScalar(base + (6.6 - base) * Math.pow(s.dive, 2.2));
        }
        sphere.rotation.y = t * .05;
        ribbon.visible = s.ribbon > 0 && s.ribbon < 1;
        ribbon.position.y = 6.2 - s.ribbon * 12.4 + (cam.aspect < .8 ? 1.1 : 0);
        ribbon.rotation.set(0, -.6 + s.ribbon * 3.4, .22);
        renderer.render(scene, cam);
      };
    }

    /* ---------- hero entrance: letters rise through vertical masks, the portrait is revealed in front with a
       cinematic pull-back (108% → 100%), then the supporting copy rises. Starts as the preloader's shutters open
       (or straight away when the preloader has already played this session). ---------- */
    var scene = q(".kmc-scene"), bgtype = q(".kmc-bgtype"), bgIn = q(".kmc-bgtype-in"), coreIn = q(".kmc-core-in"), heroImg = q(".kmc-hero-img"), keyEl = q(".kmc-key"),
        letters = [].slice.call(root.querySelectorAll(".kmc-l"));
    var portrait = root.classList.contains("kmc--portrait");
    var metaIn = [], metaOut = [];
    [].slice.call(meta.children).forEach(function (el) {                 // editorial masks around each line of hero copy
      var m = document.createElement("span"), i = document.createElement("span"), o = document.createElement("span");
      m.className = "kmc-mm"; i.className = "kmc-mi"; o.className = "kmc-mo";
      meta.insertBefore(m, el); m.appendChild(i); i.appendChild(o); o.appendChild(el);
      metaIn.push(i); metaOut.push(o);
    });
    /* ---------- hero copy + floating outputs ---------- */
    var hero = q(".kmc-hero"), heroIn = [].slice.call(root.querySelectorAll(".kmc-hero .kmc-li")), heroOut = [].slice.call(root.querySelectorAll(".kmc-hero .kmc-lo"));
    var cards = [].slice.call(root.querySelectorAll(".kmc-oc")).map(function (el) {
      var r = el.getBoundingClientRect();
      return { el: el, inn: el.querySelector(".kmc-oc-in"), depth: parseFloat(el.getAttribute("data-depth")) || 1,
               dir: (r.left + r.width / 2) < window.innerWidth / 2 ? -1 : 1 };       // which side it flies out to
    });
    var calOn = root.querySelectorAll(".kmc-oc-grid i.on"), calNew = q(".kmc-oc-new"),
        typeFx = q(".kmc-oc-type"), waveBars = root.querySelectorAll(".kmc-oc-wave i"), vidBar = q(".kmc-oc-bar i");
    if (typeFx) { typeFx._t = typeFx.getAttribute("data-text"); typeFx._p = 0; typeFx.textContent = ""; }

    gsap.set(letters, { yPercent: 115, rotation: 4 });
    gsap.set(heroImg, { clipPath: "inset(100% 0% 0% 0%)", scale: 1.08, transformOrigin: "50% 100%" });
    gsap.set(metaIn, { yPercent: 115 });
    gsap.set(heroIn, { yPercent: 115 });
    gsap.set(cards.map(function (c) { return c.inn; }), { opacity: 0, y: 70, z: -260, rotationX: -28, scale: .86, transformOrigin: "50% 100%" });
    gsap.set(calOn, { "--f": 0 });
    if (calNew) gsap.set(calNew, { opacity: 0, x: -10 });
    gsap.set(keyEl, { opacity: 0 });
    var intro = gsap.timeline({ paused: true })
      .to(keyEl, { opacity: 1, duration: 1.8, ease: "power3.inOut" }, 0)
      .to(letters, { yPercent: 0, rotation: 0, duration: 1.6, ease: "expo.out", stagger: .055 }, .05)
      .to(heroImg, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.6, ease: "expo.inOut" }, .2)
      .to(heroImg, { scale: 1, duration: 2.6, ease: "expo.out" }, .2)
      .to(heroIn, { yPercent: 0, duration: 1.3, ease: "expo.out", stagger: .09 }, .8)                 // eyebrow → headline → sub → CTAs
      .to(cards.map(function (c) { return c.inn; }), { opacity: 1, y: 0, z: 0, rotationX: 0, scale: 1, duration: 1.7, ease: "expo.out", stagger: .16 }, 1.05)
      .to(calOn, { "--f": 1, duration: .55, ease: "back.out(2.6)", stagger: { each: .07, from: "random" } }, 1.75)   // the week fills up
      .to(calNew, { opacity: 1, x: 0, duration: .8, ease: "expo.out" }, 2.5)
      .add(function () { if (typeFx) decode(typeFx, 1, 1.5, 0); }, 2.1)                                  // the AI's reply types itself out
      .to(metaIn, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: .1 }, 1.25)
      .add(startIdle, 2.4);
    heroGo = function () { heroGo = null; intro.play(0); };
    if (!preOn || heroPending) heroGo();

    function startIdle() {                   // gentle life once everything has landed
      cards.forEach(function (c, i) {
        gsap.to(c.inn, { yPercent: i % 2 ? 3.5 : -3.5, rotationZ: i % 2 ? -.8 : .8, duration: 3.2 + i * .7, ease: "sine.inOut", yoyo: true, repeat: -1 });
      });
      if (waveBars.length) gsap.to(waveBars, { scaleY: function () { return .2 + Math.random() * .8; }, duration: .22, ease: "sine.inOut",
        stagger: { each: .025, repeat: -1, yoyo: true, repeatRefresh: true } });
      if (vidBar) gsap.fromTo(vidBar, { scaleX: .05 }, { scaleX: 1, duration: 9, ease: "none", repeat: -1 });
    }

    /* pointer parallax: cards drift by depth, the 3D camera follows (fine pointers only) */
    var ptr = { x: 0, y: 0 }, pp = { x: 0, y: 0 };
    if (window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      window.addEventListener("pointermove", function (e) { ptr.x = e.clientX / window.innerWidth * 2 - 1; ptr.y = e.clientY / window.innerHeight * 2 - 1; }, { passive: true });
    }

    /* ---------- Section 2 · Then / Now ---------- */
    var tn = q(".kmc-tn"), tnKeys = [].slice.call(root.querySelectorAll(".kmc-tn-k"));
    var tnRows = [].slice.call(root.querySelectorAll(".kmc-tn-row")).map(function (row) {
      return { row: row, then: row.querySelector(".kmc-tn-then"), x: row.querySelector(".kmc-tn-x"),
               link: row.querySelector(".kmc-tn-link"), fx: row.querySelector(".kmc-tn-now .kmc-fx") };
    });
    tnRows.forEach(function (r) { r.fx._p = -1; });
    var tnState = -1;

    /* ---------- scroll master (one pinned scene, scrubbed with inertia) ---------- */
    // The original choreography keeps its exact scroll distance (BASE screens); the showcase adds EXTRA screens after it.
    var BASE = function () { return window.innerWidth < 768 ? 6 : 7.5; }, EXTRA = function () { return window.innerWidth < 768 ? 2.8 : 3; };   // EXTRA: room for the three Then/Now rows
    var IRIS = function () { return window.innerWidth < 768 ? 1 : 1.15; };   // the dive into the sphere that hands over to Solutions
    var KX = (BASE() + EXTRA()) / BASE(), TK = (BASE() + EXTRA() + IRIS()) / (BASE() + EXTRA());
    var target = 0, P = 0, visible = true;
    ScrollTrigger.create({
      trigger: root, start: "top top",
      end: function () { KX = (BASE() + EXTRA()) / BASE(); TK = (BASE() + EXTRA() + IRIS()) / (BASE() + EXTRA()); return "+=" + (BASE() + EXTRA() + IRIS()) * window.innerHeight; },
      pin: stage, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (st) { target = st.progress; }
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(root);

    function apply(PRa, t) {
      var PR = Math.min(1, PRa * TK);         // the original + showcase progress; the dive runs after it
      var dive = map(PRa, 1 / TK, 1);
      var P = Math.min(1, PR * KX);          // original timeline progress — unchanged mapping
      var Q = map(PR, 1 / KX, 1);           // showcase progress (after the filmstrip has gone)
      var chaos = 0;                          // hero no longer fills the 3D scene with drifting cubes (Section 2 still brings its own in)
      var sink = E.in(map(P, .6, .69));
      var heroUI = 1 - E.in(map(P, .56, .62));
      var push = E.io(map(P, .6, .76));
      pp.x += (ptr.x - pp.x) * .06; pp.y += (ptr.y - pp.y) * .06;
      var s = { P: P, chaos: chaos, push: push, rise: E.out(map(P, .72, .83)), ribbon: map(P, .79, .975),
                now: E.io(map(Q, .1, .78)), px: pp.x, py: pp.y, dive: dive };
      var ui = 1 - E.in(map(dive, 0, .32));     // Section 2's copy clears as the dive begins

      // ---- hero copy leaves upward through its masks; the output cards fly past the camera ----
      var hx = E.in(map(P, .004, .045));
      for (var h = 0; h < heroOut.length; h++) heroOut[h].style.transform = "translate3d(0," + (-hx * 115).toFixed(1) + "%,0)";
      hero.style.visibility = hx > .995 ? "hidden" : "visible";
      hero.style.pointerEvents = hx > .3 ? "none" : "";
      var cx = E.in(map(P, .002, .055));
      for (var c = 0; c < cards.length; c++) {
        var cd = cards[c], dp = cd.depth;
        cd.el.style.transform = "translate3d(" + (pp.x * dp * 16 + cd.dir * cx * window.innerWidth * .22).toFixed(1) + "px," +
          (pp.y * dp * 11 - cx * 140 * dp).toFixed(1) + "px,0) rotateY(" + (pp.x * dp * 7 + cd.dir * cx * 18).toFixed(2) + "deg) rotateX(" +
          (-pp.y * dp * 6).toFixed(2) + "deg) scale(" + (1 + cx * .55 * dp).toFixed(4) + ")";
        cd.el.style.opacity = (1 - cx).toFixed(3);
        cd.el.style.filter = cx > .001 ? "blur(" + (cx * 9).toFixed(1) + "px)" : "";
        cd.el.style.visibility = cx > .995 ? "hidden" : "visible";
      }

      core.style.transform = "translate(-50%," + (portrait ? "0%" : mobile ? "-62%" : "-46%") + ")";

      // ---- hero depth: each layer moves at its own speed (background slowest, type faster, portrait barely) ----
      var cam = map(P, 0, .56), ex = map(P, .56, .7), phEx = E.in(map(P, .58, .7));
      keyEl.style.transform = "translate3d(0," + (-cam * 2).toFixed(2) + "vh,0)";
      var sceneOp = 1 - E.in(map(P, .6, .7));                                                                   // the whole hero layer stack clears before Section 2 rises
      scene.style.opacity = sceneOp.toFixed(3); scene.style.visibility = sceneOp < .005 ? "hidden" : "visible";
      bgIn.style.transform = "translate3d(0," + (-cam * 9 - Math.pow(ex, 1.7) * 100).toFixed(2) + "vh,0)";     // exit: type travels up and out
      bgtype.style.opacity = (1 - .62 * E.io(map(P, .02, .1))).toFixed(3);                                     // steps back so chapter copy stays readable
      coreIn.style.transform = "translate3d(0," + (-cam * 2.5 + phEx * 16).toFixed(2) + "vh,0) scale(" + (1 + .02 * cam - .05 * phEx).toFixed(4) + ")";
      coreIn.style.opacity = (1 - phEx).toFixed(3);
      meta.style.transform = "translate3d(0," + (-cam * 3).toFixed(2) + "vh,0)";
      for (var mo = 0; mo < metaOut.length; mo++) metaOut[mo].style.transform = "translate3d(0," + (-(1 - heroUI) * 115).toFixed(1) + "%,0)";

      lift.style.opacity = ((.12 + .82 * chaos) * (1 - map(P, .62, .72))).toFixed(3);

      meta.style.visibility = heroUI < .01 ? "hidden" : "visible";
      prog.style.transform = "scaleY(" + P.toFixed(4) + ")";
      var ctaOn = map(P, .82, .86);
      cta2.style.opacity = (ctaOn * ui).toFixed(3);
      s2.style.filter = ui < 1 ? "opacity(" + ui.toFixed(3) + ")" : "";
      prog.parentNode.style.opacity = ui.toFixed(3);
      cta2.style.pointerEvents = ctaOn * ui > .5 ? "auto" : "none";
      cta2.style.visibility = ctaOn < .01 ? "hidden" : "visible";

      var idx = -1;
      for (var k = 0; k < CH.length; k++) if (P >= CH[k][0] && P < CH[k][1]) idx = k;
      if (P >= .76) idx = 3;
      setActive(idx);

      // Then / Now: per row — rise, strike the “then”, draw the gold line through the sphere, decode the “now”.
      // Scrubbed by scroll, fully reversible.
      if (Q > 0 || tnState !== 0) {
        var kc = E.out(map(Q, 0, .12));
        for (var k2 = 0; k2 < tnKeys.length; k2++) { tnKeys[k2].style.opacity = kc.toFixed(3); tnKeys[k2].style.transform = "translateY(" + ((1 - kc) * 14).toFixed(1) + "px)"; }
        for (var i = 0; i < tnRows.length; i++) {
          var r = tnRows[i], st0 = .06 + i * .17;
          var rise = E.out(map(Q, st0, st0 + .12)), strike = E.io(map(Q, st0 + .08, st0 + .18)),
              line = E.io(map(Q, st0 + .12, st0 + .27)), dec = map(Q, st0 + .19, st0 + .33);
          r.row.style.opacity = rise.toFixed(3);
          r.row.style.transform = "translateY(" + ((1 - rise) * 34).toFixed(1) + "px)";
          r.x.style.transform = "scaleX(" + strike.toFixed(4) + ")";
          r.then.style.opacity = (1 - .5 * strike).toFixed(3);
          r.link.style.transform = "scaleX(" + line.toFixed(4) + ")";
          if (dec !== r.fx._p) { r.fx._p = dec; paint(r.fx, dec); }
        }
        tn.style.visibility = Q > .001 && ui > .005 ? "visible" : "hidden";
        tn.style.opacity = ui.toFixed(3);
        tn.style.transform = ui < 1 ? (mobile ? "" : "translateY(-50%) ") + "scale(" + (1 + .08 * (1 - ui)).toFixed(4) + ")" : "";
        tnState = Q > 0 ? 1 : 0;
      }

      if (gl) gl(t, s);
    }

    gsap.ticker.add(function (time, dt) {
      P += (target - P) * Math.min(1, (dt || 16) * .0065);    // inertia, ~scrub: 1
      if (Math.abs(target - P) < 1e-5) P = target;
      if (visible) apply(P, time);
    });
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }
})();
