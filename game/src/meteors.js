// meteors.js — the rocks the player must dodge. A hit costs a life.
// One job: spawn, tumble, draw and retire meteors.

let nextMeteorId = 1;

/** One jagged rock with glowing cracks, falling with a slow tumble. */
export class Meteor {
  constructor(x, fallSpeed, radius, stageWidth) {
    this.id = nextMeteorId++;
    this.x = x;
    this.y = -radius - 10;
    this.vy = fallSpeed;
    this.vx = (Math.random() - 0.5) * 46;
    this.radius = radius;
    this.stageWidth = stageWidth;
    this.angle = Math.random() * Math.PI * 2;
    this.spin = (Math.random() - 0.5) * 1.8;
    // A fixed jagged outline so the rock keeps its shape while it tumbles.
    this.ridge = [];
    const points = 9;
    for (let i = 0; i < points; i++) {
      this.ridge.push(0.72 + Math.random() * 0.38);
    }
    // Craters: fixed spots on the rock face.
    this.craters = [];
    for (let i = 0; i < 3; i++) {
      this.craters.push({
        a: Math.random() * Math.PI * 2,
        d: Math.random() * radius * 0.45,
        r: 3 + Math.random() * 5,
      });
    }
    this.nearMissed = false;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.x += this.vx * dt;
    this.angle += this.spin * dt;
    if (this.x < this.radius) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx);
    }
    if (this.x > this.stageWidth - this.radius) {
      this.x = this.stageWidth - this.radius;
      this.vx = -Math.abs(this.vx);
    }
  }

  isBelow(stageHeight) {
    return this.y - this.radius > stageHeight;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Hot rim so the eye finds the threat fast.
    ctx.strokeStyle = 'rgba(255, 90, 60, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const points = this.ridge.length;
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * Math.PI * 2;
      const rad = this.radius * this.ridge[i % points];
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // Rocky body.
    ctx.fillStyle = '#5a4a52';
    ctx.fill();

    // Darker shading on one side.
    ctx.fillStyle = 'rgba(20, 12, 18, 0.45)';
    ctx.beginPath();
    ctx.arc(this.radius * 0.25, this.radius * 0.2, this.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();

    // Glowing cracks.
    ctx.strokeStyle = '#ff5a3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-this.radius * 0.5, -this.radius * 0.2);
    ctx.lineTo(-this.radius * 0.1, this.radius * 0.1);
    ctx.lineTo(this.radius * 0.35, -this.radius * 0.15);
    ctx.stroke();

    // Craters.
    ctx.fillStyle = '#3a2e36';
    for (const crater of this.craters) {
      ctx.beginPath();
      ctx.arc(
        Math.cos(crater.a) * crater.d,
        Math.sin(crater.a) * crater.d,
        crater.r,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    ctx.restore();
  }
}

/** The live set of meteors: spawning, updating, drawing, hits. */
export class MeteorField {
  constructor() {
    this.meteors = [];
  }

  spawn(x, fallSpeed, radius, stageWidth) {
    this.meteors.push(new Meteor(x, fallSpeed, radius, stageWidth));
  }

  clear() {
    this.meteors.length = 0;
  }

  update(dt, stageHeight) {
    for (const meteor of this.meteors) meteor.update(dt);
    this.meteors = this.meteors.filter((m) => !m.isBelow(stageHeight));
  }

  draw(ctx) {
    for (const meteor of this.meteors) meteor.draw(ctx);
  }

  /** Meteors whose rock overlaps the ship's hull circle. */
  hitting(ship) {
    const hits = [];
    const r = ship.hitRadius();
    for (const meteor of this.meteors) {
      const dx = meteor.x - ship.x;
      const dy = meteor.y - ship.y;
      const gap = Math.sqrt(dx * dx + dy * dy);
      if (gap < meteor.radius * 0.85 + r) hits.push(meteor);
    }
    return hits;
  }

  /** Meteors that just slipped past the ship without touching it. */
  freshNearMisses(ship) {
    const misses = [];
    for (const meteor of this.meteors) {
      if (meteor.nearMissed) continue;
      const dx = Math.abs(meteor.x - ship.x);
      const dy = meteor.y - ship.y;
      if (dy > 0 && dy < 110 && dx < 96 && dx > 62) {
        meteor.nearMissed = true;
        misses.push(meteor);
      }
    }
    return misses;
  }

  remove(meteor) {
    this.meteors = this.meteors.filter((m) => m.id !== meteor.id);
  }
}
