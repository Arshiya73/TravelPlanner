/**
 * itinerary.js — Itinerary page (itinerary.html)
 * Activities are grouped by day, then by time-of-day slot (Morning/Afternoon/
 * Evening/Night). Drag & drop is implemented with the native HTML5 DnD API.
 */

const SLOTS = ["Morning", "Afternoon", "Evening", "Night"];
const LABEL_COLORS = {
  sightseeing: "#7FB7A4",
  food: "#F2B84B",
  transport: "#5B8FB0",
  relax: "#C497D9",
  adventure: "#FF6B5C",
};

let currentTripId = null;
let draggedActivityId = null;

document.addEventListener("DOMContentLoaded", () => {
  initSidebar();
  populateTripSelect();
  bindTripSelect();
  bindAddDay();
  bindActivityModal();

  const params = new URLSearchParams(location.search);
  const fromQuery = params.get("trip");
  const trips = Storage.getTrips();
  if (fromQuery && trips.some((t) => t.id === fromQuery)) {
    currentTripId = fromQuery;
    document.querySelector("[data-trip-select]").value = fromQuery;
  } else if (trips.length) {
    currentTripId = trips[0].id;
  }
  renderItinerary();
});

function initSidebar() {
  const openBtn = document.querySelector("[data-sidebar-open]");
  const sidebar = document.querySelector(".sidebar");
  const scrim = document.querySelector(".sidebar-scrim");
  openBtn?.addEventListener("click", () => { sidebar.classList.add("is-open"); scrim.classList.add("is-visible"); });
  scrim?.addEventListener("click", () => { sidebar.classList.remove("is-open"); scrim.classList.remove("is-visible"); });
}

function populateTripSelect() {
  const select = document.querySelector("[data-trip-select]");
  const trips = Storage.getTrips();
  select.innerHTML = trips.length
    ? trips.map((t) => `<option value="${t.id}">${Utils.escapeHtml(t.destination)} (${Utils.formatDate(t.startDate)})</option>`).join("")
    : `<option value="">No trips yet</option>`;
}

function bindTripSelect() {
  document.querySelector("[data-trip-select]").addEventListener("change", (e) => {
    currentTripId = e.target.value;
    renderItinerary();
  });
}

function bindAddDay() {
  document.querySelector("[data-add-day]").addEventListener("click", () => {
    if (!currentTripId) return Utils.toast("Create a trip first.", "warn");
    const itinerary = Storage.getItinerary(currentTripId);
    const dayNumber = itinerary.days.length + 1;
    itinerary.days.push({ id: Utils.uid("day"), label: `Day ${dayNumber}`, activities: [] });
    Storage.saveItinerary(currentTripId, itinerary);
    renderItinerary();
    Utils.toast(`Day ${dayNumber} added.`, "success");
  });
}

function renderItinerary() {
  const root = document.querySelector("[data-itinerary-root]");
  if (!currentTripId) {
    root.innerHTML = `<div class="empty-state card"><span class="ic">📅</span><p>No trip selected. Create a trip in the planner first.</p><a class="btn btn--primary" href="planner.html">Go to planner</a></div>`;
    return;
  }
  const itinerary = Storage.getItinerary(currentTripId);
  if (!itinerary.days.length) {
    root.innerHTML = `<div class="empty-state card"><span class="ic">🗒️</span><p>No days added yet. Click "Add day" to start building the timeline.</p></div>`;
    return;
  }

  root.innerHTML = itinerary.days
    .map(
      (day) => `
    <div class="card" style="margin-bottom:20px" data-day-card="${day.id}">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
        <input class="day-title-input" value="${Utils.escapeHtml(day.label)}" data-day-rename="${day.id}" style="border:none;background:none;font-family:var(--font-display);font-size:1.2rem;font-weight:700;color:var(--ink);padding:0;width:auto" />
        <button class="btn btn--icon" data-delete-day="${day.id}" title="Delete day">🗑</button>
      </div>
      <div class="timeline">
        ${SLOTS.map((slot) => renderSlot(day, slot)).join("")}
      </div>
    </div>`
    )
    .join("");

  // Bind events created dynamically
  root.querySelectorAll("[data-delete-day]").forEach((btn) =>
    btn.addEventListener("click", () => deleteDay(btn.dataset.deleteDay))
  );
  root.querySelectorAll("[data-day-rename]").forEach((input) =>
    input.addEventListener("change", () => renameDay(input.dataset.dayRename, input.value))
  );
  root.querySelectorAll("[data-add-activity]").forEach((btn) =>
    btn.addEventListener("click", () => openActivityModal(btn.dataset.day, btn.dataset.slot))
  );
  root.querySelectorAll("[data-activity-edit]").forEach((btn) =>
    btn.addEventListener("click", () => openActivityModal(btn.dataset.day, btn.dataset.slot, btn.dataset.activityEdit))
  );
  root.querySelectorAll("[data-activity-delete]").forEach((btn) =>
    btn.addEventListener("click", () => deleteActivity(btn.dataset.day, btn.dataset.activityDelete))
  );
  bindDragAndDrop(root);
}

function renderSlot(day, slot) {
  const activities = day.activities.filter((a) => a.slot === slot);
  return `
  <div class="timeline-slot">
    <div class="timeline-slot__head">
      <span class="timeline-slot__dot"></span>
      <strong>${slot}</strong>
      <button class="btn btn--icon" style="margin-left:auto;width:28px;height:28px;font-size:0.85rem" data-add-activity data-day="${day.id}" data-slot="${slot}">+</button>
    </div>
    <div class="timeline-slot__items" data-drop-zone data-day="${day.id}" data-slot="${slot}">
      ${activities
        .map(
          (a) => `
        <div class="activity-chip" draggable="true" data-activity-id="${a.id}" data-day="${day.id}" style="border-left:4px solid ${LABEL_COLORS[a.label] || "#999"}">
          <div>
            <strong>${Utils.escapeHtml(a.title)}</strong>
            ${a.time ? `<span class="activity-chip__time">${a.time}</span>` : ""}
            ${a.notes ? `<p style="margin:4px 0 0;font-size:0.78rem">${Utils.escapeHtml(a.notes)}</p>` : ""}
          </div>
          <div style="display:flex;gap:4px">
            <button class="btn btn--icon" style="width:26px;height:26px" data-activity-edit="${a.id}" data-day="${day.id}" data-slot="${slot}">✎</button>
            <button class="btn btn--icon" style="width:26px;height:26px" data-activity-delete="${a.id}" data-day="${day.id}">🗑</button>
          </div>
        </div>`
        )
        .join("") || `<p class="empty-slot">Drop an activity here</p>`}
    </div>
  </div>`;
}

function bindDragAndDrop(root) {
  root.querySelectorAll(".activity-chip").forEach((chip) => {
    chip.addEventListener("dragstart", () => {
      draggedActivityId = chip.dataset.activityId;
      chip.classList.add("is-dragging");
    });
    chip.addEventListener("dragend", () => chip.classList.remove("is-dragging"));
  });
  root.querySelectorAll("[data-drop-zone]").forEach((zone) => {
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.classList.add("is-drop-target");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("is-drop-target"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("is-drop-target");
      if (!draggedActivityId) return;
      moveActivity(draggedActivityId, zone.dataset.day, zone.dataset.slot);
      draggedActivityId = null;
    });
  });
}

function moveActivity(activityId, targetDayId, targetSlot) {
  const itinerary = Storage.getItinerary(currentTripId);
  let activity = null;
  itinerary.days.forEach((day) => {
    const idx = day.activities.findIndex((a) => a.id === activityId);
    if (idx > -1) {
      activity = day.activities.splice(idx, 1)[0];
    }
  });
  if (!activity) return;
  activity.slot = targetSlot;
  const targetDay = itinerary.days.find((d) => d.id === targetDayId);
  targetDay.activities.push(activity);
  Storage.saveItinerary(currentTripId, itinerary);
  renderItinerary();
}

function deleteDay(dayId) {
  const itinerary = Storage.getItinerary(currentTripId);
  itinerary.days = itinerary.days.filter((d) => d.id !== dayId);
  Storage.saveItinerary(currentTripId, itinerary);
  renderItinerary();
}

function renameDay(dayId, newLabel) {
  const itinerary = Storage.getItinerary(currentTripId);
  const day = itinerary.days.find((d) => d.id === dayId);
  if (day) day.label = newLabel || day.label;
  Storage.saveItinerary(currentTripId, itinerary);
}

function deleteActivity(dayId, activityId) {
  const itinerary = Storage.getItinerary(currentTripId);
  const day = itinerary.days.find((d) => d.id === dayId);
  day.activities = day.activities.filter((a) => a.id !== activityId);
  Storage.saveItinerary(currentTripId, itinerary);
  renderItinerary();
}

/* ---------------------------------------------------------------------
   Activity modal
   --------------------------------------------------------------------- */
let activeDayId = null;
let activeSlot = null;
let editingActivityId = null;

function openActivityModal(dayId, slot, activityId = null) {
  activeDayId = dayId;
  activeSlot = slot;
  editingActivityId = activityId;
  const form = document.querySelector("[data-activity-form]");
  form.reset();
  document.querySelector("[data-activity-modal-title]").textContent = activityId ? "Edit activity" : `Add activity · ${slot}`;

  if (activityId) {
    const itinerary = Storage.getItinerary(currentTripId);
    const day = itinerary.days.find((d) => d.id === dayId);
    const activity = day.activities.find((a) => a.id === activityId);
    form.title.value = activity.title;
    form.time.value = activity.time || "";
    form.notes.value = activity.notes || "";
    form.label.value = activity.label;
  }
  document.querySelector("[data-activity-modal]").classList.add("modal-overlay--visible");
}

function bindActivityModal() {
  document.querySelector("[data-activity-modal-close]").addEventListener("click", closeActivityModal);
  document.querySelector("[data-activity-modal]").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeActivityModal();
  });
  document.querySelector("[data-activity-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    const itinerary = Storage.getItinerary(currentTripId);
    const day = itinerary.days.find((d) => d.id === activeDayId);

    if (editingActivityId) {
      const activity = day.activities.find((a) => a.id === editingActivityId);
      activity.title = form.title.value.trim();
      activity.time = form.time.value;
      activity.notes = form.notes.value.trim();
      activity.label = form.label.value;
    } else {
      day.activities.push({
        id: Utils.uid("act"),
        title: form.title.value.trim(),
        time: form.time.value,
        notes: form.notes.value.trim(),
        label: form.label.value,
        slot: activeSlot,
      });
    }
    Storage.saveItinerary(currentTripId, itinerary);
    closeActivityModal();
    renderItinerary();
    Utils.toast("Activity saved.", "success");
  });
}

function closeActivityModal() {
  document.querySelector("[data-activity-modal]").classList.remove("modal-overlay--visible");
  editingActivityId = null;
}