/**
 * packing.js — Packing Checklist page (packing.html)
 */

const PACKING_CATEGORIES = ["Clothes", "Electronics", "Documents", "Medicine", "Accessories", "Food"];
const CATEGORY_ICONS = {
  Clothes: "👕", Electronics: "🔌", Documents: "🪪", Medicine: "💊", Accessories: "🕶️", Food: "🍫",
};

let currentTripId = null;
let celebrated = false;

document.addEventListener("DOMContentLoaded", () => {
  initSidebar();
  populateTripSelect();
  bindTripSelect();
  bindSearch();
  bindAddButtons();

  const params = new URLSearchParams(location.search);
  const fromQuery = params.get("trip");
  const trips = Storage.getTrips();
  if (fromQuery && trips.some((t) => t.id === fromQuery)) {
    currentTripId = fromQuery;
    document.querySelector("[data-trip-select]").value = fromQuery;
  } else if (trips.length) {
    currentTripId = trips[0].id;
  }
  renderPacking();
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
    ? trips.map((t) => `<option value="${t.id}">${Utils.escapeHtml(t.destination)}</option>`).join("")
    : `<option value="">No trips yet</option>`;
}

function bindTripSelect() {
  document.querySelector("[data-trip-select]").addEventListener("change", (e) => {
    currentTripId = e.target.value;
    celebrated = false;
    renderPacking();
  });
}

function bindSearch() {
  document.querySelector("[data-packing-search]").addEventListener("input", renderPacking);
}

function bindAddButtons() {
  document.querySelectorAll("[data-add-item-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!currentTripId) return Utils.toast("Create a trip first.", "warn");
      const input = form.querySelector("input");
      const name = input.value.trim();
      if (!name) return;
      const list = Storage.getPacking(currentTripId);
      list.push({ id: Utils.uid("item"), category: form.dataset.category, name, packed: false });
      Storage.savePacking(currentTripId, list);
      input.value = "";
      renderPacking();
    });
  });
}

function renderPacking() {
  const root = document.querySelector("[data-packing-root]");
  if (!currentTripId) {
    root.innerHTML = `<div class="empty-state card"><span class="ic">🧳</span><p>No trip selected. Create a trip in the planner first.</p><a class="btn btn--primary" href="planner.html">Go to planner</a></div>`;
    document.querySelector("[data-packing-progress]").style.width = "0%";
    document.querySelector("[data-packing-pct]").textContent = "0%";
    return;
  }

  const search = document.querySelector("[data-packing-search]").value.toLowerCase();
  const list = Storage.getPacking(currentTripId);
  const totalCount = list.length;
  const packedCount = list.filter((i) => i.packed).length;
  const pct = totalCount ? Math.round((packedCount / totalCount) * 100) : 0;

  document.querySelector("[data-packing-progress]").style.width = `${pct}%`;
  document.querySelector("[data-packing-pct]").textContent = `${pct}%`;
  document.querySelector("[data-packing-count]").textContent = `${packedCount} / ${totalCount} packed`;

  if (totalCount && pct === 100 && !celebrated) {
    celebrated = true;
    Utils.confetti();
    Utils.toast("Everything's packed. Bon voyage!", "success");
  }
  if (pct < 100) celebrated = false;

  root.innerHTML = PACKING_CATEGORIES.map((cat) => {
    const items = list.filter((i) => i.category === cat && (!search || i.name.toLowerCase().includes(search)));
    return `
    <div class="card packing-category">
      <div class="packing-category__head">
        <span style="font-size:1.3rem">${CATEGORY_ICONS[cat]}</span>
        <h3>${cat}</h3>
        <span class="badge-pill" style="margin-left:auto">${list.filter((i) => i.category === cat).length} items</span>
      </div>
      <div>
        ${items.length
          ? items
              .map(
                (item) => `<div class="packing-item ${item.packed ? "is-packed" : ""}">
            <input type="checkbox" data-toggle-item="${item.id}" ${item.packed ? "checked" : ""} />
            <span class="item-name">${Utils.escapeHtml(item.name)}</span>
            <button class="btn btn--icon" style="width:28px;height:28px" data-delete-item="${item.id}">🗑</button>
          </div>`
              )
              .join("")
          : `<p style="font-size:0.85rem">No items ${search ? "match your search" : "yet"}.</p>`}
      </div>
      <form class="packing-add-row" data-add-item-form data-category="${cat}">
        <input type="text" placeholder="Add an item…" />
        <button type="submit" class="btn btn--ghost btn--sm">Add</button>
      </form>
    </div>`;
  }).join("");

  root.querySelectorAll("[data-toggle-item]").forEach((box) =>
    box.addEventListener("change", () => {
      const items = Storage.getPacking(currentTripId);
      const item = items.find((i) => i.id === box.dataset.toggleItem);
      item.packed = box.checked;
      Storage.savePacking(currentTripId, items);
      renderPacking();
    })
  );
  root.querySelectorAll("[data-delete-item]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const items = Storage.getPacking(currentTripId).filter((i) => i.id !== btn.dataset.deleteItem);
      Storage.savePacking(currentTripId, items);
      renderPacking();
    })
  );
  bindAddButtons();
}