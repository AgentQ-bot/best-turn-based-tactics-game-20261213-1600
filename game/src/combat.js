// combat.js — the forecast the player reads before committing, and
// the resolution that follows it. One function prices a strike; the
// sidebar, the enemy AI and the actual dice all read the same numbers,
// so a miss always has a visible reason (cover, high ground, speed).

(function () {
  'use strict';
  var T = window.TACTICS;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  // The Warden's Bulwark: is a friendly warden beside this defender?
  function bulwarkBonus(state, defender) {
    var ns = T.neighbours(defender.x, defender.y);
    for (var i = 0; i < ns.length; i++) {
      var u = T.unitAt(state, ns[i].x, ns[i].y);
      if (u && u.side === defender.side && u.cls === 'warden' && u !== defender) return 2;
    }
    return 0;
  }

  // Price one strike from `attacker` (standing at ax,ay after its move)
  // against `defender`. Returns damage / hit% / crit% and the reasons.
  T.forecastStrike = function (state, attacker, ax, ay, defender) {
    var w = attacker.weapon;
    var ground = T.terrainAt(state, defender.x, defender.y);
    var perch = T.terrainAt(state, ax, ay);
    var soak = (w.magic ? defender.res : defender.def) + (ground ? ground.def : 0);
    var damage = attacker.atk + w.might - soak - bulwarkBonus(state, defender);
    var notes = [];
    if (attacker.cls === 'lancer' && attacker.movedTiles >= 3) {
      damage += 3; notes.push('charge +3');
    }
    if (ground && ground.avoid > 0) notes.push(ground.name.toLowerCase() + ' cover');
    if (perch && perch.hit > 0) notes.push('high ground +' + perch.hit + ' hit');
    if (bulwarkBonus(state, defender) > 0) notes.push('bulwark −2');
    var avoid = defender.spd * 2 + (ground ? ground.avoid : 0);
    var hit = clamp(w.hit + (attacker.spd - defender.spd) * 2 +
                    (perch ? perch.hit : 0) - avoid + 6, 5, 100);
    var crit = clamp(w.crit + Math.floor((attacker.spd - defender.spd) / 2), 0, 60);
    return {
      damage: Math.max(0, damage), hit: hit, crit: crit,
      kills: Math.max(0, damage) >= defender.hp, notes: notes
    };
  };

  // Full exchange forecast: the attack, plus the defender's counter if
  // its weapon can reach back from where it stands.
  T.forecastCombat = function (state, attacker, ax, ay, defender) {
    var strike = T.forecastStrike(state, attacker, ax, ay, defender);
    var counter = null;
    if (!defender.weapon.heal &&
        T.canHitFrom(state, defender, defender.x, defender.y,
                     { x: ax, y: ay })) {
      counter = T.forecastStrike(state, defender, defender.x, defender.y,
        { x: ax, y: ay, def: attacker.def, res: attacker.res, spd: attacker.spd,
          hp: attacker.hp, side: attacker.side, cls: attacker.cls });
    }
    // Speed advantage earns a follow-up strike (classic doubling).
    var doubles = attacker.spd >= defender.spd + 4;
    var counterDoubles = !!counter && defender.spd >= attacker.spd + 4;
    return { strike: strike, counter: counter, doubles: doubles, counterDoubles: counterDoubles };
  };

  // Roll one strike. Mutates hp, returns an event the UI can narrate:
  // {hit, crit, damage, killed, why} — why explains every miss.
  T.resolveStrike = function (state, attacker, defender) {
    var f = T.forecastStrike(state, attacker, attacker.x, attacker.y, defender);
    var roll = state.rng() * 100;
    if (roll >= f.hit) {
      return { hit: false, crit: false, damage: 0, killed: false,
               why: 'rolled ' + Math.floor(roll) + ' vs ' + f.hit + '% hit' +
                    (f.notes.length ? ' (' + f.notes.join(', ') + ')' : '') };
    }
    var crit = state.rng() * 100 < f.crit;
    var damage = crit ? f.damage * 3 : f.damage;
    defender.hp = Math.max(0, defender.hp - damage);
    defender.flash = 1;
    return { hit: true, crit: crit, damage: damage, killed: defender.hp <= 0, why: '' };
  };

  // Ember splash: the mage's fire singes enemies beside the target.
  T.applySplash = function (state, attacker, target) {
    var splashed = [];
    if (attacker.cls !== 'mage') return splashed;
    T.neighbours(target.x, target.y).forEach(function (n) {
      var u = T.unitAt(state, n.x, n.y);
      if (u && u.side !== attacker.side && u !== target) {
        u.hp = Math.max(0, u.hp - 2);
        u.flash = 1;
        splashed.push(u);
      }
    });
    return splashed;
  };

  // Expected value of an attack, for the AI (and the auto-player test):
  // damage weighted by hit chance, a fat bonus for a likely kill, and
  // a penalty for eating a counter.
  T.expectedValue = function (state, attacker, ax, ay, defender) {
    var f = T.forecastCombat(state, attacker, ax, ay, defender);
    var ev = f.strike.damage * f.strike.hit / 100;
    if (f.doubles) ev *= 1.7;
    if (f.strike.kills) ev += 14 * f.strike.hit / 100;
    ev += Math.min(defender.maxHp - defender.hp, 8) * 0.15; // finish the wounded
    if (defender.cls === 'medic') ev += 3;                    // kill the healer first
    if (f.counter && !f.strike.kills) {
      ev -= f.counter.damage * f.counter.hit / 100 * 0.8;
    }
    return ev;
  };
})();
