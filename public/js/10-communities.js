/* Communities (#km-com): swap the photo to the hovered row, fade the section in once. */
(function () {
  var root = document.getElementById("km-com");
  if (!root) return;
  var body = root.querySelector(".kco-body");
  var rows = [].slice.call(root.querySelectorAll(".kco-row"));

  rows.forEach(function (row, i) {
    var on = function () { body.setAttribute("data-on", i); };
    row.addEventListener("mouseenter", on);
    row.addEventListener("focusin", on);
  });

  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) return;
  root.classList.add("kco--pre");
  var io = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    root.classList.remove("kco--pre");
    io.disconnect();
  }, { rootMargin: "0px 0px -20% 0px" });
  io.observe(root);
})();
