// main.js — game flow and input: screens (title / battle / victory),
// selecting and moving units, resolving activations, the enemy phase,
// keyboard + mouse orders, campaign progress in localStorage, and the
// ?shot=1..4 poses the maker's screenshots are taken from.

(function () {
  'use strict';
  var T = window.TACTICS;
  var params = new URLSearchParams(location.search);
  var FAST = params.has('fast');
  var SPEED = FAST ? 0.04 : 1;

  var canvas = document.getElementById('board');
  var ctx = canvas.getContext('2d');
  var els = {};
  ['objective-text', 'turn-badge', 'turn-order', 'unit-body', 'forecast-body',
   'log-body', 'banner', 'overlay', 'overlay-card', 'btn-wait', 'btn-undo',
   'btn-seize', 'btn-end', 'sound-state'].forEach(function (id) {
    els[id] = document.getElementById(id);
  });

  var state = null;
  var screen = 'title'; // 'title' | 'battle' | 'over'
  var paused = false;
  var busy = false;     // an animation / enemy activation is running
  var ui = {
    selected: null, inspect: null, moveTiles: null, attackTiles: [],
    healTiles: [], path: null, cursor: { x: 1, y: 3 }, floaters: [],
    projectile: null, threat: null, active: null, forecast: null
  };
  var pendingMove = null; // {unit, fromX, fromY} after moving, before acting
  var progress = loadProgress();

  function loadProgress() {
    try {
      var raw = localStorage.getItem('saltbanner-progress');
      if (raw) return JSON.parse(raw);
    } catch (e) { /* private mode: play without saving */ }
    return { unlocked: 0, stars: {} };
  }
  function saveProgress() {
    try { localStorage.setItem('saltbanner-progress', JSON.stringify(progress)); } catch (e) {}
  }
  if (localStorage.getItem('saltbanner-muted') === '1') {
    T.sound.setMuted(true);
    els['sound-state'].textContent = 'off';
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms * SPEED); });
  }
  function log(text, cls) {
    state.log.push({ text: text, cls: cls || '' });
    if (state.log.length > 40) state.log.shift();
    renderLog();
  }
  function floater(unit, text, color, big) {
    ui.floaters.push({ x: unit.x, y: unit.y, text: text, color: color, big: !!big, age: 0 });
  }
  function banner(text, enemy, ms) {
    els.banner.textContent = text;
    els.banner.className = 'show' + (enemy ? ' enemy' : '');
    setTimeout(function () { els.banner.className = ''; }, (ms || 1100) * (FAST ? 0.2 : 1));
  }

  // ---------- battle setup ----------
  function startMap(index, seed) {
    state = T.newBattle(index, seed || (params.get('seed') ? +params.get('seed') : undefined));
    screen = 'battle';
    paused = false; busy = false; pendingMove = null;
    ui.selected = null; ui.inspect = null; ui.moveTiles = null;
    ui.attackTiles = []; ui.healTiles = []; ui.path = null;
    ui.floaters = []; ui.projectile = null; ui.threat = null;
    ui.active = null; ui.forecast = null;
    ui.cursor = { x: state.units[0].x, y: state.units[0].y };
    hideOverlay();
    els.overlay.style.justifyContent = '';
    els.overlay.style.paddingLeft = '';
    log(state.map.name + ' — ' + state.map.objective + '.', 'gold');
    log(state.map.intro);
    banner('TURN 1 — YOUR MOVE', false, 1200);
    T.sound.startMusic();
    refresh();
  }

  function showTitle() {
    state = T.newBattle(Math.min(progress.unlocked, T.MAPS.length - 1));
    screen = 'title';
    ui.selected = state.units[0];
    ui.moveTiles = T.reachableTiles(state, ui.selected);
    ui.attackTiles = targetTilesFor(ui.selected);
    ui.cursor = { x: ui.selected.x, y: ui.selected.y };
    state.log = [{ text: 'Deployment: Mira leads the company from the west.', cls: 'gold' }];
    var squad = T.SQUAD.map(function (m) {
      var c = T.CLASSES[m.cls];
      return '<div class="member"><div class="glyph" style="color:' + c.color + '">' +
        c.glyph + '</div><b>' + m.name + '</b>' + c.title + '<br>MV ' + c.move +
        ' · R' + c.weapon.range[0] + (c.weapon.range[1] > c.weapon.range[0] ? '–' + c.weapon.range[1] : '') + '</div>';
    }).join('');
    showOverlay(
      '<h2>SALTBANNER COMPANY</h2><h3>Turn-based tactics · four battles</h3>' +
      '<p>Lead five specialists across the salt flats: rout bandits, seize the ' +
      'river shrine, hold it against the counter-attack, and break Captain Vex ' +
      'in his fort. Terrain is armour — pinewood hides you, crags extend an ' +
      'archer, forts mend wounds, and every strike shows its forecast first.</p>' +
      '<div class="squad">' + squad + '</div>' +
      campaignHtml() +
      '<div class="row-btns"><button class="gold" id="ov-start">' +
      (progress.unlocked > 0 ? 'Continue — ' + T.MAPS[Math.min(progress.unlocked, 3)].name : 'Begin the march') +
      '</button><button id="ov-new">New campaign</button></div>' +
      '<p style="font-size:14px;color:#9fb4c8">Click a unit: blue tiles move, red tiles strike, ' +
      'green tiles mend. Tab cycles units · E ends the turn · U undoes a move.</p>'
    );
    document.getElementById('ov-start').onclick = function () {
      startMap(Math.min(progress.unlocked, T.MAPS.length - 1));
    };
    document.getElementById('ov-new').onclick = function () {
      progress = { unlocked: 0, stars: {} }; saveProgress(); startMap(0);
    };
    wireCampaignNodes();
    shiftOverlayLeft();
    refresh();
  }

  function campaignHtml() {
    var html = '<div class="campaign">';
    T.MAPS.forEach(function (map, i) {
      var stars = progress.stars[map.id] || 0;
      var cls = stars ? 'done' : (i === progress.unlocked ? 'next' : (i > progress.unlocked ? 'locked' : ''));
      if (i > 0) html += '<div class="link"></div>';
      html += '<div class="node ' + cls + '" data-map="' + i + '" style="cursor:' +
        (i <= progress.unlocked ? 'pointer' : 'default') + '">' +
        '<div class="dot">' + (stars ? '★' : (i + 1)) + '</div>' +
        '<div class="lbl">' + map.name.split('· ')[1] + '<br>' +
        '<span class="stars">' + '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars) + '</span></div></div>';
    });
    return html + '</div>';
  }
  function wireCampaignNodes() {
    els['overlay-card'].querySelectorAll('.node').forEach(function (node) {
      node.onclick = function () {
        var i = +node.getAttribute('data-map');
        if (i <= progress.unlocked) startMap(i);
      };
    });
  }
  function showOverlay(html) {
    els['overlay-card'].innerHTML = html;
    els.overlay.className = 'overlay show';
  }
  function shiftOverlayLeft() {
    els.overlay.style.justifyContent = 'flex-start';
    els.overlay.style.paddingLeft = '26px';
  }
  function hideOverlay() { els.overlay.className = 'overlay'; }

  // ---------- selection & orders ----------
  // Enemy tiles this unit could strike after some legal move.
  function targetTilesFor(unit) {
    var reach = T.reachableTiles(state, unit);
    var foes = T.livingUnits(state, unit.side === 'player' ? 'enemy' : 'player');
    return foes.filter(function (foe) {
      var ok = false;
      reach.forEach(function (node) {
        if (T.canHitFrom(state, unit, node.x, node.y, foe)) ok = true;
      });
      return ok;
    }).map(function (foe) { return { x: foe.x, y: foe.y }; });
  }
  function healTilesFor(unit) {
    if (!unit.weapon.heal) return [];
    return T.livingUnits(state, unit.side).filter(function (ally) {
      return ally !== unit && ally.hp < ally.maxHp &&
        T.manhattan(unit.x, unit.y, ally.x, ally.y) === 1;
    }).map(function (ally) { return { x: ally.x, y: ally.y }; });
  }

  function selectUnit(unit) {
    ui.selected = unit;
    ui.inspect = unit;
    ui.threat = null;
    ui.forecast = null;
    if (unit.side === 'player' && !unit.acted && state.phase === 'player' && !pendingMove) {
      ui.moveTiles = T.reachableTiles(state, unit);
      ui.attackTiles = unit.weapon.heal ? [] : targetTilesFor(unit);
      ui.healTiles = [];
    } else {
      ui.moveTiles = null; ui.attackTiles = []; ui.healTiles = [];
    }
    ui.path = null;
    T.sound.select();
    refresh();
  }

  function clearSelection() {
    ui.selected = null; ui.moveTiles = null; ui.attackTiles = [];
    ui.healTiles = []; ui.path = null; ui.forecast = null;
    refresh();
  }

  function threatOf(unit) {
    var set = new Set();
    T.reachableTiles(state, unit).forEach(function (node) {
      T.attackTilesFrom(state, unit, node.x, node.y).forEach(function (t) {
        set.add(T.key(t.x, t.y));
      });
    });
    return set;
  }

  async function animateMove(unit, path) {
    ui.active = unit;
    T.sound.move();
    for (var i = 1; i < path.length; i++) {
      var from = path[i - 1], to = path[i];
      var steps = FAST ? 1 : 7;
      for (var s = 1; s <= steps; s++) {
        unit.px = from.x + (to.x - from.x) * s / steps;
        unit.py = from.y + (to.y - from.y) * s / steps;
        await sleep(18);
      }
    }
    unit.x = path[path.length - 1].x;
    unit.y = path[path.length - 1].y;
    unit.px = unit.x; unit.py = unit.y;
    unit.movedTiles = path.length - 1;
    ui.active = null;
  }

  async function moveSelectedTo(node) {
    var unit = ui.selected;
    busy = true;
    var fromX = unit.x, fromY = unit.y;
    var path = T.pathTo(node);
    ui.moveTiles = null; ui.path = null; ui.attackTiles = [];
    await animateMove(unit, path);
    pendingMove = { unit: unit, fromX: fromX, fromY: fromY };
    ui.attackTiles = unit.weapon.heal ? [] :
      T.livingUnits(state, 'enemy').filter(function (foe) {
        return T.canHitFrom(state, unit, unit.x, unit.y, foe);
      }).map(function (foe) { return { x: foe.x, y: foe.y }; });
    ui.healTiles = healTilesFor(unit);
    var ground = T.terrainAt(state, unit.x, unit.y);
    log(unit.name + ' moves to ' + ground.name.toLowerCase() +
        (ui.attackTiles.length ? ' — target in range!' :
         ui.healTiles.length ? ' — ally in mending reach.' : '.'));
    busy = false;
    refresh();
  }

  async function strike(attacker, defender) {
    ui.active = attacker;
    var dist = T.manhattan(attacker.x, attacker.y, defender.x, defender.y);
    if (dist > 1 || attacker.weapon.magic) {
      ui.projectile = {
        from: { x: attacker.x, y: attacker.y }, to: { x: defender.x, y: defender.y },
        t: 0, color: attacker.weapon.magic ? '#ff9a5c' : '#ffe9a8'
      };
      var steps = FAST ? 1 : 10;
      for (var i = 1; i <= steps; i++) { ui.projectile.t = i / steps; await sleep(26); }
      ui.projectile = null;
    } else {
      var dx = Math.sign(defender.x - attacker.x) * 0.32;
      var dy = Math.sign(defender.y - attacker.y) * 0.32;
      attacker.px += dx; attacker.py += dy;
      await sleep(110);
      attacker.px = attacker.x; attacker.py = attacker.y;
    }
    var ev = T.resolveStrike(state, attacker, defender);
    if (!ev.hit) {
      floater(defender, 'MISS', '#cfe6ff');
      log(attacker.name + ' misses ' + defender.name + ' — ' + ev.why + '.',
          attacker.side === 'player' ? 'bad' : 'good');
      T.sound.miss();
    } else {
      floater(defender, (ev.crit ? 'CRIT ' : '') + '-' + ev.damage,
              ev.crit ? '#ffd970' : '#ff8a75', ev.crit);
      log(attacker.name + (ev.crit ? ' lands a CRITICAL on ' : ' hits ') +
          defender.name + ' for ' + ev.damage + '.' +
          (ev.killed ? ' ' + defender.name + ' falls!' : ''),
          attacker.side === 'player' ? 'good' : 'bad');
      if (ev.crit) T.sound.crit(); else T.sound.hit();
      T.applySplash(state, attacker, defender).forEach(function (u) {
        floater(u, '-2 splash', '#ff9a5c');
        log('Embers splash ' + u.name + ' for 2.' + (u.hp <= 0 ? ' ' + u.name + ' falls!' : ''));
        if (u.hp <= 0) T.sound.fall();
      });
      if (ev.killed) T.sound.fall();
    }
    ui.active = null;
    await sleep(240);
    refresh();
    return ev;
  }

  // A full exchange: strike, counter, speed follow-up.
  async function combat(attacker, defender) {
    var f = T.forecastCombat(state, attacker, attacker.x, attacker.y, defender);
    await strike(attacker, defender);
    if (defender.hp > 0 && f.counter) await strike(defender, attacker);
    if (attacker.hp > 0 && defender.hp > 0 && f.doubles) {
      log(attacker.name + ' is faster — follow-up strike!', 'gold');
      await strike(attacker, defender);
    }
  }

  async function healAlly(medic, ally) {
    ui.active = medic;
    var amount = Math.min(medic.weapon.heal, ally.maxHp - ally.hp);
    ally.hp += amount;
    floater(ally, '+' + amount, '#8fe388', true);
    log(medic.name + ' mends ' + ally.name + ' for ' + amount + ' HP.', 'good');
    T.sound.heal();
    await sleep(320);
    ui.active = null;
    refresh();
  }

  function finishActivation(unit) {
    unit.acted = true;
    unit.movedTiles = 0;
    if (pendingMove && pendingMove.unit === unit) pendingMove = null;
    if (ui.selected === unit) clearSelection();
    refresh();
    if (checkBattleEnd()) return;
    if (state.phase === 'player' &&
        T.livingUnits(state, 'player').every(function (u) { return u.acted; })) {
      log('Every banner has moved — enemy phase.', 'gold');
      setTimeout(endTurn, FAST ? 30 : 450);
    }
  }

  async function attackTarget(defender) {
    var attacker = ui.selected;
    busy = true;
    ui.attackTiles = []; ui.healTiles = []; ui.forecast = null;
    await combat(attacker, defender);
    busy = false;
    finishActivation(attacker);
  }

  async function clickTile(x, y) {
    if (screen !== 'battle' || paused || busy || state.phase !== 'player') return;
    ui.cursor = { x: x, y: y };
    var clicked = T.unitAt(state, x, y);
    var sel = ui.selected;
    if (sel && pendingMove && clicked && clicked.side === 'enemy' &&
        ui.attackTiles.some(function (t) { return t.x === x && t.y === y; })) {
      await attackTarget(clicked);
      return;
    }
    if (sel && pendingMove && clicked && clicked.side === 'player' &&
        ui.healTiles.some(function (t) { return t.x === x && t.y === y; })) {
      busy = true;
      await healAlly(sel, clicked);
      busy = false;
      finishActivation(sel);
      return;
    }
    if (clicked && clicked.side === 'player' && !pendingMove) {
      if (!clicked.acted) selectUnit(clicked);
      else { ui.inspect = clicked; refresh(); }
      return;
    }
    if (clicked && clicked.side === 'enemy' && !pendingMove) {
      // Inspect an enemy: card + its full threat zone in violet.
      ui.inspect = clicked;
      ui.threat = threatOf(clicked);
      if (sel && !sel.weapon.heal && T.canHitFrom(state, sel, sel.x, sel.y, clicked)) {
        ui.forecast = { attacker: sel, defender: clicked };
      }
      refresh();
      return;
    }
    if (sel && !pendingMove && ui.moveTiles && ui.moveTiles.has(T.key(x, y))) {
      if (x === sel.x && y === sel.y) {
        // Staying put still opens the attack menu.
        pendingMove = { unit: sel, fromX: x, fromY: y };
        ui.moveTiles = null;
        ui.attackTiles = sel.weapon.heal ? [] :
          T.livingUnits(state, 'enemy').filter(function (foe) {
            return T.canHitFrom(state, sel, sel.x, sel.y, foe);
          }).map(function (foe) { return { x: foe.x, y: foe.y }; });
        ui.healTiles = healTilesFor(sel);
        refresh();
      } else {
        await moveSelectedTo(ui.moveTiles.get(T.key(x, y)));
      }
      return;
    }
    if (sel && pendingMove && x === sel.x && y === sel.y) {
      finishActivation(sel); // wait in place
      return;
    }
    if (!pendingMove) { ui.threat = null; clearSelection(); }
  }

  async function undoMove() {
    if (!pendingMove || busy) return;
    var unit = pendingMove.unit;
    busy = true;
    var back = [{ x: unit.x, y: unit.y }, { x: pendingMove.fromX, y: pendingMove.fromY }];
    pendingMove = null;
    ui.attackTiles = []; ui.healTiles = [];
    await animateMove(unit, back);
    unit.movedTiles = 0;
    busy = false;
    log(unit.name + ' thinks better of it and steps back.');
    selectUnit(unit);
  }

  // ---------- phases ----------
  async function endTurn() {
    if (screen !== 'battle' || state.phase !== 'player' || busy) return;
    clearSelection();
    pendingMove = null;
    state.phase = 'enemy';
    banner('ENEMY TURN', true, 1100);
    T.sound.enemyTurn();
    log('— Enemy turn ' + state.turn + ' —', 'bad');
    refresh();
    await sleep(650);
    // Forts mend their occupants at the start of their own phase.
    T.livingUnits(state, 'enemy').forEach(function (u) {
      var t = T.terrainAt(state, u.x, u.y);
      if (t && t.heal && u.hp < u.maxHp) {
        u.hp = Math.min(u.maxHp, u.hp + t.heal);
        floater(u, '+' + t.heal, '#8fe388');
      }
    });
    var enemies = T.livingUnits(state, 'enemy');
    for (var i = 0; i < enemies.length; i++) {
      var unit = enemies[i];
      if (unit.hp <= 0 || state.result) continue;
      busy = true;
      ui.inspect = unit;
      var plan = T.planActivation(state, unit);
      if (plan.path.length > 1) await animateMove(unit, plan.path);
      else { unit.movedTiles = 0; }
      if (plan.target && plan.target.hp > 0) {
        ui.forecast = { attacker: unit, defender: plan.target };
        refresh();
        await sleep(280);
        await combat(unit, plan.target);
        ui.forecast = null;
      } else if (plan.healTarget) {
        await healAlly(unit, plan.healTarget);
      }
      unit.acted = true;
      unit.movedTiles = 0;
      busy = false;
      refresh();
      if (checkBattleEnd()) return;
      await sleep(160);
    }
    state.phase = 'enemy-end';
    if (checkBattleEnd()) return; // shrine lost?
    state.turn++;
    state.phase = 'player';
    var map = state.map;
    if (map.reinforcements && !state.reinforcementsSent &&
        state.turn >= map.reinforcements.turn) {
      state.reinforcementsSent = true;
      map.reinforcements.units.forEach(function (e) {
        if (!T.unitAt(state, e.x, e.y)) {
          state.units.push(T.makeUnit({ cls: e.cls, name: e.name, side: 'enemy', x: e.x, y: e.y }));
        }
      });
      log('More raiders crest the eastern ridge!', 'bad');
      banner('REINFORCEMENTS', true, 1100);
    }
    T.livingUnits(state).forEach(function (u) { u.acted = false; u.movedTiles = 0; });
    T.livingUnits(state, 'player').forEach(function (u) {
      var t = T.terrainAt(state, u.x, u.y);
      if (t && t.heal && u.hp < u.maxHp) {
        u.hp = Math.min(u.maxHp, u.hp + t.heal);
        floater(u, '+' + t.heal, '#8fe388');
        log(u.name + ' rests in the fort (+' + t.heal + ' HP).', 'good');
      }
    });
    banner('TURN ' + state.turn + ' — YOUR MOVE', false, 1100);
    T.sound.turn();
    log('— Turn ' + state.turn + ' —', 'gold');
    refresh();
    checkBattleEnd(); // defend-until reached?
  }

  function checkBattleEnd() {
    if (state.result) return true;
    var result = T.checkEnd(state);
    if (!result) return false;
    state.result = result;
    state.phase = 'over';
    screen = 'over';
    busy = false;
    if (result === 'victory') {
      var stars = T.starRating(state);
      var id = state.map.id;
      progress.stars[id] = Math.max(progress.stars[id] || 0, stars);
      progress.unlocked = Math.max(progress.unlocked,
        Math.min(state.mapIndex + 1, T.MAPS.length - 1));
      saveProgress();
      T.sound.victory();
      banner('VICTORY', false, 1600);
      var last = state.mapIndex >= T.MAPS.length - 1;
      showOverlay(
        '<h2>' + (last ? 'THE ROAD IS OPEN' : 'VICTORY') + '</h2>' +
        '<h3>' + state.map.name + ' · cleared in ' + state.turn + ' turns (par ' + state.map.par + ')</h3>' +
        '<p style="font-size:34px;color:#ffd970;letter-spacing:8px">' +
        '★'.repeat(stars) + '<span style="color:#46586e">' + '★'.repeat(3 - stars) + '</span></p>' +
        '<p>' + (last
          ? 'Vex is beaten and his company scattered. The salt road flies ' +
            'the Saltbanner from shrine to shore — campaign complete!'
          : 'The banner holds. ' + T.livingUnits(state, 'player').length +
            ' of 5 specialists still standing.') + '</p>' +
        campaignHtml() +
        '<div class="row-btns">' +
        (last ? '' : '<button class="gold" id="ov-next">Next battle →</button>') +
        '<button id="ov-replay">Replay map</button><button id="ov-title">Campaign</button></div>'
      );
      if (!last) document.getElementById('ov-next').onclick = function () { startMap(state.mapIndex + 1); };
      document.getElementById('ov-replay').onclick = function () { startMap(state.mapIndex); };
      document.getElementById('ov-title').onclick = showTitle;
      wireCampaignNodes();
    } else {
      T.sound.defeat();
      banner('DEFEAT', true, 1600);
      showOverlay(
        '<h2 style="color:#ff9a8a">THE BANNER FALLS</h2>' +
        '<h3>' + state.map.name + ' · turn ' + state.turn + '</h3>' +
        '<p>' + (state.map.verb === 'defend'
          ? 'A raider stands on the shrine and the bell goes silent.'
          : 'The company is scattered across the salt flats.') +
        ' Study the forecast, use the pinewood, and try the march again.</p>' +
        campaignHtml() +
        '<div class="row-btns"><button class="gold" id="ov-retry">Retry battle</button>' +
        '<button id="ov-title">Campaign</button></div>'
      );
      document.getElementById('ov-retry').onclick = function () { startMap(state.mapIndex); };
      document.getElementById('ov-title').onclick = showTitle;
      wireCampaignNodes();
    }
    refresh();
    return true;
  }

  // ---------- sidebar rendering ----------
  function refresh() {
    if (!state) return;
    els['objective-text'].textContent = state.map.objective;
    var badge = els['turn-badge'];
    badge.textContent = 'Turn ' + state.turn + ' · ' +
      (state.phase === 'player' ? 'Your move' :
       state.phase === 'over' ? (state.result === 'victory' ? 'Victory' : 'Defeat') : 'Enemy turn');
    badge.className = state.phase === 'player' ? '' : 'enemy';
    badge.id = 'turn-badge';

    var order = '';
    T.livingUnits(state, 'player').concat(
      state.units.filter(function (u) { return u.side === 'player' && u.hp <= 0; })
    ).forEach(function (u) { order += chipHtml(u); });
    order += '<span class="arrow">→</span>';
    state.units.filter(function (u) { return u.side === 'enemy'; }).forEach(function (u) {
      order += chipHtml(u);
    });
    els['turn-order'].innerHTML = order;

    var shown = ui.inspect || ui.selected || T.livingUnits(state, 'player')[0];
    els['unit-body'].innerHTML = shown ? unitCardHtml(shown) : '<div class="hint">—</div>';
    els['forecast-body'].innerHTML = forecastHtml();

    els['btn-wait'].disabled = !(ui.selected && state.phase === 'player' && !busy);
    els['btn-undo'].disabled = !(pendingMove && !busy);
    els['btn-end'].disabled = !(state.phase === 'player' && !busy && screen === 'battle');
    var canSeize = ui.selected && pendingMove && state.map.verb === 'seize' &&
      state.grid[ui.selected.y][ui.selected.x] === 'O';
    els['btn-seize'].style.display = canSeize ? '' : 'none';
    renderLog();
  }
  function chipHtml(u) {
    var cls = T.classOf(u);
    var extra = u.hp <= 0 ? ' dead' : (u.acted && state.phase === u.side ? ' done' : '');
    if (ui.active === u || ui.selected === u) extra += ' active';
    return '<span class="chip' + extra + '" title="' + u.name + ' the ' + cls.title +
      '" style="background:' + cls.color + '">' + cls.glyph + '</span>';
  }
  function unitCardHtml(u) {
    var cls = T.classOf(u);
    var ground = T.terrainAt(state, u.x, u.y);
    var frac = Math.max(0, u.hp / u.maxHp);
    return '<div class="name" style="color:' + (u.side === 'player' ? '#cfe6ff' : '#ffd2c9') + '">' +
      u.name + ' <span class="cls">· ' + cls.title + (u.boss ? ' · BOSS' : '') +
      ' · ' + (u.side === 'player' ? 'Saltbanner' : 'Enemy') + '</span></div>' +
      '<div class="hpbar' + (frac <= 0.35 ? ' low' : '') + '"><div style="width:' + frac * 100 + '%"></div></div>' +
      '<div class="stats"><span>HP <b>' + u.hp + '/' + u.maxHp + '</b></span>' +
      '<span>ATK <b>' + u.atk + '</b></span><span>DEF <b>' + u.def + '</b></span>' +
      '<span>RES <b>' + u.res + '</b></span><span>SPD <b>' + u.spd + '</b></span>' +
      '<span>MOV <b>' + u.move + '</b></span></div>' +
      '<div class="stats" style="margin-top:3px"><span>' + u.weapon.name +
      ' · range <b>' + u.weapon.range[0] + (u.weapon.range[1] > u.weapon.range[0] ? '–' + u.weapon.range[1] : '') +
      '</b></span><span>on <b>' + ground.name + '</b>' +
      (ground.avoid ? ' (+' + ground.avoid + ' avoid)' : '') +
      (ground.heal ? ' (heals ' + ground.heal + ')' : '') + '</span></div>' +
      '<div class="ability">' + cls.ability + '</div>';
  }
  function forecastHtml() {
    if (!ui.forecast) {
      var sel = ui.selected;
      if (sel && pendingMove && ui.attackTiles.length) {
        return '<div class="hint">Choose a red target — the forecast prices ' +
          'damage, hit chance and the counter before you commit.</div>';
      }
      if (sel && !pendingMove) {
        return '<div class="hint">' + sel.name + ' can move ' + sel.move +
          ' tiles (blue). Red marks enemies reachable this turn. ' +
          'Hover one for the forecast; click an enemy to see its threat zone.</div>';
      }
      return '<div class="hint">Select a unit to see its move range. ' +
        'Pinewood gives +20 avoid, crags +15 hit (and +1 archer range), ' +
        'forts heal 3 HP a turn. Speed +4 over a foe strikes twice.</div>';
    }
    var a = ui.forecast.attacker, d = ui.forecast.defender;
    var f = T.forecastCombat(state, a, a.x, a.y, d);
    function rows(who, s, foe) {
      return '<div class="row"><span>' + who + ' → ' + foe + '</span><b>' +
        s.damage + ' dmg · ' + s.hit + '% hit · ' + s.crit + '% crit' +
        (s.kills ? ' · LETHAL' : '') + '</b></div>';
    }
    var html = '<div class="vs"><span>' + a.name + ' (' + a.hp + ' HP)</span><span>⚔</span>' +
      '<span>' + d.name + ' (' + d.hp + ' HP)</span></div>' +
      rows(a.name, f.strike, d.name);
    if (f.doubles) html += '<div class="row"><span>Follow-up (SPD +4)</span><b>strikes twice</b></div>';
    html += f.counter ? rows(d.name + ' counter', f.counter, a.name)
                      : '<div class="row"><span>' + d.name + ' counter</span><b>none — out of range</b></div>';
    if (f.strike.notes.length) {
      html += '<div class="hint">Why: ' + f.strike.notes.join(' · ') + '</div>';
    }
    return html;
  }
  function renderLog() {
    if (!state) return;
    els['log-body'].innerHTML = state.log.slice(-6).map(function (entry) {
      return '<div class="' + entry.cls + '">' + entry.text + '</div>';
    }).join('');
  }

  // ---------- input ----------
  function tileFromEvent(ev) {
    var rect = canvas.getBoundingClientRect();
    var x = Math.floor((ev.clientX - rect.left) / rect.width * T.COLS);
    var y = Math.floor((ev.clientY - rect.top) / rect.height * T.ROWS);
    return T.inBounds(x, y) ? { x: x, y: y } : null;
  }
  canvas.addEventListener('click', function (ev) {
    var t = tileFromEvent(ev);
    if (t) clickTile(t.x, t.y);
  });
  canvas.addEventListener('mousemove', function (ev) {
    var t = tileFromEvent(ev);
    if (!t || screen !== 'battle') return;
    ui.cursor = t;
    var hovered = T.unitAt(state, t.x, t.y);
    if (hovered && !busy) ui.inspect = hovered;
    var sel = ui.selected;
    ui.path = null;
    if (sel && !pendingMove && ui.moveTiles && ui.moveTiles.has(T.key(t.x, t.y))) {
      ui.path = T.pathTo(ui.moveTiles.get(T.key(t.x, t.y)));
    }
    if (sel && !sel.weapon.heal && hovered && hovered.side === 'enemy' &&
        T.canHitFrom(state, sel, sel.x, sel.y, hovered)) {
      ui.forecast = { attacker: sel, defender: hovered };
    } else if (state.phase === 'player' && !busy) {
      ui.forecast = null;
    }
    refresh();
  });

  els['btn-wait'].onclick = function () {
    if (ui.selected && !busy) finishActivation(ui.selected);
  };
  els['btn-undo'].onclick = undoMove;
  els['btn-end'].onclick = function () { if (!busy) endTurn(); };
  els['btn-seize'].onclick = function () {
    if (!ui.selected) return;
    state.seized = true;
    floater(ui.selected, 'SEIZED!', '#ffd970', true);
    log(ui.selected.name + ' plants the Saltbanner on the shrine!', 'gold');
    finishActivation(ui.selected);
  };

  document.addEventListener('keydown', function (ev) {
    var k = ev.key.toLowerCase();
    if (k === 'm') {
      var muted = T.sound.toggleMute();
      els['sound-state'].textContent = muted ? 'off' : 'on';
      try { localStorage.setItem('saltbanner-muted', muted ? '1' : '0'); } catch (e) {}
      if (!muted) T.sound.startMusic();
      return;
    }
    if (screen !== 'battle') {
      if ((k === 'enter' || k === ' ') && screen === 'title') {
        ev.preventDefault();
        startMap(Math.min(progress.unlocked, T.MAPS.length - 1));
      }
      return;
    }
    if (k === 'p' || (k === 'escape' && paused)) {
      paused = !paused;
      if (paused) {
        showOverlay('<h2>PAUSED</h2><h3>' + state.map.name + ' · turn ' + state.turn + '</h3>' +
          '<p>' + state.map.objective + '.</p>' +
          '<div class="row-btns"><button class="gold" id="ov-resume">Resume</button>' +
          '<button id="ov-restart">Restart map</button><button id="ov-title2">Campaign</button></div>');
        document.getElementById('ov-resume').onclick = function () { paused = false; hideOverlay(); };
        document.getElementById('ov-restart').onclick = function () { startMap(state.mapIndex); };
        document.getElementById('ov-title2').onclick = showTitle;
      } else hideOverlay();
      return;
    }
    if (paused || busy) return;
    var c = ui.cursor;
    if (k === 'arrowleft' || k === 'a') c.x = Math.max(0, c.x - 1);
    else if (k === 'arrowright' || k === 'd') c.x = Math.min(T.COLS - 1, c.x + 1);
    else if (k === 'arrowup' || k === 'w') c.y = Math.max(0, c.y - 1);
    else if (k === 'arrowdown' || k === 's') c.y = Math.min(T.ROWS - 1, c.y + 1);
    else if (k === 'enter' || k === ' ') { ev.preventDefault(); clickTile(c.x, c.y); return; }
    else if (k === 'tab') {
      ev.preventDefault();
      var ready = T.livingUnits(state, 'player').filter(function (u) { return !u.acted; });
      if (ready.length && !pendingMove) {
        var idx = ready.indexOf(ui.selected);
        var next = ready[(idx + 1) % ready.length];
        ui.cursor = { x: next.x, y: next.y };
        selectUnit(next);
      }
      return;
    }
    else if (k === 't') {
      // Toggle the whole enemy threat zone: every tile any foe could
      // strike next turn, washed violet under the move range.
      ui.threat = ui.threat ? null : T.threatTiles(state, 'enemy');
      log(ui.threat ? 'Threat zone shown — violet tiles are in enemy reach.'
                    : 'Threat zone hidden.');
      refresh();
      return;
    }
    else if (k === 'e') { endTurn(); return; }
    else if (k === 'u') { undoMove(); return; }
    else if (k === 'escape') { if (!pendingMove) clearSelection(); return; }
    else return;
    ev.preventDefault();
    var hovered = T.unitAt(state, c.x, c.y);
    if (hovered) ui.inspect = hovered;
    refresh();
  });

  // ---------- render loop ----------
  var lastTime = performance.now();
  function tick(now) {
    var dt = now - lastTime;
    lastTime = now;
    if (state) {
      ui.floaters = ui.floaters.filter(function (f) {
        f.age += dt;
        return f.age < 1150;
      });
      state.units.forEach(function (u) {
        if (u.flash > 0) u.flash = Math.max(0, u.flash - dt / 320);
      });
      T.drawBoard(ctx, state, ui, now);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ---------- screenshot poses (?shot=1..4) ----------
  // Real states of the real game, arranged so each render shows a
  // different complete moment: deployment, a priced attack, the enemy
  // phase, and victory with the campaign map.
  function poseShot(n) {
    if (n === 1) { showTitle(); return; }
    if (n === 2) {
      startMap(0, 4242);
      els.banner.className = '';
      state.turn = 3;
      var by = {};
      state.units.forEach(function (u) { by[u.name] = u; });
      function place(u, x, y, hp) { u.x = x; u.y = y; u.px = x; u.py = y; if (hp) u.hp = hp; }
      place(by.Mira, 7, 3, 19); place(by.Tobin, 5, 2, 20);
      place(by.Sef, 6, 5, 14); place(by.Anka, 5, 4, 19);
      place(by.Bram, 7, 4, 26); by.Bram.acted = true;
      place(by.Pell, 8, 3, 15); place(by.Ost, 10, 5, 22);
      place(by.Varga, 10, 2, 18); place(by.Hulda, 9, 6, 30);
      place(by.Nix, 11, 7, 17);
      state.log = [
        { text: 'Turn 3 — Tobin climbs the crag: +15 hit, +1 range.', cls: 'gold' },
        { text: 'Bram holds the road; Anka stays behind his bulwark.', cls: '' },
        { text: 'Pell is exposed at 15 HP. Price the shot, then loose.', cls: 'good' }
      ];
      selectUnit(by.Tobin);
      ui.cursor = { x: 8, y: 3 };
      ui.inspect = by.Tobin;
      ui.forecast = { attacker: by.Tobin, defender: by.Pell };
      var node = ui.moveTiles.get(T.key(6, 3));
      if (node) ui.path = T.pathTo(node);
      refresh();
      return;
    }
    if (n === 3) {
      startMap(0, 777);
      state.turn = 4;
      state.phase = 'enemy';
      var by3 = {};
      state.units.forEach(function (u) { by3[u.name] = u; });
      function place3(u, x, y, hp) { u.x = x; u.y = y; u.px = x; u.py = y; if (hp) u.hp = hp; }
      place3(by3.Mira, 7, 3, 16); place3(by3.Tobin, 5, 2, 13);
      place3(by3.Sef, 6, 5, 11); place3(by3.Anka, 6, 4, 19);
      place3(by3.Bram, 8, 4, 24);
      place3(by3.Pell, 8, 3, 9); place3(by3.Ost, 9, 5, 22);
      place3(by3.Varga, 10, 2, 12); place3(by3.Hulda, 9, 4, 28);
      place3(by3.Nix, 10, 6, 17);
      state.units.forEach(function (u) { if (u.side === 'player') u.acted = true; });
      by3.Pell.acted = true;
      ui.active = by3.Hulda;
      ui.inspect = by3.Hulda;
      ui.forecast = { attacker: by3.Hulda, defender: by3.Bram };
      ui.cursor = { x: 8, y: 4 };
      ui.projectile = { from: { x: 10, y: 6 }, to: { x: 6, y: 5 }, t: 0.55, color: '#ff9a5c' };
      ui.floaters = [
        { x: 8, y: 4, text: '-10', color: '#ff8a75', big: true, age: -500 },
        { x: 7, y: 3, text: 'MISS', color: '#cfe6ff', big: false, age: -200 }
      ];
      state.log = [
        { text: '— Enemy turn 4 —', cls: 'bad' },
        { text: 'Pell misses Mira — rolled 71 vs 58% hit (pinewood cover).', cls: 'good' },
        { text: 'Hulda swings her gate beam at Bram for 10.', cls: 'bad' },
        { text: 'Nix hexes Sef — resistance, not armour, answers magic.', cls: 'bad' }
      ];
      banner('ENEMY TURN', true, 60000);
      refresh();
      return;
    }
    if (n === 4) {
      progress.stars = { 'salt-road': 3, 'river-shrine': 2 };
      progress.unlocked = 2;
      startMap(1, 99);
      state.turn = 5;
      var by4 = {};
      state.units.forEach(function (u) { by4[u.name] = u; });
      function place4(u, x, y, hp) { u.x = x; u.y = y; u.px = x; u.py = y; if (hp) u.hp = hp; }
      place4(by4.Mira, 12, 4, 21); place4(by4.Tobin, 9, 3, 16);
      place4(by4.Sef, 9, 5, 18); place4(by4.Anka, 8, 4, 19);
      place4(by4.Bram, 10, 4, 24);
      place4(by4.Dain, 11, 6, 8); place4(by4.Marn, 11, 5, 20);
      by4.Sella.hp = 0; by4.Rook.hp = 0; by4.Ivo.hp = 0; by4.Tess.hp = 0;
      state.seized = true;
      state.log = [
        { text: 'Mira plants the Saltbanner on the shrine!', cls: 'gold' },
        { text: 'The toll-company breaks and flees east.', cls: 'good' }
      ];
      ui.inspect = by4.Mira;
      ui.cursor = { x: 12, y: 4 };
      checkBattleEnd();
      els.banner.className = '';
      refresh();
    }
  }

  // Auto-play one player phase with the same planner the enemy uses.
  // The headless play-test drives whole battles through this; it is
  // also a fair sparring partner for balance checks.
  async function autoPlayerTurn() {
    var units = T.livingUnits(state, 'player');
    for (var i = 0; i < units.length; i++) {
      var unit = units[i];
      if (unit.hp <= 0 || unit.acted || state.result) continue;
      if (state.map.verb === 'seize') {
        var shrine = T.objectiveTile(state);
        var reach = T.reachableTiles(state, unit);
        var node = reach.get(T.key(shrine.x, shrine.y));
        if (node) {
          busy = true;
          await animateMove(unit, T.pathTo(node));
          busy = false;
          state.seized = true;
          log(unit.name + ' seizes the shrine!', 'gold');
          finishActivation(unit);
          return;
        }
      }
      var plan = T.planActivation(state, unit);
      busy = true;
      if (plan.path.length > 1) await animateMove(unit, plan.path);
      else unit.movedTiles = 0;
      if (plan.target && plan.target.hp > 0) await combat(unit, plan.target);
      else if (plan.healTarget) await healAlly(unit, plan.healTarget);
      busy = false;
      finishActivation(unit);
      if (state.result) return;
    }
  }

  window.__TACTICS__ = {
    get state() { return state; },
    get screen() { return screen; },
    startMap: startMap,
    clickTile: clickTile,
    selectUnit: selectUnit,
    endTurn: endTurn,
    autoPlayerTurn: autoPlayerTurn,
    T: T
  };

  var shot = params.get('shot');
  if (shot) poseShot(+shot);
  else showTitle();
})();
