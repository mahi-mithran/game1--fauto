(function () {
  "use strict";

  /* === CONSTANTS & PERSISTENCE KEYS === */
  const STORAGE_KEY = "filament_autoclave_best_score_v1";
  const PROGRESS_KEY = "filament_autoclave_progress_v1";
  const SCORES_KEY = "filament_autoclave_level_scores_v1";
  const UNLOCKED_KEY = "filament_autoclave_unlocked_level_v1";
  const LAST_SCORE_KEY = "filament_autoclave_last_score_v1";

  const Mode = Object.freeze({
    TITLE: "TITLE",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    SHIFT_CLEAR: "SHIFT_CLEAR",
    CAMPAIGN_CLEAR: "CAMPAIGN_CLEAR",
    GAME_OVER: "GAME_OVER"
  });

  // 6-Level Progressive Campaign
  const LEVELS = [
    {
      id: 1,
      title: "Valve Basics",
      shortDesc: "1 valve · 1 tray",
      objective: "LEVEL 1: Open Boiler Intake [Q] to raise pressure into SAFE range and sterilize 1 tray.",
      unlocked: ["intake"],
      startValves: { intake: 20, chamber: 40, bypass: 20 },
      moveBudget: 0,
      refundAmount: 2,
      surges: false,
      drift: false,
      strictSafe: false,
      anodeMode: "calm",
      trays: [
        { name: "Starter Flask Tray", minP: 48, maxP: 72, exactP: 64, rate: 20, heatMul: 0.35, vessels: 3 }
      ]
    },
    {
      id: 2,
      title: "Dual Manifold",
      shortDesc: "2 valves · 3 trays",
      objective: "LEVEL 2: Balance Intake [Q/A] & Chamber [W/S] to sterilize all 3 sealed trays.",
      unlocked: ["intake", "chamber"],
      startValves: { intake: 30, chamber: 20, bypass: 20 },
      moveBudget: 0,
      refundAmount: 2,
      surges: false,
      drift: false,
      strictSafe: false,
      anodeMode: "mild",
      trays: [
        { name: "Borosilicate Flasks", minP: 48, maxP: 68, exactP: 56, rate: 17, heatMul: 0.55, vessels: 3 },
        { name: "Triode Valve Cores", minP: 54, maxP: 74, exactP: 64, rate: 16, heatMul: 0.65, vessels: 4 },
        { name: "Vacuum Bell Set", minP: 60, maxP: 80, exactP: 72, rate: 15, heatMul: 0.72, vessels: 4 }
      ]
    },
    {
      id: 3,
      title: "Safe Pressure Hold",
      shortDesc: "3 valves · Surges",
      objective: "LEVEL 3: Hold pressure strictly in SAFE range — avoid TOO HIGH surges!",
      unlocked: ["intake", "chamber", "bypass"],
      startValves: { intake: 50, chamber: 50, bypass: 10 },
      moveBudget: 0,
      refundAmount: 2,
      surges: true,
      drift: false,
      strictSafe: true,
      anodeMode: "normal",
      trays: [
        { name: "Cathode Sleeves", minP: 50, maxP: 70, exactP: 60, rate: 15, heatMul: 0.85, vessels: 4 },
        { name: "Plate Anode Pack", minP: 46, maxP: 66, exactP: 56, rate: 14, heatMul: 0.92, vessels: 4 },
        { name: "High-Vac Diode Rack", minP: 54, maxP: 74, exactP: 64, rate: 14, heatMul: 0.98, vessels: 5 }
      ]
    },
    {
      id: 4,
      title: "Exact Match Budget",
      shortDesc: "Strict moves · Refund",
      objective: "LEVEL 4: Strict 8-move budget! Match EXACT PSI on each tray for +3 move refunds.",
      unlocked: ["intake", "chamber", "bypass"],
      startValves: { intake: 40, chamber: 40, bypass: 20 },
      moveBudget: 8,
      refundAmount: 3,
      surges: false,
      drift: false,
      strictSafe: false,
      anodeMode: "mild",
      trays: [
        { name: "Precision Triodes", minP: 54, maxP: 74, exactP: 64, rate: 16, heatMul: 0.7, vessels: 4 },
        { name: "Quartz Condenser Set", minP: 46, maxP: 66, exactP: 58, rate: 15, heatMul: 0.75, vessels: 4 },
        { name: "Filament Bridge Array", minP: 58, maxP: 78, exactP: 66, rate: 15, heatMul: 0.82, vessels: 5 }
      ]
    },
    {
      id: 5,
      title: "Anode Thermal Guard",
      shortDesc: "No overheat · 4 trays",
      objective: "LEVEL 5: Protect glass anodes! If ANY anode overheats (100%), mission fails.",
      unlocked: ["intake", "chamber", "bypass"],
      startValves: { intake: 50, chamber: 40, bypass: 20 },
      moveBudget: 20,
      refundAmount: 2,
      surges: true,
      drift: false,
      strictSafe: false,
      anodeMode: "strict",
      trays: [
        { name: "Hot Cathode Cluster", minP: 52, maxP: 72, exactP: 62, rate: 14, heatMul: 1.32, vessels: 4 },
        { name: "Thyratron Tube Tray", minP: 56, maxP: 76, exactP: 66, rate: 13.5, heatMul: 1.4, vessels: 4 },
        { name: "Mercury Vapor Rect.", minP: 48, maxP: 68, exactP: 58, rate: 13.5, heatMul: 1.44, vessels: 5 },
        { name: "Glass Seal Manifold", minP: 60, maxP: 78, exactP: 68, rate: 13, heatMul: 1.48, vessels: 5 }
      ]
    },
    {
      id: 6,
      title: "Master Autoclave",
      shortDesc: "All mechanics · Final",
      objective: "LEVEL 6 FINAL: Combine all valves, safe pressure, exact refunds & anode cooling!",
      unlocked: ["intake", "chamber", "bypass"],
      startValves: { intake: 40, chamber: 50, bypass: 10 },
      moveBudget: 12,
      refundAmount: 3,
      surges: true,
      drift: true,
      strictSafe: true,
      anodeMode: "finale",
      trays: [
        { name: "Grid Assembly Alpha", minP: 52, maxP: 70, exactP: 60, rate: 13.5, heatMul: 1.25, vessels: 4 },
        { name: "Tungsten Core Beta", minP: 56, maxP: 74, exactP: 64, rate: 13, heatMul: 1.3, vessels: 4 },
        { name: "High-Vac Triode Gamma", minP: 48, maxP: 66, exactP: 56, rate: 13, heatMul: 1.34, vessels: 5 },
        { name: "Pentode Shield Delta", minP: 60, maxP: 78, exactP: 68, rate: 12.5, heatMul: 1.38, vessels: 5 },
        { name: "Master Filament Core", minP: 54, maxP: 72, exactP: 62, rate: 12, heatMul: 1.42, vessels: 5 }
      ]
    }
  ];

  const state = {
    mode: Mode.TITLE,
    shift: 1,
    trayIndex: 0,
    traysInShift: 3,
    traysCompletedTotal: 0,
    score: loadLastScore(),
    bestScore: loadBestScore(),
    unlockedLevel: loadUnlockedLevel(),
    clearedLevels: loadClearedLevels(),
    levelScores: loadLevelScores(),
    levelStartScore: 0,
    levelExactMatches: 0,
    hintsLeft: 1,
    currentLevel: LEVELS[0],
    feedbackTimer: 0,
    streak: 1,
    muted: false,

    // Move budget & exact match puzzle refund
    moveBudget: 16, // 0 means unlimited
    movesLeft: 16,
    refundAmount: 2,
    exactMatchAwarded: false,
    refundFlash: 0,
    noMovesGrace: 0,

    // Controls (0..100 in crisp 10% notches)
    valves: {
      intake: 40,
      chamber: 40,
      bypass: 20
    },

    // Simulation metrics
    boilerPressure: 44, // 0..120 PSI
    chamberPressure: 56, // 0..120 PSI
    valveTargetPressure: 56, // deterministic valve-calculated PSI
    pressureStatus: "LOW", // LOW | SAFE | TOO HIGH
    traySealed: true,
    coreTemp: 92, // 40..190 C
    ruptureRisk: 0, // 0..100%
    sterileProgress: 0, // 0..100%
    inBand: false,
    inSweetSpot: false,
    readyToEject: false,
    ejectTimer: 0,
    swappingTray: false,
    swapTimer: 0,

    // Cooldowns & events
    purgeCooldown: 0,
    purgeFlash: 0,
    surgeActive: false,
    surgeWarning: 0,
    surgeTimer: 12,
    driftTimer: 9,
    alertText: "BOILER STANDBY",
    alertLevel: "",
    shakeTime: 0,
    shakeStrength: 0,

    // 3 Glass Anodes
    anodes: [
      { heat: 16, cracked: false, cooldown: 0, sensitivity: 0.94, coolFlash: 0 },
      { heat: 18, cracked: false, cooldown: 0, sensitivity: 1.06, coolFlash: 0 },
      { heat: 15, cracked: false, cooldown: 0, sensitivity: 1.0, coolFlash: 0 }
    ],

    currentTray: null,
    particles: [],
    sparks: [],
    steamSpawnAccum: 0,
    lastTime: 0,
    elapsed: 0
  };

  const dom = {
    canvas: document.getElementById("fx-canvas"),
    labStage: document.getElementById("lab-stage"),
    autoclaveMachine: document.getElementById("autoclave-machine"),
    chamberWindow: document.getElementById("chamber-window"),
    chamberSteamVeil: document.getElementById("chamber-steam-veil"),
    alertBanner: document.getElementById("alert-banner"),
    alertText: document.getElementById("alert-text"),
    tutorialStrip: document.getElementById("tutorial-strip"),
    tutStep1: document.getElementById("tut-step-1"),
    tutStep2: document.getElementById("tut-step-2"),
    tutStep3: document.getElementById("tut-step-3"),

    hudShift: document.getElementById("hud-shift"),
    hudTray: document.getElementById("hud-tray"),
    hudScore: document.getElementById("hud-score"),
    hudBest: document.getElementById("hud-best"),
    hudMovesCell: document.getElementById("hud-moves-cell"),
    hudMoves: document.getElementById("hud-moves"),
    hudTime: document.getElementById("hud-time"),
    hudStreak: document.getElementById("hud-streak"),

    btnHelp: document.getElementById("btn-help"),
    btnHint: document.getElementById("btn-hint"),
    btnMenu: document.getElementById("btn-menu"),
    btnLevels: document.getElementById("btn-levels"),
    btnClearSave: document.getElementById("btn-clear-save"),
    btnMute: document.getElementById("btn-mute"),
    btnPause: document.getElementById("btn-pause"),
    btnReset: document.getElementById("btn-reset"),
    btnEject: document.getElementById("btn-eject"),
    btnPurge: document.getElementById("btn-purge"),

    needlePressure: document.getElementById("needle-pressure"),
    needleBoiler: document.getElementById("needle-boiler"),
    readoutPressure: document.getElementById("readout-pressure"),
    readoutBoiler: document.getElementById("readout-boiler"),
    gaugePressure: document.getElementById("gauge-pressure"),
    gaugeBoiler: document.getElementById("gauge-boiler"),
    dialSafeArc: document.getElementById("dial-safe-arc"),

    readoutBand: document.getElementById("readout-band"),
    bandTargetZone: document.getElementById("band-target-zone"),
    bandSweetZone: document.getElementById("band-sweet-zone"),
    bandExactTick: document.getElementById("band-exact-tick"),
    bandMarker: document.getElementById("band-marker"),
    readoutTemp: document.getElementById("readout-temp"),
    barTemp: document.getElementById("bar-temp"),
    readoutRupture: document.getElementById("readout-rupture"),
    barRupture: document.getElementById("bar-rupture"),
    readoutSurge: document.getElementById("readout-surge"),
    surgeBox: document.getElementById("surge-box"),
    readoutPressureFormula: document.getElementById("readout-pressure-formula"),

    chamberStateTag: document.getElementById("chamber-state-tag"),
    pressureStatusPill: document.getElementById("pressure-status-pill"),
    readoutValveP: document.getElementById("readout-valve-p"),
    exactChip: document.getElementById("exact-chip"),
    readoutExact: document.getElementById("readout-exact"),
    readoutSeal: document.getElementById("readout-seal"),
    readoutTraysReq: document.getElementById("readout-trays-req"),
    trayAssembly: document.getElementById("tray-assembly"),
    trayName: document.getElementById("tray-name"),
    trayItems: document.getElementById("tray-items"),
    sterileLabel: document.getElementById("sterile-status-label"),
    readoutSterile: document.getElementById("readout-sterile"),
    barSterile: document.getElementById("bar-sterile"),
    trayChecklist: document.getElementById("tray-checklist"),

    anodesIntactTag: document.getElementById("anodes-intact-tag"),
    thermalGuardBar: document.getElementById("thermal-guard-bar"),
    readoutThermalGuard: document.getElementById("readout-thermal-guard"),
    anodeEls: [
      document.getElementById("anode-0"),
      document.getElementById("anode-1"),
      document.getElementById("anode-2")
    ],
    anodeTempEls: [
      document.getElementById("anode-temp-0"),
      document.getElementById("anode-temp-1"),
      document.getElementById("anode-temp-2")
    ],
    anodeFillEls: [
      document.getElementById("anode-fill-0"),
      document.getElementById("anode-fill-1"),
      document.getElementById("anode-fill-2")
    ],
    anodeStateEls: [
      document.getElementById("anode-state-0"),
      document.getElementById("anode-state-1"),
      document.getElementById("anode-state-2")
    ],

    wheelIntake: document.getElementById("wheel-intake"),
    wheelChamber: document.getElementById("wheel-chamber"),
    wheelBypass: document.getElementById("wheel-bypass"),
    valIntake: document.getElementById("val-intake"),
    valChamber: document.getElementById("val-chamber"),
    valBypass: document.getElementById("val-bypass"),

    overlay: document.getElementById("overlay"),
    overlayCard: document.querySelector(".overlay-card"),
    overlayKicker: document.getElementById("overlay-kicker"),
    overlayTitle: document.getElementById("overlay-title"),
    overlayBody: document.getElementById("overlay-body"),
    menuTabs: document.getElementById("menu-tabs"),
    tabLevels: document.getElementById("tab-levels"),
    tabInstructions: document.getElementById("tab-instructions"),
    panelLevels: document.getElementById("panel-levels"),
    panelInstructions: document.getElementById("panel-instructions"),
    levelGrid: document.getElementById("level-grid"),
    overlayStats: document.getElementById("overlay-stats"),
    ovScore: document.getElementById("ov-score"),
    ovShift: document.getElementById("ov-shift"),
    ovTrays: document.getElementById("ov-trays"),
    scoreBreakdown: document.getElementById("score-breakdown"),
    overlayAction: document.getElementById("overlay-action"),
    overlayMenuBtn: document.getElementById("overlay-menu-btn"),
    pauseBanner: document.getElementById("pause-banner"),
    btnResumeInline: document.getElementById("btn-resume-inline"),
    feedbackToast: document.getElementById("feedback-toast")
  };

  const ctx = dom.canvas.getContext("2d");

  // Lightweight Web Audio synthesizer (no external files)
  let audioCtx = null;
  function ensureAudio() {
    if (state.muted) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type, volume) {
    const ac = ensureAudio();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume || 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSteamBurst(duration, volume) {
    const ac = ensureAudio();
    if (!ac) return;
    const sampleCount = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = ac.createBufferSource();
    source.buffer = buffer;

    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1400;
    filter.Q.value = 0.7;

    const gain = ac.createGain();
    const now = ac.currentTime;
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    source.start(now);
  }

  /* === PERSISTENCE HELPERS (LOCAL STORAGE) === */
  function loadBestScore() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch (err) {
      return 0;
    }
  }

  function loadClearedLevels() {
    try {
      const raw = window.localStorage.getItem(PROGRESS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function loadLastScore() {
    try {
      const saved = window.localStorage.getItem(LAST_SCORE_KEY);
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch (err) {
      return 0;
    }
  }

  function loadUnlockedLevel() {
    try {
      const saved = window.localStorage.getItem(UNLOCKED_KEY);
      return saved ? clamp(parseInt(saved, 10) || 1, 1, LEVELS.length) : 1;
    } catch (err) {
      return 1;
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(state.clearedLevels));
      window.localStorage.setItem(SCORES_KEY, JSON.stringify(state.levelScores));
      window.localStorage.setItem(STORAGE_KEY, String(state.bestScore));
      window.localStorage.setItem(UNLOCKED_KEY, String(state.unlockedLevel));
      window.localStorage.setItem(LAST_SCORE_KEY, String(state.score));
    } catch (err) {
      // Ignore storage errors in restricted contexts
    }
  }

  function clearSavedProgress() {
    state.clearedLevels = {};
    state.levelScores = {};
    state.unlockedLevel = 1;
    state.score = 0;
    state.bestScore = 0;
    try {
      window.localStorage.removeItem(PROGRESS_KEY);
      window.localStorage.removeItem(SCORES_KEY);
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(UNLOCKED_KEY);
      window.localStorage.removeItem(LAST_SCORE_KEY);
    } catch (err) {
      // Ignore storage errors in restricted contexts
    }
    renderLevelGrid();
    showFeedback("Saved progress cleared", "warn");
    updateUI();
  }

  function loadLevelScores() {
    try {
      const raw = window.localStorage.getItem(SCORES_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function computeTotalCampaignScore() {
    let total = 0;
    for (let i = 0; i < LEVELS.length; i++) {
      total += Number(state.levelScores[LEVELS[i].id]) || 0;
    }
    return total;
  }

  function computeCampaignRank(totalScore) {
    const clearedCount = LEVELS.filter(function (l) {
      return Boolean(state.clearedLevels[l.id]);
    }).length;
    if (clearedCount === LEVELS.length && totalScore >= 12000) return "S";
    if (clearedCount >= 5 || totalScore >= 8000) return "A";
    if (clearedCount >= 3 || totalScore >= 4000) return "B";
    return "C";
  }

  function renderScoreBreakdown(rows) {
    if (!dom.scoreBreakdown) return;
    if (!rows || !rows.length) {
      dom.scoreBreakdown.hidden = true;
      dom.scoreBreakdown.innerHTML = "";
      return;
    }
    dom.scoreBreakdown.innerHTML = rows
      .map(function (r) {
        return (
          '<div class="score-row' + (r.cls ? " " + r.cls : "") + '">' +
          "<span>" + r.label + "</span>" +
          "<strong>" + r.value + "</strong>" +
          "</div>"
        );
      })
      .join("");
    dom.scoreBreakdown.hidden = false;
  }

  function showFeedback(text, kind) {
    if (!dom.feedbackToast) return;
    dom.feedbackToast.textContent = text;
    dom.feedbackToast.className = "feedback-toast show" + (kind ? " " + kind : "");
    state.feedbackTimer = 2.1;
  }

  function setMenuTab(tabName) {
    const showLevels = tabName === "levels";
    dom.tabLevels.classList.toggle("active", showLevels);
    dom.tabLevels.setAttribute("aria-selected", String(showLevels));
    dom.tabInstructions.classList.toggle("active", !showLevels);
    dom.tabInstructions.setAttribute("aria-selected", String(!showLevels));
    dom.panelLevels.hidden = !showLevels;
    dom.panelInstructions.hidden = showLevels;
  }

  function isLevelUnlocked(levelId) {
    if (levelId <= state.unlockedLevel) return true;
    // Allow replaying any completed level OR advancing to the level after a completed one
    return Boolean(state.clearedLevels[levelId] || state.clearedLevels[levelId - 1]);
  }

  function saveBestScore() {
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(state.bestScore));
      } catch (err) {
        // Ignore storage errors in restricted contexts
      }
    }
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function setAlert(text, level) {
    state.alertText = text;
    state.alertLevel = level || "";
  }

  function buildTrayFor(shift, index) {
    const lvl = LEVELS[clamp(shift - 1, 0, LEVELS.length - 1)];
    const t = lvl.trays[clamp(index, 0, lvl.trays.length - 1)];
    const sweetCenter = (t.minP + t.maxP) * 0.5;
    return {
      name: t.name,
      minP: t.minP,
      maxP: t.maxP,
      exactP: t.exactP,
      sweetMin: Math.round(sweetCenter - (t.maxP - t.minP) * 0.24),
      sweetMax: Math.round(sweetCenter + (t.maxP - t.minP) * 0.24),
      rate: t.rate,
      heatMul: t.heatMul,
      vessels: t.vessels
    };
  }

  function isValveUnlocked(name) {
    if (!state.currentLevel) return true;
    return state.currentLevel.unlocked.indexOf(name) !== -1;
  }

  function renderLevelGrid() {
    if (!dom.levelGrid) return;
    dom.levelGrid.innerHTML = "";
    for (let i = 0; i < LEVELS.length; i++) {
      const lvl = LEVELS[i];
      const unlocked = isLevelUnlocked(lvl.id);
      const cleared = Boolean(state.clearedLevels[lvl.id]);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-btn";
      if (cleared) btn.classList.add("cleared");
      if (state.shift === lvl.id) btn.classList.add("current");
      if (!unlocked) btn.classList.add("locked");
      btn.disabled = !unlocked;
      const bestLvlPts = Number(state.levelScores[lvl.id]) || 0;
      const descText = !unlocked
        ? "Complete Level " + (lvl.id - 1)
        : bestLvlPts > 0
          ? "Best: " + bestLvlPts + " pts"
          : lvl.shortDesc;
      btn.innerHTML =
        '<span class="lvl-num">Level ' + lvl.id + (cleared ? " ✓" : unlocked ? "" : " 🔒") + "</span>" +
        '<span class="lvl-name">' + lvl.title + "</span>" +
        '<span class="lvl-desc">' + descText + "</span>";
      btn.addEventListener("click", (function (id) {
        return function () {
          if (!isLevelUnlocked(id)) {
            showFeedback("Complete Level " + (id - 1) + " first!", "warn");
            return;
          }
          ensureAudio();
          startShift(id);
        };
      })(lvl.id));
      dom.levelGrid.appendChild(btn);
    }
  }

  function renderTrayChecklist() {
    if (!dom.trayChecklist) return;
    dom.trayChecklist.innerHTML = "";
    for (let i = 0; i < state.traysInShift; i++) {
      const badge = document.createElement("span");
      const isDone = i < state.trayIndex || (i === state.trayIndex && (state.readyToEject || state.swappingTray));
      const isCurrent = i === state.trayIndex && !isDone;
      badge.className = "tray-dot" + (isDone ? " complete" : isCurrent ? " active" : "");
      badge.textContent = "T" + (i + 1) + (isDone ? " ✓" : isCurrent ? " ●" : "");
      dom.trayChecklist.appendChild(badge);
    }
  }

  function renderTrayVessels(tray) {
    dom.trayItems.innerHTML = "";
    const count = tray ? tray.vessels : 4;
    for (let i = 0; i < count; i++) {
      const v = document.createElement("div");
      v.className = "tray-vessel" + (i % 2 === 1 ? " tall" : "");
      if (state.sterileProgress >= 100) {
        v.classList.add("sterilized");
      }
      dom.trayItems.appendChild(v);
    }
    renderTrayChecklist();
  }

  function loadTray(shift, index) {
    state.trayIndex = index;
    state.currentTray = buildTrayFor(shift, index);
    state.sterileProgress = 0;
    state.readyToEject = false;
    state.ejectTimer = 0;
    state.exactMatchAwarded = false;
    state.refundFlash = 0;
    dom.trayName.textContent = state.currentTray.name;
    renderTrayVessels(state.currentTray);
    updateSafeArc();
  }

  function updateSafeArc() {
    if (!state.currentTray || !dom.dialSafeArc) return;
    const startDeg = -125 + (state.currentTray.minP / 120) * 250;
    const endDeg = -125 + (state.currentTray.maxP / 120) * 250;
    const startPct = Math.max(0, (startDeg + 180) / 360 * 100);
    const endPct = Math.min(100, (endDeg + 180) / 360 * 100);
    dom.dialSafeArc.style.setProperty("--arc-start", startPct.toFixed(1) + "%");
    dom.dialSafeArc.style.setProperty("--arc-end", endPct.toFixed(1) + "%");
  }

  function startShift(shiftNum) {
    const clampedLevel = clamp(shiftNum, 1, LEVELS.length);
    const lvl = LEVELS[clampedLevel - 1];
    state.shift = lvl.id;
    state.currentLevel = lvl;
    state.traysInShift = lvl.trays.length;
    state.mode = Mode.PLAYING;

    state.surgeActive = false;
    state.surgeWarning = 0;
    state.surgeTimer = lvl.surges ? (lvl.id === 6 ? 8.5 : 10.5) : 9999;
    state.driftTimer = lvl.drift ? 9.0 : 9999;

    state.moveBudget = lvl.moveBudget;
    state.movesLeft = lvl.moveBudget;
    state.refundAmount = lvl.refundAmount;
    state.exactMatchAwarded = false;
    state.refundFlash = 0;
    state.noMovesGrace = 0;
    state.levelStartScore = state.score;
    state.levelExactMatches = 0;
    state.hintsLeft = Math.max(1, state.hintsLeft);

    state.valves.intake = lvl.startValves.intake;
    state.valves.chamber = lvl.startValves.chamber;
    state.valves.bypass = lvl.startValves.bypass;
    state.valveTargetPressure = computeValvePressure();
    state.chamberPressure = state.valveTargetPressure;
    state.boilerPressure = clamp(24 + state.valves.intake * 0.78 - state.valves.bypass * 0.22, 8, 120);
    state.coreTemp = 48 + state.chamberPressure * 1.1;
    state.ruptureRisk = 0;
    state.purgeCooldown = 0;
    state.traySealed = true;
    state.elapsed = 0;

    for (let i = 0; i < state.anodes.length; i++) {
      state.anodes[i].heat = lvl.anodeMode === "calm" ? 10 : lvl.anodeMode === "strict" ? 24 : 16;
      state.anodes[i].cracked = false;
      state.anodes[i].cooldown = 0;
      state.anodes[i].coolFlash = 0;
    }

    loadTray(lvl.id, 0);
    setAlert(lvl.objective, "good");
    hideOverlay();
    dom.btnPause.disabled = false;
    dom.btnPurge.disabled = false;
    playTone(220, 440, 0.25, "triangle", 0.08);
    updateUI();
  }

  function startNewGame() {
    ensureAudio();
    state.score = 0;
    state.streak = 1;
    state.traysCompletedTotal = 0;
    state.particles = [];
    state.sparks = [];
    startShift(1);
  }

  function showOverlay(kicker, title, body, buttonLabel, showStats, showMenuBtn, cardClass, hideMenuPanels) {
    dom.overlayKicker.textContent = kicker;
    dom.overlayTitle.textContent = title;
    dom.overlayBody.textContent = body;
    dom.overlayAction.textContent = buttonLabel;
    dom.overlayStats.hidden = !showStats;
    dom.overlayMenuBtn.hidden = !showMenuBtn;
    if (dom.overlayCard) {
      dom.overlayCard.classList.remove("fail-pressure", "fail-overheat", "victory-screen");
      if (cardClass) dom.overlayCard.classList.add(cardClass);
    }
    if (dom.menuTabs && dom.panelLevels && dom.panelInstructions) {
      const hideTabs = Boolean(hideMenuPanels);
      dom.menuTabs.hidden = hideTabs;
      if (hideTabs) {
        dom.panelLevels.hidden = true;
        dom.panelInstructions.hidden = true;
      } else {
        setMenuTab(dom.tabInstructions.classList.contains("active") ? "instructions" : "levels");
      }
    }
    if (showStats) {
      const totalCampaign = computeTotalCampaignScore();
      dom.ovScore.textContent = String(state.score);
      dom.ovShift.textContent = String(totalCampaign);
      dom.ovTrays.textContent = computeCampaignRank(totalCampaign);
    } else {
      renderScoreBreakdown([]);
    }
    renderLevelGrid();
    dom.overlay.classList.add("visible");
  }

  function openMainMenu(tab) {
    if (state.mode === Mode.PLAYING) {
      state.mode = Mode.PAUSED;
    }
    setMenuTab(tab || "levels");
    showOverlay(
      "VACUUM TUBE LABORATORY // MAIN MENU",
      "Filament Autoclave",
      "Select Level 1 or any completed level, review the laboratory instructions, or launch your next shift.",
      state.mode === Mode.PAUSED ? "Resume Level " + state.shift : "Start Game",
      false,
      false
    );
    updateUI();
  }

  function hideOverlay() {
    dom.overlay.classList.remove("visible");
  }

  function triggerShake(duration, strength) {
    state.shakeTime = Math.max(state.shakeTime, duration);
    state.shakeStrength = Math.max(state.shakeStrength, strength);
  }

  function spawnSteamPlume(x, y, count, speedMul) {
    const sp = speedMul || 1;
    for (let i = 0; i < count; i++) {
      if (state.particles.length > 160) break;
      state.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 32 * sp,
        vy: -(36 + Math.random() * 52) * sp,
        r: 10 + Math.random() * 16,
        grow: 18 + Math.random() * 16,
        alpha: 0.22 + Math.random() * 0.2,
        life: 0,
        maxLife: 1.2 + Math.random() * 1.1
      });
    }
  }

  function spawnSparks(x, y, count) {
    for (let i = 0; i < count; i++) {
      if (state.sparks.length > 90) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 180;
      state.sparks.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.45,
        size: 1.8 + Math.random() * 2.2
      });
    }
  }

  /* === PER-LEVEL HELP ASSISTANT === */
  function openLevelHelp() {
    if (state.mode === Mode.PLAYING) {
      state.mode = Mode.PAUSED;
    }
    const lvl = state.currentLevel || LEVELS[0];
    const tray = state.currentTray;
    const unlockedList = lvl.unlocked.map(function (v) { return v.toUpperCase(); }).join(", ");
    const budgetText = lvl.moveBudget > 0 ? lvl.moveBudget + " moves (refund +" + lvl.refundAmount + " on Exact PSI)" : "Unlimited moves";
    const helpTips = [
      { label: "Unlocked Valves", value: unlockedList },
      { label: "Safe Band", value: tray ? tray.minP + " – " + tray.maxP + " PSI" : "48 – 72 PSI" },
      { label: "Exact Match Target", value: tray ? tray.exactP + " PSI" : "64 PSI" },
      { label: "Move Budget", value: budgetText },
      { label: "Anode Safety", value: lvl.anodeMode === "strict" ? "Keep ALL 3 intact" : "Cool with [1/2/3]", cls: lvl.anodeMode === "strict" ? "fail-highlight" : "" }
    ];
    showOverlay(
      "LEVEL " + lvl.id + " HELP ASSISTANT",
      lvl.title,
      lvl.objective,
      "Back to Level " + lvl.id,
      false,
      true,
      "",
      true
    );
    renderScoreBreakdown(helpTips);
    updateUI();
  }

  /* === PER-LEVEL HINT REWARD SYSTEM === */
  function useHint() {
    if (state.mode !== Mode.PLAYING || !state.currentTray) return;
    if (state.hintsLeft <= 0) {
      showFeedback("No hints left — clear a level or hit Exact Match to earn +1 hint!", "warn");
      return;
    }
    state.hintsLeft -= 1;
    const calc = calculatePressureFromValves(state.valves);
    const diff = state.currentTray.exactP - calc.totalPSI;
    let tip = "";
    if (diff === 0) {
      tip = "HOLD! You are already at Exact " + state.currentTray.exactP + " PSI!";
    } else if (diff > 0) {
      tip = "Raise pressure +" + diff + " PSI (open Intake [Q] or Chamber [W]) → target " + state.currentTray.exactP + " PSI.";
    } else {
      tip = "Lower pressure " + diff + " PSI (open Bleed [E] or close Intake [A]) → target " + state.currentTray.exactP + " PSI.";
    }
    setAlert("HINT: " + tip, "warn");
    showFeedback("HINT USED (" + state.hintsLeft + " left): " + tip, "good");
    playTone(523.25, 659.25, 0.16, "sine", 0.06);
    updateUI();
  }
  function spendMove() {
    if (state.moveBudget <= 0) return true; // Unlimited mode
    if (state.movesLeft <= 0) return false;
    state.movesLeft -= 1;
    state.noMovesGrace = 0;
    return true;
  }

  function checkExactMatchRefund() {
    if (!state.currentTray || state.exactMatchAwarded || state.swappingTray) return false;
    const rawValveP = computeValvePressure();
    const isSafe = classifyPressure(rawValveP, state.currentTray) === "SAFE";
    // Consistent rule: exact match must match target PSI AND sit inside the defined SAFE range
    if (isSafe && rawValveP === state.currentTray.exactP) {
      state.exactMatchAwarded = true;
      state.levelExactMatches += 1;
      state.refundFlash = 1.6;
      const refund = state.refundAmount;
      if (state.moveBudget > 0) {
        state.movesLeft += refund;
      }
      state.score += 120 * state.streak;
      saveBestScore();

      const rect = dom.chamberWindow.getBoundingClientRect();
      const stageRect = dom.labStage.getBoundingClientRect();
      spawnSparks(
        rect.left - stageRect.left + rect.width * 0.5,
        rect.top - stageRect.top + rect.height * 0.35,
        18
      );
      playTone(659.25, 987.77, 0.22, "triangle", 0.08);
      const msg =
        state.moveBudget > 0
          ? "EXACT MATCH " + state.currentTray.exactP + " PSI! +" + refund + " MOVES REFUNDED"
          : "EXACT MATCH " + state.currentTray.exactP + " PSI! +BONUS";
      setAlert(msg, "good");
      showFeedback(msg, "good");
      return true;
    }
    return false;
  }

  function adjustValve(name, delta) {
    if (state.mode !== Mode.PLAYING) return;
    if (!isValveUnlocked(name)) {
      const msg = name.toUpperCase() + " valve is locked on Level " + state.shift;
      setAlert(msg, "warn");
      showFeedback(msg, "warn");
      playTone(110, 95, 0.08, "square", 0.04);
      updateUI();
      return;
    }
    const prev = state.valves[name];
    const next = clamp(Math.round(prev + delta), 0, 100);
    if (next === prev) {
      showFeedback(name.toUpperCase() + " already at " + next + "% limit", "warn");
      playTone(120, 100, 0.07, "square", 0.03);
      return;
    }
    if (!spendMove()) {
      showFeedback("MOVE RUNOUT — match SAFE/EXACT or reset level!", "error");
      setAlert("OUT OF MOVES — HIT EXACT MATCH OR WAIT IF SAFE!", "danger");
      playTone(130, 90, 0.14, "sawtooth", 0.06);
      updateUI();
      return;
    }
    state.valves[name] = next;
    state.valveTargetPressure = computeValvePressure();
    const wheelEl = document.getElementById("wheel-" + name);
    if (wheelEl) {
      wheelEl.classList.add("turning");
      window.setTimeout(function () {
        wheelEl.classList.remove("turning");
      }, 260);
    }
    playTone(delta > 0 ? 180 : 140, delta > 0 ? 230 : 110, 0.06, "square", 0.035);
    if (name === "bypass" && state.valves.bypass > 50) {
      const w = dom.labStage.clientWidth;
      const h = dom.labStage.clientHeight;
      spawnSteamPlume(w * 0.86, h * 0.14, 4, 1.15);
    }
    if (!checkExactMatchRefund()) {
      const status = classifyPressure(state.valveTargetPressure, state.currentTray);
      if (status === "TOO HIGH") {
        showFeedback("Pressure TOO HIGH (" + state.valveTargetPressure + " PSI) — bleed steam!", "error");
      }
    }
    updateUI();
  }

  function coolAnode(index) {
    if (state.mode !== Mode.PLAYING) return;
    const anode = state.anodes[index];
    if (!anode) return;
    if (anode.cracked) {
      showFeedback("Anode AN-" + (index + 1) + " is already shattered!", "error");
      playTone(110, 80, 0.09, "sawtooth", 0.04);
      return;
    }
    if (anode.cooldown > 0) {
      showFeedback("AN-" + (index + 1) + " cooling jacket recharging...", "warn");
      return;
    }
    if (!spendMove()) {
      showFeedback("MOVE RUNOUT — cannot pulse cooling jacket!", "error");
      setAlert("OUT OF MOVES — CANNOT PULSE COOLING JACKET!", "danger");
      updateUI();
      return;
    }

    anode.heat = Math.max(0, anode.heat - 26);
    anode.cooldown = 1.6;
    anode.coolFlash = 0.45;
    state.boilerPressure = Math.max(10, state.boilerPressure - 7);
    state.chamberPressure = Math.max(10, state.chamberPressure - 4);

    const rect = dom.anodeEls[index].getBoundingClientRect();
    const stageRect = dom.labStage.getBoundingClientRect();
    spawnSteamPlume(
      rect.left - stageRect.left + rect.width * 0.5,
      rect.top - stageRect.top + rect.height * 0.35,
      8,
      1.3
    );
    playSteamBurst(0.28, 0.07);
    updateUI();
  }

  function emergencyPurge() {
    if (state.mode !== Mode.PLAYING || state.purgeCooldown > 0) return;
    state.purgeCooldown = 4.2;
    state.purgeFlash = 0.55;
    state.boilerPressure = Math.max(12, state.boilerPressure - 30);
    state.chamberPressure = Math.max(12, state.chamberPressure - 26);
    state.coreTemp = Math.max(55, state.coreTemp - 20);
    state.ruptureRisk = Math.max(0, state.ruptureRisk - 28);
    state.sterileProgress = Math.max(0, state.sterileProgress - 8);
    state.readyToEject = false;

    for (let i = 0; i < state.anodes.length; i++) {
      if (!state.anodes[i].cracked) {
        state.anodes[i].heat = Math.max(0, state.anodes[i].heat - 18);
      }
    }

    const w = dom.labStage.clientWidth;
    const h = dom.labStage.clientHeight;
    spawnSteamPlume(w * 0.16, h * 0.16, 12, 1.8);
    spawnSteamPlume(w * 0.5, h * 0.12, 14, 1.9);
    spawnSteamPlume(w * 0.84, h * 0.16, 12, 1.8);
    triggerShake(0.32, 7);
    playSteamBurst(0.6, 0.12);
    setAlert("EMERGENCY PURGE VENTED STEAM!", "warn");
    updateUI();
  }

  /* === LIVE VALVE-TO-PRESSURE CALCULATION SYSTEM === */
  function calculatePressureFromValves(valves) {
    const v = valves || state.valves;
    const basePSI = 20;
    const intakePSI = Math.round(v.intake * 0.8);
    const chamberPSI = Math.round(v.chamber * 0.4);
    const bypassPSI = Math.round(v.bypass * 0.6);
    const surgePSI = state.surgeActive ? 14 + state.shift * 2 : 0;
    const totalPSI = clamp(basePSI + intakePSI + chamberPSI - bypassPSI + surgePSI, 0, 120);
    return {
      basePSI: basePSI,
      intakePSI: intakePSI,
      chamberPSI: chamberPSI,
      bypassPSI: bypassPSI,
      surgePSI: surgePSI,
      totalPSI: totalPSI,
      status: classifyPressure(totalPSI, state.currentTray)
    };
  }

  function computeValvePressure() {
    return calculatePressureFromValves(state.valves).totalPSI;
  }

  function formatPressureFormula(calc) {
    const surgePart = calc.surgePSI > 0 ? " + " + calc.surgePSI : "";
    return (
      calc.basePSI +
      " + " +
      calc.intakePSI +
      " + " +
      calc.chamberPSI +
      " − " +
      calc.bypassPSI +
      surgePart +
      " = " +
      calc.totalPSI +
      " PSI"
    );
  }

  function classifyPressure(pressure, tray) {
    if (!tray) return "LOW";
    if (pressure < tray.minP) return "LOW";
    if (pressure > tray.maxP) return "TOO HIGH";
    return "SAFE";
  }

  function completeTray(manualBonus) {
    if (state.swappingTray) return;
    state.swappingTray = true;
    state.swapTimer = 0.55;
    state.readyToEject = false;
    state.traySealed = false;
    state.traysCompletedTotal += 1;

    const intact = state.anodes.filter(function (a) { return !a.cracked; }).length;
    const basePts = 250 + state.shift * 75;
    const bonus = (manualBonus ? 150 : 0) + intact * 40;
    const usedStreak = state.streak;
    const totalPts = (basePts + bonus) * usedStreak;
    state.score += totalPts;
    state.streak = Math.min(5, state.streak + 1);
    saveBestScore();

    const rect = dom.chamberWindow.getBoundingClientRect();
    const stageRect = dom.labStage.getBoundingClientRect();
    spawnSteamPlume(
      rect.left - stageRect.left + rect.width * 0.5,
      rect.top - stageRect.top + rect.height * 0.5,
      10,
      1.1
    );
    playTone(523.25, 783.99, 0.28, "triangle", 0.09);
    dom.trayAssembly.classList.add("swapping");
    setAlert(
      manualBonus
        ? "SEAL BONUS! +" + totalPts
        : "TRAY STERILIZED!",
      "good"
    );
  }

  /* === OVERALL FAILURE SCREEN (PRESSURE / OVERHEATING / MOVES) === */
  function triggerGameOver(reasonTitle, reasonText, failureKind) {
    state.mode = Mode.GAME_OVER;
    saveBestScore();
    dom.btnPause.disabled = true;
    dom.btnPurge.disabled = true;
    dom.btnEject.disabled = true;
    triggerShake(0.5, 11);
    playTone(130, 42, 0.55, "sawtooth", 0.11);

    const kind = failureKind || "pressure";
    const intact = state.anodes.filter(function (a) { return !a.cracked; }).length;
    let peakHeat = 0;
    for (let i = 0; i < state.anodes.length; i++) {
      if (state.anodes[i].heat > peakHeat) peakHeat = state.anodes[i].heat;
    }
    const peakTempC = Math.round(40 + peakHeat * 1.8);
    const kicker =
      kind === "overheat"
        ? "THERMAL FAILURE // GLASS ANODES OVERHEATED"
        : kind === "moves"
          ? "BUDGET EXHAUSTED // OUT OF MOVES"
          : "PRESSURE FAILURE // CONTAINMENT BREACHED";
    const cardClass = kind === "overheat" ? "fail-overheat" : "fail-pressure";

    showOverlay(
      kicker,
      reasonTitle,
      reasonText,
      "Retry Level " + state.shift,
      true,
      true,
      cardClass,
      true
    );
    renderScoreBreakdown([
      {
        label: "Chamber Pressure",
        value: Math.round(state.chamberPressure) + " PSI (" + state.pressureStatus + ")",
        cls: kind === "pressure" ? "fail-highlight" : ""
      },
      {
        label: "Peak Anode Temp",
        value: peakTempC + "°C (" + intact + "/3 intact)",
        cls: kind === "overheat" ? "fail-highlight" : ""
      },
      {
        label: "Time Survived",
        value: formatTime(state.elapsed)
      },
      {
        label: "Trays Sterilized",
        value: state.trayIndex + " / " + state.traysInShift
      },
      {
        label: "Level " + state.shift + " Failure — Score",
        value: state.score + " pts",
        cls: "total-row"
      }
    ]);
    setAlert(reasonTitle, "danger");
    updateUI();
  }

  /* === LEVEL COMPLETION SCORING & FINAL CAMPAIGN SUMMARY === */
  function triggerShiftClear() {
    const intact = state.anodes.filter(function (a) { return !a.cracked; }).length;
    const baseCompletion = 500 * state.shift;
    const anodeBonus = intact * 200 * state.shift;
    const movesBonus = state.moveBudget > 0 ? state.movesLeft * 45 : 0;
    const exactBonus = state.levelExactMatches * 150;
    const levelEarned = (state.score - state.levelStartScore) + baseCompletion + anodeBonus + movesBonus + exactBonus;
    state.score += baseCompletion + anodeBonus + movesBonus + exactBonus;
    state.hintsLeft = Math.min(5, state.hintsLeft + 1); // Reward +1 hint per cleared level

    state.clearedLevels[state.shift] = true;
    state.unlockedLevel = Math.max(state.unlockedLevel, Math.min(LEVELS.length, state.shift + 1));
    state.levelScores[state.shift] = Math.max(
      Number(state.levelScores[state.shift]) || 0,
      levelEarned
    );
    const totalCampaign = computeTotalCampaignScore();
    if (totalCampaign > state.bestScore) {
      state.bestScore = totalCampaign;
    }
    saveProgress();
    saveBestScore();
    dom.btnPause.disabled = true;
    dom.btnPurge.disabled = true;
    dom.btnEject.disabled = true;
    playTone(440, 880, 0.35, "triangle", 0.1);

    if (state.shift >= LEVELS.length) {
      state.mode = Mode.CAMPAIGN_CLEAR;
      const rank = computeCampaignRank(totalCampaign);
      const summaryRows = LEVELS.map(function (lvl) {
        const pts = Number(state.levelScores[lvl.id]) || 0;
        return {
          label: "L" + lvl.id + " · " + lvl.title,
          value: pts + " pts",
          cls: state.clearedLevels[lvl.id] ? "done-lvl" : ""
        };
      });
      summaryRows.push({
        label: "FINAL CAMPAIGN SCORE (Rank " + rank + ")",
        value: totalCampaign + " pts",
        cls: "total-row"
      });
      showOverlay(
        "ALL 6 LEVELS MASTERED // VICTORY",
        "Autoclave Certified!",
        "Final Score: " + totalCampaign + " pts (Rank " + rank + "). Every vacuum tube tray sterilized and logged!",
        "Play Again (Level 1)",
        true,
        true,
        "victory-screen",
        true
      );
      renderScoreBreakdown(summaryRows);
      setAlert("VICTORY! FINAL SCORE: " + totalCampaign + " PTS — RANK " + rank + "!", "good");
    } else {
      const nextLvl = LEVELS[state.shift];
      state.mode = Mode.SHIFT_CLEAR;
      showOverlay(
        "LEVEL " + state.shift + " COMPLETE",
        state.currentLevel.title + " Cleared!",
        "Next: Level " + nextLvl.id + " — " + nextLvl.title + " (" + nextLvl.shortDesc + ").",
        "Start Level " + nextLvl.id,
        true,
        true,
        "victory-screen",
        true
      );
      renderScoreBreakdown([
        { label: "Completion Bonus", value: "+" + baseCompletion },
        { label: "Anode Integrity (" + intact + "/3)", value: "+" + anodeBonus },
        { label: "Moves Remaining", value: "+" + movesBonus },
        { label: "Exact Match Bonus", value: "+" + exactBonus },
        { label: "Level " + state.shift + " Score", value: levelEarned + " pts", cls: "total-row" }
      ]);
      setAlert("LEVEL " + state.shift + " CLEARED! +" + levelEarned + " PTS", "good");
    }
    updateUI();
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  function stepSimulation(dt) {
    // Freeze game simulation AND timer completely when paused
    if (state.mode === Mode.PAUSED) {
      return;
    }

    if (state.mode === Mode.PLAYING) {
      state.elapsed += dt;
    }

    if (state.shakeTime > 0) {
      state.shakeTime = Math.max(0, state.shakeTime - dt);
    }
    if (state.purgeFlash > 0) {
      state.purgeFlash = Math.max(0, state.purgeFlash - dt);
    }
    if (state.purgeCooldown > 0) {
      state.purgeCooldown = Math.max(0, state.purgeCooldown - dt);
    }
    if (state.refundFlash > 0) {
      state.refundFlash = Math.max(0, state.refundFlash - dt);
    }
    if (state.feedbackTimer > 0) {
      state.feedbackTimer = Math.max(0, state.feedbackTimer - dt);
      if (state.feedbackTimer === 0 && dom.feedbackToast) {
        dom.feedbackToast.classList.remove("show");
      }
    }

    // Update particles regardless of mode so idle steam feels alive
    updateParticles(dt);

    if (state.mode !== Mode.PLAYING) {
      // Gentle ambient steam on title/overlays
      state.steamSpawnAccum += dt;
      if (state.steamSpawnAccum > 0.45) {
        state.steamSpawnAccum = 0;
        const w = dom.labStage.clientWidth;
        const h = dom.labStage.clientHeight;
        spawnSteamPlume(w * (0.18 + Math.random() * 0.64), h * 0.25, 1, 0.55);
      }
      return;
    }

    // Handle tray swap animation
    if (state.swappingTray) {
      state.swapTimer -= dt;
      if (state.swapTimer <= 0) {
        state.swappingTray = false;
        state.traySealed = true;
        dom.trayAssembly.classList.remove("swapping");
        if (state.trayIndex + 1 >= state.traysInShift) {
          triggerShiftClear();
          return;
        }
        loadTray(state.shift, state.trayIndex + 1);
      }
    }

    // Surge event scheduling (enabled on levels with surges)
    if (state.currentLevel.surges) {
      state.surgeTimer -= dt;
      if (!state.surgeActive && state.surgeWarning <= 0 && state.surgeTimer <= 0) {
        state.surgeWarning = 3.2;
        playTone(300, 380, 0.18, "sawtooth", 0.045);
        setAlert("INCOMING BOILER SURGE — READY CONDENSER BLEED!", "warn");
      }
      if (state.surgeWarning > 0) {
        state.surgeWarning -= dt;
        if (state.surgeWarning <= 0) {
          state.surgeActive = true;
          state.surgeTimer = 3.6 + Math.min(2.5, state.shift * 0.35);
          triggerShake(0.25, 4);
          playSteamBurst(0.45, 0.08);
          setAlert("BOILER PRESSURE SURGE ACTIVE!", "danger");
        }
      } else if (state.surgeActive && state.surgeTimer <= 0) {
        state.surgeActive = false;
        state.surgeTimer = state.shift === 6 ? 9.5 : 11.5;
        setAlert("SURGE SUBSIDED — STABILIZE CHAMBER", "");
      }
    }

    // Valve drift twist (enabled on Level 6 finale)
    if (state.currentLevel.drift) {
      state.driftTimer -= dt;
      if (state.driftTimer <= 0) {
        state.driftTimer = 8.5;
        const keys = state.currentLevel.unlocked;
        const target = keys[Math.floor(Math.random() * keys.length)];
        const shiftDir = target === "bypass" ? -10 : 10;
        state.valves[target] = clamp(state.valves[target] + shiftDir, 0, 100);
        playTone(155, 130, 0.1, "square", 0.04);
      }
    }

    // Deterministic valve-driven pressure model
    const intake = state.valves.intake / 100;
    const bypass = state.valves.bypass / 100;
    const surgeBoost = state.surgeActive ? 14 + state.shift * 2 : 0;

    state.valveTargetPressure = computeValvePressure();
    const boilerTarget = clamp(24 + intake * 78 - bypass * 22 + surgeBoost, 8, 120);
    state.boilerPressure += (boilerTarget - state.boilerPressure) * 2.2 * dt;

    // Chamber pressure tracks valve-set equilibrium cleanly and responsively
    state.chamberPressure += (state.valveTargetPressure - state.chamberPressure) * 2.6 * dt;

    // Core temperature follows chamber pressure
    const targetTemp = 48 + state.chamberPressure * 1.18 + (state.surgeActive ? 8 : 0);
    state.coreTemp += (targetTemp - state.coreTemp) * 0.65 * dt;

    // Explicit LOW / SAFE / TOO HIGH classification
    const tray = state.currentTray;
    state.pressureStatus = classifyPressure(state.chamberPressure, tray);

    // Overpressure rupture check (tighter on Levels 3 & 6 with strictSafe)
    const highThreshold = state.currentLevel.strictSafe ? tray.maxP + 4 : 88;
    if (state.chamberPressure > highThreshold || state.boilerPressure >= 102) {
      const overAmt = Math.max(state.chamberPressure - highThreshold, state.boilerPressure - 102);
      const speedMul = state.currentLevel.strictSafe ? 1.45 : 1.0;
      state.ruptureRisk = clamp(state.ruptureRisk + (8 + overAmt * 0.9) * speedMul * dt, 0, 100);
      if (state.ruptureRisk > 38) {
        triggerShake(0.08, 2.5);
      }
      if (state.ruptureRisk >= 100) {
        triggerGameOver(
          "Safe Pressure Limit Breached",
          "Pressure remained TOO HIGH past the safe limit! Open Condenser Bleed [E] or Emergency Purge [Space] promptly.",
          "pressure"
        );
        return;
      }
    } else {
      state.ruptureRisk = Math.max(0, state.ruptureRisk - 11 * dt);
    }

    // Sterilization logic
    state.inBand = state.pressureStatus === "SAFE";
    state.inSweetSpot =
      state.chamberPressure >= tray.sweetMin && state.chamberPressure <= tray.sweetMax;

    if (!state.swappingTray) {
      if (state.inBand && !state.readyToEject) {
        const gain = tray.rate * (state.inSweetSpot ? 1.38 : 1.0);
        state.sterileProgress = clamp(state.sterileProgress + gain * dt, 0, 100);
        if (state.sterileProgress >= 100) {
          state.readyToEject = true;
          state.ejectTimer = 2.1;
          renderTrayVessels(tray);
          playTone(587.33, 880, 0.18, "sine", 0.08);
          setAlert("TRAY STERILIZED — HIT ENTER TO SEAL BONUS!", "good");
        }
      } else if (!state.readyToEject) {
        const decay = state.chamberPressure < tray.minP ? 2.4 : 1.4;
        state.sterileProgress = Math.max(0, state.sterileProgress - decay * dt);
      } else {
        state.ejectTimer -= dt;
        if (state.ejectTimer <= 0) {
          completeTray(false);
        }
      }
    }

    // Glass Anodes overheating simulation
    const intactCount = state.anodes.filter(function (a) { return !a.cracked; }).length;
    const loadShare = intactCount > 0 ? 3 / intactCount : 3;
    let hottest = 0;

    for (let i = 0; i < state.anodes.length; i++) {
      const a = state.anodes[i];
      if (a.cooldown > 0) a.cooldown = Math.max(0, a.cooldown - dt);
      if (a.coolFlash > 0) a.coolFlash = Math.max(0, a.coolFlash - dt);
      if (a.cracked) continue;

      const thermalDrive =
        Math.max(0, state.chamberPressure - 40) * 0.17 +
        Math.max(0, state.boilerPressure - 58) * 0.14 +
        (state.surgeActive ? 7.5 : 0);
      const cooling = 7.2 + bypass * 17.5;
      const net = (thermalDrive * a.sensitivity * tray.heatMul * (0.7 + loadShare * 0.3)) - cooling;

      a.heat = clamp(a.heat + net * dt, 4, 100);
      if (a.heat > hottest) hottest = a.heat;

      if (a.heat >= 100) {
        a.cracked = true;
        state.streak = 1;
        triggerShake(0.4, 9);
        playTone(620, 95, 0.34, "sawtooth", 0.1);
        playSteamBurst(0.35, 0.08);
        const rect = dom.anodeEls[i].getBoundingClientRect();
        const stageRect = dom.labStage.getBoundingClientRect();
        spawnSparks(
          rect.left - stageRect.left + rect.width * 0.5,
          rect.top - stageRect.top + rect.height * 0.38,
          24
        );
        setAlert("ANODE AN-" + (i + 1) + " SHATTERED! LOAD SHIFTED!", "danger");
      }
    }

    const remaining = state.anodes.filter(function (a) { return !a.cracked; }).length;
    if (state.currentLevel.anodeMode === "strict" && remaining < 3) {
      triggerGameOver(
        "Glass Anode Overheated",
        "Level 5 requires keeping ALL 3 glass anodes intact! Open Condenser Bleed [E] and pulse cooling jackets [1/2/3] earlier.",
        "overheat"
      );
      return;
    }
    if (state.currentLevel.anodeMode === "finale" && remaining <= 1) {
      triggerGameOver(
        "Critical Anode Cascade",
        "Two glass anodes overheated during the final autoclave test. Balance Bleed [E] and cool anodes [1/2/3] proactively!",
        "overheat"
      );
      return;
    }
    if (remaining === 0) {
      triggerGameOver(
        "Total Anode Failure",
        "All three glass anodes overheated and shattered. Keep Condenser Bleed open or click anodes [1/2/3] to cool them!",
        "overheat"
      );
      return;
    }

    // Check Out of Moves stall condition (allow tray to finish if already SAFE or valveTarget is SAFE)
    if (state.moveBudget > 0 && state.movesLeft === 0 && !state.swappingTray && !state.readyToEject) {
      const targetSafe = classifyPressure(state.valveTargetPressure, tray) === "SAFE";
      if (!state.inBand && !targetSafe) {
        state.noMovesGrace += dt;
        if (state.noMovesGrace >= 2.0) {
          triggerGameOver(
            "Move Budget Exhausted",
            "You ran out of valve moves before sealing the remaining trays. Match the Exact PSI target to earn move refunds!",
            "moves"
          );
          return;
        }
      } else {
        state.noMovesGrace = 0;
      }
    } else {
      state.noMovesGrace = 0;
    }

    // Dynamic ambient steam emission based on pressure & bypass
    state.steamSpawnAccum += dt * (1 + bypass * 2.4 + (state.surgeActive ? 2 : 0));
    if (state.steamSpawnAccum > 0.22) {
      state.steamSpawnAccum = 0;
      const w = dom.labStage.clientWidth;
      const h = dom.labStage.clientHeight;
      if (state.chamberPressure > 52) {
        spawnSteamPlume(w * 0.5, h * 0.18, 1, 0.8 + state.chamberPressure / 140);
      }
      if (bypass > 0.35) {
        spawnSteamPlume(w * 0.88, h * 0.16, 1, 0.7 + bypass);
      }
      if (state.boilerPressure > 75 || state.surgeActive) {
        spawnSteamPlume(w * 0.14, h * 0.16, 1, 1.0);
      }
    }

    // Contextual alert status when no urgent surge/eject banner is active
    if (!state.surgeActive && state.surgeWarning <= 0 && !state.readyToEject && !state.swappingTray) {
      if (state.ruptureRisk > 20 || state.chamberPressure >= 90) {
        setAlert("OVERPRESSURE! OPEN BLEED [E] OR PURGE [SPACE]", "danger");
      } else if (hottest >= 78) {
        setAlert("ANODE OVERHEAT WARNING — COOL [1/2/3]!", "danger");
      } else if (state.inSweetSpot) {
        setAlert("SWEET SPOT HOLD — RAPID STERILIZATION", "good");
      } else if (state.inBand) {
        setAlert("PRESSURE IN SAFE BAND — STERILIZING", "good");
      } else if (state.chamberPressure < tray.minP) {
        setAlert("PRESSURE LOW — OPEN INTAKE [Q] OR CHAMBER [W]", "warn");
      } else {
        setAlert("PRESSURE HIGH — OPEN CONDENSER BLEED [E]", "warn");
      }
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx += Math.sin(state.elapsed * 2 + i) * 8 * dt;
      p.r += p.grow * dt;
    }

    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        state.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 320 * dt;
    }
  }

  function renderCanvas() {
    const w = dom.labStage.clientWidth;
    const h = dom.labStage.clientHeight;
    ctx.clearRect(0, 0, w, h);

    // Draw soft steam puffs
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      const t = p.life / p.maxLife;
      const alpha = p.alpha * (1 - t);
      const grad = ctx.createRadialGradient(p.x, p.y, p.r * 0.1, p.x, p.y, p.r);
      grad.addColorStop(0, "rgba(255, 228, 195, " + alpha.toFixed(3) + ")");
      grad.addColorStop(0.55, "rgba(210, 178, 145, " + (alpha * 0.45).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(180, 140, 100, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw glowing orange sparks
    for (let i = 0; i < state.sparks.length; i++) {
      const s = state.sparks[i];
      const alpha = 1 - s.life / s.maxLife;
      ctx.fillStyle = "rgba(255, 170, 70, " + alpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brief purge flash veil
    if (state.purgeFlash > 0) {
      ctx.fillStyle = "rgba(255, 232, 200, " + (state.purgeFlash * 0.25).toFixed(3) + ")";
      ctx.fillRect(0, 0, w, h);
    }
  }

  function updateUI() {
    document.body.dataset.level = String(state.shift);
    dom.hudShift.textContent = state.shift + " / " + LEVELS.length;
    const shownTray = state.currentTray ? Math.min(state.trayIndex + 1, state.traysInShift) : 0;
    dom.hudTray.textContent = shownTray + " / " + state.traysInShift;
    dom.hudScore.textContent = String(state.score);
    dom.hudBest.textContent = String(state.bestScore);
    dom.hudTime.textContent = formatTime(state.elapsed);
    dom.hudStreak.textContent = "x" + state.streak;
    if (state.moveBudget <= 0) {
      dom.hudMoves.textContent = "∞";
      dom.hudMovesCell.className = "hud-cell";
    } else {
      dom.hudMoves.textContent = String(state.movesLeft);
      dom.hudMovesCell.className =
        "hud-cell" +
        (state.movesLeft <= 2 ? " moves-crit" : state.movesLeft <= 5 ? " moves-low" : "");
    }

    // Alert banner
    dom.alertText.textContent = state.alertText;
    dom.alertBanner.className = "alert-banner" + (state.alertLevel ? " " + state.alertLevel : "");

    // Level 1 live interactive tutorial checklist
    const showTut = state.mode === Mode.PLAYING && state.shift === 1;
    dom.tutorialStrip.hidden = !showTut;
    if (showTut) {
      const s1Done = state.valves.intake > 20;
      const s2Done = state.inBand || state.sterileProgress > 15 || state.readyToEject;
      const s3Done = state.swappingTray;
      dom.tutStep1.className = "tut-step" + (s1Done ? " done" : " active");
      dom.tutStep2.className = "tut-step" + (s2Done ? " done" : s1Done ? " active" : "");
      dom.tutStep3.className = "tut-step" + (s3Done ? " done" : s2Done ? " active" : "");
    }

    // Dial gauges (-125deg..+125deg across 0..120 PSI)
    const pAngle = -125 + (state.chamberPressure / 120) * 250;
    const bAngle = -125 + (state.boilerPressure / 120) * 250;
    dom.needlePressure.style.transform = "translateX(-50%) rotate(" + pAngle.toFixed(1) + "deg)";
    dom.needleBoiler.style.transform = "translateX(-50%) rotate(" + bAngle.toFixed(1) + "deg)";
    dom.readoutPressure.textContent = String(Math.round(state.chamberPressure));
    dom.readoutBoiler.textContent = String(Math.round(state.boilerPressure));
    dom.gaugePressure.setAttribute("aria-valuenow", String(Math.round(state.chamberPressure)));
    dom.gaugeBoiler.setAttribute("aria-valuenow", String(Math.round(state.boilerPressure)));

    // Safe target band
    if (state.currentTray) {
      dom.readoutBand.textContent = state.currentTray.minP + " – " + state.currentTray.maxP + " PSI";
      dom.bandTargetZone.style.left = (state.currentTray.minP / 120) * 100 + "%";
      dom.bandTargetZone.style.width = ((state.currentTray.maxP - state.currentTray.minP) / 120) * 100 + "%";
      dom.bandSweetZone.style.left = (state.currentTray.sweetMin / 120) * 100 + "%";
      dom.bandSweetZone.style.width = ((state.currentTray.sweetMax - state.currentTray.sweetMin) / 120) * 100 + "%";
      dom.bandExactTick.style.left = (state.currentTray.exactP / 120) * 100 + "%";
      dom.readoutExact.textContent = state.exactMatchAwarded
        ? "MATCHED!"
        : state.currentTray.exactP + " PSI (+" + state.refundAmount + ")";
      dom.exactChip.classList.toggle("matched", state.exactMatchAwarded || state.refundFlash > 0);
    }
    dom.bandMarker.style.left = clamp((state.chamberPressure / 120) * 100, 0, 100) + "%";

    // Temp & Rupture
    dom.readoutTemp.textContent = Math.round(state.coreTemp) + "°C";
    dom.barTemp.style.width = clamp(((state.coreTemp - 40) / 150) * 100, 0, 100) + "%";
    dom.readoutRupture.textContent = Math.round(state.ruptureRisk) + "%";
    dom.barRupture.style.width = clamp(state.ruptureRisk, 0, 100) + "%";

    // Surge readout
    if (state.surgeActive) {
      dom.readoutSurge.textContent = "SURGING!";
      dom.surgeBox.className = "surge-box surging";
    } else if (state.surgeWarning > 0) {
      dom.readoutSurge.textContent = "Spike in " + state.surgeWarning.toFixed(1) + "s";
      dom.surgeBox.className = "surge-box warning";
    } else {
      dom.readoutSurge.textContent = "Steady Head";
      dom.surgeBox.className = "surge-box";
    }

    // Valve-derived pressure status badge & live formula breakdown
    const pressureCalc = calculatePressureFromValves(state.valves);
    state.valveTargetPressure = pressureCalc.totalPSI;
    state.pressureStatus = classifyPressure(state.chamberPressure, state.currentTray);
    dom.readoutValveP.textContent = pressureCalc.totalPSI + " PSI";
    if (dom.readoutPressureFormula) {
      dom.readoutPressureFormula.textContent = formatPressureFormula(pressureCalc);
    }
    dom.readoutSeal.textContent = state.traySealed ? "SEALED" : "UNSEALED";
    dom.readoutSeal.className = "seal-badge " + (state.traySealed ? "sealed" : "open");
    dom.chamberWindow.classList.toggle("unsealed", !state.traySealed);
    const doneInShift = state.swappingTray ? Math.min(state.trayIndex + 1, state.traysInShift) : state.trayIndex;
    dom.readoutTraysReq.textContent = doneInShift + " / " + state.traysInShift;

    dom.pressureStatusPill.textContent = state.pressureStatus;
    dom.pressureStatusPill.className =
      "pressure-pill " +
      (state.pressureStatus === "SAFE" ? "safe" : state.pressureStatus === "TOO HIGH" ? "high" : "low");

    // Chamber visual heat, glowing tungsten, & sterilization animation
    const heatNorm = clamp((state.chamberPressure - 15) / 85, 0.08, 1);
    dom.chamberWindow.style.setProperty("--heat", heatNorm.toFixed(2));
    dom.chamberSteamVeil.style.opacity = (0.14 + heatNorm * 0.42).toFixed(2);
    const activelySterilizing = state.mode === Mode.PLAYING && state.inBand && !state.readyToEject && !state.swappingTray;
    dom.chamberWindow.classList.toggle("sterilizing", activelySterilizing);
    const vesselEls = dom.trayItems.children;
    for (let i = 0; i < vesselEls.length; i++) {
      vesselEls[i].classList.toggle("sterilizing", activelySterilizing);
    }
    dom.readoutSterile.textContent = Math.round(state.sterileProgress) + "%";
    dom.barSterile.style.width = clamp(state.sterileProgress, 0, 100) + "%";

    if (state.readyToEject) {
      dom.chamberStateTag.textContent = "COMPLETE ✓";
      dom.chamberStateTag.className = "state-tag in-band";
      dom.trayName.textContent = state.currentTray ? state.currentTray.name + " — COMPLETE ✓" : "COMPLETE ✓";
      dom.sterileLabel.textContent = "Ready — Seal Bonus (" + state.ejectTimer.toFixed(1) + "s)";
      dom.btnEject.disabled = false;
      dom.btnEject.classList.add("ready");
    } else if (state.mode === Mode.PLAYING) {
      if (state.currentTray) dom.trayName.textContent = state.currentTray.name;
      dom.btnEject.disabled = true;
      dom.btnEject.classList.remove("ready");
      dom.sterileLabel.textContent = "Sterilization Progress";
      if (state.chamberPressure >= 90) {
        dom.chamberStateTag.textContent = "CRITICAL";
        dom.chamberStateTag.className = "state-tag hot";
      } else if (state.inBand) {
        dom.chamberStateTag.textContent = state.inSweetSpot ? "OPTIMAL" : "IN BAND";
        dom.chamberStateTag.className = "state-tag in-band";
      } else {
        dom.chamberStateTag.textContent = "ADJUST";
        dom.chamberStateTag.className = "state-tag";
      }
    } else {
      dom.chamberStateTag.textContent = state.mode === Mode.PAUSED ? "PAUSED" : "IDLE";
      dom.chamberStateTag.className = "state-tag";
      dom.btnEject.disabled = true;
      dom.btnEject.classList.remove("ready");
    }

    // Purge button
    if (state.purgeCooldown > 0) {
      dom.btnPurge.disabled = true;
      dom.btnPurge.textContent = "Purge Recharging (" + state.purgeCooldown.toFixed(1) + "s)";
    } else {
      dom.btnPurge.disabled = state.mode !== Mode.PLAYING;
      dom.btnPurge.textContent = "Emergency Purge [Space]";
    }

    // Anodes
    let intact = 0;
    let maxAnodeHeat = 0;
    for (let i = 0; i < state.anodes.length; i++) {
      const a = state.anodes[i];
      const el = dom.anodeEls[i];
      if (!a.cracked) {
        intact += 1;
        if (a.heat > maxAnodeHeat) maxAnodeHeat = a.heat;
      }
      el.classList.toggle("cracked", a.cracked);
      el.classList.toggle("hot", !a.cracked && a.heat >= 70);
      el.classList.toggle("cooling", a.coolFlash > 0);
      el.style.setProperty("--heat", (a.heat / 100).toFixed(2));
      const tempC = Math.round(40 + a.heat * 1.8);
      dom.anodeTempEls[i].textContent = a.cracked ? "BRK" : tempC + "°C";
      dom.anodeFillEls[i].style.width = (a.cracked ? 100 : Math.round(a.heat)) + "%";
      if (dom.anodeStateEls[i]) {
        if (a.cracked) {
          dom.anodeStateEls[i].textContent = "OVERHEATED";
          dom.anodeStateEls[i].className = "anode-state-text unsafe";
        } else if (tempC >= 175) {
          dom.anodeStateEls[i].textContent = "UNSAFE";
          dom.anodeStateEls[i].className = "anode-state-text unsafe";
        } else if (tempC >= 135) {
          dom.anodeStateEls[i].textContent = "WARM";
          dom.anodeStateEls[i].className = "anode-state-text warm";
        } else {
          dom.anodeStateEls[i].textContent = "SAFE";
          dom.anodeStateEls[i].className = "anode-state-text";
        }
      }
      el.disabled = a.cracked || state.mode !== Mode.PLAYING;
    }
    dom.anodesIntactTag.textContent = intact + " / 3";
    if (maxAnodeHeat >= 78) {
      dom.readoutThermalGuard.textContent = "CRITICAL";
      dom.thermalGuardBar.className = "thermal-guard-bar crit";
    } else if (maxAnodeHeat >= 52) {
      dom.readoutThermalGuard.textContent = "WARNING";
      dom.thermalGuardBar.className = "thermal-guard-bar warn";
    } else {
      dom.readoutThermalGuard.textContent = "NOMINAL";
      dom.thermalGuardBar.className = "thermal-guard-bar";
    }

    // Valves rotation & locked state per level
    const valveNames = ["intake", "chamber", "bypass"];
    for (let i = 0; i < valveNames.length; i++) {
      const name = valveNames[i];
      const unlocked = isValveUnlocked(name);
      const wrap = valveCache[name].wrap;
      if (wrap) wrap.classList.toggle("locked", !unlocked);
      const wheel = valveCache[name].wheel;
      if (wheel) wheel.disabled = !unlocked || state.mode !== Mode.PLAYING;
      const steps = valveCache[name].steps;
      for (let j = 0; j < steps.length; j++) {
        steps[j].disabled = !unlocked || state.mode !== Mode.PLAYING;
      }
    }
    dom.valIntake.textContent = state.valves.intake + "%";
    dom.valChamber.textContent = state.valves.chamber + "%";
    dom.valBypass.textContent = state.valves.bypass + "%";
    dom.wheelIntake.style.transform = "rotate(" + (state.valves.intake * 2.4) + "deg)";
    dom.wheelChamber.style.transform = "rotate(" + (state.valves.chamber * 2.4) + "deg)";
    dom.wheelBypass.style.transform = "rotate(" + (state.valves.bypass * 2.4) + "deg)";

    // Screen shake
    if (state.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * 2 * state.shakeStrength;
      const sy = (Math.random() - 0.5) * 2 * state.shakeStrength;
      dom.labStage.style.transform = "translate(" + sx.toFixed(1) + "px, " + sy.toFixed(1) + "px)";
    } else {
      dom.labStage.style.transform = "";
    }

    dom.btnMute.textContent = "Sound: " + (state.muted ? "OFF" : "ON");
    if (dom.btnHelp) {
      dom.btnHelp.addEventListener("click", openLevelHelp);
    }
    if (dom.btnHint) {
      dom.btnHint.textContent = "Hint (" + state.hintsLeft + ")";
      dom.btnHint.disabled = state.mode !== Mode.PLAYING || state.hintsLeft <= 0;
    }
    const isPaused = state.mode === Mode.PAUSED;
    dom.btnPause.textContent = isPaused ? "Resume" : "Pause";
    dom.labStage.classList.toggle("paused", isPaused);
    if (dom.pauseBanner) {
      dom.pauseBanner.hidden = !isPaused || dom.overlay.classList.contains("visible");
    }
  }

  function resizeCanvas() {
    const rect = dom.labStage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dom.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    dom.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function togglePause() {
    if (state.mode === Mode.PLAYING) {
      state.mode = Mode.PAUSED;
      setAlert("SHIFT PAUSED", "");
    } else if (state.mode === Mode.PAUSED) {
      state.mode = Mode.PLAYING;
      setAlert("SHIFT RESUMED", "good");
    }
    updateUI();
  }

  function handleOverlayAction() {
    if (state.mode === Mode.SHIFT_CLEAR) {
      startShift(state.shift + 1);
    } else if (state.mode === Mode.GAME_OVER) {
      startShift(state.shift);
    } else {
      startNewGame();
    }
  }

  function bindEvents() {
    window.addEventListener("resize", resizeCanvas);

    dom.overlayAction.addEventListener("click", handleOverlayAction);
    if (dom.btnHelp) {
      dom.btnHelp.addEventListener("click", openLevelHelp);
    }
    if (dom.btnHint) {
      dom.btnHint.addEventListener("click", useHint);
    }
    dom.overlayMenuBtn.addEventListener("click", function () {
      openMainMenu("levels");
    });
    dom.btnMenu.addEventListener("click", function () {
      openMainMenu("levels");
    });
    dom.tabLevels.addEventListener("click", function () {
      setMenuTab("levels");
    });
    dom.tabInstructions.addEventListener("click", function () {
      setMenuTab("instructions");
    });
    if (dom.btnClearSave) {
      dom.btnClearSave.addEventListener("click", clearSavedProgress);
    }
    dom.btnLevels.addEventListener("click", function () {
      openMainMenu("levels");
    });
    dom.btnPause.addEventListener("click", togglePause);
    if (dom.btnResumeInline) {
      dom.btnResumeInline.addEventListener("click", togglePause);
    }
    dom.btnReset.addEventListener("click", function () {
      startShift(state.shift);
    });
    dom.btnPurge.addEventListener("click", emergencyPurge);
    dom.btnEject.addEventListener("click", function () {
      if (state.mode !== Mode.PLAYING) return;
      if (state.readyToEject) {
        completeTray(true);
      } else {
        showFeedback("Tray not sterilized yet (" + Math.round(state.sterileProgress) + "% / 100%)", "warn");
      }
    });

    dom.btnMute.addEventListener("click", function () {
      state.muted = !state.muted;
      updateUI();
    });

    // Valve step buttons
    const stepBtns = document.querySelectorAll(".step-btn");
    for (let i = 0; i < stepBtns.length; i++) {
      stepBtns[i].addEventListener("click", function () {
        adjustValve(this.dataset.valve, Number(this.dataset.delta));
      });
    }

    // Valve wheels (click to open +10%, shift/right-click to close -10%)
    const wheels = document.querySelectorAll(".valve-wheel");
    for (let i = 0; i < wheels.length; i++) {
      wheels[i].addEventListener("click", function (ev) {
        adjustValve(this.dataset.valve, ev.shiftKey ? -10 : 10);
      });
      wheels[i].addEventListener("contextmenu", function (ev) {
        ev.preventDefault();
        adjustValve(this.dataset.valve, -10);
      });
    }

    // Anode cooling click
    for (let i = 0; i < dom.anodeEls.length; i++) {
      dom.anodeEls[i].addEventListener("click", function () {
        coolAnode(Number(this.dataset.anode));
      });
    }

    // Keyboard controls (ignore repeated keydown events while held)
    window.addEventListener("keydown", function (ev) {
      if (ev.repeat) return;
      const key = ev.key.toLowerCase();
      if (key === " " || key === "enter") {
        if (state.mode === Mode.PLAYING) ev.preventDefault();
      }

      if (key === "?" || (ev.shiftKey && key === "/")) {
        openLevelHelp();
        return;
      }
      if (key === "h") {
        useHint();
        return;
      }
      if (key === "p") {
        togglePause();
        return;
      }
      if (key === "m") {
        state.muted = !state.muted;
        showFeedback("Audio " + (state.muted ? "muted" : "enabled"), "");
        updateUI();
        return;
      }
      if (key === "l") {
        openMainMenu("levels");
        return;
      }
      if (key === "escape") {
        if (dom.overlay.classList.contains("visible") && state.mode === Mode.PAUSED) {
          hideOverlay();
          state.mode = Mode.PLAYING;
          updateUI();
        } else {
          openMainMenu("levels");
        }
        return;
      }
      if (key === "r") {
        startShift(state.shift);
        return;
      }

      if (state.mode !== Mode.PLAYING) {
        if (key === "enter" && (state.mode === Mode.TITLE || state.mode === Mode.SHIFT_CLEAR || state.mode === Mode.CAMPAIGN_CLEAR || state.mode === Mode.GAME_OVER)) {
          handleOverlayAction();
        }
        return;
      }

      if (key === "q") adjustValve("intake", 10);
      else if (key === "a") adjustValve("intake", -10);
      else if (key === "w") adjustValve("chamber", 10);
      else if (key === "s") adjustValve("chamber", -10);
      else if (key === "e") adjustValve("bypass", 10);
      else if (key === "d") adjustValve("bypass", -10);
      else if (key === "1") coolAnode(0);
      else if (key === "2") coolAnode(1);
      else if (key === "3") coolAnode(2);
      else if (key === " ") emergencyPurge();
      else if (key === "enter" && state.readyToEject) completeTray(true);
    });
  }

  // Pre-cache valve DOM nodes once to avoid repeated querySelector calls per frame
  const valveCache = {
    intake: {
      wrap: document.querySelector('.valve-control[data-valve="intake"]'),
      wheel: document.getElementById("wheel-intake"),
      steps: document.querySelectorAll('.step-btn[data-valve="intake"]')
    },
    chamber: {
      wrap: document.querySelector('.valve-control[data-valve="chamber"]'),
      wheel: document.getElementById("wheel-chamber"),
      steps: document.querySelectorAll('.step-btn[data-valve="chamber"]')
    },
    bypass: {
      wrap: document.querySelector('.valve-control[data-valve="bypass"]'),
      wheel: document.getElementById("wheel-bypass"),
      steps: document.querySelectorAll('.step-btn[data-valve="bypass"]')
    }
  };

  function loop(timestamp) {
    if (!state.lastTime) state.lastTime = timestamp;
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.05);
    state.lastTime = timestamp;

    stepSimulation(dt);
    renderCanvas();
    updateUI();

    window.requestAnimationFrame(loop);
  }

  function init() {
    state.currentLevel = LEVELS[0];
    state.traysInShift = LEVELS[0].trays.length;
    state.currentTray = buildTrayFor(1, 0);
    state.valves.intake = LEVELS[0].startValves.intake;
    state.valves.chamber = LEVELS[0].startValves.chamber;
    state.valves.bypass = LEVELS[0].startValves.bypass;
    state.valveTargetPressure = computeValvePressure();
    state.chamberPressure = state.valveTargetPressure;
    dom.trayName.textContent = state.currentTray.name;
    renderTrayVessels(state.currentTray);
    renderLevelGrid();
    updateSafeArc();
    resizeCanvas();
    bindEvents();
    updateUI();
    window.requestAnimationFrame(loop);
  }

  init();
})();
