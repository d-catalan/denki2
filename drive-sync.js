const DRIVE_CFG_KEY = 'anki_c2_drive_cfg_v1';

const DEFAULT_DRIVE_CFG = {
  url: '',
  secret: '',
  autoSync: true,
  lastSyncAt: null
};

export function loadDriveConfig() {
  try {
    const raw = localStorage.getItem(DRIVE_CFG_KEY);
    if (!raw) return { ...DEFAULT_DRIVE_CFG };
    const parsed = JSON.parse(raw);
    return {
      url: typeof parsed?.url === 'string' ? parsed.url.trim() : '',
      secret: typeof parsed?.secret === 'string' ? parsed.secret.trim() : '',
      autoSync: parsed?.autoSync !== false,
      lastSyncAt: typeof parsed?.lastSyncAt === 'number' ? parsed.lastSyncAt : null
    };
  } catch {
    return { ...DEFAULT_DRIVE_CFG };
  }
}

export function saveDriveConfig(partial) {
  const current = loadDriveConfig();
  const next = {
    ...current,
    ...partial
  };
  next.url = typeof next.url === 'string' ? next.url.trim() : '';
  next.secret = typeof next.secret === 'string' ? next.secret.trim() : '';
  next.autoSync = next.autoSync !== false;
  localStorage.setItem(DRIVE_CFG_KEY, JSON.stringify(next));
  return next;
}

export function clearDriveConfig() {
  localStorage.removeItem(DRIVE_CFG_KEY);
  return { ...DEFAULT_DRIVE_CFG };
}

export function isDriveConfigured(cfg = loadDriveConfig()) {
  const url = typeof cfg?.url === 'string' ? cfg.url.trim() : '';
  const secret = typeof cfg?.secret === 'string' ? cfg.secret.trim() : '';
  return /^https:\/\/.+/i.test(url) && secret.length >= 12;
}

export async function driveRequest(action, payload = {}, cfg = loadDriveConfig()) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('Sin conexión a internet.');
  }

  const url = typeof cfg?.url === 'string' ? cfg.url.trim() : '';
  const secret = typeof cfg?.secret === 'string' ? cfg.secret.trim() : '';
  if (!/^https:\/\/.+/i.test(url)) {
    throw new Error('Introduce una URL HTTPS válida de Google Apps Script.');
  }
  if (secret.length < 12) {
    throw new Error('La clave secreta debe tener al menos 12 caracteres.');
  }

  // Usar text/plain evita el preflight CORS OPTIONS que Google Apps Script rechaza.
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({
      secret,
      action,
      ...payload
    })
  });

  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Google devolvió HTML en lugar de JSON. Revisa que la Web App esté desplegada con acceso "Cualquier persona".');
  }

  if (!data || !data.ok) {
    throw new Error(data?.error || 'Error de sincronización con Google Drive.');
  }
  return data;
}

export function testDriveConnection(cfg = loadDriveConfig()) {
  return driveRequest('ping', {}, cfg);
}

export function pullRemoteStore(cfg = loadDriveConfig()) {
  return driveRequest('pull', {}, cfg);
}

export function pushRemoteStore(store, cfg = loadDriveConfig()) {
  return driveRequest('push', { data: store }, cfg);
}

export function listDriveDecks(cfg = loadDriveConfig()) {
  return driveRequest('listDecks', {}, cfg);
}

export function fetchDriveDeck(fileId, cfg = loadDriveConfig()) {
  return driveRequest('getDeck', { fileId }, cfg);
}
