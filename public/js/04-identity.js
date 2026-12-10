/* =====================================================================
   KIVI MEDIA — Section 5 “The Kivi Media Identity”  (#km-brand)
   One pinned stage, one scroll-scrubbed master (with Section 2-style inertia):
   00 portal hand-off from Section 4: the circular photo dissolves into the sphere, which moves forward
   01 centered 3D entrance (sphere + brand filmstrip)
   → 3D-to-2D morph: the five colour cards fly out of the strip into the palette columns
   02 Color palette (architectural shutters, interactive)
   → chromatic curtain: Signature Gold fills the screen, then slides away
   03 Typography (layered masks, character staggers, weight motion, interactive)
   → typographic mask: the camera travels through the gold “a”, which settles into black
   04 Brand personality: one word at a time (Creative. Authentic. Purposeful. Connected.)
   → Section 6 (Testimonials) continues in the same black.
   Reuses the GSAP / ScrollTrigger / Three.js already loaded by the hero block.
===================================================================== */
(function () {
  "use strict";
  var root = document.getElementById("km-brand");
  if (!root || root.__kb) return;
  root.__kb = true;

  var q = function (s, el) { return (el || root).querySelector(s); };
  var qa = function (s, el) { return [].slice.call((el || root).querySelectorAll(s)); };
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function map(p, a, b) { return clamp((p - a) / (b - a)); }
  var E = {
    io: function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    out: function (t) { return 1 - Math.pow(1 - t, 3); },
    in: function (t) { return t * t * t; },
    expo: function (t) { return t === 0 ? 0 : Math.pow(2, 10 * t - 10); }
  };
  var touch = window.matchMedia && matchMedia("(hover: none)").matches;

  /* ---------------- split text into characters (masked reveals) ---------------- */
  qa("[data-split]").forEach(function (el) {
    var txt = el.textContent; el.setAttribute("aria-label", txt);
    el.innerHTML = txt.split("").map(function (c) {
      return c === " " ? " " : '<span class="kb-ch" aria-hidden="true">' + c.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>";
    }).join("");
  });

  /* ---------------- interactions (independent of the scroll timeline) ---------------- */
  (function interactions() {
    var live = q(".kb-live");
    qa(".kb-hex").forEach(function (b) {
      var original = b.textContent;
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var hex = b.getAttribute("data-hex");
        function done() {
          b.textContent = "Copied"; if (live) live.textContent = hex + " copied to clipboard";
          clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = original; }, 1300);
        }
        function fallback() {
          var ta = document.createElement("textarea"); ta.value = hex; ta.setAttribute("readonly", "");
          ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); done(); } catch (e2) { /* leave the code visible to copy by hand */ }
          ta.remove();
        }
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(hex).then(done, fallback); else fallback(); }
        catch (err) { fallback(); }
      });
    });
    var sw = qa(".kb-swatch");
    sw.forEach(function (s) {
      s.addEventListener("click", function () {
        if (!touch) return;
        var on = !s.classList.contains("is-active");
        sw.forEach(function (o) { o.classList.remove("is-active"); });
        if (on) s.classList.add("is-active");
      });
    });
    qa(".kb-spec").forEach(function (card) {
      var ws = card.getAttribute("data-weights").split(","), names = qa(".kb-spec-w span", card), aas = qa(".kb-aa", card), i = 0, timer = null;
      function setW(k) {
        aas.forEach(function (a) { a.style.opacity = ".55"; });
        setTimeout(function () { aas.forEach(function (a) { a.style.fontWeight = ws[k]; a.style.opacity = ""; }); }, 120);
        names.forEach(function (n, j) { n.classList.toggle("is-on", j === k); });
      }
      function start() { if (timer) return; card.classList.add("is-active"); i = 0; setW(0); timer = setInterval(function () { i = (i + 1) % ws.length; setW(i); }, 650); }
      function stop() { clearInterval(timer); timer = null; card.classList.remove("is-active"); aas.forEach(function (a) { a.style.fontWeight = ""; a.style.opacity = ""; }); names.forEach(function (n) { n.classList.remove("is-on"); }); }
      if (!touch) { card.addEventListener("mouseenter", start); card.addEventListener("mouseleave", stop); }
      card.addEventListener("focus", start); card.addEventListener("blur", stop);
      card.addEventListener("click", function () { if (touch) { if (timer) stop(); else start(); } });
    });
  })();

  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;   // static layout stays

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

  /* ---------------- filmstrip panels (no logo panels) ---------------- */
  var BRAND = [
    { type: "color", name: "Cinematic Black", hex: "#0B0A09", ink: "#F3EDE4" },
    { type: "type", family: "Poppins", weights: ["Regular", "Medium", "SemiBold", "Bold"], w: 700 },
    { type: "color", name: "Warm Ivory", hex: "#F3EDE4", ink: "#14110E" },
    { type: "headline" },
    { type: "color", name: "Signature Gold", hex: "#E7B46A", ink: "#14110E" },
    { type: "type", family: "JetBrains Mono", weights: ["Regular", "Medium"], w: 500 },
    { type: "color", name: "Deep Ink", hex: "#14110E", ink: "#F3EDE4" },
    { type: "words" },
    { type: "color", name: "Muted Sand", hex: "#BDB4A7", ink: "#14110E" },
    { type: "word", text: "Creative" }
  ];
  var COLOR_IDX = [0, 2, 4, 6, 8];
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function paintPanel(x, p) {
    x.clearRect(0, 0, 512, 310);
    var bg = p.type === "color" ? p.hex : p.type === "word" ? "#0B0A09" : "#14110E";
    var light = p.type === "color" && p.ink === "#14110E";
    x.fillStyle = bg; rr(x, 4, 4, 504, 302, 18); x.fill();
    if (p.type === "words" || p.type === "word") {
      var g = x.createLinearGradient(0, 0, 512, 310); g.addColorStop(0, "rgba(231,180,106,.32)"); g.addColorStop(.6, "rgba(231,180,106,0)");
      x.fillStyle = g; rr(x, 4, 4, 504, 302, 18); x.fill();
    }
    x.strokeStyle = light ? "rgba(20,17,14,.22)" : "rgba(239,232,220,.55)"; x.lineWidth = 3; rr(x, 4, 4, 504, 302, 18); x.stroke();
    var lab = { color: "COLOR", type: "TYPEFACE", headline: "TYPOGRAPHY", words: "PERSONALITY", word: "PERSONALITY" }[p.type];
    x.globalAlpha = .72; x.fillStyle = light ? "#14110E" : "#F3EDE4"; x.font = "500 16px 'JetBrains Mono', monospace";
    x.fillText("KIVI MEDIA  /  " + lab, 36, 54); x.globalAlpha = 1;
    if (p.type === "color") {
      x.fillStyle = p.ink; x.font = "600 40px Poppins, sans-serif"; x.fillText(p.name, 36, 222);
      x.font = "500 22px 'JetBrains Mono', monospace"; x.globalAlpha = .85; x.fillText(p.hex, 36, 262); x.globalAlpha = 1;
    } else if (p.type === "type") {
      x.fillStyle = "#F3EDE4"; x.font = p.w + " 150px '" + p.family + "', sans-serif";
      var wA = x.measureText("A").width; x.fillText("A", 32, 236); x.fillStyle = "#E7B46A"; x.fillText("a", 32 + wA, 236);
      x.fillStyle = "#F3EDE4"; x.font = "600 26px '" + p.family + "', sans-serif"; x.fillText(p.family, 300, 120);
      x.font = "400 14px 'JetBrains Mono', monospace"; x.fillStyle = "#BDB4A7";
      p.weights.forEach(function (w, i) { x.fillText(w.toUpperCase(), 300, 156 + i * 22); });
      x.font = "400 15px '" + p.family + "', monospace"; x.fillStyle = "#EFE8DC"; x.fillText("ABCDEFG abcdefg 0123456789", 36, 280);
    } else if (p.type === "headline") {
      x.fillStyle = "#F3EDE4"; x.font = "600 46px Poppins, sans-serif"; x.fillText("The art of", 36, 158); x.fillText("expression", 36, 210);
      var we = x.measureText("expression").width; x.fillStyle = "#E7B46A"; x.fillText(".", 36 + we, 210);
      x.font = "400 14px 'JetBrains Mono', monospace"; x.fillStyle = "#BDB4A7"; x.fillText("POPPINS SEMIBOLD · 600", 36, 270);
    } else if (p.type === "words") {
      x.font = "600 34px Poppins, sans-serif";
      ["Creative", "Authentic", "Purposeful", "Connected"].forEach(function (wd, i) {
        x.fillStyle = "#F3EDE4"; x.fillText(wd, 36, 112 + i * 46); var ww = x.measureText(wd).width; x.fillStyle = "#E7B46A"; x.fillText(".", 36 + ww, 112 + i * 46);
      });
    } else if (p.type === "word") {
      x.fillStyle = "#E7B46A"; x.font = "700 72px Poppins, sans-serif"; x.fillText(p.text, 36, 200);
      var w2 = x.measureText(p.text).width; x.fillStyle = "#F3EDE4"; x.fillText(".", 36 + w2, 200);
    }
  }

  /* ---------------- the Section 5 3D scene (independent of Section 2's) ---------------- */
  var R0 = .7;                                    // filmstrip position where the 3D-to-2D morph takes over
  function buildGL(stage, canvas, phone, targetsFn) {
    var T = window.THREE, renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !phone, alpha: true, powerPreference: "high-performance" }); }
    catch (e) { return null; }
    var pr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    renderer.setPixelRatio(pr); renderer.setClearColor(0x000000, 0);
    var scene = new T.Scene(); scene.fog = new T.Fog(0x0b0a09, 9, 32);
    var cam = new T.PerspectiveCamera(42, 1, .1, 80); cam.position.set(0, 0, 12);
    scene.add(new T.AmbientLight(0xfff1dc, .35));
    var key = new T.DirectionalLight(0xffd9a3, 1.1); key.position.set(0, 8, 4); scene.add(key);
    var seed = 9; function R() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    var world = new T.Group(), i; scene.add(world);
    var D = phone ? 220 : 520, pos = new Float32Array(D * 3);
    for (i = 0; i < D; i++) { pos[i * 3] = (R() * 2 - 1) * 16; pos[i * 3 + 1] = (R() * 2 - 1) * 9; pos[i * 3 + 2] = -24 + R() * 30; }
    var dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(pos, 3));
    var dm = new T.PointsMaterial({ color: 0xd8cbb6, size: .045, transparent: true, opacity: 0, depthWrite: false });
    var dust = new T.Points(dg, dm); world.add(dust);
    var gc = document.createElement("canvas"); gc.width = gc.height = 64; var gx = gc.getContext("2d"); gx.fillStyle = "#26231f"; gx.fillRect(0, 0, 64, 64);
    for (i = 0; i < 300; i++) { var v = (40 + R() * 170) | 0; gx.fillStyle = "rgb(" + v + "," + ((v * .94) | 0) + "," + ((v * .86) | 0) + ")"; gx.fillRect(R() * 64, R() * 64, 1, 1); }
    var N = phone ? 16 : 36, cubes = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ map: new T.CanvasTexture(gc), color: 0x8d847a, roughness: .5, metalness: .55 }), N), cd = [];
    for (i = 0; i < N; i++) { var cx = (R() * 2 - 1) * 15, cy = (R() * 2 - 1) * 8.5, cz = -22 + R() * 18; if (Math.abs(cx) < 4.5 && Math.abs(cy) < 3.6) cx += cx < 0 ? -5 : 5; cd.push({ x: cx, y: cy, z: cz, s: .2 + R() * .45, sp: .12 + R() * .35, ph: R() * 6.28 }); }
    world.add(cubes);
    // centered sphere: same rim-lit look; emerges from darkness (uB) and fades into the background (uA)
    var sphere = new T.Mesh(new T.SphereGeometry(1.7, 96, 64), new T.ShaderMaterial({
      uniforms: { uA: { value: 1 }, uB: { value: 0 } }, transparent: true,
      vertexShader: "varying vec3 vN;varying vec2 vUv;varying vec3 vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
      fragmentShader: "uniform float uA,uB;varying vec3 vN;varying vec2 vUv;varying vec3 vV;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec3 n=normalize(vN);float fr=pow(1.-max(dot(n,vV),0.),2.6);float dif=max(dot(n,normalize(vec3(.35,.85,.45))),0.);float g=h(floor(vUv*vec2(900.,450.)));vec3 col=vec3(.028,.026,.024)+dif*vec3(.075,.068,.06)+g*.03;col+=fr*vec3(.72,.6,.42)*.85;gl_FragColor=vec4(col*uB,uA);}"
    }));
    sphere.visible = false; scene.add(sphere);
    // filmstrip textures
    var texs = BRAND.map(function () { var c = document.createElement("canvas"); c.width = 1024; c.height = 620; var t = new T.CanvasTexture(c); t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return { c: c, t: t }; });
    function paintAll() { texs.forEach(function (o, k) { var x = o.c.getContext("2d"); x.setTransform(2, 0, 0, 2, 0, 0); paintPanel(x, BRAND[k]); o.t.needsUpdate = true; }); }
    paintAll();
    if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("600 40px Poppins"), document.fonts.load("700 150px Poppins"), document.fonts.load("500 22px 'JetBrains Mono'")]).then(paintAll).catch(function () {});
    var ribbon = new T.Group(); ribbon.visible = false; scene.add(ribbon);
    var K = 15, RAD = phone ? 2.2 : 2.75, geo = new T.PlaneGeometry(1.98, 1.2), cards = [];
    for (i = 0; i < K; i++) {
      var u = i / (K - 1), a = u * Math.PI * 3.2;
      var m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: texs[i % texs.length].t, side: T.FrontSide, transparent: true, fog: false }));
      m.add(new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0x141210, side: T.BackSide, transparent: true, fog: false })));
      m.position.set(Math.cos(a) * RAD, (u - .5) * -6.6, Math.sin(a) * RAD);
      m.lookAt(m.position.x * 2, m.position.y, m.position.z * 2);
      ribbon.add(m); cards.push(m);
    }
    // morph proxies: one per palette colour (card texture + a rounded colour face that takes over)
    var proxies = COLOR_IDX.map(function (bi) {
      var pm = new T.Mesh(geo, new T.MeshBasicMaterial({ map: texs[bi].t, transparent: true, fog: false, depthTest: false }));
      var faceC = document.createElement("canvas"), faceT = new T.CanvasTexture(faceC);
      var face = new T.Mesh(new T.PlaneGeometry(1.98, 1.2), new T.MeshBasicMaterial({ map: faceT, transparent: true, opacity: 0, fog: false, depthTest: false }));
      face.position.z = .002; pm.add(face); pm.visible = false; pm.renderOrder = 10; face.renderOrder = 11; scene.add(pm);
      return { mesh: pm, face: face, faceC: faceC, faceT: faceT, hex: BRAND[bi].hex, bi: bi, card: -1, p0: new T.Vector3(), q0: new T.Quaternion(), s0: new T.Vector3() };
    });
    var OX = 0, OY = 0, SS = 1, FA = 1.2, FB = 2.3, snap = false, faceKey = "";
    function size() {
      var w = stage.clientWidth, h = stage.clientHeight;
      renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = cam.aspect < .8 ? 15.5 : 12; cam.updateProjectionMatrix();
      OX = 0; OY = 0; SS = cam.aspect < .8 ? .82 : 1;                      // exact viewport centre on every screen
      FA = 99; FB = 100;                                                   // no headline above the sphere any more: cards stay fully visible
      snap = false; faceKey = "";
    }
    size();
    if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener("resize", size);
    function placeRibbon(r) { ribbon.position.set(OX, 6.2 - r * 12.4 + OY, 0); ribbon.rotation.set(0, -.6 + r * 3.4, .22); }
    function takeSnapshot() {                                             // world pose of every card at the hand-off point
      placeRibbon(R0); ribbon.updateMatrixWorld(true);
      proxies.forEach(function (px) {
        var best = -1, bz = -1e9;
        for (var c = 0; c < K; c++) if (c % BRAND.length === px.bi) {
          var wp = new T.Vector3(); cards[c].getWorldPosition(wp);
          if (wp.z > bz) { bz = wp.z; best = c; }
        }
        px.card = best; cards[best].matrixWorld.decompose(px.p0, px.q0, px.s0);
      });
      snap = true;
    }
    var M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), P = new T.Vector3(), EU = new T.Euler(), QI = new T.Quaternion(), V = new T.Vector3();
    return function update(t, s) {
      var vis = s.rise * (1 - s.fade);
      for (var k = 0; k < N; k++) {
        var d = cd[k];
        P.set(d.x + Math.sin(t * .1 + d.ph) * .3, d.y + Math.sin(t * d.sp * .5 + d.ph) * .4, d.z);
        EU.set(t * d.sp + d.ph, t * d.sp * .7 + d.ph, t * d.sp * .3); Q.setFromEuler(EU); S.setScalar(Math.max(d.s * vis, 1e-4));
        M.compose(P, Q, S); cubes.setMatrixAt(k, M);
      }
      cubes.instanceMatrix.needsUpdate = true;
      // subtle camera movement + depth parallax (eases out before the morph so the 2D targets line up)
      var drift = 1 - s.morph;
      cam.position.x = Math.sin(t * .12) * .18 * drift; cam.position.y = Math.cos(t * .1) * .1 * drift;
      cam.lookAt(0, 0, 0);
      world.position.z = s.push * 4; dust.rotation.y = t * .01; dm.opacity = .5 * s.env * (1 - s.fade * .6);
      // sphere: emerges from darkness at the exact centre, fades into the background during the morph
      if (s.sph != null) {                                     // portal hand-off: already centred behind the photo, lit up, then moves forward
        sphere.visible = s.fade < .999;
        sphere.position.set(OX, OY, 0);
        sphere.scale.setScalar(SS * (.85 + .15 * s.sph) * (1 - s.fade * .25));
        sphere.material.uniforms.uB.value = s.lit;
      } else {
        sphere.visible = s.rise > .001 && s.fade < .999;
        sphere.position.set(OX, OY - 2.6 * (1 - s.rise), 0);
        sphere.scale.setScalar(SS * (.9 + .1 * s.rise) * (1 - s.fade * .25));
        sphere.material.uniforms.uB.value = E.out(s.rise);
      }
      sphere.rotation.y = t * .05; sphere.material.uniforms.uA.value = 1 - s.fade;
      // filmstrip (original path) → frozen at the hand-off while the morph runs
      var r = s.morph > 0 ? R0 : s.ribbon;
      ribbon.visible = r > 0 && r < 1;
      placeRibbon(r);
      if (s.morph > 0 && !snap) takeSnapshot();
      var others = 1 - E.out(map(s.morph, 0, .45));
      for (var c = 0; c < K; c++) {
        var cm = cards[c], wy = ribbon.position.y + cm.position.y * .976 + cm.position.x * .218;
        var op = 1 - map(wy, FA, FB);
        var chosen = s.morph > 0 && proxies.some(function (px) { return px.card === c; });
        if (s.morph > 0) op *= chosen ? 0 : others;
        cm.material.opacity = op; cm.children[0].material.opacity = op; cm.visible = op > .01;
      }
      // 3D-to-2D morph: the five colour cards fly into the palette columns
      var showP = s.morph > 0 && s.morph < 1;
      if (showP) {
        var rects = targetsFn(), W = stage.clientWidth, H = stage.clientHeight, Zt = 3;
        var dist = cam.position.z - Zt, Hw = 2 * dist * Math.tan(T.MathUtils ? T.MathUtils.degToRad(cam.fov / 2) : cam.fov * Math.PI / 360), Ww = Hw * cam.aspect;
        var key2 = rects.map(function (rc) { return Math.round(rc.w) + "x" + Math.round(rc.h); }).join("|");
        proxies.forEach(function (px, n) {
          var rc = rects[n], e = E.io(clamp(s.morph * 1.08 - n * .02));
          if (key2 !== faceKey) {                                             // rounded colour face, sized to the column
            px.faceC.width = Math.max(8, Math.round(rc.w)); px.faceC.height = Math.max(8, Math.round(rc.h));
            var fx = px.faceC.getContext("2d"); fx.clearRect(0, 0, px.faceC.width, px.faceC.height); fx.fillStyle = px.hex;
            rr(fx, 0, 0, px.faceC.width, px.faceC.height, Math.min(12, rc.w / 4)); fx.fill(); px.faceT.needsUpdate = true;
          }
          var tx = ((rc.x + rc.w / 2) / W - .5) * Ww, ty = (.5 - (rc.y + rc.h / 2) / H) * Hw;
          V.set(tx, ty, Zt);
          px.mesh.position.lerpVectors(px.p0, V, e); px.mesh.position.z += Math.sin(e * Math.PI) * 1.1;
          px.mesh.quaternion.copy(px.q0).slerp(QI, e);
          px.mesh.scale.set(px.s0.x + (rc.w / W * Ww / 1.98 - px.s0.x) * e, px.s0.y + (rc.h / H * Hw / 1.2 - px.s0.y) * e, 1);
          px.face.material.opacity = E.io(map(e, .4, .9));
          px.mesh.visible = true;
        });
        faceKey = key2;
      } else proxies.forEach(function (px) { px.mesh.visible = false; });
      renderer.render(scene, cam);
    };
  }

  /* ---------------- init ---------------- */
  function init() {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.remove("kb--static"); root.classList.add("kb--live");
    var stage = q(".kb-stage"), frame = q(".kb-frame"), canvas = q(".kb-gl"), glow = q(".kb-glow"), veil = q(".kb-veil"),
        pal = q(".kb-st--pal"), palHead = qa(".kb-st--pal .kb-sh .kb-m > span"), swatches = qa(".kb-swatch"), gold = q(".kb-swatch--gold"),
        curtain = q(".kb-curtain"), curAa = q(".kb-curtain-aa"),
        typ = q(".kb-st--type"), typHead = qa(".kb-st--type .kb-sh .kb-m > span"), aaOut = q(".kb-aa--outline"), aaFill = q(".kb-aa--fill"),
        primary = q(".kb-spec--primary"), pMeta = q(".kb-spec--primary .kb-spec-meta"), pNames = qa(".kb-spec--primary .kb-spec-w span"),
        rows = qa(".kb-row"), mono = q(".kb-spec--mono"), glyphLines = qa(".kb-glyphs"),
        pers = q(".kb-st--pers"), words = qa(".kb-word"),
        clipText = document.getElementById("kbLetterText");
    var swLabels = swatches.map(function (s) { return qa(".kb-sw-info .kb-m > *", s); });
    var swNum = swatches.map(function (s) { return q(".kb-sw-i", s); });
    var rowChars = rows.map(function (r) { return qa(".kb-ch", r); });
    var glyphChars = glyphLines.map(function (g) { return qa(".kb-ch", g); });
    var phone = window.innerWidth < 768;

    function targets() {                                  // lower half of each palette column = where the flying cards land
      var fr = frame.getBoundingClientRect();
      return swatches.map(function (s) { var b = s.getBoundingClientRect(); return { x: b.left - fr.left, y: b.top - fr.top + b.height * .5, w: b.width, h: b.height * .5 }; });
    }
    var gl = window.THREE ? buildGL(stage, canvas, phone, targets) : null;
    if (!gl) canvas.style.display = "none";

    /* ---- portal hand-off from Section 4 (only when Section 4's animated layout is live) ----
       This section starts exactly where Section 4's pin ends (no ivory gap, no extra scroll): it overlaps Section 4's last
       screen and stays hidden until its own pin begins. It then opens on the same circular portal Section 4 ended on. */
    var prevS = document.getElementById("km-s34"), prevStage = prevS && prevS.querySelector(".k34-stage");
    var portalMode = !!(gl && prevS && prevS.classList.contains("k34--live") && prevStage && root.previousElementSibling === prevS);   // only when Section 4 sits directly before us (Industries now sits between)
    var portal = null, pImg = null;
    if (portalMode) {
      var lastImgs = prevS.querySelectorAll(".k34-slide-img"), src = lastImgs.length ? lastImgs[lastImgs.length - 1] : null;
      portal = document.createElement("div"); portal.className = "kb-portal"; portal.setAttribute("aria-hidden", "true");
      portal.innerHTML = '<img alt="" decoding="async"><i class="kb-portal-dim"></i>';
      pImg = portal.querySelector("img");
      if (src) {
        pImg.src = src.currentSrc || src.src; pImg.style.objectPosition = src.style.getPropertyValue("--op") || "50% 50%";
        pImg.setAttribute("data-op", src.style.getPropertyValue("--op") || "50% 50%"); pImg.setAttribute("data-focus", src.getAttribute("data-focus") || "");
      }
      veil.parentNode.insertBefore(portal, veil.nextSibling);
      root.classList.add("kb--portal");
    }
    function overlap() { if (portalMode) root.style.marginTop = (-prevStage.offsetHeight) + "px"; }
    overlap();
    ScrollTrigger.addEventListener("refreshInit", overlap);
    var trig = null;
    function showWhenPinned() {                         // opacity (not visibility) so no child can show through early
      if (!portalMode || !trig) return;
      var on = window.pageYOffset >= trig.start - 1;
      root.style.opacity = on ? "" : "0"; root.style.pointerEvents = on ? "" : "none";
    }
    window.addEventListener("scroll", showWhenPinned, { passive: true });

    // ---- timeline in units (U); one unit ≈ 0.78 screen of scroll on desktop ----
    // ends after the last personality word leaves (the final four-word composition was removed); same scroll speed as before
    var UT = 14.35, W0 = 10.75, WS = .72;
    var BASE = function () { return window.innerWidth < 768 ? 10.25 : 11.18; };
    var target = 0, P = 0, visible = true;
    trig = ScrollTrigger.create({
      trigger: root, start: "top top", end: function () { return "+=" + BASE() * window.innerHeight; },
      pin: stage, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (st) { target = st.progress; showWhenPinned(); },
      onToggle: showWhenPinned, onRefresh: showWhenPinned
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(root);

    // typographic mask: the gold “a” becomes a clip-path window that grows past the viewport
    var LT = null;
    function measureLetter() {
      var a = q(".kb-a", aaFill), cs = getComputedStyle(a), fs = parseFloat(cs.fontSize), fw = cs.fontWeight, ff = cs.fontFamily;
      var fr = frame.getBoundingClientRect(), b = a.getBoundingClientRect();
      var c = document.createElement("canvas"), x = c.getContext("2d"); x.font = fw + " " + fs + "px " + ff;
      var mt = x.measureText("a"), asc = mt.fontBoundingBoxAscent || fs * .95, dsc = mt.fontBoundingBoxDescent || fs * .3;
      var left = b.left - fr.left, base = b.top - fr.top + (b.height - (asc + dsc)) / 2 + asc;
      c.width = Math.ceil(mt.width) + 8; c.height = Math.ceil(asc + dsc) + 8;
      x.font = fw + " " + fs + "px " + ff; x.fillStyle = "#000"; x.fillText("a", 4, asc + 4);
      var data = x.getImageData(0, 0, c.width, c.height).data, step = Math.max(1, fs / 60), best = { r: 1, x: c.width / 2, y: c.height / 2 };
      var fill = function (px, py) { px |= 0; py |= 0; return px >= 0 && py >= 0 && px < c.width && py < c.height && data[(py * c.width + px) * 4 + 3] > 128; };
      for (var yy = 0; yy < c.height; yy += step) for (var xx = 0; xx < c.width; xx += step) {
        if (!fill(xx, yy)) continue;
        var rad = 1;
        for (; rad < fs * .25; rad += 1) {
          var ok = true; for (var k = 0; k < 12 && ok; k++) { var an = k / 12 * Math.PI * 2; if (!fill(xx + Math.cos(an) * rad, yy + Math.sin(an) * rad)) ok = false; }
          if (!ok) break;
        }
        if (rad > best.r) best = { r: rad, x: xx, y: yy };
      }
      clipText.setAttribute("x", left.toFixed(1)); clipText.setAttribute("y", base.toFixed(1));
      clipText.style.font = fw + " " + fs + "px " + ff;
      var W = frame.clientWidth, H = frame.clientHeight;
      LT = { ax: left + best.x - 4, ay: base - asc + best.y - 4, sMax: Math.hypot(W, H) / Math.max(2, best.r) * 1.25 };
    }
    window.addEventListener("resize", function () { LT = null; });

    var mixC = function (a, b, t) { return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(",") + ")"; };
    var wordChars = words.map(function (w) { return qa(".kb-word-m .kb-ch", w); });
    var wordOut = words.map(function (w) { return q(".kb-word-o", w); });
    var GOLD = [231, 180, 106], BLACK = [11, 10, 9], INK = [20, 17, 14];
    function vis(el, on) { el.style.visibility = on ? "visible" : "hidden"; }
    function ty(el, pct) { el.style.transform = "translateY(" + pct.toFixed(1) + "%)"; }

    function apply(Pp, t) {
      var u = Pp * UT;
      // ---- frame: sheet entrance + framed exit ----
      var lock = map(u, 0, .35), ex = 0;                // no framed exit: Section 6 continues in the same black
      if (portalMode) lock = 1;                         // continuous near-black hand-off: no sheet corners at the start
      frame.style.borderRadius = ex > 0 ? (28 * ex).toFixed(1) + "px" : (28 * (1 - lock)).toFixed(1) + "px " + (28 * (1 - lock)).toFixed(1) + "px 0 0";
      frame.style.transform = ex > 0 ? "scale(" + (1 - ex * .06).toFixed(4) + ")" : "none";

      // ---- 01 entrance: environment reveals, gold light, sphere emerges ----
      veil.style.opacity = portalMode ? "0" : (1 - E.out(map(u, 0, .8))).toFixed(3);
      var morph = map(u, 3.5, 4.6);
      glow.style.opacity = (E.out(map(u, .3, 1.3)) * (1 - .75 * E.io(morph)) * (1 - map(u, 6.5, 6.9))).toFixed(3);
      var s3 = { env: E.out(map(u, .2, 1)), rise: E.out(map(u, .45, 1.5)), ribbon: R0 * map(u, 1.1, 3.5), morph: morph, fade: E.io(map(morph, 0, .7)), push: E.io(map(u, .4, 4.6)) };
      if (portalMode) {
        // 00 · portal → sphere: the photo dissolves while light travels onto the sphere behind it; the sphere then moves forward
        s3.sph = E.io(map(u, .25, 1.3)); s3.lit = E.out(map(u, .1, 1.05));
        var pO = 1 - E.io(map(u, .15, .8));
        portal.style.visibility = pO > .002 ? "visible" : "hidden";
        if (pO > .002) {
          var FW = frame.clientWidth, FH = frame.clientHeight, ph = FW / FH < .8, dd = ph ? 15.5 : 12, rr = 1.7 * (ph ? .82 : 1) * .85;
          var D = Math.tan(Math.asin(rr / dd)) / Math.tan(21 * Math.PI / 180) * FH;
          portal.style.width = portal.style.height = D.toFixed(1) + "px";
          pImg.style.width = FW + "px"; pImg.style.height = FH + "px";
          var sh = [0, 0], nw = pImg.naturalWidth, nh = pImg.naturalHeight;          // same focal-point shift Section 4 ended on
          if (nw && nh) {
            var op = pImg.getAttribute("data-op").split(/\s+/).map(parseFloat), fo = pImg.getAttribute("data-focus").split(/\s+/).map(parseFloat);
            if (!(fo[0] >= 0)) fo = op;
            var kk = Math.max(FW / nw, FH / nh), dw = nw * kk, dh = nh * kk;
            sh = [FW / 2 - ((FW - dw) * op[0] / 100 + dw * fo[0] / 100), FH / 2 - ((FH - dh) * op[1] / 100 + dh * fo[1] / 100)];
          }
          pImg.style.left = ((D - FW) / 2 + sh[0]).toFixed(1) + "px"; pImg.style.top = ((D - FH) / 2 + sh[1]).toFixed(1) + "px";
          portal.style.opacity = pO.toFixed(3);
          portal.style.transform = "translate(-50%,-50%) scale(" + ((.85 + .15 * s3.sph) / .85).toFixed(4) + ")";
          pImg.style.filter = "saturate(" + (.6 + .4 * pO).toFixed(3) + ")";
        }
      }
      var glOn = u < 4.72;
      canvas.style.opacity = (1 - map(u, 4.56, 4.7)).toFixed(3);
      if (gl && glOn) gl(t, s3);

      // ---- 02 palette: hand-off from the morph, architectural shutters, masked labels ----
      var palOn = u > 4.3 && u < 7.15;
      vis(pal, palOn);
      if (palOn) {
        var handoff = map(u, 4.55, 4.6);
        swatches.forEach(function (s, i) {
          var sh = E.out(map(u, 4.6 + i * .07, 5.25 + i * .07));
          s.style.opacity = handoff.toFixed(3);
          var top = (50 * (1 - sh)).toFixed(2);
          s.style.clipPath = s.style.webkitClipPath = sh < 1 ? "inset(" + top + "% 0 0 0 round 12px)" : "none";   // released once risen, so hover shadows show
          var lb = E.out(map(u, 4.95 + i * .06, 5.45 + i * .06)), lo = E.in(map(u, 6.45 + i * .03, 6.8 + i * .03));
          swLabels[i].forEach(function (l) { ty(l, (1 - lb) * 110 - lo * 110); });
          swNum[i].style.opacity = (.7 * lb * (1 - lo)).toFixed(3);
        });
        palHead.forEach(function (h, i) { ty(h, (1 - E.out(map(u, 4.55 + i * .08, 5.1 + i * .08))) * 110 - E.in(map(u, 6.4, 6.75)) * 110); });
        pal.style.pointerEvents = u > 5.35 && u < 6.4 ? "auto" : "none";
        if (u >= 6.4) swatches.forEach(function (s) { s.classList.remove("is-active"); });
      }

      // ---- chromatic curtain: Signature Gold expands to full screen, then slides away ----
      var curOn = u > 6.45 && u < 7.9;
      vis(curtain, curOn);
      if (curOn) {
        var fr = frame.getBoundingClientRect(), g = gold.getBoundingClientRect(), W = fr.width, H = fr.height;
        var c1 = E.io(map(u, 6.5, 7.1));
        var it = (g.top - fr.top) * (1 - c1), ir = (fr.right - g.right) * (1 - c1), ib = (fr.bottom - g.bottom) * (1 - c1), il = (g.left - fr.left) * (1 - c1);
        curtain.style.clipPath = curtain.style.webkitClipPath = "inset(" + it.toFixed(1) + "px " + ir.toFixed(1) + "px " + ib.toFixed(1) + "px " + il.toFixed(1) + "px round " + (12 * (1 - c1)).toFixed(1) + "px)";
        curtain.style.transform = "translateY(" + (-100 * E.io(map(u, 7.25, 7.85))).toFixed(2) + "%)";
        curAa.style.opacity = E.out(map(u, 6.8, 7.2)).toFixed(3);
        curAa.style.transform = "translate(" + (-50 + 8 - 16 * map(u, 6.8, 7.85)).toFixed(2) + "%,-50%)";
      }

      // ---- 03 typography: layered masks, character staggers, weight motion, drift ----
      var typOn = u > 7.05 && u < 10.35;
      vis(typ, typOn);
      if (typOn) {
        typHead.forEach(function (h, i) { ty(h, (1 - E.out(map(u, 7.5 + i * .08, 8.0 + i * .08))) * 110); });
        var o1 = E.out(map(u, 7.45, 8.0)), f1 = E.out(map(u, 7.65, 8.25));
        aaOut.style.clipPath = aaOut.style.webkitClipPath = "inset(" + (100 * (1 - o1)).toFixed(1) + "% 0 0 0)";
        aaFill.style.clipPath = aaFill.style.webkitClipPath = "inset(" + (100 * (1 - f1)).toFixed(1) + "% 0 0 0)";
        primary.style.opacity = E.out(map(u, 7.35, 7.8)).toFixed(3);
        pMeta.style.opacity = E.out(map(u, 7.9, 8.3)).toFixed(3);
        pMeta.style.transform = "translateY(" + ((1 - E.out(map(u, 7.9, 8.3))) * 20).toFixed(1) + "px)";
        if (!primary.classList.contains("is-active")) {          // weights move with the scroll: Regular → Bold
          var wi = Math.min(3, Math.floor(map(u, 8.0, 9.3) * 4)), wv = [400, 500, 600, 700][wi];
          aaFill.style.fontWeight = aaOut.style.fontWeight = wv;
          pNames.forEach(function (n, j) { n.classList.toggle("is-on", j === wi && u > 8.0); });
        }
        var drift = map(u, 7.4, 10.3);
        rows.forEach(function (r, ri) {
          rowChars[ri].forEach(function (ch, k) { ty(ch, (1 - E.out(map(u, 7.75 + ri * .1 + k * .008, 8.15 + ri * .1 + k * .008))) * 110); });
          r.querySelector(".kb-row-t").style.transform = "translateX(" + ((1 - drift) * (1.4 + ri * .6) * (phone ? .5 : 1)).toFixed(2) + "vw)";   // drifts toward its label, never into it
          r.querySelector(".kb-row-l").style.opacity = E.out(map(u, 7.8 + ri * .1, 8.2 + ri * .1)).toFixed(3);
        });
        var mo = E.out(map(u, 7.9, 8.4));
        mono.style.opacity = mo.toFixed(3); mono.style.transform = "translateY(" + ((1 - mo) * 30).toFixed(1) + "px)";
        glyphChars.forEach(function (line, li) { line.forEach(function (ch, k) { ty(ch, (1 - E.out(map(u, 8.05 + li * .07 + k * .004, 8.35 + li * .07 + k * .004))) * 110); }); });
        typ.style.pointerEvents = u > 8.2 && u < 9.35 ? "auto" : "none";
        if (u >= 9.35) qa(".kb-spec.is-active").forEach(function (c) { c.dispatchEvent(new Event("mouseleave")); c.blur && c.blur(); });
      }

      // ---- typographic mask: camera travels through the gold “a” ----
      var persOn = u > 9.4;
      vis(pers, persOn);
      if (persOn) {
        var mk = map(u, 9.4, 10.35);
        if (mk < 1) {
          if (!LT) measureLetter();
          var sc = Math.pow(LT.sMax, E.expo(mk));
          clipText.setAttribute("transform", "translate(" + LT.ax.toFixed(1) + " " + LT.ay.toFixed(1) + ") scale(" + sc.toFixed(4) + ") translate(" + (-LT.ax).toFixed(1) + " " + (-LT.ay).toFixed(1) + ")");
          pers.style.clipPath = pers.style.webkitClipPath = "url(#kbLetterClip)";
        } else { pers.style.clipPath = pers.style.webkitClipPath = "none"; }
        // gold fills the screen, then settles into black — the hand-off to Section 6
        var bgT = E.io(map(u, 10.3, 10.75));
        pers.style.backgroundColor = mixC(GOLD, BLACK, bgT);
        // ---- 04 brand personality: one word at a time ----
        words.forEach(function (w, i) {
          var s0 = W0 + i * WS, on = u > s0 - .02 && u < s0 + WS + .02;
          vis(w, on);
          if (!on) return;
          wordChars[i].forEach(function (ch, k) {
            var inn = E.out(map(u, s0 + k * .012, s0 + .24 + k * .012)), out = E.in(map(u, s0 + .5 + k * .008, s0 + .7 + k * .008));
            ty(ch, (1 - inn) * 110 - out * 110);
          });
          var lp = map(u, s0, s0 + WS);
          wordOut[i].style.transform = "translateY(" + ((.5 - lp) * 12).toFixed(2) + "%) scale(" + (1.34 - lp * .14).toFixed(4) + ")";
          wordOut[i].style.opacity = (Math.sin(lp * Math.PI)).toFixed(3);
        });
      }
    }
    gsap.ticker.add(function (time, dt) {
      P += (target - P) * Math.min(1, (dt || 16) * .0065);
      if (Math.abs(target - P) < 1e-5) P = target;
      if (visible) apply(P, time);
    });

    function resync() { ScrollTrigger.sort(); ScrollTrigger.refresh(); }
    resync();
    var prev = document.getElementById("km-s34"), checks = 0;
    var guard = setInterval(function () {
      var a = prev && ScrollTrigger.getAll().filter(function (st) { return st.trigger === prev && st.pin; })[0];
      var b = ScrollTrigger.getAll().filter(function (st) { return st.trigger === root && st.pin; })[0];
      if (a && b && b.start < a.end) { resync(); clearInterval(guard); }
      if (++checks > 60) clearInterval(guard);
    }, 250);
    window.addEventListener("load", resync);
  }
})();
