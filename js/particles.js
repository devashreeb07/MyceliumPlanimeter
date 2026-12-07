/**
 * Subterranean Fungal Environment & Particle System
 * Renders the cavern backdrop, glowing background mushrooms, floating spores,
 * and transient burst/ripple effects.
 */
export class ParticleSystem {
  constructor() {
    this.ambientSpores = [];
    this.burstParticles = [];
    this.ripples = [];
    this.mushrooms = [];
    this.width = 1280;
    this.height = 720;
    this.time = 0;
  }

  init(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.seedEnvironment();
  }

  resize(width, height) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (this.ambientSpores.length === 0) {
      this.seedEnvironment();
    } else {
      for (const s of this.ambientSpores) {
        s.x = (s.rx ?? Math.random()) * this.width;
        s.y = (s.ry ?? Math.random()) * this.height;
      }
      this.buildMushrooms();
    }
  }

  seedEnvironment() {
    this.ambientSpores = [];
    const count = 48;
    const palette = [
      'rgba(34, 211, 238, 0.75)',
      'rgba(52, 211, 153, 0.65)',
      'rgba(168, 85, 247, 0.6)',
      'rgba(103, 232, 249, 0.55)'
    ];
    for (let i = 0; i < count; i++) {
      const rx = Math.random();
      const ry = Math.random();
      this.ambientSpores.push({
        rx,
        ry,
        x: rx * this.width,
        y: ry * this.height,
        radius: 1.2 + Math.random() * 2.6,
        vx: (Math.random() - 0.5) * 14,
        vy: -6 - Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        wobbleFreq: 0.8 + Math.random() * 1.4,
        color: palette[i % palette.length]
      });
    }
    this.buildMushrooms();
  }

  buildMushrooms() {
    this.mushrooms = [];
    const positions = [
      { xRatio: 0.06, yOffset: 18, scale: 1.05, hue: 'cyan' },
      { xRatio: 0.13, yOffset: 10, scale: 0.72, hue: 'violet' },
      { xRatio: 0.86, yOffset: 14, scale: 0.9, hue: 'emerald' },
      { xRatio: 0.94, yOffset: 22, scale: 1.15, hue: 'cyan' },
      { xRatio: 0.5, yOffset: 8, scale: 0.65, hue: 'violet' }
    ];
    for (let i = 0; i < positions.length; i++) {
      const p = positions[i];
      this.mushrooms.push({
        x: this.width * p.xRatio,
        y: this.height - p.yOffset,
        scale: p.scale,
        hue: p.hue,
        phase: i * 1.3
      });
    }
  }

  spawnCaptureBurst(x, y, color = '#34d399', count = 24) {
    this.ripples.push({
      x,
      y,
      radius: 10,
      maxRadius: 110,
      alpha: 0.9,
      color
    });
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 45 + Math.random() * 115;
      this.burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1,
        radius: 2 + Math.random() * 3,
        color
      });
    }
  }

  spawnCollisionBurst(x, y) {
    this.spawnCaptureBurst(x, y, '#f43f5e', 28);
  }

  spawnVictoryConfetti(width, height) {
    const colors = ['#22d3ee', '#34d399', '#a855f7', '#f59e0b'];
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * width;
      const y = height * 0.35 + Math.random() * height * 0.3;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const speed = 70 + Math.random() * 180;
      this.burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.4 + Math.random() * 1.1,
        maxLife: 2.5,
        radius: 2.5 + Math.random() * 3.5,
        color: colors[i % colors.length]
      });
    }
  }

  update(dt) {
    this.time += dt;

    for (const s of this.ambientSpores) {
      s.x += (s.vx + Math.sin(this.time * s.wobbleFreq + s.phase) * 9) * dt;
      s.y += s.vy * dt;
      if (s.y < -12) {
        s.y = this.height + 12;
        s.x = Math.random() * this.width;
      }
      if (s.x < -12) s.x = this.width + 12;
      if (s.x > this.width + 12) s.x = -12;
      s.rx = s.x / this.width;
      s.ry = s.y / this.height;
    }

    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.25, dt);
      p.vy *= Math.pow(0.25, dt);
      p.life -= dt;
      if (p.life <= 0) {
        this.burstParticles.splice(i, 1);
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += 190 * dt;
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
      if (r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }
  }

  renderBackground(ctx) {
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.42,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78
    );
    grad.addColorStop(0, '#101b33');
    grad.addColorStop(0.55, '#09101f');
    grad.addColorStop(1, '#04070e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle cavern strata & fungal veins
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.04)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const baseY = this.height * (0.2 + i * 0.22);
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= this.width; x += 120) {
        const y = baseY + Math.sin(x * 0.005 + i * 1.7 + this.time * 0.15) * 18;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    this.renderMushrooms(ctx);
  }

  renderMushrooms(ctx) {
    const colors = {
      cyan: { cap: '#0891b2', glow: 'rgba(34, 211, 238, 0.26)', rim: '#67e8f9' },
      violet: { cap: '#7e22ce', glow: 'rgba(168, 85, 247, 0.24)', rim: '#d8b4fe' },
      emerald: { cap: '#059669', glow: 'rgba(52, 211, 153, 0.24)', rim: '#6ee7b7' }
    };

    for (const m of this.mushrooms) {
      const c = colors[m.hue] || colors.cyan;
      const pulse = 0.75 + 0.25 * Math.sin(this.time * 1.8 + m.phase);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.scale(m.scale, m.scale);

      // Ambient glow halo
      const halo = ctx.createRadialGradient(0, -34, 4, 0, -34, 54);
      halo.addColorStop(0, c.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(0, -34, 54, 0, Math.PI * 2);
      ctx.fill();

      // Stem
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(4, -12, 0, -32);
      ctx.stroke();

      // Cap
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = c.cap;
      ctx.beginPath();
      ctx.ellipse(0, -34, 24, 13, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();

      // Rim bioluminescence
      ctx.strokeStyle = c.rim;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.55 * pulse;
      ctx.beginPath();
      ctx.ellipse(0, -34, 23, 4, 0, 0, Math.PI);
      ctx.stroke();

      ctx.restore();
    }
  }

  renderForeground(ctx) {
    // Floating ambient spores
    for (const s of this.ambientSpores) {
      const pulse = 0.45 + 0.55 * Math.sin(this.time * 2.2 + s.phase);
      ctx.save();
      ctx.globalAlpha = pulse * 0.75;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Expanding ripples
    for (const r of this.ripples) {
      ctx.save();
      ctx.globalAlpha = r.alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Burst particles
    for (const p of this.burstParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}
