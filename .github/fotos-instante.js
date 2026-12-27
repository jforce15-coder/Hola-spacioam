/* La foto instantánea (dic-2026): cada foto de marca de IMG (app/data.jsx) lleva su previa en FOTO_PREVIA y su copia rápida en
   assets/photos/rapidas (menos de 120 KB), y las pantallas la pintan con <Foto>, no con <img src={IMG.…}>: así nunca vuelve el
   hueco vacío ni las fotos de 300 KB. Uso: node .github/fotos-instante.js [carpeta] */
const fs = require('fs'), path = require('path');
const raiz = path.resolve(process.argv[2] || '.'), fallas = [];
const datos = fs.readFileSync(path.join(raiz, 'app/data.jsx'), 'utf8');
const img = (datos.match(/const IMG = \{([\s\S]*?)\n\};/) || [])[1] || '';
const previas = (datos.match(/const FOTO_PREVIA = \{([\s\S]*?)\n\};/) || [])[1] || '';
const fotos = [...img.matchAll(/assets\/photos\/([a-z-]+)\.jpeg/g)].map((m) => m[1]);
if (!fotos.length) fallas.push('no encuentro las fotos de IMG en app/data.jsx.');
for (const f of fotos) {
  if (!previas.includes('"' + f + '": "data:image/')) fallas.push(f + ' no tiene previa en FOTO_PREVIA: corre python3 tools/fotos-rapidas.py y pega su línea.');
  const p = path.join(raiz, 'assets/photos/rapidas', f + '-960.webp');
  if (!fs.existsSync(p)) fallas.push('falta ' + path.relative(raiz, p) + ': corre python3 tools/fotos-rapidas.py.');
  else if (fs.statSync(p).size > 120 * 1024) fallas.push(path.relative(raiz, p) + ' pesa más de 120 KB.');
}
for (const n of fs.readdirSync(path.join(raiz, 'app'))) if (n.endsWith('.jsx')) {
  const t = fs.readFileSync(path.join(raiz, 'app', n), 'utf8');
  if (/<img[^>]*src=\{(IMG\.|resPhoto\(|resListingPhoto\()/.test(t)) fallas.push('app/' + n + ' pinta una foto de marca con <img>: usa <Foto src={…} />.');
}
if (fallas.length) { console.error('Foto instantánea:\n- ' + fallas.join('\n- ')); process.exit(1); }
console.log('OK: ' + fotos.length + ' fotos de marca con su previa y su copia rápida.');
