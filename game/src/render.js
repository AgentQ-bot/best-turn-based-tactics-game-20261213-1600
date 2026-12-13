// render.js — all canvas drawing: terrain, class silhouettes, range
// overlays, paths, projectiles and damage floaters. Overlays are
// translucent washes with bright rims, so the board and the units on
// it stay readable underneath a move or attack range.

(function () {
  'use strict';
  var T = window.TACTICS;
  var S = T.TILE;

  function hash(x, y) {
    var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return h - Math.floor(h);
  }

  function drawTerrain(ctx, state, x, y, time) {
    var ch = state.grid[y][x];
    var px = x * S, py = y * S;
    var checker = (x + y) % 2 === 0;
    ctx.fillStyle = checker ? '#5d7d43' : '#54753d';
    ctx.fillRect(px, py, S, S);
    // meadow speckle
    ctx.fillStyle = 'rgba(255,255,220,0.10)';
    for (var i = 0; i < 3; i++) {
      ctx.fillRect(px + 6 + hash(x * 3 + i, y) * 46, py + 6 + hash(x, y * 3 + i) * 46, 3, 2);
    }
    if (ch === 'R' || ch === 'B') {
      ctx.fillStyle = ch === 'B' ? '#8a6a45' : '#c2a878';
      ctx.fillRect(px, py + 8, S, S - 16);
      ctx.fillStyle = 'rgba(90,70,40,0.35)';
      for (var r = 0; r < 4; r++) ctx.fillRect(px + 4 + r * 15, py + 14 + hash(x + r, y) * 30, 6, 3);
      if (ch === 'B') {
        ctx.strokeStyle = '#5d452a'; ctx.lineWidth = 3;
        for (var p = 0; p < 4; p++) {
          ctx.beginPath(); ctx.moveTo(px + p * 16 + 2, py + 8); ctx.lineTo(px + p * 16 + 2, py + S - 8); ctx.stroke();
        }
        ctx.fillStyle = '#2e5f8a';
        ctx.fillRect(px, py, S, 8); ctx.fillRect(px, py + S - 8, S, 8);
      }
    } else if (ch === 'W') {
      ctx.fillStyle = '#2e5f8a'; ctx.fillRect(px, py, S, S);
      ctx.strokeStyle = 'rgba(180,225,255,0.65)'; ctx.lineWidth = 2;
      for (var w = 0; w < 3; w++) {
        var wy = py + 14 + w * 17 + Math.sin(time / 600 + x + w) * 2;
        ctx.beginPath();
        ctx.moveTo(px + 7, wy);
        ctx.quadraticCurveTo(px + 20, wy - 5, px + 32, wy);
        ctx.quadraticCurveTo(px + 44, wy + 5, px + 54, wy);
        ctx.stroke();
      }
    } else if (ch === 'F') {
      ctx.fillStyle = '#3d5c30'; ctx.fillRect(px, py, S, S);
      var trees = [[18, 34, 15], [40, 26, 18], [30, 46, 13]];
      trees.forEach(function (t) {
        ctx.fillStyle = '#4a3520';
        ctx.fillRect(px + t[0] - 2, py + t[1], 4, 9);
        ctx.fillStyle = '#24491f';
        ctx.beginPath();
        ctx.moveTo(px + t[0], py + t[1] - t[2] - 12);
        ctx.lineTo(px + t[0] - t[2] * 0.62, py + t[1] + 2);
        ctx.lineTo(px + t[0] + t[2] * 0.62, py + t[1] + 2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#2f6128';
        ctx.beginPath();
        ctx.moveTo(px + t[0], py + t[1] - t[2] - 12);
        ctx.lineTo(px + t[0] - t[2] * 0.38, py + t[1] - 4);
        ctx.lineTo(px + t[0] + t[2] * 0.38, py + t[1] - 4);
        ctx.closePath(); ctx.fill();
      });
    } else if (ch === 'H') {
      ctx.fillStyle = '#8a7a58'; ctx.fillRect(px, py, S, S);
      ctx.fillStyle = '#a08c64';
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 50); ctx.lineTo(px + 30, py + 14); ctx.lineTo(px + 54, py + 50);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9b98d';
      ctx.beginPath();
      ctx.moveTo(px + 21, py + 27); ctx.lineTo(px + 30, py + 14); ctx.lineTo(px + 39, py + 27);
      ctx.lineTo(px + 33, py + 31); ctx.lineTo(px + 27, py + 31);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(70,58,36,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px + 14, py + 44); ctx.lineTo(px + 46, py + 44); ctx.stroke();
    } else if (ch === '#') {
      ctx.fillStyle = '#6b6f78'; ctx.fillRect(px + 3, py + 6, S - 6, S - 10);
      ctx.fillStyle = '#7e838e'; ctx.fillRect(px + 3, py + 6, S - 6, 9);
      ctx.strokeStyle = 'rgba(30,32,38,0.55)'; ctx.lineWidth = 2;
      for (var b = 0; b < 3; b++) {
        ctx.beginPath(); ctx.moveTo(px + 3, py + 22 + b * 12); ctx.lineTo(px + S - 3, py + 22 + b * 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(px + 18 + (b % 2) * 14, py + 12 + b * 12); ctx.lineTo(px + 18 + (b % 2) * 14, py + 24 + b * 12); ctx.stroke();
      }
      ctx.fillStyle = '#5d7d43';
      ctx.fillRect(px + 8, py + 4, 12, 5); ctx.fillRect(px + 38, py + 3, 10, 5);
    } else if (ch === '+') {
      ctx.fillStyle = '#9a8f74'; ctx.fillRect(px + 4, py + 8, S - 8, S - 12);
      ctx.fillStyle = '#b3a888';
      for (var m = 0; m < 4; m++) ctx.fillRect(px + 6 + m * 14, py + 2, 9, 10);
      ctx.strokeStyle = 'rgba(70,60,40,0.6)'; ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 8, S - 8, S - 12);
      ctx.beginPath(); ctx.moveTo(px + 4, py + 32); ctx.lineTo(px + S - 4, py + 32); ctx.stroke();
      ctx.fillStyle = '#8fe388';
      ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('✚', px + S - 11, py + S - 6);
    } else if (ch === 'O') {
      ctx.fillStyle = '#7d6c3a'; ctx.fillRect(px, py, S, S);
      var pulse = 0.5 + 0.5 * Math.sin(time / 350);
      ctx.strokeStyle = 'rgba(255,217,112,' + (0.65 + pulse * 0.35) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(px + 30, py + 34, 19 + pulse * 2, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#4a3a14'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(px + 30, py + 48); ctx.lineTo(px + 30, py + 6); ctx.stroke();
      ctx.fillStyle = '#ffd970';
      ctx.beginPath();
      ctx.moveTo(px + 30, py + 6); ctx.lineTo(px + 50, py + 12); ctx.lineTo(px + 30, py + 19);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a6a1d'; ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('★', px + 37, py + 15);
    }
    ctx.strokeStyle = 'rgba(20,28,16,0.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, S - 1, S - 1);
  }

  function wash(ctx, tiles, fill, rim) {
    tiles.forEach(function (t) {
      ctx.fillStyle = fill;
      ctx.fillRect(t.x * S + 1, t.y * S + 1, S - 2, S - 2);
      ctx.strokeStyle = rim; ctx.lineWidth = 2;
      ctx.strokeRect(t.x * S + 2, t.y * S + 2, S - 4, S - 4);
    });
  }

  // One unit, drawn as a little banner-knight with class gear. The
  // silhouette does the talking: spear, bow, pointed hat, red cross,
  // tower shield — readable even shrunk to a contact sheet.
  function drawUnit(ctx, state, u, ui, time) {
    var cls = T.classOf(u);
    var cx = (u.px + 0.5) * S;
    var bob = (ui.active === u) ? Math.sin(time / 160) * 2 : 0;
    var cy = (u.py + 0.5) * S + bob;
    var big = (u.cls === 'brute' || u.cls === 'captain') ? 1.18 : 1;
    ctx.save();
    if (u.acted && state.phase === u.side) ctx.globalAlpha = 0.55;

    // ground ring: blue for yours, red for theirs
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 21 * big, 19 * big, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? '#6db3ff' : '#ff7a6b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + 21 * big, 19 * big, 7, 0, 0, Math.PI * 2); ctx.stroke();
    if (ui.selected === u || ui.active === u) {
      var p = 0.5 + 0.5 * Math.sin(time / 180);
      ctx.strokeStyle = 'rgba(255,217,112,' + (0.6 + p * 0.4) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 21 * big, 24 + p * 3, 9 + p, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // cloak / body
    ctx.fillStyle = cls.color;
    ctx.beginPath();
    ctx.moveTo(cx - 13 * big, cy + 20 * big);
    ctx.quadraticCurveTo(cx - 15 * big, cy - 4 * big, cx - 7 * big, cy - 12 * big);
    ctx.lineTo(cx + 7 * big, cy - 12 * big);
    ctx.quadraticCurveTo(cx + 15 * big, cy - 4 * big, cx + 13 * big, cy + 20 * big);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
    // sash
    ctx.strokeStyle = cls.plume; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 9 * big, cy + 4 * big); ctx.lineTo(cx + 9 * big, cy + 12 * big); ctx.stroke();

    // head
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath(); ctx.arc(cx, cy - 17 * big, 8 * big, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();

    ctx.lineWidth = 3; ctx.lineCap = 'round';
    if (u.cls === 'lancer') {
      ctx.strokeStyle = '#8a6a45';
      ctx.beginPath(); ctx.moveTo(cx + 16, cy + 16); ctx.lineTo(cx + 24, cy - 30); ctx.stroke();
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath(); ctx.moveTo(cx + 24, cy - 38); ctx.lineTo(cx + 20, cy - 27); ctx.lineTo(cx + 28, cy - 27); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd970';
      ctx.beginPath(); ctx.moveTo(cx + 23, cy - 26); ctx.lineTo(cx + 12, cy - 20); ctx.lineTo(cx + 22, cy - 17); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3f7fd8'; ctx.fillRect(cx - 19, cy - 8, 11, 20);
      ctx.strokeStyle = '#ffd970'; ctx.lineWidth = 2; ctx.strokeRect(cx - 19, cy - 8, 11, 20);
      ctx.fillStyle = cls.plume; ctx.fillRect(cx - 2, cy - 29, 4, 8);
    } else if (u.cls === 'archer') {
      ctx.strokeStyle = '#4da65a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy - 19, 9, Math.PI * 0.9, Math.PI * 2.05); ctx.stroke();
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(cx + 13, cy - 2, 16, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
      ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 1.5;
      var bx = cx + 13 + Math.cos(Math.PI * 0.55) * 16, by = cy - 2 + Math.sin(Math.PI * 0.55) * 16;
      var tx = cx + 13 + Math.cos(-Math.PI * 0.55) * 16, ty = cy - 2 + Math.sin(-Math.PI * 0.55) * 16;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(bx, by); ctx.stroke();
      ctx.strokeStyle = '#c9a84c'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - 4, cy - 2); ctx.lineTo(cx + 24, cy - 2); ctx.stroke();
    } else if (u.cls === 'mage' || u.cls === 'hexer') {
      ctx.fillStyle = u.cls === 'mage' ? '#5a3a9a' : '#3a2456';
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy - 20); ctx.lineTo(cx + 3, cy - 44); ctx.lineTo(cx + 12, cy - 20);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(cx - 14, cy - 22, 28, 4);
      ctx.fillStyle = u.cls === 'mage' ? '#ff9a5c' : '#8fe388';
      var glow = 0.6 + 0.4 * Math.sin(time / 200 + u.id);
      ctx.globalAlpha *= glow;
      ctx.beginPath(); ctx.arc(cx + 17, cy - 10, 6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = (u.acted && state.phase === u.side) ? 0.55 : 1;
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 15, cy + 16); ctx.lineTo(cx + 17, cy - 6); ctx.stroke();
    } else if (u.cls === 'medic') {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 10, cy - 29, 20, 7);
      ctx.fillStyle = '#d84a4a';
      ctx.fillRect(cx - 2, cy - 28, 4, 5); ctx.fillRect(cx - 4, cy - 26.5, 8, 2.5);
      ctx.fillRect(cx - 3, cy - 6, 6, 16); ctx.fillRect(cx - 8, cy - 1, 16, 6);
      ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 16, cy + 18); ctx.lineTo(cx + 16, cy - 24); ctx.stroke();
      ctx.fillStyle = '#8fe388';
      ctx.beginPath(); ctx.arc(cx + 16, cy - 27, 5, 0, Math.PI * 2); ctx.fill();
    } else if (u.cls === 'warden') {
      ctx.fillStyle = '#c9ccd4'; ctx.fillRect(cx - 9, cy - 27, 18, 9);
      ctx.fillStyle = '#3f7fd8'; ctx.fillRect(cx - 2, cy - 33, 4, 7);
      ctx.fillStyle = '#8a6a2c';
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy - 12); ctx.lineTo(cx + 2, cy - 12); ctx.lineTo(cx + 2, cy + 8);
      ctx.quadraticCurveTo(cx - 9, cy + 22, cx - 20, cy + 8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffd970'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#ffd970'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('★', cx - 9, cy + 5);
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 13, cy + 10); ctx.lineTo(cx + 20, cy - 14); ctx.stroke();
      ctx.fillStyle = '#6b6f78'; ctx.fillRect(cx + 14, cy - 22, 13, 10);
    } else if (u.cls === 'raider') {
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 8, cy - 23); ctx.quadraticCurveTo(cx - 16, cy - 30, cx - 15, cy - 36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 8, cy - 23); ctx.quadraticCurveTo(cx + 16, cy - 30, cx + 15, cy - 36); ctx.stroke();
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx + 12, cy + 12); ctx.lineTo(cx + 20, cy - 16); ctx.stroke();
      ctx.fillStyle = '#c9ccd4';
      ctx.beginPath(); ctx.moveTo(cx + 20, cy - 22); ctx.quadraticCurveTo(cx + 32, cy - 14, cx + 21, cy - 4);
      ctx.quadraticCurveTo(cx + 25, cy - 13, cx + 20, cy - 22); ctx.fill();
    } else if (u.cls === 'crossbow') {
      ctx.fillStyle = '#5a2c38'; ctx.fillRect(cx - 10, cy - 27, 20, 8);
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx - 2, cy - 2); ctx.lineTo(cx + 24, cy - 2); ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx + 18, cy - 14); ctx.lineTo(cx + 18, cy + 10); ctx.stroke();
      ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx + 18, cy - 14); ctx.lineTo(cx + 6, cy - 2); ctx.lineTo(cx + 18, cy + 10); ctx.stroke();
    } else if (u.cls === 'brute') {
      ctx.fillStyle = '#2b2b2b'; ctx.fillRect(cx - 11, cy - 28, 22, 7);
      ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx + 14, cy + 8); ctx.lineTo(cx + 26, cy - 24); ctx.stroke();
      ctx.fillStyle = '#a8845c';
      ctx.beginPath(); ctx.arc(cx + 27, cy - 27, 8, 0, Math.PI * 2); ctx.fill();
    } else if (u.cls === 'captain') {
      ctx.fillStyle = '#5a1220';
      ctx.beginPath();
      ctx.moveTo(cx - 16, cy - 10); ctx.lineTo(cx - 22, cy + 22); ctx.lineTo(cx - 8, cy + 22);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9ccd4'; ctx.fillRect(cx - 9, cy - 28, 18, 10);
      ctx.fillStyle = '#ffd970';
      for (var s = 0; s < 3; s++) ctx.fillRect(cx - 8 + s * 7, cy - 34, 3.5, 7);
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(cx + 13, cy + 6); ctx.lineTo(cx + 25, cy - 22); ctx.stroke();
      ctx.strokeStyle = '#ffd970'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 8, cy - 2); ctx.lineTo(cx + 17, cy + 3); ctx.stroke();
    }

    if (u.flash > 0) {
      ctx.globalAlpha = Math.min(0.75, u.flash);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy - 4, 22 * big, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // HP bar + class badge + name
    var bw = 46, bx2 = cx - bw / 2, by2 = cy - 46 * big;
    ctx.fillStyle = 'rgba(8,12,18,0.85)';
    ctx.fillRect(bx2 - 1, by2 - 1, bw + 2, 9);
    var frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#5fc95e' : (frac > 0.25 ? '#ffb35c' : '#ff5c4a');
    ctx.fillRect(bx2, by2, bw * frac, 7);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(u.hp + '', cx, by2 + 7);
    ctx.fillStyle = cls.color;
    ctx.beginPath(); ctx.arc(cx + 21, cy + 18, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0d1117'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia';
    ctx.fillText(cls.glyph, cx + 21, cy + 21.5);
    ctx.font = 'bold 11px Georgia';
    ctx.fillStyle = 'rgba(8,12,18,0.75)';
    var tw = ctx.measureText(u.name).width + 8;
    ctx.fillRect(cx - tw / 2, cy + 24, tw, 13);
    ctx.fillStyle = u.side === 'player' ? '#cfe6ff' : '#ffd2c9';
    ctx.fillText(u.name, cx, cy + 34);
  }

  T.drawBoard = function (ctx, state, ui, time) {
    ctx.clearRect(0, 0, T.COLS * S, T.ROWS * S);
    for (var y = 0; y < T.ROWS; y++) {
      for (var x = 0; x < T.COLS; x++) drawTerrain(ctx, state, x, y, time);
    }
    if (ui.threat) {
      var threatTiles = [];
      ui.threat.forEach(function (k) {
        var parts = k.split(',');
        threatTiles.push({ x: +parts[0], y: +parts[1] });
      });
      wash(ctx, threatTiles, 'rgba(150,80,220,0.16)', 'rgba(150,80,220,0.25)');
    }
    if (ui.moveTiles) {
      var mt = [];
      ui.moveTiles.forEach(function (n) { mt.push(n); });
      wash(ctx, mt, 'rgba(70,140,255,0.42)', 'rgba(160,205,255,0.95)');
    }
    if (ui.attackTiles && ui.attackTiles.length) {
      wash(ctx, ui.attackTiles, 'rgba(255,60,45,0.34)', 'rgba(255,140,120,0.95)');
    }
    if (ui.healTiles && ui.healTiles.length) {
      wash(ctx, ui.healTiles, 'rgba(70,230,130,0.40)', 'rgba(170,255,200,0.95)');
    }
    if (ui.path && ui.path.length > 1) {
      ctx.fillStyle = '#ffffff';
      ui.path.forEach(function (p, i) {
        if (i === 0) return;
        ctx.beginPath();
        ctx.arc((p.x + 0.5) * S, (p.y + 0.5) * S, i === ui.path.length - 1 ? 7 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2c4a7c'; ctx.lineWidth = 2; ctx.stroke();
      });
    }
    // units, back row first so southern units overlap northern ones
    var units = T.livingUnits(state).slice().sort(function (a, b) { return a.py - b.py; });
    units.forEach(function (u) { drawUnit(ctx, state, u, ui, time); });

    if (ui.projectile) {
      var pr = ui.projectile;
      var x1 = (pr.from.x + 0.5) * S, y1 = (pr.from.y + 0.5) * S - 12;
      var x2 = (pr.to.x + 0.5) * S, y2 = (pr.to.y + 0.5) * S - 12;
      var t = pr.t;
      var mx = x1 + (x2 - x1) * t, my = y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * 26;
      ctx.strokeStyle = pr.color; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - (x2 - x1) * 0.07, my - (y2 - y1) * 0.07 + 4);
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.fillStyle = pr.color;
      ctx.beginPath(); ctx.arc(mx, my, 4, 0, Math.PI * 2); ctx.fill();
    }
    (ui.floaters || []).forEach(function (f) {
      ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
      ctx.font = 'bold ' + (f.big ? 30 : 21) + 'px Georgia';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 4;
      var fx = (f.x + 0.5) * S, fy = f.y * S + 16 - f.age / 22;
      ctx.strokeText(f.text, fx, fy);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, fx, fy);
      ctx.globalAlpha = 1;
    });
    if (ui.cursor) {
      var cpx = ui.cursor.x * S, cpy = ui.cursor.y * S;
      ctx.strokeStyle = '#ffd970'; ctx.lineWidth = 3.5;
      var L = 15;
      [[cpx, cpy, 1, 1], [cpx + S, cpy, -1, 1], [cpx, cpy + S, 1, -1], [cpx + S, cpy + S, -1, -1]].forEach(function (c) {
        ctx.beginPath();
        ctx.moveTo(c[0] + c[2] * L, c[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.lineTo(c[0], c[1] + c[3] * L);
        ctx.stroke();
      });
    }
  };
})();
