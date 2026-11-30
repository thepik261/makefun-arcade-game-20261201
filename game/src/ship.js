// ship.js — the salvage tug the player pilots along the bottom of the screen.
// One job: know where the ship is, how it moves, and how to draw itself.

export const SHIP_Y = 716;
export const SHIP_HALF_WIDTH = 52;

export class SalvageShip {
  constructor(stageWidth) {
    this.stageWidth = stageWidth;
    this.x = stageWidth / 2;
    this.y = SHIP_Y;
    this.speed = 620; // pixels per second at full key press
    this.tilt = 0; // visual banking, -1 .. 1
    this.invulnerableUntil = 0;
    this.thrust = 0; // engine flame flicker phase
  }

  reset() {
    this.x = this.stageWidth / 2;
    this.tilt = 0;
    this.invulnerableUntil = 0;
  }

  /** Keyboard steering: -1 left, +1 right, 0 idle. */
  steer(direction, dt) {
    this.x += direction * this.speed * dt;
    this.tilt += (direction - this.tilt) * Math.min(1, dt * 10);
    this.clampToStage();
  }

  /** Mouse steering: ease toward the pointer's x. */
  glideToward(targetX, dt) {
    const delta = targetX - this.x;
    this.x += delta * Math.min(1, dt * 14);
    const lean = Math.max(-1, Math.min(1, delta / 120));
    this.tilt += (lean - this.tilt) * Math.min(1, dt * 10);
    this.clampToStage();
  }

  clampToStage() {
    const margin = SHIP_HALF_WIDTH + 6;
    if (this.x < margin) this.x = margin;
    if (this.x > this.stageWidth - margin) this.x = this.stageWidth - margin;
  }

  isInvulnerable(now) {
    return now < this.invulnerableUntil;
  }

  grantShield(now, seconds) {
    this.invulnerableUntil = now + seconds;
  }

  /** Circle used for meteor collisions (the hull, not the claw). */
  hitRadius() {
    return 30;
  }

  /** Wide, shallow zone at the claw arms where shards are caught. */
  catchHalfWidth() {
    return 58;
  }

  catchTop() {
    return this.y - 34;
  }

  draw(ctx, now) {
    // Blink while the shield is up so the player can see the grace period.
    if (this.isInvulnerable(now) && Math.floor(now * 12) % 2 === 0) return;

    const x = this.x;
    const y = this.y;
    const bank = this.tilt * 0.14;
    this.thrust += 0.35;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(bank);

    // Engine flames (flicker with thrust).
    const flame = 16 + Math.sin(this.thrust * 6) * 5;
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.moveTo(-16, 20);
    ctx.lineTo(-8, 20 + flame);
    ctx.lineTo(0, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(8, 20);
    ctx.lineTo(16, 20);
    ctx.lineTo(12, 20 + flame * 0.8);
    ctx.closePath();
    ctx.fill();

    // Hull: a chunky tug with a swept nose.
    ctx.fillStyle = '#3f6fd8';
    ctx.beginPath();
    ctx.moveTo(-52, 14);
    ctx.lineTo(-38, -12);
    ctx.lineTo(-18, -22);
    ctx.lineTo(18, -22);
    ctx.lineTo(38, -12);
    ctx.lineTo(52, 14);
    ctx.lineTo(30, 20);
    ctx.lineTo(-30, 20);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9db8ff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hull stripe.
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-34, -2, 68, 5);

    // Cockpit dome.
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.arc(0, -16, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#1b2f66';
    ctx.beginPath();
    ctx.arc(0, -16, 7, Math.PI, 0);
    ctx.fill();

    // Salvage claw arms, raised to catch shards.
    ctx.strokeStyle = '#e8ecff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, -18);
    ctx.lineTo(-46, -38);
    ctx.lineTo(-38, -44);
    ctx.moveTo(30, -18);
    ctx.lineTo(46, -38);
    ctx.lineTo(38, -44);
    ctx.stroke();

    // Claw prongs glow gold when a shard is near (drawn by main via glow flag).
    if (this.clawGlow > 0) {
      ctx.fillStyle = `rgba(255, 210, 62, ${this.clawGlow})`;
      ctx.beginPath();
      ctx.arc(-42, -42, 7, 0, Math.PI * 2);
      ctx.arc(42, -42, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
