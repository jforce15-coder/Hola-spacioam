/* Prueba con dobles de la ficha de la propiedad para el huésped (seguridad, 28-nov-2026): listPropertyInfo y readDocument
   pasando por route_ de Código.js y la sesión de sesion.js, sin Sheets ni red. Los datos son de mentira.
   1. listPropertyInfo sin sesión: sin código → info vacía; código que no existe → vacía.
   2. Reserva fuera de la ventana (o cancelada) → solo los datos que no abren nada (PROP_PUBLICOS_) de SU propiedad.
   3. Dentro de la ventana (1 día antes del check-in a 1 día después del check-out, hora de Guatemala) → la ficha
      completa de SU propiedad y el manual solo con sus temas; nunca la ficha de otra propiedad.
   4. Con sesión o con la llave del robot → todas las fichas, como antes (el panel).
   5. readDocument sin sesión exige un código de reserva que exista y tiene tope por código y hora; con sesión pasa.
   6. Ningún código de acceso escrito a mano en lo que se publica (app/, build/, páginas, apps-script/) ni un WiFi
      con contraseña en app/ o build/: van en la hoja (Propiedades) y al huésped le llegan por la plataforma.
   7. La app del huésped pide la ficha con el código de su reserva y reemplaza lo guardado (no lo mezcla).
   node .github/ficha-propiedad.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
const RAIZ = path.join(DIR, '..');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const LLAVE = 'llave-del-robot-de-prueba';

function hojaFalsa(filas) {
  const sh = { filas,
    getLastRow: () => sh.filas.length,
    getRange(r, c, nr, nc) {
      nr = nr || 1; nc = nc || 1;
      return { getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => ((sh.filas[r + i - 1] || [])[c + j - 1]) ?? '')) };
    } };
  return sh;
}
const ymd = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const hoyGT = ymd(new Date());
const mas = (n) => { const [y, m, d] = hoyGT.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };

/* Fichas de mentira: A (con WiFi y manual), B (otra propiedad que nunca debe salir). */
const FICHA_A = { address: 'Calle Falsa 1', maps: 'https://maps.example/a', waze: 'https://waze.example/a', photoUrl: 'https://img.example/a.jpg',
  propType: 'apartamento', hasParking: 'yes', parkOption: 'propio', parkOwnership: 'propio', parkLink: '', amenities: ['piscina'], tip: 'Nota general',
  wifiNet: 'RED-PRUEBA-A', wifiPass: 'CLAVE-PRUEBA-A', lock: 'CERRADURA-PRUEBA-A', parkNumber: '00', arrival: 'Pasos de llegada A', std: { es: { arrivalSteps: ['paso'] } } };
const FICHA_B = { address: 'Calle Falsa 2', wifiNet: 'RED-PRUEBA-B', wifiPass: 'CLAVE-PRUEBA-B', lock: 'CERRADURA-PRUEBA-B' };
const MANUAL = { items: [{ id: 'm1', title: 'Tema de A' }, { id: 'm2', title: 'Tema de B' }, { id: 'm3', title: 'Tema de nadie' }],
  assign: { m1: ['Propiedad A'], m2: ['Propiedad B'] } };

function caja(o) {
  o = o || {};
  const cache = {}, props = { SESION_EXIGIR: o.exigir ? '1' : null, ANTHROPIC_API_KEY: null }, ia = [];
  const cab = 16;   // columnas de Reservas que lee findInReservasSheet_ (SCHEMA_.Reservas)
  const fila = (code, prop, ci, co, status) => { const f = Array(cab).fill(''); f[0] = code; f[1] = prop; f[2] = prop; f[3] = ci; f[4] = co; f[15] = status || 'accepted'; return f; };
  const hojas = {
    Reservas: hojaFalsa([Array(cab).fill('h'),
      fila('HMDENTRO01', 'Propiedad A', mas(1), mas(4)),
      fila('HMANTES002', 'Propiedad A', mas(2), mas(5)),
      fila('HMDESPUES3', 'Propiedad A', mas(-6), mas(-2)),
      fila('HMULTIMO04', 'Propiedad A', mas(-5), mas(-1)),
      fila('HMCANCEL05', 'Propiedad A', mas(0), mas(3), 'cancelled'),
      fila('HMSINFIC06', 'Propiedad Z', mas(0), mas(3))]),
    PropiedadesInfo: hojaFalsa([['updated_at', 'property_name', 'info_json'],
      ['x', 'Propiedad A', JSON.stringify(FICHA_A)], ['x', 'Propiedad B', JSON.stringify(FICHA_B)], ['x', '__manual__', JSON.stringify(MANUAL)]])
  };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, Error, Buffer, isNaN, isFinite, parseInt,
    encodeURIComponent, decodeURIComponent,
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
    LockService: { getUserLock: () => ({ hasLock: () => false, tryLock: () => true, waitLock() {}, releaseLock() {} }),
                   getScriptLock: () => ({ hasLock: () => false, tryLock: () => true, waitLock() {}, releaseLock() {} }) },
    ContentService: { createTextOutput: s => ({ getContent: () => s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    Utilities: { DigestAlgorithm: { MD5: 'md5', SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, sleep() {},
      computeDigest: (alg, t) => Array.from(crypto.createHash(alg).update(String(t)).digest()).map(b => (b > 127 ? b - 256 : b)),
      base64EncodeWebSafe: b => Buffer.from(b.map(x => x & 255)).toString('base64url'),
      formatDate: (d, tz, f) => (f === 'yyyy-MM-dd' && tz === 'America/Guatemala' ? ymd(new Date(d)) : new Date(d).toISOString()) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: n => hojas[n] || null }) },
    UrlFetchApp: { fetch() { ia.push(1); throw new Error('la prueba no sale a internet'); } }
  };
  vm.createContext(ctx);
  ['Código.js', 'sesion.js', 'cupo.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx, { filename: f }));
  vm.runInContext("SES_ROBOT_HASH_ = '" + crypto.createHash('sha256').update(LLAVE).digest('hex') + "';", ctx);
  ctx.sesionDe_ = b => (b && b.session === 'firmada' ? { email: 'equipo@ejemplo.com', nombre: 'Equipo' } : null);
  const api = body => JSON.parse(ctx.route_({ postData: { contents: JSON.stringify(body) } }, 'POST').getContent());
  return { ctx, cache, props, api };
}
const llaves = (o) => Object.keys(o || {}).sort().join(',');
const sinSecretos = (txt) => !/RED-PRUEBA|CLAVE-PRUEBA|CERRADURA-PRUEBA|Pasos de llegada/.test(txt);

/* ── 1 ── sin código / código que no existe */
for (const exigir of [false, true]) {
  const c = caja({ exigir }), q = exigir ? ' (SESION_EXIGIR encendido)' : '';
  const a = c.api({ action: 'listPropertyInfo' });
  ok(a.ok && llaves(a.info) === '', 'sin código: info vacía' + q);
  const b = c.api({ action: 'listPropertyInfo', code: 'HMNOEXISTE9' });
  ok(b.ok && llaves(b.info) === '', 'código que no existe: info vacía' + q);
  const e = c.api({ action: 'listPropertyInfo', code: '' });
  ok(e.ok && llaves(e.info) === '', 'código vacío: info vacía (no calza con filas en blanco)' + q);
}

/* ── 2 ── fuera de la ventana o cancelada: solo lo que no abre nada */
{ const c = caja({ exigir: true }), PUB = vm.runInContext('PROP_PUBLICOS_', c.ctx).slice().sort().join(',');
  for (const [code, que] of [['HMANTES002', '2 días antes del check-in'], ['HMDESPUES3', '2 días después del check-out'], ['HMCANCEL05', 'reserva cancelada']]) {
    const r = c.api({ action: 'listPropertyInfo', code });
    const a = (r.info || {})['Propiedad A'] || {};
    ok(r.ok && r.nivel === 'basica', que + ': nivel básico');
    ok(llaves(a) === PUB, que + ': solo campos sin secretos (' + llaves(a) + ')');
    ok(!r.info['Propiedad B'] && sinSecretos(JSON.stringify(r)), que + ': sin WiFi, cerradura, llegada ni otra propiedad');
    ok(!(r.info.__manual__ || {}).items || r.info.__manual__.items.length === 0, que + ': sin temas del manual');
  }
  const z = c.api({ action: 'listPropertyInfo', code: 'HMSINFIC06' });
  ok(z.ok && llaves(z.info) === '', 'reserva de una propiedad sin ficha: info vacía');
}

/* ── 3 ── dentro de la ventana: la ficha completa de SU propiedad y su parte del manual */
{ const c = caja({ exigir: true });
  for (const [code, que] of [['HMDENTRO01', '1 día antes del check-in'], ['HMULTIMO04', '1 día después del check-out'], ['hm-dentro-01', 'código escrito con minúsculas y guion']]) {
    const r = c.api({ action: 'listPropertyInfo', code });
    ok(r.ok && r.nivel === 'completa', que + ': nivel completo');
    ok(llaves(r.info) === 'Propiedad A,__manual__', que + ': solo su propiedad y el manual');
    ok(JSON.stringify(r.info['Propiedad A']) === JSON.stringify(FICHA_A), que + ': su ficha completa');
    const m = r.info.__manual__ || {};
    ok((m.items || []).map(x => x.id).join() === 'm1' && llaves(m.assign) === 'm1' && m.configured === true, que + ': el manual solo con su tema');
    ok(!/PRUEBA-B|Tema de B/.test(JSON.stringify(r)), que + ': nada de la otra propiedad');
  }
  // fronteras exactas con la función pura
  const r0 = { code: 'X', propertyName: 'Propiedad A', checkin: '2026-12-10', checkout: '2026-12-12', status: 'accepted' };
  const all = { 'Propiedad A': FICHA_A, __manual__: MANUAL };
  const nivel = (hoy) => c.ctx.propFichaHuesped_(all, r0, hoy).nivel;
  ok(nivel('2026-12-08') === 'basica' && nivel('2026-12-09') === 'completa' && nivel('2026-12-13') === 'completa' && nivel('2026-12-14') === 'basica',
    'ventana: del día antes del check-in al día después del check-out');
  ok(c.ctx.ymdMas_('2026-12-31', 1) === '2027-01-01' && c.ctx.ymdMas_('2026-03-01', -1) === '2026-02-28', 'fechas: cambio de mes y de año');
}

/* ── 4 ── con sesión o robot: todas (el panel) */
{ const c = caja({ exigir: true });
  const s = c.api({ action: 'listPropertyInfo', session: 'firmada' });
  ok(s.ok && llaves(s.info) === 'Propiedad A,Propiedad B,__manual__', 'con sesión: todas las fichas (panel)');
  const r = c.api({ action: 'listPropertyInfo', robot: LLAVE });
  ok(r.ok && llaves(r.info) === 'Propiedad A,Propiedad B,__manual__', 'con la llave del robot: todas las fichas');
  const f = c.api({ action: 'listPropertyInfo', session: 'inventada' });
  ok(f.ok && llaves(f.info) === '', 'sesión falsa sin código: info vacía');
  ok(c.ctx.propInfoFor_('propiedad a ').wifiNet === 'RED-PRUEBA-A' && llaves(c.ctx.propInfoFor_('__manual__')) === '', 'propInfoFor_ (correo de bienvenida) sigue encontrando la ficha y nunca devuelve __manual__');
}

/* ── 5 ── readDocument: código válido o sesión, con tope */
{ const c = caja({ exigir: true }), img = { media_type: 'image/jpeg', data: 'AAAA', prompt: 'x' };
  const a = c.api({ action: 'readDocument', ...img });
  ok(!a.ok && a.error === 'code-required', 'readDocument sin código: no lee');
  const b = c.api({ action: 'readDocument', ...img, code: 'HMNOEXISTE9' });
  ok(!b.ok && b.error === 'code-invalid', 'readDocument con código que no existe: no lee');
  const d = c.api({ action: 'readDocument', ...img, code: 'HMDENTRO01' });
  ok(!d.ok && d.error === 'no-anthropic-key', 'readDocument con código válido: pasa al lector');
  const tope = vm.runInContext('READ_DOC_TOPE_', c.ctx);
  let ultimo = null; for (let i = 1; i < tope; i++) ultimo = c.api({ action: 'readDocument', ...img, code: 'HMDENTRO01' });
  ok(ultimo && ultimo.error === 'no-anthropic-key', 'readDocument: ' + tope + ' lecturas por código y hora pasan');
  const e = c.api({ action: 'readDocument', ...img, code: 'HMDENTRO01' });
  ok(!e.ok && e.error === 'rate-limit', 'readDocument: la siguiente en la misma hora se frena');
  const s = c.api({ action: 'readDocument', ...img, session: 'firmada' });
  ok(!s.ok && s.error === 'no-anthropic-key', 'readDocument con sesión: pasa sin código ni tope');
}

/* ── 6 ── ningún código de acceso ni WiFi escrito a mano en lo publicado */
{ const CODIGO = /(c[óo]digo|code|clave|pin|contrase[ñn]a|password)(\s+(de\s+)?(ingreso|acceso|entrada|puerta|edificio|access|entry|door))?\s*:?\s+[0-9][0-9#*]{2,}/i;
  const WIFI = /wifiPass["']?\s*:\s*["'][^"'\s]{3,}["']/;
  const archivos = [];
  const mirar = (d) => { for (const n of fs.readdirSync(path.join(RAIZ, d))) { const p = path.join(d, n); if (fs.statSync(path.join(RAIZ, p)).isDirectory()) mirar(p); else if (/\.(js|jsx|html|json)$/.test(n)) archivos.push(p); } };
  ['app', 'build', 'apps-script'].forEach(d => { if (fs.existsSync(path.join(RAIZ, d))) mirar(d); });
  fs.readdirSync(RAIZ).filter(n => /\.(html|js)$/.test(n)).forEach(n => archivos.push(n));
  const malos = [];
  for (const f of archivos) {
    const L = fs.readFileSync(path.join(RAIZ, f), 'utf8').split('\n');
    L.forEach((l, i) => { if (CODIGO.test(l) || (/^(app|build)\//.test(f) && WIFI.test(l))) malos.push(f + ':' + (i + 1)); });
  }
  ok(!malos.length, 'ningún código de acceso ni WiFi escrito a mano en lo publicado' + (malos.length ? ' — quítalo y deja «el código de ingreso del edificio te llega por la plataforma»; el dato va en Propiedades del panel: ' + malos.slice(0, 8).join(', ') : ''));
}

/* ── 7 ── la app del huésped pide la ficha con su código y reemplaza la copia */
{ const app = fs.readFileSync(path.join(RAIZ, 'app', 'app.jsx'), 'utf8'), data = fs.readFileSync(path.join(RAIZ, 'app', 'data.jsx'), 'utf8');
  ok(/Backend\.listPropertyInfo\(resCode\)/.test(app) && !/Backend\.listPropertyInfo\(\)/.test(app), 'app.jsx pide la ficha solo con el código de la reserva');
  ok(/huesped \? \{\} :/.test(app), 'app.jsx en modo huésped reemplaza la copia guardada (no la mezcla)');
  ok(/call\("listPropertyInfo", code \? \{ code \} : \{\}\)/.test(data), 'data.jsx manda el código a listPropertyInfo');
  ok(/call\("readDocument", \{[^}]*code:/.test(fs.readFileSync(path.join(RAIZ, 'app', 'primitives.jsx'), 'utf8')), 'primitives.jsx manda el código a readDocument');
}

process.exit(fallo);
