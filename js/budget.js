/**
 * budget.js — Budget Planner page (budget.html)
 */

const BUDGET_CATEGORIES = ["Accommodation", "Transport", "Food", "Shopping", "Entertainment", "Emergency", "Other"];
const CATEGORY_COLORS = {
  Accommodation: "#0F3D3E", Transport: "#5B8FB0", Food: "#F2B84B",
  Shopping: "#FF6B5C", Entertainment: "#C497D9", Emergency: "#D3463B", Other: "#7FB7A4",
};

let currentTripId = null;

document.addEventListener("DOMContentLoaded", () => {
  initSidebar();
  populateTripSelect();
  populateCategorySelect();
  populateCurrencySelect();
  bindTripSelect();
  bindCurrencySelect();
  bindExpenseForm();

  const params = new URLSearchParams(location.search);
  const fromQuery = params.get("trip");
  const trips = Storage.getTrips();
  if (fromQuery && trips.some((t) => t.id === fromQuery)) {
    currentTripId = fromQuery;
    document.querySelector("[data-trip-select]").value = fromQuery;
  } else if (trips.length) {
    currentTripId = trips[0].id;
  }
  renderBudget();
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

function populateCategorySelect() {
  document.querySelector("[name=category]").innerHTML = BUDGET_CATEGORIES.map((c) => `<option>${c}</option>`).join("");
}

function populateCurrencySelect() {
  const select = document.querySelector("[data-currency-select]");
  const settings = Storage.getSettings();
  select.innerHTML = Object.keys(Utils.currencySymbols)
    .map((code) => `<option value="${code}" ${code === settings.currency ? "selected" : ""}>${code} (${Utils.currencySymbols[code]})</option>`)
    .join("");
}

function bindCurrencySelect() {
  document.querySelector("[data-currency-select]").addEventListener("change", (e) => {
    const settings = Storage.getSettings();
    settings.currency = e.target.value;
    Storage.saveSettings(settings);
    renderBudget();
  });
}

function bindTripSelect() {
  document.querySelector("[data-trip-select]").addEventListener("change", (e) => {
    currentTripId = e.target.value;
    renderBudget();
  });
}

function bindExpenseForm() {
  document.querySelector("[data-expense-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!currentTripId) return Utils.toast("Create a trip first.", "warn");
    const form = e.target;
    const expenses = Storage.getExpenses(currentTripId);
    expenses.push({
      id: Utils.uid("exp"),
      category: form.category.value,
      amount: Number(form.amount.value) || 0,
      note: form.note.value.trim(),
      date: form.date.value || new Date().toISOString().slice(0, 10),
    });
    Storage.saveExpenses(currentTripId, expenses);
    form.reset();
    Utils.toast("Expense logged.", "success");
    renderBudget();
  });
}

function renderBudget() {
  const trip = Storage.getTrips().find((t) => t.id === currentTripId);
  const root = document.querySelector("[data-budget-root]");
  if (!trip) {
    root.innerHTML = `<div class="empty-state card"><span class="ic">💰</span><p>No trip selected. Create a trip in the planner first.</p><a class="btn btn--primary" href="planner.html">Go to planner</a></div>`;
    return;
  }
  const currency = Storage.getSettings().currency;
  const expenses = Storage.getExpenses(currentTripId);
  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const remaining = trip.budget - totalSpent;
  const pct = trip.budget ? Utils.clamp(Math.round((totalSpent / trip.budget) * 100), 0, 999) : 0;

  const totalsByCategory = BUDGET_CATEGORIES.map((cat) => ({
    category: cat,
    total: expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
  })).filter((c) => c.total > 0);

  root.innerHTML = `
    <div class="budget-summary">
      <div class="card"><div class="eyebrow">Total budget</div><h3 style="margin-top:8px">${Utils.formatMoney(trip.budget, currency)}</h3></div>
      <div class="card"><div class="eyebrow">Spent so far</div><h3 style="margin-top:8px">${Utils.formatMoney(totalSpent, currency)}</h3>
        <div class="progress" style="margin-top:10px"><div class="progress__bar ${pct > 90 ? "progress__bar--coral" : ""}" style="width:${Math.min(pct, 100)}%"></div></div>
        <p style="margin-top:6px;font-size:0.78rem">${pct}% of budget used</p>
      </div>
      <div class="card"><div class="eyebrow">Remaining</div><h3 style="margin-top:8px;color:${remaining < 0 ? "#D3463B" : "inherit"}">${Utils.formatMoney(remaining, currency)}</h3></div>
    </div>

    <div class="card" style="margin-bottom:24px">
      <h3>Spending by category</h3>
      <div class="chart-wrap">
        <canvas id="budget-pie" width="220" height="220"></canvas>
        <div class="chart-legend">
          ${totalsByCategory.length
            ? totalsByCategory
                .map(
                  (c) => `<div class="chart-legend__item"><span class="chart-legend__swatch" style="background:${CATEGORY_COLORS[c.category]}"></span>${c.category}<span class="chart-legend__amount">${Utils.formatMoney(c.total, currency)}</span></div>`
                )
                .join("")
            : `<p>No expenses logged yet.</p>`}
        </div>
      </div>
    </div>

    <div class="card" style="margin-bottom:24px">
      <h3>Category progress</h3>
      ${BUDGET_CATEGORIES.map((cat) => {
        const spent = expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0);
        const share = trip.budget ? Math.round((spent / trip.budget) * 100) : 0;
        return `<div class="category-row">
          <span>${cat}</span>
          <div class="progress"><div class="progress__bar" style="width:${Math.min(share, 100)}%;background:${CATEGORY_COLORS[cat]}"></div></div>
          <span style="text-align:right;font-family:var(--font-mono)">${Utils.formatMoney(spent, currency)}</span>
        </div>`;
      }).join("")}
    </div>

    <div class="card">
      <h3>Expense history</h3>
      ${expenses.length === 0 ? `<p>No expenses logged yet — add your first one above.</p>` : ""}
      ${expenses
        .slice()
        .reverse()
        .map(
          (e) => `<div class="expense-row">
        <span class="badge-pill" style="background:${CATEGORY_COLORS[e.category]}22">${e.category}</span>
        <span>${Utils.escapeHtml(e.note || "—")}</span>
        <span style="font-family:var(--font-mono)">${Utils.formatMoney(e.amount, currency)}</span>
        <span style="color:var(--text-muted);font-size:0.78rem">${Utils.formatDate(e.date)}</span>
        <button class="btn btn--icon" style="width:30px;height:30px" data-delete-expense="${e.id}">🗑</button>
      </div>`
        )
        .join("")}
    </div>`;

  drawPieChart(totalsByCategory, totalSpent);

  root.querySelectorAll("[data-delete-expense]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const list = Storage.getExpenses(currentTripId).filter((e) => e.id !== btn.dataset.deleteExpense);
      Storage.saveExpenses(currentTripId, list);
      renderBudget();
    })
  );
}

/** Pure canvas pie chart — no chart library. */
function drawPieChart(data, total) {
  const canvas = document.getElementById("budget-pie");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = Math.min(cx, cy) - 6;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!total || !data.length) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15,61,62,0.08)";
    ctx.fill();
    return;
  }

  let startAngle = -Math.PI / 2;
  data.forEach((slice) => {
    const sliceAngle = (slice.total / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = CATEGORY_COLORS[slice.category];
    ctx.fill();
    startAngle += sliceAngle;
  });

  // Donut hole for a cleaner look
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--bg-elevated") || "#fff";
  ctx.fill();

  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--text") || "#28312f";
  ctx.font = "600 14px Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Total", cx, cy - 4);
  ctx.font = "700 13px JetBrains Mono, monospace";
  ctx.fillText(Utils.formatMoney(total, Storage.getSettings().currency), cx, cy + 14);
}