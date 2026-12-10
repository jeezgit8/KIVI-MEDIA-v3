/* Ambient layer: the hero's glitter cubes and star dust, kept faint, behind Industries, How it works,
   Communities, FAQ and the footer. One WebGL renderer (off-page) draws whichever of those is on screen and
   copies the picture into that section's own 2D canvas, so five sections cost one GL context.
   Each host is pinned or static as its section decides; the canvas just fills it (z-index -1 in an isolated
   stacking context: above the section's background, below everything in it). */
(function () {
  var HOSTS = ["#km-ind .ki-stage", "#km-hiw .kw-stage", "#km-say .ks-stage", "#km-com .kco-stage", "#km-faq", "#km-footer"];
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var t0 = Date.now();
  (function wait() {
    if (window.THREE) return start();
    if (Date.now() - t0 < 15000) setTimeout(wait, 200);
  })();

  function rng(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  function start() {
    var T = window.THREE, renderer;
    try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); }
    catch (e) { return; }
    if (!renderer.getContext()) return;
    renderer.setPixelRatio(1);                    // sizes below are already in device pixels
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;
    var gl = renderer.domElement, bufW = 0, bufH = 0;
    var mobile = innerWidth < 760, DPR = Math.min(window.devicePixelRatio || 1, 1.5);

    // the hero's glitter texture, darker
    var gc = document.createElement("canvas"); gc.width = gc.height = 128;
    var gx = gc.getContext("2d"); gx.fillStyle = "#15181f"; gx.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 1100; i++) { var v = (30 + Math.random() * 150) | 0; gx.fillStyle = "rgb(" + ((v * .9) | 0) + "," + ((v * .94) | 0) + "," + v + ")"; gx.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); }
    var gtex = new T.CanvasTexture(gc);
    var boxGeo = new T.BoxGeometry(1, 1, 1);
    var boxMat = new T.MeshStandardMaterial({ map: gtex, color: 0x6c727e, roughness: .5, metalness: .55 });
    var starMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uPR: { value: DPR } },
      vertexShader: "attribute float aP;uniform float uT;uniform float uPR;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);" +
        "vA=.18+.42*pow(.5+.5*sin(uT*(.4+fract(aP*7.)*.9)+aP*6.283),3.);gl_PointSize=uPR*(1.1+fract(aP*13.)*1.6)*(9./-mv.z);gl_Position=projectionMatrix*mv;}",
      fragmentShader: "varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.84,.87,.92,vA*smoothstep(.5,.15,d));}"
    });

    var FOV = 40, CZ = 10;
    function makeScene(el, seed) {
      var R = rng(seed), scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .1, 60);
      cam.position.z = CZ;
      scene.add(new T.AmbientLight(0xf2f4f8, .3));
      var key = new T.DirectionalLight(0xe8ecf4, .9); key.position.set(0, 8, 4); scene.add(key);
      var rim = new T.DirectionalLight(0xbfc8d6, .4); rim.position.set(-6, -2, -6); scene.add(rim);

      var area = el.clientHeight / Math.max(1, innerHeight);          // tall static sections get a few more
      var N = Math.round((mobile ? 7 : 16) * Math.min(2.2, Math.max(1, area)));
      var cubes = new T.InstancedMesh(boxGeo, boxMat, N), data = [], col = new T.Color();
      for (var i = 0; i < N; i++) {
        var z = -14 + R() * 13;
        data.push({ nx: R() * 2 - 1, ny: R() * 2 - 1, z: z, s: .1 + R() * .3, sp: .06 + R() * .2, ax: R() * 2 - 1, ay: R() * 2 - 1, ph: R() * 6.28 });
        col.setScalar(.35 + .65 * (z + 14) / 13); cubes.setColorAt(i, col);  // far ones sink into the dark
      }
      cubes.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(cubes);

      var D = Math.round((mobile ? 90 : 200) * Math.min(2.2, Math.max(1, area)));
      var pos = new Float32Array(D * 3), ph = new Float32Array(D);
      for (i = 0; i < D; i++) { pos[i * 3] = R() * 2 - 1; pos[i * 3 + 1] = R() * 2 - 1; pos[i * 3 + 2] = -16 + R() * 18; ph[i] = R(); }
      var sg = new T.BufferGeometry();
      sg.setAttribute("position", new T.BufferAttribute(pos.slice(), 3));
      sg.setAttribute("aP", new T.BufferAttribute(ph, 1));
      var stars = new T.Points(sg, starMat);
      stars.frustumCulled = false;
      scene.add(stars);

      var c = document.createElement("canvas");
      c.className = "km-amb"; c.setAttribute("aria-hidden", "true");
      el.classList.add("km-amb-host");
      el.insertBefore(c, el.firstChild);
      var h = { el: el, c: c, ctx: c.getContext("2d"), scene: scene, cam: cam, cubes: cubes, data: data, stars: stars, base: pos, on: false, w: 0, h: 0 };
      fit(h);
      return h;
    }

    // spread positions over whatever the frustum shows at each depth, so any section shape is filled evenly
    function half(z, aspect) { var hh = Math.tan(FOV * Math.PI / 360) * (CZ - z); return [hh * aspect * 1.08, hh * 1.08]; }
    function fit(h) {
      var w = h.el.clientWidth, ht = h.el.clientHeight;
      var d = Math.min(DPR, Math.sqrt(2.4e6 / Math.max(1, w * ht)));
      h.w = Math.max(1, Math.round(w * d)); h.h = Math.max(1, Math.round(ht * d));
      h.c.width = h.w; h.c.height = h.h;
      h.cam.aspect = w / Math.max(1, ht); h.cam.updateProjectionMatrix();
      var a = h.stars.geometry.attributes.position, b = h.base;
      for (var i = 0; i < a.count; i++) { var f = half(b[i * 3 + 2], h.cam.aspect); a.array[i * 3] = b[i * 3] * f[0]; a.array[i * 3 + 1] = b[i * 3 + 1] * f[1]; a.array[i * 3 + 2] = b[i * 3 + 2]; }
      a.needsUpdate = true;
      if (h.w > bufW || h.h > bufH) { bufW = Math.max(bufW, h.w); bufH = Math.max(bufH, h.h); renderer.setSize(bufW, bufH, false); }
      if (reduced) draw(h, 0);
    }

    var M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(), P = new T.Vector3(), EU = new T.Euler();
    var mx = 0, my = 0, ax = 0, ay = 0;
    function draw(h, t) {
      var r = h.el.getBoundingClientRect(), drift = r.top / innerHeight;           // scrolling nudges the field
      for (var i = 0; i < h.data.length; i++) {
        var d = h.data[i], f = half(d.z, h.cam.aspect);
        P.set(d.nx * f[0] + Math.sin(t * .08 + d.ph) * .3, d.ny * f[1] + Math.sin(t * d.sp * .5 + d.ph) * .35 + drift * (d.z + 16) * .08, d.z);
        EU.set(t * d.sp * d.ax + d.ph + drift * d.ax, t * d.sp * d.ay + d.ph, t * d.sp * .3);
        Q.setFromEuler(EU); S.setScalar(d.s);
        M.compose(P, Q, S); h.cubes.setMatrixAt(i, M);
      }
      h.cubes.instanceMatrix.needsUpdate = true;
      h.stars.position.y = drift * .6;
      h.cam.position.x = mx * .35; h.cam.position.y = -my * .22; h.cam.lookAt(0, 0, 0);
      starMat.uniforms.uT.value = t;

      renderer.setViewport(0, bufH - h.h, h.w, h.h);
      renderer.setScissor(0, bufH - h.h, h.w, h.h); renderer.setScissorTest(true);
      renderer.clear();
      renderer.render(h.scene, h.cam);
      h.ctx.clearRect(0, 0, h.w, h.h);
      h.ctx.drawImage(gl, 0, 0, h.w, h.h, 0, 0, h.w, h.h);
    }

    var hosts = [];
    HOSTS.forEach(function (sel, k) { var el = document.querySelector(sel); if (el) hosts.push(makeScene(el, 11 + k * 7)); });
    if (!hosts.length) return;

    var raf = 0, tStart = performance.now();
    function loop(now) {
      raf = 0;
      mx += (ax - mx) * .04; my += (ay - my) * .04;
      var t = (now - tStart) / 1000, any = false;
      hosts.forEach(function (h) { if (h.on) { draw(h, t); any = true; } });
      if (any) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!reduced && !raf) raf = requestAnimationFrame(loop); }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { hosts.forEach(function (h) { if (h.el === e.target) { h.on = e.isIntersecting; if (h.on && reduced) draw(h, 0); } }); });
        kick();
      });
      hosts.forEach(function (h) { io.observe(h.el); });
    } else { hosts.forEach(function (h) { h.on = true; }); kick(); }

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function (es) { es.forEach(function (e) { hosts.forEach(function (h) { if (h.el === e.target) fit(h); }); }); });
      hosts.forEach(function (h) { ro.observe(h.el); });
    } else window.addEventListener("resize", function () { hosts.forEach(fit); });

    if (!mobile && !reduced) window.addEventListener("pointermove", function (e) { ax = e.clientX / innerWidth * 2 - 1; ay = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  }
})();
