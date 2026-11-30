// render.js — everything drawn that is not an entity: space, HUD, screens.
// One job: the backdrop, the score/lives/wave HUD, and the title/game-over screens.

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 800;

/** Build the fixed starfield once: three depth layers of twinkling stars. */
export function makeStarfield(count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * STAGE_WIDTH,
      y: Math.random() * STAGE_HEIGHT,
      size: 0.6 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.8,
      tint: Math.random() < 0.12 ? '#ffd23e' : '#cdd8ff',
    });
  }
  return stars;
}

/** Deep-space gradient, a far planet, and the twinkling starfield. */
export function drawBackground(ctx, stars, now) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
  sky.addColorStop(0, '#070b1e');
  sky.addColorStop(0.55, '#0d1533');
  sky.addColorStop(1, '#1a0f2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // A ringed planet hanging on the right edge, clear of the wave HUD.
  ctx.save();
  ctx.translate(1150, 230);
  const planet = ctx.createRadialGradient(-18, -14, 6, 0, 0, 62);
  planet.addColorStop(0, '#8a7fd8');
  planet.addColorStop(1, '#3a2f6e');
  ctx.fillStyle = planet;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 62, 0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 6, 86, 18, -0.32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Twinkling stars.
  for (const star of stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(now * star.speed + star.phase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = star.tint;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // The salvage yard floor: a dim strip the shards fall past.
  const floor = ctx.createLinearGradient(0, STAGE_HEIGHT - 46, 0, STAGE_HEIGHT);
  floor.addColorStop(0, 'rgba(43, 58, 107, 0)');
  floor.addColorStop(1, 'rgba(43, 58, 107, 0.55)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, STAGE_HEIGHT - 46, STAGE_WIDTH, 46);
  ctx.fillStyle = '#2b3a6b';
  ctx.fillRect(0, STAGE_HEIGHT - 3, STAGE_WIDTH, 3);
}

/** Small ship icon used for the lives counter. */
export function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3f6fd8';
  ctx.beginPath();
  ctx.moveTo(-22, 6);
  ctx.lineTo(-16, -6);
  ctx.lineTo(16, -6);
  ctx.lineTo(22, 6);
  ctx.lineTo(0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(-14, -1, 28, 2);
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.arc(0, -6, 4, Math.PI, 0);
  ctx.fill();
  ctx.restore();
}

/**
 * The HUD: score across the top, lives in the top-left corner, wave in the
 * top-right corner, and the combo meter under the score when one is running.
 */
export function drawHud(ctx, state) {
  ctx.textBaseline = 'alphabetic';

  // Lives, top-left: one little ship per life left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#8fa0d8';
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < state.lives; i++) {
    drawShipIcon(ctx, 52 + i * 56, 52, 1);
  }
  // Spent lives show as dim outlines so the player sees what was lost.
  for (let i = state.lives; i < state.maxLives; i++) {
    ctx.globalAlpha = 0.25;
    drawShipIcon(ctx, 52 + i * 56, 52, 1);
    ctx.globalAlpha = 1;
  }

  // Score, top centre, big and gold.
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(String(state.score).padStart(6, '0'), STAGE_WIDTH / 2, 56);
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#8fa0d8';
  ctx.fillText('SCORE', STAGE_WIDTH / 2, 78);

  // Combo meter under the score.
  if (state.combo > 1) {
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ff9a2a';
    ctx.fillText(`COMBO x${state.combo}`, STAGE_WIDTH / 2, 106);
    const width = 120;
    const ratio = Math.min(1, state.combo / 8);
    ctx.fillStyle = '#1b2f66';
    ctx.fillRect(STAGE_WIDTH / 2 - width / 2, 114, width, 6);
    ctx.fillStyle = '#ff9a2a';
    ctx.fillRect(STAGE_WIDTH / 2 - width / 2, 114, width * ratio, 6);
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#8fa0d8';
  ctx.fillText('WAVE', STAGE_WIDTH - 24, 30);
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#e8ecff';
  ctx.fillText(String(state.wave), STAGE_WIDTH - 24, 64);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#8fa0d8';
  ctx.fillText(`${state.shardsCaught} shards salvaged`, STAGE_WIDTH - 24, 86);
}

/** A big centre banner (wave changes, death reasons) that fades on its own. */
export function drawBanner(ctx, banner, now) {
  if (!banner) return;
  const age = now - banner.bornAt;
  if (age > banner.seconds) return;
  const alpha = age < 0.25 ? age / 0.25 : age > banner.seconds - 0.4 ? (banner.seconds - age) / 0.4 : 1;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px "Trebuchet MS", sans-serif';
  ctx.fillStyle = banner.color;
  ctx.shadowColor = banner.color;
  ctx.shadowBlur = 22;
  ctx.fillText(banner.title, STAGE_WIDTH / 2, 300);
  ctx.shadowBlur = 0;
  if (banner.subtitle) {
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#e8ecff';
    ctx.fillText(banner.subtitle, STAGE_WIDTH / 2, 338);
  }
  ctx.restore();
}

/** Title screen: name, the one rule, controls, and the best score so far. */
export function drawTitleScreen(ctx, bestScore) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
  ctx.fillRect(0, 150, STAGE_WIDTH, 470);

  ctx.font = 'bold 84px "Trebuchet MS", sans-serif';
  const title = ctx.createLinearGradient(0, 220, 0, 300);
  title.addColorStop(0, '#fff3b0');
  title.addColorStop(1, '#ff9a2a');
  ctx.fillStyle = title;
  ctx.shadowColor = '#ff9a2a';
  ctx.shadowBlur = 28;
  ctx.fillText('STAR SALVAGE', STAGE_WIDTH / 2, 272);
  ctx.shadowBlur = 0;

  ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#e8ecff';
  ctx.fillText('Catch the falling star shards. Dodge the meteors.', STAGE_WIDTH / 2, 322);

  ctx.font = '20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('★  Shard = 10 points × combo  ·  Near miss = +5  ·  Meteor = −1 life', STAGE_WIDTH / 2, 366);
  ctx.fillStyle = '#8fa0d8';
  ctx.fillText('Chains build your combo — a shard that hits the floor breaks it.', STAGE_WIDTH / 2, 396);

  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#e8ecff';
  ctx.fillText('Move: ← →  or  A / D  or  mouse', STAGE_WIDTH / 2, 452);
  ctx.fillText('3 lives  ·  waves get faster  ·  how long can you salvage?', STAGE_WIDTH / 2, 484);

  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 300);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', STAGE_WIDTH / 2, 556);
  ctx.globalAlpha = 1;

  if (bestScore > 0) {
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#8fa0d8';
    ctx.fillText(`Best salvage so far: ${bestScore}`, STAGE_WIDTH / 2, 596);
  }
  ctx.restore();
}

/** Game-over screen: the final score big, the run's stats, instant restart. */
export function drawGameOverScreen(ctx, run) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  ctx.textAlign = 'center';
  ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ff5a3c';
  ctx.shadowColor = '#ff5a3c';
  ctx.shadowBlur = 24;
  ctx.fillText('SALVAGE LOST', STAGE_WIDTH / 2, 250);
  ctx.shadowBlur = 0;

  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#e8ecff';
  ctx.fillText(run.deathReason, STAGE_WIDTH / 2, 296);

  ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#8fa0d8';
  ctx.fillText('FINAL SCORE', STAGE_WIDTH / 2, 372);
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(String(run.score), STAGE_WIDTH / 2, 470);

  ctx.font = '22px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#e8ecff';
  ctx.fillText(
    `Wave ${run.wave}  ·  ${run.shardsCaught} shards salvaged  ·  ${run.meteorsDodged} meteors dodged  ·  best combo x${run.bestCombo}`,
    STAGE_WIDTH / 2,
    528,
  );
  if (run.score >= run.bestScore && run.score > 0) {
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('★ NEW BEST SALVAGE ★', STAGE_WIDTH / 2, 566);
  } else {
    ctx.fillStyle = '#8fa0d8';
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText(`Best salvage: ${run.bestScore}`, STAGE_WIDTH / 2, 566);
  }

  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 300);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('PRESS R OR CLICK TO SALVAGE AGAIN', STAGE_WIDTH / 2, 640);
  ctx.globalAlpha = 1;
  ctx.restore();
}
