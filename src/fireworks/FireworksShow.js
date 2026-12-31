const GOLD = { min: 35, max: 53 };
const PALETTES = [
  { min: 35, max: 53, weight: 5 }, // champagne and warm gold
  { min: 112, max: 151, weight: 1 },
  { min: 177, max: 204, weight: 1 },
  { min: 255, max: 286, weight: 1 },
  { min: 222, max: 242, weight: 0.7 },
  { min: 345, max: 359, weight: 0.45 },
];

const random = (min, max) => min + Math.random() * (max - min);
const choose = (items) => items[Math.floor(Math.random() * items.length)];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function palette() {
  const total = PALETTES.reduce((sum, item) => sum + item.weight, 0);
  let mark = Math.random() * total;
  for (const item of PALETTES) {
    mark -= item.weight;
    if (mark <= 0) return item;
  }
  return GOLD;
}

const PATTERNS = [
  { name: 'chrysanthemum', weight: 2.2 },
  { name: 'peony', weight: 2.1 },
  { name: 'willow', weight: 1.6 },
  { name: 'ring', weight: 0.8 },
  { name: 'glitter', weight: 1.1 },
  { name: 'crackling', weight: 0.9 },
  { name: 'multi-break', weight: 0.8 },
];

function pattern() {
  const total = PATTERNS.reduce((sum, item) => sum + item.weight, 0);
  let mark = Math.random() * total;
  for (const item of PATTERNS) {
    mark -= item.weight;
    if (mark <= 0) return item.name;
  }
  return 'peony';
}

export default class FireworksShow {
  constructor(host, { reducedMotion = false, lowPower = false } = {}) {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'fireworks-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!this.ctx) throw new Error('The fireworks canvas is unavailable.');
    this.host.appendChild(this.canvas);
    this.reducedMotion = reducedMotion;
    this.lowPower = lowPower;
    this.width = 1;
    this.height = 1;
    this.scale = 1;
    this.dpr = 1;
    this.rockets = [];
    this.particles = [];
    this.particlePool = [];
    this.explosions = [];
    this.delayedBursts = [];
    this.sequenceTimers = new Set();
    this.raf = 0;
    this.launchTimer = 0;
    this.finaleTimer = 0;
    this.finaleEnd = 0;
    this.running = false;
    this.lastFrame = 0;
    this.lastLaunch = 0;
    this.slowFrameStreak = 0;
    this.boundFrame = (time) => this.frame(time);
    this.resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.resize());
    this.boundResize = () => this.resize();
    if (this.resizeObserver) this.resizeObserver.observe(host);
    else window.addEventListener('resize', this.boundResize);
    this.visibilityHandler = () => this.visibilityChanged();
    document.addEventListener('visibilitychange', this.visibilityHandler);
    this.resize();
  }

  resize() {
    const rect = this.host.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    const mobile = this.width < 700;
    this.tier = mobile ? 'mobile' : this.width < 1100 ? 'tablet' : 'desktop';
    const tierBudget = this.tier === 'mobile' ? 260 : this.tier === 'tablet' ? 420 : 600;
    this.maxParticles = this.lowPower ? Math.min(tierBudget, 450) : tierBudget;
    this.maxRockets = mobile ? 6 : 12;
    this.baseParticles = this.tier === 'mobile' ? 24 : this.tier === 'tablet' ? 34 : 42;
    this.dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.25, this.lowPower ? 1 : 1.25);
    const pixelWidth = Math.round(this.width * this.dpr);
    const pixelHeight = Math.round(this.height * this.dpr);
    if (this.canvas.width === pixelWidth && this.canvas.height === pixelHeight) return;
    this.canvas.width = pixelWidth;
    this.canvas.height = pixelHeight;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.scale = clamp(Math.min(this.width / 900, this.height / 640), 0.5, 1.15);
    this.ctx.clearRect(0, 0, this.width, this.height);
  }

  setReducedMotion(value) {
    this.reducedMotion = value;
    if (this.running) this.scheduleLaunch(100);
    if (value) clearTimeout(this.finaleTimer);
    else this.scheduleFinale();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    this.launchRandom({ count: this.lowPower ? 1 : 2, grand: true });
    this.scheduleLaunch(240);
    this.scheduleFinale(random(14500, 20500));
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    clearTimeout(this.launchTimer);
    clearTimeout(this.finaleTimer);
    this.sequenceTimers.forEach(clearTimeout);
    this.sequenceTimers.clear();
    this.resizeObserver?.disconnect();
    if (!this.resizeObserver) window.removeEventListener('resize', this.boundResize);
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    this.rockets.length = 0;
    this.particles.length = 0;
    this.particlePool.length = 0;
    this.explosions.length = 0;
    this.delayedBursts.length = 0;
    this.canvas.remove();
  }

  scheduleLaunch(delay = random(245, 485)) {
    clearTimeout(this.launchTimer);
    if (!this.running || document.hidden) return;
    this.launchTimer = window.setTimeout(() => {
      const inFinale = performance.now() < this.finaleEnd;
      const count = this.reducedMotion ? 1 : inFinale ? (this.lowPower ? 1 : 2 + (Math.random() > 0.6 ? 1 : 0)) : (this.lowPower ? 1 : 1 + (Math.random() > 0.78 ? 1 : 0));
      this.launchRandom({ count, grand: inFinale && Math.random() < 0.66 });
      const interval = this.reducedMotion ? random(1250, 1750) : this.lowPower ? random(510, 720) : inFinale ? random(170, 275) : random(380, 590);
      this.scheduleLaunch(interval);
    }, delay);
  }

  scheduleFinale(delay = random(15000, 22000)) {
    clearTimeout(this.finaleTimer);
    if (!this.running || this.reducedMotion || document.hidden) return;
    this.finaleTimer = window.setTimeout(() => {
      this.finale();
      this.scheduleFinale(random(17000, 23500));
    }, delay);
  }

  visibilityChanged() {
    if (!this.running) return;
    if (document.hidden) {
      cancelAnimationFrame(this.raf);
      clearTimeout(this.launchTimer);
      clearTimeout(this.finaleTimer);
      this.raf = 0;
      return;
    }
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.boundFrame);
    this.scheduleLaunch(80);
    this.scheduleFinale(random(12000, 19000));
  }

  launchRandom({ count = 1, grand = false } = {}) {
    const rect = this.host.getBoundingClientRect();
    const content = document.querySelector('.content')?.getBoundingClientRect();
    const launchCount = Math.min(count, Math.max(0, this.maxRockets - this.rockets.length));
    for (let index = 0; index < launchCount; index += 1) {
      const target = this.pickTarget(content, grand);
      const launchSpread = this.width * (this.width < 700 ? 0.055 : 0.075);
      const x = clamp(target.x + random(-launchSpread, launchSpread), this.width * 0.08, this.width * 0.92);
      const paletteRange = grand && Math.random() < 0.72 ? GOLD : palette();
      const hue = Math.round(random(paletteRange.min, paletteRange.max));
      const launchY = Math.max(this.height + 8, rect.height);
      const riseSeconds = clamp((launchY - target.y) / random(410, 560), 0.72, 1.75);
      this.rockets.push({
        x, y: launchY, startX: x, startY: launchY,
        targetX: target.x, targetY: target.y,
        hue, age: 0, riseSeconds,
        vx: (target.x - x) / riseSeconds,
        vy: (target.y - launchY) / riseSeconds,
        trailX: new Float32Array(8), trailY: new Float32Array(8), trailCount: 0, grand,
      });
    }
    this.lastLaunch = performance.now();
    this.wake();
  }

  pickTarget(content, grand) {
    const width = this.width;
    const height = this.height;
    const candidates = [
      { x: [0.12, 0.27], y: [0.27, 0.62] },
      { x: [0.73, 0.88], y: [0.27, 0.62] },
      { x: [0.25, 0.75], y: [0.12, 0.24] },
      { x: [0.09, 0.25], y: [0.68, 0.78] },
      { x: [0.75, 0.91], y: [0.68, 0.78] },
    ];
    let selected = null;
    for (let attempt = 0; attempt < 18; attempt += 1) {
      const area = choose(candidates);
      const x = random(area.x[0], area.x[1]) * width;
      const y = random(area.y[0], area.y[1]) * height;
      const marginX = Math.min(width * 0.2, this.scale * (grand ? 180 : 150));
      const marginY = Math.min(height * 0.19, this.scale * (grand ? 165 : 140));
      const safeX = clamp(x, marginX, width - marginX);
      const safeY = clamp(y, marginY, height - marginY);
      const overlapsText = content && safeX > content.left - 50 && safeX < content.right + 50 && safeY > content.top - 60 && safeY < content.bottom + 48;
      if (!overlapsText) return { x: safeX, y: safeY };
      selected = { x: safeX, y: safeY };
    }
    return selected || { x: width * (Math.random() < 0.5 ? 0.18 : 0.82), y: height * 0.18 };
  }

  finale() {
    if (!this.running) return;
    this.finaleEnd = performance.now() + (this.lowPower ? 2300 : 3300);
    const count = this.reducedMotion ? 2 : this.lowPower ? 5 : 11;
    for (let index = 0; index < count; index += 1) {
      const timer = window.setTimeout(() => {
        this.sequenceTimers.delete(timer);
        if (!this.running || document.hidden) return;
        this.launchRandom({ count: index < 3 ? 2 : 1, grand: true });
      }, index * (this.lowPower ? 190 : 125));
      this.sequenceTimers.add(timer);
    }
    this.scheduleLaunch(180);
    this.wake();
  }

  explode(x, y, hue, grand = false, requestedPattern = '') {
    const kind = requestedPattern || (grand && Math.random() < 0.48 ? 'willow' : pattern());
    const density = this.lowPower
      ? (this.reducedMotion ? 20 : Math.min(this.baseParticles, 36))
      : this.reducedMotion ? Math.min(this.baseParticles, 34) : this.baseParticles;
    const boost = grand ? (this.lowPower ? 1.18 : 1.38) : 1;
    const densityByPattern = {
      chrysanthemum: 1.08,
      peony: 1.24,
      willow: 0.98,
      ring: 0.86,
      glitter: 1.06,
      crackling: 0.86,
      'multi-break': 0.92,
      'spark-crackle': 0.5,
    };
    const count = Math.min(
      Math.max(0, this.maxParticles - this.particles.length),
      Math.round(density * boost * (densityByPattern[kind] || 1)),
    );
    if (!count || this.explosions.length >= 8) return;
    const radius = Math.min(Math.min(this.width, this.height) * (grand ? 0.17 : 0.15), random(grand ? 124 : 78, grand ? 198 : 152) * this.scale);
    const spread = kind === 'ring' ? 0.055 : kind === 'willow' ? 0.4 : kind === 'peony' ? 0.28 : 0.2;
    const particleLife = kind === 'willow' ? random(3.1, 4.6) : kind === 'glitter' ? random(2.4, 3.5) : random(1.55, 2.45);
    const alternateHue = kind === 'peony' || kind === 'glitter' ? random(31, 60) : random(-7, 8);
    const explosion = { remaining: count };
    this.explosions.push(explosion);

    for (let index = 0; index < count; index += 1) {
      const angle = Math.PI * 2 * (index / count + random(-spread, spread) / count);
      const willow = kind === 'willow';
      const glitter = kind === 'glitter' || kind === 'crackling' || Math.random() < (grand ? 0.22 : 0.13);
      let speed = radius / random(willow ? 40 : 32, willow ? 54 : 48);
      if (kind === 'peony') speed *= random(0.84, 1.2);
      if (kind === 'ring') speed *= random(0.96, 1.04);
      if (kind === 'willow') speed *= random(0.7, 0.97);
      const particle = this.particlePool.pop() || { tailX: new Float32Array(5), tailY: new Float32Array(5) };
      particle.x = particle.px = x;
      particle.y = particle.py = y;
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed;
      particle.hue = (hue + random(-alternateHue, alternateHue) + 360) % 360;
      particle.brightness = random(72, 100);
      particle.age = 0;
      particle.life = particleLife * random(0.76, 1.16);
      particle.gravity = (willow ? random(0.025, 0.055) : kind === 'ring' ? 0.014 : random(0.018, 0.035)) * this.scale;
      particle.drag = kind === 'willow' ? 0.986 : 0.978;
      particle.radius = random(0.8, kind === 'willow' ? 1.65 : 1.85) * this.scale;
      particle.glitter = glitter;
      particle.sparkle = random(0, Math.PI * 2);
      particle.kind = kind;
      particle.tailCount = 0;
      particle.explosion = explosion;
      this.particles.push(particle);
    }

    if (kind === 'crackling') {
      const breaks = this.lowPower ? 3 : 6;
      for (let index = 0; index < breaks; index += 1) {
        if (this.delayedBursts.length < 32) this.delayedBursts.push({ x: x + random(-radius * 0.42, radius * 0.42), y: y + random(-radius * 0.42, radius * 0.42), hue: hue + random(-12, 12), at: performance.now() + random(250, 620), kind: 'spark-crackle', grand: false });
      }
    }
    if (kind === 'multi-break') {
      const breaks = this.lowPower ? 2 : 3;
      for (let index = 0; index < breaks; index += 1) {
        const angle = (Math.PI * 2 * index) / breaks + random(-0.3, 0.3);
        if (this.delayedBursts.length < 32) this.delayedBursts.push({ x: x + Math.cos(angle) * radius * 0.4, y: y + Math.sin(angle) * radius * 0.4, hue: hue + random(-10, 10), at: performance.now() + random(260, 480), kind: 'peony', grand: false });
      }
    }
  }

  releaseParticle(particle) {
    const explosion = particle.explosion;
    if (explosion && --explosion.remaining <= 0) {
      const index = this.explosions.indexOf(explosion);
      if (index !== -1) this.explosions.splice(index, 1);
    }
    particle.explosion = null;
    particle.tailCount = 0;
    if (this.particlePool.length < this.maxParticles) this.particlePool.push(particle);
  }

  wake() {
    if (!this.raf && this.running && !document.hidden) this.raf = requestAnimationFrame(this.boundFrame);
  }

  frame(time) {
    this.raf = 0;
    if (!this.running || document.hidden || !this.ctx) return;
    const rawDelta = time - (this.lastFrame || time);
    if (rawDelta > 22) {
      this.slowFrameStreak += 1;
      if (this.slowFrameStreak >= 10) {
        const floor = this.tier === 'mobile' ? 180 : 300;
        const nextLimit = Math.max(floor, Math.floor(this.maxParticles * 0.8));
        this.slowFrameStreak = 0;
        if (nextLimit < this.maxParticles) {
          this.maxParticles = nextLimit;
          const overflow = this.particles.splice(0, Math.max(0, this.particles.length - this.maxParticles));
          overflow.forEach((particle) => this.releaseParticle(particle));
        }
      }
    } else {
      this.slowFrameStreak = Math.max(0, this.slowFrameStreak - 1);
    }
    const dt = Math.min(0.034, Math.max(0.001, rawDelta / 1000));
    const frameScale = dt * 60;
    const normalDrag = Math.pow(0.978, frameScale);
    const willowDrag = Math.pow(0.986, frameScale);
    this.lastFrame = time;
    const ctx = this.ctx;
    // Fade only pixels already drawn. Painting a translucent dark rect with
    // source-over leaves an opaque, accumulating veil and long ghost trails.
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalCompositeOperation = 'lighter';

    for (let index = this.delayedBursts.length - 1; index >= 0; index -= 1) {
      const burst = this.delayedBursts[index];
      if (time >= burst.at) {
        this.delayedBursts.splice(index, 1);
        this.explode(burst.x, burst.y, burst.hue, burst.grand, burst.kind);
      }
    }

    for (let index = this.rockets.length - 1; index >= 0; index -= 1) {
      const rocket = this.rockets[index];
      rocket.age += dt;
      rocket.x += rocket.vx * dt;
      rocket.y += rocket.vy * dt;
      for (let point = Math.min(rocket.trailCount, 7); point > 0; point -= 1) {
        rocket.trailX[point] = rocket.trailX[point - 1];
        rocket.trailY[point] = rocket.trailY[point - 1];
      }
      rocket.trailX[0] = rocket.x;
      rocket.trailY[0] = rocket.y;
      rocket.trailCount = Math.min(rocket.trailCount + 1, 3);
      this.drawRocket(rocket);
      if (rocket.age >= rocket.riseSeconds) {
        this.explode(rocket.x, rocket.y, rocket.hue, rocket.grand);
        this.rockets.splice(index, 1);
      }
    }

    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index];
      particle.age += dt;
      if (particle.age >= particle.life) {
        this.particles.splice(index, 1);
        this.releaseParticle(particle);
        continue;
      }
      particle.px = particle.x;
      particle.py = particle.y;
      const drag = particle.kind === 'willow' ? willowDrag : normalDrag;
      particle.vx *= drag;
      particle.vy = particle.vy * drag + particle.gravity * frameScale;
      particle.x += particle.vx * dt * 60;
      particle.y += particle.vy * dt * 60;
      for (let point = Math.min(particle.tailCount, 4); point > 0; point -= 1) {
        particle.tailX[point] = particle.tailX[point - 1];
        particle.tailY[point] = particle.tailY[point - 1];
      }
      particle.tailX[0] = particle.px;
      particle.tailY[0] = particle.py;
      particle.tailCount = Math.min(particle.tailCount + 1, particle.kind === 'willow' ? 5 : 3);
      this.drawParticle(particle, time);
    }

    ctx.globalCompositeOperation = 'source-over';
    const active = this.rockets.length + this.particles.length + this.delayedBursts.length;
    if (active || performance.now() - this.lastLaunch < (this.reducedMotion ? 1700 : 650)) this.raf = requestAnimationFrame(this.boundFrame);
  }

  drawRocket(rocket) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(rocket.x, rocket.y);
    for (let point = 0; point < rocket.trailCount; point += 1) ctx.lineTo(rocket.trailX[point], rocket.trailY[point]);
    ctx.lineWidth = 1.8 * this.scale;
    ctx.strokeStyle = `hsla(${rocket.hue}, 95%, 78%, 0.86)`;
    ctx.stroke();
  }

  drawParticle(particle, time) {
    const ctx = this.ctx;
    const life = 1 - particle.age / particle.life;
    const sparkle = particle.glitter ? 0.42 + Math.max(0, Math.sin(time * 0.018 + particle.sparkle)) * 0.58 : 1;
    const alpha = clamp(life * sparkle, 0, 1);
    ctx.beginPath();
    ctx.moveTo(particle.x, particle.y);
    for (let point = 0; point < particle.tailCount; point += 1) ctx.lineTo(particle.tailX[point], particle.tailY[point]);
    ctx.lineWidth = Math.max(0.75, particle.radius * (particle.kind === 'willow' ? 1.12 : 0.9));
    ctx.strokeStyle = `hsla(${particle.hue}, 100%, ${Math.min(100, particle.brightness + 8)}%, ${alpha * (particle.kind === 'willow' ? 0.72 : 0.86)})`;
    ctx.stroke();
  }
}
