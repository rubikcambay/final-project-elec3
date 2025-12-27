"use strict";

// ===== DOM ELEMENTS =====
const DOM = {
  time: document.getElementById("time"),
  startPause: document.getElementById("startPause"),
  reset: document.getElementById("reset"),
};

// ===== STOPWATCH STATE =====
const stopwatch = {
  running: false,
  startTime: 0,
  elapsed: 0,
  rafId: 0,
};

// ===== FORMATTING & DISPLAY =====
const Formatter = {
  formatTime: (ms) => {
    const totalCentiseconds = Math.floor(ms / 10);
    const cs = totalCentiseconds % 100;
    const totalSeconds = Math.floor(totalCentiseconds / 100);
    const s = totalSeconds % 60;
    const totalMinutes = Math.floor(totalSeconds / 60);
    const m = totalMinutes % 60;
    const h = Math.floor(totalMinutes / 60);

    return [h, m, s]
      .map(n => String(n).padStart(2, "0"))
      .join(":") + "." + String(cs).padStart(2, "0");
  },

  updateDisplay: (ms) => {
    DOM.time.textContent = Formatter.formatTime(ms);
  },
};

// ===== ANIMATION & CONTROL =====
const Animation = {
  tick: () => {
    if (!stopwatch.running) return;
    const now = performance.now();
    const ms = stopwatch.elapsed + (now - stopwatch.startTime);
    Formatter.updateDisplay(ms);
    stopwatch.rafId = requestAnimationFrame(Animation.tick);
  },

  updateButtons: () => {
    const btnText = stopwatch.running 
      ? "Pause" 
      : (stopwatch.elapsed > 0 ? "Resume" : "Start");
    DOM.startPause.textContent = btnText;
    DOM.reset.disabled = stopwatch.running || stopwatch.elapsed === 0;
  },
};

// ===== STOPWATCH OPERATIONS =====
const Controls = {
  start: () => {
    if (stopwatch.running) return;
    stopwatch.running = true;
    stopwatch.startTime = performance.now();

    if (!stopwatch.rafId) {
      stopwatch.rafId = requestAnimationFrame(Animation.tick);
    }
    Animation.updateButtons();
  },

  pause: () => {
    if (!stopwatch.running) return;
    stopwatch.running = false;

    if (stopwatch.rafId) {
      cancelAnimationFrame(stopwatch.rafId);
    }
    stopwatch.rafId = 0;

    stopwatch.elapsed += performance.now() - stopwatch.startTime;
    Formatter.updateDisplay(stopwatch.elapsed);
    Animation.updateButtons();
  },

  reset: () => {
    if (stopwatch.running) return;
    if (stopwatch.rafId) {
      cancelAnimationFrame(stopwatch.rafId);
    }
    stopwatch.rafId = 0;
    stopwatch.startTime = 0;
    stopwatch.elapsed = 0;
    Formatter.updateDisplay(0);
    Animation.updateButtons();
  },

  toggleStartPause: () => {
    stopwatch.running ? Controls.pause() : Controls.start();
  },
};

// ===== EVENT LISTENERS =====
DOM.startPause.addEventListener("click", () => Controls.toggleStartPause());
DOM.reset.addEventListener("click", () => Controls.reset());

document.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  const code = e.code;

  if (key === " " || code === "Space") {
    e.preventDefault();
    Controls.toggleStartPause();
    return;
  }

  if (key === "r") {
    Controls.reset();
  }
});

// ===== TAB VISIBILITY HANDLER =====
document.addEventListener("visibilitychange", () => {
  if (document.hidden && stopwatch.running) {
    stopwatch.elapsed += performance.now() - stopwatch.startTime;
    stopwatch.startTime = performance.now();
    Formatter.updateDisplay(stopwatch.elapsed);
    if (stopwatch.rafId) {
      cancelAnimationFrame(stopwatch.rafId);
    }
    stopwatch.rafId = 0;
  } else if (!document.hidden && stopwatch.running && !stopwatch.rafId) {
    stopwatch.startTime = performance.now();
    stopwatch.rafId = requestAnimationFrame(Animation.tick);
  }
});

// ===== INITIALIZE =====
Formatter.updateDisplay(0);
Animation.updateButtons();
