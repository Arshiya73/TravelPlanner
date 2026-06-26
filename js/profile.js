/**
 * profile.js — Profile Dashboard page (profile.html)
 */

document.addEventListener("DOMContentLoaded", () => {
  initSidebar();
  renderProfile();
  bindThemeToggle();
  bindEditProfile();
});

function initSidebar() {
  const openBtn = document.querySelector("[data-sidebar-open]");
  const sidebar = document.querySelector(".sidebar");
  const scrim = document.querySelector(".sidebar-scrim");
  openBtn?.addEventListener("click", () => { sidebar.classList.add("is-open"); scrim.classList.add("is-visible"); });
  scrim?.addEventListener("click", () => { sidebar.classList.remove("is-open"); scrim.classList.remove("is-visible"); });
}

function bindThemeToggle() {
  const btn = document.querySelector("[data-theme-toggle]");
  const update = () => {
    const theme = Storage.getSettings().theme || "light";
    btn.textContent = theme === "dark" ? "☀️ Light mode" : "🌙 Dark mode";
  };
  update();
  btn.addEventListener("click", () => {
    Utils.toggleTheme();
    update();
  });
}

function computeStats() {
  const trips = Storage.getTrips();
  const completed = trips.filter((t) => Utils.daysUntil(t.endDate) < 0);
  const countries = new Set(trips.map((t) => t.country.trim().toLowerCase())).size;
  return { totalTrips: trips.length, completedTrips: completed.length, countries, trips };
}

function getAchievements(stats) {
  return [
    { id: "first-trip", icon: "🎟️", title: "First boarding pass", desc: "Plan your first trip", unlocked: stats.totalTrips >= 1 },
    { id: "globetrotter", icon: "🌍", title: "Globetrotter", desc: "Visit 3+ countries", unlocked: stats.countries >= 3 },
    { id: "five-trips", icon: "🧭", title: "Seasoned wanderer", desc: "Plan 5 trips", unlocked: stats.totalTrips >= 5 },
    { id: "completionist", icon: "✅", title: "Trip closer", desc: "Complete 1 trip", unlocked: stats.completedTrips >= 1 },
    { id: "packed-pro", icon: "🧳", title: "Never under-packed", desc: "Reach 100% on a packing list", unlocked: hasFullPackingList() },
    { id: "budget-aware", icon: "💰", title: "Budget aware", desc: "Log an expense", unlocked: hasAnyExpense() },
  ];
}

function hasFullPackingList() {
  const trips = Storage.getTrips();
  return trips.some((t) => {
    const list = Storage.getPacking(t.id);
    return list.length > 0 && list.every((i) => i.packed);
  });
}
function hasAnyExpense() {
  const trips = Storage.getTrips();
  return trips.some((t) => Storage.getExpenses(t.id).length > 0);
}

function renderProfile() {
  const profile = Storage.getProfile();
  const stats = computeStats();
  const achievements = getAchievements(stats);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const level = stats.totalTrips >= 5 ? "Globetrotter" : stats.totalTrips >= 1 ? "Wanderer" : "Newcomer";

  document.querySelector("[data-profile-name]").textContent = profile.name;
  document.querySelector("[data-profile-bio]").textContent = profile.bio;
  document.querySelector("[data-profile-avatar]").textContent = profile.avatar;
  document.querySelector("[data-profile-level]").textContent = level;
  document.querySelector("[data-profile-fav]").textContent = profile.favoriteDestination;

  document.querySelector("[data-stat-trips]").textContent = stats.totalTrips;
  document.querySelector("[data-stat-completed]").textContent = stats.completedTrips;
  document.querySelector("[data-stat-countries]").textContent = stats.countries;
  document.querySelector("[data-stat-badges]").textContent = `${unlockedCount}/${achievements.length}`;

  document.querySelector("[data-achievements]").innerHTML = achievements
    .map(
      (a) => `<div class="achievement ${a.unlocked ? "is-unlocked" : ""}">
      <span class="ic">${a.icon}</span>
      <div><strong>${a.title}</strong><p style="margin:2px 0 0;font-size:0.78rem">${a.desc}</p></div>
    </div>`
    )
    .join("");

  const recent = stats.trips.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 4);
  document.querySelector("[data-recent-trips]").innerHTML = recent.length
    ? recent
        .map(
          (t) => `<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line);font-size:0.88rem">
        <span>${Utils.escapeHtml(t.destination)}, ${Utils.escapeHtml(t.country)}</span>
        <span class="badge-pill">${Utils.formatDate(t.startDate)}</span>
      </div>`
        )
        .join("")
    : `<p>No trips yet — plan one to see it here.</p>`;
}

function bindEditProfile() {
  document.querySelector("[data-edit-profile]").addEventListener("click", () => {
    const profile = Storage.getProfile();
    const form = document.querySelector("[data-profile-form]");
    form.name.value = profile.name;
    form.avatar.value = profile.avatar;
    form.favoriteDestination.value = profile.favoriteDestination;
    form.bio.value = profile.bio;
    document.querySelector("[data-profile-modal]").classList.add("modal-overlay--visible");
  });
  document.querySelector("[data-profile-modal-close]").addEventListener("click", () =>
    document.querySelector("[data-profile-modal]").classList.remove("modal-overlay--visible")
  );
  document.querySelector("[data-profile-modal]").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) e.currentTarget.classList.remove("modal-overlay--visible");
  });
  document.querySelector("[data-profile-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    Storage.saveProfile({
      name: form.name.value.trim() || "Traveler",
      avatar: form.avatar.value.trim() || "🧭",
      favoriteDestination: form.favoriteDestination.value.trim() || "Somewhere new",
      bio: form.bio.value.trim(),
    });
    document.querySelector("[data-profile-modal]").classList.remove("modal-overlay--visible");
    renderProfile();
    Utils.toast("Profile updated.", "success");
  });
}