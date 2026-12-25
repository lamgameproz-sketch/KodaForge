(function () {
  "use strict";

  function createScene(env) {
    var ctx = env.ctx, w = env.w, h = env.h, reduced = env.reduced, Fx = env.Fx;
    var TAU = Fx.TAU, rand = Fx.rand, clamp = Fx.clamp, lerp = Fx.lerp, glow = Fx.glow;
    var easeInCubic = Fx.easeInCubic, easeOutBack = Fx.easeOutBack;
    function smooth(p) { return p * p * (3 - 2 * p); }
    function rr(x, y, ww, hh, r) {
      var rad = Math.min(r, ww / 2, hh / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + ww, y, x + ww, y + hh, rad);
      ctx.arcTo(x + ww, y + hh, x, y + hh, rad);
      ctx.arcTo(x, y + hh, x, y, rad);
      ctx.arcTo(x, y, x + ww, y, rad);
      ctx.closePath();
    }

    // ---- layout: snowy ground line + snowman site at bottom-right ----
    var groundH = clamp(h * 0.03, 15, 28);
    function groundAt(x) {
      return h - groundH * 0.58 - Math.sin(x * 0.011 + 1.2) * 3.6 - Math.sin(x * 0.031 + 0.4) * 1.8;
    }
    var scale = clamp(Math.min(w / 1250, h / 780), 0.6, 0.94);
    var siteX = w - clamp(w * 0.105, 66, 120);
    var BASE_R = 31 * scale, MID_R = 23 * scale, HEAD_R = 17 * scale;
    var rollSpeed = 122 * scale;
    var baseCy = groundAt(siteX) - BASE_R + 3 * scale;
    var midCy = baseCy - BASE_R - MID_R * 0.8;
    var headCy = midCy - MID_R - HEAD_R * 0.78;
    var tierInfo = [
      { r: BASE_R, cy: baseCy },
      { r: MID_R, cy: midCy },
      { r: HEAD_R, cy: headCy },
    ];
    // ---- snowflakes ----
    var flakeCount = reduced
      ? Math.round(clamp((w * h) / 30000, 26, 60))
      : Math.round(clamp((w * h) / 10500, 58, 155));
    var flakes = [];
    for (var i = 0; i < flakeCount; i++) {
      var d = Math.random();
      flakes.push({
        x: rand(-10, w + 10),
        y: rand(-10, h),
        d: d,
        r: lerp(0.7, 2.5, d * d) + (d > 0.93 ? rand(0.8, 1.8) : 0),
        speed: lerp(17, 60, d),
        sway: lerp(8, 25, d),
        phase: rand(0, TAU),
        tw: rand(0.6, 1.4),
        drift: rand(-0.4, 0.55),
        alpha: lerp(0.34, 0.88, d),
      });
    }

    // ---- ceiling fairy lights (subtle garland) ----
    var LIGHT_COLORS = ["255, 214, 102", "255, 120, 120", "125, 211, 252", "134, 239, 172", "251, 146, 60", "244, 114, 182"];
    var bulbs = [];
    var bulbCount = clamp(Math.round(w / 92), 8, 19);
    for (var bi = 0; bi < bulbCount; bi++) {
      var t = (bi + 0.5) / bulbCount, u = 1 - t;
      bulbs.push({
        x: u * u * -14 + 2 * u * t * (w * 0.5) + t * t * (w + 14),
        y: u * u * -4 + 2 * u * t * 56 + t * t * -4,
        color: LIGHT_COLORS[bi % LIGHT_COLORS.length],
        phase: rand(0, TAU),
        speed: rand(1.2, 2.5),
        size: rand(2.1, 3),
      });
    }

    // ---- dynamic fx pools ----
    var tracks = [], puffs = [], sparkles = [];
    function addSparkle(x, y, opts) {
      sparkles.push({
        x: x, y: y, vx: rand(-14, 14), vy: rand(-28, -8),
        r: rand(2.2, 4.6), life: rand(0.55, 1.15), max: 1.15,
        phase: rand(0, TAU), gold: !!(opts && opts.gold),
      });
      if (sparkles.length > 90) sparkles.shift();
    }
    function addPuff(x, y, vx, vy, r, life) {
      puffs.push({ x: x, y: y, vx: vx, vy: vy, r: r, life: life, max: life });
      if (puffs.length > 90) puffs.shift();
    }
    function burstAt(x, y, count, opts) {
      for (var k = 0; k < count; k++) {
        var a = rand(0, TAU), sp = rand(16, 68);
        sparkles.push({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 18,
          r: rand(2, 4.8), life: rand(0.45, 1), max: 1,
          phase: rand(0, TAU), gold: !!(opts && opts.gold),
        });
      }
      addPuff(x + rand(-5, 5), y + rand(-3, 3), rand(-28, 28), rand(-34, 4), rand(2.4, 5), rand(0.35, 0.7));
    }
    // ---- rolling snowballs -> snowman ----
    var snowman = null, respawn = 0;
    function makeSnowman(complete) {
      return {
        phase: complete ? "idle" : "rolling",
        placed: complete ? 3 : 0,
        decorT: complete ? 1 : 0,
        idleT: 0, idleDur: complete ? 9 : 8.5,
        fadeT: 0, fadeDur: 1.8,
        gap: complete ? 0 : 0.55,
        ball: null, alpha: 1,
        seed: rand(0, 10), blinkOffset: rand(0, 4.5),
      };
    }
    snowman = makeSnowman(!!reduced);

    function startBall(sm, tier) {
      var info = tierInfo[tier];
      var dist = [300, 250, 195][tier] * clamp(w / 1100, 0.7, 1) * scale + 40;
      var startX = siteX - dist;
      var r0 = Math.max(7, info.r * 0.3);
      sm.ball = {
        tier: tier, r0: r0, r: r0, targetR: info.r,
        x: startX, startX: startX, total: dist, traveled: 0,
        rot: rand(0, TAU), state: "roll", hopT: 0, hopDur: 0.6,
        hopFromY: 0, hopToY: info.cy,
        jump: (tier === 0 ? 9 : tier === 1 ? 42 : 36) * scale,
        emit: 0, y: 0,
      };
      sm.ball.y = groundAt(sm.ball.x) - r0 + 2 * scale;
    }

    function updateSnowman(dt, t) {
      if (!snowman) {
        respawn -= dt;
        if (respawn <= 0) snowman = makeSnowman(false);
        return;
      }
      var sm = snowman;
      if (sm.phase === "rolling") {
        if (!sm.ball) {
          sm.gap -= dt;
          if (sm.gap <= 0) startBall(sm, sm.placed);
        } else {
          var b = sm.ball;
          if (b.state === "roll") {
            var step = rollSpeed * dt;
            b.x += step; b.traveled += step;
            var p = clamp(b.traveled / b.total, 0, 1);
            b.r = b.r0 + (b.targetR - b.r0) * (1 - Math.pow(1 - p, 1.65));
            b.rot += step / Math.max(8, b.r);
            b.y = groundAt(b.x) - b.r + 2 * scale;
            b.emit -= dt;
            if (b.emit <= 0) {
              b.emit = 0.055;
              tracks.push({ x: b.x - b.r * 0.25, y: groundAt(b.x) + 1.5, rx: b.r * 0.72, ry: Math.max(1.4, b.r * 0.1), life: 5.5, max: 5.5 });
              if (tracks.length > 90) tracks.shift();
              for (var k = 0; k < 2; k++) addPuff(b.x - b.r * 0.55 + rand(-3, 3), groundAt(b.x) - rand(0, 4), rand(-24, -6), rand(-22, -5), rand(1.8, 4) * scale + 1, rand(0.4, 0.75));
            }
            if (Math.random() < dt * 7) addSparkle(b.x + rand(-b.r * 0.4, b.r * 0.4), b.y - b.r * 0.4 + rand(-4, 4), { gold: false });
            if (p >= 1) {
              b.x = siteX; b.r = b.targetR; b.state = "hop"; b.hopT = 0;
              b.hopFromY = groundAt(siteX) - b.r + 2 * scale;
              b.hopToY = tierInfo[b.tier].cy;
            }
          } else {
            b.hopT += dt / b.hopDur;
            var hp = clamp(b.hopT, 0, 1);
            b.x = siteX;
            b.y = lerp(b.hopFromY, b.hopToY, smooth(hp)) - Math.sin(Math.PI * hp) * b.jump;
            b.rot += dt * 1.6;
            if (hp >= 1) {
              sm.placed = Math.max(sm.placed, b.tier + 1);
              sm.ball = null;
              sm.gap = 0.34;
              burstAt(siteX, b.hopToY + b.targetR * 0.7, 9, { gold: b.tier === 2 });
              if (sm.placed >= 3) {
                sm.phase = "decorate"; sm.decorT = 0;
                burstAt(siteX, headCy - HEAD_R * 0.4, 16, { gold: true });
              }
            }
          }
        }
      } else if (sm.phase === "decorate") {
        sm.decorT = Math.min(1, sm.decorT + dt / 1.05);
        if (sm.decorT >= 1) { sm.phase = "idle"; sm.idleT = 0; }
      } else if (sm.phase === "idle") {
        sm.idleT += dt;
        if (sm.idleT >= sm.idleDur) sm.phase = "fade";
      } else if (sm.phase === "fade") {
        sm.fadeT += dt;
        sm.alpha = 1 - easeInCubic(clamp(sm.fadeT / sm.fadeDur, 0, 1));
        if (sm.fadeT >= sm.fadeDur) { snowman = null; respawn = 1.1; }
      }
    }
    function updateFlakes(dt, t) {
      var wind = Math.sin(t * 0.23) * 12 + Math.sin(t * 0.09 + 1.3) * 9;
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += (f.speed + f.r * 5) * dt;
        f.x += (wind * (0.35 + f.d) * 0.6 + Math.sin(t * f.tw + f.phase) * f.sway * 0.35 + f.drift * 6) * dt;
        if (f.y > h + 12) { f.y = -12; f.x = rand(-10, w + 10); }
        if (f.x > w + 18) f.x = -16;
        else if (f.x < -18) f.x = w + 16;
      }
    }
    function updateFx(dt, t) {
      var i, p, s;
      for (i = tracks.length - 1; i >= 0; i--) {
        tracks[i].life -= dt;
        if (tracks[i].life <= 0) tracks.splice(i, 1);
      }
      for (i = puffs.length - 1; i >= 0; i--) {
        p = puffs[i];
        p.life -= dt;
        if (p.life <= 0) { puffs.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 26 * dt;
        p.vx *= Math.pow(0.2, dt); p.r += dt * 1.6;
      }
      for (i = sparkles.length - 1; i >= 0; i--) {
        s = sparkles[i];
        s.life -= dt;
        if (s.life <= 0) { sparkles.splice(i, 1); continue; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 42 * dt;
        s.vx *= Math.pow(0.25, dt);
      }
    }
    function drawAtmosphere() {
      var g = ctx.createLinearGradient(0, 0, 0, h * 0.34);
      g.addColorStop(0, "rgba(28, 56, 128, 0.075)");
      g.addColorStop(1, "rgba(28, 56, 128, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h * 0.34);
    }

    function drawLights(t) {
      ctx.save();
      ctx.strokeStyle = "rgba(120, 148, 190, 0.38)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.quadraticCurveTo(w * 0.5, 56, w + 14, -4);
      ctx.stroke();
      for (var i = 0; i < bulbs.length; i++) {
        var b = bulbs[i];
        var tw = 0.62 + 0.38 * Math.sin(t * b.speed + b.phase);
        var gs = b.size * 7.5;
        ctx.globalAlpha = 0.28 + 0.34 * tw;
        ctx.drawImage(glow(b.color), b.x - gs / 2, b.y - gs / 2 + 2, gs, gs);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgb(" + b.color + ")";
        ctx.beginPath();
        ctx.arc(b.x, b.y + 3, b.size, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.beginPath();
        ctx.arc(b.x - b.size * 0.3, b.y + 3 - b.size * 0.3, b.size * 0.35, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawFlakes(t, near) {
      ctx.save();
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        if ((f.d >= 0.72) !== near) continue;
        var swirl = Math.sin(t * f.tw + f.phase) * 0.06;
        var gs = (f.r * 5.2 + 6) * (1 + swirl);
        ctx.globalAlpha = f.alpha * (near ? 0.34 : 0.26);
        ctx.drawImage(glow("125, 190, 255"), f.x - gs / 2, f.y - gs / 2, gs, gs);
        ctx.globalAlpha = f.alpha;
        ctx.fillStyle = "#dcebff";
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
        ctx.beginPath();
        ctx.arc(f.x - f.r * 0.25, f.y - f.r * 0.25, f.r * 0.46, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    function drawGround() {
      ctx.save();
      var g = ctx.createLinearGradient(0, h - groundH * 1.9, 0, h);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.35, "#f1f6ff");
      g.addColorStop(0.72, "#d9e6fb");
      g.addColorStop(1, "#c3d6f4");
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w + 12; x += 12) ctx.lineTo(x, groundAt(x));
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.beginPath();
      for (x = 0; x <= w + 12; x += 12) {
        if (x === 0) ctx.moveTo(x, groundAt(x)); else ctx.lineTo(x, groundAt(x));
      }
      ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      for (x = 0; x <= w + 12; x += 12) {
        if (x === 0) ctx.moveTo(x, groundAt(x) + 2.6); else ctx.lineTo(x, groundAt(x) + 2.6);
      }
      ctx.strokeStyle = "rgba(108, 146, 210, 0.16)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      for (var i = 0; i < 22; i++) {
        var sx = ((i * 131.7) % w + 4) % w;
        var sy = groundAt(sx) + 4 + ((i * 11) % Math.max(5, groundH * 0.52));
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.ellipse(sx, sy, 2.2, 0.9, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawTracks() {
      for (var i = 0; i < tracks.length; i++) {
        var tr = tracks[i];
        ctx.globalAlpha = clamp(tr.life / tr.max, 0, 1) * 0.3;
        ctx.fillStyle = "rgb(116, 150, 208)";
        ctx.beginPath();
        ctx.ellipse(tr.x, tr.y, tr.rx, tr.ry, 0, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawPuffs() {
      for (var i = 0; i < puffs.length; i++) {
        var p = puffs[i];
        var a = clamp(p.life / p.max, 0, 1);
        ctx.globalAlpha = a * 0.6;
        ctx.fillStyle = "#b8d2f6";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = a * 0.75;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(p.x - p.r * 0.22, p.y - p.r * 0.22, p.r * 0.62, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawSparkles() {
      ctx.save();
      for (var i = 0; i < sparkles.length; i++) {
        var s = sparkles[i];
        var a = Math.sin(Math.PI * clamp(1 - s.life / s.max, 0, 1));
        var gs = s.r * 4.4;
        ctx.globalAlpha = a;
        ctx.drawImage(glow(s.gold ? "255, 190, 80" : "125, 190, 255"), s.x - gs / 2, s.y - gs / 2, gs, gs);
        ctx.fillStyle = s.gold ? "#ffe08a" : "#eef6ff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 0.34, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    function drawTier(r, cy, seed) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, cy, r, 0, TAU);
      var g = ctx.createRadialGradient(-r * 0.35, cy - r * 0.4, r * 0.1, 0, cy, r * 1.05);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.55, "#f2f7ff");
      g.addColorStop(1, "#cfdef5");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.clip();
      var sh = ctx.createRadialGradient(-r * 0.25, cy - r * 0.3, r * 0.45, 0, cy, r * 1.25);
      sh.addColorStop(0, "rgba(70, 105, 170, 0)");
      sh.addColorStop(0.68, "rgba(70, 105, 170, 0.04)");
      sh.addColorStop(1, "rgba(66, 98, 160, 0.32)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.arc(0, cy, r * 1.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(120, 150, 200, 0.18)";
      for (var i = 0; i < 5; i++) {
        var a = seed * 2.4 + i * 1.73;
        var rad = r * (0.22 + ((i * 37 + seed * 17) % 50) / 100);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rad, cy + Math.sin(a) * rad, Math.max(0.8, r * 0.045), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(0, cy, r - 0.5, 0, TAU);
      ctx.strokeStyle = "rgba(120, 150, 205, 0.3)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    function drawArms(ext) {
      if (ext <= 0) return;
      var e = clamp(ext, 0, 1.08);
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "#7c4a2d";
      [-1, 1].forEach(function (side) {
        var sx = side * MID_R * 0.82, sy = midCy - MID_R * 0.08;
        ctx.lineWidth = 2.7 * scale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + side * 15 * scale * e, sy - 3 * scale * e, sx + side * 27 * scale * e, sy - 23 * scale * e);
        ctx.stroke();
        ctx.lineWidth = 1.9 * scale;
        ctx.beginPath();
        ctx.moveTo(sx + side * 15 * scale * e, sy - 8 * scale * e);
        ctx.lineTo(sx + side * 21 * scale * e, sy - 18 * scale * e);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sx + side * 20 * scale * e, sy - 14 * scale * e);
        ctx.lineTo(sx + side * 32 * scale * e, sy - 14 * scale * e);
        ctx.stroke();
      });
      ctx.restore();
    }
    function drawFace(detail, blink) {
      if (detail <= 0) return;
      ctx.save();
      ctx.globalAlpha *= detail;
      ctx.fillStyle = "rgba(255, 150, 165, 0.36)";
      [-1, 1].forEach(function (side) {
        ctx.beginPath();
        ctx.ellipse(side * HEAD_R * 0.52, headCy + HEAD_R * 0.22, HEAD_R * 0.24, HEAD_R * 0.15, 0, 0, TAU);
        ctx.fill();
      });
      var open = blink ? 0.14 : 1;
      [-1, 1].forEach(function (side) {
        ctx.save();
        ctx.translate(side * HEAD_R * 0.34, headCy - HEAD_R * 0.14);
        ctx.scale(1, open);
        ctx.fillStyle = "#1f2937";
        ctx.beginPath();
        ctx.arc(0, 0, HEAD_R * 0.105, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(-HEAD_R * 0.035, -HEAD_R * 0.035, HEAD_R * 0.032, 0, TAU);
        ctx.fill();
        ctx.restore();
      });
      var nx = HEAD_R * 0.08, ny = headCy + HEAD_R * 0.22;
      ctx.beginPath();
      ctx.moveTo(nx - HEAD_R * 0.1, ny - HEAD_R * 0.14);
      ctx.lineTo(nx + HEAD_R * 0.98, ny + HEAD_R * 0.1);
      ctx.lineTo(nx - HEAD_R * 0.1, ny + HEAD_R * 0.2);
      ctx.closePath();
      var ng = ctx.createLinearGradient(nx, ny, nx + HEAD_R, ny + HEAD_R * 0.1);
      ng.addColorStop(0, "#fdba74");
      ng.addColorStop(0.55, "#fb923c");
      ng.addColorStop(1, "#ea580c");
      ctx.fillStyle = ng;
      ctx.fill();
      ctx.strokeStyle = "rgba(154, 52, 18, 0.32)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#1f2937";
      for (var i = 0; i < 5; i++) {
        var u = i / 4;
        ctx.beginPath();
        ctx.arc((u - 0.5) * HEAD_R * 0.82, headCy + HEAD_R * 0.5 + Math.sin(u * Math.PI) * HEAD_R * 0.22, HEAD_R * 0.055, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    function drawScarf(alpha) {
      if (alpha <= 0) return;
      var neckY = midCy - MID_R * 0.74;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      var tailX = -MID_R * 0.34;
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 8 * scale;
      ctx.beginPath();
      ctx.moveTo(tailX + 3 * scale, neckY + 2 * scale);
      ctx.quadraticCurveTo(tailX - 3 * scale, neckY + 18 * scale, tailX - 2 * scale, neckY + 31 * scale);
      ctx.stroke();
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 2.3 * scale;
      for (var i = 0; i < 3; i++) {
        var yy = neckY + (12 + i * 7) * scale;
        ctx.beginPath();
        ctx.moveTo(tailX - 5.5 * scale, yy);
        ctx.lineTo(tailX + 1.5 * scale, yy + 1 * scale);
        ctx.stroke();
      }
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 1.7 * scale;
      for (var j = -2; j <= 2; j++) {
        ctx.beginPath();
        ctx.moveTo(tailX - 2 * scale + j * 1.8 * scale, neckY + 30 * scale);
        ctx.lineTo(tailX - 2 * scale + j * 2.1 * scale, neckY + 36 * scale);
        ctx.stroke();
      }
      var grad = ctx.createLinearGradient(-MID_R, neckY - 6 * scale, MID_R, neckY + 12 * scale);
      grad.addColorStop(0, "#ef4444");
      grad.addColorStop(0.55, "#dc2626");
      grad.addColorStop(1, "#991b1b");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 9.5 * scale;
      ctx.beginPath();
      ctx.moveTo(-MID_R * 0.86, neckY + 1 * scale);
      ctx.quadraticCurveTo(0, neckY + 15 * scale, MID_R * 0.86, neckY + 1 * scale);
      ctx.stroke();
      ctx.strokeStyle = "rgba(253, 230, 138, 0.85)";
      ctx.lineWidth = 1.6 * scale;
      ctx.beginPath();
      ctx.moveTo(-MID_R * 0.62, neckY + 5 * scale);
      ctx.quadraticCurveTo(0, neckY + 13 * scale, MID_R * 0.62, neckY + 5 * scale);
      ctx.stroke();
      ctx.restore();
    }
    function drawHat(dropT) {
      var drop = (1 - easeOutBack(clamp(dropT, 0, 1))) * -HEAD_R * 2.2;
      var y0 = headCy - HEAD_R * 0.84 + drop;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-HEAD_R * 0.68, y0 + HEAD_R * 0.05);
      ctx.bezierCurveTo(-HEAD_R * 0.55, y0 - HEAD_R * 0.85, HEAD_R * 0.12, y0 - HEAD_R * 1.25, HEAD_R * 0.62, y0 - HEAD_R * 1.05);
      ctx.bezierCurveTo(HEAD_R * 1.08, y0 - HEAD_R * 0.88, HEAD_R * 1.1, y0 - HEAD_R * 0.52, HEAD_R * 0.98, y0 - HEAD_R * 0.42);
      ctx.quadraticCurveTo(HEAD_R * 0.55, y0 - HEAD_R * 0.28, HEAD_R * 0.68, y0 + HEAD_R * 0.05);
      ctx.closePath();
      var hg = ctx.createLinearGradient(-HEAD_R * 0.6, y0 - HEAD_R, HEAD_R * 0.9, y0 + HEAD_R * 0.1);
      hg.addColorStop(0, "#f43f5e");
      hg.addColorStop(0.5, "#dc2626");
      hg.addColorStop(1, "#991b1b");
      ctx.fillStyle = hg;
      ctx.fill();
      ctx.strokeStyle = "rgba(127, 29, 29, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-HEAD_R * 0.28, y0 - HEAD_R * 0.42);
      ctx.quadraticCurveTo(HEAD_R * 0.15, y0 - HEAD_R * 0.9, HEAD_R * 0.62, y0 - HEAD_R * 0.78);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
      ctx.lineWidth = Math.max(1.4, HEAD_R * 0.11);
      ctx.lineCap = "round";
      ctx.stroke();
      var px = HEAD_R * 1.04, py = y0 - HEAD_R * 0.46;
      var pg = ctx.createRadialGradient(px - HEAD_R * 0.08, py - HEAD_R * 0.1, 1, px, py, HEAD_R * 0.32);
      pg.addColorStop(0, "#ffffff");
      pg.addColorStop(1, "#dbe6f8");
      ctx.beginPath();
      ctx.arc(px, py, HEAD_R * 0.29, 0, TAU);
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = "rgba(140, 165, 210, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      var bx = -HEAD_R * 0.92, bw = HEAD_R * 1.84, by = y0 - HEAD_R * 0.12, bh = HEAD_R * 0.42;
      rr(bx, by, bw, bh, bh * 0.5);
      var bg = ctx.createLinearGradient(0, by, 0, by + bh);
      bg.addColorStop(0, "#ffffff");
      bg.addColorStop(1, "#d6e2f6");
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = "rgba(130, 158, 205, 0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    function drawSnowman(sm, t, still) {
      var gy = groundAt(siteX);
      var bob = sm.phase === "idle" && !still ? Math.sin(t * 1.55 + sm.seed) * 0.8 * scale : 0;
      var decor = sm.phase === "rolling" ? 0 : sm.decorT;
      var armExt = 0;
      if (sm.placed >= 2) armExt = easeOutBack(clamp((decor - 0.06) / 0.5, 0, 1));
      var hatT = sm.placed >= 3 ? clamp((decor - 0.14) / 0.5, 0, 1) : 0;
      var detail = sm.placed >= 3 ? clamp((decor - 0.34) / 0.34, 0, 1) : 0;
      var scarfA = sm.placed >= 3 ? clamp((decor - 0.2) / 0.34, 0, 1) : 0;
      var blink = !still && sm.phase === "idle" && ((t + sm.blinkOffset) % 4.8) < 0.13;

      ctx.save();
      ctx.globalAlpha = sm.alpha;
      ctx.fillStyle = "rgba(78, 112, 168, 0.22)";
      ctx.beginPath();
      ctx.ellipse(siteX, gy + 2.5, BASE_R * 1.55, 5.5 * scale + 2, 0, 0, TAU);
      ctx.fill();
      ctx.translate(siteX, bob);

      if (sm.placed >= 2) drawArms(armExt);
      if (sm.placed >= 1) drawTier(BASE_R, baseCy, sm.seed);
      if (sm.placed >= 2) drawTier(MID_R, midCy, sm.seed + 3);
      if (sm.placed >= 3) drawTier(HEAD_R, headCy, sm.seed + 6);
      if (sm.placed >= 1) {
        var mg = ctx.createLinearGradient(0, baseCy + BASE_R - 9 * scale, 0, baseCy + BASE_R + 8 * scale);
        mg.addColorStop(0, "#ffffff");
        mg.addColorStop(1, "#d6e4fa");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(0, baseCy + BASE_R - 1.5 * scale, BASE_R * 1.2, 5.5 * scale + 1, 0, 0, TAU);
        ctx.fill();
      }
      if (sm.placed >= 3) {
        drawScarf(scarfA);
        drawFace(detail, blink);
        drawHat(hatT);
      }
      ctx.restore();

      // tiny glints orbiting a finished snowman
      if (sm.placed >= 3 && decor >= 1) {
        for (var k = 0; k < 3; k++) {
          var a = (still ? k * 2.1 : t * 0.55 + k * 2.094) + sm.seed;
          var px = siteX + Math.cos(a) * BASE_R * 1.85;
          var py = midCy + Math.sin(a * 1.3 + t * 0.4) * MID_R * 0.9;
          var ga = (0.28 + 0.24 * Math.sin(t * 2.1 + k * 1.7 + sm.seed)) * sm.alpha;
          var gs = 18 * scale;
          ctx.globalAlpha = Math.max(0, ga);
          ctx.drawImage(glow("255, 210, 120"), px - gs / 2, py - gs / 2, gs, gs);
        }
        ctx.globalAlpha = 1;
      }
    }
    function drawBall(b) {
      var gy = groundAt(b.x);
      var restY = gy - b.r + 2 * scale;
      var air = Math.max(0, restY - b.y);
      var sh = clamp(1 - air / 150, 0.35, 1);
      ctx.save();
      ctx.fillStyle = "rgba(78, 112, 168, " + (0.2 * sh).toFixed(3) + ")";
      ctx.beginPath();
      ctx.ellipse(b.x, gy + 2.2, b.r * 1.05 * sh, 4.5 * scale * sh + 1.2, 0, 0, TAU);
      ctx.fill();
      var g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, b.x, b.y, b.r * 1.05);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.58, "#f1f6ff");
      g.addColorStop(1, "#c9dbf5");
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, TAU);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(116, 150, 210, 0.3)";
      ctx.lineWidth = Math.max(1.4, b.r * 0.13);
      for (var k = 0; k < 3; k++) {
        var a = k * 2.094;
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.56, a, a + 0.85);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(116, 150, 210, 0.24)";
      for (var i = 0; i < 4; i++) {
        var ang = i * 1.62 + 0.4, rad = b.r * (i % 2 ? 0.78 : 0.34);
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, Math.max(1, b.r * 0.085), 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r - 0.4, 0, TAU);
      ctx.strokeStyle = "rgba(120, 152, 208, 0.36)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    function render(t, dt) {
      if (dt > 0) {
        updateFlakes(dt, t);
        updateSnowman(dt, t);
        updateFx(dt, t);
      }
      ctx.clearRect(0, 0, w, h);
      drawAtmosphere();
      drawFlakes(t, false);
      drawLights(t);
      drawGround();
      drawTracks();
      var sm = snowman;
      if (sm) {
        drawSnowman(sm, t, reduced);
        if (sm.ball) drawBall(sm.ball);
      }
      drawPuffs();
      drawSparkles();
      drawFlakes(t, true);
    }

    return { render: render };











  }

  window.KodaFestiveScenes = window.KodaFestiveScenes || {};
  window.KodaFestiveScenes.noel = createScene;
})();
