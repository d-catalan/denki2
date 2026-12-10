/**
 * Puente privado de sincronización para Anki C2 (Google Apps Script).
 *
 * INSTRUCCIONES:
 * 1. Abre https://script.google.com y crea un proyecto nuevo.
 * 2. Pega este archivo completo en Code.gs.
 * 3. Cambia SYNC_SECRET por una clave larga aleatoria (mínimo 12 caracteres)
 *    o guarda la propiedad `ANKI_SYNC_SECRET` en Configuración del proyecto.
 * 4. Despliega como Aplicación web:
 *    - Ejecutar como: Yo
 *    - Quién tiene acceso: Cualquier persona
 * 5. Nunca subas tu URL /exec ni tu clave secreta real a GitHub.
 */

const SYNC_SECRET = 'CAMBIA_ESTO_POR_UNA_CLAVE_LARGA_Y_ALEATORIA';
const ROOT_FOLDER_NAME = 'AnkiC2';
const DECKS_SUBFOLDER_NAME = 'mazos';
const SYNC_FILE_NAME = 'anki-sync.json';
const MAX_PAYLOAD_BYTES = 2 * 1024 * 1024;

function getExpectedSecret_() {
  const fromProp = PropertiesService.getScriptProperties().getProperty('ANKI_SYNC_SECRET');
  const candidate = String(fromProp || SYNC_SECRET || '').trim();
  if (!candidate || candidate.length < 12 || candidate === 'CAMBIA_ESTO_POR_UNA_CLAVE_LARGA_Y_ALEATORIA') {
    return null;
  }
  return candidate;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  while (it.hasNext()) {
    const folder = it.next();
    if (!folder.isTrashed()) return folder;
  }
  return parent.createFolder(name);
}

function getWorkspaceFolders_() {
  const root = getOrCreateFolder_(DriveApp.getRootFolder(), ROOT_FOLDER_NAME);
  const decks = getOrCreateFolder_(root, DECKS_SUBFOLDER_NAME);
  return { root, decks };
}

function findSyncFile_(root) {
  const it = root.getFilesByName(SYNC_FILE_NAME);
  while (it.hasNext()) {
    const file = it.next();
    if (!file.isTrashed()) return file;
  }
  return null;
}

function doGet() {
  return jsonResponse_({ ok: true, service: 'anki-c2-sync' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'Petición vacía.' });
    }

    const body = JSON.parse(e.postData.contents);
    const expectedSecret = getExpectedSecret_();
    if (!expectedSecret) {
      return jsonResponse_({ ok: false, error: 'Configura SYNC_SECRET (mínimo 12 caracteres) en Google Apps Script.' });
    }
    if (!body || typeof body.secret !== 'string' || body.secret !== expectedSecret) {
      return jsonResponse_({ ok: false, error: 'Clave secreta incorrecta.' });
    }

    const action = body.action;
    const { root, decks } = getWorkspaceFolders_();

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        folder: ROOT_FOLDER_NAME,
        decksFolder: DECKS_SUBFOLDER_NAME
      });
    }

    if (action === 'pull') {
      const file = findSyncFile_(root);
      if (!file) {
        return jsonResponse_({ ok: true, exists: false, data: null });
      }
      const raw = file.getBlob().getDataAsString('UTF-8');
      const data = JSON.parse(raw);
      return jsonResponse_({
        ok: true,
        exists: true,
        data,
        updatedAt: file.getLastUpdated().getTime()
      });
    }

    if (action === 'push') {
      const data = body.data;
      if (!data || !Array.isArray(data.decks) || !Array.isArray(data.cards)) {
        return jsonResponse_({ ok: false, error: 'Payload de sincronización inválido.' });
      }
      const json = JSON.stringify(data);
      const byteLength = Utilities.newBlob(json, 'application/json', SYNC_FILE_NAME).getBytes().length;
      if (byteLength > MAX_PAYLOAD_BYTES) {
        return jsonResponse_({ ok: false, error: 'El respaldo supera el límite de 2 MB.' });
      }

      const lock = LockService.getScriptLock();
      if (!lock.tryLock(15000)) {
        return jsonResponse_({ ok: false, error: 'Otro dispositivo está sincronizando ahora. Reintenta en unos segundos.' });
      }
      try {
        const existing = findSyncFile_(root);
        if (existing) {
          existing.setContent(json);
        } else {
          root.createFile(SYNC_FILE_NAME, json, 'application/json');
        }
        return jsonResponse_({ ok: true, updatedAt: Date.now() });
      } finally {
        lock.releaseLock();
      }
    }

    if (action === 'listDecks') {
      const files = [];
      const it = decks.getFiles();
      while (it.hasNext()) {
        const file = it.next();
        if (file.isTrashed()) continue;
        const name = file.getName();
        if (!/\.json$/i.test(name)) continue;
        files.push({
          id: file.getId(),
          name,
          size: file.getSize(),
          updatedAt: file.getLastUpdated().getTime()
        });
      }
      files.sort((a, b) => b.updatedAt - a.updatedAt);
      return jsonResponse_({ ok: true, files });
    }

    if (action === 'getDeck') {
      if (!body.fileId || typeof body.fileId !== 'string') {
        return jsonResponse_({ ok: false, error: 'Falta el fileId del mazo.' });
      }
      const file = DriveApp.getFileById(body.fileId);
      if (!file || file.isTrashed()) {
        return jsonResponse_({ ok: false, error: 'Archivo no encontrado.' });
      }
      const decksId = decks.getId();
      const parents = file.getParents();
      let insideDecks = false;
      while (parents.hasNext()) {
        if (parents.next().getId() === decksId) {
          insideDecks = true;
          break;
        }
      }
      if (!insideDecks) {
        return jsonResponse_({ ok: false, error: 'Acceso denegado: el archivo no pertenece a AnkiC2/mazos.' });
      }
      if (file.getSize() > MAX_PAYLOAD_BYTES) {
        return jsonResponse_({ ok: false, error: 'El mazo supera el límite de 2 MB.' });
      }
      const raw = file.getBlob().getDataAsString('UTF-8');
      const data = JSON.parse(raw);
      return jsonResponse_({
        ok: true,
        name: file.getName(),
        data
      });
    }

    return jsonResponse_({ ok: false, error: `Acción no soportada: ${String(action)}` });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: String(err && err.message ? err.message : err)
    });
  }
}
