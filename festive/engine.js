(function () {
  "use strict";

  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function easeOutCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function easeInCubic(p) { return p * p * p; }
  function easeOutBack(p) {
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  }

  // Soft radial glow sprites, cached by RGB string ("255, 214, 120").
  var glowCache = {};
  function glow(rgb) {
    if (glowCache[rgb]) return glowCache[rgb];
    var size = 64, c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(" + rgb + ", 0.95)");
    grad.addColorStop(0.28, "rgba(" + rgb + ", 0.55)");
    grad.addColorStop(0.62, "rgba(" + rgb + ", 0.16)");
    grad.addColorStop(1, "rgba(" + rgb + ", 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    glowCache[rgb] = c;
    return c;
  }

  var Fx = {
    TAU: TAU, clamp: clamp, lerp: lerp, rand: rand,
    easeOutCubic: easeOutCubic, easeInCubic: easeInCubic, easeOutBack: easeOutBack,
    glow: glow,
  };
  window.KodaFestiveScenes = window.KodaFestiveScenes || {};

  var MODES = [
    { id: "noel", label: "Giáng sinh", icon: "snow" },
    { id: "tet", label: "Tết", icon: "flower" },
    { id: "trungthu", label: "Trung thu", icon: "moon" },
    { id: "off", label: "Tắt", icon: "off" },
  ];
  var ICONS = {
    snow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8M8.6 4.2 12 7.4l3.4-3.2M8.6 19.8 12 16.6l3.4 3.2M4.5 10.6l4.2 1.3-1.3-4.2M19.5 13.4l-4.2-1.3 1.3 4.2M19.5 10.6l-4.2 1.3 1.3-4.2M4.5 13.4l4.2-1.3-1.3 4.2"/></svg>',
    flower: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.6" r="3.1"/><circle cx="17.9" cy="9.9" r="3.1"/><circle cx="15.6" cy="16.9" r="3.1"/><circle cx="8.4" cy="16.9" r="3.1"/><circle cx="6.1" cy="9.9" r="3.1"/><circle cx="12" cy="12" r="2.2" fill="#fde68a"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14.8 3.2a9 9 0 1 0 6 15.3 9.6 9.6 0 0 1-6-15.3Z"/><path d="m18.6 4.4.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8.8-1.9Z" fill="#fde68a"/></svg>',
    off: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };
  var STORAGE_KEY = "kodaforge-festival";
  function readSaved() {
    try {
      var v = localStorage.getItem(STORAGE_KEY);
      return MODES.some(function (m) { return m.id === v; }) ? v : null;
    } catch (e) { return null; }
  }
  function defaultMode() {
    try {
      var q = new URLSearchParams(window.location.search).get("festival");
      if (q && MODES.some(function (m) { return m.id === q; })) return q;
    } catch (e) {}
    var saved = readSaved();
    if (saved) return saved;
    var month = new Date().getMonth();
    if (month === 11) return "noel";          // December
    if (month === 0 || month === 1) return "tet"; // Jan - Feb
    if (month === 8 || month === 9) return "trungthu"; // Sep - Oct
    return "off";
  }

  function boot() {
    var canvas = document.getElementById("festive-canvas");
    var dock = document.getElementById("festive-dock");
    var options = document.getElementById("festive-options");
    if (!canvas || !dock || !options || !canvas.getContext) return;

    var ctx = canvas.getContext("2d");
    var w = 0, h = 0, dpr = 1;
    var mode = "off";
    var scene = null;
    var rafId = 0;
    var lastTs = 0;
    var sceneTime = 0;
    var resizeRaf = 0;
    var motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

    function makeButton(m) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "festive-btn";
      b.dataset.mode = m.id;
      b.setAttribute("aria-pressed", "false");
      b.title = m.id === "off" ? "Tắt hiệu ứng lễ hội" : "Hiệu ứng " + m.label;
      b.innerHTML = ICONS[m.icon] + "<span>" + m.label + "</span>";
      b.addEventListener("click", function () { setMode(m.id, true); });
      return b;
    }
    MODES.forEach(function (m) { options.appendChild(makeButton(m)); });
    dock.hidden = false;

    function syncButtons() {
      dock.dataset.mode = mode;
      Array.prototype.forEach.call(options.children, function (b) {
        b.setAttribute("aria-pressed", b.dataset.mode === mode ? "true" : "false");
      });
    }
    function resize() {
      w = window.innerWidth || document.documentElement.clientWidth;
      h = window.innerHeight || document.documentElement.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function stopLoop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }
    function frame(ts) {
      if (!scene || mode === "off") { rafId = 0; return; }
      var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000 || 0.016));
      lastTs = ts;
      sceneTime += dt;
      scene.render(sceneTime, dt);
      rafId = requestAnimationFrame(frame);
    }
    function startLoop() {
      stopLoop();
      if (!scene || mode === "off" || motionQuery.matches || document.hidden) return;
      lastTs = performance.now();
      rafId = requestAnimationFrame(frame);
    }
    function buildScene() {
      stopLoop();
      scene = null;
      sceneTime = 0;
      ctx.clearRect(0, 0, w, h);
      if (mode === "off") return;
      var factory = window.KodaFestiveScenes && window.KodaFestiveScenes[mode];
      if (typeof factory !== "function") return;
      scene = factory({ ctx: ctx, w: w, h: h, dpr: dpr, reduced: !!motionQuery.matches, Fx: Fx });
      if (scene && typeof scene.render === "function") scene.render(0, 0);
      if (scene && !motionQuery.matches) startLoop();
    }
    function setMode(next, persist) {
      if (!MODES.some(function (m) { return m.id === next; })) next = "off";
      mode = next;
      syncButtons();
      if (persist) {
        try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) {}
      }
      buildScene();
    }
    function onResize() {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(function () {
        resizeRaf = 0;
        resize();
        buildScene();
      });
    }
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("orientationchange", onResize, { passive: true });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopLoop();
      else if (scene && mode !== "off" && !motionQuery.matches) startLoop();
    });
    if (motionQuery.addEventListener) motionQuery.addEventListener("change", buildScene);
    else if (motionQuery.addListener) motionQuery.addListener(buildScene);

    resize();
    setMode(defaultMode(), false);
  }

  // Deferred scene scripts run after engine.js, so wait for DOMContentLoaded
  // (which fires after every deferred script) before building the first scene.
  if (document.readyState === "complete") boot();
  else document.addEventListener("DOMContentLoaded", boot);
})();
