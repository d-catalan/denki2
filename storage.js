import { DEFAULT_DECKS, DEFAULT_CARDS } from './deck-compu2.js';
import { DEFAULT_SETTINGS, getStudyDayKey } from './scheduler.js';

const STORAGE_KEY = 'anki_c2_v1';

function emptyDaily(dateKey) {
  return { date: dateKey, newDone: 0, reviewsDone: 0, againCount: 0, passCount: 0 };
}

function createBaseStore(now = Date.now()) {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    decks: DEFAULT_DECKS.map((d) => ({ ...d })),
    cards: DEFAULT_CARDS.map((c) => ({ ...c })),
    progress: {},
    daily: emptyDaily(getStudyDayKey(now)),
    streak: { count: 0, lastActiveDate: null }
  };
}

// Fusión no destructiva: añade tarjetas o mazos nuevos de `deck-compu2.js` sin tocar progreso ni tarjetas propias.
function mergeDefaults(store, now = Date.now()) {
  const deckIds = new Set(store.decks.map((d) => d.id));
  for (const d of DEFAULT_DECKS) {
    if (!deckIds.has(d.id)) store.decks.push({ ...d });
  }
  const cardIds = new Set(store.cards.map((c) => c.id));
  for (const c of DEFAULT_CARDS) {
    if (!cardIds.has(c.id)) store.cards.push({ ...c });
  }
  store.settings = { ...DEFAULT_SETTINGS, ...(store.settings || {}) };
  store.progress = store.progress || {};
  store.streak = store.streak || { count: 0, lastActiveDate: null };

  const today = getStudyDayKey(now);
  if (!store.daily || store.daily.date !== today) {
    store.daily = emptyDaily(today);
  }
  return store;
}

export function loadStore(now = Date.now()) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createBaseStore(now);
      saveStore(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) {
      throw new Error('Invalid store structure');
    }
    return mergeDefaults(parsed, now);
  } catch {
    const fresh = createBaseStore(now);
    saveStore(fresh);
    return fresh;
  }
}

export function saveStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function recordReviewStats(store, wasNew, rating, now = Date.now()) {
  const today = getStudyDayKey(now);
  if (!store.daily || store.daily.date !== today) {
    store.daily = emptyDaily(today);
  }
  if (wasNew) store.daily.newDone += 1;
  else store.daily.reviewsDone += 1;

  if (rating === 'again') store.daily.againCount += 1;
  else store.daily.passCount += 1;

  if (store.streak.lastActiveDate !== today) {
    const yesterday = getStudyDayKey(now - 86_400_000);
    store.streak.count = store.streak.lastActiveDate === yesterday ? store.streak.count + 1 : 1;
    store.streak.lastActiveDate = today;
  }
}

export function exportStoreJson(store) {
  return JSON.stringify(store, null, 2);
}

export function importStoreJson(rawText, now = Date.now()) {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) {
    throw new Error('El archivo JSON no tiene el formato válido de Anki C2.');
  }
  const merged = mergeDefaults({
    version: 1,
    settings: parsed.settings || {},
    decks: parsed.decks,
    cards: parsed.cards,
    progress: parsed.progress || {},
    daily: parsed.daily || emptyDaily(getStudyDayKey(now)),
    streak: parsed.streak || { count: 0, lastActiveDate: null }
  }, now);
  saveStore(merged);
  return merged;
}

export function resetAllProgress(store, now = Date.now()) {
  store.progress = {};
  store.daily = emptyDaily(getStudyDayKey(now));
  store.streak = { count: 0, lastActiveDate: null };
  saveStore(store);
  return store;
}
