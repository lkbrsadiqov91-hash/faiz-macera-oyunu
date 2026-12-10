import { QUESTIONS, TIERS } from "./questions.js";
import { GameCanvas } from "./game-canvas.js";
import { sound } from "./audio.js";

const STORAGE_KEY = "faiz_macera_state_v2";

const DEFAULT_STATE = {
  currentLevel: 1,
  highestUnlocked: 1,
  completedLevels: [],
  firstTryCorrectIds: [],
  totalAttempts: 0,
  lives: 2,
  maxLives: 2,
  shieldCharges: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  energy: 2,
  elapsedSeconds: 0,
  teacherMode: false,
  sfxMuted: false,
  musicMuted: false,
  gameCompleted: false
};

class FaizGameApp {
  constructor() {
    this.state = this.loadState();
    this.timerId = null;
    this.toastTimer = null;
    this.levelAttemptedWrong = false;
    this.eliminatedOptions = new Set();
    this.levelCleared = false;
    this.deferredInstallPrompt = null;

    this.bindElements();
    this.initCanvas();
    this.bindEvents();
    this.registerServiceWorker();
    this.renderStartScreen();
    this.updateHUD();
  }

  loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_STATE, ...parsed, lives: Math.max(1, Math.min(2, parsed.lives ?? 2)) };
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors
    }
  }

  bindElements() {
    this.el = {
      brandBtn: document.getElementById("brandBtn"),
      worldLabel: document.getElementById("worldLabel"),
      hudLevel: document.getElementById("hudLevel"),
      hudLives: document.getElementById("hudLives"),
      hudShieldPill: document.getElementById("hudShieldPill"),
      hudShield: document.getElementById("hudShield"),
      hudScore: document.getElementById("hudScore"),
      hudStreak: document.getElementById("hudStreak"),
      hudEnergy: document.getElementById("hudEnergy"),
      progressBar: document.getElementById("progressBar"),
      tierChip: document.getElementById("tierChip"),
      charName: document.getElementById("charName"),
      charBonus: document.getElementById("charBonus"),

      installBtn: document.getElementById("installBtn"),
      helpBtn: document.getElementById("helpBtn"),
      mapBtn: document.getElementById("mapBtn"),
      musicBtn: document.getElementById("musicBtn"),
      soundBtn: document.getElementById("soundBtn"),

      stageToast: document.getElementById("stageToast"),
      courseStatusText: document.getElementById("courseStatusText"),
      btnLeft: document.getElementById("btnLeft"),
      btnRight: document.getElementById("btnRight"),
      btnCrouch: document.getElementById("btnCrouch"),
      btnJump: document.getElementById("btnJump"),

      startPanel: document.getElementById("startPanel"),
      startGameBtn: document.getElementById("startGameBtn"),
      continueGameBtn: document.getElementById("continueGameBtn"),
      continueLevelText: document.getElementById("continueLevelText"),
      openMapStartBtn: document.getElementById("openMapStartBtn"),

      questionPanel: document.getElementById("questionPanel"),
      qLevelPill: document.getElementById("qLevelPill"),
      qTopic: document.getElementById("qTopic"),
      qObstacle: document.getElementById("qObstacle"),
      questionText: document.getElementById("questionText"),
      optionsGrid: document.getElementById("optionsGrid"),

      hintBtn: document.getElementById("hintBtn"),
      buyShieldBtn: document.getElementById("buyShieldBtn"),
      fiftyBtn: document.getElementById("fiftyBtn"),
      fiftyLockTag: document.getElementById("fiftyLockTag"),
      formulaBtn: document.getElementById("formulaBtn"),
      formulaLockTag: document.getElementById("formulaLockTag"),

      feedbackBox: document.getElementById("feedbackBox"),
      feedbackHeader: document.getElementById("feedbackHeader"),
      feedbackText: document.getElementById("feedbackText"),
      nextLevelWrap: document.getElementById("nextLevelWrap"),
      nextLevelBtn: document.getElementById("nextLevelBtn"),

      gameoverPanel: document.getElementById("gameoverPanel"),
      gameoverReason: document.getElementById("gameoverReason"),
      goLevel: document.getElementById("goLevel"),
      goScore: document.getElementById("goScore"),
      goStreak: document.getElementById("goStreak"),
      restartAfterGameOverBtn: document.getElementById("restartAfterGameOverBtn"),

      victoryPanel: document.getElementById("victoryPanel"),
      vAccuracy: document.getElementById("vAccuracy"),
      vScore: document.getElementById("vScore"),
      vTime: document.getElementById("vTime"),
      vAttempts: document.getElementById("vAttempts"),
      vBestStreak: document.getElementById("vBestStreak"),
      vLives: document.getElementById("vLives"),
      playAgainBtn: document.getElementById("playAgainBtn"),
      victoryMapBtn: document.getElementById("victoryMapBtn"),

      evolutionModal: document.getElementById("evolutionModal"),
      evoGlow: document.getElementById("evoGlow"),
      evoBadge: document.getElementById("evoBadge"),
      evoTitle: document.getElementById("evoTitle"),
      evoDesc: document.getElementById("evoDesc"),
      evoPerks: document.getElementById("evoPerks"),
      evoContinueBtn: document.getElementById("evoContinueBtn"),

      mapModal: document.getElementById("mapModal"),
      closeMapBtn: document.getElementById("closeMapBtn"),
      teacherModeToggle: document.getElementById("teacherModeToggle"),
      resetProgressBtn: document.getElementById("resetProgressBtn"),
      mapTiers: document.getElementById("mapTiers"),

      helpModal: document.getElementById("helpModal"),
      closeHelpBtn: document.getElementById("closeHelpBtn"),

      installModal: document.getElementById("installModal"),
      closeInstallBtn: document.getElementById("closeInstallBtn")
    };

    sound.setSfxMuted(this.state.sfxMuted);
    sound.setMusicMuted(this.state.musicMuted);
    this.syncAudioButtons();
  }

  syncAudioButtons() {
    this.el.soundBtn.textContent = this.state.sfxMuted ? "🔇" : "🔊";
    this.el.soundBtn.classList.toggle("muted", this.state.sfxMuted);
    this.el.musicBtn.textContent = this.state.musicMuted ? "🎵✕" : "🎵";
    this.el.musicBtn.classList.toggle("muted", this.state.musicMuted);
  }

  initCanvas() {
    const canvas = document.getElementById("gameCanvas");
    this.gameCanvas = new GameCanvas(canvas, {
      onCollectCoin: () => {
        this.state.energy += 1;
        this.state.score += 15;
        this.saveState();
        this.updateHUD();
      },
      onCollectShield: () => {
        this.state.shieldCharges += 1;
        this.gameCanvas.setShieldActive(true);
        this.showToast("🛡️ Qalxan aktivləşdi! Növbəti zərbəni və ya səhvi udacaq.");
        this.saveState();
        this.updateHUD();
      },
      onHazardHit: (kind) => {
        this.handlePhysicalHit(kind);
      },
      onReachObstacle: () => {
        this.showObstacleQuestion();
      }
    });
    this.gameCanvas.start();
  }

  bindHoldButton(btn, onStart, onEnd) {
    const press = (e) => {
      e.preventDefault();
      btn.classList.add("pressed");
      onStart();
    };
    const release = (e) => {
      if (e) e.preventDefault();
      btn.classList.remove("pressed");
      onEnd();
    };
    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("pointercancel", release);
  }

  bindEvents() {
    this.el.startGameBtn.addEventListener("click", () => this.startFreshGame());
    this.el.continueGameBtn.addEventListener("click", () => this.startLevel(this.state.currentLevel));
    this.el.restartAfterGameOverBtn.addEventListener("click", () => this.startFreshGame());
    this.el.playAgainBtn.addEventListener("click", () => this.startFreshGame());

    this.el.brandBtn.addEventListener("click", () => {
      this.stopTimer();
      this.renderStartScreen();
    });

    // Touch / On-screen pad controls
    this.bindHoldButton(
      this.el.btnLeft,
      () => this.gameCanvas.setInput("left", true),
      () => this.gameCanvas.setInput("left", false)
    );
    this.bindHoldButton(
      this.el.btnRight,
      () => this.gameCanvas.setInput("right", true),
      () => this.gameCanvas.setInput("right", false)
    );
    this.bindHoldButton(
      this.el.btnCrouch,
      () => this.gameCanvas.setInput("crouch", true),
      () => this.gameCanvas.setInput("crouch", false)
    );
    this.el.btnJump.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.el.btnJump.classList.add("pressed");
      this.gameCanvas.jump();
    });
    const releaseJump = () => this.el.btnJump.classList.remove("pressed");
    this.el.btnJump.addEventListener("pointerup", releaseJump);
    this.el.btnJump.addEventListener("pointerleave", releaseJump);
    this.el.btnJump.addEventListener("pointercancel", releaseJump);

    // Power-up & Gate actions
    this.el.hintBtn.addEventListener("click", () => this.useHint());
    this.el.buyShieldBtn.addEventListener("click", () => this.buyShield());
    this.el.fiftyBtn.addEventListener("click", () => this.useFiftyFifty());
    this.el.formulaBtn.addEventListener("click", () => this.useFormulaPower());
    this.el.nextLevelBtn.addEventListener("click", () => this.advanceAfterClear());

    // Audio toggles
    this.el.soundBtn.addEventListener("click", () => {
      this.state.sfxMuted = !this.state.sfxMuted;
      sound.setSfxMuted(this.state.sfxMuted);
      this.syncAudioButtons();
      this.saveState();
    });

    this.el.musicBtn.addEventListener("click", () => {
      this.state.musicMuted = !this.state.musicMuted;
      sound.setMusicMuted(this.state.musicMuted);
      if (!this.state.musicMuted) {
        sound.startMusic();
      }
      this.syncAudioButtons();
      this.saveState();
    });

    // Modals
    this.el.mapBtn.addEventListener("click", () => this.openMap());
    this.el.openMapStartBtn.addEventListener("click", () => this.openMap());
    this.el.victoryMapBtn.addEventListener("click", () => this.openMap());
    this.el.closeMapBtn.addEventListener("click", () => this.el.mapModal.classList.add("hidden"));

    this.el.helpBtn.addEventListener("click", () => this.el.helpModal.classList.remove("hidden"));
    this.el.closeHelpBtn.addEventListener("click", () => this.el.helpModal.classList.add("hidden"));

    this.el.teacherModeToggle.checked = this.state.teacherMode;
    this.el.teacherModeToggle.addEventListener("change", (e) => {
      this.state.teacherMode = e.target.checked;
      this.saveState();
      this.renderMapGrid();
    });

    this.el.resetProgressBtn.addEventListener("click", () => {
      this.resetRunState();
      this.renderMapGrid();
      this.updateHUD();
    });

    this.el.evoContinueBtn.addEventListener("click", () => {
      this.el.evolutionModal.classList.add("hidden");
      this.startLevel(this.state.currentLevel);
    });

    // Keyboard movement + answer shortcuts
    window.addEventListener("keydown", (e) => {
      if (this.gameCanvas.state === "playing") {
        if (e.code === "ArrowLeft" || e.code === "KeyA") {
          e.preventDefault();
          this.gameCanvas.setInput("left", true);
        } else if (e.code === "ArrowRight" || e.code === "KeyD") {
          e.preventDefault();
          this.gameCanvas.setInput("right", true);
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          e.preventDefault();
          this.gameCanvas.setInput("crouch", true);
        } else if ((e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") && !e.repeat) {
          e.preventDefault();
          this.gameCanvas.jump();
        }
      }

      if (!this.el.questionPanel.classList.contains("hidden") && !this.levelCleared) {
        const keyMap = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (e.code in keyMap) {
          const idx = keyMap[e.code];
          const btn = this.el.optionsGrid.querySelectorAll(".option-btn")[idx];
          if (btn && !btn.disabled) btn.click();
        }
      }

      if (e.code === "Enter" && this.levelCleared && !this.el.nextLevelWrap.classList.contains("hidden")) {
        this.advanceAfterClear();
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        this.gameCanvas.setInput("left", false);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        this.gameCanvas.setInput("right", false);
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        this.gameCanvas.setInput("crouch", false);
      }
    });

    window.addEventListener("blur", () => {
      this.gameCanvas.clearInputs();
    });

    // PWA Install Prompt
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      this.el.installBtn.classList.remove("hidden");
    });

    this.el.installBtn.addEventListener("click", async () => {
      if (this.deferredInstallPrompt) {
        this.deferredInstallPrompt.prompt();
        await this.deferredInstallPrompt.userChoice;
        this.deferredInstallPrompt = null;
      } else {
        this.el.installModal.classList.remove("hidden");
      }
    });

    this.el.closeInstallBtn.addEventListener("click", () => {
      this.el.installModal.classList.add("hidden");
    });

    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    if (!isStandalone && /iPhone|iPad|iPod/i.test(navigator.userAgent)) {
      this.el.installBtn.classList.remove("hidden");
    }
  }

  registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  showToast(msg) {
    this.el.stageToast.textContent = msg;
    this.el.stageToast.classList.remove("hidden");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.el.stageToast.classList.add("hidden");
    }, 2400);
  }

  getTierForLevel(level) {
    if (level <= 10) return 1;
    if (level <= 20) return 2;
    return 3;
  }

  startTimer() {
    if (this.timerId) return;
    this.timerId = setInterval(() => {
      this.state.elapsedSeconds += 1;
    }, 1000);
  }

  stopTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  resetRunState() {
    const keepTeacher = this.state.teacherMode;
    const keepSfx = this.state.sfxMuted;
    const keepMusic = this.state.musicMuted;
    this.state = {
      ...DEFAULT_STATE,
      teacherMode: keepTeacher,
      sfxMuted: keepSfx,
      musicMuted: keepMusic
    };
    this.saveState();
  }

  renderStartScreen() {
    this.el.startPanel.classList.remove("hidden");
    this.el.questionPanel.classList.add("hidden");
    this.el.gameoverPanel.classList.add("hidden");
    this.el.victoryPanel.classList.add("hidden");

    if (this.state.currentLevel > 1 || this.state.completedLevels.length > 0) {
      this.el.continueGameBtn.classList.remove("hidden");
      this.el.continueLevelText.textContent = `Mərhələ ${this.state.currentLevel}`;
    } else {
      this.el.continueGameBtn.classList.add("hidden");
    }

    const q = QUESTIONS[this.state.currentLevel - 1] || QUESTIONS[0];
    this.gameCanvas.tier = this.getTierForLevel(this.state.currentLevel);
    this.gameCanvas.obstacleType = q.obstacleType;
    this.gameCanvas.state = "idle";
    this.updateHUD();
  }

  startFreshGame() {
    this.resetRunState();
    if (!this.state.musicMuted) sound.startMusic();
    this.startLevel(1);
  }

  startLevel(levelNum) {
    const clamped = Math.max(1, Math.min(30, levelNum));
    this.state.currentLevel = clamped;
    const q = QUESTIONS[clamped - 1];
    const tier = this.getTierForLevel(clamped);

    sound.setTier(tier);
    if (!this.state.musicMuted) sound.startMusic();

    this.levelAttemptedWrong = false;
    this.levelCleared = false;
    this.eliminatedOptions.clear();

    this.el.startPanel.classList.add("hidden");
    this.el.gameoverPanel.classList.add("hidden");
    this.el.victoryPanel.classList.add("hidden");
    this.el.questionPanel.classList.add("hidden");
    this.el.feedbackBox.classList.add("hidden");
    this.el.nextLevelWrap.classList.add("hidden");

    this.el.courseStatusText.innerHTML = `<strong>Mərhələ ${q.id}:</strong> Maneələri aş və <strong>%? Qapısına</strong> çat!`;

    this.saveState();
    this.updateHUD();
    this.startTimer();

    this.gameCanvas.setupLevel(q, tier, this.state.shieldCharges > 0);
  }

  handlePhysicalHit(kind) {
    if (this.state.shieldCharges > 0) {
      this.state.shieldCharges -= 1;
      sound.playShieldBlock();
      this.gameCanvas.setShieldActive(this.state.shieldCharges > 0);
      this.gameCanvas.triggerWrongBump(true);
      this.showToast("🛡️ Qalxan zərbəni uddu! Haqqınız itirilmədi.");
      this.saveState();
      this.updateHUD();
      return;
    }

    this.state.lives = Math.max(0, this.state.lives - 1);
    this.state.streak = 0;
    sound.playHurt();
    this.gameCanvas.triggerWrongBump(false);
    this.saveState();
    this.updateHUD();

    if (this.state.lives <= 0) {
      const reason =
        kind === "gap"
          ? "Uçuruma düşərək son haqqınızı itirdiniz. Qaydalara əsasən oyun 1-ci mərhələdən sıfırlanır."
          : "Fiziki maneəyə dəyərək son haqqınızı itirdiniz. Qaydalara əsasən oyun 1-ci mərhələdən sıfırlanır.";
      this.triggerGameOver(reason);
    } else {
      this.showToast(
        kind === "gap"
          ? `💔 Uçuruma düşdünüz! Qalan haqq: ${this.state.lives} ❤️`
          : `💔 Maneəyə toxundunuz! Qalan haqq: ${this.state.lives} ❤️`
      );
    }
  }

  showObstacleQuestion() {
    const q = QUESTIONS[this.state.currentLevel - 1];
    const tier = this.getTierForLevel(this.state.currentLevel);

    this.el.questionPanel.classList.remove("hidden");
    this.el.feedbackBox.classList.add("hidden");
    this.el.nextLevelWrap.classList.add("hidden");

    this.el.qLevelPill.textContent = `Mərhələ ${q.id} / 30`;
    this.el.qTopic.textContent = `${TIERS[tier].name} • ${q.topic}`;
    this.el.qObstacle.textContent = `🚧 ${q.obstacleName}`;
    this.el.questionText.textContent = q.question;
    this.el.courseStatusText.innerHTML = `🚪 <strong>${q.obstacleName}</strong> qarşısındasınız — sualı cavablayın!`;

    this.refreshPowerButtons(tier);
    this.renderOptions(q);
    this.el.questionPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  refreshPowerButtons(tier) {
    this.el.hintBtn.disabled = this.state.energy < 1 || this.levelCleared;
    this.el.buyShieldBtn.disabled = this.state.energy < 2 || this.levelCleared;

    if (tier >= 2) {
      this.el.fiftyBtn.disabled = this.state.energy < 1 || this.levelCleared;
      this.el.fiftyLockTag.textContent = "1 ⚡";
    } else {
      this.el.fiftyBtn.disabled = true;
      this.el.fiftyLockTag.textContent = "Mərhələ 11+";
    }

    if (tier >= 3) {
      this.el.formulaBtn.disabled = this.state.energy < 1 || this.levelCleared;
      this.el.formulaLockTag.textContent = "1 ⚡";
    } else {
      this.el.formulaBtn.disabled = true;
      this.el.formulaLockTag.textContent = "Mərhələ 21+";
    }
  }

  renderOptions(q) {
    const letters = ["A", "B", "C", "D"];
    this.el.optionsGrid.innerHTML = "";
    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.innerHTML = `<span class="opt-key">${letters[idx]}</span><span>${optText}</span>`;
      btn.addEventListener("click", () => this.handleAnswer(idx, btn));
      this.el.optionsGrid.appendChild(btn);
    });
  }

  handleAnswer(idx, btnEl) {
    if (this.levelCleared) return;
    const q = QUESTIONS[this.state.currentLevel - 1];
    const tier = this.getTierForLevel(this.state.currentLevel);

    this.state.totalAttempts += 1;

    if (idx === q.correctIndex) {
      this.levelCleared = true;
      btnEl.classList.add("correct");
      this.disableAllOptions();
      this.refreshPowerButtons(tier);

      sound.playCorrect();

      if (!this.levelAttemptedWrong && !this.state.firstTryCorrectIds.includes(q.id)) {
        this.state.firstTryCorrectIds.push(q.id);
      }
      if (!this.state.completedLevels.includes(q.id)) {
        this.state.completedLevels.push(q.id);
      }
      if (q.id + 1 > this.state.highestUnlocked && q.id < 30) {
        this.state.highestUnlocked = q.id + 1;
      }

      this.state.streak += 1;
      if (this.state.streak > this.state.bestStreak) {
        this.state.bestStreak = this.state.streak;
      }
      const mult = TIERS[tier].multiplier;
      const basePts = this.levelAttemptedWrong ? 75 : 110;
      const streakBonus = Math.min(this.state.streak * 10, 80);
      const earned = Math.round((basePts + streakBonus) * mult);
      this.state.score += earned;

      if (this.state.streak % 3 === 0) {
        this.state.energy += 1;
      }

      this.saveState();
      this.updateHUD();

      this.el.feedbackBox.className = "feedback-box success";
      this.el.feedbackHeader.textContent = `✅ Düzgündür! +${earned} xal qazandınız!`;
      this.el.feedbackText.textContent = `İzah: ${q.explanation}`;
      this.el.feedbackBox.classList.remove("hidden");

      this.gameCanvas.triggerClearGate(() => {
        this.el.nextLevelWrap.classList.remove("hidden");
        this.el.nextLevelBtn.textContent =
          q.id === 30 ? "🏆 Final Nəticəsini Gör →" : "Növbəti Mərhələyə Keç →";
      });
    } else {
      this.levelAttemptedWrong = true;
      btnEl.classList.add("wrong");
      btnEl.disabled = true;

      if (this.state.shieldCharges > 0) {
        this.state.shieldCharges -= 1;
        sound.playShieldBlock();
        this.gameCanvas.setShieldActive(this.state.shieldCharges > 0);
        this.gameCanvas.triggerWrongBump(true);
        this.saveState();
        this.updateHUD();
        this.refreshPowerButtons(tier);

        this.el.feedbackBox.className = "feedback-box hint";
        this.el.feedbackHeader.textContent = "🛡️ Səhv cavab, amma Qalxan haqqınızı və seriyanızı qorudu!";
        this.el.feedbackText.textContent = `İpucu: ${q.hint}`;
        this.el.feedbackBox.classList.remove("hidden");
        return;
      }

      // No shield: deduct 1 life
      this.state.lives = Math.max(0, this.state.lives - 1);
      this.state.streak = 0;
      sound.playWrong();
      this.gameCanvas.triggerWrongBump(false);
      this.saveState();
      this.updateHUD();
      this.refreshPowerButtons(tier);

      if (this.state.lives <= 0) {
        this.disableAllOptions();
        this.triggerGameOver(
          `Səhv cavab nəticəsində 2 haqqınızın hamısı bitdi. (Doğru izah: ${q.explanation})`
        );
      } else {
        this.el.feedbackBox.className = "feedback-box error";
        this.el.feedbackHeader.textContent = `❌ Səhv cavab! -1 ❤️ (Qalan haqq: ${this.state.lives} ❤️)`;
        this.el.feedbackText.textContent = `İpucu: ${q.hint} Yenidən cəhd edin!`;
        this.el.feedbackBox.classList.remove("hidden");
      }
    }
  }

  triggerGameOver(reasonText) {
    this.stopTimer();
    sound.stopMusic();
    sound.playGameOver();
    this.gameCanvas.triggerGameOver();

    const reachedLevel = this.state.currentLevel;
    const lostScore = this.state.score;
    const lostBestStreak = this.state.bestStreak;

    // Complete run reset back to Level 1 / zero progress!
    this.resetRunState();
    this.updateHUD();

    this.el.questionPanel.classList.add("hidden");
    this.el.startPanel.classList.add("hidden");
    this.el.victoryPanel.classList.add("hidden");
    this.el.gameoverPanel.classList.remove("hidden");

    this.el.gameoverReason.textContent = reasonText;
    this.el.goLevel.textContent = `${reachedLevel} / 30`;
    this.el.goScore.textContent = String(lostScore);
    this.el.goStreak.textContent = `🔥 ${lostBestStreak}`;
  }

  disableAllOptions() {
    this.el.optionsGrid.querySelectorAll(".option-btn").forEach((b) => {
      b.disabled = true;
    });
  }

  useHint() {
    if (this.state.energy < 1 || this.levelCleared) return;
    const q = QUESTIONS[this.state.currentLevel - 1];
    this.state.energy -= 1;
    sound.playPowerup();
    this.saveState();
    this.updateHUD();
    this.refreshPowerButtons(this.getTierForLevel(this.state.currentLevel));
    this.el.hintBtn.disabled = true;

    this.el.feedbackBox.className = "feedback-box hint";
    this.el.feedbackHeader.textContent = "💡 İpucu:";
    this.el.feedbackText.textContent = q.hint;
    this.el.feedbackBox.classList.remove("hidden");
  }

  buyShield() {
    if (this.state.energy < 2 || this.levelCleared) return;
    this.state.energy -= 2;
    this.state.shieldCharges += 1;
    sound.playShieldPickup();
    this.gameCanvas.setShieldActive(true);
    this.saveState();
    this.updateHUD();
    this.refreshPowerButtons(this.getTierForLevel(this.state.currentLevel));
    this.showToast("🛡️ Qalxan alındı! İndi aktivdir.");
  }

  useFiftyFifty() {
    const tier = this.getTierForLevel(this.state.currentLevel);
    if (tier < 2 || this.state.energy < 1 || this.levelCleared) return;
    const q = QUESTIONS[this.state.currentLevel - 1];
    const buttons = Array.from(this.el.optionsGrid.querySelectorAll(".option-btn"));

    const wrongIndices = [0, 1, 2, 3].filter(
      (i) => i !== q.correctIndex && !buttons[i].disabled && !this.eliminatedOptions.has(i)
    );
    if (wrongIndices.length === 0) return;

    this.state.energy -= 1;
    sound.playPowerup();

    wrongIndices.sort(() => Math.random() - 0.5);
    wrongIndices.slice(0, 2).forEach((i) => {
      this.eliminatedOptions.add(i);
      buttons[i].classList.add("eliminated");
      buttons[i].disabled = true;
    });

    this.saveState();
    this.updateHUD();
    this.refreshPowerButtons(tier);
    this.el.fiftyBtn.disabled = true;
  }

  useFormulaPower() {
    const tier = this.getTierForLevel(this.state.currentLevel);
    if (tier < 3 || this.state.energy < 1 || this.levelCleared) return;
    const q = QUESTIONS[this.state.currentLevel - 1];
    this.state.energy -= 1;
    sound.playPowerup();
    this.saveState();
    this.updateHUD();
    this.refreshPowerButtons(tier);
    this.el.formulaBtn.disabled = true;

    this.el.feedbackBox.className = "feedback-box hint";
    this.el.feedbackHeader.textContent = "📐 Formula Gücü (Addım-addım gedişat):";
    this.el.feedbackText.textContent = `${q.hint} (Mövzu: ${q.topic})`;
    this.el.feedbackBox.classList.remove("hidden");
  }

  advanceAfterClear() {
    const solved = this.state.currentLevel;

    if (solved === 10) {
      this.state.currentLevel = 11;
      this.state.shieldCharges += 1;
      this.state.energy += 2;
      this.saveState();
      this.showEvolutionModal(2);
      return;
    }

    if (solved === 20) {
      this.state.currentLevel = 21;
      this.state.shieldCharges += 1;
      this.state.energy += 2;
      this.saveState();
      this.showEvolutionModal(3);
      return;
    }

    if (solved === 30) {
      this.showVictoryScreen();
      return;
    }

    this.startLevel(solved + 1);
  }

  showEvolutionModal(newTier) {
    sound.playEvolution();
    sound.setTier(newTier);
    const cfg = TIERS[newTier];
    this.gameCanvas.tier = newTier;
    this.gameCanvas.setShieldActive(this.state.shieldCharges > 0);
    this.updateHUD();

    if (newTier === 2) {
      this.el.evoGlow.textContent = "🛡️";
      this.el.evoBadge.textContent = "TƏKAMÜL • MƏRHƏLƏ 10 TAMAMLANDI";
      this.el.evoTitle.textContent = `${cfg.characterTitle} Açıldı!`;
      this.el.evoDesc.textContent =
        "İlk 10 sadə mərhələni uğurla tamamladınız! Qəhrəman Kristal Kanyona daxil olaraq gücləndi.";
      this.el.evoPerks.innerHTML = `
        <li>⚔️ Yeni görünüş və <strong>İkiqat Tullanış</strong> bacarığı</li>
        <li>✂️ <strong>50/50 Süzgəc</strong> gücü açıldı</li>
        <li>🛡️ Bonus <strong>+1 Qalxan</strong> və +2 ⚡ enerji</li>
        <li>✨ Bütün xallara <strong>1.25× Çarpan</strong></li>
      `;
    } else {
      this.el.evoGlow.textContent = "👑";
      this.el.evoBadge.textContent = "ALİ TƏKAMÜL • MƏRHƏLƏ 20 TAMAMLANDI";
      this.el.evoTitle.textContent = `${cfg.characterTitle} Açıldı!`;
      this.el.evoDesc.textContent =
        "Orta mərhələləri fəth etdiniz! İndi ən çətin imtahan səviyyəli məsələlər üçün əfsanəvi gücə sahibsiniz.";
      this.el.evoPerks.innerHTML = `
        <li>🌟 Qızıl tac, qanadlar, daha yüksək tullanış və sürət</li>
        <li>📐 <strong>Formula Gücü</strong> açıldı</li>
        <li>🛡️ Bonus <strong>+1 Qalxan</strong> və +2 ⚡ enerji</li>
        <li>🔥 Bütün xallara <strong>1.5× Çarpan</strong></li>
      `;
    }

    this.el.evolutionModal.classList.remove("hidden");
  }

  showVictoryScreen() {
    this.stopTimer();
    sound.stopMusic();
    this.state.gameCompleted = true;
    this.saveState();

    sound.playVictory();
    this.gameCanvas.triggerVictory();

    this.el.questionPanel.classList.add("hidden");
    this.el.startPanel.classList.add("hidden");
    this.el.gameoverPanel.classList.add("hidden");
    this.el.victoryPanel.classList.remove("hidden");

    const firstTry = this.state.firstTryCorrectIds.length;
    const accuracy = Math.round((firstTry / 30) * 100);
    const mins = String(Math.floor(this.state.elapsedSeconds / 60)).padStart(2, "0");
    const secs = String(this.state.elapsedSeconds % 60).padStart(2, "0");

    this.el.vAccuracy.textContent = `${accuracy}%`;
    this.el.vScore.textContent = String(this.state.score);
    this.el.vTime.textContent = `${mins}:${secs}`;
    this.el.vAttempts.textContent = `30 / ${Math.max(30, this.state.totalAttempts)}`;
    this.el.vBestStreak.textContent = `🔥 ${this.state.bestStreak}`;
    this.el.vLives.textContent = "❤️".repeat(this.state.lives) || "0";

    this.updateHUD(true);
  }

  updateHUD(isVictory = false) {
    const lvl = this.state.currentLevel;
    const tier = isVictory ? 3 : this.getTierForLevel(lvl);
    const cfg = TIERS[tier];

    this.el.hudLevel.textContent = `${lvl} / 30`;
    const hearts = "❤️".repeat(this.state.lives) + "🖤".repeat(Math.max(0, 2 - this.state.lives));
    this.el.hudLives.textContent = hearts;

    this.el.hudShield.textContent =
      this.state.shieldCharges > 0 ? `🛡️ Aktiv (${this.state.shieldCharges})` : "🛡️ Yoxdur";
    this.el.hudShieldPill.classList.toggle("active", this.state.shieldCharges > 0);

    this.el.hudScore.textContent = String(this.state.score);
    this.el.hudStreak.textContent = `🔥 ${this.state.streak}`;
    this.el.hudEnergy.textContent = `⚡ ${this.state.energy}`;
    this.el.worldLabel.textContent = cfg.themeName;

    const completedCount = this.state.completedLevels.length;
    const pct = Math.min(100, Math.round((completedCount / 30) * 100));
    this.el.progressBar.style.width = `${pct}%`;

    this.el.tierChip.className = `tier-chip tier-${tier}`;
    this.el.tierChip.textContent = `Tier ${tier} • ${cfg.name}`;
    const icon = tier === 1 ? "🧭" : tier === 2 ? "🛡️" : "👑";
    this.el.charName.textContent = `${icon} ${cfg.characterTitle}`;
    this.el.charBonus.textContent = `${cfg.multiplier}× Xal`;
  }

  openMap() {
    this.el.teacherModeToggle.checked = this.state.teacherMode;
    this.renderMapGrid();
    this.el.mapModal.classList.remove("hidden");
  }

  renderMapGrid() {
    const groups = [
      { tier: 1, title: "🟢 Tier 1 (Mərhələ 1–10): Sadə — Başlanğıc Kəşfiyyatçı", start: 1, end: 10 },
      { tier: 2, title: "🔵 Tier 2 (Mərhələ 11–20): Orta — Faiz Cəngavəri", start: 11, end: 20 },
      { tier: 3, title: "🟡 Tier 3 (Mərhələ 21–30): Çətin — Riyaziyyat Ustası", start: 21, end: 30 }
    ];

    this.el.mapTiers.innerHTML = "";
    groups.forEach((g) => {
      const block = document.createElement("div");
      block.className = "map-tier-block";
      const h3 = document.createElement("h3");
      h3.textContent = g.title;
      block.appendChild(h3);

      const grid = document.createElement("div");
      grid.className = "level-grid";

      for (let i = g.start; i <= g.end; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lvl-node";

        const isDone = this.state.completedLevels.includes(i);
        const isCurrent = this.state.currentLevel === i;
        const unlocked = this.state.teacherMode || i <= this.state.highestUnlocked || isDone;

        if (isDone) btn.classList.add("completed");
        if (isCurrent) btn.classList.add("current");
        btn.disabled = !unlocked;

        btn.innerHTML = `<span>${i}</span><small>${isDone ? "✓ Keçildi" : unlocked ? "Açıq" : "🔒"}</small>`;
        btn.addEventListener("click", () => {
          this.el.mapModal.classList.add("hidden");
          this.startLevel(i);
        });
        grid.appendChild(btn);
      }

      block.appendChild(grid);
      this.el.mapTiers.appendChild(block);
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  new FaizGameApp();
});
