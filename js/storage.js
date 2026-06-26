/**
 * storage.js
 * -----------------------------------------------------------------------
 * Thin wrapper around localStorage. Every other module reads/writes data
 * through this file so the storage schema only lives in one place.
 * -----------------------------------------------------------------------
 */

const STORAGE_KEYS = {
  TRIPS: "wayfarer.trips",
  ITINERARIES: "wayfarer.itineraries",   // { [tripId]: { days: [...] } }
  EXPENSES: "wayfarer.expenses",         // { [tripId]: [ {id, category, amount, note, date} ] }
  PACKING: "wayfarer.packing",           // { [tripId]: [ {id, category, name, packed} ] }
  PROFILE: "wayfarer.profile",
  SETTINGS: "wayfarer.settings",         // { theme, currency, accent }
};

const Storage = {
  /** Generic read with a fallback value if nothing is stored yet. */
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      console.error(`Storage: failed to read ${key}`, err);
      return fallback;
    }
  },

  /** Generic write. */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error(`Storage: failed to write ${key}`, err);
    }
  },

  // ---- Trips -----------------------------------------------------------
  getTrips() {
    return Storage.get(STORAGE_KEYS.TRIPS, []);
  },
  saveTrips(trips) {
    Storage.set(STORAGE_KEYS.TRIPS, trips);
  },
  upsertTrip(trip) {
    const trips = Storage.getTrips();
    const idx = trips.findIndex((t) => t.id === trip.id);
    if (idx > -1) trips[idx] = trip;
    else trips.push(trip);
    Storage.saveTrips(trips);
    return trip;
  },
  deleteTrip(id) {
    Storage.saveTrips(Storage.getTrips().filter((t) => t.id !== id));
    // cascade-delete related data
    const itineraries = Storage.get(STORAGE_KEYS.ITINERARIES, {});
    delete itineraries[id];
    Storage.set(STORAGE_KEYS.ITINERARIES, itineraries);
    const expenses = Storage.get(STORAGE_KEYS.EXPENSES, {});
    delete expenses[id];
    Storage.set(STORAGE_KEYS.EXPENSES, expenses);
    const packing = Storage.get(STORAGE_KEYS.PACKING, {});
    delete packing[id];
    Storage.set(STORAGE_KEYS.PACKING, packing);
  },

  // ---- Itineraries -------------------------------------------------------
  getItinerary(tripId) {
    const all = Storage.get(STORAGE_KEYS.ITINERARIES, {});
    return all[tripId] || { days: [] };
  },
  saveItinerary(tripId, itinerary) {
    const all = Storage.get(STORAGE_KEYS.ITINERARIES, {});
    all[tripId] = itinerary;
    Storage.set(STORAGE_KEYS.ITINERARIES, all);
  },

  // ---- Expenses ----------------------------------------------------------
  getExpenses(tripId) {
    const all = Storage.get(STORAGE_KEYS.EXPENSES, {});
    return all[tripId] || [];
  },
  saveExpenses(tripId, list) {
    const all = Storage.get(STORAGE_KEYS.EXPENSES, {});
    all[tripId] = list;
    Storage.set(STORAGE_KEYS.EXPENSES, all);
  },

  // ---- Packing -------------------------------------------------------------
  getPacking(tripId) {
    const all = Storage.get(STORAGE_KEYS.PACKING, {});
    return all[tripId] || [];
  },
  savePacking(tripId, list) {
    const all = Storage.get(STORAGE_KEYS.PACKING, {});
    all[tripId] = list;
    Storage.set(STORAGE_KEYS.PACKING, all);
  },

  // ---- Profile -------------------------------------------------------------
  getProfile() {
    return Storage.get(STORAGE_KEYS.PROFILE, {
      name: "Avery Quinn",
      avatar: "🧭",
      level: "Wanderer",
      favoriteDestination: "Lisbon, Portugal",
      bio: "Collecting sunsets and stamps, one boarding pass at a time.",
    });
  },
  saveProfile(profile) {
    Storage.set(STORAGE_KEYS.PROFILE, profile);
  },

  // ---- Settings -----------------------------------------------------------
  getSettings() {
    return Storage.get(STORAGE_KEYS.SETTINGS, {
      theme: "light",
      currency: "USD",
    });
  },
  saveSettings(settings) {
    Storage.set(STORAGE_KEYS.SETTINGS, settings);
  },
};