/* Keep scroll pins in page order. Each section sets up its pin when it's ready, and on a slow or
   background-tab load that can happen out of order. ScrollTrigger measures pins in the order it
   holds them, so a late section above would leave everything below it at the wrong position.
   kmSort() puts them back in DOM order; sections call it before ScrollTrigger.refresh(). */
(function () {
  function el(st) { return st.trigger || st.pin || null; }
  window.kmSort = function () {
    if (!window.ScrollTrigger) return;
    ScrollTrigger.sort(function (a, b) {
      var ea = el(a), eb = el(b);
      if (ea === eb) return (b.pin ? 1 : 0) - (a.pin ? 1 : 0);
      if (!ea || !eb) return 0;
      var pos = ea.compareDocumentPosition(eb);
      if (pos & Node.DOCUMENT_POSITION_CONTAINED_BY) return -1;    // a parent section measures before its children
      if (pos & Node.DOCUMENT_POSITION_CONTAINS) return 1;
      return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
  };
  function resync() { if (window.ScrollTrigger) { window.kmSort(); ScrollTrigger.refresh(); } }
  window.addEventListener("load", function () { setTimeout(resync, 300); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(resync, 300); });
  // a tab that loaded in the background: re-check when it's first shown
  document.addEventListener("visibilitychange", function once() {
    if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", once); setTimeout(resync, 100); }
  });
})();
