# ✈ Wayfarer — Travel Planner

A premium, fully responsive **Travel Planner web app** built with nothing but **HTML5, CSS3, and vanilla JavaScript** — no frameworks, no build step, no dependencies. Open `index.html` and it runs.

Everything is themed around a "boarding pass" — trips, itineraries, and stats are all presented like parts of a flight ticket. All data is stored in the browser's `localStorage`, so the app works fully offline and nothing ever leaves the device.

---

## ✨ Features

- **Home** — animated hero, featured destinations, animated stat counters, testimonial carousel, live dashboard widgets (current trip, countdown, sample weather, packing progress), travel-quote generator.
- **Trip Planner** — create / edit / delete trips (destination, country, dates, travelers, budget, travel type), search, filter by type/status, sort by date/budget/name, boarding-pass-style trip cards.
- **Itinerary** — per-trip, day-by-day timeline split into Morning / Afternoon / Evening / Night. Add, edit, and delete activities with a time, color label, and notes. Drag and drop activities between time slots (native HTML5 Drag & Drop API).
- **Budget Planner** — log expenses by category, live canvas-drawn donut/pie chart, per-category progress bars, remaining-budget tracking, multi-currency selector (USD/EUR/GBP/JPY/INR), full expense history.
- **Packing Checklist** — categorized items (Clothes, Electronics, Documents, Medicine, Accessories, Food), add/check/delete items, search, live progress bar + completion %, confetti celebration at 100%.
- **Profile Dashboard** — editable avatar/name/bio/favorite destination, travel level, trip/country/badge stats, unlockable achievements, recent trips, dark mode toggle.
- **About** — project overview, feature highlights, tech stack, and an accordion FAQ.
- **Cross-cutting** — toast notifications, promise-based confirm dialogs, reusable modals, responsive sidebar (app pages) and navbar (marketing pages), scroll-reveal + slide-up + ripple-button animations, full dark/light theming via CSS variables, and a collapsible mobile menu down to small phone widths.

## 🗂 Project structure

```
TravelPlanner/
├── index.html
├── planner.html
├── itinerary.html
├── budget.html
├── packing.html
├── profile.html
├── about.html
│
├── css/
│   ├── style.css      → design tokens, layout, shared components, animations
│   ├── planner.css    → trip-planner-specific styles
│   ├── budget.css     → budget-page-specific styles
│   ├── packing.css    → packing-page-specific styles
│   └── profile.css    → profile-page-specific styles
│
├── js/
│   ├── storage.js      → single source of truth for all localStorage reads/writes
│   ├── utils.js        → ids, dates, currency, toasts, confirm dialogs, confetti, theming
│   ├── main.js         → home page behaviour
│   ├── planner.js      → trip CRUD, search/filter/sort
│   ├── itinerary.js    → day/activity CRUD + drag & drop
│   ├── budget.js       → expense CRUD + canvas pie chart
│   ├── packing.js      → packing item CRUD + progress + confetti
│   └── profile.js      → profile editing, stats, achievements
│
├── assets/
│   ├── images/         → reserved for any future destination imagery
│   └── icons/
│       └── favicon.svg
│
└── README.md
```

## 🧠 How data persists

All app state lives under a handful of namespaced `localStorage` keys (see `js/storage.js`):

| Key | Shape |
|---|---|
| `wayfarer.trips` | `Trip[]` |
| `wayfarer.itineraries` | `{ [tripId]: { days: Day[] } }` |
| `wayfarer.expenses` | `{ [tripId]: Expense[] }` |
| `wayfarer.packing` | `{ [tripId]: PackingItem[] }` |
| `wayfarer.profile` | `Profile` |
| `wayfarer.settings` | `{ theme, currency }` |

Deleting a trip cascades and removes its itinerary, expenses, and packing list too. Nothing is ever sent to a server — clearing site data or switching browsers/devices will not carry trips over.

## ▶️ Running it

No build tools needed. Either:

1. Open `index.html` directly in a browser, **or**
2. Serve the folder locally for the cleanest experience (recommended, since some browsers restrict `localStorage`/fonts on `file://`):

   ```bash
   npx serve .
   # or
   python3 -m http.server 8080
   ```

   then visit `http://localhost:8080`.

## 🛠 Tech stack

- Semantic HTML5
- CSS3 — custom properties, glassmorphism, gradients, Grid/Flexbox, keyframe animations
- Vanilla JavaScript (ES6+) — no frameworks or libraries
- Canvas API for the budget pie chart
- Browser `localStorage` for persistence
- Fonts: Fraunces (display), Inter (body), JetBrains Mono (data/numbers)

## 🐛 Fixed in this pass

- **Critical:** the modal overlay (used by the trip, activity, and profile forms) had no `visibility`/`pointer-events` rule, so even while "closed" it sat invisibly over the entire page and blocked every click. Fixed by hiding it with `visibility: hidden; pointer-events: none;` until the `--visible` state is applied.
- Editing an existing trip was wiping its original `createdAt` timestamp (it was hardcoded to `undefined` on every edit), which skewed the "Recent trips" ordering on the Profile page. Now the original creation date is preserved.
- Re-organized the project into the `css/` and `js/` folders the HTML files already expected (the pages referenced `css/style.css`, `js/storage.js`, etc., but the files were sitting flat in the project root).
- Added a small favicon and an `assets/` folder structure as scaffolding for future imagery.
- Added an `Escape`-to-close shortcut for any open modal, and made the profile-edit modal close on an outside click for consistency with the other modals.

## 📌 Known scope notes

- Weather is shown as static sample data (per the original brief — no external weather API is called).
- "Custom color themes" beyond light/dark is left as a natural extension point: all colors are driven by CSS variables in `css/style.css`, so adding an accent-color picker would mean writing a couple more `--accent` overrides and a small settings UI.
