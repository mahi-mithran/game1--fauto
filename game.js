(function () {
  "use strict";

  const GameState = Object.freeze({
    IDLE: "IDLE",
    RUNNING: "RUNNING",
    PAUSED: "PAUSED"
  });

  const state = {
    mode: GameState.IDLE,
    elapsed: 0,
    frames: 0,
    lastTimestamp: 0,
    rafId: null,
    pulsePhase: 0
  };

  const dom = {
    canvas: document.getElementById("fx-canvas"),
    statusBadge: document.getElementById("status-badge"),
    stageMessage: document.getElementById("stage-message"),
    statState: document.getElementById("stat-state"),
    statTime: document.getElementById("stat-time"),
    statFrames: document.getElementById("stat-frames"),
    btnStart: document.getElementById("btn-start"),
    btnPause: document.getElementById("btn-pause"),
    btnReset: document.getElementById("btn-reset")
  };

  const ctx = dom.canvas.getContext("2d");

  function resizeCanvas() {
    const rect = dom.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dom.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    dom.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateUI() {
    dom.statState.textContent = state.mode;
    dom.statTime.textContent = state.elapsed.toFixed(1) + "s";
    dom.statFrames.textContent = String(state.frames);

    if (state.mode === GameState.IDLE) {
      dom.statusBadge.textContent = "STANDBY";
      dom.stageMessage.innerHTML =
        "Press <strong>Start Shift</strong> to initialize the 2D simulation loop.";
      dom.btnStart.disabled = false;
      dom.btnPause.disabled = true;
      dom.btnPause.textContent = "Pause";
    } else if (state.mode === GameState.RUNNING) {
      dom.statusBadge.textContent = "ACTIVE";
      dom.stageMessage.textContent =
        "Core HTML5/CSS/JS simulation loop running. Ready for autoclave gameplay systems.";
      dom.btnStart.disabled = true;
      dom.btnPause.disabled = false;
      dom.btnPause.textContent = "Pause";
    } else {
      dom.statusBadge.textContent = "PAUSED";
      dom.stageMessage.textContent = "Simulation paused. Resume when ready.";
      dom.btnStart.disabled = true;
      dom.btnPause.disabled = false;
      dom.btnPause.textContent = "Resume";
    }
  }

  function render() {
    const width = dom.canvas.parentElement.clientWidth;
    const height = dom.canvas.parentElement.clientHeight;
    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.5;
    const baseRadius = Math.min(width, height) * 0.28;
    const wave = Math.sin(state.pulsePhase) * 14;

    ctx.save();
    ctx.strokeStyle =
      state.mode === GameState.RUNNING
        ? "rgba(255, 160, 70, 0.28)"
        : "rgba(180, 180, 180, 0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius + wave, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 1.28 - wave * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function step(dt) {
    if (state.mode === GameState.RUNNING) {
      state.elapsed += dt;
      state.frames += 1;
      state.pulsePhase += dt * 2.4;
    } else {
      state.pulsePhase += dt * 0.7;
    }
  }

  function loop(timestamp) {
    if (!state.lastTimestamp) {
      state.lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.05);
    state.lastTimestamp = timestamp;

    step(dt);
    render();
    updateUI();

    state.rafId = window.requestAnimationFrame(loop);
  }

  function startGame() {
    if (state.mode === GameState.IDLE) {
      state.mode = GameState.RUNNING;
      updateUI();
    }
  }

  function togglePause() {
    if (state.mode === GameState.RUNNING) {
      state.mode = GameState.PAUSED;
    } else if (state.mode === GameState.PAUSED) {
      state.mode = GameState.RUNNING;
    }
    updateUI();
  }

  function resetGame() {
    state.mode = GameState.IDLE;
    state.elapsed = 0;
    state.frames = 0;
    state.pulsePhase = 0;
    updateUI();
  }

  function init() {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    dom.btnStart.addEventListener("click", startGame);
    dom.btnPause.addEventListener("click", togglePause);
    dom.btnReset.addEventListener("click", resetGame);

    updateUI();
    state.rafId = window.requestAnimationFrame(loop);
  }

  init();
})();
