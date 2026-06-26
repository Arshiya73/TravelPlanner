/**
 * utils.js
 * -----------------------------------------------------------------------
 * Reusable helpers: ids, dates, currency, toasts, confirm dialogs, confetti,
 * and theme application. Kept framework-free and dependency-free.
 * -----------------------------------------------------------------------
 */

const Utils = {
  uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  },

  formatDate(dateStr, opts = { month: "short", day: "numeric", year: "numeric" }) {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, opts);
  },

  daysBetween(a, b) {
    const ms = new Date(b) - new Date(a);
    return Math.max(0, Math.round(ms / 86400000));
  },

  daysUntil(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);
    return Math.round((target - today) / 86400000);
  },

  currencySymbols: { USD: "$", EUR: "€", GBP: "£", JPY: "¥", INR: "₹" },

  formatMoney(amount, currency = "USD") {
    const symbol = Utils.currencySymbols[currency] || "$";
    const n = Number(amount) || 0;
    return `${symbol}${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  },

  clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  },

  /** Apply the saved theme (light/dark) to <html data-theme="">. Call on every page load. */
  applyTheme() {
    const settings = Storage.getSettings();
    document.documentElement.setAttribute("data-theme", settings.theme || "light");
  },

  toggleTheme() {
    const settings = Storage.getSettings();
    settings.theme = settings.theme === "dark" ? "light" : "dark";
    Storage.saveSettings(settings);
    Utils.applyTheme();
    return settings.theme;
  },

  /** Toast notification system. Expects a <div id="toast-root"></div> on the page. */
  toast(message, type = "info") {
    let root = document.getElementById("toast-root");
    if (!root) {
      root = document.createElement("div");
      root.id = "toast-root";
      root.className = "toast-root";
      document.body.appendChild(root);
    }
    const el = document.createElement("div");
    el.className = `toast toast--${type}`;
    const icons = { info: "ℹ", success: "✓", error: "✕", warn: "!" };
    el.innerHTML = `<span class="toast__icon">${icons[type] || icons.info}</span><span>${message}</span>`;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add("toast--visible"));
    setTimeout(() => {
      el.classList.remove("toast--visible");
      setTimeout(() => el.remove(), 300);
    }, 3200);
  },

  /** Promise-based confirm dialog. Builds a modal on demand. */
  confirmDialog(message, confirmLabel = "Confirm") {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "modal-overlay";
      overlay.innerHTML = `
        <div class="modal modal--small" role="dialog" aria-modal="true">
          <p class="modal__message">${message}</p>
          <div class="modal__actions">
            <button class="btn btn--ghost" data-action="cancel">Cancel</button>
            <button class="btn btn--danger" data-action="confirm">${confirmLabel}</button>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      requestAnimationFrame(() => overlay.classList.add("modal-overlay--visible"));

      const close = (result) => {
        overlay.classList.remove("modal-overlay--visible");
        setTimeout(() => overlay.remove(), 200);
        resolve(result);
      };
      overlay.querySelector('[data-action="cancel"]').addEventListener("click", () => close(false));
      overlay.querySelector('[data-action="confirm"]').addEventListener("click", () => close(true));
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) close(false);
      });
    });
  },

  /** Small celebratory confetti burst — pure canvas, no library. */
  confetti() {
    const canvas = document.createElement("canvas");
    canvas.className = "confetti-canvas";
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    const colors = ["#FF6B5C", "#F2B84B", "#0F3D3E", "#7FB7A4", "#FBEFD9"];
    const pieces = Array.from({ length: 140 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.3,
      r: 4 + Math.random() * 6,
      vy: 2 + Math.random() * 3,
      vx: -1.5 + Math.random() * 3,
      rot: Math.random() * Math.PI,
      vr: -0.2 + Math.random() * 0.4,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frame = 0;
    const maxFrames = 130;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 0.6);
        ctx.restore();
      });
      frame++;
      if (frame < maxFrames) {
        requestAnimationFrame(tick);
      } else {
        canvas.remove();
      }
    }
    tick();
  },

  /** Animate a number counting up — used for stat widgets. */
  animateCounter(el, target, duration = 1200) {
    const start = 0;
    const startTime = performance.now();
    function step(now) {
      const progress = Utils.clamp((now - startTime) / duration, 0, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(start + (target - start) * eased);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  },

  /** Highlights the active nav link based on current filename. */
  markActiveNav() {
    const file = location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("[data-nav-link]").forEach((link) => {
      const href = link.getAttribute("href");
      if (href === file) link.classList.add("is-active");
    });
  },

  escapeHtml(str = "") {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },
};

document.addEventListener("DOMContentLoaded", () => {
  Utils.applyTheme();
  Utils.markActiveNav();
});

/** Pressing Escape closes any currently open modal-overlay on any page. */
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  document.querySelectorAll(".modal-overlay--visible").forEach((overlay) => {
    overlay.classList.remove("modal-overlay--visible");
  });
});