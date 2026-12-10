# Denki — Flashcards SM-2 offline con LaTeX, código y Google Drive privado

Aplicación web progresiva (PWA) ligera tipo Anki con motor de repetición espaciada **SM-2**, soporte completo de **LaTeX** (KaTeX) y bloques de **código**, diseñada para estudiar desde PC o iPhone **100% offline** y sincronizar opcionalmente con **tu propio Google Drive**.

## Privacidad y arquitectura (por qué cada persona usa su propia nube)

- **Cero servidores centrales y cero secretos en GitHub:** cada persona guarda sus tarjetas y progreso en el `localStorage` de su propio dispositivo.
- Si activas la sincronización con Google Drive, creas tu propio puente privado en **Google Apps Script** dentro de tu cuenta de Google. Ni el autor del repositorio ni otros usuarios tienen acceso a tus tarjetas, tu clave o tu Drive.
- Al abrir la app por primera vez verás un **Mazo de prueba** con 3 tarjetas de ejemplo (Markdown, LaTeX y código) que puedes borrar en cualquier momento desde **⚙ → Eliminar mazo**.

---

## 1. Cómo usarla en 30 segundos (sin instalar nada ni programar)

1. Abre la web publicada en **[https://d-catalan.github.io/denki2/](https://d-catalan.github.io/denki2/)** (o haz *Fork* de este repositorio y activa **Settings → Pages → Branch `main` / `/ (root)`** si prefieres alojar tu propia copia).
2. **En iPhone:** abre la URL en **Safari** → pulsa **Compartir → Añadir a pantalla de inicio**. Tras la primera carga, la app y KaTeX quedan cacheados para funcionar sin internet.
3. Si solo vas a estudiar en un dispositivo, **ya has terminado**: crea mazos con **Crear mazo**, añade tarjetas con **Añadir** o importa un `.json` con **Importar archivo**.

---

## 2. Conectar sincronización e importación con tu Google Drive (opcional, ~3 minutos)

Si quieres estudiar en PC e iPhone sincronizados y subir mazos nuevos directamente a una carpeta de tu Drive:

1. Entra en [script.google.com](https://script.google.com) con tu cuenta de Google y pulsa **Nuevo proyecto**.
2. Borra el código que aparece por defecto en `Código.gs`, copia todo el contenido de [`google-apps-script.js`](./google-apps-script.js) y pégalo ahí.
3. En la parte superior del código, cambia:
   ```js
   const SYNC_SECRET = 'CAMBIA_ESTO_POR_UNA_CLAVE_LARGA_Y_ALEATORIA';
   ```
   por una clave inventada por ti de **al menos 12 caracteres** (por ejemplo `mi-clave-denki-2026-x9K`). **Nunca uses tu contraseña real de Google.** Guarda con `Ctrl+S`.
4. Pulsa **Implementar → Nueva implementación → Seleccionar tipo: Aplicación web**:
   - **Ejecutar como:** `Yo`
   - **Quién tiene acceso:** `Cualquier persona` *(el acceso real queda protegido por tu `SYNC_SECRET`)*
5. Pulsa **Implementar** y acepta los permisos de Google Drive:
   - Como es un script tuyo privado, Google mostrará *"Google no ha verificado esta aplicación"*. Pulsa **Configuración avanzada (Advanced) → Ir a... (unsafe) → Permitir / Continue**.
6. Copia la **URL de la aplicación web** (la que termina en `/exec`).
7. En Denki (tanto en PC como en tu iPhone), ve a la pestaña **Sincronizar**:
   - Pega la **URL `/exec`** y tu **Clave secreta**.
   - Pulsa **Guardar conexión** → **Probar conexión** → **Sincronizar ahora**.

Al conectar por primera vez, el script creará automáticamente en tu Google Drive:
- `AnkiC2/anki-sync.json`: archivo donde se fusiona tu progreso entre dispositivos.
- `AnkiC2/mazos/`: carpeta donde puedes soltar archivos `.json` de nuevos mazos para importarlos desde el móvil con el botón **Buscar mazos en Drive**.

---

## 3. Plantilla de prompt para crear tarjetas con IA (ChatGPT, Gemini, Claude)

Copia este prompt, rellena el **TEMA / APUNTES** al final y pega el JSON que te devuelva la IA en un archivo `.json`:

````text
Actúa como un profesor universitario exigente diseñando tarjetas de repetición espaciada (estilo Anki) de alta calidad.

A partir del temario o apuntes que te paso al final, genera un mazo en formato JSON ESTRICTAMENTE VÁLIDO siguiendo exactamente este esquema:

{
  "deck": {
    "id": "slug-corto-sin-espacios",
    "name": "Nombre claro del mazo",
    "desc": "Descripción breve en 1 línea"
  },
  "cards": [
    {
      "front": "Pregunta concreta que exija recordar o razonar un concepto",
      "back": "Respuesta clara, estructurada con Markdown breve, fórmulas LaTeX o código",
      "hint": "Pista corta opcional (o cadena vacía)",
      "trap": "Error típico de examen, caso límite o perturbación del problema (o cadena vacía)"
    }
  ]
}

Reglas obligatorias:
1. Devuelve ÚNICAMENTE el JSON puro (sin texto antes ni después, sin comentarios).
2. Prioriza comprensión real y primeros principios (por qué funciona algo, hipótesis, condiciones de validez, casos límite) frente a definiciones memorísticas vacías.
3. Tarjetas atómicas: una idea clave por tarjeta. Si una respuesta es larga, usa viñetas cortas.
4. Usa `$...$` para LaTeX en línea, `$$...$$` para ecuaciones centradas y bloques ```lenguaje ... ``` para código.
5. CRÍTICO EN JSON: escapa TODAS las barras invertidas de LaTeX duplicándolas (`\\frac`, `\\alpha`, `\\int`, `\\,`, `\\begin{cases}`) y usa `\\n` para saltos de línea dentro de strings, para que `JSON.parse()` no falle.
6. Genera entre 12 y 20 tarjetas cubriendo lo esencial y los errores típicos de examen en `trap`.

TEMA / APUNTES A CONVERTIR:
[PEGA AQUÍ TUS APUNTES, PDF O TEMA]
````

### Cómo cargar el mazo generado
1. Guarda la respuesta de la IA en un archivo, por ejemplo `termodinamica-tema1.json`.
2. **Con Google Drive:** súbelo a tu carpeta `AnkiC2/mazos/` en Drive → en Denki entra en **Sincronizar → Buscar mazos en Drive → Importar**.
3. **En local (sin Drive):** pulsa **Importar archivo** en la pantalla principal y selecciona el `.json`.

---

## 4. Formatos JSON soportados al importar

Además del formato recomendado `{ "deck": { ... }, "cards": [ ... ] }`, Denki acepta:
- **Respaldo o colección de varios mazos:** `{ "decks": [ ... ], "cards": [ ... ] }`.
- **Array simple de tarjetas:** `[ { "front": "...", "back": "...", "hint": "...", "trap": "..." } ]` (usa el nombre del archivo `.json` como nombre del mazo).

Si vuelves a importar un mazo con el mismo `id` (o mismas tarjetas), actualiza sin duplicar.

---

## 5. Probar en local (desarrollo)

```powershell
npx --yes serve . -l 8080
```

O con Node puro:

```powershell
node -e "const h=require('http'),f=require('fs'),p=require('path'),m={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png'};h.createServer((q,s)=>{const u=q.url==='/'?'/index.html':q.url.split('?')[0],fp=p.join('.',u);f.readFile(fp,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':m[p.extname(fp)]||'application/octet-stream'});s.end(d)})}).listen(8080,()=>console.log('http://localhost:8080'))"
```
