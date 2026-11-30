// shards.js — the falling star shards the player catches for points.
// One job: spawn, drift, draw and retire shards.

export const SHARD_VALUE = 10;

let nextShardId = 1;

/** One golden four-point shard, tumbling down with a sideways sway. */
export class StarShard {
  constructor(x, fallSpeed, stageWidth) {
    this.id = nextShardId++;
    this.x = x;
    this.y = -24;
    this.vy = fallSpeed;
    this.stageWidth = stageWidth;
    this.swayPhase = Math.random() * Math.PI * 2;
    this.swayAmp = 26 + Math.random() * 30;
    this.spin = (Math.random() - 0.5) * 2.4;
    this.angle = Math.random() * Math.PI;
    this.radius = 15;
    this.sparkle = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.x += Math.sin(this.swayPhase) * this.swayAmp * dt;
    this.swayPhase += dt * 2.2;
    this.angle += this.spin * dt;
    this.sparkle += dt * 6;
  }

  isBelow(stageHeight) {
    return this.y - this.radius > stageHeight;
  }

  draw(ctx) {
    const glow = 0.55 + Math.sin(this.sparkle) * 0.25;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Halo.
    const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    halo.addColorStop(0, `rgba(255, 210, 62, ${glow})`);
    halo.addColorStop(1, 'rgba(255, 210, 62, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();

    // Four-point star.
    ctx.fillStyle = '#ffd23e';
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const r = 16;
    const inner = 5;
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : inner;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright core.
    ctx.fillStyle = '#fffbe6';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** The live set of shards: spawning, updating, drawing, catching. */
export class ShardField {
  constructor() {
    this.shards = [];
  }

  spawn(x, fallSpeed, stageWidth) {
    this.shards.push(new StarShard(x, fallSpeed, stageWidth));
  }

  clear() {
    this.shards.length = 0;
  }

  update(dt, stageHeight) {
    for (const shard of this.shards) shard.update(dt);
    // Keep only shards still on screen; the caller scores the ones that fell off.
    this.shards = this.shards.filter((shard) => !shard.isBelow(stageHeight));
  }

  draw(ctx) {
    for (const shard of this.shards) shard.draw(ctx);
  }

  /** Shards whose centre sits inside the ship's claw zone. */
  caughtBy(ship) {
    const caught = [];
    const top = ship.catchTop();
    const half = ship.catchHalfWidth();
    for (const shard of this.shards) {
      if (
        shard.y > top - 6 &&
        shard.y < ship.y + 8 &&
        Math.abs(shard.x - ship.x) < half + shard.radius
      ) {
        caught.push(shard);
      }
    }
    if (caught.length > 0) {
      const ids = new Set(caught.map((s) => s.id));
      this.shards = this.shards.filter((s) => !ids.has(s.id));
    }
    return caught;
  }
}
