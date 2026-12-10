import {
  buildStudyQueue,
  createInitialState,
  getDeckCounts,
  previewIntervals,
  rateCard
} from './scheduler.js';
import { escapeHtml, renderRichText } from './render.js';
import {
  exportStoreJson,
  importDeckPayload,
  importStoreJson,
  loadStore,
  mergeStores,
  recordReviewStats,
  resetAllProgress,
  saveStore
} from './storage.js';
import {
  clearDriveConfig,
  fetchDriveDeck,
  isDriveConfigured,
  listDriveDecks,
  loadDriveConfig,
  pullRemoteStore,
  pushRemoteStore,
  saveDriveConfig,
  testDriveConnection
} from './drive-sync.js';

let store = loadStore();
let compuCollapsed = false;
let activeMenuDeckId = null;
let syncInFlight = false;
let autoSyncTimer = null;
let syncDirty = false;
let lastSyncError = '';
let driveDecksCache = [];

const session = {
  deckId: 'all',
  mode: 'normal', // 'normal' | 'cram' | 'hard'
  queue: [],
  revealed: false,
  cardShownAt: 0,
  undoStack: []
};

const $ = (id) => document.getElementById(id);

const GEAR_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>`;

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function getDeckCards(deckId) {
  if (deckId === 'all') return store.cards;
  if (deckId === 'c2-all') return store.cards.filter((c) => c.deckId.startsWith('c2-'));
  return store.cards.filter((c) => c.deckId === deckId);
}

function getDeckName(deckId) {
  if (deckId === 'all') return 'Todos los mazos';
  if (deckId === 'c2-all') return 'Computación II';
  return store.decks.find((d) => d.id === deckId)?.name || 'Mazo';
}

function closeDeckMenu() {
  activeMenuDeckId = null;
  $('deck-menu').classList.add('hidden');
}

function switchTab(tab) {
  closeDeckMenu();
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.querySelectorAll('.top-nav-btn[data-tab]').forEach((b) => b.classList.remove('active'));
  $(`view-${tab}`).classList.add('active');
  document.querySelector(`.top-nav-btn[data-tab="${tab}"]`)?.classList.add('active');

  if (tab === 'decks') renderDecksView();
  if (tab === 'study') renderStudyView();
  if (tab === 'cards') renderCardsView();
  if (tab === 'stats') renderStatsView();
  if (tab === 'sync') renderSyncView();
}

function fmtCount(n, activeClass) {
  return `<span class="deck-num ${n > 0 ? activeClass : 'c-zero'}">${n}</span>`;
}

function renderDeckRow({ id, name, counts, isParent = false, isChild = false, collapsed = false }) {
  const rowClasses = ['deck-row'];
  if (isParent) rowClasses.push('deck-row-parent');
  if (isChild) rowClasses.push('deck-row-child');

  const prefixBtn = isParent
    ? `<button type="button" class="deck-collapse-btn" data-toggle-c2 aria-label="${collapsed ? 'Expandir' : 'Contraer'}">${collapsed ? '+' : '−'}</button>`
    : '';

  return `
    <div class="${rowClasses.join(' ')}">
      <div class="deck-name-cell">
        ${prefixBtn}
        <button type="button" class="deck-name-btn" data-study-deck="${escapeHtml(id)}">${escapeHtml(name)}</button>
      </div>
      ${fmtCount(counts.newCount, 'c-new')}
      ${fmtCount(counts.learningCount, 'c-learn')}
      ${fmtCount(counts.reviewCount, 'c-rev')}
      <div class="deck-gear-cell">
        <button type="button" class="deck-gear-btn" data-deck-gear="${escapeHtml(id)}" aria-label="Opciones de ${escapeHtml(name)}">${GEAR_SVG}</button>
      </div>
    </div>
  `;
}

function formatDailySummary() {
  const doneToday = (store.daily.newDone || 0) + (store.daily.reviewsDone || 0);
  const totalSec = Math.round((store.daily.timeMs || 0) / 1000);
  const cardWord = doneToday === 1 ? 'tarjeta' : 'tarjetas';
  const timeText = totalSec < 60
    ? `${totalSec} ${totalSec === 1 ? 'segundo' : 'segundos'}`
    : `${(totalSec / 60).toFixed(1).replace('.', ',')} minutos`;
  const avgSec = doneToday > 0 ? Math.round(totalSec / doneToday) : 0;
  return `Estudiadas ${doneToday} ${cardWord} en ${timeText} hoy (${avgSec}s/tarjeta)`;
}

function renderDecksView() {
  const now = Date.now();
  const c2Decks = store.decks.filter((d) => d.id.startsWith('c2-'));
  const customDecks = store.decks.filter((d) => !d.id.startsWith('c2-'));
  const rows = [];

  if (c2Decks.length > 0) {
    const c2Cards = getDeckCards('c2-all');
    const c2Counts = getDeckCounts(c2Cards, store.progress, now, store.daily, store.settings);
    rows.push(renderDeckRow({
      id: 'c2-all',
      name: 'Computación II',
      counts: c2Counts,
      isParent: true,
      collapsed: compuCollapsed
    }));

    if (!compuCollapsed) {
      for (const deck of c2Decks) {
        const cards = getDeckCards(deck.id);
        const counts = getDeckCounts(cards, store.progress, now, store.daily, store.settings);
        rows.push(renderDeckRow({
          id: deck.id,
          name: deck.name,
          counts,
          isChild: true
        }));
      }
    }
  }

  for (const deck of customDecks) {
    const cards = getDeckCards(deck.id);
    const counts = getDeckCounts(cards, store.progress, now, store.daily, store.settings);
    rows.push(renderDeckRow({
      id: deck.id,
      name: deck.name,
      counts
    }));
  }

  $('deck-list').innerHTML = rows.join('');
  $('daily-summary').textContent = formatDailySummary();
}

function openDeckMenu(deckId, anchorEl) {
  if (activeMenuDeckId === deckId && !$('deck-menu').classList.contains('hidden')) {
    closeDeckMenu();
    return;
  }

  activeMenuDeckId = deckId;
  const isBuiltin = deckId === 'c2-all' || deckId === 'all' || deckId.startsWith('c2-');
  const menu = $('deck-menu');
  menu.innerHTML = `
    <button type="button" class="deck-menu-item" data-menu-action="study">Estudiar ahora</button>
    <button type="button" class="deck-menu-item" data-menu-action="cram">Repaso libre (Cram)</button>
    <button type="button" class="deck-menu-item" data-menu-action="hard">Solo falladas / difíciles</button>
    <div class="deck-menu-sep"></div>
    <button type="button" class="deck-menu-item" data-menu-action="browse">Explorar tarjetas</button>
    <button type="button" class="deck-menu-item" data-menu-action="options">Opciones</button>
    ${isBuiltin ? '' : '<div class="deck-menu-sep"></div><button type="button" class="deck-menu-item danger" data-menu-action="delete">Eliminar mazo</button>'}
  `;

  menu.classList.remove('hidden');
  const rect = anchorEl.getBoundingClientRect();
  const menuRect = menu.getBoundingClientRect();
  const left = Math.min(
    Math.max(8, rect.right - menuRect.width),
    window.innerWidth - menuRect.width - 8
  );
  const top = Math.min(
    rect.bottom + 6,
    window.innerHeight - menuRect.height - 8
  );
  menu.style.left = `${left}px`;
  menu.style.top = `${Math.max(8, top)}px`;
}

function startStudy(deckId, mode = 'normal') {
  session.deckId = deckId;
  session.mode = mode;
  session.revealed = false;
  session.cardShownAt = 0;
  session.queue = buildStudyQueue(
    getDeckCards(deckId),
    store.progress,
    Date.now(),
    store.daily,
    store.settings,
    mode
  );
  switchTab('study');
}

function renderStudyCounts(card) {
  if (!card) {
    $('study-counts').innerHTML = '';
    return;
  }
  if (session.mode === 'normal') {
    const c = getDeckCounts(getDeckCards(session.deckId), store.progress, Date.now(), store.daily, store.settings);
    $('study-counts').innerHTML = `
      <span class="${c.newCount > 0 ? 'c-new' : 'c-zero'}" title="Nuevas">${c.newCount}</span>
      <span class="${c.learningCount > 0 ? 'c-learn' : 'c-zero'}" title="Aprender">${c.learningCount}</span>
      <span class="${c.reviewCount > 0 ? 'c-rev' : 'c-zero'}" title="Programadas">${c.reviewCount}</span>
    `;
  } else {
    $('study-counts').innerHTML = `<span class="c-new">${session.queue.length}</span>`;
  }
}

function renderStudyView() {
  const card = session.queue[0];
  $('btn-undo').disabled = session.undoStack.length === 0;
  $('btn-edit-current').disabled = !card;

  const modeTag = session.mode === 'cram' ? ' · Cram (no altera SM-2)' : session.mode === 'hard' ? ' · Falladas' : '';
  $('study-title').textContent = `${getDeckName(session.deckId)}${modeTag}`;
  renderStudyCounts(card);

  if (!card) {
    $('study-card').classList.add('hidden');
    $('btn-show-answer').classList.add('hidden');
    $('rating-grid').classList.add('hidden');
    $('study-empty').classList.remove('hidden');
    $('study-empty').innerHTML = `
      <h3>¡Enhorabuena! Por ahora has terminado este mazo.</h3>
      <p class="muted">${session.mode === 'normal'
        ? 'No quedan tarjetas pendientes en este bloque por ahora.'
        : 'Has repasado todas las tarjetas de esta selección.'}</p>
      <div class="btn-row" style="justify-content:center; margin-top:14px;">
        <button type="button" class="anki-pill-btn anki-pill-primary" id="btn-empty-cram">Repaso libre (Cram)</button>
        <button type="button" class="anki-pill-btn" id="btn-empty-decks">Volver a Mazos</button>
      </div>
    `;
    $('btn-empty-cram').onclick = () => startStudy(session.deckId, 'cram');
    $('btn-empty-decks').onclick = () => switchTab('decks');
    return;
  }

  $('study-empty').classList.add('hidden');
  $('study-card').classList.remove('hidden');

  const p = store.progress[card.id] || createInitialState();
  const stateMap = { new: 'Nueva', learning: 'Aprendiendo', review: 'Programada', relearning: 'Reaprendiendo' };
  $('card-meta').innerHTML = `
    <span>${escapeHtml(getDeckName(card.deckId))}</span>
    <span>${stateMap[p.state] || p.state} · ×${p.ease.toFixed(2)}</span>
  `;

  $('card-front').innerHTML = renderRichText(card.front);

  if (card.hint) {
    $('hint-wrap').classList.remove('hidden');
    $('card-hint').innerHTML = renderRichText(card.hint);
    $('card-hint').classList.add('hidden');
    $('btn-toggle-hint').textContent = 'Ver pista';
  } else {
    $('hint-wrap').classList.add('hidden');
  }

  if (session.revealed) {
    $('card-divider').classList.remove('hidden');
    $('card-back').classList.remove('hidden');
    $('card-back').innerHTML = renderRichText(card.back);

    if (card.trap) {
      $('trap-box').classList.remove('hidden');
      $('card-trap').innerHTML = renderRichText(card.trap);
    } else {
      $('trap-box').classList.add('hidden');
    }

    $('btn-show-answer').classList.add('hidden');
    $('rating-grid').classList.remove('hidden');

    if (session.mode === 'normal') {
      const ivls = previewIntervals(p, Date.now(), store.settings);
      $('ivl-again').textContent = ivls.again;
      $('ivl-hard').textContent = ivls.hard;
      $('ivl-good').textContent = ivls.good;
      $('ivl-easy').textContent = ivls.easy;
    } else {
      $('ivl-again').textContent = 'reencolar';
      $('ivl-hard').textContent = 'siguiente';
      $('ivl-good').textContent = 'siguiente';
      $('ivl-easy').textContent = 'siguiente';
    }
  } else {
    session.cardShownAt = Date.now();
    $('card-divider').classList.add('hidden');
    $('card-back').classList.add('hidden');
    $('trap-box').classList.add('hidden');
    $('btn-show-answer').classList.remove('hidden');
    $('rating-grid').classList.add('hidden');
  }
}

function revealAnswer() {
  if (!session.queue[0] || session.revealed) return;
  session.revealed = true;
  renderStudyView();
}

function answerCurrentCard(rating) {
  const card = session.queue[0];
  if (!card || !session.revealed) return;

  const now = Date.now();
  const elapsedMs = session.cardShownAt ? now - session.cardShownAt : 0;
  session.undoStack.push({
    queue: [...session.queue],
    prevProgress: store.progress[card.id] ? { ...store.progress[card.id] } : null,
    daily: { ...store.daily },
    streak: { ...store.streak },
    cardId: card.id
  });
  if (session.undoStack.length > 20) session.undoStack.shift();

  session.queue.shift();

  if (session.mode === 'normal') {
    const prev = store.progress[card.id] || createInitialState();
    const wasNew = prev.state === 'new';
    const { card: updated } = rateCard(prev, rating, now, store.settings);
    store.progress[card.id] = updated;
    recordReviewStats(store, wasNew, rating, now, elapsedMs);
    saveStore(store);
    scheduleAutoSync();

    if (updated.state === 'learning' || updated.state === 'relearning') {
      const horizon = now + store.settings.learnAheadMinutes * 60_000;
      if (updated.due <= horizon) {
        const insertAt = Math.min(session.queue.length, rating === 'again' ? 2 : 4);
        session.queue.splice(insertAt, 0, card);
      }
    }
  } else if (rating === 'again') {
    const insertAt = Math.min(session.queue.length, 3);
    session.queue.splice(insertAt, 0, card);
  }

  session.revealed = false;
  renderStudyView();
}

function undoLastReview() {
  const snap = session.undoStack.pop();
  if (!snap) return;
  if (snap.prevProgress) store.progress[snap.cardId] = snap.prevProgress;
  else delete store.progress[snap.cardId];
  store.daily = snap.daily;
  store.streak = snap.streak;
  saveStore(store);
  scheduleAutoSync();

  session.queue = snap.queue;
  session.revealed = false;
  renderStudyView();
}

function populateDeckSelect(selectEl, includeAll = false) {
  const opts = includeAll ? '<option value="all">Todos los mazos</option>' : '';
  selectEl.innerHTML = opts + store.decks.map((d) =>
    `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`
  ).join('');
}

function renderCardsView() {
  const deckSel = $('filter-deck');
  const prevVal = deckSel.value || 'all';
  populateDeckSelect(deckSel, true);
  if ([...deckSel.options].some((o) => o.value === prevVal)) deckSel.value = prevVal;

  const q = $('search-input').value.trim().toLowerCase();
  const deckFilter = deckSel.value;
  const stateFilter = $('filter-state').value;

  const filtered = store.cards.filter((c) => {
    if (deckFilter !== 'all' && c.deckId !== deckFilter) return false;
    const p = store.progress[c.id] || createInitialState();
    if (stateFilter === 'new' && p.state !== 'new') return false;
    if (stateFilter === 'learning' && p.state !== 'learning' && p.state !== 'relearning') return false;
    if (stateFilter === 'review' && p.state !== 'review') return false;
    if (stateFilter === 'lapsed' && p.lapses === 0) return false;
    if (q) {
      const hay = `${c.front}\n${c.back}\n${c.hint || ''}\n${c.trap || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $('cards-count').textContent = `${filtered.length} de ${store.cards.length} tarjetas`;

  const labels = { new: 'Nueva', learning: 'Aprendiendo', review: 'Programada', relearning: 'Reaprender' };
  $('cards-list').innerHTML = filtered.map((c) => {
    const p = store.progress[c.id] || createInitialState();
    return `
      <div class="card-row" data-edit-card="${escapeHtml(c.id)}">
        <div>
          <div class="card-row-title">${escapeHtml(c.front)}</div>
          <div class="card-row-sub">${escapeHtml(getDeckName(c.deckId))}${p.lapses ? ` · ${p.lapses} fallos` : ''}</div>
        </div>
        <span class="badge">${labels[p.state] || p.state}</span>
      </div>
    `;
  }).join('');
}

function renderStatsView() {
  const doneToday = (store.daily.newDone || 0) + (store.daily.reviewsDone || 0);
  const totalSec = Math.round((store.daily.timeMs || 0) / 1000);
  const timeStr = totalSec < 60 ? `${totalSec}s` : `${(totalSec / 60).toFixed(1)}m`;
  const totalAttempted = (store.daily.passCount || 0) + (store.daily.againCount || 0);
  const acc = totalAttempted > 0 ? Math.round((store.daily.passCount / totalAttempted) * 100) : 100;

  $('stats-today').innerHTML = `
    <div class="stat-pill"><strong>${doneToday}</strong><span>Estudiadas hoy</span></div>
    <div class="stat-pill"><strong>${timeStr}</strong><span>Tiempo hoy</span></div>
    <div class="stat-pill"><strong>${acc}%</strong><span>Acierto</span></div>
    <div class="stat-pill"><strong>${store.streak.count}d</strong><span>Racha</span></div>
  `;

  let sNew = 0, sLearn = 0, sRev = 0, sMaster = 0;
  for (const c of store.cards) {
    const p = store.progress[c.id];
    if (!p || p.state === 'new') sNew++;
    else if (p.state === 'learning' || p.state === 'relearning') sLearn++;
    else if (p.interval >= 14) sMaster++;
    else sRev++;
  }
  const total = Math.max(1, store.cards.length);

  $('stats-grid').innerHTML = `
    <div class="stat-pill"><strong class="c-new">${sNew}</strong><span>Nuevas</span></div>
    <div class="stat-pill"><strong class="c-learn">${sLearn}</strong><span>Aprender</span></div>
    <div class="stat-pill"><strong class="c-rev">${sRev}</strong><span>En repaso</span></div>
    <div class="stat-pill"><strong>${sMaster}</strong><span>Consolidadas (≥14d)</span></div>
  `;

  $('stats-bar').innerHTML = `
    <div class="stats-bar-seg" style="width:${(sNew / total) * 100}%; background: var(--blue);"></div>
    <div class="stats-bar-seg" style="width:${(sLearn / total) * 100}%; background: var(--red);"></div>
    <div class="stats-bar-seg" style="width:${(sRev / total) * 100}%; background: var(--green);"></div>
    <div class="stats-bar-seg" style="width:${(sMaster / total) * 100}%; background: #8bd493;"></div>
  `;

  const now = Date.now();
  const header = `
    <div class="stats-deck-row stats-deck-head">
      <span>Mazo</span>
      <span>Total</span>
      <span>Pend.</span>
      <span>≥14d</span>
    </div>
  `;
  const body = store.decks.map((d) => {
    const cards = getDeckCards(d.id);
    const counts = getDeckCounts(cards, store.progress, now, store.daily, store.settings);
    const mastered = cards.filter((c) => {
      const p = store.progress[c.id];
      return p && p.state === 'review' && p.interval >= 14;
    }).length;
    return `
      <div class="stats-deck-row">
        <span class="stats-deck-name">${escapeHtml(d.name)}</span>
        <span>${cards.length}</span>
        <span class="${counts.totalDue > 0 ? 'c-rev' : 'c-zero'}">${counts.totalDue}</span>
        <span>${mastered}</span>
      </div>
    `;
  }).join('');

  $('stats-decks').innerHTML = header + body;
}

function formatSyncTime(ts) {
  if (!ts) return 'nunca';
  return new Date(ts).toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function setDriveStatus(text, tone = '') {
  const el = $('drive-sync-status');
  if (!el) return;
  el.textContent = text;
  el.className = `sync-status ${tone || 'muted'}`.trim();
}

function renderDriveConfigPanel() {
  const cfg = loadDriveConfig();
  $('drive-url').value = cfg.url;
  $('drive-secret').value = cfg.secret;
  $('drive-autosync').checked = cfg.autoSync;

  const configured = isDriveConfigured(cfg);
  $('btn-drive-sync').disabled = !configured || syncInFlight;
  $('btn-drive-list-decks').disabled = !configured || syncInFlight;

  if (syncInFlight) {
    setDriveStatus('Sincronizando con Google Drive...');
  } else if (lastSyncError) {
    setDriveStatus(`Error: ${lastSyncError}`, 'err');
  } else if (!configured) {
    setDriveStatus('Sin configurar. Pega la URL de Apps Script y tu clave secreta.');
  } else if (cfg.lastSyncAt) {
    setDriveStatus(`Conectado · Última sincronización: ${formatSyncTime(cfg.lastSyncAt)}`, 'ok');
  } else {
    setDriveStatus('Configurado · Pulsa "Sincronizar ahora" para probar.', 'ok');
  }

  renderDriveDecksList();
}

function renderDriveDecksList() {
  const container = $('drive-decks-list');
  if (!container) return;
  if (!driveDecksCache.length) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = driveDecksCache.map((file) => {
    const kb = Math.max(1, Math.round((file.size || 0) / 1024));
    return `
      <div class="drive-deck-item">
        <div class="drive-deck-info">
          <div class="drive-deck-name">${escapeHtml(file.name)}</div>
          <div class="drive-deck-meta">${kb} KB · ${escapeHtml(formatSyncTime(file.updatedAt))}</div>
        </div>
        <button type="button" class="anki-pill-btn anki-pill-sm" data-import-drive-file="${escapeHtml(file.id)}">Importar</button>
      </div>
    `;
  }).join('');
}

function refreshVisibleViewsAfterSync() {
  if ($('view-decks').classList.contains('active')) renderDecksView();
  if ($('view-cards').classList.contains('active')) renderCardsView();
  if ($('view-stats').classList.contains('active')) renderStatsView();
  if ($('view-sync').classList.contains('active')) renderSyncView();
}

async function syncWithDrive({ silent = false } = {}) {
  if (syncInFlight) return;
  const cfg = loadDriveConfig();
  if (!isDriveConfigured(cfg)) {
    if (!silent) {
      setDriveStatus('Configura primero la URL de Apps Script y una clave secreta de al menos 12 caracteres.', 'err');
    }
    return;
  }

  syncInFlight = true;
  lastSyncError = '';
  if (!silent) renderDriveConfigPanel();

  try {
    const remote = await pullRemoteStore(cfg);
    if (remote.exists && remote.data) {
      store = mergeStores(store, remote.data);
      saveStore(store, { touch: false });
    }
    const pushed = await pushRemoteStore(store, cfg);
    saveDriveConfig({ lastSyncAt: pushed.updatedAt || Date.now() });
    syncDirty = false;
    refreshVisibleViewsAfterSync();
    if (!silent) {
      setDriveStatus(`Sincronizado correctamente (${formatSyncTime(Date.now())}).`, 'ok');
    }
  } catch (err) {
    lastSyncError = err?.message || 'No se pudo sincronizar con Drive.';
    if (!silent || $('view-sync').classList.contains('active')) {
      setDriveStatus(`Error: ${lastSyncError}`, 'err');
    }
  } finally {
    syncInFlight = false;
    if ($('view-sync').classList.contains('active')) {
      $('btn-drive-sync').disabled = !isDriveConfigured();
      $('btn-drive-list-decks').disabled = !isDriveConfigured();
    }
  }
}

function scheduleAutoSync() {
  syncDirty = true;
  const cfg = loadDriveConfig();
  if (!isDriveConfigured(cfg) || !cfg.autoSync) return;
  clearTimeout(autoSyncTimer);
  autoSyncTimer = setTimeout(() => {
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      syncWithDrive({ silent: true });
    }
  }, 6000);
}

function renderSyncView() {
  $('set-new-day').value = store.settings.newPerDay;
  $('set-rev-day').value = store.settings.reviewsPerDay;
  renderDriveConfigPanel();
}

function openCardDialog(card = null) {
  populateDeckSelect($('edit-card-deck'), false);
  $('edit-card-id').value = card ? card.id : '';
  $('card-dialog-title').textContent = card ? 'Editar tarjeta' : 'Añadir tarjeta';
  const defaultDeck = session.deckId !== 'all' && session.deckId !== 'c2-all'
    ? session.deckId
    : store.decks[0]?.id || '';
  $('edit-card-deck').value = card ? card.deckId : defaultDeck;
  $('edit-card-front').value = card ? card.front : '';
  $('edit-card-back').value = card ? card.back : '';
  $('edit-card-hint').value = card ? (card.hint || '') : '';
  $('edit-card-trap').value = card ? (card.trap || '') : '';
  $('btn-delete-card').classList.toggle('hidden', !card);
  $('edit-card-preview').innerHTML = renderRichText($('edit-card-back').value);
  $('card-dialog').showModal();
}

function deleteCustomDeck(deckId) {
  const deck = store.decks.find((d) => d.id === deckId);
  if (!deck || deckId.startsWith('c2-')) return;
  if (!confirm(`¿Eliminar el mazo "${deck.name}" y todas sus tarjetas?`)) return;
  const now = Date.now();
  const removedCardIds = new Set(store.cards.filter((c) => c.deckId === deckId).map((c) => c.id));
  store.deletedDeckIds = store.deletedDeckIds || {};
  store.deletedCardIds = store.deletedCardIds || {};
  store.deletedDeckIds[deckId] = now;
  store.decks = store.decks.filter((d) => d.id !== deckId);
  store.cards = store.cards.filter((c) => c.deckId !== deckId);
  for (const id of removedCardIds) {
    store.deletedCardIds[id] = now;
    delete store.progress[id];
  }
  saveStore(store);
  scheduleAutoSync();
  renderDecksView();
}

function bindEvents() {
  document.querySelectorAll('.top-nav-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  $('btn-nav-add').addEventListener('click', () => {
    closeDeckMenu();
    openCardDialog(null);
  });

  $('btn-cram-all').addEventListener('click', () => startStudy('all', 'cram'));
  $('btn-new-deck').addEventListener('click', () => {
    closeDeckMenu();
    $('deck-dialog').showModal();
  });
  $('btn-import-bottom').addEventListener('click', () => $('input-import-json').click());
  $('btn-import-sync').addEventListener('click', () => $('input-import-json').click());

  $('deck-list').addEventListener('click', (e) => {
    const toggleBtn = e.target.closest('[data-toggle-c2]');
    if (toggleBtn) {
      compuCollapsed = !compuCollapsed;
      renderDecksView();
      return;
    }

    const gearBtn = e.target.closest('[data-deck-gear]');
    if (gearBtn) {
      e.stopPropagation();
      openDeckMenu(gearBtn.dataset.deckGear, gearBtn);
      return;
    }

    const studyBtn = e.target.closest('[data-study-deck]');
    if (studyBtn) {
      startStudy(studyBtn.dataset.studyDeck, 'normal');
    }
  });

  $('deck-menu').addEventListener('click', (e) => {
    const item = e.target.closest('[data-menu-action]');
    if (!item || !activeMenuDeckId) return;
    const deckId = activeMenuDeckId;
    const action = item.dataset.menuAction;
    closeDeckMenu();

    if (action === 'study') startStudy(deckId, 'normal');
    else if (action === 'cram') startStudy(deckId, 'cram');
    else if (action === 'hard') startStudy(deckId, 'hard');
    else if (action === 'browse') {
      switchTab('cards');
      if (deckId !== 'c2-all' && deckId !== 'all') {
        $('filter-deck').value = deckId;
        renderCardsView();
      }
    } else if (action === 'options') {
      switchTab('sync');
    } else if (action === 'delete') {
      deleteCustomDeck(deckId);
    }
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('#deck-menu') && !e.target.closest('[data-deck-gear]')) {
      closeDeckMenu();
    }
  });

  $('btn-study-back').addEventListener('click', () => switchTab('decks'));
  $('btn-show-answer').addEventListener('click', revealAnswer);
  $('rating-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rating]');
    if (btn) answerCurrentCard(btn.dataset.rating);
  });

  $('btn-toggle-hint').addEventListener('click', () => {
    const hidden = $('card-hint').classList.toggle('hidden');
    $('btn-toggle-hint').textContent = hidden ? 'Ver pista' : 'Ocultar pista';
  });

  $('btn-undo').addEventListener('click', undoLastReview);
  $('btn-edit-current').addEventListener('click', () => {
    if (session.queue[0]) openCardDialog(session.queue[0]);
  });

  $('btn-new-card').addEventListener('click', () => openCardDialog(null));
  $('btn-close-card-dialog').addEventListener('click', () => $('card-dialog').close());
  $('edit-card-back').addEventListener('input', () => {
    $('edit-card-preview').innerHTML = renderRichText($('edit-card-back').value);
  });

  $('card-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = $('edit-card-id').value;
    const now = Date.now();
    const payload = {
      deckId: $('edit-card-deck').value,
      front: $('edit-card-front').value.trim(),
      back: $('edit-card-back').value.trim(),
      hint: $('edit-card-hint').value.trim() || undefined,
      trap: $('edit-card-trap').value.trim() || undefined,
      updatedAt: now
    };
    if (!payload.front || !payload.back) return;

    if (id) {
      if (store.deletedCardIds) delete store.deletedCardIds[id];
      const idx = store.cards.findIndex((c) => c.id === id);
      if (idx >= 0) store.cards[idx] = { ...store.cards[idx], ...payload };
      const qIdx = session.queue.findIndex((c) => c.id === id);
      if (qIdx >= 0) session.queue[qIdx] = { ...session.queue[qIdx], ...payload };
    } else {
      store.cards.unshift({ id: `user-${now}`, ...payload });
    }
    saveStore(store);
    scheduleAutoSync();
    $('card-dialog').close();
    if ($('view-decks').classList.contains('active')) renderDecksView();
    if ($('view-cards').classList.contains('active')) renderCardsView();
    if ($('view-study').classList.contains('active')) renderStudyView();
    if ($('view-stats').classList.contains('active')) renderStatsView();
  });

  $('btn-delete-card').addEventListener('click', () => {
    const id = $('edit-card-id').value;
    if (!id || !confirm('¿Eliminar esta tarjeta?')) return;
    store.deletedCardIds = store.deletedCardIds || {};
    store.deletedCardIds[id] = Date.now();
    store.cards = store.cards.filter((c) => c.id !== id);
    delete store.progress[id];
    session.queue = session.queue.filter((c) => c.id !== id);
    saveStore(store);
    scheduleAutoSync();
    $('card-dialog').close();
    if ($('view-decks').classList.contains('active')) renderDecksView();
    if ($('view-cards').classList.contains('active')) renderCardsView();
    if ($('view-study').classList.contains('active')) renderStudyView();
    if ($('view-stats').classList.contains('active')) renderStatsView();
  });

  $('btn-close-deck-dialog').addEventListener('click', () => $('deck-dialog').close());
  $('deck-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('new-deck-name').value.trim();
    const desc = $('new-deck-desc').value.trim();
    if (!name) return;
    const now = Date.now();
    store.decks.push({ id: `deck-${now}`, name, desc, updatedAt: now });
    saveStore(store);
    scheduleAutoSync();
    $('deck-form').reset();
    $('deck-dialog').close();
    renderDecksView();
  });

  ['search-input', 'filter-deck', 'filter-state'].forEach((id) => {
    $(id).addEventListener('input', renderCardsView);
    $(id).addEventListener('change', renderCardsView);
  });

  $('cards-list').addEventListener('click', (e) => {
    const row = e.target.closest('[data-edit-card]');
    if (!row) return;
    const card = store.cards.find((c) => c.id === row.dataset.editCard);
    if (card) openCardDialog(card);
  });

  $('drive-config-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const url = $('drive-url').value.trim();
    const secret = $('drive-secret').value.trim();
    const autoSync = $('drive-autosync').checked;
    const saved = saveDriveConfig({ url, secret, autoSync });
    lastSyncError = '';
    renderDriveConfigPanel();
    if (!isDriveConfigured(saved)) {
      setDriveStatus('Revisa la URL HTTPS de Apps Script y que la clave tenga al menos 12 caracteres.', 'err');
      return;
    }
    setDriveStatus('Conexión guardada en este navegador. Pulsa "Probar conexión" o "Sincronizar ahora".', 'ok');
  });

  $('btn-drive-test').addEventListener('click', async () => {
    const cfg = {
      url: $('drive-url').value.trim(),
      secret: $('drive-secret').value.trim(),
      autoSync: $('drive-autosync').checked
    };
    setDriveStatus('Probando conexión con Google Apps Script...');
    try {
      const res = await testDriveConnection(cfg);
      saveDriveConfig(cfg);
      lastSyncError = '';
      renderDriveConfigPanel();
      setDriveStatus(`Conexión OK · Carpeta Drive "${res.folder}/${res.decksFolder}" lista.`, 'ok');
    } catch (err) {
      lastSyncError = err?.message || 'Error al conectar.';
      setDriveStatus(`Error: ${lastSyncError}`, 'err');
    }
  });

  $('btn-drive-sync').addEventListener('click', () => {
    syncWithDrive({ silent: false });
  });

  $('btn-drive-clear').addEventListener('click', () => {
    if (!confirm('¿Borrar la URL y clave guardadas en este navegador? Tus tarjetas locales no se borran.')) return;
    clearDriveConfig();
    driveDecksCache = [];
    lastSyncError = '';
    syncDirty = false;
    clearTimeout(autoSyncTimer);
    renderDriveConfigPanel();
  });

  $('btn-drive-list-decks').addEventListener('click', async () => {
    const cfg = loadDriveConfig();
    if (!isDriveConfigured(cfg)) {
      setDriveStatus('Configura primero la conexión con Drive.', 'err');
      return;
    }
    const container = $('drive-decks-list');
    container.innerHTML = '<p class="muted">Buscando archivos .json en AnkiC2/mazos...</p>';
    try {
      const res = await listDriveDecks(cfg);
      driveDecksCache = Array.isArray(res.files) ? res.files : [];
      if (!driveDecksCache.length) {
        container.innerHTML = '<p class="muted">No hay archivos .json en la carpeta AnkiC2/mazos de tu Drive.</p>';
      } else {
        renderDriveDecksList();
      }
    } catch (err) {
      container.innerHTML = `<p class="sync-status err">${escapeHtml(err?.message || 'No se pudieron listar los mazos.')}</p>`;
    }
  });

  $('drive-decks-list').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-import-drive-file]');
    if (!btn) return;
    const fileId = btn.dataset.importDriveFile;
    const cfg = loadDriveConfig();
    if (!isDriveConfigured(cfg)) return;
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Importando...';
    try {
      const res = await fetchDriveDeck(fileId, cfg);
      const imported = importDeckPayload(store, res.data, res.name || 'Mazo de Drive');
      store = imported.store;
      renderDecksView();
      renderSyncView();
      if ($('view-cards').classList.contains('active')) renderCardsView();
      if ($('view-stats').classList.contains('active')) renderStatsView();
      setDriveStatus(
        `Mazo "${res.name}" importado (+${imported.cardsAdded} nuevas, ${imported.cardsUpdated} actualizadas).`,
        'ok'
      );
      scheduleAutoSync();
    } catch (err) {
      setDriveStatus(`Error al importar mazo: ${err?.message || 'archivo inválido.'}`, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  });

  $('settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    store.settings.newPerDay = Math.max(1, Number($('set-new-day').value) || 20);
    store.settings.reviewsPerDay = Math.max(10, Number($('set-rev-day').value) || 150);
    store.settingsUpdatedAt = Date.now();
    saveStore(store);
    scheduleAutoSync();
    alert('Opciones guardadas.');
  });

  $('btn-export-json').addEventListener('click', () => {
    const blob = new Blob([exportStoreJson(store)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anki-c2-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  $('input-import-json').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      store = importStoreJson(text);
      renderDecksView();
      renderSyncView();
      if ($('view-cards').classList.contains('active')) renderCardsView();
      if ($('view-stats').classList.contains('active')) renderStatsView();
      scheduleAutoSync();
      alert('Copia importada correctamente.');
    } catch (err) {
      alert(err.message || 'Error al importar JSON.');
    } finally {
      e.target.value = '';
    }
  });

  $('btn-reset-progress').addEventListener('click', () => {
    if (!confirm('¿Reiniciar todo el progreso de repetición espaciada? Las tarjetas se conservan.')) return;
    store = resetAllProgress(store);
    scheduleAutoSync();
    renderDecksView();
    renderSyncView();
    if ($('view-stats').classList.contains('active')) renderStatsView();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && syncDirty) {
      const cfg = loadDriveConfig();
      if ((typeof navigator === 'undefined' || navigator.onLine !== false) && isDriveConfigured(cfg) && cfg.autoSync) {
        syncWithDrive({ silent: true });
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDeckMenu();
    }
    if (document.querySelector('dialog[open]')) return;
    const tag = document.activeElement?.tagName;
    const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (!inInput && (e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      openCardDialog(null);
      return;
    }

    if (!$('view-study').classList.contains('active')) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      if (!session.revealed && session.queue[0]) {
        e.preventDefault();
        revealAnswer();
      }
    } else if (session.revealed) {
      if (e.key === '1') answerCurrentCard('again');
      if (e.key === '2') answerCurrentCard('hard');
      if (e.key === '3') answerCurrentCard('good');
      if (e.key === '4') answerCurrentCard('easy');
    }
    if ((e.key === 'z' || e.key === 'Z') && !e.ctrlKey && !e.metaKey) {
      undoLastReview();
    }
  });
}

bindEvents();
registerServiceWorker();
renderDecksView();
if ((typeof navigator === 'undefined' || navigator.onLine !== false) && isDriveConfigured() && loadDriveConfig().autoSync) {
  syncWithDrive({ silent: true });
}
