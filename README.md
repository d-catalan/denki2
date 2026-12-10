# Anki C2 — PWA para GitHub Pages, iPhone y Google Drive

Clon ligero de Anki con motor SM-2, soporte LaTeX (KaTeX) y código C++, precargado con **72 tarjetas** de **Computación II (UAM)** en 7 bloques monotarea.

Funciona 100% offline usando `localStorage` como caché rápida y permite sincronizar progreso e importar mazos nuevos desde tu propio **Google Drive** mediante un puente privado en **Google Apps Script** (sin guardar ninguna contraseña ni URL en GitHub).

## 1. Desplegar en GitHub Pages (sin VPN en España)

1. Haz `git add`, `git commit` y `git push` a `main`.
2. En tu repositorio de GitHub ve a **Settings → Pages**.
3. En *Build and deployment*: **Source = Deploy from a branch**, **Branch = `main`**, carpeta **`/ (root)`** → **Save**.
4. Tu app quedará en `https://<tu-usuario>.github.io/<tu-repo>/` (HTTPS automático y sin bloqueos de `workers.dev`).

## 2. Sincronización e importación con Google Drive (0 secretos en el repo)

El archivo [`google-apps-script.js`](./google-apps-script.js) es solo una plantilla genérica. Tu URL y tu clave real **nunca** se suben a GitHub; se pegan dentro de la pestaña **Sincronizar** de la web y se guardan únicamente en el navegador de cada dispositivo (`anki_c2_drive_cfg_v1`).

1. Abre [script.google.com](https://script.google.com) con tu cuenta de Google y pulsa **Nuevo proyecto**.
2. Borra el contenido inicial de `Código.gs` y pega el contenido de [`google-apps-script.js`](./google-apps-script.js).
3. Cambia `SYNC_SECRET` por una clave larga aleatoria (mínimo 12 caracteres).
4. Pulsa **Implementar → Nueva implementación → Tipo: Aplicación web**:
   - **Ejecutar como:** Yo
   - **Quién tiene acceso:** Cualquier persona
   - Copia la URL que termina en `/exec`.
5. En la app (en PC y en iPhone), entra en **Sincronizar**, pega la URL `/exec` y tu clave, y pulsa **Guardar conexión** → **Probar conexión** → **Sincronizar ahora**.

El script creará automáticamente en tu Drive la carpeta `AnkiC2/` (con `anki-sync.json`) y la subcarpeta `AnkiC2/mazos/`.

## 3. Formato de mazos para subir a `AnkiC2/mazos/`

Sube cualquier archivo `.json` a la carpeta `AnkiC2/mazos/` de tu Google Drive y pulsa **Buscar mazos en Drive** en la pestaña **Sincronizar**.

Formato recomendado (un mazo):

```json
{
  "deck": {
    "id": "fisica-termo-1",
    "name": "Termodinámica — Bloque 1",
    "desc": "Primeros principios y potenciales"
  },
  "cards": [
    {
      "front": "Enuncia la identidad fundamental para $dU(S, V, N)$.",
      "back": "$$dU = T\\,dS - P\\,dV + \\mu\\,dN$$",
      "hint": "Variables naturales de la energía interna",
      "trap": "Ojo con el signo de $-P\\,dV$ en trabajo de expansión."
    }
  ]
}
```

También acepta un array directo `[{ "front": "...", "back": "..." }]` (toma el nombre del archivo `.json` como nombre del mazo) o un JSON exportado completo (`{ "decks": [...], "cards": [...] }`).

## 4. Instalar en iPhone

1. Abre la URL de **GitHub Pages** en **Safari**.
2. Pulsa **Compartir → Añadir a pantalla de inicio**.
3. Tras la primera apertura con conexión, `sw.js` cachea la app y KaTeX para estudiar offline en cualquier sitio.

## Probar en local

```powershell
npx --yes serve . -l 8080
```
O con Node puro:
```powershell
node -e "const h=require('http'),f=require('fs'),p=require('path'),m={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png'};h.createServer((q,s)=>{const u=q.url==='/'?'/index.html':q.url.split('?')[0],fp=p.join('.',u);f.readFile(fp,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':m[p.extname(fp)]||'application/octet-stream'});s.end(d)})}).listen(8080,()=>console.log('http://localhost:8080'))"
```
