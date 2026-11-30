// Emberfall Isle — the island, its resources, and the living game state.
// Everything here is built from GAME_SEED, so every run grows the same island.
function islandFactor(x, y) {
  const dx = (x - ISLAND_CX) / ISLAND_RX;
  const dy = (y - ISLAND_CY) / ISLAND_RY;
  return Math.sqrt(dx * dx + dy * dy); // <1 land, 0.82..1 sand, >1 water
}

function makeWorld() {
  const rng = makeRng(GAME_SEED);
  const world = {
    nodes: [],       // {kind:'tree'|'rock'|'bush', x, y, r, charges, maxCharges, shake}
    decor: [],       // {kind:'flower'|'tuft'|'pebble', x, y, hue}
    structures: [],  // {kind:'campfire'|'shelter', x, y, lit}
    wolves: [],      // {x, y, hp, fear, biteCd, phase}
    floats: [],      // {x, y, text, ttl, color}
    toasts: [],      // {text, ttl}
    player: {
      x: ISLAND_CX, y: ISLAND_CY + 40, dir: -Math.PI / 2,
      hp: 100, hunger: 100,
      inv: { wood: 0, stone: 0, berry: 0 },
      swing: 0, swingCd: 0, gatherCd: 0, moving: false, sprinting: false,
    },
    day: 1,
    time: 0.08,      // fraction of the day cycle: 0 = dawn
    spawnTimer: 0,
    wolvesSpawnedTonight: 0,
    stats: { gathered: 0, built: 0, wolvesScared: 0, swings: 0, berriesEaten: 0 },
    state: 'title',  // 'title' | 'play' | 'dead' | 'win'
    paused: false,
    flash: 0,         // red hurt flash, 0..1
    nightAnnounced: false,
    dawnAnnounced: false,
  };

  function scatter(count, minF, maxF, place) {
    let made = 0, guard = 0;
    while (made < count && guard++ < count * 40) {
      const x = rng.range(80, WORLD_W - 80);
      const y = rng.range(80, WORLD_H - 80);
      const f = islandFactor(x, y);
      if (f < minF || f > maxF) continue;
      if (dist(x, y, ISLAND_CX, ISLAND_CY + 40) < 130) continue; // keep spawn clear
      place(x, y);
      made++;
    }
  }

  scatter(46, 0.1, 0.8, function (x, y) {
    world.nodes.push({ kind: 'tree', x: x, y: y, r: 24, charges: 3, maxCharges: 3, shake: 0 });
  });
  scatter(26, 0.1, 0.82, function (x, y) {
    world.nodes.push({ kind: 'rock', x: x, y: y, r: 22, charges: 3, maxCharges: 3, shake: 0 });
  });
  scatter(22, 0.15, 0.8, function (x, y) {
    world.nodes.push({ kind: 'bush', x: x, y: y, r: 20, charges: 3, maxCharges: 3, shake: 0 });
  });
  scatter(48, 0.05, 0.85, function (x, y) {
    world.decor.push({ kind: 'flower', x: x, y: y, hue: rng.pick(['#ff8fb3', '#ffd166', '#c77dff', '#ffffff']) });
  });
  scatter(130, 0.05, 0.85, function (x, y) {
    world.decor.push({ kind: 'tuft', x: x, y: y, hue: '#4d8a3f' });
  });
  scatter(36, 0.8, 1.02, function (x, y) {
    world.decor.push({ kind: 'pebble', x: x, y: y, hue: '#cbb98f' });
  });
  return world;
}

function isNight(world) { return world.time >= DAY_FRACTION; }

function dayProgress(world) {
  // 0..1 across daylight, for the sun dial; night maps to the moon dial.
  if (!isNight(world)) return world.time / DAY_FRACTION;
  return (world.time - DAY_FRACTION) / (1 - DAY_FRACTION);
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x: x, y: y, text: text, ttl: 1.4, color: color || '#ffffff' });
  if (world.floats.length > 24) world.floats.shift();
}

function addToast(world, text) {
  world.toasts.push({ text: text, ttl: 3.2 });
  if (world.toasts.length > 3) world.toasts.shift();
}

function nearestNode(world, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const n of world.nodes) {
    if (n.charges <= 0) continue;
    const d = dist(x, y, n.x, n.y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

function nearestStructure(world, kind, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const s of world.structures) {
    if (kind && s.kind !== kind) continue;
    const d = dist(x, y, s.x, s.y);
    if (d < bestD) { best = s; bestD = d; }
  }
  return best;
}

function countInInventory(player, cost) {
  return player.inv.wood >= cost.wood && player.inv.stone >= cost.stone;
}

function spendInventory(player, cost) {
  player.inv.wood -= cost.wood;
  player.inv.stone -= cost.stone;
}
