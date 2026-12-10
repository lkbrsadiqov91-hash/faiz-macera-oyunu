import { TIERS } from "./questions.js";
import { sound } from "./audio.js";

/**
 * 2D HTML5 Canvas Platformer / Obstacle Runner Engine
 * Logical viewport: 960 x 360 (scaled responsively with DPR)
 */
export class GameCanvas {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.callbacks = callbacks;

    this.W = 960;
    this.H = 360;
    this.groundY = 286;

    this.tier = 1;
    this.level = 1;
    this.obstacleType = "gate";
    this.obstacleName = "";

    // State: 'idle' | 'running' | 'at_obstacle' | 'clearing' | 'victory'
    this.state = "idle";

    this.scrollX = 0;
    this.time = 0;
    this.shakeTimer = 0;
    this.shieldFlash = 0;

    // Player physics
    this.player = {
      x: 170,
      y: this.groundY,
      vy: 0,
      width: 44,
      height: 58,
      onGround: true,
      jumpsLeft: 1,
      runCycle: 0,
      dashFlash: 0
    };

    // Obstacle position in world screen-space
    this.obstacle = {
      x: 680,
      width: 78,
      height: 112,
      shattered: false,
      openProgress: 0
    };

    // Collectible % coins during approach
    this.coins = [];
    // Particles & floating texts
    this.particles = [];
    this.floatingTexts = [];
    // Background stars / clouds
    this.stars = Array.from({ length: 55 }, (_, i) => ({
      x: (i * 137) % this.W,
      y: 22 + ((i * 73) % 190),
      r: 1 + (i % 3) * 0.7,
      twinkle: i * 0.6
    }));

    this.clouds = Array.from({ length: 6 }, (_, i) => ({
      x: i * 190 + 40,
      y: 38 + (i % 3) * 34,
      scale: 0.75 + (i % 3) * 0.22,
      speed: 14 + (i % 2) * 8
    }));

    this.rafId = null;
    this.lastTs = 0;

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (rect && rect.width > 0) {
      this.canvas.width = Math.round(this.W * dpr);
      this.canvas.height = Math.round(this.H * dpr);
    } else {
      this.canvas.width = this.W;
      this.canvas.height = this.H;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const loop = (ts) => {
      const dt = Math.min((ts - this.lastTs) / 1000, 0.05);
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setupLevel(levelObj, tier) {
    this.level = levelObj.id;
    this.tier = tier;
    this.obstacleType = levelObj.obstacleType;
    this.obstacleName = levelObj.obstacleName;

    this.player.x = 150;
    this.player.y = this.groundY;
    this.player.vy = 0;
    this.player.onGround = true;
    this.player.jumpsLeft = tier >= 2 ? 2 : 1;
    this.player.dashFlash = 0;

    this.obstacle.x = 760;
    this.obstacle.shattered = false;
    this.obstacle.openProgress = 0;

    // Spawn 3 collectible % orbs along the runway
    this.coins = [
      { x: 340, y: this.groundY - 58, collected: false, bob: 0 },
      { x: 465, y: this.groundY - 102, collected: false, bob: 1.5 },
      { x: 585, y: this.groundY - 58, collected: false, bob: 3.0 }
    ];

    this.state = "running";
  }

  snapToObstacle() {
    if (this.state !== "running") return;
    this.obstacle.x = 640;
    this.player.x = 240;
    this.state = "at_obstacle";
    this.callbacks.onReachObstacle?.();
  }

  jump() {
    if (this.state === "idle" || this.state === "victory") return;
    if (this.player.jumpsLeft > 0) {
      this.player.vy = this.tier === 3 ? -540 : -500;
      this.player.onGround = false;
      this.player.jumpsLeft -= 1;
      sound.playJump();
      this.spawnParticles(this.player.x, this.player.y, TIERS[this.tier].accent, 8, 120);
    }
  }

  triggerWrongBump(shielded = false) {
    this.shakeTimer = 0.35;
    if (shielded) {
      this.shieldFlash = 0.6;
      this.spawnParticles(this.player.x + 15, this.player.y - 30, "#38bdf8", 18, 200);
      this.addFloatingText(this.player.x + 10, this.player.y - 75, "Qalxan Qorudu! 🛡️", "#38bdf8");
    } else {
      this.spawnParticles(this.obstacle.x, this.groundY - 50, "#f43f5e", 16, 180);
      this.addFloatingText(this.player.x + 10, this.player.y - 75, "Yenidən cəhd et!", "#fb7185");
    }
  }

  triggerClearObstacle(onFinished) {
    this.state = "clearing";
    this.onClearFinished = onFinished;
    this.player.dashFlash = 0.8;

    // Dramatic tier-based clear effect
    const tierColor = TIERS[this.tier].accent;
    if (this.obstacleType === "gap" || this.obstacleType === "spikes") {
      this.player.vy = -590;
      this.player.onGround = false;
    } else {
      this.obstacle.shattered = true;
      this.player.vy = -380;
      this.player.onGround = false;
    }

    this.spawnParticles(this.obstacle.x + 25, this.groundY - 55, tierColor, 36, 310);
    this.spawnParticles(this.obstacle.x + 25, this.groundY - 55, "#fde047", 20, 260);
    this.addFloatingText(this.obstacle.x, this.groundY - 125, "Maneə Aşıldı! ✓", "#4ade80");
  }

  triggerVictory() {
    this.state = "victory";
    this.tier = 3;
    this.player.x = this.W / 2 - 20;
    this.player.y = this.groundY;
    this.player.vy = 0;
    this.player.onGround = true;
    this.coins = [];
  }

  spawnParticles(x, y, color, count = 16, speed = 200) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.75) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 60,
        life: 0.45 + Math.random() * 0.55,
        maxLife: 1.0,
        size: 3 + Math.random() * 5,
        color
      });
    }
  }

  addFloatingText(x, y, text, color = "#fff") {
    this.floatingTexts.push({ x, y, text, color, life: 1.15 });
  }

  update(dt) {
    this.time += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.shieldFlash > 0) this.shieldFlash = Math.max(0, this.shieldFlash - dt);
    if (this.player.dashFlash > 0) this.player.dashFlash = Math.max(0, this.player.dashFlash - dt);

    // Clouds drift
    for (const c of this.clouds) {
      c.x -= c.speed * dt;
      if (c.x < -140) c.x = this.W + 120;
    }

    // Physics for player
    if (!this.player.onGround) {
      this.player.vy += 1350 * dt;
      this.player.y += this.player.vy * dt;
      if (this.player.y >= this.groundY) {
        this.player.y = this.groundY;
        this.player.vy = 0;
        this.player.onGround = true;
        this.player.jumpsLeft = this.tier >= 2 ? 2 : 1;
      }
    }

    if (this.state === "running") {
      const speed = 260;
      this.scrollX += speed * dt;
      this.obstacle.x -= speed * dt;
      this.player.x = Math.min(240, this.player.x + 80 * dt);
      this.player.runCycle += dt * 13;

      // Move and check coins
      for (const coin of this.coins) {
        if (coin.collected) continue;
        coin.x -= speed * dt;
        const dx = coin.x - this.player.x;
        const dy = coin.y - (this.player.y - 30);
        if (dx * dx + dy * dy < 38 * 38) {
          coin.collected = true;
          sound.playCoin();
          this.spawnParticles(coin.x, coin.y, "#fbbf24", 12, 160);
          this.addFloatingText(coin.x, coin.y - 18, "+15 ⚡", "#fde047");
          this.callbacks.onCollectCoin?.();
        }
      }

      if (this.obstacle.x <= 610) {
        this.obstacle.x = 610;
        this.state = "at_obstacle";
        this.callbacks.onReachObstacle?.();
      }
    } else if (this.state === "at_obstacle") {
      this.player.runCycle += dt * 4;
    } else if (this.state === "clearing") {
      const clearSpeed = 410;
      this.scrollX += clearSpeed * dt;
      this.obstacle.x -= clearSpeed * dt;
      this.obstacle.openProgress = Math.min(1, this.obstacle.openProgress + dt * 2.5);
      this.player.runCycle += dt * 16;

      if (Math.random() < 0.6) {
        this.spawnParticles(this.player.x - 16, this.player.y - 24, TIERS[this.tier].accent, 2, 70);
      }

      if (this.obstacle.x < -120) {
        this.state = "idle";
        const cb = this.onClearFinished;
        this.onClearFinished = null;
        cb?.();
      }
    } else if (this.state === "victory") {
      this.player.runCycle += dt * 8;
      if (this.player.onGround && Math.random() < 0.03) {
        this.player.vy = -420;
        this.player.onGround = false;
      }
      if (Math.random() < 0.14) {
        const colors = ["#fde047", "#38bdf8", "#f472b6", "#34d399", "#a78bfa"];
        this.spawnParticles(
          100 + Math.random() * (this.W - 200),
          50 + Math.random() * 140,
          colors[Math.floor(Math.random() * colors.length)],
          18,
          240
        );
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Update floating texts
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 42 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    const tierCfg = TIERS[this.tier] || TIERS[1];

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = this.shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Sky Background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.groundY);
    skyGrad.addColorStop(0, tierCfg.skyTop);
    skyGrad.addColorStop(1, tierCfg.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.W, this.H);

    // 2. Stars / Celestial bodies
    if (this.tier >= 2) {
      for (const s of this.stars) {
        const alpha = 0.35 + 0.55 * Math.abs(Math.sin(this.time * 2 + s.twinkle));
        ctx.fillStyle = this.tier === 3 ? `rgba(253, 224, 71, ${alpha})` : `rgba(186, 230, 253, ${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Bright sun in Tier 1
      ctx.fillStyle = "rgba(253, 224, 71, 0.2)";
      ctx.beginPath();
      ctx.arc(820, 74, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(820, 74, 32, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Clouds or Nebula bands
    this.drawClouds(ctx);

    // 4. Parallax Mountains / Hills
    this.drawParallaxHills(ctx, tierCfg);

    // 5. Ground
    this.drawGround(ctx, tierCfg);

    // 6. Coins
    for (const coin of this.coins) {
      if (!coin.collected) {
        this.drawCoin(ctx, coin);
      }
    }

    // 7. Obstacle
    if (this.state !== "victory" && this.obstacle.x > -120 && this.obstacle.x < this.W + 120) {
      this.drawObstacle(ctx, tierCfg);
    }

    // 8. Character (Evolved by Tier!)
    this.drawCharacter(ctx, tierCfg);

    // 9. Particles & Floating Text
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.font = "bold 17px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  drawClouds(ctx) {
    ctx.fillStyle =
      this.tier === 1
        ? "rgba(255,255,255,0.22)"
        : this.tier === 2
        ? "rgba(168,85,247,0.16)"
        : "rgba(245,158,11,0.12)";
    for (const c of this.clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.scale, c.scale);
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.arc(24, -6, 26, 0, Math.PI * 2);
      ctx.arc(52, 0, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawParallaxHills(ctx, tierCfg) {
    const offsetFar = (this.scrollX * 0.2) % 320;
    ctx.fillStyle =
      this.tier === 1
        ? "rgba(16, 185, 129, 0.28)"
        : this.tier === 2
        ? "rgba(56, 189, 248, 0.16)"
        : "rgba(168, 85, 247, 0.22)";
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    for (let x = -320; x <= this.W + 320; x += 160) {
      const px = x - offsetFar;
      if (this.tier === 1) {
        ctx.quadraticCurveTo(px + 80, this.groundY - 95, px + 160, this.groundY);
      } else {
        ctx.lineTo(px + 80, this.groundY - 105);
        ctx.lineTo(px + 160, this.groundY);
      }
    }
    ctx.closePath();
    ctx.fill();

    // Near silhouettes
    const offsetNear = (this.scrollX * 0.45) % 240;
    ctx.fillStyle =
      this.tier === 1
        ? "rgba(5, 150, 105, 0.45)"
        : this.tier === 2
        ? "rgba(30, 64, 175, 0.42)"
        : "rgba(88, 28, 135, 0.45)";
    ctx.beginPath();
    ctx.moveTo(0, this.groundY);
    for (let x = -240; x <= this.W + 240; x += 120) {
      const px = x - offsetNear;
      ctx.lineTo(px + 60, this.groundY - 56);
      ctx.lineTo(px + 120, this.groundY);
    }
    ctx.closePath();
    ctx.fill();
  }

  drawGround(ctx, tierCfg) {
    // Check if obstacle is a gap
    const isGap = this.obstacleType === "gap" && this.state !== "victory" && !this.obstacle.shattered;
    const gapStart = this.obstacle.x - 10;
    const gapEnd = this.obstacle.x + 100;

    // Ground base
    ctx.fillStyle = tierCfg.groundColor;
    ctx.fillRect(0, this.groundY, this.W, this.H - this.groundY);

    // Top turf / energy strip
    ctx.fillStyle = tierCfg.grassColor;
    ctx.fillRect(0, this.groundY, this.W, 10);

    // Scrolling ground tiles
    const tileOff = this.scrollX % 60;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let x = -60; x < this.W + 60; x += 60) {
      ctx.fillRect(x - tileOff, this.groundY + 20, 32, 6);
    }

    // Draw chasm if gap obstacle
    if (isGap) {
      const gGrad = ctx.createLinearGradient(0, this.groundY, 0, this.H);
      gGrad.addColorStop(0, "#020617");
      gGrad.addColorStop(1, "#0f172a");
      ctx.fillStyle = gGrad;
      ctx.fillRect(gapStart, this.groundY, gapEnd - gapStart, this.H - this.groundY);
    }
  }

  drawCoin(ctx, coin) {
    const cy = coin.y + Math.sin(this.time * 4 + coin.bob) * 6;
    ctx.save();
    ctx.translate(coin.x, cy);
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#fffbeb";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("%", 0, 1);
    ctx.restore();
  }

  drawObstacle(ctx, tierCfg) {
    if (this.obstacle.shattered) return;
    const x = this.obstacle.x;
    const gy = this.groundY;

    ctx.save();
    const pulse = 0.8 + 0.2 * Math.sin(this.time * 5);

    if (this.obstacleType === "gap") {
      // Warning beacons on edges of chasm
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(x - 16, gy - 34, 8, 34);
      ctx.fillRect(x + 98, gy - 34, 8, 34);
      ctx.fillStyle = `rgba(251, 113, 133, ${pulse})`;
      ctx.beginPath();
      ctx.arc(x - 12, gy - 38, 7, 0, Math.PI * 2);
      ctx.arc(x + 102, gy - 38, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.obstacleType === "spikes") {
      ctx.fillStyle = "#e11d48";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 22, gy);
        ctx.lineTo(x + i * 22 + 11, gy - 44);
        ctx.lineTo(x + i * 22 + 22, gy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "#fda4af";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (this.obstacleType === "boss") {
      // Grand Boss Fortress Gate
      const grad = ctx.createLinearGradient(x, gy - 135, x + 84, gy);
      grad.addColorStop(0, tierCfg.accent);
      grad.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, gy - 135, 84, 135, [14, 14, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Crown emblem
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 26px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("👑", x + 42, gy - 92);
    } else {
      // Gate or Energy Barrier
      const h = this.obstacleType === "gate" ? 116 : 98;
      const grad = ctx.createLinearGradient(x, gy - h, x, gy);
      grad.addColorStop(0, tierCfg.color);
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, gy - h, 68, h, [10, 10, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = tierCfg.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Floating % Lock indicator above obstacle
    const badgeY = gy - (this.obstacleType === "boss" ? 156 : 134) + Math.sin(this.time * 4) * 5;
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.beginPath();
    ctx.arc(x + 38, badgeY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("%?", x + 38, badgeY + 1);

    ctx.restore();
  }

  drawCharacter(ctx, tierCfg) {
    const px = this.player.x;
    const py = this.player.y;
    const bob = this.player.onGround ? Math.abs(Math.sin(this.player.runCycle)) * 4 : 0;
    const legSwing = this.player.onGround ? Math.sin(this.player.runCycle) * 10 : 8;

    ctx.save();
    ctx.translate(px, py - bob);

    // Ground shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, bob + 2, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tier 2 & 3 aura
    if (this.tier >= 2) {
      const auraR = this.tier === 3 ? 42 : 34;
      const aGrad = ctx.createRadialGradient(0, -30, 8, 0, -30, auraR);
      aGrad.addColorStop(0, this.tier === 3 ? "rgba(251, 191, 36, 0.35)" : "rgba(56, 189, 248, 0.3)");
      aGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.arc(0, -30, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shield flash ring
    if (this.shieldFlash > 0) {
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -30, 38, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Tier 3 Golden Wings / Tier 2 Cape
    if (this.tier === 3) {
      ctx.fillStyle = "#f59e0b";
      const wingFlap = Math.sin(this.time * 10) * 6;
      ctx.beginPath();
      ctx.moveTo(-8, -36);
      ctx.quadraticCurveTo(-36, -54 + wingFlap, -32, -20);
      ctx.closePath();
      ctx.fill();
    } else if (this.tier === 2) {
      ctx.fillStyle = "#a855f7";
      ctx.beginPath();
      ctx.moveTo(-8, -38);
      ctx.lineTo(-30 - Math.sin(this.time * 9) * 4, -14);
      ctx.lineTo(-8, -16);
      ctx.closePath();
      ctx.fill();
    } else {
      // Tier 1 Scarf
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.moveTo(-6, -38);
      ctx.lineTo(-24, -32 + Math.sin(this.time * 10) * 3);
      ctx.lineTo(-22, -25);
      ctx.closePath();
      ctx.fill();
    }

    // Legs
    ctx.strokeStyle = this.tier === 3 ? "#fef08a" : this.tier === 2 ? "#7dd3fc" : "#0f172a";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4 - legSwing, 0);
    ctx.moveTo(4, -14);
    ctx.lineTo(4 + legSwing, 0);
    ctx.stroke();

    // Torso
    ctx.fillStyle = this.tier === 3 ? "#ec4899" : this.tier === 2 ? "#0284c7" : "#10b981";
    ctx.beginPath();
    ctx.roundRect(-13, -40, 26, 28, 8);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Chest % emblem
    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("%", 0, -26);

    // Head
    ctx.fillStyle = this.tier === 3 ? "#fef3c7" : this.tier === 2 ? "#e0f2fe" : "#fde68a";
    ctx.beginPath();
    ctx.arc(0, -52, 13, 0, Math.PI * 2);
    ctx.fill();

    // Headgear by Tier
    if (this.tier === 1) {
      // Explorer cap
      ctx.fillStyle = "#047857";
      ctx.beginPath();
      ctx.arc(0, -55, 13, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(0, -56, 16, 4);
    } else if (this.tier === 2) {
      // Cyber Knight Visor
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(-2, -56, 15, 7, 3);
      ctx.fill();
    } else {
      // Master Crown
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(-10, -63);
      ctx.lineTo(-7, -73);
      ctx.lineTo(0, -66);
      ctx.lineTo(7, -73);
      ctx.lineTo(10, -63);
      ctx.closePath();
      ctx.fill();
    }

    // Eye (when Tier 1 or Tier 3)
    if (this.tier !== 2) {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(5, -51, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tier 3 orbiting star
    if (this.tier === 3) {
      const ox = Math.cos(this.time * 4) * 28;
      const oy = -34 + Math.sin(this.time * 4) * 14;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
