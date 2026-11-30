// Emberfall Isle — the game loop and the rules: hunger, gathering, building,
// wolves, rest, and winning or losing. Time is driven by frame ticks, never by
// the wall clock, so a run is deterministic for a given seed and input.
let world = null;
let cam = { x: 0, y: 0 };
let lastTs = 0;
let shotApplied = false;

function computeCamera() {
  cam.x = clamp(world.player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  cam.y = clamp(world.player.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
}

function startGame() {
  world = makeWorld();
  inputInit();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    world.state = 'play';
    applyShotPreset(world, shot);
    shotApplied = true;
  }
  computeCamera();
  window.__survivalReady = true;
  requestAnimationFrame(frame);
}

function frame(ts) {
  const dt = clamp((ts - lastTs) / 1000 || 0.016, 0, 0.05);
  lastTs = ts;
  update(dt);
  const canvas = document.getElementById('game');
  drawGame(canvas, world, cam);
  endFrameInput();
  requestAnimationFrame(frame);
}

function update(dt) {
  const p = world.player;
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
  for (const f of world.floats) f.ttl -= dt;
  world.floats = world.floats.filter(function (f) { return f.ttl > 0; });
  for (const t of world.toasts) t.ttl -= dt;
  world.toasts = world.toasts.filter(function (t) { return t.ttl > 0; });
  for (const n of world.nodes) if (n.shake > 0) n.shake = Math.max(0, n.shake - dt);

  if (world.state === 'title') {
    if (keyHit('Enter', ' ')) { world.state = 'play'; audioEnsure(); }
    return;
  }
  if (world.state === 'dead' || world.state === 'win') {
    if (keyHit('r', 'R', 'Enter')) {
      const keepSeed = world;
      world = makeWorld();
      world.state = 'play';
      void keepSeed;
    }
    return;
  }
  if (keyHit('p', 'P')) { world.paused = !world.paused; return; }
  if (world.paused) return;

  // --- movement ---
  let mx = 0, my = 0;
  if (keyHeld('a', 'ArrowLeft')) mx -= 1;
  if (keyHeld('d', 'ArrowRight')) mx += 1;
  if (keyHeld('w', 'ArrowUp')) my -= 1;
  if (keyHeld('s', 'ArrowDown')) my += 1;
  p.moving = mx !== 0 || my !== 0;
  p.sprinting = p.moving && keyHeld('Shift');
  if (p.moving) {
    const len = Math.sqrt(mx * mx + my * my);
    const speed = PLAYER_SPEED * (p.sprinting ? SPRINT_MULT : 1);
    p.x += (mx / len) * speed * dt;
    p.y += (my / len) * speed * dt;
    p.dir = Math.atan2(my, mx);
    p.walkPhase = (p.walkPhase || 0) + dt;
  }
  // Stay on the island, out of the water, and out of solid nodes.
  const f = islandFactor(p.x, p.y);
  if (f > 0.99) {
    p.x = ISLAND_CX + (p.x - ISLAND_CX) * (0.99 / f);
    p.y = ISLAND_CY + (p.y - ISLAND_CY) * (0.99 / f);
  }
  p.x = clamp(p.x, 40, WORLD_W - 40);
  p.y = clamp(p.y, 40, WORLD_H - 40);
  for (const n of world.nodes) {
    if (n.charges <= 0 && n.kind !== 'tree') continue;
    const d = dist(p.x, p.y, n.x, n.y);
    const min = n.r * 0.7 + PLAYER_RADIUS;
    if (d < min && d > 0.01) {
      p.x = n.x + ((p.x - n.x) / d) * min;
      p.y = n.y + ((p.y - n.y) / d) * min;
    }
  }

  // --- clock, hunger, health ---
  const wasNight = isNight(world);
  world.time += dt / DAY_SECONDS;
  if (world.time >= 1) {
    world.time -= 1;
    world.day += 1;
    for (const n of world.nodes) n.charges = n.maxCharges; // the island regrows
    world.wolves = [];
    world.wolvesSpawnedTonight = 0;
    if (world.day > WIN_NIGHTS) { winGame(); return; }
    addToast(world, 'Dawn of day ' + world.day + ' — the island regrows');
    sfxDawn();
  }
  const night = isNight(world);
  if (night && !wasNight) {
    addToast(world, 'Night falls — wolves are out!');
    sfxHowl();
    world.nightAnnounced = true;
  }
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN_PER_SEC * dt * (p.sprinting ? 1.5 : 1));
  if (p.hunger <= 0) p.hp -= STARVE_DAMAGE_PER_SEC * dt;
  const nearFire = nearestStructure(world, 'campfire', p.x, p.y, 170);
  if (nearFire && nearFire.lit) p.hp = Math.min(100, p.hp + CAMPFIRE_REGEN_PER_SEC * dt);
  if (p.hp <= 0) { loseGame(); return; }

  // --- gather / eat / build / rest ---
  p.gatherCd = Math.max(0, p.gatherCd - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  if (p.swing > 0 && !p.swingHold) p.swing = Math.max(0, p.swing - dt);
  if (keyHit('e', 'E')) tryInteract();
  if (keyHit('q', 'Q')) tryEat();
  if (keyHit('1')) tryBuild('campfire', COST_CAMPFIRE);
  if (keyHit('2')) tryBuild('shelter', COST_SHELTER);
  if (keyHit(' ') && p.swingCd <= 0) swingTorch();

  // --- wolves ---
  if (night) spawnWolves(dt);
  updateWolves(dt);
  computeCamera();
}

function tryInteract() {
  const p = world.player;
  const shelter = nearestStructure(world, 'shelter', p.x, p.y, 80);
  if (shelter && isNight(world)) {
    world.time = 0;
    world.day += 1;
    for (const n of world.nodes) n.charges = n.maxCharges;
    world.wolves = [];
    world.wolvesSpawnedTonight = 0;
    p.hp = Math.min(100, p.hp + REST_HEAL);
    p.hunger = Math.max(0, p.hunger - REST_HUNGER_COST);
    addToast(world, 'You rest until dawn, warm and safe.');
    sfxDawn();
    if (world.day > WIN_NIGHTS) { winGame(); }
    return;
  }
  if (p.gatherCd > 0) return;
  const node = nearestNode(world, p.x, p.y, GATHER_RANGE);
  if (!node) return;
  p.gatherCd = GATHER_COOLDOWN;
  node.charges -= 1;
  node.shake = 0.4;
  const p2 = world.player;
  if (node.kind === 'tree') { p2.inv.wood += 2; addFloat(world, node.x, node.y - 30, '+2 Wood', '#d7ccc8'); }
  if (node.kind === 'rock') { p2.inv.stone += 1; addFloat(world, node.x, node.y - 30, '+1 Stone', '#eceff1'); }
  if (node.kind === 'bush') { p2.inv.berry += 2; addFloat(world, node.x, node.y - 30, '+2 Berry', '#ef9a9a'); }
  world.stats.gathered += 1;
  if (node.charges <= 0) addToast(world, node.kind === 'tree' ? 'That tree is spent — it regrows at dawn' : node.kind === 'rock' ? 'That rock is mined out' : 'That bush is picked clean');
  if (node.kind === 'tree') sfxChop(); else sfxPickup();
}

function tryEat() {
  const p = world.player;
  if (p.inv.berry <= 0) { addToast(world, 'No berries — pick some from a bush'); return; }
  if (p.hunger >= 100 && p.hp >= 100) { addToast(world, 'You are already full and healthy'); return; }
  p.inv.berry -= 1;
  p.hunger = Math.min(100, p.hunger + BERRY_FOOD);
  p.hp = Math.min(100, p.hp + BERRY_HEAL);
  world.stats.berriesEaten += 1;
  addFloat(world, p.x, p.y - 34, '+' + BERRY_FOOD + ' Food', '#ffcc80');
  sfxEat();
}

function tryBuild(kind, cost) {
  const p = world.player;
  if (!countInInventory(p, cost)) {
    addToast(world, 'Need ' + cost.wood + ' wood and ' + cost.stone + ' stone to build a ' + kind);
    return;
  }
  const bx = p.x + Math.cos(p.dir) * 56;
  const by = p.y + Math.sin(p.dir) * 56;
  if (islandFactor(bx, by) > 0.9) { addToast(world, 'Too close to the water to build here'); return; }
  if (nearestStructure(world, null, bx, by, 90)) { addToast(world, 'Too close to another building'); return; }
  spendInventory(p, cost);
  world.structures.push({ kind: kind, x: bx, y: by, lit: kind === 'campfire' });
  world.stats.built += 1;
  addToast(world, kind === 'campfire' ? 'Campfire built — its light keeps wolves back' : 'Shelter built — rest here at night with E');
  addFloat(world, bx, by - 30, kind === 'campfire' ? 'Campfire!' : 'Shelter!', '#ffe082');
  sfxBuild();
}

function swingTorch() {
  const p = world.player;
  p.swing = 0.35;
  p.swingCd = SWING_COOLDOWN;
  world.stats.swings += 1;
  sfxSwing();
  for (const w of world.wolves) {
    const d = dist(p.x, p.y, w.x, w.y);
    if (d > SWING_RANGE) continue;
    if (angleDiff(angleTo(p.x, p.y, w.x, w.y), p.dir) > SWING_ARC) continue;
    w.hp -= 1;
    w.fear = 2.5;
    addFloat(world, w.x, w.y - 24, 'Hit!', '#ffe082');
    if (w.hp <= 0) {
      w.fleeing = true;
      world.stats.wolvesScared += 1;
      addToast(world, 'The wolf yelps and flees!');
    }
  }
}

function spawnWolves(dt) {
  const want = Math.min(1 + Math.floor(world.day / 2), 3);
  world.spawnTimer -= dt;
  if (world.wolvesSpawnedTonight >= want || world.spawnTimer > 0) return;
  world.spawnTimer = 6;
  world.wolvesSpawnedTonight += 1;
  const rng = makeRng(GAME_SEED + world.day * 101 + world.wolvesSpawnedTonight * 17);
  const p = world.player;
  let x = 0, y = 0, guard = 0;
  do {
    const a = rng.range(0, Math.PI * 2);
    const r = rng.range(420, 560);
    x = clamp(p.x + Math.cos(a) * r, 90, WORLD_W - 90);
    y = clamp(p.y + Math.sin(a) * r, 90, WORLD_H - 90);
    guard++;
  } while (guard < 20 && islandFactor(x, y) > 0.9);
  world.wolves.push({ x: x, y: y, hp: 2, fear: 0, biteCd: 0, phase: rng.range(0, 6), fleeing: false });
  addToast(world, 'A wolf slips out of the dark…');
}

function updateWolves(dt) {
  const p = world.player;
  for (const w of world.wolves) {
    w.phase += dt;
    w.biteCd = Math.max(0, w.biteCd - dt);
    if (w.fear > 0) w.fear -= dt;
    const d = dist(w.x, w.y, p.x, p.y);
    const fire = nearestStructure(world, 'campfire', w.x, w.y, CAMPFIRE_WOLF_KEEPOUT);
    let dirx = 0, diry = 0;
    if (w.fleeing || w.fear > 0) {
      dirx = w.x - p.x; diry = w.y - p.y;
    } else if (fire) {
      // Circle the firelight, unwilling to step inside it.
      const a = angleTo(fire.x, fire.y, w.x, w.y) + dt * 0.5;
      const tx = fire.x + Math.cos(a) * (CAMPFIRE_WOLF_KEEPOUT + 20);
      const ty = fire.y + Math.sin(a) * (CAMPFIRE_WOLF_KEEPOUT + 20);
      dirx = tx - w.x; diry = ty - w.y;
    } else {
      dirx = p.x - w.x; diry = p.y - w.y;
    }
    const len = Math.sqrt(dirx * dirx + diry * diry) || 1;
    const speed = (w.fleeing || w.fear > 0) ? WOLF_SPEED * 1.5 : WOLF_SPEED;
    w.x += (dirx / len) * speed * dt;
    w.y += (diry / len) * speed * dt;
    if (!w.fleeing && w.fear <= 0 && !fire && d < 30 && w.biteCd <= 0) {
      w.biteCd = 1.0;
      p.hp -= WOLF_BITE;
      world.flash = 1;
      addFloat(world, p.x, p.y - 34, '-' + WOLF_BITE + ' HP', '#ef5350');
      sfxHurt();
      if (p.hp <= 0) { loseGame(); return; }
    }
  }
  world.wolves = world.wolves.filter(function (w) {
    if (w.fleeing && dist(w.x, w.y, p.x, p.y) > 700) return false;
    return islandFactor(w.x, w.y) <= 1.05;
  });
}

function winGame() {
  world.state = 'win';
  sfxWin();
}

function loseGame() {
  world.state = 'dead';
  world.player.hp = 0;
  sfxLose();
}

window.addEventListener('error', function (e) {
  document.title = 'GAME ERROR: ' + e.message;
  const el = document.getElementById('err');
  if (el) { el.style.display = 'block'; el.textContent = 'GAME ERROR: ' + e.message; }
});

document.addEventListener('click', function () {
  if (world && world.state === 'title') { world.state = 'play'; audioEnsure(); }
});

startGame();
