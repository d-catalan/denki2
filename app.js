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
  importStoreJson,
  loadStore,
  recordReviewStats,
  resetAllProgress,
  saveStore
} from './storage.js';

let store = loadStore();
const session = {
  deckId: 'all',
  mode: 'normal', // 'normal' | 'cram' | 'hard'
  queue: [],
  revealed: false,
  undoStack: []
};

const $ = (id) => document.getElementById(id);

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function getDeckCards(deckId) {
  return deckId === 'all'
    ? store.cards
    : store.cards.filter((c) => c.deckId === deckId);
}

function getDeckName(deckId) {
  if (deckId === 'all') return 'Todo Compu 2';
  return store.decks.find((d) => d.id === deckId)?.name || 'Mazo';
}

function switchTab(tab) {
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
  $(`view-${tab}`).classList.add('active');
  document.querySelector(`.tab-btn[data-tab="${tab}"]`)?.classList.add('active');

  if (tab === 'decks') renderDecksView();
  if (tab === 'study') renderStudyView();
  if (tab === 'cards') renderCardsView();
  if (tab === 'settings') renderSettingsView();
}

function renderTopbarMeta() {
  const counts = getDeckCounts(store.cards, store.progress, Date.now(), store.daily, store.settings);
  $('topbar-meta').textContent = `${counts.totalDue} pendientes · Racha ${store.streak.count}d`;
}

function renderDecksView() {
  const now = Date.now();
  const totalCounts = getDeckCounts(store.cards, store.progress, now, store.daily, store.settings);
  const doneToday = (store.daily.newDone || 0) + (store.daily.reviewsDone || 0);
  const totalAttempted = (store.daily.passCount || 0) + (store.daily.againCount || 0);
  const acc = totalAttempted > 0 ? Math.round((store.daily.passCount / totalAttempted) * 100) : 100;

  $('summary-strip').innerHTML = `
    <div class="stat-pill"><strong>${doneToday}</strong><span>Hoy</span></div>
    <div class="stat-pill"><strong>${acc}%</strong><span>Acierto</span></div>
    <div class="stat-pill"><strong>${store.streak.count}d</strong><span>Racha</span></div>
  `;

  $('btn-study-all').textContent = totalCounts.totalDue > 0
    ? `Estudiar Compu 2 (${totalCounts.totalDue})`
    : 'Todo Compu 2 al día ✓';

  $('deck-list').innerHTML = store.decks.map((deck) => {
    const cards = getDeckCards(deck.id);
    const c = getDeckCounts(cards, store.progress, now, store.daily, store.settings);
    return `
      <div class="deck-card">
        <div class="deck-top">
          <div>
            <div class="deck-name">${escapeHtml(deck.name)}</div>
            <div class="deck-desc">${escapeHtml(deck.desc || `${cards.length} tarjetas`)}</div>
          </div>
          <div class="counts-row" title="Nuevas / Aprender / Repasar">
            <span class="c-new">${c.newCount}</span>
            <span class="c-learn">${c.learningCount}</span>
            <span class="c-rev">${c.reviewCount}</span>
          </div>
        </div>
        <div class="deck-actions">
          <button class="btn btn-primary btn-sm btn-block" data-study-deck="${escapeHtml(deck.id)}" data-mode="normal">
            Estudiar (${c.totalDue})
          </button>
          <button class="btn btn-secondary btn-sm" data-study-deck="${escapeHtml(deck.id)}" data-mode="cram" title="Repaso libre sin tocar SM-2">
            ⚡ Cram
          </button>
        </div>
      </div>
    `;
  }).join('');

  renderTopbarMeta();
}

function startStudy(deckId, mode = 'normal') {
  session.deckId = deckId;
  session.mode = mode;
  session.revealed = false;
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

function renderStudyView() {
  const card = session.queue[0];
  $('btn-undo').disabled = session.undoStack.length === 0;
  $('btn-edit-current').disabled = !card;

  const modeTag = session.mode === 'cram' ? ' · Cram (no altera SM-2)' : session.mode === 'hard' ? ' · Falladas' : '';
  $('study-status').textContent = `${getDeckName(session.deckId)}${modeTag} (${session.queue.length})`;

  if (!card) {
    $('study-card').classList.add('hidden');
    $('study-footer').classList.add('hidden');
    $('study-empty').classList.remove('hidden');
    $('study-empty').innerHTML = `
      <h3>¡Sesión completada!</h3>
      <p class="muted">${session.mode === 'normal'
        ? 'No quedan tarjetas pendientes en este bloque por ahora.'
        : 'Has repasado todas las tarjetas de esta selección.'}</p>
      <div class="btn-row" style="justify-content:center; margin-top:12px;">
        <button class="btn btn-primary" id="btn-empty-cram">⚡ Repaso libre (Cram)</button>
        <button class="btn btn-secondary" id="btn-empty-decks">Volver a Mazos</button>
      </div>
    `;
    $('btn-empty-cram').onclick = () => startStudy(session.deckId, 'cram');
    $('btn-empty-decks').onclick = () => switchTab('decks');
    renderTopbarMeta();
    return;
  }

  $('study-empty').classList.add('hidden');
  $('study-card').classList.remove('hidden');
  $('study-footer').classList.remove('hidden');

  const p = store.progress[card.id] || createInitialState();
  const stateMap = { new: 'Nueva', learning: 'Aprendiendo', review: 'Repaso', relearning: 'Reaprendiendo' };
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
    $('card-divider').classList.add('hidden');
    $('card-back').classList.add('hidden');
    $('trap-box').classList.add('hidden');
    $('btn-show-answer').classList.remove('hidden');
    $('rating-grid').classList.add('hidden');
  }

  renderTopbarMeta();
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
    recordReviewStats(store, wasNew, rating, now);
    saveStore(store);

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

  const labels = { new: 'Nueva', learning: 'Aprendiendo', review: 'Repaso', relearning: 'Reaprender' };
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

function openCardDialog(card = null) {
  populateDeckSelect($('edit-card-deck'), false);
  $('edit-card-id').value = card ? card.id : '';
  $('card-dialog-title').textContent = card ? 'Editar tarjeta' : 'Nueva tarjeta';
  $('edit-card-deck').value = card ? card.deckId : (session.deckId !== 'all' ? session.deckId : store.decks[0]?.id || '');
  $('edit-card-front').value = card ? card.front : '';
  $('edit-card-back').value = card ? card.back : '';
  $('edit-card-hint').value = card ? (card.hint || '') : '';
  $('edit-card-trap').value = card ? (card.trap || '') : '';
  $('btn-delete-card').classList.toggle('hidden', !card);
  $('edit-card-preview').innerHTML = renderRichText($('edit-card-back').value);
  $('card-dialog').showModal();
}

function renderSettingsView() {
  let sNew = 0, sLearn = 0, sRev = 0, sMaster = 0;
  for (const c of store.cards) {
    const p = store.progress[c.id];
    if (!p || p.state === 'new') sNew++;
    else if (p.state === 'learning' || p.state === 'relearning') sLearn++;
    else if (p.interval >= 14) sMaster++;
    else sRev++;
  }
  $('stats-grid').innerHTML = `
    <div class="stat-pill"><strong class="c-new">${sNew}</strong><span>Nuevas</span></div>
    <div class="stat-pill"><strong class="c-learn">${sLearn}</strong><span>Aprendiendo</span></div>
    <div class="stat-pill"><strong class="c-rev">${sRev}</strong><span>En repaso</span></div>
    <div class="stat-pill"><strong>${sMaster}</strong><span>Consolidadas (≥14d)</span></div>
  `;
  $('set-new-day').value = store.settings.newPerDay;
  $('set-rev-day').value = store.settings.reviewsPerDay;
}

function bindEvents() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  $('btn-study-all').addEventListener('click', () => startStudy('all', 'normal'));
  $('btn-cram-all').addEventListener('click', () => startStudy('all', 'cram'));
  $('btn-hard-all').addEventListener('click', () => startStudy('all', 'hard'));

  $('deck-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-study-deck]');
    if (btn) startStudy(btn.dataset.studyDeck, btn.dataset.mode || 'normal');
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
    const payload = {
      deckId: $('edit-card-deck').value,
      front: $('edit-card-front').value.trim(),
      back: $('edit-card-back').value.trim(),
      hint: $('edit-card-hint').value.trim() || undefined,
      trap: $('edit-card-trap').value.trim() || undefined
    };
    if (!payload.front || !payload.back) return;

    if (id) {
      const idx = store.cards.findIndex((c) => c.id === id);
      if (idx >= 0) store.cards[idx] = { ...store.cards[idx], ...payload };
      const qIdx = session.queue.findIndex((c) => c.id === id);
      if (qIdx >= 0) session.queue[qIdx] = { ...session.queue[qIdx], ...payload };
    } else {
      store.cards.unshift({ id: `user-${Date.now()}`, ...payload });
    }
    saveStore(store);
    $('card-dialog').close();
    renderCardsView();
    if ($('view-study').classList.contains('active')) renderStudyView();
    renderTopbarMeta();
  });

  $('btn-delete-card').addEventListener('click', () => {
    const id = $('edit-card-id').value;
    if (!id || !confirm('¿Eliminar esta tarjeta?')) return;
    store.cards = store.cards.filter((c) => c.id !== id);
    delete store.progress[id];
    session.queue = session.queue.filter((c) => c.id !== id);
    saveStore(store);
    $('card-dialog').close();
    renderCardsView();
    if ($('view-study').classList.contains('active')) renderStudyView();
    renderTopbarMeta();
  });

  $('btn-new-deck').addEventListener('click', () => $('deck-dialog').showModal());
  $('btn-close-deck-dialog').addEventListener('click', () => $('deck-dialog').close());
  $('deck-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('new-deck-name').value.trim();
    const desc = $('new-deck-desc').value.trim();
    if (!name) return;
    store.decks.push({ id: `deck-${Date.now()}`, name, desc });
    saveStore(store);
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

  $('settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    store.settings.newPerDay = Math.max(1, Number($('set-new-day').value) || 20);
    store.settings.reviewsPerDay = Math.max(10, Number($('set-rev-day').value) || 150);
    saveStore(store);
    renderTopbarMeta();
    alert('Límites guardados.');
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
      renderSettingsView();
      renderTopbarMeta();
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
    renderSettingsView();
    renderTopbarMeta();
  });

  document.addEventListener('keydown', (e) => {
    if (!$('view-study').classList.contains('active')) return;
    if (document.querySelector('dialog[open]')) return;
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
