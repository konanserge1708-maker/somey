/**
 * Curseur stylo + traînées (canvas). Chaque segment disparaît après 1 s (TRACE_MS).
 * Désactivé : pointeur grossier, reduced-motion, sans fine pointer.
 */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  if (reduceMotion || coarsePointer || !finePointer) {
    return;
  }

  var root = document.getElementById("feather-root");
  var canvas = document.getElementById("feather-canvas");
  var nib = document.getElementById("feather-nib");
  if (!root || !canvas || !nib) {
    return;
  }

  document.body.classList.add("is-feather-cursor");

  var ctx = canvas.getContext("2d");
  var w = 0;
  var h = 0;
  var dpr = 1;

  var TRACE_MS = 1500;
  var segments = [];
  var MAX_SEGMENTS = 12000;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    segments.length = 0;
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });

  var lastX = null;
  var lastY = null;
  var mouseX = 0;
  var mouseY = 0;
  var nibX = 0;
  var nibY = 0;

  var maxJumpSq = 180 * 180;

  function renderLoop() {
    var now = Date.now();
    var cutoff = now - TRACE_MS;
    var i;
    var next = [];
    for (i = 0; i < segments.length; i++) {
      if (segments[i].t >= cutoff) {
        next.push(segments[i]);
      }
    }
    segments = next;

    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (i = 0; i < segments.length; i++) {
      var s = segments[i];
      ctx.strokeStyle = "rgba(255, 255, 255, " + s.a + ")";
      ctx.lineWidth = s.w;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
    }

    requestAnimationFrame(renderLoop);
  }

  renderLoop();

  document.addEventListener(
    "mousemove",
    function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (lastX !== null) {
        var dx = mouseX - lastX;
        var dy = mouseY - lastY;
        var distSq = dx * dx + dy * dy;
        if (distSq > 0 && distSq < maxJumpSq) {
          var speed = Math.min(Math.sqrt(distSq) / 18, 1);
          var alpha = 0.42 + speed * 0.48;
          var lw = 0.85 + speed * 0.9;
          segments.push({
            x1: lastX,
            y1: lastY,
            x2: mouseX,
            y2: mouseY,
            w: lw,
            a: alpha,
            t: Date.now(),
          });
          if (segments.length > MAX_SEGMENTS) {
            segments.splice(0, segments.length - MAX_SEGMENTS);
          }
        }
      }

      lastX = mouseX;
      lastY = mouseY;
    },
    { passive: true }
  );

  document.documentElement.addEventListener("mouseleave", function () {
    lastX = null;
    lastY = null;
  });

  window.addEventListener("blur", function () {
    lastX = null;
    lastY = null;
  });

  function tickNib() {
    nibX += (mouseX - nibX) * 0.18;
    nibY += (mouseY - nibY) * 0.18;
    nib.style.transform = "translate3d(" + nibX + "px, " + nibY + "px, 0)";
    requestAnimationFrame(tickNib);
  }

  tickNib();
})();
