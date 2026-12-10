/* Hero portrait hover: a lens follows the cursor over the figure and shows the photo as a dot matrix,
   the way a machine would read it. Desktop pointers only; off for reduced motion. */
(function () {
  var root = document.getElementById("km-cine");
  if (!root) return;
  if (!(window.matchMedia && matchMedia("(pointer: fine)").matches)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var img = root.querySelector(".kmc-hero-img"), box = root.querySelector(".kmc-core-in");
  if (!img || !box) return;

  var cv = document.createElement("canvas");
  cv.className = "kmc-scan";
  cv.setAttribute("aria-hidden", "true");
  box.appendChild(cv);
  var ctx = cv.getContext("2d");

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0, dots = null, alpha = null, AW = 0, AH = 0;
  var lens = { x: 0, y: 0, r: 0 }, aim = { x: 0, y: 0, r: 0 }, raf = 0, t0 = performance.now();

  function ready() { return img.complete && img.naturalWidth > 1 && !img.hidden && img.clientWidth > 0; }

  // build the dot-matrix version of the portrait at the size it is shown
  function build() {
    W = img.clientWidth; H = img.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";

    var step = Math.max(3.5, W / 190);
    var sw = Math.ceil(W / step), sh = Math.ceil(H / step);
    var s = document.createElement("canvas"); s.width = sw; s.height = sh;
    var sx = s.getContext("2d", { willReadFrequently: true });
    sx.drawImage(img, 0, 0, sw, sh);
    var px = sx.getImageData(0, 0, sw, sh).data;

    dots = document.createElement("canvas"); dots.width = cv.width; dots.height = cv.height;
    var dx = dots.getContext("2d");
    dx.scale(dpr, dpr);
    alpha = new Uint8Array(sw * sh); AW = sw; AH = sh;
    for (var y = 0; y < sh; y++) {
      for (var x = 0; x < sw; x++) {
        var i = (y * sw + x) * 4, a = px[i + 3];
        alpha[y * sw + x] = a;
        if (a < 60) continue;
        var l = (px[i] * .299 + px[i + 1] * .587 + px[i + 2] * .114) / 255;
        l = Math.min(1, Math.max(0, (l - .08) / .62)); l = l * l * (3 - 2 * l);   // stretch the contrast so features read
        if (l < .04) continue;
        var r = step * .52 * (.12 + .88 * l);
        dx.globalAlpha = .25 + .75 * l;
        dx.fillStyle = l > .6 ? "#d4ff6a" : l > .3 ? "#c6ff3d" : "#6f8f2a";
        dx.beginPath(); dx.arc(x * step + step / 2, y * step + step / 2, r, 0, 6.2832); dx.fill();
      }
    }
  }

  function overFigure(lx, ly) {
    if (lx < 0 || ly < 0 || lx >= W || ly >= H || !alpha) return false;
    var ax = Math.floor(lx / W * AW), ay = Math.floor(ly / H * AH);
    return alpha[ay * AW + ax] > 90;
  }

  function onMove(e) {
    if (!ready() || window.scrollY > innerHeight * .35) return off();
    if (img.clientWidth !== W || img.clientHeight !== H) build();
    var b = cv.getBoundingClientRect(), k = W / (b.width || 1);       // the box may be scaled by the hero's own motion
    var lx = (e.clientX - b.left) * k, ly = (e.clientY - b.top) * k;
    if (!overFigure(lx, ly)) return off();
    aim.x = lx; aim.y = ly; aim.r = Math.min(200, W * .19);
    if (lens.r < 1) { lens.x = lx; lens.y = ly; }
    root.classList.add("kmc--scan");
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function off() {
    aim.r = 0;
    root.classList.remove("kmc--scan");
    if (!raf && lens.r > .5) raf = requestAnimationFrame(frame);
  }

  function frame(now) {
    lens.x += (aim.x - lens.x) * .065;          // heavy, slow follow
    lens.y += (aim.y - lens.y) * .065;
    lens.r += (aim.r - lens.r) * .045;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    if (lens.r > .5) {
      var x = lens.x, y = lens.y, r = lens.r;
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.clip();
      ctx.fillStyle = "rgba(7,8,12,.95)"; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(dots, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // a slow scan line sweeping down through the lens
      var p = ((now - t0) / 3200) % 1, sy = y - r + p * r * 2;
      var g = ctx.createLinearGradient(0, sy - 40, 0, sy + 1);
      g.addColorStop(0, "rgba(198,255,61,0)"); g.addColorStop(1, "rgba(198,255,61,.24)");
      ctx.fillStyle = g; ctx.fillRect(x - r, sy - 40, r * 2, 41);
      ctx.fillStyle = "rgba(198,255,61,.75)"; ctx.fillRect(x - r, sy, r * 2, 1);
      ctx.restore();
      // feather the edge so the lens melts into the blurred photo
      var m = ctx.createRadialGradient(x, y, r * .45, x, y, r);
      m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = m; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.globalCompositeOperation = "source-over";
    }
    raf = (lens.r > .5 || aim.r > 0) ? requestAnimationFrame(frame) : 0;
  }

  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", off);
  window.addEventListener("scroll", function () { if (window.scrollY > innerHeight * .35) off(); }, { passive: true });
  window.addEventListener("resize", function () { if (ready()) build(); });
})();
