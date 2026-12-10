import { QUESTIONS, TIERS } from "./questions.js";
import { GameCanvas } from "./game-canvas.js";
import { sound } from "./audio.js";

const STORAGE_KEY = "faiz_macera_state_v1";

const DEFAULT_STATE = {
  currentLevel: 1,
  highestUnlocked: 1,
  completedLevels: [],
  firstTryCorrectIds: [],
  totalAttempts: 0,
  score: 0,
  streak: 0,
  bestStreak: 0,
  energy: 2,
  shieldCharges: 0,
  elapsedSeconds: 0,
  teacherMode: false,
  muted: false,
  gameCompleted: false
};

class FaizGameApp {
  constructor() {
    this.state = this.loadState();
    this.timerId = null;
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
      return { ...DEFAULT_STATE, ...JSON.parse(raw) };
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
      hudScore: document.getElementById("hudScore"),
      hudStreak: document.getElementById("hudStreak"),
      hudEnergy: document.getElementById("hudEnergy"),
      progressBar: document.getElementById("progressBar"),
      tierChip: document.getElementById("tierChip"),
      charName: document.getElementById("charName"),
      charBonus: document.getElementById("charBonus"),

      installBtn: document.getElementById("installBtn"),
      mapBtn: document.getElementById("mapBtn"),
      soundBtn: document.getElementById("soundBtn"),
      jumpBtn: document.getElementById("jumpBtn"),
      skipRunBtn: document.getElementById("skipRunBtn"),
      canvasWrapper: document.getElementById("canvasWrapper"),

      startPanel: document.getElementById("startPanel"),
      startGameBtn: document.getElementById("startGameBtn"),
      continueGameBtn: document.getElementById("continueGameBtn"),
      continueLevelText: document.getElementById("continueLevelText"),
      openMapStartBtn: document.getElementById("openMapStartBtn"),

      questionPanel: document.getElementById("questionPanel"),
      qLevelPill: document.getElementById("qLevelPill"),
      qTopic: document.getElementById("qTopic"),
      qObstacle: document.getElementById("qObstacle"),
      runningNotice: document.getElementById("runningNotice"),
      challengeBody: document.getElementById("challengeBody"),
      questionText: document.getElementById("questionText"),
      optionsGrid: document.getElementById("optionsGrid"),

      hintBtn: document.getElementById("hintBtn"),
      fiftyBtn: document.getElementById("fiftyBtn"),
      fiftyLockTag: document.getElementById("fiftyLockTag"),
      formulaBtn: document.getElementById("formulaBtn"),
      formulaLockTag: document.getElementById("formulaLockTag"),
      shieldCount: document.getElementById("shieldCount"),

      feedbackBox: document.getElementById("feedbackBox"),
      feedbackHeader: document.getElementById("feedbackHeader"),
      feedbackText: document.getElementById("feedbackText"),
      nextLevelWrap: document.getElementById("nextLevelWrap"),
      nextLevelBtn: document.getElementById("nextLevelBtn"),

      victoryPanel: document.getElementById("victoryPanel"),
      vAccuracy: document.getElementById("vAccuracy"),
      vScore: document.getElementById("vScore"),
      vTime: document.getElementById("vTime"),
      vAttempts: document.getElementById("vAttempts"),
      vBestStreak: document.getElementById("vBestStreak"),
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

      installModal: document.getElementById("installModal"),
      closeInstallBtn: document.getElementById("closeInstallBtn")
    };

    sound.setMuted(this.state.muted);
    this.el.soundBtn.textContent = this.state.muted ? "🔇" : "🔊";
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
      onReachObstacle: () => {
        this.showObstacleQuestion();
      }
    });
    this.gameCanvas.start();
  }

  bindEvents() {
    this.el.startGameBtn.addEventListener("click", () => {
      this.startFreshGame();
    });

    this.el.continueGameBtn.addEventListener("click", () => {
      this.startLevel(this.state.currentLevel);
    });

    this.el.brandBtn.addEventListener("click", () => {
      this.stopTimer();
      this.renderStartScreen();
    });

    this.el.jumpBtn.addEventListener("click", () => this.gameCanvas.jump());
    this.el.canvasWrapper.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      this.gameCanvas.jump();
    });

    this.el.skipRunBtn.addEventListener("click", () => {
      this.gameCanvas.snapToObstacle();
    });

    this.el.hintBtn.addEventListener("click", () => this.useHint());
    this.el.fiftyBtn.addEventListener("click", () => this.useFiftyFifty());
    this.el.formulaBtn.addEventListener("click", () => this.useFormulaPower());
    this.el.nextLevelBtn.addEventListener("click", () => this.advanceAfterClear());

    this.el.soundBtn.addEventListener("click", () => {
      this.state.muted = !this.state.muted;
      sound.setMuted(this.state.muted);
      this.el.soundBtn.textContent = this.state.muted ? "🔇" : "🔊";
      this.saveState();
    });

    this.el.mapBtn.addEventListener("click", () => this.openMap());
    this.el.openMapStartBtn.addEventListener("click", () => this.openMap());
    this.el.victoryMapBtn.addEventListener("click", () => this.openMap());
    this.el.closeMapBtn.addEventListener("click", () => this.el.mapModal.classList.add("hidden"));

    this.el.teacherModeToggle.checked = this.state.teacherMode;
    this.el.teacherModeToggle.addEventListener("change", (e) => {
      this.state.teacherMode = e.target.checked;
      this.saveState();
      this.renderMapGrid();
    });

    this.el.resetProgressBtn.addEventListener("click", () => {
      this.state = { ...DEFAULT_STATE, muted: this.state.muted };
      this.saveState();
      this.renderMapGrid();
      this.updateHUD();
    });

    this.el.playAgainBtn.addEventListener("click", () => {
      this.startFreshGame();
    });

    this.el.evoContinueBtn.addEventListener("click", () => {
      this.el.evolutionModal.classList.add("hidden");
      this.startLevel(this.state.currentLevel);
    });

    // Keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" || e.code === "ArrowUp") {
        if (!this.el.questionPanel.classList.contains("hidden")) {
          e.preventDefault();
          this.gameCanvas.jump();
        }
      }

      if (!this.el.questionPanel.classList.contains("hidden") && !this.levelCleared) {
        const keyMap = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
        if (e.code in keyMap && this.gameCanvas.state === "at_obstacle") {
          const idx = keyMap[e.code];
          const btn = this.el.optionsGrid.querySelectorAll(".option-btn")[idx];
          if (btn && !btn.disabled) btn.click();
        }
      }

      if (e.code === "Enter" && this.levelCleared && !this.el.nextLevelWrap.classList.contains("hidden")) {
        this.advanceAfterClear();
      }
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

    // Always allow opening install info on iOS Safari if standalone not active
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

  renderStartScreen() {
    this.el.startPanel.classList.remove("hidden");
    this.el.questionPanel.classList.add("hidden");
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
    const keepTeacher = this.state.teacherMode;
    const keepMuted = this.state.muted;
    this.state = { ...DEFAULT_STATE, teacherMode: keepTeacher, muted: keepMuted };
    this.saveState();
    this.startLevel(1);
  }

  startLevel(levelNum) {
    const clamped = Math.max(1, Math.min(30, levelNum));
    this.state.currentLevel = clamped;
    const q = QUESTIONS[clamped - 1];
    const tier = this.getTierForLevel(clamped);

    // Ensure tier shield minimum when playing Tier 2 or Tier 3
    if (tier === 2 && this.state.shieldCharges < 1 && !this.state.completedLevels.includes(clamped)) {
      this.state.shieldCharges = Math.max(this.state.shieldCharges, 1);
    }
    if (tier === 3 && this.state.shieldCharges < 2 && !this.state.completedLevels.includes(clamped)) {
      this.state.shieldCharges = Math.max(this.state.shieldCharges, 2);
    }

    this.levelAttemptedWrong = false;
    this.levelCleared = false;
    this.eliminatedOptions.clear();

    this.el.startPanel.classList.add("hidden");
    this.el.victoryPanel.classList.add("hidden");
    this.el.questionPanel.classList.remove("hidden");
    this.el.feedbackBox.classList.add("hidden");
    this.el.nextLevelWrap.classList.add("hidden");
    this.el.runningNotice.classList.remove("hidden");
    this.el.challengeBody.classList.add("hidden");
    this.el.skipRunBtn.classList.remove("hidden");

    this.el.qLevelPill.textContent = `Mərhələ ${q.id} / 30`;
    this.el.qTopic.textContent = `${TIERS[tier].name} • ${q.topic}`;
    this.el.qObstacle.textContent = `🚧 ${q.obstacleName}`;

    this.saveState();
    this.updateHUD();
    this.startTimer();

    this.gameCanvas.setupLevel(q, tier);
  }

  showObstacleQuestion() {
    const q = QUESTIONS[this.state.currentLevel - 1];
    const tier = this.getTierForLevel(this.state.currentLevel);

    this.el.runningNotice.classList.add("hidden");
    this.el.skipRunBtn.classList.add("hidden");
    this.el.challengeBody.classList.remove("hidden");
    this.el.questionText.textContent = q.question;

    // Power-up states
    this.el.hintBtn.disabled = this.state.energy < 1;

    if (tier >= 2) {
      this.el.fiftyBtn.disabled = this.state.energy < 1;
      this.el.fiftyLockTag.textContent = "1 ⚡";
    } else {
      this.el.fiftyBtn.disabled = true;
      this.el.fiftyLockTag.textContent = "Mərhələ 11+";
    }

    if (tier >= 3) {
      this.el.formulaBtn.disabled = this.state.energy < 1;
      this.el.formulaLockTag.textContent = "1 ⚡";
    } else {
      this.el.formulaBtn.disabled = true;
      this.el.formulaLockTag.textContent = "Mərhələ 21+";
    }

    this.renderOptions(q);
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

      sound.playCorrect();

      // Track first-try accuracy
      if (!this.levelAttemptedWrong && !this.state.firstTryCorrectIds.includes(q.id)) {
        this.state.firstTryCorrectIds.push(q.id);
      }
      if (!this.state.completedLevels.includes(q.id)) {
        this.state.completedLevels.push(q.id);
      }
      if (q.id + 1 > this.state.highestUnlocked && q.id < 30) {
        this.state.highestUnlocked = q.id + 1;
      }

      // Score & Streak
      this.state.streak += 1;
      if (this.state.streak > this.state.bestStreak) {
        this.state.bestStreak = this.state.streak;
      }
      const mult = TIERS[tier].multiplier;
      const basePts = this.levelAttemptedWrong ? 70 : 100;
      const streakBonus = Math.min(this.state.streak * 10, 80);
      const earned = Math.round((basePts + streakBonus) * mult);
      this.state.score += earned;

      // Reward 1 energy every 3 streak
      if (this.state.streak % 3 === 0) {
        this.state.energy += 1;
      }

      this.saveState();
      this.updateHUD();

      // Show explanation
      this.el.feedbackBox.className = "feedback-box success";
      this.el.feedbackHeader.textContent = `✅ Əla! +${earned} xal qazandın!`;
      this.el.feedbackText.textContent = `İzah: ${q.explanation}`;
      this.el.feedbackBox.classList.remove("hidden");

      this.gameCanvas.triggerClearObstacle(() => {
        this.el.nextLevelWrap.classList.remove("hidden");
        this.el.nextLevelBtn.textContent =
          q.id === 30 ? "🏆 Final Nəticəsini Gör →" : "Növbəti Mərhələyə Keç →";
      });
    } else {
      // Wrong answer
      this.levelAttemptedWrong = true;
      btnEl.classList.add("wrong");
      btnEl.disabled = true;
      sound.playWrong();

      let shieldUsed = false;
      if (this.state.shieldCharges > 0) {
        this.state.shieldCharges -= 1;
        shieldUsed = true;
      } else {
        this.state.streak = 0;
      }

      this.gameCanvas.triggerWrongBump(shieldUsed);
      this.saveState();
      this.updateHUD();

      this.el.feedbackBox.className = "feedback-box error";
      this.el.feedbackHeader.textContent = shieldUsed
        ? "🛡️ Səhv cavab, amma Qalxan seriyanı qorudu! Yenidən cəhd et:"
        : "❌ Səhv cavab! Gəl birlikdə düşünək:";
      this.el.feedbackText.textContent = `İpucu: ${q.hint}`;
      this.el.feedbackBox.classList.remove("hidden");
    }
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
    this.el.hintBtn.disabled = true;

    this.el.feedbackBox.className = "feedback-box hint";
    this.el.feedbackHeader.textContent = "💡 İpucu:";
    this.el.feedbackText.textContent = q.hint;
    this.el.feedbackBox.classList.remove("hidden");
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

    // Shuffle and eliminate up to 2 wrong choices
    wrongIndices.sort(() => Math.random() - 0.5);
    wrongIndices.slice(0, 2).forEach((i) => {
      this.eliminatedOptions.add(i);
      buttons[i].classList.add("eliminated");
      buttons[i].disabled = true;
    });

    this.el.fiftyBtn.disabled = true;
    this.saveState();
    this.updateHUD();
  }

  useFormulaPower() {
    const tier = this.getTierForLevel(this.state.currentLevel);
    if (tier < 3 || this.state.energy < 1 || this.levelCleared) return;
    const q = QUESTIONS[this.state.currentLevel - 1];
    this.state.energy -= 1;
    sound.playPowerup();
    this.el.formulaBtn.disabled = true;
    this.saveState();
    this.updateHUD();

    this.el.feedbackBox.className = "feedback-box hint";
    this.el.feedbackHeader.textContent = "📐 Formula Gücü (Addım-addım gedişat):";
    this.el.feedbackText.textContent = `${q.hint} (Mövzu: ${q.topic})`;
    this.el.feedbackBox.classList.remove("hidden");
  }

  advanceAfterClear() {
    const solved = this.state.currentLevel;

    // Check Tier Evolutions after Level 10 and Level 20!
    if (solved === 10) {
      this.state.currentLevel = 11;
      this.state.shieldCharges = Math.max(this.state.shieldCharges, 1);
      this.state.energy += 2;
      this.saveState();
      this.showEvolutionModal(2);
      return;
    }

    if (solved === 20) {
      this.state.currentLevel = 21;
      this.state.shieldCharges = Math.max(this.state.shieldCharges, 2);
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
    const cfg = TIERS[newTier];
    this.gameCanvas.tier = newTier;
    this.updateHUD();

    if (newTier === 2) {
      this.el.evoGlow.textContent = "🛡️";
      this.el.evoBadge.textContent = "TƏKAMÜL • MƏRHƏLƏ 10 TAMAMLANDI";
      this.el.evoTitle.textContent = `${cfg.characterTitle} Açıldı!`;
      this.el.evoDesc.textContent =
        "İlk 10 sadə mərhələni uğurla tamamladın! Qəhrəmanın Kristal Kanyona daxil olaraq gücləndi.";
      this.el.evoPerks.innerHTML = `
        <li>⚔️ Yeni görünüş: Parlayan zireh, enerji qalxanı və ikiqat tullanış</li>
        <li>✂️ <strong>50/50 Süzgəc</strong> gücü açıldı (2 səhv variantı silir)</li>
        <li>🛡️ <strong>Qoruyucu Qalxan</strong>: Səhv cavabda seriyanı qoruyur</li>
        <li>✨ Bütün xallara <strong>1.25× Çarpan</strong> və +2 ⚡ bonus enerji</li>
      `;
    } else {
      this.el.evoGlow.textContent = "👑";
      this.el.evoBadge.textContent = "ALİ TƏKAMÜL • MƏRHƏLƏ 20 TAMAMLANDI";
      this.el.evoTitle.textContent = `${cfg.characterTitle} Açıldı!`;
      this.el.evoDesc.textContent =
        "Orta səviyyəni də fəth etdin! İndi ən çətin imtahan səviyyəli məsələlər üçün əfsanəvi gücə sahibsən.";
      this.el.evoPerks.innerHTML = `
        <li>🌟 Yeni görünüş: Qızıl tac, qanadlar və fırlanan ulduz aurası</li>
        <li>📐 <strong>Formula Gücü</strong> açıldı (çətin məsələlərdə quruluş ipucusu)</li>
        <li>🛡️ <strong>İkiqat Qalxan</strong> (2 qoruyucu yük)</li>
        <li>🔥 Bütün xallara <strong>1.5× Çarpan</strong> və +2 ⚡ bonus enerji</li>
      `;
    }

    this.el.evolutionModal.classList.remove("hidden");
  }

  showVictoryScreen() {
    this.stopTimer();
    this.state.gameCompleted = true;
    this.saveState();

    sound.playVictory();
    this.gameCanvas.triggerVictory();

    this.el.questionPanel.classList.add("hidden");
    this.el.startPanel.classList.add("hidden");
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

    this.updateHUD(true);
  }

  updateHUD(isVictory = false) {
    const lvl = this.state.currentLevel;
    const tier = isVictory ? 3 : this.getTierForLevel(lvl);
    const cfg = TIERS[tier];

    this.el.hudLevel.textContent = `${lvl} / 30`;
    this.el.hudScore.textContent = String(this.state.score);
    this.el.hudStreak.textContent = `🔥 ${this.state.streak}`;
    this.el.hudEnergy.textContent = `⚡ ${this.state.energy}`;
    this.el.shieldCount.textContent = String(this.state.shieldCharges);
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
