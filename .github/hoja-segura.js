/* Lo que llega de afuera entra a las hojas de Hola como texto, nunca como fórmula (revisión de seguridad, 22-dic-2026).
   1) Nadie escribe filas con las funciones de Google directo: solo agregarFila_ y ponerFilas_ (Código.js).
   2) El registro del huésped, de punta a punta con datos inventados: se guarda igual, el teléfono con «+» se lee igual, y su
      correo sirve para la factura solo si llegó con la firma del enlace.   node .github/hoja-segura.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' → ' + JSON.stringify(a)));

/* 1 · la regla */
const malas = [];
fs.readdirSync(DIR).filter((f) => /\.js$/.test(f)).forEach((f) => fs.readFileSync(path.join(DIR, f), 'utf8').split('\n').forEach((l, i) => {
  if (/^function (agregarFila_|ponerFilas_)\(/.test(l)) return;
  if (/\.\s*appendRow\s*\(|\.\s*setValues\s*\(/.test(l) || /\.setValue\s*\((?!\s*celda_\()[^)]*\b(b|body|f|g|o|meta|form)[.\[]/.test(l) || /\.setFormula/.test(l)) malas.push(f + ':' + (i + 1) + ' ' + l.trim().slice(0, 90));
}));
ok(!malas.length, 'nadie escribe en la hoja directo. Usa agregarFila_(sh, fila) o ponerFilas_(rango, filas), y setValue(celda_(x)) para una celda' + malas.map((x) => '\n    ' + x).join(''));

/* 2 · el registro */
let hojas, formulas, correos, props;
const entra = (v) => { if (v && typeof v === 'object' && !(v instanceof Date)) formulas.push('objeto'); if (typeof v !== 'string') return v; if (v[0] === "'") return v.slice(1); if (/^\s*[=+@-]/.test(v)) formulas.push(v); return v; };
const hoja = (filas) => ({ filas, getLastRow: () => filas.length, getLastColumn: () => 20, setFrozenRows() {}, appendRow: (r) => filas.push(r.map(entra)), deleteRow: (n) => filas.splice(n - 1, 1),
  getRange: (f, c, nf, nc) => { const g = { setNumberFormat: () => g, setFontWeight: () => g, createTextFinder: (t) => ({ matchEntireCell() { return this; }, findNext: () => { const i = filas.findIndex((r, k) => k > 0 && String(r[0]) === t); return i < 0 ? null : { getRow: () => i + 1 }; } }),
    getValue: () => (filas[f - 1] || [])[c - 1], getValues: () => Array.from({ length: nf || 1 }, (_, i) => Array.from({ length: nc || 1 }, (_, j) => { const r = filas[f - 1 + i]; return r && r[c - 1 + j] !== undefined ? r[c - 1 + j] : ''; })),
    setValue: (v) => { filas[f - 1][c - 1] = entra(v); return g; }, setValues: (vs) => { vs.forEach((v, i) => { const r = filas[f - 1 + i] = filas[f - 1 + i] || []; v.forEach((x, j) => { r[c - 1 + j] = entra(x); }); }); return g; } }; return g; } });
const archivo = { getUrl: () => 'https://drive/x', getId: () => 'id-x' }, nada = { hasNext: () => false };
const carpeta = { getFoldersByName: () => nada, getFilesByName: () => nada, createFolder: () => carpeta, createFile: () => archivo, getUrl: () => 'https://drive/carpeta', getId: () => 'c' };
const ctx = { console: { log() {}, warn() {}, error: (m) => { correos.push('ERROR ' + m); } }, JSON, Math, String, Number, Object, Array, RegExp, Date, isFinite, isNaN, encodeURIComponent, decodeURIComponent, Logger: { log() {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => props }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) }, LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: (n) => hojas[n] || null, insertSheet: (n) => (hojas[n] = hoja([])) }) }, DriveApp: { getFolderById: () => carpeta },
  Utilities: { getUuid: () => 'x', formatDate: (d) => new Date(d).toISOString().slice(0, 10), base64Decode: () => [], newBlob: () => ({}), computeHmacSha256Signature: (m, k) => Array.from(crypto.createHmac('sha256', k).update(m).digest()) } };
vm.createContext(ctx);
fs.readdirSync(DIR).filter((f) => /^(Código|felcertificador|facturasfel)\.js$/.test(f)).forEach((f) => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx));
Object.assign(ctx, { CFG_: () => ({ SHEET_ID: 'x', DRIVE_FOLDER: 'y', RETENTION_MONTHS: 3 }), sendMail_: (to) => { correos.push(to); return true; }, buildRegistrationPdf_: () => ({}), contactsFor_: () => ({ emails: [], whatsapps: [] }),
  notifyStation_: () => ({ ok: true }), notifyWhatsApp_: () => ({ ok: true }), guestWelcomeContent_: () => ({}), esRobot_: () => false });
const reset = () => { hojas = {}; formulas = []; correos = []; props = { LINK_SECRET: 's' }; ['Reservas', 'Formularios', 'Huespedes', 'Documentos', 'Invitados', 'Streaming', 'Incidencias'].forEach((n) => { hojas[n] = hoja([ctx.SCHEMA_[n].slice()]); }); hojas.Reservas.filas.push(['HMX1', 'Casa']); };
const manda = (o, sig, ses) => ctx.submitForm_({ sig, reservation: Object.assign({ code: 'HMX1', propertyName: 'Casa Inventada', apartment: '1', checkin: '2026-12-21', checkout: '2026-12-24' }, o.meta), form: Object.assign({
  booker: { type: 'third', doc: { name: 'Ana Inventada', id: '1234 56789 0101', docImage: 'data:image/jpeg;base64,xx' }, phone: { code: '+502', number: '5555 0101' }, emergency: { code: '+34', number: '600 000 001' }, email: 'reserva@ejemplo.com' },
  guests: [{ name: 'Ana Inventada', id: 'AB-12', main: true, docImage: 'data:image/jpeg;base64,xx' }, { name: 'Luis Inventado', id: '0099' }], contact: { email: o.correo || 'ana@ejemplo.com', phone: { number: '5555 0102' } }, count: 2, acceptedRulesAt: 1 }, o.form) }, ses);
const F = () => hojas.Formularios.filas.slice(1), correo = () => ctx.correosDe_()('HMX1');
module.exports = { ctx, reset, manda, F, ver: () => hojas };
if (process.env.SOLO_CARGAR) return;

reset(); let r = manda({}); const c = ctx.SCHEMA_.Formularios, v = (k) => F()[0][c.indexOf(k)];
igual([r.ok, r.saveError, F().length, hojas.Huespedes.filas.length, hojas.Documentos.filas.length, v('status'), hojas.Reservas.filas[1][10]], [true, '', 1, 3, 3, 'completo', 'completo'], 'el registro se guarda completo, también sin firma');
igual([v('booker_phone'), v('booker_emergency'), v('contact_phone'), v('contact_emergency'), v('contact_email')], ['+502 5555 0101', '+34 600 000 001', '+502 5555 0102', '', 'ana@ejemplo.com'], 'el teléfono con «+» queda en la hoja igual que se escribió (lo leen Recepción y el Hub)');
r = ctx.getRegistrationScan_('HMX1').record; igual([r.contact.phone, r.booker.phone, r.guests.map((g) => g.name + g.id)], ['+502 5555 0102', '+502 5555 0101', ['Ana InventadaAB-12', 'Luis Inventado0099']], 'y el panel lo lee igual');
ok(!formulas.length && correos.join() === 'ana@ejemplo.com', 'sin fórmulas ni errores, y la bienvenida le llega al huésped');

const MAL = '=IMPORTXML("http://x")';
reset(); manda({ correo: '=x@ejemplo.com', meta: { apartment: MAL, propertyName: '+1' }, form: { completedBy: MAL, guests: [{ name: MAL, id: '-1+1', docImage: 'data:image/jpeg;base64,xx' }, { name: "'=1", id: '@x' }], booker: { type: MAL, doc: { name: MAL, id: MAL }, phone: { code: '=1', number: '+2' }, email: MAL } } });
ctx.appendGuestAccess_({ code: '=1', needsApproval: true, apartment: MAL, guests: [{ name: MAL, doc: '+1', id: '=2', date: '-3', time: '@4' }] }); ctx.streamingRequest_({ code: '=1', apartment: MAL, note: '\t=1' });
ctx.reportProblem_({ code: '=9ABC', device: MAL, note: '+1', stage: '-1' }); ctx.draftUpsert_('HMX1', { step: MAL, property_name: '=2', form_json: '{}' }); ctx.draftUpsert_('HMX1', { step: '=3' });
igual([formulas, hojas.Huespedes.filas[1][6], hojas.Huespedes.filas[2][6], hojas.Invitados.filas[1][3], hojas.Streaming.filas[1][5]], [[], MAL, "'=1", MAL, '\t=1'], 'registro, invitados, streaming, problemas y borradores: nada entra como fórmula y el texto no cambia');
hojas.Incidencias.filas.push(['', 'X', '', MAL, 'pendiente', '', '', '', MAL]); ctx.purgeAlerts_({ kind: 'incidents' }); igual(formulas, [], 'reescribir lo que ya estaba tampoco lo vuelve fórmula');

/* 3 · el correo de la factura */
const firma = ctx.linkSig_('HMX1');
reset(); manda({}); igual(correo(), { to: '', error: 'correo-por-confirmar', sugeridos: ['ana@ejemplo.com'] }, 'un registro sin firma solo sugiere su correo');
manda({}, 'mala'); manda({}, ctx.linkSig_('OTRA')); ok(!correo().to, 'con una firma mala o de otra reserva, igual');
manda({ correo: 'buena@ejemplo.com' }, firma); manda({ correo: 'otra@ejemplo.com' });
ok(correo().to === 'buena@ejemplo.com' && F().length === 1, 'un registro sin firma que llega después no reemplaza ni borra el correo del firmado');
manda({ correo: 'tercera@ejemplo.com' }, firma); igual([correo().to, correo().sugeridos.slice(0, 2)], ['', ['buena@ejemplo.com', 'tercera@ejemplo.com']], 'dos firmados distintos: lo confirma una persona');
reset(); manda({}, '', { email: 'x@ejemplo.com', apps: {} }); ok(!correo().to, 'la sesión de otra app no cuenta'); manda({}, '', { email: 'x@ejemplo.com', apps: { hola: 'equipo' } }); ok(correo().to === 'ana@ejemplo.com', 'la de Hola sí');
process.exit(fallo);
