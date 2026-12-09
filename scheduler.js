const MS_MIN = 60_000;
const MS_DAY = 86_400_000;
const DAY_CUTOFF_HOUR = 4;

export const DEFAULT_SETTINGS = {
  newPerDay: 20,
  reviewsPerDay: 150,
  learningSteps: [1, 10],
  relearningSteps: [10],
  graduatingInterval: 1,
  easyInterval: 4,
  startingEase: 2.5,
  minEase: 1.3,
  learnAheadMinutes: 20
};

export function getStudyDayKey(now = Date.now()) {
  const d = new Date(now - DAY_CUTOFF_HOUR * 3600_000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addStudyDays(now, days) {
  const base = new Date(now - DAY_CUTOFF_HOUR * 3600_000);
  base.setHours(DAY_CUTOFF_HOUR, 0, 0, 0);
  base.setDate(base.getDate() + Math.max(1, Math.round(days)));
  return base.getTime();
}

export function createInitialState() {
  return {
    state: 'new',
    step: 0,
    interval: 0,
    ease: DEFAULT_SETTINGS.startingEase,
    due: 0,
    reps: 0,
    lapses: 0,
    lastReview: null
  };
}

export function formatInterval(value, isMinutes = false) {
  if (isMinutes) {
    if (value < 1) return '<1m';
    if (value < 60) return `${Math.round(value)}m`;
    const hours = value / 60;
    return hours < 24 ? `${Math.round(hours)}h` : `${Math.round(hours / 24)}d`;
  }
  const days = Math.max(1, Math.round(value));
  if (days < 30) return `${days}d`;
  if (days < 365) return `${(days / 30).toFixed(1)}m`;
  return `${(days / 365).toFixed(1)}a`;
}

function getEffectiveState(cardState, settings) {
  return cardState ? { ...createInitialState(), ...cardState } : createInitialState();
}

export function rateCard(cardState, rating, now = Date.now(), rawSettings = {}) {
  const s = { ...DEFAULT_SETTINGS, ...rawSettings };
  const c = getEffectiveState(cardState, s);
  const next = { ...c, reps: c.reps + 1, lastReview: now };
  const steps = c.state === 'relearning' ? s.relearningSteps : s.learningSteps;

  if (c.state === 'new' || c.state === 'learning' || c.state === 'relearning') {
    const isRelearn = c.state === 'relearning';
    if (rating === 'again') {
      next.state = isRelearn ? 'relearning' : 'learning';
      next.step = 0;
      next.due = now + steps[0] * MS_MIN;
      return { card: next, label: formatInterval(steps[0], true) };
    }
    if (rating === 'hard') {
      const first = steps[0];
      const mins = steps.length > 1 && c.step === 0 ? Math.round((steps[0] + steps[1]) / 2) : steps[Math.min(c.step, steps.length - 1)];
      next.state = isRelearn ? 'relearning' : 'learning';
      next.step = c.step;
      next.due = now + Math.max(first, mins) * MS_MIN;
      return { card: next, label: formatInterval(Math.max(first, mins), true) };
    }
    if (rating === 'easy') {
      const ivl = isRelearn ? Math.max(1, c.interval) : s.easyInterval;
      next.state = 'review';
      next.step = 0;
      next.interval = ivl;
      next.due = addStudyDays(now, ivl);
      return { card: next, label: formatInterval(ivl, false) };
    }
    // rating === 'good'
    const nextStep = c.state === 'new' ? 1 : c.step + 1;
    if (nextStep < steps.length) {
      next.state = isRelearn ? 'relearning' : 'learning';
      next.step = nextStep;
      next.due = now + steps[nextStep] * MS_MIN;
      return { card: next, label: formatInterval(steps[nextStep], true) };
    }
    const gradIvl = isRelearn ? Math.max(1, Math.round(c.interval * 0.5)) : s.graduatingInterval;
    next.state = 'review';
    next.step = 0;
    next.interval = gradIvl;
    next.due = addStudyDays(now, gradIvl);
    return { card: next, label: formatInterval(gradIvl, false) };
  }

  // state === 'review'
  const baseIvl = Math.max(1, c.interval || 1);
  if (rating === 'again') {
    const newIvl = Math.max(1, Math.round(baseIvl * 0.5));
    next.state = 'relearning';
    next.step = 0;
    next.lapses = c.lapses + 1;
    next.ease = Math.max(s.minEase, Number((c.ease - 0.2).toFixed(2)));
    next.interval = newIvl;
    next.due = now + s.relearningSteps[0] * MS_MIN;
    return { card: next, label: formatInterval(s.relearningSteps[0], true) };
  }
  if (rating === 'hard') {
    const newIvl = Math.max(baseIvl + 1, Math.round(baseIvl * 1.2));
    next.ease = Math.max(s.minEase, Number((c.ease - 0.15).toFixed(2)));
    next.interval = newIvl;
    next.due = addStudyDays(now, newIvl);
    return { card: next, label: formatInterval(newIvl, false) };
  }
  if (rating === 'good') {
    const newIvl = Math.max(baseIvl + 1, Math.round(baseIvl * c.ease));
    next.interval = newIvl;
    next.due = addStudyDays(now, newIvl);
    return { card: next, label: formatInterval(newIvl, false) };
  }
  // easy
  const newIvl = Math.max(baseIvl + 2, Math.round(baseIvl * c.ease * 1.3));
  next.ease = Math.max(s.minEase, Number((c.ease + 0.15).toFixed(2)));
  next.interval = newIvl;
  next.due = addStudyDays(now, newIvl);
  return { card: next, label: formatInterval(newIvl, false) };
}

export function previewIntervals(cardState, now = Date.now(), settings = {}) {
  return {
    again: rateCard(cardState, 'again', now, settings).label,
    hard: rateCard(cardState, 'hard', now, settings).label,
    good: rateCard(cardState, 'good', now, settings).label,
    easy: rateCard(cardState, 'easy', now, settings).label
  };
}

export function getDeckCounts(cards, progressMap, now = Date.now(), dailyState = {}, rawSettings = {}) {
  const s = { ...DEFAULT_SETTINGS, ...rawSettings };
  const today = getStudyDayKey(now);
  const usedNew = dailyState.date === today ? dailyState.newDone || 0 : 0;
  const usedRev = dailyState.date === today ? dailyState.reviewsDone || 0 : 0;
  const learnHorizon = now + s.learnAheadMinutes * MS_MIN;

  let rawNew = 0;
  let learningCount = 0;
  let rawReview = 0;

  for (const card of cards) {
    const p = progressMap[card.id];
    if (!p || p.state === 'new') {
      rawNew += 1;
    } else if (p.state === 'learning' || p.state === 'relearning') {
      if (p.due <= learnHorizon) learningCount += 1;
    } else if (p.state === 'review' && p.due <= now) {
      rawReview += 1;
    }
  }

  const newCount = Math.min(rawNew, Math.max(0, s.newPerDay - usedNew));
  const reviewCount = Math.min(rawReview, Math.max(0, s.reviewsPerDay - usedRev));
  return { newCount, learningCount, reviewCount, totalDue: newCount + learningCount + reviewCount };
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildStudyQueue(cards, progressMap, now = Date.now(), dailyState = {}, rawSettings = {}, mode = 'normal') {
  if (mode === 'cram') return shuffle(cards);
  if (mode === 'hard') {
    return shuffle(cards.filter((c) => {
      const p = progressMap[c.id];
      return p && (p.lapses > 0 || p.state === 'relearning' || p.ease < 2.2);
    }));
  }

  const s = { ...DEFAULT_SETTINGS, ...rawSettings };
  const today = getStudyDayKey(now);
  const usedNew = dailyState.date === today ? dailyState.newDone || 0 : 0;
  const usedRev = dailyState.date === today ? dailyState.reviewsDone || 0 : 0;
  const newLimit = Math.max(0, s.newPerDay - usedNew);
  const revLimit = Math.max(0, s.reviewsPerDay - usedRev);
  const learnHorizon = now + s.learnAheadMinutes * MS_MIN;

  const learningDue = [];
  const learningAhead = [];
  const reviewsDue = [];
  const newCards = [];

  for (const card of cards) {
    const p = progressMap[card.id];
    if (!p || p.state === 'new') {
      newCards.push(card);
    } else if (p.state === 'learning' || p.state === 'relearning') {
      if (p.due <= now) learningDue.push(card);
      else if (p.due <= learnHorizon) learningAhead.push(card);
    } else if (p.state === 'review' && p.due <= now) {
      reviewsDue.push(card);
    }
  }

  learningDue.sort((a, b) => progressMap[a.id].due - progressMap[b.id].due);
  learningAhead.sort((a, b) => progressMap[a.id].due - progressMap[b.id].due);
  reviewsDue.sort((a, b) => progressMap[a.id].due - progressMap[b.id].due);

  const limitedReviews = reviewsDue.slice(0, revLimit);
  const limitedNew = newCards.slice(0, newLimit);
  const mixed = [];
  const maxLen = Math.max(limitedReviews.length, limitedNew.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < limitedReviews.length) mixed.push(limitedReviews[i]);
    if (i < limitedNew.length) mixed.push(limitedNew[i]);
  }

  return [...learningDue, ...mixed, ...learningAhead];
}
