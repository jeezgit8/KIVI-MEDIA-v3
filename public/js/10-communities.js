/* Communities (#km-com).
   With WebGL: ~16k particles, pinned and scrubbed by scroll. A drifting cloud gathers into "2015", then each
   community's photo is rebuilt from the particles in its own colours (brightness pushes points forward, so the
   photo is a relief you can turn with the mouse), torn apart and rebuilt as the next, and finally blown past
   the camera. The cursor pushes particles aside.
   Without WebGL or with reduced motion: the plain list, with the photo following the hovered row. */
(function () {
  var root = document.getElementById("km-com");
  if (!root) return;
  var stage = root.querySelector(".kco-stage"), body = root.querySelector(".kco-body"), head = root.querySelector(".kco-head");
  var rows = [].slice.call(root.querySelectorAll(".kco-row")), pics = [].slice.call(root.querySelectorAll(".kco-pics img"));
  var cur = root.querySelector(".kco-cur");
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // plain list: photo follows the hovered row
  rows.forEach(function (row, i) {
    var on = function () { body.setAttribute("data-on", i); };
    row.addEventListener("mouseenter", on);
    row.addEventListener("focusin", on);
  });

  function plain() {
    if (reduced || !("IntersectionObserver" in window)) return;
    root.classList.add("kco--pre");
    var io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      root.classList.remove("kco--pre"); io.disconnect();
    }, { rootMargin: "0px 0px -20% 0px" });
    io.observe(root);
  }
  if (reduced) return;

  function ready() {
    return new Promise(function (res, rej) {
      var t0 = Date.now();
      (function poll() {
        var libs = window.gsap && window.ScrollTrigger && window.THREE, prev = document.getElementById("km-res");
        var prevPinned = libs && prev && ScrollTrigger.getAll().some(function (s) { return s.trigger === prev && s.pin; });
        if (libs && (!prev || prevPinned || Date.now() - t0 > 12000)) return res();
        if (Date.now() - t0 > 16000) return rej();
        setTimeout(poll, 120);
      })();
    });
  }

  function loadImg(src) {
    return new Promise(function (res, rej) { var im = new Image(); im.decoding = "async"; im.onload = function () { res(im); }; im.onerror = rej; im.src = src; });
  }

  ready().then(function () {
    var fontReady = document.fonts && document.fonts.load ? document.fonts.load('700 200px "Space Grotesk"').catch(function () {}) : Promise.resolve();
    return Promise.all([fontReady].concat(pics.map(function (p) { return loadImg(p.getAttribute("src")); })));
  }).then(function (r) { init(r.slice(1)); }).catch(plain);

  function init(imgs) {
    var T = window.THREE, canvas = root.querySelector(".kco-gl"), mobile = innerWidth < 760, renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: true, powerPreference: "high-performance" }); }
    catch (e) { return plain(); }
    if (!renderer.getContext()) return plain();
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add("kco--live");
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);

    var scene = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, .1, 100);
    cam.position.set(0, 0, 9);
    var ASPECT = 1.6, GW = 4.2, GH = GW / ASPECT;
    var COLS = mobile ? 120 : 208, ROWS = Math.round(COLS / ASPECT), N = COLS * ROWS;
    var rnd = Math.random;

    // ---------- targets: where every particle sits, and its colour ----------
    function cloud(spread, z0, z1, dim) {
      var p = new Float32Array(N * 3), c = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) {
        p[i * 3] = (rnd() * 2 - 1) * spread; p[i * 3 + 1] = (rnd() * 2 - 1) * spread * .6; p[i * 3 + 2] = z0 + rnd() * (z1 - z0);
        var v = dim * (.4 + rnd() * .6); c[i * 3] = v * .9; c[i * 3 + 1] = v * .94; c[i * 3 + 2] = v;
      }
      return { p: p, c: c };
    }
    function text(str) {
      var cw = 1000, ch = Math.round(cw / ASPECT), cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
      var x = cv.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
      x.font = '700 340px "Space Grotesk", Inter, sans-serif';
      x.fillText(str, cw / 2, ch / 2 + 10);
      var d = x.getImageData(0, 0, cw, ch).data, hits = [];
      for (var y = 0; y < ch; y += 2) for (var xx = 0; xx < cw; xx += 2) if (d[(y * cw + xx) * 4 + 3] > 128) hits.push(xx, y);
      var p = new Float32Array(N * 3), c = new Float32Array(N * 3), M = hits.length / 2;
      for (var i = 0; i < N; i++) {
        var k = (rnd() * M | 0) * 2;
        p[i * 3] = ((hits[k] + rnd() * 2) / cw - .5) * GW; p[i * 3 + 1] = -((hits[k + 1] + rnd() * 2) / ch - .5) * GH; p[i * 3 + 2] = (rnd() - .5) * .18;
        var b = .65 + rnd() * .35; c[i * 3] = .776 * b; c[i * 3 + 1] = 1 * b; c[i * 3 + 2] = .239 * b;
      }
      return { p: p, c: c };
    }
    var sharp = [];
    function photo(img, fx, fy) {
      var cv = document.createElement("canvas"); cv.width = COLS; cv.height = ROWS;
      var x = cv.getContext("2d", { willReadFrequently: true });
      var iw = img.naturalWidth, ih = img.naturalHeight, k = Math.max(COLS / iw, ROWS / ih), dw = iw * k, dh = ih * k;
      x.drawImage(img, (COLS - dw) * fx, (ROWS - dh) * fy, dw, dh);
      var big = document.createElement("canvas"); big.width = 1280; big.height = 800;
      var bx = big.getContext("2d"), K = Math.max(1280 / iw, 800 / ih);
      bx.drawImage(img, (1280 - iw * K) * fx, (800 - ih * K) * fy, iw * K, ih * K);
      sharp.push(big);
      var d = x.getImageData(0, 0, COLS, ROWS).data, p = new Float32Array(N * 3), c = new Float32Array(N * 3);
      for (var r = 0; r < ROWS; r++) for (var q = 0; q < COLS; q++) {
        var i = r * COLS + q, o = i * 4, R = d[o] / 255, G = d[o + 1] / 255, B = d[o + 2] / 255, L = R * .299 + G * .587 + B * .114;
        p[i * 3] = (q / (COLS - 1) - .5) * GW + (rnd() - .5) * .006;
        p[i * 3 + 1] = -(r / (ROWS - 1) - .5) * GH + (rnd() - .5) * .006;
        p[i * 3 + 2] = (L - .45) * .5;                                   // brighter = closer: the photo as a relief
        c[i * 3] = R * .92 + L * .08; c[i * 3 + 1] = G * .92 + L * .08; c[i * 3 + 2] = B * .9 + L * .1 + .02;
      }
      return { p: p, c: c };
    }
    function focal(img) { var m = /([\d.]+)%\s+([\d.]+)%/.exec(img.style.getPropertyValue("--op") || ""); return m ? [m[1] / 100, m[2] / 100] : [.5, .5]; }
    var targets = [cloud(7, -7, 2.5, .55), text("2015")];
    imgs.forEach(function (im, i) { var f = focal(pics[i]); targets.push(photo(im, f[0], f[1])); });
    targets.push(cloud(9, 1.5, 8.6, .9));                                 // the last one blows past the camera
    var SEG = targets.length - 1;

    // ---------- particles ----------
    var geo = new T.BufferGeometry();
    var aA = new T.BufferAttribute(new Float32Array(targets[0].p), 3), aB = new T.BufferAttribute(new Float32Array(targets[1].p), 3);
    var cA = new T.BufferAttribute(new Float32Array(targets[0].c), 3), cB = new T.BufferAttribute(new Float32Array(targets[1].c), 3);
    var aR = new Float32Array(N); for (var i = 0; i < N; i++) aR[i] = rnd();
    geo.setAttribute("position", aA); geo.setAttribute("aB", aB); geo.setAttribute("cA", cA); geo.setAttribute("cB", cB);
    geo.setAttribute("aR", new T.BufferAttribute(aR, 1));
    var U = { uReveal: { value: 0 }, uT: { value: 0 }, uTime: { value: 0 }, uMouse: { value: new T.Vector2(99, 99) }, uMouseOn: { value: 0 }, uSize: { value: 30 }, uPR: { value: renderer.getPixelRatio() } };
    var mat = new T.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false,
      vertexShader: [
        "uniform float uT,uTime,uMouseOn,uSize,uPR;uniform vec2 uMouse;",
        "attribute vec3 aB,cA,cB;attribute float aR;varying vec3 vC;varying float vF,vM;",
        "void main(){",
        "  float t=clamp((uT-aR*.35)/.65,0.,1.);t=t*t*(3.-2.*t);",
        "  vec3 p=mix(position,aB,t);float mid=sin(3.14159*t);",
        "  float ang=mid*(aR-.5)*3.2;float cs=cos(ang),sn=sin(ang);p.xz=mat2(cs,-sn,sn,cs)*p.xz;",
        "  p+=mid*vec3(sin(aR*91.7+uTime*.7),cos(aR*53.3+uTime*.6),sin(aR*27.1+uTime*.3))*(.5+aR*1.6);",
        "  p+=vec3(sin(uTime*.9+aR*40.),cos(uTime*.8+aR*31.),sin(uTime*.5+aR*17.))*.01;",
        "  vec2 d=p.xy-uMouse;float f=uMouseOn*smoothstep(.85,0.,length(d));",
        "  p.xy+=normalize(d+1e-5)*f*.42;p.z+=f*.7;",
        "  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;",
        "  gl_PointSize=uSize*uPR*(1.+mid*.7+f*.8)/-mv.z;",
        "  vC=mix(cA,cB,t)+mid*vec3(.1,.16,.0)+f*vec3(.15,.22,.0);vF=mid;vM=f;",
        "}"].join("\n"),
      fragmentShader: [
        "uniform float uReveal;varying vec3 vC;varying float vF,vM;",
        "void main(){vec2 c=gl_PointCoord-.5;float d=length(c);if(d>.5)discard;",
        "  float a=smoothstep(.5,.38,d)*(1.-vF*.4)*((1.-uReveal)+uReveal*clamp(vM*1.6,0.,1.));",
        "  if(a<.01)discard;gl_FragColor=vec4(vC*1.08,a);}"].join("\n")
    });
    var pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 2;
    var group = new T.Group(); scene.add(group);

    var planeGeo = new T.PlaneGeometry(GW, GH, mobile ? 120 : 200, mobile ? 75 : 125);
    var photos = sharp.map(function (cv) {
      var tex = new T.CanvasTexture(cv); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
      var u = { uTex: { value: tex }, uReveal: { value: 0 }, uMouse: U.uMouse, uMouseOn: U.uMouseOn, uTime: U.uTime };
      var m = new T.Mesh(planeGeo, new T.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
        vertexShader: [
          "uniform sampler2D uTex;varying vec2 vUv;varying vec2 vP;",
          "void main(){vUv=uv;vec3 c=texture2D(uTex,uv).rgb;float L=dot(c,vec3(.299,.587,.114));",
          "  vec3 p=position;p.z=(L-.45)*.22;vP=p.xy;",
          "  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}"].join("\n"),
        fragmentShader: [
          "uniform sampler2D uTex;uniform float uReveal,uMouseOn,uTime;uniform vec2 uMouse;varying vec2 vUv;varying vec2 vP;",
          "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
          "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}",
          "void main(){",
          "  float nz=n(vUv*vec2(14.,9.))*.55+n(vUv*vec2(46.,29.))*.3+n(vUv*vec2(150.,94.))*.15;",
          "  float m=uMouseOn*smoothstep(.8,.12,length(vP-uMouse));",
          "  float thr=uReveal*1.2-.1-m*1.1;",
          "  float a=1.-smoothstep(thr-.03,thr,nz);",
          "  float edge=a*smoothstep(thr-.09,thr-.01,nz);",
          "  vec3 col=texture2D(uTex,vUv).rgb;col=mix(col,vec3(dot(col,vec3(.299,.587,.114))),.08)*1.02;",
          "  col+=vec3(.776,1.,.239)*edge*1.3;",
          "  if(a<.01)discard;gl_FragColor=vec4(col,a);}"].join("\n")
      }));
      m.renderOrder = 1; m.visible = false; group.add(m);
      return m;
    });
    group.add(pts);

    var seg = -1;
    function useSegment(k) {
      if (k === seg) return; seg = k;
      aA.array.set(targets[k].p); aB.array.set(targets[k + 1].p); cA.array.set(targets[k].c); cB.array.set(targets[k + 1].c);
      aA.needsUpdate = aB.needsUpdate = cA.needsUpdate = cB.needsUpdate = true;
    }
    useSegment(0);

    // ---------- layout: the photo sits right of the copy on desktop, above it on phones ----------
    var vw = 1, vh = 1, baseScale = 1;
    function size() {
      var w = stage.clientWidth, h = stage.clientHeight;
      mobile = w < 760;
      renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.updateProjectionMatrix();
      vh = 2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.z; vw = vh * cam.aspect;
      if (mobile) { baseScale = Math.min(.94 * vw / GW, .4 * vh / GH); group.position.set(0, vh * .17, 0); }
      else { baseScale = Math.min(.56 * vw / GW, .7 * vh / GH); group.position.set(vw * .19, -vh * .02, 0); }
      group.scale.setScalar(baseScale);
      var spacing = GW / COLS * baseScale, pxPerUnit = h / vh;
      U.uSize.value = spacing * pxPerUnit * 1.4 * cam.position.z;
    }
    size();
    if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else addEventListener("resize", size);

    // ---------- pointer ----------
    var mx = 0, my = 0, mOn = 0, mAim = 0, ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = new T.Vector3();
    stage.addEventListener("pointermove", function (e) {
      var b = stage.getBoundingClientRect();
      ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      mx = ndc.x; my = ndc.y; mAim = 1;
    });
    stage.addEventListener("pointerleave", function () { mAim = 0; });

    // ---------- copy: which panel shows for which shape ----------
    var state = -1;
    function setState(s) {               // 0 cloud · 1 "2015" · 2..4 communities · 5 gone
      if (s === state) return; state = s;
      head.classList.toggle("is-on", s <= 1);
      rows.forEach(function (r, i) { r.classList.toggle("is-on", s === i + 2); });
      root.classList.toggle("kco--rows", s >= 2 && s <= 4);
      if (s >= 2 && s <= 4) cur.textContent = "0" + (s - 1);
    }
    setState(0);

    // ---------- scroll ----------
    var aim = 0, s = 0, onScreen = false;
    var st = ScrollTrigger.create({
      trigger: root, start: "top top", end: function () { return "+=" + Math.round(innerHeight * (mobile ? 4.6 : 5.4)); },
      pin: stage, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (self) { aim = self.progress * SEG; }
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; if (onScreen) loop(); }).observe(stage);
    else onScreen = true;

    // nav link: land on "2015"
    document.querySelectorAll('a[href="#communities"]').forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: st.start + (st.end - st.start) * (1 / SEG) * .7, behavior: "smooth" }); });
    });

    function sm(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    var raf = 0, t0 = performance.now();
    function loop() { if (!raf) raf = requestAnimationFrame(frame); }
    function frame(now) {
      raf = 0;
      s += (aim - s) * .075;
      var k = Math.min(SEG - 1, Math.floor(s)), f = s - k, t = Math.min(1, f / .62);
      useSegment(k);
      U.uT.value = t; U.uTime.value = (now - t0) / 1000;
      var shown = 0;
      photos.forEach(function (m, j) {
        var idx = j + 2, r = 0;                                   // target index of this photo
        if (k + 1 === idx) r = sm(.72, 1, t);                     // arriving: burn in as the particles land
        else if (k === idx) r = 1 - sm(0, .22, t);                // leaving: dissolve back into particles
        m.material.uniforms.uReveal.value = r; m.visible = r > .001; shown = Math.max(shown, r);
      });
      U.uReveal.value = shown;
      setState(t > .55 ? k + 1 : k);

      mOn += (mAim - mOn) * .08; U.uMouseOn.value = mOn * (1 - Math.sin(Math.PI * t));   // no pushing mid-flight
      ray.setFromCamera(ndc, cam);
      if (ray.ray.intersectPlane(plane, hit)) { group.worldToLocal(hit); U.uMouse.value.set(hit.x, hit.y); }

      var mid = Math.sin(Math.PI * t), time = U.uTime.value;
      group.rotation.y += ((mobile ? 0 : mx * .32) + Math.sin(time * .2) * .1 + mid * .5 * (k % 2 ? -1 : 1) - group.rotation.y) * .06;
      group.rotation.x += ((mobile ? 0 : -my * .18) + mid * .12 - group.rotation.x) * .06;
      renderer.render(scene, cam);
      if (onScreen) loop();
    }
    loop();
    (window.kmSort ? kmSort() : ScrollTrigger.sort()); ScrollTrigger.refresh();
  }
})();
