import { DEFAULT_DECKS, DEFAULT_CARDS } from './deck-compu2.js';
import { DEFAULT_SETTINGS, getStudyDayKey } from './scheduler.js';

const STORAGE_KEY = 'anki_c2_v1';

function emptyDaily(dateKey) {
  return { date: dateKey, newDone: 0, reviewsDone: 0, againCount: 0, passCount: 0, timeMs: 0 };
}

function createBaseStore(now = Date.now()) {
  return {
    version: 1,
    updatedAt: now,
    settingsUpdatedAt: 0,
    resetAt: 0,
    deletedDeckIds: {},
    deletedCardIds: {},
    settings: { ...DEFAULT_SETTINGS },
    decks: DEFAULT_DECKS.map((d) => ({ ...d })),
    cards: DEFAULT_CARDS.map((c) => ({ ...c })),
    progress: {},
    daily: emptyDaily(getStudyDayKey(now)),
    streak: { count: 0, lastActiveDate: null }
  };
}

function normalizeTombstones(map) {
  if (!map || typeof map !== 'object' || Array.isArray(map)) return {};
  const out = {};
  for (const [k, v] of Object.entries(map)) {
    const ts = Number(v);
    if (k && Number.isFinite(ts) && ts > 0) out[k] = ts;
  }
  return out;
}

// Fusión no destructiva: añade tarjetas o mazos nuevos de `deck-compu2.js` sin tocar progreso ni tarjetas propias.
function mergeDefaults(store, now = Date.now()) {
  store.version = 1;
  store.updatedAt = Number(store.updatedAt) || now;
  store.settingsUpdatedAt = Number(store.settingsUpdatedAt) || 0;
  store.resetAt = Number(store.resetAt) || 0;
  store.deletedDeckIds = normalizeTombstones(store.deletedDeckIds);
  store.deletedCardIds = normalizeTombstones(store.deletedCardIds);

  const deckIds = new Set(store.decks.map((d) => d.id));
  for (const d of DEFAULT_DECKS) {
    if (!deckIds.has(d.id)) {
      store.decks.push({ ...d });
      deckIds.add(d.id);
    }
  }
  const cardIds = new Set(store.cards.map((c) => c.id));
  for (const c of DEFAULT_CARDS) {
    if (!cardIds.has(c.id) && !store.deletedCardIds[c.id]) {
      store.cards.push({ ...c });
      cardIds.add(c.id);
    }
  }
  store.settings = { ...DEFAULT_SETTINGS, ...(store.settings || {}) };
  store.progress = store.progress && typeof store.progress === 'object' ? store.progress : {};
  store.streak = store.streak && typeof store.streak === 'object'
    ? { count: Number(store.streak.count) || 0, lastActiveDate: store.streak.lastActiveDate || null }
    : { count: 0, lastActiveDate: null };

  const today = getStudyDayKey(now);
  if (!store.daily || store.daily.date !== today) {
    store.daily = emptyDaily(today);
  }
  store.daily.newDone = Number(store.daily.newDone) || 0;
  store.daily.reviewsDone = Number(store.daily.reviewsDone) || 0;
  store.daily.againCount = Number(store.daily.againCount) || 0;
  store.daily.passCount = Number(store.daily.passCount) || 0;
  store.daily.timeMs = Number(store.daily.timeMs) || 0;
  return store;
}

export function loadStore(now = Date.now()) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createBaseStore(now);
      saveStore(fresh, { touch: false });
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.decks) || !Array.isArray(parsed.cards)) {
      throw new Error('Invalid store structure');
    }
    return mergeDefaults(parsed, now);
  } catch {
    const fresh = createBaseStore(now);
    saveStore(fresh, { touch: false });
    return fresh;
  }
}

export function saveStore(store, { touch = true } = {}) {
  if (touch) {
    store.updatedAt = Date.now();
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function recordReviewStats(store, wasNew, rating, now = Date.now(), elapsedMs = 0) {
  const today = getStudyDayKey(now);
  if (!store.daily || store.daily.date !== today) {
    store.daily = emptyDaily(today);
  }
  if (wasNew) store.daily.newDone += 1;
  else store.daily.reviewsDone += 1;

  if (rating === 'again') store.daily.againCount += 1;
  else store.daily.passCount += 1;

  store.daily.timeMs = (store.daily.timeMs || 0) + Math.max(0, Math.min(60_000, Math.round(elapsedMs || 0)));

  if (store.streak.lastActiveDate !== today) {
    const yesterday = getStudyDayKey(now - 86_400_000);
    store.streak.count = store.streak.lastActiveDate === yesterday ? store.streak.count + 1 : 1;
    store.streak.lastActiveDate = today;
  }
}

function mergeTombstoneMaps(a = {}, b = {}) {
  const out = normalizeTombstones(a);
  for (const [id, rawTs] of Object.entries(normalizeTombstones(b))) {
    out[id] = Math.max(out[id] || 0, rawTs);
  }
  return out;
}

function pickNewerProgress(localP, remoteP) {
  if (!localP) return { ...remoteP };
  if (!remoteP) return { ...localP };
  const lRev = Number(localP.lastReview) || 0;
  const rRev = Number(remoteP.lastReview) || 0;
  if (rRev > lRev) return { ...remoteP };
  if (lRev > rRev) return { ...localP };
  return (Number(remoteP.reps) || 0) > (Number(localP.reps) || 0) ? { ...remoteP } : { ...localP };
}

export function mergeStores(localStore, remoteStore, now = Date.now()) {
  if (!remoteStore || typeof remoteStore !== 'object' || !Array.isArray(remoteStore.decks) || !Array.isArray(remoteStore.cards)) {
    return mergeDefaults(localStore, now);
  }

  const deletedDeckIds = mergeTombstoneMaps(localStore.deletedDeckIds, remoteStore.deletedDeckIds);
  const deletedCardIds = mergeTombstoneMaps(localStore.deletedCardIds, remoteStore.deletedCardIds);
  const effectiveResetAt = Math.max(Number(localStore.resetAt) || 0, Number(remoteStore.resetAt) || 0);

  const deckMap = new Map();
  for (const d of localStore.decks || []) {
    if (!d || !d.id) continue;
    const delTs = deletedDeckIds[d.id] || 0;
    if (delTs > (Number(d.updatedAt) || 0)) continue;
    deckMap.set(d.id, { ...d });
  }
  for (const d of remoteStore.decks || []) {
    if (!d || !d.id) continue;
    const delTs = deletedDeckIds[d.id] || 0;
    const rUpd = Number(d.updatedAt) || 0;
    if (delTs > rUpd) continue;
    const existing = deckMap.get(d.id);
    if (!existing || rUpd > (Number(existing.updatedAt) || 0)) {
      deckMap.set(d.id, { ...d });
    }
  }
  const mergedDecks = [...deckMap.values()];
  const survivingDeckIds = new Set(mergedDecks.map((d) => d.id));

  const cardMap = new Map();
  for (const c of localStore.cards || []) {
    if (!c || !c.id) continue;
    const delTs = deletedCardIds[c.id] || 0;
    const cUpd = Number(c.updatedAt) || 0;
    if (delTs > cUpd) continue;
    if (deletedDeckIds[c.deckId] && !survivingDeckIds.has(c.deckId)) continue;
    cardMap.set(c.id, { ...c });
  }
  for (const c of remoteStore.cards || []) {
    if (!c || !c.id) continue;
    const delTs = deletedCardIds[c.id] || 0;
    const rUpd = Number(c.updatedAt) || 0;
    if (delTs > rUpd) continue;
    if (deletedDeckIds[c.deckId] && !survivingDeckIds.has(c.deckId)) continue;
    const existing = cardMap.get(c.id);
    if (!existing || rUpd > (Number(existing.updatedAt) || 0)) {
      cardMap.set(c.id, { ...c });
    }
  }
  const mergedCards = [...cardMap.values()];
  const survivingCardIds = new Set(mergedCards.map((c) => c.id));

  const mergedProgress = {};
  const allProgressIds = new Set([
    ...Object.keys(localStore.progress || {}),
    ...Object.keys(remoteStore.progress || {})
  ]);
  for (const cardId of allProgressIds) {
    if (!survivingCardIds.has(cardId)) continue;
    const lp = localStore.progress?.[cardId];
    const rp = remoteStore.progress?.[cardId];
    const validLocal = lp && (effectiveResetAt === 0 || (Number(lp.lastReview) || 0) >= effectiveResetAt) ? lp : null;
    const validRemote = rp && (effectiveResetAt === 0 || (Number(rp.lastReview) || 0) >= effectiveResetAt) ? rp : null;
    if (validLocal || validRemote) {
      mergedProgress[cardId] = pickNewerProgress(validLocal, validRemote);
    }
  }

  const localSettingsTs = Number(localStore.settingsUpdatedAt) || Number(localStore.updatedAt) || 0;
  const remoteSettingsTs = Number(remoteStore.settingsUpdatedAt) || Number(remoteStore.updatedAt) || 0;
  const mergedSettings = remoteSettingsTs > localSettingsTs
    ? { ...DEFAULT_SETTINGS, ...(remoteStore.settings || {}) }
    : { ...DEFAULT_SETTINGS, ...(localStore.settings || {}) };
  const settingsUpdatedAt = Math.max(Number(localStore.settingsUpdatedAt) || 0, Number(remoteStore.settingsUpdatedAt) || 0);

  const today = getStudyDayKey(now);
  const ld = localStore.daily?.date === today ? localStore.daily : null;
  const rd = remoteStore.daily?.date === today ? remoteStore.daily : null;
  let mergedDaily;
  if (ld && rd) {
    mergedDaily = {
      date: today,
      newDone: Math.max(Number(ld.newDone) || 0, Number(rd.newDone) || 0),
      reviewsDone: Math.max(Number(ld.reviewsDone) || 0, Number(rd.reviewsDone) || 0),
      againCount: Math.max(Number(ld.againCount) || 0, Number(rd.againCount) || 0),
      passCount: Math.max(Number(ld.passCount) || 0, Number(rd.passCount) || 0),
      timeMs: Math.max(Number(ld.timeMs) || 0, Number(rd.timeMs) || 0)
    };
  } else {
    mergedDaily = { ...(ld || rd || emptyDaily(today)) };
  }

  const ls = localStore.streak || { count: 0, lastActiveDate: null };
  const rs = remoteStore.streak || { count: 0, lastActiveDate: null };
  const lDate = ls.lastActiveDate || '';
  const rDate = rs.lastActiveDate || '';
  let mergedStreak;
  if (rDate > lDate) mergedStreak = { count: Number(rs.count) || 0, lastActiveDate: rs.lastActiveDate || null };
  else if (lDate > rDate) mergedStreak = { count: Number(ls.count) || 0, lastActiveDate: ls.lastActiveDate || null };
  else {
    mergedStreak = {
      count: Math.max(Number(ls.count) || 0, Number(rs.count) || 0),
      lastActiveDate: ls.lastActiveDate || rs.lastActiveDate || null
    };
  }

  return mergeDefaults({
    version: 1,
    updatedAt: Math.max(Number(localStore.updatedAt) || 0, Number(remoteStore.updatedAt) || 0, now),
    settingsUpdatedAt,
    resetAt: effectiveResetAt,
    deletedDeckIds,
    deletedCardIds,
    settings: mergedSettings,
    decks: mergedDecks,
    cards: mergedCards,
    progress: mergedProgress,
    daily: mergedDaily,
    streak: mergedStreak
  }, now);
}

function slugify(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'mazo';
}

function stableHash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

export function importDeckPayload(store, rawData, sourceName = 'Mazo importado', now = Date.now()) {
  const cleanName = String(sourceName || 'Mazo importado').replace(/\.json$/i, '').trim() || 'Mazo importado';
  let incomingDecks = [];
  let incomingCards = [];
  let incomingProgress = null;

  if (Array.isArray(rawData)) {
    const defaultDeckId = `deck-${slugify(cleanName)}`;
    incomingDecks = [{ id: defaultDeckId, name: cleanName, desc: '' }];
    incomingCards = rawData;
  } else if (rawData && typeof rawData === 'object') {
    if (Array.isArray(rawData.decks) && Array.isArray(rawData.cards)) {
      incomingDecks = rawData.decks;
      incomingCards = rawData.cards;
      incomingProgress = rawData.progress && typeof rawData.progress === 'object' ? rawData.progress : null;
    } else if (rawData.deck && typeof rawData.deck === 'object' && Array.isArray(rawData.cards)) {
      const deckName = String(rawData.deck.name || cleanName).trim() || cleanName;
      const deckId = String(rawData.deck.id || `deck-${slugify(deckName)}`).trim();
      incomingDecks = [{ id: deckId, name: deckName, desc: String(rawData.deck.desc || '').trim() }];
      incomingCards = rawData.cards.map((c) => ({ ...c, deckId: c?.deckId || deckId }));
    } else if (Array.isArray(rawData.cards)) {
      const deckName = String(rawData.name || cleanName).trim() || cleanName;
      const deckId = String(rawData.deckId || `deck-${slugify(deckName)}`).trim();
      incomingDecks = [{ id: deckId, name: deckName, desc: String(rawData.desc || '').trim() }];
      incomingCards = rawData.cards.map((c) => ({ ...c, deckId: c?.deckId || deckId }));
    } else {
      throw new Error('Formato de mazo JSON no reconocido.');
    }
  } else {
    throw new Error('Formato de mazo JSON no reconocido.');
  }

  const fallbackDeckId = incomingDecks[0]?.id || `deck-${slugify(cleanName)}`;
  const validDecks = incomingDecks
    .filter((d) => d && typeof d === 'object' && (d.name || d.id))
    .map((d) => ({
      id: String(d.id || `deck-${slugify(d.name)}`).trim(),
      name: String(d.name || d.id).trim(),
      desc: typeof d.desc === 'string' ? d.desc.trim() : '',
      updatedAt: now
    }));

  if (validDecks.length === 0) {
    validDecks.push({ id: fallbackDeckId, name: cleanName, desc: '', updatedAt: now });
  }

  const validCards = [];
  for (const rawCard of incomingCards) {
    if (!rawCard || typeof rawCard !== 'object') continue;
    const front = typeof rawCard.front === 'string' ? rawCard.front.trim() : '';
    const back = typeof rawCard.back === 'string' ? rawCard.back.trim() : '';
    if (!front || !back) continue;
    const deckId = String(rawCard.deckId || validDecks[0].id).trim();
    const id = String(rawCard.id || `drv-${slugify(deckId)}-${stableHash(`${deckId}\0${front}\0${back}`)}`).trim();
    const card = { id, deckId, front, back, updatedAt: now };
    if (typeof rawCard.hint === 'string' && rawCard.hint.trim()) card.hint = rawCard.hint.trim();
    if (typeof rawCard.trap === 'string' && rawCard.trap.trim()) card.trap = rawCard.trap.trim();
    validCards.push(card);
  }

  if (validCards.length === 0) {
    throw new Error('El archivo no contiene tarjetas válidas (con front y back).');
  }

  store.deletedDeckIds = normalizeTombstones(store.deletedDeckIds);
  store.deletedCardIds = normalizeTombstones(store.deletedCardIds);

  const deckIndex = new Map(store.decks.map((d, i) => [d.id, i]));
  let decksAdded = 0;
  for (const deck of validDecks) {
    delete store.deletedDeckIds[deck.id];
    const idx = deckIndex.get(deck.id);
    if (idx === undefined) {
      deckIndex.set(deck.id, store.decks.length);
      store.decks.push(deck);
      decksAdded += 1;
    } else {
      store.decks[idx] = { ...store.decks[idx], ...deck, updatedAt: now };
    }
  }

  for (const card of validCards) {
    if (!deckIndex.has(card.deckId)) {
      const extraDeck = { id: card.deckId, name: card.deckId, desc: '', updatedAt: now };
      delete store.deletedDeckIds[extraDeck.id];
      deckIndex.set(extraDeck.id, store.decks.length);
      store.decks.push(extraDeck);
      decksAdded += 1;
    }
  }

  const cardIndex = new Map(store.cards.map((c, i) => [c.id, i]));
  let cardsAdded = 0;
  let cardsUpdated = 0;
  for (const card of validCards) {
    delete store.deletedCardIds[card.id];
    const idx = cardIndex.get(card.id);
    if (idx === undefined) {
      cardIndex.set(card.id, store.cards.length);
      store.cards.push(card);
      cardsAdded += 1;
    } else {
      store.cards[idx] = { ...store.cards[idx], ...card, updatedAt: now };
      cardsUpdated += 1;
    }
  }

  if (incomingProgress) {
    for (const card of validCards) {
      const rp = incomingProgress[card.id];
      if (rp && typeof rp === 'object') {
        store.progress[card.id] = pickNewerProgress(store.progress[card.id], rp);
      }
    }
  }

  mergeDefaults(store, now);
  saveStore(store);
  return { store, decksAdded, cardsAdded, cardsUpdated };
}

export function exportStoreJson(store) {
  return JSON.stringify(store, null, 2);
}

export function importStoreJson(rawText, now = Date.now()) {
  const parsed = JSON.parse(rawText);
  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.decks) && Array.isArray(parsed.cards)) {
    const merged = mergeDefaults({
      version: 1,
      updatedAt: now,
      settingsUpdatedAt: Number(parsed.settingsUpdatedAt) || now,
      resetAt: Number(parsed.resetAt) || 0,
      deletedDeckIds: parsed.deletedDeckIds || {},
      deletedCardIds: parsed.deletedCardIds || {},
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

  const current = loadStore(now);
  const res = importDeckPayload(current, parsed, 'Mazo importado', now);
  return res.store;
}

export function resetAllProgress(store, now = Date.now()) {
  store.progress = {};
  store.daily = emptyDaily(getStudyDayKey(now));
  store.streak = { count: 0, lastActiveDate: null };
  store.resetAt = now;
  saveStore(store);
  return store;
}
