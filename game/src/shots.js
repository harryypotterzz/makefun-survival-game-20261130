// Emberfall Isle — screenshot presets. Opening the game with ?shot=1..4 sets a
// fixed, readable scene so each screenshot shows a different part of the game.
// Nothing here is reachable from normal play: it only runs when the URL asks.
function applyShotPreset(world, shot) {
  const p = world.player;
  if (shot === '1') {
    // Day: gathering berries beside a bush, a few supplies already in hand.
    world.time = 0.22;
    world.day = 1;
    p.inv = { wood: 4, stone: 2, berry: 3 };
    p.hp = 96; p.hunger = 82;
    const bush = world.nodes.find(function (n) { return n.kind === 'bush'; });
    if (bush) { p.x = bush.x - 52; p.y = bush.y + 18; p.dir = angleTo(p.x, p.y, bush.x, bush.y); }
    addToast(world, 'Day 1 — gather wood, stone and berries');
  } else if (shot === '2') {
    // Night: campfire lit, a wolf circling just outside the firelight.
    world.time = 0.78;
    world.day = 1;
    p.inv = { wood: 2, stone: 1, berry: 4 };
    p.hp = 88; p.hunger = 61;
    const fire = { kind: 'campfire', x: p.x + 90, y: p.y - 30, lit: true };
    world.structures.push(fire);
    world.wolves.push({ x: fire.x + 210, y: fire.y + 60, hp: 2, fear: 0, biteCd: 0, phase: 1.2, fleeing: false });
    p.dir = angleTo(p.x, p.y, fire.x + 210, fire.y + 60);
    addToast(world, 'Night falls — the fire keeps the wolf back');
  } else if (shot === '3') {
    // Dusk: campfire and shelter both built, pack full, day two.
    world.time = 0.52;
    world.day = 2;
    p.inv = { wood: 6, stone: 4, berry: 5 };
    p.hp = 100; p.hunger = 74;
    world.structures.push({ kind: 'campfire', x: p.x + 100, y: p.y - 40, lit: true });
    world.structures.push({ kind: 'shelter', x: p.x - 110, y: p.y - 60, lit: false });
    p.dir = -Math.PI / 2;
    addToast(world, 'Camp ready — rest in the shelter when night comes');
  } else if (shot === '4') {
    // Night: two wolves closing in, torch swinging, health low — the threat shot.
    // Wolves start far enough out (and with a long bite cooldown) that they are
    // still visibly approaching, not standing on the player, when the shot lands.
    world.time = 0.85;
    world.day = 2;
    p.inv = { wood: 1, stone: 0, berry: 2 };
    p.hp = 54; p.hunger = 38;
    p.swing = 0.3;
    p.swingHold = true; // freeze the torch mid-swing for the screenshot
    world.wolves.push({ x: p.x + 190, y: p.y - 110, hp: 1, fear: 0, biteCd: 5, phase: 0.4, fleeing: false });
    world.wolves.push({ x: p.x - 210, y: p.y + 120, hp: 2, fear: 0, biteCd: 5, phase: 2.6, fleeing: false });
    p.dir = angleTo(p.x, p.y, p.x + 190, p.y - 110);
    addToast(world, 'Wolves! Swing your torch with Space');
  }
}
