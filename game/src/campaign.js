// campaign.js — the four battles of the Saltbanner march, west to
// east across the salt flats. Each map is ASCII terrain (see board.js
// for the legend) plus deployments and one objective verb: rout,
// seize, defend, or bring down the captain. Terrain is the puzzle:
// a bridge to hold, a shrine to reach, a fort to pry a boss out of.

(function () {
  'use strict';
  var T = window.TACTICS;

  // Your company marches together through the whole campaign.
  T.SQUAD = [
    { cls: 'lancer', name: 'Mira' },
    { cls: 'archer', name: 'Tobin' },
    { cls: 'mage',   name: 'Sef' },
    { cls: 'medic',  name: 'Anka' },
    { cls: 'warden', name: 'Bram' }
  ];

  T.MAPS = [
    {
      id: 'salt-road', name: '1 · Ambush on the Salt Road', verb: 'rout', par: 6,
      objective: 'Rout the road-bandits — defeat every enemy',
      intro: 'Bandits have cut the salt road. Mira\'s company is the only ' +
             'banner between them and the caravans. Pinewood hides an ' +
             'archer; the crags reward whoever climbs first.',
      grid: [
        '....FF....FF..',
        '..F.......F.++',
        '....HH....F...',
        '.RRRRRRRRRRR..',
        '....F.....HH..',
        '..F.....F.....',
        '....WWWBWW.F..',
        '..F..WW.WW....',
        '....F.....F.++',
        '....FF....FF..'
      ],
      deploy: [[1, 3], [1, 4], [2, 5], [1, 5], [2, 3]],
      enemies: [
        { cls: 'raider',   name: 'Pell',  x: 10, y: 3 },
        { cls: 'raider',   name: 'Ost',   x: 11, y: 5 },
        { cls: 'crossbow', name: 'Varga', x: 12, y: 2 },
        { cls: 'brute',    name: 'Hulda', x: 10, y: 6 },
        { cls: 'hexer',    name: 'Nix',   x: 12, y: 7 }
      ]
    },
    {
      id: 'river-shrine', name: '2 · The River Shrine', verb: 'seize', par: 5,
      objective: 'Seize the banner shrine (gold tile) across the river',
      intro: 'The shrine bell still rings east of the river, held by a ' +
             'toll-company. One bridge, watched by crossbows. Cross in ' +
             'force, or bleed on the planks — then plant the banner.',
      grid: [
        '......WW...F..',
        '..F...WW..F.++',
        '....H.WW......',
        '..F...WW..##..',
        '...RRRBBRRRO..',
        '...RRRBBRRR...',
        '..F...WW..##..',
        '....H.WW..F...',
        '..F...WW....++',
        '......WW...F..'
      ],
      deploy: [[1, 4], [1, 3], [2, 5], [1, 5], [2, 4]],
      enemies: [
        { cls: 'raider',   name: 'Dain',  x: 9,  y: 4 },
        { cls: 'crossbow', name: 'Sella', x: 9,  y: 2 },
        { cls: 'crossbow', name: 'Rook',  x: 10, y: 7 },
        { cls: 'brute',    name: 'Marn',  x: 11, y: 5 },
        { cls: 'hexer',    name: 'Ivo',   x: 12, y: 8 },
        { cls: 'raider',   name: 'Tess',  x: 9,  y: 7 }
      ]
    },
    {
      id: 'shrine-watch', name: '3 · Shrine Watch', verb: 'defend', par: 7,
      objective: 'Defend the shrine until Turn 7 — or rout the raiders',
      intro: 'Now the shrine is yours and the raiders want it back. Hold ' +
             'the broken wall, keep Anka behind Bram, and do not let a ' +
             'single raider end a turn standing on the shrine.',
      grid: [
        '....FF....FF..',
        '..+......F....',
        '....##....HH..',
        '..#.....F.....',
        '..#.O...RRRR..',
        '..#.....F.....',
        '....##....F...',
        '..+.....HH....',
        '....F......F..',
        '....FF....FF..'
      ],
      deploy: [[4, 4], [3, 3], [4, 5], [3, 4], [4, 3]],
      enemies: [
        { cls: 'raider',   name: 'Kett',  x: 11, y: 4 },
        { cls: 'raider',   name: 'Bryn',  x: 12, y: 3 },
        { cls: 'crossbow', name: 'Alba',  x: 12, y: 6 },
        { cls: 'brute',    name: 'Gorr',  x: 11, y: 5 },
        { cls: 'hexer',    name: 'Wisp',  x: 13, y: 4 }
      ],
      reinforcements: {
        turn: 3,
        units: [
          { cls: 'raider', name: 'Fen',  x: 13, y: 2 },
          { cls: 'raider', name: 'Slate', x: 13, y: 7 }
        ]
      },
      defendUntil: 7
    },
    {
      id: 'captains-fort', name: '4 · The Captain\'s Fort', verb: 'boss', par: 8,
      objective: 'Defeat Captain Vex in his fort — his company breaks with him',
      intro: 'Vex, who sold the road to the bandits, waits behind fort ' +
             'walls with a full company. Crack the line with ember and ' +
             'arrows, then send Mira through the gap.',
      grid: [
        '....FF....FF..',
        '..F......F.++.',
        '....HH...##...',
        '.RRRRRRR.#++..',
        '....F....#....',
        '..F......#++.F',
        '....WWWBWW....',
        '..F..WW.WW.F..',
        '....F.....F...',
        '....FF....FF..'
      ],
      deploy: [[1, 3], [1, 4], [2, 5], [1, 5], [2, 3]],
      enemies: [
        { cls: 'raider',   name: 'Pell',  x: 8,  y: 3 },
        { cls: 'raider',   name: 'Ost',   x: 8,  y: 5 },
        { cls: 'crossbow', name: 'Varga', x: 10, y: 1 },
        { cls: 'brute',    name: 'Hulda', x: 8,  y: 4 },
        { cls: 'hexer',    name: 'Nix',   x: 10, y: 7 },
        { cls: 'crossbow', name: 'Rook',  x: 11, y: 6 },
        { cls: 'captain',  name: 'Vex',   x: 11, y: 3, boss: true }
      ]
    }
  ];

  // Fresh battle state for map `index`. The RNG is seeded per battle
  // so a replay (or the play-test) walks the same dice.
  T.newBattle = function (index, seed) {
    var map = T.MAPS[index];
    var state = {
      mapIndex: index,
      map: map,
      grid: map.grid.map(function (row) { return row.split(''); }),
      units: [],
      turn: 1,
      phase: 'player', // 'player' | 'enemy' | 'over'
      rng: T.makeRng(seed || (1234 + index * 777)),
      log: [],
      reinforcementsSent: false,
      result: null // 'victory' | 'defeat'
    };
    T.SQUAD.forEach(function (member, i) {
      state.units.push(T.makeUnit({
        cls: member.cls, name: member.name, side: 'player',
        x: map.deploy[i][0], y: map.deploy[i][1]
      }));
    });
    map.enemies.forEach(function (e) {
      state.units.push(T.makeUnit({
        cls: e.cls, name: e.name, side: 'enemy', x: e.x, y: e.y, boss: e.boss
      }));
    });
    return state;
  };

  // Where is the objective tile, if this map has one?
  T.objectiveTile = function (state) {
    for (var y = 0; y < T.ROWS; y++) {
      for (var x = 0; x < T.COLS; x++) {
        if (state.grid[y][x] === 'O') return { x: x, y: y };
      }
    }
    return null;
  };

  // Win / lose check after every action. Returns 'victory', 'defeat'
  // or null. `seized` is set by main.js when a unit plants the banner.
  T.checkEnd = function (state) {
    var players = T.livingUnits(state, 'player');
    var enemies = T.livingUnits(state, 'enemy');
    if (players.length === 0) return 'defeat';
    var verb = state.map.verb;
    if (verb === 'rout' && enemies.length === 0) return 'victory';
    if (verb === 'boss') {
      var bossAlive = enemies.some(function (u) { return u.boss; });
      if (!bossAlive) return 'victory';
    }
    if (verb === 'seize' && state.seized) return 'victory';
    if (verb === 'defend') {
      if (enemies.length === 0) return 'victory';
      if (state.turn >= state.map.defendUntil && state.phase === 'player') return 'victory';
      var shrine = T.objectiveTile(state);
      var holder = shrine && T.unitAt(state, shrine.x, shrine.y);
      if (holder && holder.side === 'enemy' && state.phase === 'enemy-end') return 'defeat';
    }
    return null;
  };

  // Star rating for a won map: par or better, and nobody left behind.
  T.starRating = function (state) {
    var stars = 1;
    if (state.turn <= state.map.par) stars++;
    if (T.livingUnits(state, 'player').length === T.SQUAD.length) stars++;
    return stars;
  };
})();
