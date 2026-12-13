// pathfinding.js — movement ranges and routes on the terrain grid.
// A Dijkstra flood (terrain costs differ, so plain BFS would lie about
// forests and crags) gives every tile a unit can reach this turn, the
// cheapest cost to get there, and a parent pointer for drawing the
// path preview and animating the walk.

(function () {
  'use strict';
  var T = window.TACTICS;

  // Can `unit` pass through (x,y)? Allies let you through, enemies
  // block the tile outright, and nobody may end on an occupied tile.
  function passable(state, unit, x, y) {
    if (!T.isPassable(state, x, y)) return false;
    var occ = T.unitAt(state, x, y);
    if (occ && occ.side !== unit.side) return false;
    return true;
  }

  // Returns a Map key "x,y" -> {x, y, cost, parent} for every tile the
  // unit may END its move on (including staying put, cost 0).
  T.reachableTiles = function (state, unit) {
    var best = new Map();
    var start = { x: unit.x, y: unit.y, cost: 0, parent: null };
    best.set(T.key(unit.x, unit.y), start);
    var frontier = [start];
    while (frontier.length) {
      // Small grid (14x10): a linear-scan priority queue is plenty.
      var bi = 0;
      for (var i = 1; i < frontier.length; i++) {
        if (frontier[i].cost < frontier[bi].cost) bi = i;
      }
      var cur = frontier.splice(bi, 1)[0];
      var ns = T.neighbours(cur.x, cur.y);
      for (var j = 0; j < ns.length; j++) {
        var n = ns[j];
        if (!passable(state, unit, n.x, n.y)) continue;
        var step = T.terrainAt(state, n.x, n.y).cost;
        var cost = cur.cost + step;
        if (cost > unit.move) continue;
        var k = T.key(n.x, n.y);
        var prev = best.get(k);
        if (!prev || cost < prev.cost) {
          var node = { x: n.x, y: n.y, cost: cost, parent: cur };
          best.set(k, node);
          frontier.push(node);
        }
      }
    }
    // Tiles occupied by anyone else are corridors, never destinations.
    best.forEach(function (node, k) {
      var occ = T.unitAt(state, node.x, node.y);
      if (occ && occ !== unit) best.delete(k);
    });
    return best;
  };

  // Reconstruct the route to a reachable node as a list of tiles,
  // starting tile first.
  T.pathTo = function (node) {
    var path = [];
    var cur = node;
    while (cur) {
      path.unshift({ x: cur.x, y: cur.y });
      cur = cur.parent;
    }
    return path;
  };

  // Every tile a unit could strike from a given square (its weapon
  // ring), clipped to the board. Used for the red attack overlay.
  T.attackTilesFrom = function (state, unit, fromX, fromY) {
    var r = T.weaponRange(state, unit, fromX, fromY);
    var out = [];
    for (var y = 0; y < T.ROWS; y++) {
      for (var x = 0; x < T.COLS; x++) {
        var d = T.manhattan(fromX, fromY, x, y);
        if (d >= r[0] && d <= r[1]) out.push({ x: x, y: y });
      }
    }
    return out;
  };

  // Threat zone: every tile any living enemy could attack next turn
  // (move range + weapon ring). Drawn as a faint wash on demand so a
  // careful player can park the medic exactly one tile out of reach.
  T.threatTiles = function (state, side) {
    var threat = new Set();
    T.livingUnits(state, side).forEach(function (u) {
      if (u.weapon.heal) return;
      T.reachableTiles(state, u).forEach(function (node) {
        T.attackTilesFrom(state, u, node.x, node.y).forEach(function (t) {
          threat.add(T.key(t.x, t.y));
        });
      });
    });
    return threat;
  };
})();
