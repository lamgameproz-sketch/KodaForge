(function () {
  "use strict";

  function makeBlossom(c0, c1, c2, stroke) {
    var s = 64, cv = document.createElement("canvas");
    cv.width = cv.height = s;
    var g = cv.getContext("2d");
    g.translate(s / 2, s / 2);
    for (var i = 0; i < 5; i++) {
      g.save();
      g.rotate((i * Math.PI * 2) / 5);
      var grad = g.createRadialGradient(0, -9, 2, 0, -12, 17);
      grad.addColorStop(0, c0);
      grad.addColorStop(0.52, c1);
      grad.addColorStop(1, c2);
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(0, -13, 9.2, 13.5, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = stroke;
      g.lineWidth = 0.8;
      g.stroke();
      g.restore();
    }
    var cg = g.createRadialGradient(0, 0, 0, 0, 0, 6);
    cg.addColorStop(0, "#fff7cc");
    cg.addColorStop(0.6, "#f59e0b");
    cg.addColorStop(1, "#d97706");
    g.fillStyle = cg;
    g.beginPath();
    g.arc(0, 0, 4.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(255, 255, 255, 0.85)";
    for (i = 0; i < 7; i++) {
      var a = (i * Math.PI * 2) / 7;
      g.beginPath();
      g.arc(Math.cos(a) * 8, Math.sin(a) * 8, 1.15, 0, Math.PI * 2);
      g.fill();
    }
    return cv;
  }

  function makePetal(c0, c1) {
    var s = 32, cv = document.createElement("canvas");
    cv.width = cv.height = s;
    var g = cv.getContext("2d");
    var grad = g.createLinearGradient(8, 4, 24, 28);
    grad.addColorStop(0, c0);
    grad.addColorStop(1, c1);
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(16, 3);
    g.bezierCurveTo(27, 8, 27, 22, 16, 29);
    g.bezierCurveTo(5, 22, 5, 8, 16, 3);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(190, 24, 93, 0.14)";
    g.lineWidth = 0.8;
    g.stroke();
    return cv;
  }

  function createScene(env) {
    var ctx = env.ctx, w = env.w, h = env.h, reduced = env.reduced, Fx = env.Fx;
    var TAU = Fx.TAU, rand = Fx.rand, clamp = Fx.clamp, glow = Fx.glow;
    var sprites = [
      makeBlossom("#fff1f5", "#f9a8d4", "#f472b6", "rgba(190, 24, 93, 0.16)"),
      makeBlossom("#ffe4e6", "#fda4af", "#fb7185", "rgba(190, 24, 93, 0.14)"),
      makeBlossom("#fff7d6", "#fcd34d", "#f59e0b", "rgba(180, 83, 9, 0.16)"),
    ];
    var petalSprites = [
      makePetal("#fbcfe8", "#f472b6"),
      makePetal("#fde68a", "#f59e0b"),
    ];
    // ---- hanging lanterns along the top corners ----
    var anchors = w < 640 ? [14, w - 14] : [16, 48, 84, w - 84, w - 48, w - 16];
    var lengths = w < 640 ? [24, 34] : [30, 60, 22, 22, 60, 30];
    var lanterns = anchors.map(function (x, i) {
      var big = i === 1 || i === 4;
      return {
        x: x, len: lengths[i],
        rx: w < 640 ? 10 : big ? 15 : 11.5,
        ry: w < 640 ? 13 : big ? 20 : 15,
        phase: i * 1.37 + 0.5, speed: rand(0.75, 1.1), amp: rand(0.04, 0.07),
        warm: i % 2 === 1,
      };
    });

    // ---- falling peach / apricot blossoms and loose petals ----
    var flowerCount = reduced ? clamp(Math.round(w / 70), 10, 20) : clamp(Math.round(w / 55), 10, 26);
    var blossoms = [];
    for (var i = 0; i < flowerCount; i++) {
      var kindRoll = Math.random();
      blossoms.push({
        x: rand(-20, w + 20),
        y: reduced ? rand(20, h * 0.9) : rand(-h * 0.2, h),
        size: rand(15, 27), rot: rand(0, TAU), vr: rand(-1.4, 1.4),
        vx: rand(-10, 10), vy: rand(20, 48),
        sway: rand(12, 34), phase: rand(0, TAU), swaySpeed: rand(0.5, 1.05),
        sprite: kindRoll < 0.34 ? 2 : kindRoll < 0.67 ? 0 : 1,
        alpha: rand(0.72, 0.96),
      });
    }
    var looseCount = clamp(Math.round(w / 85), 8, 20);
    var loose = [];
    for (i = 0; i < looseCount; i++) {
      loose.push({
        x: rand(-20, w + 20), y: reduced ? rand(10, h * 0.92) : rand(-h * 0.15, h),
        size: rand(8, 15), rot: rand(0, TAU), vr: rand(-2, 2),
        vx: rand(-14, 10), vy: rand(26, 56),
        sway: rand(14, 38), phase: rand(0, TAU), swaySpeed: rand(0.6, 1.2),
        petal: Math.random() < 0.42 ? 1 : 0, alpha: rand(0.62, 0.9),
      });
    }

    // ---- drifting golden dust ----
    var dustCount = clamp(Math.round(w / 46), 14, 36);
    var dust = [];
    for (i = 0; i < dustCount; i++) {
      dust.push({
        x: rand(0, w), y: rand(0, h), r: rand(2.2, 5),
        vx: rand(-5, 5), vy: rand(-9, -2),
        phase: rand(0, TAU), speed: rand(0.9, 2), amp: rand(4, 12),
      });
    }

    // ---- occasional firework bursts ----
    var bursts = [], fwTimer = reduced ? 0 : 1.2, fwIndex = 0;
    var FW_COLORS = [[239, 68, 68], [245, 158, 11], [236, 72, 153], [217, 119, 6], [244, 63, 94], [250, 204, 21]];
    function spawnBurst() {
      var right = Math.random() < 0.5;
      var x = right ? rand(w * 0.72, w * 0.9) : rand(w * 0.1, w * 0.28);
      var y = rand(h * 0.12, h * 0.3);
      if (w < 640) { x = rand(w * 0.16, w * 0.84); y = rand(h * 0.1, h * 0.24); }
      var col = FW_COLORS[fwIndex++ % FW_COLORS.length];
      var count = w < 640 ? 30 : 44;
      var sparks = [];
      for (var k = 0; k < count; k++) {
        sparks.push({
          a: (k / count) * TAU + rand(-0.07, 0.07),
          v: rand(56, 138) * (w < 640 ? 0.85 : 1),
          s: rand(1.2, 2.3), warm: Math.random() < 0.25,
        });
      }
      bursts.push({ x: x, y: y, age: reduced ? 0.72 : 0, dur: rand(1.5, 1.9), col: col, sparks: sparks });
    }
    if (reduced) spawnBurst();
    function update(dt, t) {
      var i, p;
      for (i = 0; i < blossoms.length; i++) {
        p = blossoms[i];
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * p.swaySpeed + p.phase) * p.sway) * dt;
        p.rot += p.vr * dt;
        if (p.y > h + 28) { p.y = -28; p.x = rand(-20, w + 20); }
        if (p.x > w + 34) p.x = -28;
        else if (p.x < -34) p.x = w + 28;
      }
      for (i = 0; i < loose.length; i++) {
        p = loose[i];
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * p.swaySpeed + p.phase) * p.sway) * dt;
        p.rot += p.vr * dt;
        if (p.y > h + 18) { p.y = -18; p.x = rand(-20, w + 20); }
        if (p.x > w + 24) p.x = -20;
        else if (p.x < -24) p.x = w + 20;
      }
      for (i = 0; i < dust.length; i++) {
        p = dust[i];
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * p.speed + p.phase) * p.amp) * dt;
        if (p.y < -12) { p.y = h + 12; p.x = rand(0, w); }
        if (p.x < -12) p.x = w + 12;
        else if (p.x > w + 12) p.x = -12;
      }
      fwTimer -= dt;
      if (fwTimer <= 0) {
        spawnBurst();
        fwTimer = rand(3.2, 5.6);
      }
      for (i = bursts.length - 1; i >= 0; i--) {
        bursts[i].age += dt;
        if (bursts[i].age > bursts[i].dur) bursts.splice(i, 1);
      }
    }
    function drawAmbience() {
      var r = Math.max(w * 0.42, 380), band = Math.min(h, 620);
      var g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g1.addColorStop(0, "rgba(239, 68, 68, 0.09)");
      g1.addColorStop(0.55, "rgba(245, 158, 11, 0.04)");
      g1.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, band);
      var g2 = ctx.createRadialGradient(w, 0, 0, w, 0, r);
      g2.addColorStop(0, "rgba(245, 158, 11, 0.1)");
      g2.addColorStop(0.55, "rgba(239, 68, 68, 0.04)");
      g2.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g2;
      ctx.fillRect(w * 0.5, 0, w * 0.5, band);
    }

    function drawLantern(l, t) {
      var sway = reduced ? 0 : Math.sin(t * l.speed + l.phase) * l.amp + Math.sin(t * l.speed * 0.53 + l.phase * 1.7) * l.amp * 0.4;
      ctx.save();
      ctx.translate(l.x, 0);
      ctx.rotate(sway);
      var cy = l.len + l.ry;
      var gs = l.rx * 6.5;
      ctx.globalAlpha = 0.46;
      ctx.drawImage(glow(l.warm ? "255, 176, 80" : "255, 100, 90"), -gs / 2, cy - gs / 2, gs, gs);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(161, 98, 45, 0.55)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, l.len);
      ctx.stroke();
      ctx.strokeStyle = l.warm ? "#fbbf24" : "#f87171";
      ctx.lineWidth = 1.3;
      for (var k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 1.4, cy + l.ry + 4);
        ctx.quadraticCurveTo(k * 2 + sway * 30, cy + l.ry + 13, k * 2.4, cy + l.ry + 22);
        ctx.stroke();
      }
      var g = ctx.createLinearGradient(-l.rx, 0, l.rx, 0);
      if (l.warm) {
        g.addColorStop(0, "#b45309"); g.addColorStop(0.28, "#f59e0b"); g.addColorStop(0.5, "#fde68a");
        g.addColorStop(0.72, "#f97316"); g.addColorStop(1, "#9a3412");
      } else {
        g.addColorStop(0, "#7f1d1d"); g.addColorStop(0.3, "#ef4444"); g.addColorStop(0.5, "#fca5a5");
        g.addColorStop(0.72, "#dc2626"); g.addColorStop(1, "#7f1d1d");
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, cy, l.rx, l.ry, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = l.warm ? "rgba(146, 64, 14, 0.35)" : "rgba(127, 29, 29, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = l.warm ? "rgba(146, 64, 14, 0.24)" : "rgba(127, 29, 29, 0.26)";
      ctx.lineWidth = 0.9;
      [-0.5, 0.06, 0.78].forEach(function (rx) {
        ctx.beginPath();
        ctx.ellipse(0, cy, l.rx * Math.abs(rx), l.ry, 0, 0, TAU);
        ctx.stroke();
      });
      ctx.strokeStyle = "rgba(255, 255, 255, 0.36)";
      ctx.lineWidth = 1.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.ellipse(-l.rx * 0.32, cy - l.ry * 0.06, l.rx * 0.2, l.ry * 0.62, 0, Math.PI * 0.72, Math.PI * 1.32);
      ctx.stroke();
      var cg = ctx.createLinearGradient(-l.rx, 0, l.rx, 0);
      cg.addColorStop(0, "#b45309"); cg.addColorStop(0.45, "#fde68a"); cg.addColorStop(1, "#d97706");
      ctx.fillStyle = cg;
      var capW = l.rx * 1.12, capH = Math.max(4, l.ry * 0.24);
      ctx.fillRect(-capW / 2, cy - l.ry - capH * 0.55, capW, capH);
      ctx.fillRect(-capW * 0.42, cy + l.ry - capH * 0.35, capW * 0.84, capH);
      ctx.restore();
    }
    function drawBursts() {
      if (!bursts.length) return;
      ctx.save();
      for (var b = 0; b < bursts.length; b++) {
        var fw = bursts[b];
        var age = fw.age;
        var fade = clamp(1 - age / fw.dur, 0, 1);
        if (fade <= 0) continue;
        var rgb = fw.col[0] + ", " + fw.col[1] + ", " + fw.col[2];
        var drag = 1.85;
        var k = (1 - Math.exp(-drag * age)) / drag;
        var k2 = (1 - Math.exp(-drag * Math.max(0, age - 0.06))) / drag;
        var age2 = Math.max(0, age - 0.06);
        ctx.globalAlpha = 0.34 * fade;
        ctx.drawImage(glow(rgb), fw.x - 62, fw.y - 62, 124, 124);
        for (var i = 0; i < fw.sparks.length; i++) {
          var sp = fw.sparks[i];
          var ca = Math.cos(sp.a), sa = Math.sin(sp.a);
          var x = fw.x + ca * sp.v * k;
          var y = fw.y + sa * sp.v * k + 24 * age * age;
          var px = fw.x + ca * sp.v * k2;
          var py = fw.y + sa * sp.v * k2 + 24 * age2 * age2;
          var tw = Math.sin(age * 18 + i * 1.7 + sp.a);
          var a = clamp(fade * (0.55 + 0.45 * tw * tw), 0, 1);
          ctx.globalAlpha = a;
          ctx.strokeStyle = "rgb(" + rgb + ")";
          ctx.lineWidth = sp.s * 0.95;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, y);
          ctx.stroke();
          var gs = 22 * (sp.warm ? 0.72 : 1);
          ctx.globalAlpha = a * 0.68;
          ctx.drawImage(glow(sp.warm ? "255, 224, 130" : rgb), x - gs / 2, y - gs / 2, gs, gs);
          ctx.globalAlpha = a;
          ctx.fillStyle = sp.warm ? "#fff3c4" : "rgb(" + rgb + ")";
          ctx.beginPath();
          ctx.arc(x, y, sp.s, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    function drawPetals(t) {
      ctx.save();
      var i, p;
      for (i = 0; i < loose.length; i++) {
        p = loose[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(petalSprites[p.petal], -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
      for (i = 0; i < blossoms.length; i++) {
        p = blossoms[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot + (reduced ? 0 : Math.sin(t * p.swaySpeed + p.phase) * 0.18));
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sprites[p.sprite], -p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
      ctx.restore();
    }

    function drawDust(t) {
      ctx.save();
      for (var i = 0; i < dust.length; i++) {
        var p = dust[i];
        var a = reduced ? 0.56 : 0.34 + 0.42 * (0.5 + 0.5 * Math.sin(t * p.speed + p.phase));
        var gs = p.r * 3.6;
        ctx.globalAlpha = a;
        ctx.drawImage(glow("255, 196, 86"), p.x - gs / 2, p.y - gs / 2, gs, gs);
        ctx.fillStyle = "#ffe7a3";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.34, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function render(t, dt) {
      if (dt > 0) update(dt, t);
      ctx.clearRect(0, 0, w, h);
      drawAmbience();
      for (var i = 0; i < lanterns.length; i++) drawLantern(lanterns[i], t);
      drawBursts();
      drawDust(t);
      drawPetals(t);
    }

    return { render: render };





  }

  window.KodaFestiveScenes = window.KodaFestiveScenes || {};
  window.KodaFestiveScenes.tet = createScene;
})();
