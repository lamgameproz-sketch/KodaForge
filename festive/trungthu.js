(function () {
  "use strict";

  function createScene(env) {
    var ctx = env.ctx, w = env.w, h = env.h, reduced = env.reduced, Fx = env.Fx;
    var TAU = Fx.TAU, rand = Fx.rand, clamp = Fx.clamp, glow = Fx.glow;

    // ---- full moon in the top-right sky ----
    var mr = clamp(Math.min(w, h) * 0.075, 26, 58);
    var mx = w - clamp(w * 0.13, mr + 32, 168);
    var my = clamp(h * 0.17, mr + 78, 156);

    // ---- twinkling stars ----
    var starCount = clamp(Math.round((w * h) / 18000), 34, 96);
    var stars = [];
    for (var i = 0; i < starCount; i++) {
      stars.push({
        x: rand(0, w), y: rand(0, h * 0.86),
        r: rand(0.7, 2), phase: rand(0, TAU), speed: rand(0.6, 1.8),
        warm: Math.random() < 0.35, a: rand(0.35, 0.8),
      });
    }

    // ---- rising paper sky lanterns ----
    var lanternCount = w < 640 ? 5 : clamp(Math.round(w / 120), 8, 14);
    var skyLanterns = [];
    function seedLantern(randomY) {
      var s = rand(0.35, 1);
      return {
        x: rand(w * 0.05, w * 0.95),
        y: randomY ? rand(0, h * 0.86) : h + rand(20, 160),
        s: s, vy: rand(10, 22) * (0.7 + s * 0.5),
        sway: rand(10, 26), phase: rand(0, TAU), swaySpeed: rand(0.35, 0.8),
        tilt: rand(-0.12, 0.12), warm: Math.random() < 0.4,
      };
    }
    for (i = 0; i < lanternCount; i++) skyLanterns.push(seedLantern(reduced || i < lanternCount - 2));

    // ---- falling golden osmanthus petals ----
    var petalCount = clamp(Math.round(w / 90), 8, 18);
    var petals = [];
    for (i = 0; i < petalCount; i++) {
      petals.push({
        x: rand(-20, w + 20), y: reduced ? rand(10, h * 0.9) : rand(-h * 0.15, h),
        size: rand(5, 10), rot: rand(0, TAU), vr: rand(-1.6, 1.6),
        vx: rand(-8, 8), vy: rand(14, 30), sway: rand(10, 26),
        phase: rand(0, TAU), swaySpeed: rand(0.5, 1.1), alpha: rand(0.55, 0.9),
      });
    }

    // ---- drifting fireflies ----
    var flyCount = clamp(Math.round(w / 55), 10, 26);
    var flies = [];
    for (i = 0; i < flyCount; i++) {
      flies.push({
        x: rand(0, w), y: rand(h * 0.25, h), r: rand(1.6, 3.4),
        vx: rand(-7, 7), vy: rand(-11, -2), phase: rand(0, TAU),
        speed: rand(0.8, 1.9), amp: rand(8, 22), blue: Math.random() < 0.4,
      });
    }
    function update(dt, t) {
      var i, l, p;
      for (i = 0; i < skyLanterns.length; i++) {
        l = skyLanterns[i];
        l.y -= l.vy * dt;
        l.x += Math.sin(t * l.swaySpeed + l.phase) * l.sway * 0.22 * dt;
        if (l.y < -80 * l.s) {
          skyLanterns[i] = seedLantern(false);
        }
      }
      for (i = 0; i < petals.length; i++) {
        p = petals[i];
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * p.swaySpeed + p.phase) * p.sway) * dt;
        p.rot += p.vr * dt;
        if (p.y > h + 20) { p.y = -20; p.x = rand(-20, w + 20); }
        if (p.x > w + 24) p.x = -20;
        else if (p.x < -24) p.x = w + 20;
      }
      for (i = 0; i < flies.length; i++) {
        p = flies[i];
        p.x += (p.vx + Math.sin(t * p.speed + p.phase) * p.amp) * dt;
        p.y += (p.vy + Math.cos(t * p.speed * 0.7 + p.phase) * p.amp * 0.5) * dt;
        if (p.y < h * 0.16) { p.y = h + 10; p.x = rand(0, w); }
        if (p.x > w + 16) p.x = -12;
        else if (p.x < -16) p.x = w + 12;
      }
    }
    function drawSky(t) {
      var r = Math.max(w * 0.5, 460);
      var g = ctx.createRadialGradient(mx, my, 0, mx, my, r);
      g.addColorStop(0, "rgba(99, 102, 241, 0.1)");
      g.addColorStop(0.42, "rgba(129, 140, 248, 0.05)");
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      var hs = mr * 9;
      ctx.globalAlpha = reduced ? 0.5 : 0.46 + 0.06 * Math.sin(t * 0.7);
      ctx.drawImage(glow("255, 214, 130"), mx - hs / 2, my - hs / 2, hs, hs);
      ctx.globalAlpha = 0.38;
      var hs2 = mr * 4.4;
      ctx.drawImage(glow("255, 236, 180"), mx - hs2 / 2, my - hs2 / 2, hs2, hs2);
      ctx.globalAlpha = reduced ? 0.84 : 0.92;
      var mg = ctx.createRadialGradient(mx - mr * 0.32, my - mr * 0.34, mr * 0.1, mx, my, mr);
      mg.addColorStop(0, "#fffdf2");
      mg.addColorStop(0.55, "#fff4c7");
      mg.addColorStop(1, "#fbe08a");
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = "#c98a2e";
      var craters = [[-0.28, -0.18, 0.2], [0.24, 0.12, 0.28], [-0.08, 0.36, 0.13], [0.32, -0.34, 0.1]];
      for (var i = 0; i < craters.length; i++) {
        ctx.beginPath();
        ctx.arc(mx + craters[i][0] * mr, my + craters[i][1] * mr, craters[i][2] * mr, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawStars(t) {
      ctx.save();
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = reduced ? 0.78 : 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
        var a = s.a * clamp(tw, 0.14, 1);
        var gs = s.r * 6.5;
        ctx.globalAlpha = a * 0.55;
        ctx.drawImage(glow(s.warm ? "253, 186, 116" : "129, 140, 248"), s.x - gs / 2, s.y - gs / 2, gs, gs);
        ctx.globalAlpha = a;
        ctx.fillStyle = s.warm ? "#fbbf24" : "#818cf8";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 0.58, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    function drawSkyLantern(l, t) {
      var s = l.s;
      var rot = l.tilt + (reduced ? 0 : Math.sin(t * l.swaySpeed + l.phase) * 0.09);
      var alpha = Math.min(0.94, 0.34 + 0.52 * s);
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(rot);
      var gs = 96 * s;
      ctx.globalAlpha = alpha * 0.62;
      ctx.drawImage(glow(l.warm ? "251, 146, 60" : "253, 186, 116"), -gs / 2, -gs / 2, gs, gs);
      ctx.globalAlpha = alpha;
      var bw = 14 * s, bh = 20 * s;
      var g = ctx.createLinearGradient(0, -bh * 0.55, 0, bh * 0.55);
      g.addColorStop(0, "#d97706");
      g.addColorStop(0.3, "#fbbf24");
      g.addColorStop(0.55, "#fff3c4");
      g.addColorStop(0.8, "#f97316");
      g.addColorStop(1, "#b45309");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-bw * 0.72, -bh * 0.55);
      ctx.quadraticCurveTo(0, -bh * 0.72, bw * 0.72, -bh * 0.55);
      ctx.lineTo(bw, bh * 0.28);
      ctx.quadraticCurveTo(0, bh * 0.55, -bw, bh * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(154, 52, 18, 0.35)";
      ctx.lineWidth = Math.max(0.7, s);
      ctx.stroke();
      ctx.fillStyle = "#92400e";
      ctx.fillRect(-bw * 0.62, bh * 0.32, bw * 1.24, Math.max(1.2, bh * 0.1));
      ctx.fillStyle = "#fffbeb";
      ctx.beginPath();
      ctx.arc(0, bh * 0.28, Math.max(1.2, bw * 0.16), 0, TAU);
      ctx.fill();
      ctx.globalAlpha = alpha * 0.48;
      ctx.fillStyle = "#fff7ed";
      ctx.beginPath();
      ctx.ellipse(0, -bh * 0.05, bw * 0.34, bh * 0.4, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    function drawPetals(t) {
      ctx.save();
      for (var i = 0; i < petals.length; i++) {
        var p = petals[i];
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot + (reduced ? 0 : Math.sin(t * p.swaySpeed + p.phase) * 0.4));
        ctx.globalAlpha = p.alpha;
        var g = ctx.createLinearGradient(-p.size, 0, p.size, p.size);
        g.addColorStop(0, "#fef3c7");
        g.addColorStop(1, "#f59e0b");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.5, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    function drawFlies(t) {
      ctx.save();
      for (var i = 0; i < flies.length; i++) {
        var f = flies[i];
        var tw = reduced ? 0.62 : 0.38 + 0.62 * (0.5 + 0.5 * Math.sin(t * f.speed + f.phase));
        var a = clamp(tw * 0.85, 0, 1);
        var gs = f.r * 6;
        ctx.globalAlpha = a * 0.62;
        ctx.drawImage(glow(f.blue ? "110, 231, 183" : "253, 224, 120"), f.x - gs / 2, f.y - gs / 2, gs, gs);
        ctx.globalAlpha = a;
        ctx.fillStyle = f.blue ? "#d1fae5" : "#fff7cc";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.55, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function render(t, dt) {
      if (dt > 0) update(dt, t);
      ctx.clearRect(0, 0, w, h);
      drawSky(t);
      drawStars(t);
      for (var i = 0; i < skyLanterns.length; i++) drawSkyLantern(skyLanterns[i], t);
      drawPetals(t);
      drawFlies(t);
    }

    return { render: render };




  }

  window.KodaFestiveScenes = window.KodaFestiveScenes || {};
  window.KodaFestiveScenes.trungthu = createScene;
})();
