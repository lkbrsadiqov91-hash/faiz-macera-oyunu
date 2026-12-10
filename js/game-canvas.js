import { TIERS } from "./questions.js";
import { sound } from "./audio.js";

/**
 * Manual-Control 2D Platformer / Obstacle Adventure Engine
 * Supports: Left/Right movement, Jump (Double Jump Tier 2+), Crouch/Duck,
 * Physical low/overhead/gap/patrol obstacles, Shield pickups, % Energy coins,
 * Camera follow, and Percentage Checkpoint Gate per level (1..30).
 */
export class GameCanvas {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.callbacks = callbacks;

    this.W = 960;
    this.H = 400;
    this.groundY = 326;
    this.worldWidth = 1850;
    this.cameraX = 0;

    this.tier = 1;
    this.level = 1;
    this.obstacleType = "gate";
    this.hasShield = false;

    // 'idle' | 'playing' | 'at_gate' | 'clearing' | 'gameover' | 'victory'
    this.state = "idle";

    this.input = {
      left: false,
      right: false,
      crouch: false
    };

    this.time = 0;
    this.shakeTimer = 0;
    this.invulnTimer = 0;
    this.shieldFlash = 0;

    this.player = {
      x: 110,
      y: this.groundY,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      crouching: false,
      jumpsLeft: 1,
      maxJumps: 1,
      runCycle: 0,
      lastSafeX: 110
    };

    this.platforms = [];
    this.hazards = [];
    this.gaps = [];
    this.coins = [];
    this.shields = [];
    this.gate = { x: 1680, shattered: false };

    this.particles = [];
    this.floatingTexts = [];

    this.stars = Array.from({ length: 65 }, (_, i) => ({
      x: (i * 157) % 2400,
      y: 20 + ((i * 83) % 210),
      r: 1 + (i % 3) * 0.7,
      twinkle: i * 0.55
    }));

    this.clouds = Array.from({ length: 9 }, (_, i) => ({
      x: i * 260 + 50,
      y: 42 + (i % 3) * 34,
      scale: 0.75 + (i % 3) * 0.22,
      speed: 10 + (i % 2) * 7
    }));

    this.rafId = null;
    this.lastTs = 0;

    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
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

  setInput(key, active) {
    this.input[key] = active;
    if (key === "crouch" && active && this.state === "playing" && !this.player.crouching) {
      sound.playCrouch();
    }
  }

  clearInputs() {
    this.input.left = false;
    this.input.right = false;
    this.input.crouch = false;
  }

  setShieldActive(active) {
    this.hasShield = active;
  }

  jump() {
    if (this.state !== "playing") return;
    if (this.isUnderOverhead()) return;

    if (this.player.jumpsLeft > 0) {
      const isDouble = !this.player.onGround;
      const baseVy = this.tier === 1 ? -575 : this.tier === 2 ? -595 : -620;
      this.player.vy = isDouble ? baseVy * 0.92 : baseVy;
      this.player.onGround = false;
      this.player.crouching = false;
      this.player.jumpsLeft -= 1;
      sound.playJump(isDouble);
      this.spawnParticles(this.player.x, this.player.y, TIERS[this.tier].accent, 9, 130);
    }
  }

  /**
   * Procedurally builds a balanced, deterministic obstacle course for levels 1..30
   */
  setupLevel(levelObj, tier, hasShield = false) {
    this.level = levelObj.id;
    this.tier = tier;
    this.obstacleType = levelObj.obstacleType;
    this.hasShield = hasShield;
    this.clearInputs();

    this.worldWidth = 1780 + Math.min(levelObj.id, 30) * 14;
    this.cameraX = 0;
    this.invulnTimer = 0.8;
    this.shakeTimer = 0;
    this.shieldFlash = 0;

    this.player.x = 110;
    this.player.y = this.groundY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 1;
    this.player.onGround = true;
    this.player.crouching = false;
    this.player.maxJumps = tier >= 2 ? 2 : 1;
    this.player.jumpsLeft = this.player.maxJumps;
    this.player.lastSafeX = 110;

    this.gate = {
      x: this.worldWidth - 165,
      shattered: false
    };

    this.buildCourse(levelObj.id, tier);
    this.state = "playing";
  }

  buildCourse(lvl, tier) {
    this.platforms = [];
    this.hazards = [];
    this.gaps = [];
    this.coins = [];
    this.shields = [];

    // Choose obstacle rhythm deterministically per level so all mechanics shine from Level 1!
    const seg1X = 410;
    const seg2X = 760;
    const seg3X = 1120;
    const seg4X = 1440;

    // Obstacle 1: Low jump obstacle (spikes or gap)
    if (lvl % 2 === 1) {
      this.hazards.push({
        kind: "spikes",
        x: seg1X,
        y: this.groundY,
        w: 58,
        h: 32
      });
      this.coins.push({ x: seg1X + 29, y: this.groundY - 92, collected: false, bob: 0 });
    } else {
      this.gaps.push({ x: seg1X - 10, w: 112 + tier * 8 });
      this.coins.push({ x: seg1X + 48, y: this.groundY - 88, collected: false, bob: 0.7 });
    }

    // Platform + Shield pickup mid-course (on most levels)
    const platY = this.groundY - 82;
    this.platforms.push({ x: 565, y: platY, w: 120, h: 16 });
    this.coins.push({ x: 600, y: platY - 28, collected: false, bob: 1.4 });
    if (!this.hasShield && (lvl === 1 || lvl % 2 === 1 || tier >= 2)) {
      this.shields.push({ x: 650, y: platY - 30, collected: false, bob: 0.4 });
    }

    // Obstacle 2: Overhead beam (MUST CROUCH under!)
    this.hazards.push({
      kind: "overhead",
      x: seg2X,
      y: 0,
      w: 110,
      bottomY: this.groundY - 38, // 38px clearance: standing (52px) hits, crouching (28px) passes!
      showHint: lvl <= 3
    });
    this.coins.push({ x: seg2X + 55, y: this.groundY - 20, collected: false, bob: 2.1 });

    // Obstacle 3: Moving patrol / spikes / gap depending on level & tier
    if (tier === 1 && lvl < 5) {
      this.hazards.push({
        kind: "spikes",
        x: seg3X,
        y: this.groundY,
        w: 62,
        h: 32
      });
      this.coins.push({ x: seg3X + 31, y: this.groundY - 95, collected: false, bob: 2.8 });
    } else if (lvl % 3 === 0) {
      // Gap with high platform option
      this.gaps.push({ x: seg3X, w: 125 + tier * 10 });
      this.platforms.push({ x: seg3X + 20, y: this.groundY - 76, w: 92, h: 16 });
      this.coins.push({ x: seg3X + 66, y: this.groundY - 108, collected: false, bob: 2.8 });
    } else {
      // Moving patrol drone
      const speed = 75 + tier * 28 + (lvl % 5) * 8;
      this.hazards.push({
        kind: "patrol",
        x: seg3X,
        y: this.groundY - 32,
        w: 42,
        h: 32,
        minX: seg3X - 80,
        maxX: seg3X + 95,
        vx: speed
      });
      this.coins.push({ x: seg3X + 10, y: this.groundY - 102, collected: false, bob: 2.8 });
    }

    // Obstacle 4 (Tier 2 & 3, and Level 6+): Flying drone or extra overhead/spikes before gate
    if (lvl >= 5) {
      if (lvl % 2 === 0) {
        const flySpeed = 90 + tier * 26;
        this.hazards.push({
          kind: "flyer",
          x: seg4X,
          y: this.groundY - 64,
          w: 44,
          h: 26,
          minX: seg4X - 95,
          maxX: seg4X + 75,
          vx: -flySpeed
        });
        this.coins.push({ x: seg4X - 15, y: this.groundY - 22, collected: false, bob: 3.3 });
      } else {
        this.hazards.push({
          kind: "overhead",
          x: seg4X - 30,
          y: 0,
          w: 98,
          bottomY: this.groundY - 38,
          showHint: false
        });
        this.coins.push({ x: seg4X + 19, y: this.groundY - 20, collected: false, bob: 3.3 });
      }
    }
  }

  isUnderOverhead() {
    const px = this.player.x;
    for (const h of this.hazards) {
      if (h.kind === "overhead") {
        if (px + 12 > h.x && px - 12 < h.x + h.w && this.player.y > h.bottomY) {
          return true;
        }
      }
    }
    return false;
  }

  isOverGap(x) {
    for (const g of this.gaps) {
      if (x > g.x + 10 && x < g.x + g.w - 10) return g;
    }
    return null;
  }

  getPlayerBox() {
    const halfW = 13;
    const h = this.player.crouching ? 28 : 52;
    return {
      left: this.player.x - halfW,
      right: this.player.x + halfW,
      top: this.player.y - h,
      bottom: this.player.y
    };
  }

  boxesOverlap(a, b) {
    return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  triggerWrongBump(shielded = false) {
    this.shakeTimer = 0.35;
    if (shielded) {
      this.shieldFlash = 0.7;
      this.spawnParticles(this.player.x, this.player.y - 30, "#38bdf8", 22, 220);
      this.addFloatingText(this.player.x, this.player.y - 76, "Qalxan Qorudu! 🛡️", "#38bdf8");
    } else {
      this.spawnParticles(this.player.x, this.player.y - 30, "#f43f5e", 20, 210);
      this.addFloatingText(this.player.x, this.player.y - 76, "-1 ❤️", "#fb7185");
    }
  }

  triggerClearGate(onFinished) {
    this.state = "clearing";
    this.gate.shattered = true;
    this.onClearFinished = onFinished;

    const tierColor = TIERS[this.tier].accent;
    this.spawnParticles(this.gate.x + 35, this.groundY - 65, tierColor, 40, 320);
    this.spawnParticles(this.gate.x + 35, this.groundY - 65, "#fde047", 24, 270);
    this.addFloatingText(this.gate.x + 25, this.groundY - 130, "Qapı Açıldı! ✓", "#4ade80");

    this.player.vy = -340;
    this.player.onGround = false;
  }

  triggerGameOver() {
    this.state = "gameover";
    this.clearInputs();
    this.shakeTimer = 0.5;
    this.spawnParticles(this.player.x, this.player.y - 28, "#f43f5e", 35, 250);
  }

  triggerVictory() {
    this.state = "victory";
    this.tier = 3;
    this.clearInputs();
    this.cameraX = 0;
    this.player.x = this.W / 2;
    this.player.y = this.groundY;
    this.player.vy = 0;
    this.player.onGround = true;
    this.player.crouching = false;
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
        size: 3 + Math.random() * 4.5,
        color
      });
    }
  }

  addFloatingText(x, y, text, color = "#fff") {
    this.floatingTexts.push({ x, y, text, color, life: 1.2 });
  }

  update(dt) {
    this.time += dt;
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.shieldFlash > 0) this.shieldFlash = Math.max(0, this.shieldFlash - dt);

    for (const c of this.clouds) {
      c.x -= c.speed * dt;
      if (c.x < -160) c.x = this.worldWidth + 140;
    }

    if (this.state === "playing") {
      this.updatePlaying(dt);
    } else if (this.state === "clearing") {
      this.player.x += 260 * dt;
      this.player.runCycle += dt * 15;
      if (!this.player.onGround) {
        this.player.vy += 1350 * dt;
        this.player.y += this.player.vy * dt;
        if (this.player.y >= this.groundY) {
          this.player.y = this.groundY;
          this.player.vy = 0;
          this.player.onGround = true;
        }
      }
      if (this.player.x >= this.gate.x + 120) {
        this.state = "idle";
        const cb = this.onClearFinished;
        this.onClearFinished = null;
        cb?.();
      }
    } else if (this.state === "victory") {
      this.player.runCycle += dt * 8;
      if (this.player.onGround && Math.random() < 0.03) {
        this.player.vy = -440;
        this.player.onGround = false;
      }
      if (!this.player.onGround) {
        this.player.vy += 1250 * dt;
        this.player.y += this.player.vy * dt;
        if (this.player.y >= this.groundY) {
          this.player.y = this.groundY;
          this.player.vy = 0;
          this.player.onGround = true;
        }
      }
      if (Math.random() < 0.16) {
        const colors = ["#fde047", "#38bdf8", "#f472b6", "#34d399", "#a78bfa"];
        this.spawnParticles(
          80 + Math.random() * (this.W - 160),
          45 + Math.random() * 140,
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
      ft.y -= 40 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  updatePlaying(dt) {
    const moveSpeed = this.tier === 1 ? 290 : this.tier === 2 ? 320 : 345;
    const speedFactor = this.player.crouching ? 0.72 : 1;

    let vx = 0;
    if (this.input.left) {
      vx -= moveSpeed * speedFactor;
      this.player.facing = -1;
    }
    if (this.input.right) {
      vx += moveSpeed * speedFactor;
      this.player.facing = 1;
    }

    this.player.vx = vx;
    this.player.x = Math.max(36, Math.min(this.gate.x + 15, this.player.x + vx * dt));

    if (Math.abs(vx) > 5 && this.player.onGround) {
      this.player.runCycle += dt * 14;
    } else if (this.player.onGround) {
      this.player.runCycle += dt * 2.5;
    }

    // Crouch handling (stay crouched if under overhead barrier!)
    const underOverhead = this.isUnderOverhead();
    if (this.player.onGround) {
      this.player.crouching = this.input.crouch || underOverhead;
    } else {
      this.player.crouching = this.input.crouch;
      if (this.input.crouch && this.player.vy < 260) {
        this.player.vy += 900 * dt; // fast-fall when holding crouch in air
      }
    }

    // Save safe position on solid ground
    if (this.player.onGround && !this.isOverGap(this.player.x)) {
      let safe = true;
      for (const h of this.hazards) {
        if (Math.abs(this.player.x - (h.x + (h.w || 40) / 2)) < 75) safe = false;
      }
      if (safe) this.player.lastSafeX = this.player.x;
    }

    // Gravity & platform collision
    const prevY = this.player.y;
    const overGap = this.isOverGap(this.player.x);

    if (!this.player.onGround || overGap) {
      this.player.vy += 1450 * dt;
      this.player.y += this.player.vy * dt;
    }

    let landed = false;

    // Check elevated platforms (one-way from above)
    if (this.player.vy >= 0) {
      for (const p of this.platforms) {
        if (
          this.player.x + 12 > p.x &&
          this.player.x - 12 < p.x + p.w &&
          prevY <= p.y + 6 &&
          this.player.y >= p.y
        ) {
          this.player.y = p.y;
          this.player.vy = 0;
          this.player.onGround = true;
          this.player.jumpsLeft = this.player.maxJumps;
          landed = true;
          break;
        }
      }
    }

    // Check solid ground
    if (!landed && !overGap && this.player.y >= this.groundY) {
      this.player.y = this.groundY;
      this.player.vy = 0;
      this.player.onGround = true;
      this.player.jumpsLeft = this.player.maxJumps;
      landed = true;
    }

    if (!landed && this.player.y < this.groundY) {
      this.player.onGround = false;
    }

    // Fall into chasm / pit
    if (this.player.y > this.H + 35) {
      this.handlePitFall();
      return;
    }

    // Update moving hazards
    for (const h of this.hazards) {
      if (h.kind === "patrol" || h.kind === "flyer") {
        h.x += h.vx * dt;
        if (h.x <= h.minX) {
          h.x = h.minX;
          h.vx = Math.abs(h.vx);
        } else if (h.x >= h.maxX) {
          h.x = h.maxX;
          h.vx = -Math.abs(h.vx);
        }
      }
    }

    // Check coins
    const pCenterY = this.player.y - (this.player.crouching ? 15 : 28);
    for (const coin of this.coins) {
      if (coin.collected) continue;
      const dx = coin.x - this.player.x;
      const dy = coin.y - pCenterY;
      if (dx * dx + dy * dy < 32 * 32) {
        coin.collected = true;
        sound.playCoin();
        this.spawnParticles(coin.x, coin.y, "#fbbf24", 12, 160);
        this.addFloatingText(coin.x, coin.y - 16, "+1 ⚡", "#fde047");
        this.callbacks.onCollectCoin?.();
      }
    }

    // Check shield orbs
    for (const sh of this.shields) {
      if (sh.collected) continue;
      const dx = sh.x - this.player.x;
      const dy = sh.y - pCenterY;
      if (dx * dx + dy * dy < 34 * 34) {
        sh.collected = true;
        sound.playShieldPickup();
        this.spawnParticles(sh.x, sh.y, "#38bdf8", 18, 190);
        this.addFloatingText(sh.x, sh.y - 18, "Qalxan Aktiv! 🛡️", "#7dd3fc");
        this.callbacks.onCollectShield?.();
      }
    }

    // Check hazard collisions
    if (this.invulnTimer <= 0) {
      const pBox = this.getPlayerBox();
      for (const h of this.hazards) {
        let hBox;
        if (h.kind === "overhead") {
          hBox = {
            left: h.x + 6,
            right: h.x + h.w - 6,
            top: 0,
            bottom: h.bottomY
          };
        } else if (h.kind === "spikes") {
          hBox = {
            left: h.x + 7,
            right: h.x + h.w - 7,
            top: h.y - h.h + 6,
            bottom: h.y
          };
        } else {
          hBox = {
            left: h.x + 5,
            right: h.x + h.w - 5,
            top: h.y + 4,
            bottom: h.y + h.h - 2
          };
        }

        if (this.boxesOverlap(pBox, hBox)) {
          this.handleHazardCollision();
          break;
        }
      }
    }

    // Smooth follow camera
    const targetCam = Math.max(0, Math.min(this.worldWidth - this.W, this.player.x - this.W * 0.34));
    this.cameraX += (targetCam - this.cameraX) * Math.min(1, dt * 8);

    // Check reaching Checkpoint Gate
    if (this.player.x >= this.gate.x - 24) {
      this.state = "at_gate";
      this.clearInputs();
      this.callbacks.onReachObstacle?.();
    }
  }

  handleHazardCollision() {
    this.invulnTimer = 1.4;
    this.shakeTimer = 0.32;
    this.player.vy = -290;
    this.player.onGround = false;
    this.callbacks.onHazardHit?.();
  }

  handlePitFall() {
    this.invulnTimer = 1.4;
    this.shakeTimer = 0.35;
    this.player.x = Math.max(60, this.player.lastSafeX - 20);
    this.player.y = this.groundY - 40;
    this.player.vy = -220;
    this.player.onGround = false;
    this.callbacks.onHazardHit?.("gap");
  }

  render() {
    const ctx = this.ctx;
    const tierCfg = TIERS[this.tier] || TIERS[1];

    ctx.save();
    if (this.shakeTimer > 0) {
      const mag = this.shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.groundY);
    skyGrad.addColorStop(0, tierCfg.skyTop);
    skyGrad.addColorStop(1, tierCfg.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.W, this.H);

    // 2. Parallax Stars / Sun
    if (this.tier >= 2) {
      for (const s of this.stars) {
        const sx = ((s.x - this.cameraX * 0.15) % this.W + this.W) % this.W;
        const alpha = 0.35 + 0.55 * Math.abs(Math.sin(this.time * 2 + s.twinkle));
        ctx.fillStyle = this.tier === 3 ? `rgba(253,224,71,${alpha})` : `rgba(186,230,253,${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = "rgba(253, 224, 71, 0.22)";
      ctx.beginPath();
      ctx.arc(820 - this.cameraX * 0.05, 76, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(820 - this.cameraX * 0.05, 76, 32, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Parallax Hills
    this.drawParallaxHills(ctx);

    // World Space Transform
    ctx.save();
    ctx.translate(-this.cameraX, 0);

    // 4. Clouds
    this.drawClouds(ctx);

    // 5. Ground & Chasms
    this.drawGround(ctx, tierCfg);

    // 6. Platforms
    for (const p of this.platforms) {
      ctx.fillStyle = tierCfg.groundColor;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.fillStyle = tierCfg.grassColor;
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.w, 6, [6, 6, 0, 0]);
      ctx.fill();
    }

    // 7. Hazards
    for (const h of this.hazards) {
      this.drawHazard(ctx, h, tierCfg);
    }

    // 8. Coins & Shields
    for (const coin of this.coins) {
      if (!coin.collected) this.drawCoin(ctx, coin);
    }
    for (const sh of this.shields) {
      if (!sh.collected) this.drawShieldOrb(ctx, sh);
    }

    // 9. Checkpoint Gate
    if (this.state !== "victory") {
      this.drawGate(ctx, tierCfg);
    }

    // 10. Player Character
    this.drawCharacter(ctx);

    // 11. Particles & Floating Texts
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
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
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

  drawParallaxHills(ctx) {
    const offsetFar = (this.cameraX * 0.22) % 320;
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

    const offsetNear = (this.cameraX * 0.45) % 240;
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
    ctx.fillStyle = tierCfg.groundColor;
    ctx.fillRect(0, this.groundY, this.worldWidth + 200, this.H - this.groundY);

    ctx.fillStyle = tierCfg.grassColor;
    ctx.fillRect(0, this.groundY, this.worldWidth + 200, 10);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let x = 0; x < this.worldWidth + 100; x += 65) {
      ctx.fillRect(x, this.groundY + 22, 34, 6);
    }

    // Carve gaps / pits
    for (const g of this.gaps) {
      const pitGrad = ctx.createLinearGradient(0, this.groundY, 0, this.H);
      pitGrad.addColorStop(0, "#020617");
      pitGrad.addColorStop(1, "#450a0a");
      ctx.fillStyle = pitGrad;
      ctx.fillRect(g.x, this.groundY, g.w, this.H - this.groundY);

      // Edge warning posts
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(g.x - 5, this.groundY - 16, 6, 16);
      ctx.fillRect(g.x + g.w - 1, this.groundY - 16, 6, 16);
    }
  }

  drawHazard(ctx, h, tierCfg) {
    if (h.kind === "spikes") {
      const count = 3;
      const sw = h.w / count;
      ctx.fillStyle = "#e11d48";
      ctx.strokeStyle = "#fda4af";
      ctx.lineWidth = 2;
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.moveTo(h.x + i * sw, h.y);
        ctx.lineTo(h.x + i * sw + sw / 2, h.y - h.h);
        ctx.lineTo(h.x + (i + 1) * sw, h.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (h.kind === "overhead") {
      // Overhead beam / laser barrier (Crouch underneath!)
      const grad = ctx.createLinearGradient(h.x, 0, h.x, h.bottomY);
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(1, "#9f1239");
      ctx.fillStyle = grad;
      ctx.fillRect(h.x, 0, h.w, h.bottomY);

      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 3;
      ctx.strokeRect(h.x, 0, h.w, h.bottomY);

      // Laser bottom strip
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(h.x - 4, h.bottomY - 8, h.w + 8, 8);

      // Label badge
      ctx.fillStyle = "#fecdd3";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(h.showHint ? "⬇️ ƏYİL" : "⚠️ ƏYİL", h.x + h.w / 2, h.bottomY - 18);
    } else if (h.kind === "patrol") {
      // Ground rolling/patrolling saw-drone
      ctx.save();
      ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
      ctx.fillStyle = "#be123c";
      ctx.beginPath();
      ctx.roundRect(-h.w / 2, -h.h / 2, h.w, h.h, 8);
      ctx.fill();
      ctx.strokeStyle = "#fda4af";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(h.vx >= 0 ? 7 : -7, -2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (h.kind === "flyer") {
      // Flying drone at head height (duck under or double-jump over!)
      const bob = Math.sin(this.time * 7) * 4;
      ctx.save();
      ctx.translate(h.x + h.w / 2, h.y + h.h / 2 + bob);
      ctx.fillStyle = tierCfg.accent;
      ctx.beginPath();
      ctx.ellipse(0, 0, h.w / 2, h.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(h.vx >= 0 ? 8 : -8, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawCoin(ctx, coin) {
    const cy = coin.y + Math.sin(this.time * 4 + coin.bob) * 5;
    ctx.save();
    ctx.translate(coin.x, cy);
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#fffbeb";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("%", 0, 1);
    ctx.restore();
  }

  drawShieldOrb(ctx, sh) {
    const sy = sh.y + Math.sin(this.time * 3.5 + sh.bob) * 5;
    ctx.save();
    ctx.translate(sh.x, sy);
    ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#bae6fd";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = "13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🛡️", 0, 1);
    ctx.restore();
  }

  drawGate(ctx, tierCfg) {
    if (this.gate.shattered) return;
    const x = this.gate.x;
    const gy = this.groundY;
    const isBoss = this.obstacleType === "boss";

    ctx.save();
    const h = isBoss ? 140 : 122;
    const grad = ctx.createLinearGradient(x, gy - h, x + 76, gy);
    grad.addColorStop(0, tierCfg.color);
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, gy - h, 78, h, [14, 14, 0, 0]);
    ctx.fill();

    ctx.strokeStyle = isBoss ? "#fde047" : tierCfg.accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner portal glow
    ctx.fillStyle = "rgba(253, 224, 71, 0.16)";
    ctx.beginPath();
    ctx.roundRect(x + 12, gy - h + 20, 54, h - 20, [10, 10, 0, 0]);
    ctx.fill();

    // Floating %? Badge
    const badgeY = gy - h - 22 + Math.sin(this.time * 4) * 5;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(x + 39, badgeY, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isBoss ? "👑" : "%?", x + 39, badgeY + 1);
    ctx.restore();
  }

  drawCharacter(ctx) {
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0 && this.state === "playing") {
      // Blink slightly during post-hit invulnerability
      ctx.globalAlpha = 0.5;
    }

    const px = this.player.x;
    const py = this.player.y;
    const crouching = this.player.crouching;
    const isMoving = Math.abs(this.player.vx) > 10 && this.player.onGround;
    const bob = isMoving ? Math.abs(Math.sin(this.player.runCycle)) * 4 : 0;
    const legSwing = isMoving ? Math.sin(this.player.runCycle) * 10 : 0;

    ctx.save();
    ctx.translate(px, py - bob);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(0, bob + 2, crouching ? 22 : 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active Shield Aura
    if (this.hasShield || this.shieldFlash > 0) {
      const r = crouching ? 28 : 38;
      const cy = crouching ? -14 : -28;
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.beginPath();
      ctx.arc(0, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.shieldFlash > 0 ? "#fde047" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.scale(this.player.facing, 1);

    if (crouching) {
      // Sleek crouching / ducking pose (total height <= 28px)
      ctx.fillStyle = this.tier === 3 ? "#ec4899" : this.tier === 2 ? "#0284c7" : "#10b981";
      ctx.beginPath();
      ctx.roundRect(-16, -20, 32, 16, 7);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Head tucked forward
      ctx.fillStyle = this.tier === 3 ? "#fef3c7" : this.tier === 2 ? "#e0f2fe" : "#fde68a";
      ctx.beginPath();
      ctx.arc(8, -22, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(12, -22, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Tier 2/3 Aura & Cape/Wings
      if (this.tier === 3) {
        ctx.fillStyle = "#f59e0b";
        const wingFlap = Math.sin(this.time * 10) * 5;
        ctx.beginPath();
        ctx.moveTo(-8, -36);
        ctx.quadraticCurveTo(-36, -54 + wingFlap, -30, -20);
        ctx.closePath();
        ctx.fill();
      } else if (this.tier === 2) {
        ctx.fillStyle = "#a855f7";
        ctx.beginPath();
        ctx.moveTo(-8, -38);
        ctx.lineTo(-29 - Math.sin(this.time * 9) * 3, -14);
        ctx.lineTo(-8, -16);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath();
        ctx.moveTo(-6, -38);
        ctx.lineTo(-23, -32 + Math.sin(this.time * 10) * 3);
        ctx.lineTo(-21, -25);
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

      // Headgear
      if (this.tier === 1) {
        ctx.fillStyle = "#047857";
        ctx.beginPath();
        ctx.arc(0, -55, 13, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(0, -56, 16, 4);
      } else if (this.tier === 2) {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.roundRect(-2, -56, 15, 7, 3);
        ctx.fill();
      } else {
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

      if (this.tier !== 2) {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(5, -51, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.tier === 3) {
        const ox = Math.cos(this.time * 4) * 28;
        const oy = -34 + Math.sin(this.time * 4) * 14;
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(ox, oy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }
}
