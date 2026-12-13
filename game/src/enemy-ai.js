// enemy-ai.js — how the opposing company thinks. Every enemy scores
// every tile it can reach against every target it could strike from
// there, using the same forecast the player reads, then takes the
// best bargain: kills and wounded prey first, healers are prized,
// counters are feared, and cover breaks ties. With no shot on offer
// it advances on the nearest banner (or the shrine it must take).

(function () {
  'use strict';
  var T = window.TACTICS;

  // Score standing on a tile: cover is worth real hit points.
  function groundScore(state, x, y) {
    var t = T.terrainAt(state, x, y);
    if (!t) return 0;
    return t.avoid * 0.06 + t.def * 1.2 + t.heal * 0.8 + t.hit * 0.05;
  }

  // The tile this unit would most like to end its move on, purely for
  // position: closer to its goal, on good ground, not suicidally deep
  // inside the player's threat zone.
  // Fragile classes pay more for standing where the foe can reach.
  // As a battle drags past its par, both companies press harder —
  // caution decays so a fort-bound boss is eventually stormed.
  function exposurePenalty(state, unit) {
    var base;
    if (unit.cls === 'medic' || unit.cls === 'mage' || unit.cls === 'archer' ||
        unit.cls === 'hexer' || unit.cls === 'crossbow') base = 5;
    else base = unit.hp < unit.maxHp * 0.4 ? 4 : 1.8;
    if (state.turn > state.map.par + 2) base *= 0.3;
    return base;
  }

  function advanceTile(state, unit, reach, goal) {
    var threat = T.threatTiles(state, unit.side === 'enemy' ? 'player' : 'enemy');
    var best = null, bestScore = -Infinity;
    reach.forEach(function (node) {
      var d = T.manhattan(node.x, node.y, goal.x, goal.y);
      var score = -d * 2.2 + groundScore(state, node.x, node.y);
      if (threat.has(T.key(node.x, node.y))) score -= exposurePenalty(state, unit);
      // A boss holds his fort unless the prey comes to him.
      if (unit.boss) score -= node.cost * 1.5;
      if (score > bestScore) { bestScore = score; best = node; }
    });
    return best;
  }

  // Decide one unit's whole activation.
  // Returns {node, path, target|null, healTarget|null} — main.js
  // animates the walk and resolves the strike, so the AI itself
  // never touches hit points.
  T.planActivation = function (state, unit) {
    var reach = T.reachableTiles(state, unit);
    var foes = T.livingUnits(state, unit.side === 'enemy' ? 'player' : 'enemy');
    var allies = T.livingUnits(state, unit.side);

    // A medic patches the most wounded ally it can reach.
    if (unit.weapon.heal) {
      var bestHeal = null;
      reach.forEach(function (node) {
        allies.forEach(function (ally) {
          if (ally === unit || ally.hp >= ally.maxHp) return;
          if (T.manhattan(node.x, node.y, ally.x, ally.y) !== 1) return;
          var missing = ally.maxHp - ally.hp;
          var score = Math.min(missing, unit.weapon.heal) + groundScore(state, node.x, node.y);
          if (!bestHeal || score > bestHeal.score) {
            bestHeal = { node: node, healTarget: ally, score: score };
          }
        });
      });
      if (bestHeal) {
        return { node: bestHeal.node, path: T.pathTo(bestHeal.node),
                 target: null, healTarget: bestHeal.healTarget };
      }
      var hurt = allies.filter(function (a) { return a.hp < a.maxHp; })[0];
      var goalH = hurt || foes[0] || { x: unit.x, y: unit.y };
      var nodeH = advanceTile(state, unit, reach, goalH);
      return { node: nodeH, path: T.pathTo(nodeH), target: null, healTarget: null };
    }

    // Score every (destination, target) pair by expected value,
    // discounted by how exposed the destination leaves the attacker.
    var threat = T.threatTiles(state, unit.side === 'enemy' ? 'player' : 'enemy');
    var savedMoved = unit.movedTiles;
    var best = null;
    reach.forEach(function (node) {
      unit.movedTiles = node.cost; // lancer charge prices into the plan
      foes.forEach(function (foe) {
        if (!T.canHitFrom(state, unit, node.x, node.y, foe)) return;
        var score = T.expectedValue(state, unit, node.x, node.y, foe) +
                    groundScore(state, node.x, node.y);
        if (threat.has(T.key(node.x, node.y))) score -= exposurePenalty(state, unit) * 0.55;
        if (!best || score > best.score) {
          best = { node: node, target: foe, score: score };
        }
      });
    });
    unit.movedTiles = savedMoved;
    if (best && best.score > 0.5) {
      return { node: best.node, path: T.pathTo(best.node),
               target: best.target, healTarget: null };
    }

    // No worthwhile shot: advance. Defend-map raiders make for the
    // shrine; everyone else hunts the nearest foe, preferring prey
    // they can actually hurt.
    var goal = null;
    if (unit.side === 'enemy' && state.map.verb === 'defend') {
      goal = T.objectiveTile(state);
    }
    if (!goal) {
      var nearest = null, nd = Infinity;
      foes.forEach(function (foe) {
        var d = T.manhattan(unit.x, unit.y, foe.x, foe.y);
        if (foe.cls === 'medic') d -= 2;
        if (d < nd) { nd = d; nearest = foe; }
      });
      goal = nearest || { x: unit.x, y: unit.y };
    }
    var node = advanceTile(state, unit, reach, goal);
    return { node: node, path: T.pathTo(node), target: null, healTarget: null };
  };
})();
