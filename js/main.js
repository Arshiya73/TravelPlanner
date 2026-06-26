/**
 * main.js — Home page (index.html) behaviour.
 */

document.addEventListener("DOMContentLoaded", () => {
  initLoader();
  initMobileNav();
  initRevealOnScroll();
  initCounters();
  initTestimonialCarousel();
  initRippleButtons();
  renderDashboardWidgets();
  initQuoteGenerator();
});

/** Brief branded loading screen on first paint. */
function initLoader() {
  const loader = document.querySelector(".page-loader");
  if (!loader) return;
  setTimeout(() => loader.classList.add("page-loader--hidden"), 550);
}

function initMobileNav() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => {
    links.classList.toggle("is-open");
    toggle.textContent = links.classList.contains("is-open") ? "✕" : "☰";
  });
}

function initRevealOnScroll() {
  const items = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  items.forEach((el) => observer.observe(el));
}

function initCounters() {
  const counters = document.querySelectorAll("[data-counter]");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          Utils.animateCounter(entry.target, Number(entry.target.dataset.counter));
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.5 }
  );
  counters.forEach((el) => observer.observe(el));
}

function initTestimonialCarousel() {
  const track = document.querySelector("[data-testimonial-track]");
  if (!track) return;
  const slides = Array.from(track.children);
  const dotsWrap = document.querySelector("[data-testimonial-dots]");
  let index = 0;

  slides.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.className = "carousel-dot";
    dot.setAttribute("aria-label", `Go to testimonial ${i + 1}`);
    dot.addEventListener("click", () => goTo(i));
    dotsWrap.appendChild(dot);
  });

  function goTo(i) {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(-${index * 100}%)`;
    dotsWrap.querySelectorAll(".carousel-dot").forEach((d, di) =>
      d.classList.toggle("is-active", di === index)
    );
  }
  goTo(0);
  setInterval(() => goTo(index + 1), 5200);
}

/** Adds a small ripple effect to every .btn on click. */
function initRippleButtons() {
  document.querySelectorAll(".btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.left = `${e.clientX - rect.left}px`;
      ripple.style.top = `${e.clientY - rect.top}px`;
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    });
  });
}

/** Renders the "Your Travel Dashboard" widgets pulled from localStorage. */
function renderDashboardWidgets() {
  const root = document.querySelector("[data-dashboard]");
  if (!root) return;
  const trips = Storage.getTrips().sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  const upcoming = trips.filter((t) => Utils.daysUntil(t.startDate) >= 0);
  const current = upcoming[0];
  const settings = Storage.getSettings();

  if (!trips.length) {
    root.innerHTML = `<div class="empty-state card">
      <span class="ic">🗺️</span>
      <p>No trips yet. Create your first trip to populate your dashboard.</p>
      <a class="btn btn--primary" href="planner.html">Plan a trip</a>
    </div>`;
    return;
  }

  const totalSpent = trips.reduce((sum, t) => {
    const expenses = Storage.getExpenses(t.id);
    return sum + expenses.reduce((s, e) => s + Number(e.amount), 0);
  }, 0);

  const packingFor = current ? Storage.getPacking(current.id) : [];
  const packed = packingFor.filter((p) => p.packed).length;
  const packingPct = packingFor.length ? Math.round((packed / packingFor.length) * 100) : 0;

  root.innerHTML = `
    <div class="grid grid--4">
      <div class="card card--hover reveal">
        <div class="eyebrow">Current trip</div>
        <h3 style="margin-top:10px">${current ? Utils.escapeHtml(current.destination) : "No trip planned"}</h3>
        ${current ? `<p>${Utils.formatDate(current.startDate)} – ${Utils.formatDate(current.endDate)}</p>` : `<p>Add dates to see them here.</p>`}
      </div>
      <div class="card card--hover reveal">
        <div class="eyebrow">Countdown</div>
        <h3 style="margin-top:10px;font-family:var(--font-mono)">${current ? Math.max(0, Utils.daysUntil(current.startDate)) + " days" : "—"}</h3>
        <p>${current ? "until departure" : "Plan a trip to start a countdown"}</p>
      </div>
      <div class="card card--hover reveal">
        <div class="eyebrow">Weather (sample)</div>
        <h3 style="margin-top:10px">23°C · ☀️ Clear</h3>
        <p>${current ? Utils.escapeHtml(current.destination) : "Destination weather preview"}</p>
      </div>
      <div class="card card--hover reveal">
        <div class="eyebrow">Packing progress</div>
        <h3 style="margin-top:10px">${packingPct}%</h3>
        <div class="progress" style="margin-top:8px"><div class="progress__bar" style="width:${packingPct}%"></div></div>
      </div>
    </div>
    <div class="grid grid--3" style="margin-top:20px">
      <div class="card reveal">
        <div class="eyebrow">Upcoming trips</div>
        <ul style="margin-top:12px;display:flex;flex-direction:column;gap:10px">
          ${upcoming.slice(0, 3).map((t) => `<li style="display:flex;justify-content:space-between;font-size:0.88rem">
            <span>${Utils.escapeHtml(t.destination)}</span><span class="badge-pill">${Utils.formatDate(t.startDate)}</span></li>`).join("") || "<li>Nothing upcoming.</li>"}
        </ul>
      </div>
      <div class="card reveal">
        <div class="eyebrow">Recent expenses</div>
        <p style="margin-top:12px;font-family:var(--font-mono);font-size:1.4rem;color:var(--ink)">${Utils.formatMoney(totalSpent, settings.currency)}</p>
        <p>total logged across ${trips.length} trip${trips.length === 1 ? "" : "s"}</p>
      </div>
      <div class="card reveal">
        <div class="eyebrow">Travel history</div>
        <p style="margin-top:12px;font-family:var(--font-mono);font-size:1.4rem;color:var(--ink)">${trips.filter((t) => Utils.daysUntil(t.endDate) < 0).length} completed</p>
        <p>${trips.length} trips planned total</p>
      </div>
    </div>`;
}

const TRAVEL_QUOTES = [
  "Not all those who wander are lost.",
  "Travel far enough, you meet yourself.",
  "The world is a book, and those who don't travel read only one page.",
  "Collect moments, not things.",
  "A journey is best measured in friends, not miles.",
  "Wherever you go becomes a part of you somehow.",
];

function initQuoteGenerator() {
  const el = document.querySelector("[data-travel-quote]");
  const btn = document.querySelector("[data-quote-refresh]");
  if (!el) return;
  function show() {
    const q = TRAVEL_QUOTES[Math.floor(Math.random() * TRAVEL_QUOTES.length)];
    el.textContent = `“${q}”`;
  }
  show();
  btn?.addEventListener("click", show);
}