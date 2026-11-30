// particles.js — the juice: explosion sparks, catch sparkles and floating score text.
// One job: short-lived visual feedback that never affects gameplay.

/** One spark flying out of an impact, fading as it goes. */
export class Spark {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    const a = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 260;
    this.vx = Math.cos(a) * speed;
    this.vy = Math.sin(a) * speed - 60;
    this.life = 0.45 + Math.random() * 0.45;
    this.age = 0;
    this.size = 2 + Math.random() * 4;
  }

  update(dt) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 320 * dt; // sparks fall back down
    this.vx *= 1 - dt * 1.5;
  }

  get alive() {
    return this.age < this.life;
  }

  draw(ctx) {
    const left = 1 - this.age / this.life;
    ctx.globalAlpha = left;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * left + 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** One line of text that rises and fades, e.g. "+30" or "NEAR MISS +5". */
export class FloatingText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 1.1;
    this.age = 0;
  }

  update(dt) {
    this.age += dt;
    this.y -= 46 * dt;
  }

  get alive() {
    return this.age < this.life;
  }

  draw(ctx) {
    const left = 1 - this.age / this.life;
    ctx.globalAlpha = Math.min(1, left * 1.6);
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.color;
    ctx.fillText(this.text, this.x, this.y);
    ctx.globalAlpha = 1;
  }
}

/** Every spark and floating text alive right now. */
export class ParticleSystem {
  constructor() {
    this.sparks = [];
    this.texts = [];
  }

  clear() {
    this.sparks.length = 0;
    this.texts.length = 0;
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i++) this.sparks.push(new Spark(x, y, color));
  }

  ring(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const spark = new Spark(x, y, color);
      const a = (i / count) * Math.PI * 2;
      spark.vx = Math.cos(a) * 220;
      spark.vy = Math.sin(a) * 220;
      spark.life = 0.6;
      this.sparks.push(spark);
    }
  }

  popup(x, y, text, color) {
    this.texts.push(new FloatingText(x, y, text, color));
  }

  update(dt) {
    for (const spark of this.sparks) spark.update(dt);
    for (const text of this.texts) text.update(dt);
    this.sparks = this.sparks.filter((s) => s.alive);
    this.texts = this.texts.filter((t) => t.alive);
  }

  draw(ctx) {
    for (const spark of this.sparks) spark.draw(ctx);
    for (const text of this.texts) text.draw(ctx);
  }
}
