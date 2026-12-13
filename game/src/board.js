// board.js — terrain rules and the battle grid.
// One clear job: say what every tile is and what standing on it means.
// Movement costs, cover and healing all read from the table below, so
// the forecast, the AI and the renderer can never disagree.

(function () {
  'use strict';
  var T = (window.TACTICS = window.TACTICS || {});

  T.COLS = 14;
  T.ROWS = 10;
  T.TILE = 60; // canvas is 840 x 600

  // Terrain legend for the ASCII maps in campaign.js.
  //   cost   movement points to enter (Infinity = impassable)
  //   avoid  added to the defender's evasion (lowers enemy hit chance)
  //   def    flat damage soaked by a defender standing here
  //   heal   hit points restored at the start of the owner's turn
  //   hit    accuracy bonus for an attacker standing here (high ground)
  T.TERRAIN = {
    '.': { name: 'Meadow',    cost: 1,        avoid: 0,  def: 0, heal: 0, hit: 0 },
    'R': { name: 'Salt road', cost: 1,        avoid: 0,  def: 0, heal: 0, hit: 0 },
    'F': { name: 'Pinewood',  cost: 2,        avoid: 20, def: 1, heal: 0, hit: 0 },
    'H': { name: 'High crag', cost: 2,        avoid: 10, def: 0, heal: 0, hit: 15 },
    'W': { name: 'River',     cost: Infinity, avoid: 0,  def: 0, heal: 0, hit: 0 },
    '#': { name: 'Ruined wall', cost: Infinity, avoid: 0, def: 0, heal: 0, hit: 0 },
    '+': { name: 'Old fort',  cost: 1,        avoid: 20, def: 2, heal: 3, hit: 0 },
    'O': { name: 'Banner shrine', cost: 1,    avoid: 10, def: 1, heal: 0, hit: 0 },
    'B': { name: 'Bridge',    cost: 1,        avoid: 0,  def: 0, heal: 0, hit: 0 }
  };

  T.inBounds = function (x, y) {
    return x >= 0 && y >= 0 && x < T.COLS && y < T.ROWS;
  };

  T.tileAt = function (state, x, y) {
    if (!T.inBounds(x, y)) return null;
    return state.grid[y][x];
  };

  T.terrainAt = function (state, x, y) {
    var ch = T.tileAt(state, x, y);
    return ch ? T.TERRAIN[ch] : null;
  };

  T.isPassable = function (state, x, y) {
    var t = T.terrainAt(state, x, y);
    return !!t && isFinite(t.cost);
  };

  T.manhattan = function (ax, ay, bx, by) {
    return Math.abs(ax - bx) + Math.abs(ay - by);
  };

  T.neighbours = function (x, y) {
    var out = [];
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < dirs.length; i++) {
      var nx = x + dirs[i][0], ny = y + dirs[i][1];
      if (T.inBounds(nx, ny)) out.push({ x: nx, y: ny });
    }
    return out;
  };

  // Living unit standing on a tile, or null. Dead units leave the board.
  T.unitAt = function (state, x, y) {
    for (var i = 0; i < state.units.length; i++) {
      var u = state.units[i];
      if (u.hp > 0 && u.x === x && u.y === y) return u;
    }
    return null;
  };

  T.livingUnits = function (state, side) {
    return state.units.filter(function (u) {
      return u.hp > 0 && (!side || u.side === side);
    });
  };

  // Deterministic seeded RNG (mulberry32) so ?seed= replays a battle
  // exactly — the headless play-test and the screenshot poses rely on it.
  T.makeRng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  T.key = function (x, y) { return x + ',' + y; };
})();
