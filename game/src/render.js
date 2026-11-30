// Emberfall Isle — all drawing. One canvas, no images: every sprite is drawn
// from simple shapes, so the game needs no asset files at all.
const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW_W;
lightCanvas.height = VIEW_H;

function drawGame(canvas, world, cam) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawTerrain(ctx, world, cam);
  drawDecor(ctx, world, cam);
  drawNodes(ctx, world, cam);
  drawStructures(ctx, world, cam);
  drawWolves(ctx, world, cam);
  drawPlayer(ctx, world, cam);
  drawFloats(ctx, world, cam);
  if (isNight(world)) drawNight(ctx, world, cam);
  drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'dead') drawEndScreen(ctx, world, false);
  if (world.state === 'win') drawEndScreen(ctx, world, true);
  if (world.paused && world.state === 'play') drawPaused(ctx);
  if (world.flash > 0) {
    ctx.fillStyle = 'rgba(200,30,30,' + (world.flash * 0.35).toFixed(3) + ')';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function toScreen(cam, x, y) { return { x: x - cam.x, y: y - cam.y }; }

function drawTerrain(ctx, world, cam) {
  // Water everywhere first, then the island on top.
  const night = isNight(world);
  ctx.fillStyle = night ? '#0d2f57' : '#1d6fb8';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Gentle waves: a few arcs that drift with the day clock.
  ctx.strokeStyle = night ? 'rgba(140,190,235,0.20)' : 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const wy = 90 + i * 88 + Math.sin(world.time * 40 + i * 2.1) * 8;
    const sx = ((i * 317 + world.time * 60) % (VIEW_W + 240)) - 120;
    ctx.beginPath();
    ctx.arc(sx, wy, 46, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  // Sand ring, then grass interior, both as ellipses centred on the island.
  const c = toScreen(cam, ISLAND_CX, ISLAND_CY);
  ctx.fillStyle = night ? '#8a7a52' : '#e8d28a';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, ISLAND_RX, ISLAND_RY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? '#2c5a2a' : '#58a34a';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, ISLAND_RX * 0.84, ISLAND_RY * 0.84, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soft grass patches for texture.
  ctx.fillStyle = night ? '#356b31' : '#67b455';
  for (let i = 0; i < 26; i++) {
    const px = ISLAND_CX + Math.sin(i * 12.9898) * ISLAND_RX * 0.7;
    const py = ISLAND_CY + Math.cos(i * 7.233) * ISLAND_RY * 0.7;
    const s = toScreen(cam, px, py);
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 90 + (i % 5) * 22, 34 + (i % 3) * 12, (i % 7) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDecor(ctx, world, cam) {
  for (const d of world.decor) {
    const s = toScreen(cam, d.x, d.y);
    if (s.x < -30 || s.x > VIEW_W + 30 || s.y < -30 || s.y > VIEW_H + 30) continue;
    if (d.kind === 'flower') {
      ctx.fillStyle = d.hue;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(a) * 4, s.y + Math.sin(a) * 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffdf3e';
      ctx.beginPath(); ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'tuft') {
      ctx.strokeStyle = d.hue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x - 4, s.y); ctx.lineTo(s.x - 5, s.y - 8);
      ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - 10);
      ctx.moveTo(s.x + 4, s.y); ctx.lineTo(s.x + 5, s.y - 8);
      ctx.stroke();
    } else {
      ctx.fillStyle = d.hue;
      ctx.beginPath(); ctx.arc(s.x, s.y, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawNodes(ctx, world, cam) {
  for (const n of world.nodes) {
    const s = toScreen(cam, n.x, n.y);
    if (s.x < -60 || s.x > VIEW_W + 60 || s.y < -60 || s.y > VIEW_H + 60) continue;
    const shakeX = n.shake > 0 ? Math.sin(n.shake * 40) * 3 : 0;
    const sx = s.x + shakeX;
    if (n.kind === 'tree') {
      ctx.fillStyle = '#7a4a21';
      ctx.fillRect(sx - 5, s.y - 6, 10, 26);
      ctx.fillStyle = n.charges > 0 ? '#2f7d32' : '#8a6d3b';
      ctx.beginPath(); ctx.arc(sx, s.y - 26, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx - 14, s.y - 12, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 14, s.y - 12, 16, 0, Math.PI * 2); ctx.fill();
      if (n.charges <= 0) {
        ctx.fillStyle = '#5d4037';
        ctx.beginPath(); ctx.arc(sx, s.y - 8, 9, 0, Math.PI * 2); ctx.fill();
      }
    } else if (n.kind === 'rock') {
      ctx.fillStyle = n.charges > 0 ? '#8d9aa5' : '#6e7a84';
      ctx.beginPath();
      ctx.moveTo(sx - 20, s.y + 10); ctx.lineTo(sx - 12, s.y - 16); ctx.lineTo(sx + 10, s.y - 18);
      ctx.lineTo(sx + 20, s.y + 8); ctx.lineTo(sx + 6, s.y + 14); ctx.lineTo(sx - 12, s.y + 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.moveTo(sx - 12, s.y - 16); ctx.lineTo(sx + 2, s.y - 18); ctx.lineTo(sx - 2, s.y - 2); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = n.charges > 0 ? '#3d8b40' : '#6b8f5e';
      ctx.beginPath(); ctx.arc(sx - 10, s.y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx + 10, s.y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx, s.y - 10, 13, 0, Math.PI * 2); ctx.fill();
      if (n.charges > 0) {
        ctx.fillStyle = '#e33e5f';
        ctx.beginPath(); ctx.arc(sx - 8, s.y - 4, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 9, s.y - 8, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 1, s.y + 4, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (n.charges > 0 && n.charges < n.maxCharges) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(s.x - 14, s.y - 44, 28, 5);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(s.x - 14, s.y - 44, 28 * (n.charges / n.maxCharges), 5);
    }
  }
}

function drawStructures(ctx, world, cam) {
  for (const s of world.structures) {
    const p = toScreen(cam, s.x, s.y);
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#7a7a7a';
      ctx.beginPath(); ctx.arc(p.x, p.y, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(p.x - 16, p.y - 4, 32, 6);
      ctx.fillRect(p.x - 16, p.y + 2, 32, 6);
      if (s.lit) {
        const flick = Math.sin(world.time * 900 + s.x) * 3;
        ctx.fillStyle = '#ff9800';
        ctx.beginPath();
        ctx.moveTo(p.x - 9, p.y - 4);
        ctx.quadraticCurveTo(p.x - 12, p.y - 22 - flick, p.x, p.y - 30 - flick);
        ctx.quadraticCurveTo(p.x + 12, p.y - 22 - flick, p.x + 9, p.y - 4);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath();
        ctx.moveTo(p.x - 5, p.y - 4);
        ctx.quadraticCurveTo(p.x - 6, p.y - 16, p.x, p.y - 20);
        ctx.quadraticCurveTo(p.x + 6, p.y - 16, p.x + 5, p.y - 4);
        ctx.closePath(); ctx.fill();
      }
    } else {
      // Shelter: a little lean-to tent.
      ctx.fillStyle = '#8d6e63';
      ctx.beginPath();
      ctx.moveTo(p.x - 34, p.y + 14); ctx.lineTo(p.x, p.y - 26); ctx.lineTo(p.x + 34, p.y + 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath();
      ctx.moveTo(p.x - 22, p.y + 14); ctx.lineTo(p.x, p.y - 14); ctx.lineTo(p.x + 22, p.y + 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3e2723';
      ctx.beginPath(); ctx.arc(p.x, p.y + 14, 9, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#5d4037';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.x - 34, p.y + 14); ctx.lineTo(p.x, p.y - 26); ctx.lineTo(p.x + 34, p.y + 14); ctx.stroke();
    }
  }
}

function drawWolves(ctx, world, cam) {
  for (const w of world.wolves) {
    const s = toScreen(cam, w.x, w.y);
    if (s.x < -60 || s.x > VIEW_W + 60 || s.y < -60 || s.y > VIEW_H + 60) continue;
    const facing = w.fleeing ? -1 : 1;
    const bob = Math.sin(w.phase * 6) * 2;
    ctx.fillStyle = '#5d5d6e';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + bob, 26, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s.x + 20 * facing, s.y - 8 + bob, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s.x + 14 * facing, s.y - 16 + bob); ctx.lineTo(s.x + 18 * facing, s.y - 26 + bob); ctx.lineTo(s.x + 22 * facing, s.y - 15 + bob);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s.x - 22, s.y - 4 + bob); ctx.lineTo(s.x - 36, s.y - 14 + bob); ctx.lineTo(s.x - 32, s.y + 2 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5252';
    ctx.beginPath(); ctx.arc(s.x + 23 * facing, s.y - 10 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3c3c4a';
    ctx.fillRect(s.x - 16, s.y + 10 + bob, 5, 8);
    ctx.fillRect(s.x + 10, s.y + 10 + bob, 5, 8);
    if (w.hp < 2) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(s.x - 16, s.y - 34, 32, 5);
      ctx.fillStyle = '#ff5252';
      ctx.fillRect(s.x - 16, s.y - 34, 32 * (w.hp / 2), 5);
    }
  }
}

function drawPlayer(ctx, world, cam) {
  const p = world.player;
  const s = toScreen(cam, p.x, p.y);
  const walk = p.moving ? Math.sin(p.walkPhase * 10) * 3 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 16, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#37474f';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(s.x - 5, s.y + 6); ctx.lineTo(s.x - 5 + walk, s.y + 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s.x + 5, s.y + 6); ctx.lineTo(s.x + 5 - walk, s.y + 16); ctx.stroke();
  // Body: teal tunic.
  ctx.fillStyle = '#00897b';
  ctx.beginPath(); ctx.arc(s.x, s.y - 2, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(s.x - 13, s.y - 6, 26, 12);
  // Head + hair + straw hat.
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath(); ctx.arc(s.x, s.y - 20, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath(); ctx.arc(s.x, s.y - 23, 11, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(s.x, s.y - 26, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Torch swing arc.
  if (p.swing > 0) {
    const a0 = p.dir - SWING_ARC / 2 + (1 - p.swing / 0.35) * SWING_ARC;
    ctx.strokeStyle = 'rgba(255,200,60,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(s.x, s.y - 8, SWING_RANGE * 0.75, a0, a0 + 0.9);
    ctx.stroke();
    ctx.fillStyle = '#ffb300';
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a0 + 0.45) * SWING_RANGE * 0.75, s.y - 8 + Math.sin(a0 + 0.45) * SWING_RANGE * 0.75, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Idle torch in hand.
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x + 12, s.y - 4);
    ctx.lineTo(s.x + 18, s.y - 18);
    ctx.stroke();
    ctx.fillStyle = '#ffb300';
    ctx.beginPath(); ctx.arc(s.x + 18, s.y - 20, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Facing tick.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath(); ctx.arc(s.x + Math.cos(p.dir) * 20, s.y - 8 + Math.sin(p.dir) * 20, 2, 0, Math.PI * 2); ctx.fill();
}

function drawFloats(ctx, world, cam) {
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    const s = toScreen(cam, f.x, f.y - (1.4 - f.ttl) * 34);
    ctx.globalAlpha = clamp(f.ttl, 0, 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;
}

function drawNight(ctx, world, cam) {
  const lctx = lightCanvas.getContext('2d');
  const p = dayProgress(world);
  const darkness = 0.18 + 0.5 * Math.sin(p * Math.PI); // deepest mid-night
  lctx.clearRect(0, 0, VIEW_W, VIEW_H);
  lctx.fillStyle = 'rgba(5,8,32,' + darkness.toFixed(3) + ')';
  lctx.fillRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'destination-out';
  function hole(wx, wy, r) {
    const s = toScreen(cam, wx, wy);
    const g = lctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath(); lctx.arc(s.x, s.y, r, 0, Math.PI * 2); lctx.fill();
  }
  hole(world.player.x, world.player.y, 150);
  for (const s of world.structures) if (s.kind === 'campfire' && s.lit) hole(s.x, s.y, CAMPFIRE_LIGHT_RADIUS);
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, w * clamp(frac, 0, 1)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

function drawHud(ctx, world) {
  const p = world.player;
  const night = isNight(world);
  // Top-left panel: day + sun/moon dial.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(14, 12, 250, 64);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Day ' + world.day + ' of ' + WIN_NIGHTS + ' nights', 26, 38);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = night ? '#b3c6ff' : '#ffe082';
  ctx.fillText(night ? 'Night — wolves are out!' : 'Daylight — gather & build', 26, 60);
  // Dial.
  const cx = 238, cy = 44, r = 20;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.stroke();
  const a = Math.PI + dayProgress(world) * Math.PI;
  ctx.fillStyle = night ? '#cfd8dc' : '#ffca28';
  ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 8, 0, Math.PI * 2); ctx.fill();
  // Health + hunger bars, top centre.
  bar(ctx, 300, 16, 240, 20, p.hp / 100, '#e53935', 'HP ' + Math.ceil(p.hp));
  bar(ctx, 300, 44, 240, 20, p.hunger / 100, '#fb8c00', 'Food ' + Math.ceil(p.hunger));
  // Objective, top-right.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W - 314, 12, 300, 64);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Goal: survive ' + WIN_NIGHTS + ' nights', VIEW_W - 302, 36);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#c8e6c9';
  const hasFire = world.structures.some(function (s) { return s.kind === 'campfire'; });
  const hasShelter = world.structures.some(function (s) { return s.kind === 'shelter'; });
  ctx.fillText(!hasFire ? 'Build a campfire before dark  [1]'
    : !hasShelter ? 'Build a shelter to rest in  [2]'
    : 'Rest at your shelter at night  [E]', VIEW_W - 302, 58);
  // Inventory bar, bottom.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(14, VIEW_H - 58, 560, 44);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  const inv = [
    ['Wood  ' + p.inv.wood, '#a1887f'],
    ['Stone  ' + p.inv.stone, '#b0bec5'],
    ['Berry  ' + p.inv.berry + '  (Q to eat)', '#ef5350'],
  ];
  let ix = 30;
  for (const item of inv) {
    ctx.fillStyle = item[1];
    ctx.fillRect(ix, VIEW_H - 46, 16, 16);
    ctx.fillStyle = '#fff';
    ctx.fillText(item[0], ix + 22, VIEW_H - 32);
    ix += 30 + ctx.measureText(item[0]).width + 18;
  }
  // Context prompt, bottom centre.
  const prompt = contextPrompt(world);
  if (prompt) {
    ctx.font = 'bold 16px sans-serif';
    const w = ctx.measureText(prompt).width + 28;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect((VIEW_W - w) / 2, VIEW_H - 96, w, 30);
    ctx.fillStyle = '#ffe082';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, VIEW_W / 2, VIEW_H - 75);
  }
  // Toasts, under the bars.
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  let ty = 96;
  for (const t of world.toasts) {
    ctx.globalAlpha = clamp(t.ttl, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const w = ctx.measureText(t.text).width + 24;
    ctx.fillRect((VIEW_W - w) / 2, ty, w, 26);
    ctx.fillStyle = '#fff';
    ctx.fillText(t.text, VIEW_W / 2, ty + 18);
    ty += 32;
  }
  ctx.globalAlpha = 1;
  // Controls hint, bottom-right.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(VIEW_W - 278, VIEW_H - 58, 264, 44);
  ctx.fillStyle = '#eee';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Move WASD / Arrows   •   E gather', VIEW_W - 268, VIEW_H - 40);
  ctx.fillText('1 fire   2 shelter   Space swing   P pause', VIEW_W - 268, VIEW_H - 24);
}

function contextPrompt(world) {
  if (world.state !== 'play') return '';
  const p = world.player;
  const shelter = nearestStructure(world, 'shelter', p.x, p.y, 80);
  if (shelter && isNight(world)) return 'E — Rest in the shelter until dawn';
  const node = nearestNode(world, p.x, p.y, GATHER_RANGE);
  if (node) {
    if (node.kind === 'tree') return 'E — Chop wood';
    if (node.kind === 'rock') return 'E — Mine stone';
    return 'E — Pick berries';
  }
  if (p.inv.berry > 0 && p.hunger < 55) return 'Q — Eat a berry';
  return '';
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4,8,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb300';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('EMBERFALL ISLE', VIEW_W / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '28px sans-serif';
  ctx.fillText('A tiny survival game — survive ' + WIN_NIGHTS + ' nights', VIEW_W / 2, 292);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#c8e6c9';
  const lines = [
    'Gather wood, stone and berries by day. Build a campfire and a shelter.',
    'At night the wolves come out — keep the fire lit and swing your torch.',
    'Eat berries when you are hungry. Rest in your shelter to reach the dawn.',
    '',
    'Move  WASD / Arrows      Gather / Rest  E      Eat berry  Q',
    'Build campfire  1      Build shelter  2      Swing torch  Space      Pause  P',
  ];
  let y = 350;
  for (const line of lines) { ctx.fillText(line, VIEW_W / 2, y); y += 30; }
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press ENTER or click to begin', VIEW_W / 2, 590);
  ctx.fillStyle = '#90a4ae';
  ctx.font = '14px sans-serif';
  ctx.fillText('Original game — its code, art, sounds and names are our own. Seed 20261130: the same island every run.', VIEW_W / 2, 640);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to keep playing', VIEW_W / 2, VIEW_H / 2 + 28);
}

function drawEndScreen(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(10,40,16,0.78)' : 'rgba(40,8,8,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#a5d6a7' : '#ef9a9a';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText(won ? 'YOU SURVIVED!' : 'THE ISLE CLAIMS YOU', VIEW_W / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '22px sans-serif';
  ctx.fillText(
    won ? 'Three nights under the stars, and dawn still finds you standing.'
        : 'Your strength gave out on day ' + world.day + '. The island keeps its secrets.',
    VIEW_W / 2, 350);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffe082';
  ctx.fillText('Days survived: ' + (world.day - (won ? 1 : 0)) + '    •    Gathered: ' + world.stats.gathered +
    '    •    Built: ' + world.stats.built + '    •    Wolves scared off: ' + world.stats.wolvesScared, VIEW_W / 2, 410);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Press R to play again', VIEW_W / 2, 480);
}
