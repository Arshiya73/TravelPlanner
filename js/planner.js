/**
 * planner.js — Trip Planner page (planner.html)
 */

const TRAVEL_TYPES = ["Business", "Family", "Solo", "Adventure", "Luxury", "Road Trip"];
const TYPE_ICONS = {
  Business: "💼", Family: "👨‍👩‍👧", Solo: "🎒", Adventure: "⛰️", Luxury: "🥂", "Road Trip": "🚗",
};

let editingTripId = null;
let selectedType = "Solo";

document.addEventListener("DOMContentLoaded", () => {
  initSidebar();
  buildTypeChips();
  renderTrips();
  bindForm();
  bindSearchFilter();
});

/* ---------------------------------------------------------------------
   Sidebar (mobile toggle) — shared pattern across app pages
   --------------------------------------------------------------------- */
function initSidebar() {
  const openBtn = document.querySelector("[data-sidebar-open]");
  const sidebar = document.querySelector(".sidebar");
  const scrim = document.querySelector(".sidebar-scrim");
  openBtn?.addEventListener("click", () => {
    sidebar.classList.add("is-open");
    scrim.classList.add("is-visible");
  });
  scrim?.addEventListener("click", () => {
    sidebar.classList.remove("is-open");
    scrim.classList.remove("is-visible");
  });
}

function buildTypeChips() {
  const wrap = document.querySelector("[data-type-chips]");
  wrap.innerHTML = TRAVEL_TYPES.map(
    (type) => `<button type="button" class="type-chip ${type === selectedType ? "is-selected" : ""}" data-type="${type}">${TYPE_ICONS[type]} ${type}</button>`
  ).join("");
  wrap.querySelectorAll(".type-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      selectedType = chip.dataset.type;
      wrap.querySelectorAll(".type-chip").forEach((c) => c.classList.toggle("is-selected", c === chip));
    });
  });
}

/* ---------------------------------------------------------------------
   Render
   --------------------------------------------------------------------- */
function renderTrips() {
  const trips = getFilteredTrips();
  const grid = document.querySelector("[data-trips-grid]");
  const countLabel = document.querySelector("[data-trip-count]");
  countLabel.textContent = `${trips.length} trip${trips.length === 1 ? "" : "s"}`;

  if (!trips.length) {
    grid.innerHTML = `<div class="empty-state card" style="grid-column:1/-1">
      <span class="ic">🧭</span>
      <p>No trips match yet. Adjust filters or create a new trip.</p>
    </div>`;
    return;
  }

  grid.innerHTML = trips
    .map((trip) => {
      const status = Utils.daysUntil(trip.endDate) < 0 ? "Completed" : Utils.daysUntil(trip.startDate) <= 0 ? "Ongoing" : "Upcoming";
      const statusClass = status === "Completed" ? "badge-pill--sage" : status === "Ongoing" ? "badge-pill--coral" : "badge-pill--gold";
      return `
      <div class="pass slide-up">
        <div class="pass__main">
          <div style="display:flex;justify-content:space-between;align-items:flex-start">
            <div class="pass__route"><span class="pass__type-icon">${TYPE_ICONS[trip.travelType] || "🧭"}</span> ${Utils.escapeHtml(trip.destination)}</div>
            <span class="badge-pill ${statusClass}">${status}</span>
          </div>
          <p style="margin:6px 0 0;font-size:0.85rem">${Utils.escapeHtml(trip.country)}</p>
          <div class="pass__meta">
            <div>Dates<strong>${Utils.formatDate(trip.startDate, { month: "short", day: "numeric" })} – ${Utils.formatDate(trip.endDate, { month: "short", day: "numeric" })}</strong></div>
            <div>Travelers<strong>${trip.travelers}</strong></div>
            <div>Budget<strong>${Utils.formatMoney(trip.budget, Storage.getSettings().currency)}</strong></div>
          </div>
          <div class="pass__actions">
            <a class="btn btn--ghost btn--sm" href="itinerary.html?trip=${trip.id}">Itinerary</a>
            <a class="btn btn--ghost btn--sm" href="budget.html?trip=${trip.id}">Budget</a>
            <button class="btn btn--icon" data-edit="${trip.id}" title="Edit">✎</button>
            <button class="btn btn--icon" data-delete="${trip.id}" title="Delete">🗑</button>
          </div>
        </div>
        <div class="pass__stub"><span class="tag">${trip.travelType}</span>${TYPE_ICONS[trip.travelType] || "🧭"}</div>
      </div>`;
    })
    .join("");

  grid.querySelectorAll("[data-edit]").forEach((btn) =>
    btn.addEventListener("click", () => openModal(btn.dataset.edit))
  );
  grid.querySelectorAll("[data-delete]").forEach((btn) =>
    btn.addEventListener("click", () => handleDelete(btn.dataset.delete))
  );
}

function getFilteredTrips() {
  const trips = Storage.getTrips();
  const search = document.querySelector("[data-search]")?.value.toLowerCase() || "";
  const typeFilter = document.querySelector("[data-filter-type]")?.value || "";
  const statusFilter = document.querySelector("[data-filter-status]")?.value || "";
  const sortBy = document.querySelector("[data-sort]")?.value || "date";

  let result = trips.filter((t) => {
    const matchesSearch = !search || t.destination.toLowerCase().includes(search) || t.country.toLowerCase().includes(search);
    const matchesType = !typeFilter || t.travelType === typeFilter;
    const status = Utils.daysUntil(t.endDate) < 0 ? "Completed" : Utils.daysUntil(t.startDate) <= 0 ? "Ongoing" : "Upcoming";
    const matchesStatus = !statusFilter || status === statusFilter;
    return matchesSearch && matchesType && matchesStatus;
  });

  if (sortBy === "date") result.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  if (sortBy === "budget") result.sort((a, b) => b.budget - a.budget);
  if (sortBy === "name") result.sort((a, b) => a.destination.localeCompare(b.destination));

  return result;
}

function bindSearchFilter() {
  ["data-search", "data-filter-type", "data-filter-status", "data-sort"].forEach((attr) => {
    document.querySelector(`[${attr}]`)?.addEventListener("input", renderTrips);
    document.querySelector(`[${attr}]`)?.addEventListener("change", renderTrips);
  });
}

/* ---------------------------------------------------------------------
   Modal / Form
   --------------------------------------------------------------------- */
function openModal(tripId = null) {
  editingTripId = tripId;
  const overlay = document.querySelector("[data-trip-modal]");
  const form = document.querySelector("[data-trip-form]");
  form.reset();

  if (tripId) {
    const trip = Storage.getTrips().find((t) => t.id === tripId);
    form.destination.value = trip.destination;
    form.country.value = trip.country;
    form.startDate.value = trip.startDate;
    form.endDate.value = trip.endDate;
    form.travelers.value = trip.travelers;
    form.budget.value = trip.budget;
    selectedType = trip.travelType;
    document.querySelector("[data-modal-title]").textContent = "Edit trip";
  } else {
    selectedType = "Solo";
    document.querySelector("[data-modal-title]").textContent = "Create a new trip";
  }
  buildTypeChips();
  overlay.classList.add("modal-overlay--visible");
}

function closeModal() {
  document.querySelector("[data-trip-modal]").classList.remove("modal-overlay--visible");
  editingTripId = null;
}

function bindForm() {
  document.querySelector("[data-new-trip]")?.addEventListener("click", () => openModal());
  document.querySelector("[data-modal-close]")?.addEventListener("click", closeModal);
  document.querySelector("[data-trip-modal]")?.addEventListener("click", (e) => {
    if (e.target.dataset.tripModal !== undefined && e.target === e.currentTarget) closeModal();
  });

  document.querySelector("[data-trip-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    if (new Date(form.endDate.value) < new Date(form.startDate.value)) {
      Utils.toast("End date can't be before the start date.", "error");
      return;
    }
    const existing = editingTripId ? Storage.getTrips().find((t) => t.id === editingTripId) : null;
    const trip = {
      id: editingTripId || Utils.uid("trip"),
      destination: form.destination.value.trim(),
      country: form.country.value.trim(),
      startDate: form.startDate.value,
      endDate: form.endDate.value,
      travelers: Number(form.travelers.value) || 1,
      budget: Number(form.budget.value) || 0,
      travelType: selectedType,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
    };
    Storage.upsertTrip(trip);
    Utils.toast(editingTripId ? "Trip updated." : "Trip created.", "success");
    closeModal();
    renderTrips();
  });
}

async function handleDelete(tripId) {
  const trip = Storage.getTrips().find((t) => t.id === tripId);
  const ok = await Utils.confirmDialog(`Delete the trip to <strong>${Utils.escapeHtml(trip.destination)}</strong>? This also removes its itinerary, budget, and packing list.`, "Delete trip");
  if (!ok) return;
  Storage.deleteTrip(tripId);
  Utils.toast("Trip deleted.", "success");
  renderTrips();
}