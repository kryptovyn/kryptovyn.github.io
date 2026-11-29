// Mochi Baseball: 과제 (achievements) and the two leaderboards. What each goal counts, its target and its coin reward live here;
// game.js counts (save.st), draws the screens and pays. Names and lines are in text.js (g_<id> / gd_<id>).
// st keys: hits · hr · ks (my strikeouts as pitcher) · wins · shutout · mercy · walkoff · slam · kside · cycle (single + double +
// triple + homer by my team in one match) · longHr (longest homer, on-screen metres) · goldMedals (drill gold medals).
// Worked out from the save (old saves get them too): drills (save.drills), stars (all teams), lg1..lg3 (beat the league's last team).
export const GOALS = [
  { id: 'first_hit', st: 'hits', n: 1, c: 10 },
  { id: 'first_win', st: 'wins', n: 1, c: 15 },
  { id: 'first_hr', st: 'hr', n: 1, c: 20 },
  { id: 'k10', st: 'ks', n: 10, c: 20 },
  { id: 'drill10', st: 'drills', n: 10, c: 20 },
  { id: 'hits30', st: 'hits', n: 30, c: 30 },
  { id: 'kside', st: 'kside', n: 1, c: 30 },
  { id: 'shutout', st: 'shutout', n: 1, c: 30 },
  { id: 'mercy', st: 'mercy', n: 1, c: 30 },
  { id: 'gold3', st: 'goldMedals', n: 3, c: 30 },
  { id: 'lg1', st: 'lg1', n: 1, c: 40 },
  { id: 'walkoff', st: 'walkoff', n: 1, c: 40 },
  { id: 'slam', st: 'slam', n: 1, c: 40 },
  { id: 'moonshot', st: 'longHr', n: 140, c: 40 }, // homers land 112 · 122 · 136 m (p10 · p50 · p80, BALANCE.md '과제')
  { id: 'k50', st: 'ks', n: 50, c: 40 },
  { id: 'hr10', st: 'hr', n: 10, c: 40 },
  { id: 'cycle', st: 'cycle', n: 1, c: 50 },
  { id: 'lg2', st: 'lg2', n: 1, c: 60 },
  { id: 'lg3', st: 'lg3', n: 1, c: 100 },
  { id: 'stars36', st: 'stars', n: 36, c: 100 },
]
export const ST0 = { hits: 0, hr: 0, ks: 0, wins: 0, shutout: 0, mercy: 0, walkoff: 0, slam: 0, kside: 0, cycle: 0, longHr: 0, goldMedals: 0 }

// Playgama leaderboards (the ids the console must have): total stars (0..36) and the longest homer in on-screen metres.
export const BOARDS = [{ id: 'total_stars', key: 'rk_stars', unit: '' }, { id: 'longest_homer', key: 'rk_hr', unit: ' m' }, { id: 'longest_toss', key: 'rk_toss', unit: ' m' }]
// with no portal board (plain web, a portal without leaderboards, an error) the board shows these kids and my own best
export const LOCAL_BOARD = { total_stars: [34, 31, 28, 25, 22, 19, 16, 12, 8, 5], longest_homer: [171, 163, 157, 151, 147, 143, 139, 134, 129, 124], longest_toss: [97, 93, 90, 86, 83, 80, 76, 72, 68, 63] }
