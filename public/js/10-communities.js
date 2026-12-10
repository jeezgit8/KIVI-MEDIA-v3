/* Communities (#km-com).
   Live mode: the stage pins and scroll drives an "aperture". A lime slit opens into the first photo, then each
   next photo is wiped up behind a lime edge while the one before sinks into shadow. Only clip-paths and
   transforms move, and every move ends at scale 1 / translate 0, so whenever you stop on a community its photo
   is the untouched <img>. The cursor turns into a "Visit" pill over the photo.
   Without GSAP or with reduced motion: the plain list, with the photo following the hovered row. */
(function () {
  var root = document.getElementById("km-com");
  if (!root) return;
  var stage = root.querySelector(".kco-stage"), body = root.querySelector(".kco-body"), head = root.querySelector(".kco-head");
  var rows = [].slice.call(root.querySelectorAll(".kco-row")), pics = [].slice.call(root.querySelectorAll(".kco-pics img"));
  var count = root.querySelector(".kco-count"), cur = root.querySelector(".kco-cur");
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
        var libs = window.gsap && window.ScrollTrigger, prev = document.getElementById("km-say") || document.getElementById("km-res");
        var prevPinned = libs && prev && ScrollTrigger.getAll().some(function (s) { return s.trigger === prev && s.pin; });
        if (libs && (!prev || prevPinned || Date.now() - t0 > 12000)) return res();
        if (Date.now() - t0 > 16000) return rej();
        setTimeout(poll, 120);
      })();
    });
  }
  ready().then(init).catch(plain);

  function el(tag, cls, parent) { var e = document.createElement(tag); e.className = cls; if (parent) parent.appendChild(e); return e; }

  function init() {
    gsap.registerPlugin(ScrollTrigger);
    var mobile = innerWidth < 760;
    var links = rows.map(function (r) { return r.querySelector(".kco-link"); });

    // ---------- build the frame from the list's own photos ----------
    var frame = el("a", "kco-frame", stage);
    frame.target = "_blank"; frame.rel = "noopener"; frame.tabIndex = -1; frame.setAttribute("aria-hidden", "true");
    var shots = pics.map(function (img, i) {
      img.loading = "eager";
      var lead = i ? el("div", "kco-lead", frame) : null;   // lime edge that runs ahead of each new photo
      var shot = el("div", "kco-shot", frame);
      shot.appendChild(img);
      return { lead: lead, shot: shot, img: img, shade: el("div", "kco-shade", shot) };
    });
    var visit = el("span", "kco-visit", frame);

    var meta = el("div", "kco-meta", stage);
    meta.setAttribute("aria-hidden", "true");
    meta.appendChild(count);
    var fill = el("i", "kco-fill", el("span", "kco-track", meta));
    var url = el("span", "kco-url", meta);

    // big abbreviations roll up letter by letter
    rows.forEach(function (r) {
      var a = r.querySelector(".kco-abbr"), t = a.textContent;
      a.setAttribute("aria-label", t);
      a.innerHTML = t.split("").map(function (c, i) { return '<span class="kco-ch" aria-hidden="true" style="--i:' + i + '">' + c + "</span>"; }).join("");
    });

    root.classList.add("kco--live");

    // ---------- copy follows the timeline ----------
    var state = -1;
    function setState(s) {                       // 0 intro · 1..3 communities
      if (s === state) return; state = s;
      head.classList.toggle("is-on", s === 0);
      rows.forEach(function (r, i) { r.classList.toggle("is-on", s === i + 1); });
      root.classList.toggle("kco--rows", s > 0);
      if (s > 0) {
        var a = links[s - 1];
        cur.textContent = "0" + s;
        frame.href = a.href;
        url.textContent = a.hostname.replace(/^www\./, "") + a.pathname.replace(/\/$/, "");
        visit.textContent = a.querySelector(".kco-cta").textContent + " ↗";
      }
    }
    setState(0);

    // ---------- the sequence (timeline seconds are just scroll distance) ----------
    // clip-paths run through plain numbers: the browser shortens inset() strings, which breaks string tweens
    var R = mobile ? 14 : 18;
    function clip(node, t, r, b, l, round) {
      var c = { t: t, r: r, b: b, l: l };
      c.apply = function () { node.style.clipPath = "inset(" + c.t + "% " + c.r + "% " + c.b + "% " + c.l + "%" + (round ? " round " + R + "px" : "") + ")"; };
      c.apply();
      return c;
    }
    function open(c, v, dur, ease, pos) { v.duration = dur; v.ease = ease; v.onUpdate = c.apply; tl.to(c, v, pos); }
    var cFrame = clip(frame, 50, 49.6, 50, 49.6, true), cFirst = clip(shots[0].shot, 0, 50, 0, 50);
    gsap.set(shots[0].img, { scale: 1.3 });
    shots.slice(1).forEach(function (s) {
      s.cLead = clip(s.lead, 100, 0, 0, 0); s.cShot = clip(s.shot, 100, 0, 0, 0);
      gsap.set(s.img, { yPercent: 16, scale: 1.16 });
    });

    var HOLD = 1, MOVE = 1.3;
    var tl = gsap.timeline({ defaults: { ease: "none" }, paused: true });
    // the slit stands up, opens sideways, and the first photo follows the lime edges out
    open(cFrame, { t: 0, b: 0 }, .45, "power2.out", .15);
    open(cFrame, { l: 0, r: 0 }, MOVE, "power3.inOut", .6);
    open(cFirst, { l: 0, r: 0 }, MOVE, "power3.inOut", .78);
    tl.to(shots[0].img, { scale: 1, duration: MOVE + .3, ease: "power2.out" }, .6);
    var at = .6 + MOVE + .3;
    tl.addLabel("s1", at + HOLD * .45);
    at += HOLD;
    var marks = [{ t: 1.4, s: 1 }];
    for (var i = 1; i < shots.length; i++) {
      var p = shots[i - 1], n = shots[i];
      open(n.cLead, { t: 0 }, MOVE, "power3.inOut", at);
      open(n.cShot, { t: 0 }, MOVE, "power3.inOut", at + .16);
      tl.to(n.img, { yPercent: 0, scale: 1, duration: MOVE + .04, ease: "power2.out" }, at + .16)
        .to(p.img, { yPercent: -9, duration: MOVE, ease: "power2.in" }, at)
        .to(p.shade, { opacity: .7, duration: MOVE }, at);
      marks.push({ t: at + MOVE * .5, s: i + 1 });
      at += MOVE + .2;
      tl.addLabel("s" + (i + 1), at + HOLD * .45);
      at += HOLD;
    }
    tl.to({}, { duration: .2 }, at);              // a little rest on the last one before the page moves on
    var D = tl.duration(), first = marks[0].t;
    tl.eventCallback("onUpdate", function () {
      var t = tl.time(), s = 0;
      marks.forEach(function (m) { if (t >= m.t) s = m.s; });
      setState(s);
      fill.style.transform = "scaleX(" + Math.max(0, Math.min(1, (t - first) / (D - .2 - first))) + ")";
    });

    var st = ScrollTrigger.create({
      trigger: root, start: "top top", end: function () { return "+=" + Math.round(innerHeight * D * (mobile ? .62 : .72)); },
      pin: stage, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true,
      animation: tl, scrub: .9
    });

    // nav link lands on the first community, fully open
    document.querySelectorAll('a[href="#communities"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        window.scrollTo({ top: st.start + (st.end - st.start) * tl.labels.s1 / D, behavior: "smooth" });
      });
    });

    // ---------- cursor: a "Visit" pill that trails the pointer over the photo ----------
    if (!mobile && matchMedia("(pointer:fine)").matches) {
      var x = 0, y = 0, ax = 0, ay = 0, raf = 0;
      var aim = function (e) {
        var b = frame.getBoundingClientRect();
        ax = e.clientX - b.left - visit.offsetWidth / 2; ay = e.clientY - b.top - visit.offsetHeight / 2;
      };
      var move = function () {
        raf = 0;
        x += (ax - x) * .2; y += (ay - y) * .2;
        visit.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
        if (Math.abs(ax - x) + Math.abs(ay - y) > .5) raf = requestAnimationFrame(move);
      };
      frame.addEventListener("pointerenter", function (e) { aim(e); x = ax; y = ay; move(); frame.classList.toggle("is-hover", state > 0); });
      frame.addEventListener("pointermove", function (e) { aim(e); frame.classList.toggle("is-hover", state > 0); if (!raf) raf = requestAnimationFrame(move); });
      frame.addEventListener("pointerleave", function () { frame.classList.remove("is-hover"); });
    }
    // the photo only opens a site once a community is showing
    frame.addEventListener("click", function (e) { if (state < 1) e.preventDefault(); });

    (window.kmSort ? kmSort() : ScrollTrigger.sort()); ScrollTrigger.refresh();
  }
})();
