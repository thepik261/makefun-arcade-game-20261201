// main.js — Star Salvage: the game loop and state machine.
// One job: own the run (title / playing / game over), spawn the falling
// things, score the catches, and hand every drawing job to the other files.

import { SalvageShip, SHIP_Y } from './ship.js';
import { ShardField, SHARD_VALUE } from './shards.js';
import { MeteorField } from './meteors.js';
import { ParticleSystem } from './particles.js';
import { SoundBank } from './audio.js';
import { InputState } from './input.js';
import {
  STAGE_WIDTH,
  STAGE_HEIGHT,
  makeStarfield,
  drawBackground,
  drawHud,
  drawBanner,
  drawTitleScreen,
  drawGameOverScreen,
} from './render.js';

const MAX_LIVES = 3;
const SHARDS_PER_WAVE = 12;
const NEAR_MISS_POINTS = 5;
const MAX_COMBO = 8;

/** Fall speed of a shard on a given wave, in pixels per second. */
export function shardFallSpeed(wave) {
  return 150 + wave * 24 + Math.random() * 40;
}

/** Fall speed of a meteor on a given wave, in pixels per second. */
export function meteorFallSpeed(wave) {
  return 190 + wave * 30 + Math.random() * 60;
}

export class StarSalvageGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new InputState(canvas);
    this.sounds = new SoundBank();
    this.ship = new SalvageShip(STAGE_WIDTH);
    this.shards = new ShardField();
    this.meteors = new MeteorField();
    this.particles = new ParticleSystem();
    this.stars = makeStarfield(150);

    this.state = 'title'; // title | playing | gameover
    this.score = 0;
    this.bestScore = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.shardsCaught = 0;
    this.meteorsDodged = 0;
    this.deathReason = '';
    this.banner = null;
    this.shakeUntil = 0;
    this.shakePower = 0;
    this.shardTimer = 0;
    this.meteorTimer = 0;
    this.ambientTimer = 0;
    this.startedAt = 0;
    this.lastFrame = 0;
    this.now = 0;
  }

  /** Boot the loop. Call once after the page loads. */
  start() {
    const loop = (timestamp) => {
      const dt = Math.min(0.033, (timestamp - this.lastFrame) / 1000 || 0.016);
      this.lastFrame = timestamp;
      this.now = timestamp / 1000;
      this.update(dt);
      this.draw();
      this.input.endFrame();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ---- state changes -------------------------------------------------------

  startRun() {
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.shardsCaught = 0;
    this.meteorsDodged = 0;
    this.deathReason = '';
    this.banner = null;
    this.shardTimer = 0.4;
    this.meteorTimer = 1.6;
    this.ship.reset();
    this.shards.clear();
    this.meteors.clear();
    this.particles.clear();
    this.state = 'playing';
    this.startedAt = this.now;
    this.sounds.unlock();
    this.sounds.startDrone();
    this.showBanner('WAVE 1', 'Catch the shards — dodge the rocks!', '#ffd23e', 2.2);
  }

  endRun(reason) {
    this.state = 'gameover';
    this.deathReason = reason;
    if (this.score > this.bestScore) this.bestScore = this.score;
    this.sounds.stopDrone();
    this.sounds.gameOverSound();
  }

  restartRun() {
    this.startRun();
  }

  showBanner(title, subtitle, color, seconds) {
    this.banner = { title, subtitle, color, seconds, bornAt: this.now };
  }

  // ---- per-frame update ----------------------------------------------------

  update(dt) {
    // The starfield always twinkles; entities drift behind the title too.
    if (this.state === 'title') {
      this.updateAmbient(dt);
      if (this.input.wasPressed('Space') || this.input.wasPressed('Enter') || this.input.wasClicked()) {
        this.sounds.unlock();
        this.sounds.clickSound();
        this.startRun();
      }
      return;
    }

    if (this.state === 'gameover') {
      this.particles.update(dt);
      this.shards.update(dt, STAGE_HEIGHT);
      this.meteors.update(dt, STAGE_HEIGHT);
      if (this.input.wasPressed('KeyR') || this.input.wasPressed('Space') || this.input.wasClicked()) {
        this.sounds.unlock();
        this.sounds.clickSound();
        this.restartRun();
      }
      return;
    }

    // Playing.
    this.updateShip(dt);
    this.runSpawner(dt);
    this.updateFalling(dt);
    this.checkCatches();
    this.checkMeteorHits();
    this.checkNearMisses();
    this.particles.update(dt);
    if (this.input.wasPressed('KeyM')) this.sounds.muted = !this.sounds.muted;
  }

  updateShip(dt) {
    const direction = this.input.steerDirection();
    if (direction !== 0) {
      this.ship.steer(direction, dt);
    } else if (this.input.mouseActive && this.input.mouseX !== null) {
      this.ship.glideToward(this.input.mouseX, dt);
    }
    // The claw glows while a shard is close overhead.
    let nearest = Infinity;
    for (const shard of this.shards.shards) {
      if (shard.y < this.ship.y && shard.y > this.ship.y - 220) {
        nearest = Math.min(nearest, Math.abs(shard.x - this.ship.x));
      }
    }
    this.ship.clawGlow = nearest < 90 ? 0.9 : 0;
  }

  runSpawner(dt) {
    this.shardTimer -= dt;
    this.meteorTimer -= dt;
    const shardGap = Math.max(0.5, 1.15 - this.wave * 0.07);
    const meteorGap = Math.max(1.0, 2.6 - this.wave * 0.18);
    if (this.shardTimer <= 0) {
      this.shardTimer = shardGap * (0.75 + Math.random() * 0.5);
      const x = 40 + Math.random() * (STAGE_WIDTH - 80);
      this.shards.spawn(x, shardFallSpeed(this.wave), STAGE_WIDTH);
    }
    if (this.meteorTimer <= 0) {
      this.meteorTimer = meteorGap * (0.8 + Math.random() * 0.4);
      const x = 50 + Math.random() * (STAGE_WIDTH - 100);
      const radius = 20 + Math.random() * 16 + Math.min(10, this.wave);
      this.meteors.spawn(x, meteorFallSpeed(this.wave), radius, STAGE_WIDTH);
    }
  }

  updateFalling(dt) {
    const before = this.shards.shards.length;
    this.shards.update(dt, STAGE_HEIGHT);
    // A shard that reached the floor breaks the chain.
    if (this.shards.shards.length < before && this.combo > 0) {
      this.combo = 0;
      this.particles.popup(this.ship.x, STAGE_HEIGHT - 90, 'CHAIN LOST', '#8fa0d8');
    }
    const meteorsBefore = this.meteors.meteors.length;
    this.meteors.update(dt, STAGE_HEIGHT);
    this.meteorsDodged += Math.max(0, meteorsBefore - this.meteors.meteors.length);
  }

  checkCatches() {
    const caught = this.shards.caughtBy(this.ship);
    for (const shard of caught) {
      this.combo = Math.min(this.combo + 1, MAX_COMBO);
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const points = SHARD_VALUE * this.combo;
      this.score += points;
      this.shardsCaught += 1;
      this.particles.ring(shard.x, shard.y, '#ffd23e', 10);
      this.particles.popup(shard.x, shard.y - 18, `+${points}`, '#ffd23e');
      this.sounds.catchSound(this.combo);
      if (this.shardsCaught % SHARDS_PER_WAVE === 0) {
        this.wave += 1;
        this.showBanner(`WAVE ${this.wave}`, 'Faster falls — richer salvage!', '#9db8ff', 2.0);
        this.sounds.waveSound();
      }
    }
  }

  checkMeteorHits() {
    if (this.ship.isInvulnerable(this.now)) return;
    const hits = this.meteors.hitting(this.ship);
    if (hits.length === 0) return;
    const meteor = hits[0];
    this.meteors.remove(meteor);
    this.lives -= 1;
    this.combo = 0;
    this.particles.burst(this.ship.x, this.ship.y, '#ff5a3c', 34);
    this.particles.burst(this.ship.x, this.ship.y, '#ffd23e', 16);
    this.particles.popup(this.ship.x, this.ship.y - 60, 'HULL BREACH!', '#ff5a3c');
    this.sounds.meteorSound();
    this.shakeUntil = this.now + 0.45;
    this.shakePower = 12;
    if (this.lives <= 0) {
      this.endRun('A meteor smashed the tug\u2019s hull — the salvage is lost.');
    } else {
      this.ship.grantShield(this.now, 2);
      this.showBanner(
        'METEOR STRIKE!',
        `Hull breach — ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left`,
        '#ff5a3c',
        1.8,
      );
    }
  }

  checkNearMisses() {
    const misses = this.meteors.freshNearMisses(this.ship);
    for (const meteor of misses) {
      this.score += NEAR_MISS_POINTS;
      this.combo = Math.min(this.combo + 1, MAX_COMBO);
      this.particles.popup(meteor.x, meteor.y + 30, `NEAR MISS +${NEAR_MISS_POINTS}`, '#9db8ff');
      this.sounds.nearMissSound();
    }
  }

  /** Title-screen ambience: a few shards and meteors drift down behind the menu. */
  updateAmbient(dt) {
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 0.9;
      if (Math.random() < 0.6) {
        this.shards.spawn(40 + Math.random() * (STAGE_WIDTH - 80), 90, STAGE_WIDTH);
      } else {
        this.meteors.spawn(60 + Math.random() * (STAGE_WIDTH - 120), 70, 24, STAGE_WIDTH);
      }
    }
    this.shards.update(dt, STAGE_HEIGHT);
    this.meteors.update(dt, STAGE_HEIGHT);
    this.particles.update(dt);
  }

  // ---- drawing --------------------------------------------------------------

  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.now < this.shakeUntil) {
      const mag = this.shakePower * (this.shakeUntil - this.now) * 2.2;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawBackground(ctx, this.stars, this.now);
    this.shards.draw(ctx);
    this.meteors.draw(ctx);
    this.particles.draw(ctx);
    if (this.state !== 'title') this.ship.draw(ctx, this.now);
    if (this.state === 'playing') {
      drawHud(ctx, {
        score: this.score,
        lives: this.lives,
        maxLives: MAX_LIVES,
        wave: this.wave,
        combo: this.combo,
        shardsCaught: this.shardsCaught,
      });
      drawBanner(ctx, this.banner, this.now);
    }
    ctx.restore();

    // Screens sit above the shake so their text stays readable.
    if (this.state === 'title') drawTitleScreen(ctx, this.bestScore);
    if (this.state === 'gameover') {
      drawGameOverScreen(ctx, {
        score: this.score,
        bestScore: this.bestScore,
        wave: this.wave,
        shardsCaught: this.shardsCaught,
        meteorsDodged: this.meteorsDodged,
        bestCombo: this.bestCombo,
        deathReason: this.deathReason,
      });
    }
  }
}

// ---- boot ------------------------------------------------------------------

const canvas = document.getElementById('game');
const game = new StarSalvageGame(canvas);
game.start();

// A small handle for automated play-testing and screenshots: it lets a test
// drive the game into real states (start, spawn a busy scene, end a run)
// without faking any screen. The game itself never calls it.
window.__starSalvage = {
  game,
  start: () => game.startRun(),
  state: () => game.state,
  score: () => game.score,
  busyScene: () => {
    game.startRun();
    game.banner = null;
    game.score = 1240;
    game.wave = 4;
    game.combo = 6;
    game.shardsCaught = 41;
    const shardYs = [90, 210, 330, 470, 150, 420, 560];
    for (let i = 0; i < 7; i++) {
      game.shards.spawn(120 + i * 160 + Math.random() * 60, 200, STAGE_WIDTH);
      const s = game.shards.shards[game.shards.shards.length - 1];
      s.y = shardYs[i];
    }
    const meteorYs = [120, 260, 400, 180, 520];
    for (let i = 0; i < 5; i++) {
      game.meteors.spawn(200 + i * 200, 240, 26 + i * 4, STAGE_WIDTH);
      const m = game.meteors.meteors[game.meteors.meteors.length - 1];
      m.y = meteorYs[i];
    }
    game.particles.burst(640, 420, '#ffd23e', 24);
    game.particles.popup(640, 380, '+60', '#ffd23e');
  },
  endRun: () => {
    game.score = 1870;
    game.wave = 5;
    game.shardsCaught = 63;
    game.meteorsDodged = 41;
    game.bestCombo = 7;
    game.endRun('A meteor smashed the tug\u2019s hull — the salvage is lost.');
  },
};
