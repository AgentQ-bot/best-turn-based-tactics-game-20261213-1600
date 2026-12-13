// units.js — the two rosters: your Saltbanner squad and the enemy
// companies they face. Class stats, weapons, ranges and the signature
// ability each class brings to a combined-arms plan live here only.

(function () {
  'use strict';
  var T = window.TACTICS;

  // weapon: might = base damage, range = [min, max] in tiles,
  // magic weapons test against resistance instead of defence.
  T.CLASSES = {
    lancer: {
      title: 'Lancer', glyph: 'L', color: '#3f7fd8', plume: '#ffd970',
      hp: 28, atk: 8, def: 5, res: 2, spd: 7, move: 6,
      weapon: { name: 'Salt lance', might: 7, hit: 88, crit: 8, range: [1, 1] },
      ability: 'Charge: +3 damage after moving 3+ tiles this turn.'
    },
    archer: {
      title: 'Archer', glyph: 'A', color: '#4da65a', plume: '#e8e2d0',
      hp: 22, atk: 7, def: 3, res: 3, spd: 9, move: 5,
      weapon: { name: 'Yew longbow', might: 6, hit: 92, crit: 12, range: [2, 3] },
      ability: 'Deadeye: range 2–3, +1 range from high ground. Cannot counter up close.'
    },
    mage: {
      title: 'Pyre Mage', glyph: 'M', color: '#8a5fd8', plume: '#ff9a5c',
      hp: 20, atk: 9, def: 2, res: 6, spd: 6, move: 5,
      weapon: { name: 'Ember tome', might: 7, hit: 86, crit: 6, range: [1, 2], magic: true },
      ability: 'Ember splash: hits test resistance; 2 splash damage to enemies beside the target.'
    },
    medic: {
      title: 'Medic', glyph: '✚', color: '#e8e2d0', plume: '#d84a4a',
      hp: 21, atk: 3, def: 3, res: 7, spd: 8, move: 5,
      weapon: { name: 'Mending staff', might: 0, hit: 100, crit: 0, range: [1, 1], heal: 12 },
      ability: 'Mend: restore 12 HP to an adjacent ally instead of attacking.'
    },
    warden: {
      title: 'Warden', glyph: 'W', color: '#c98a2c', plume: '#3f7fd8',
      hp: 34, atk: 7, def: 9, res: 4, spd: 4, move: 4,
      weapon: { name: 'Tower maul', might: 8, hit: 84, crit: 4, range: [1, 1] },
      ability: 'Bulwark: adjacent allies take 2 less damage from every hit.'
    },
    raider: {
      title: 'Raider', glyph: 'R', color: '#b03a3a', plume: '#2b2b2b',
      hp: 22, atk: 7, def: 4, res: 2, spd: 8, move: 6,
      weapon: { name: 'Hooked axe', might: 6, hit: 85, crit: 10, range: [1, 1] },
      ability: 'Fast and reckless; loves an exposed medic.'
    },
    crossbow: {
      title: 'Crossbowman', glyph: 'X', color: '#9a4a5a', plume: '#2b2b2b',
      hp: 18, atk: 7, def: 3, res: 3, spd: 5, move: 5,
      weapon: { name: 'Crank crossbow', might: 6, hit: 90, crit: 8, range: [2, 2] },
      ability: 'Shoots over your front line at exactly 2 tiles.'
    },
    brute: {
      title: 'Brute', glyph: 'B', color: '#7c3a2c', plume: '#ffd970',
      hp: 36, atk: 10, def: 6, res: 1, spd: 3, move: 4,
      weapon: { name: 'Gate beam', might: 8, hit: 78, crit: 5, range: [1, 1] },
      ability: 'Slow wall of meat. Magic melts him; lances bounce off.'
    },
    hexer: {
      title: 'Hexer', glyph: 'H', color: '#5a3a7c', plume: '#8fe388',
      hp: 17, atk: 8, def: 2, res: 6, spd: 7, move: 5,
      weapon: { name: 'Gloom hex', might: 5, hit: 88, crit: 6, range: [1, 2], magic: true },
      ability: 'Hexes test resistance — keep the Warden away from her.'
    },
    captain: {
      title: 'Captain', glyph: 'C', color: '#8c1f2f', plume: '#ffd970',
      hp: 34, atk: 10, def: 8, res: 5, spd: 8, move: 6,
      weapon: { name: 'Oathblade', might: 8, hit: 92, crit: 14, range: [1, 1] },
      ability: 'Boss of the marches. Rout him and his company breaks.'
    }
  };

  var nextId = 1;

  // Build one unit instance from a class id and a deployment entry.
  T.makeUnit = function (spec) {
    var c = T.CLASSES[spec.cls];
    return {
      id: nextId++,
      cls: spec.cls,
      name: spec.name,
      side: spec.side, // 'player' | 'enemy'
      x: spec.x, y: spec.y,
      px: spec.x, py: spec.y, // pixel-space position for animation (in tiles)
      hp: c.hp, maxHp: c.hp,
      atk: c.atk, def: c.def, res: c.res, spd: c.spd, move: c.move,
      weapon: c.weapon,
      acted: false,       // has finished its turn
      movedTiles: 0,      // tiles travelled this turn (Lancer charge)
      boss: !!spec.boss,
      flash: 0            // hit-flash timer for the renderer
    };
  };

  T.classOf = function (unit) { return T.CLASSES[unit.cls]; };

  // Effective weapon reach, honouring the Archer's high-ground bonus.
  T.weaponRange = function (state, unit, fromX, fromY) {
    var r = unit.weapon.range;
    var max = r[1];
    if (unit.cls === 'archer') {
      var t = T.terrainAt(state, fromX, fromY);
      if (t && t.hit > 0) max += 1;
    }
    return [r[0], max];
  };

  T.canHitFrom = function (state, unit, fromX, fromY, target) {
    var d = T.manhattan(fromX, fromY, target.x, target.y);
    var r = T.weaponRange(state, unit, fromX, fromY);
    return d >= r[0] && d <= r[1];
  };
})();
