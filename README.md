# Anki C2 — PWA para Cloudflare Pages e iPhone

Clon ligero de Anki con motor SM-2, soporte LaTeX (KaTeX) y código C++, precargado con **72 tarjetas** de **Computación II (UAM)** en 7 bloques monotarea.

## Subir a Cloudflare Pages (HTTPS automático)

1. **Opción rápida (Drag & Drop):** entra en Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**, arrastra esta carpeta `anki` y despliega.
2. **Opción GitHub:** sube la carpeta a un repositorio, conéctalo a Cloudflare Pages con *Build command* vacío y *Build output directory* `/` (o `anki`).

## Instalar en iPhone

1. Abre la URL `https://*.pages.dev` en **Safari**.
2. Pulsa **Compartir** → **Añadir a pantalla de inicio**.
3. Tras la primera apertura con conexión, `sw.js` cachea la app y KaTeX para funcionar offline. Usa **Ajustes → Exportar / Importar JSON** para mover progreso entre PC e iPhone.

## Probar en local

```powershell
npx --yes serve . -l 8080
```
O con Node puro:
```powershell
node -e "const h=require('http'),f=require('fs'),p=require('path'),m={'.html':'text/html;charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.png':'image/png'};h.createServer((q,s)=>{const u=q.url==='/'?'/index.html':q.url.split('?')[0],fp=p.join('.',u);f.readFile(fp,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':m[p.extname(fp)]||'application/octet-stream'});s.end(d)})}).listen(8080,()=>console.log('http://localhost:8080'))"
```
