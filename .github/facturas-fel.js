/* Prueba de las facturas automáticas (apps-script/facturasfel.js) con dobles: sin Google, sin internet y sin Digifact.
   Todo es inventado (los NIT son secuencias como 1234567 con su verificador). Revisa los casos reales, los tres modos y,
   sobre todo, que una factura no pueda salir dos veces.   node .github/facturas-fel.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const igual = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + (JSON.stringify(a) === JSON.stringify(b) ? '' : ' → ' + JSON.stringify(a)));

const errores = [];
let AHORA = 0, props = {}, cache = {}, hojas = {}, correos = [], archivos = [], pedidos = [], dig = {}, robotOk = false;
const p2 = (n) => String(n).padStart(2, '0');
const fmt = (d, tz, f) => { const g = new Date(new Date(d).getTime() - (tz === 'UTC' ? 0 : 6 * 36e5)); return f.replace(/'T'/, '\u0001').replace('yyyy', g.getUTCFullYear()).replace('MM', p2(g.getUTCMonth() + 1)).replace('dd', p2(g.getUTCDate())).replace('HH', p2(g.getUTCHours())).replace('mm', p2(g.getUTCMinutes())).replace('ss', p2(g.getUTCSeconds())).replace('\u0001', 'T'); };
let formulas = []; const entra = (v) => { if (typeof v !== 'string') return v; if (v[0] === "'") return v.slice(1); if (/^\s*[=+@-]/.test(v) && v !== '') formulas.push(v); return v; };
function hoja(filas) {
  return { filas, getLastRow: () => filas.length, setFrozenRows() {}, appendRow: (r) => filas.push(r.map(entra)),
    getRange: (f, c, nf, nc) => ({ setNumberFormat() { return this; },
      getValues: () => Array.from({ length: nf || 1 }, (_, i) => Array.from({ length: nc || 1 }, (_, j) => { const r = filas[f - 1 + i]; return r && r[c - 1 + j] !== undefined ? r[c - 1 + j] : ''; })),
      setValue: (v) => { filas[f - 1][c - 1] = entra(v); },
      setValues: (vs) => vs.forEach((v, i) => { const r = filas[f - 1 + i] = filas[f - 1 + i] || []; v.forEach((x, j) => { r[c - 1 + j] = entra(x); }); }) }) };
}
const resp = (http, j) => ({ getResponseCode: () => http, getContentText: () => (typeof j === 'string' ? j : JSON.stringify(j)) });
const b64 = (s) => Buffer.from(s).toString('base64');
/* Digifact de mentira: guarda lo que certifica para poder consultarlo. */
function digifact(url, o) {
  pedidos.push({ url, o }); const cuerpo = o.payload ? JSON.parse(o.payload) : null, q = new URL(url).searchParams;
  if (/get_token$/.test(url)) return dig.sinToken ? resp(401, {}) : resp(200, { token: 'x.' + Buffer.from(JSON.stringify({ exp: AHORA / 1000 + (dig.dura || 3600), n: ++dig.tokens })).toString('base64url') + '.y' });
  if (dig.vencido && o.headers.Authorization === dig.vencido) return resp(401, {});
  if (/nuc_json/.test(url)) {
    const filaEmi = hojas.FacturasFEL.filas.filter((r) => r[6] === 'emitiendo').length; dig.emitiendoAlLlamar.push(filaEmi);
    const f = dig.falla && dig.falla.shift();
    if (f === 'antes') throw new Error('Timeout: ' + url);
    const ref = cuerpo.AdditionalDocumentInfo.AdditionalInfo[0].Code, uuid = 'UUID-' + (dig.certs.length + 1);
    if (f && f.http) return resp(f.http, f.json);
    dig.certs.push({ uuid, ref, nuc: cuerpo });
    if (f === 'despues') throw new Error('Address unavailable');
    return resp(200, { code: '1', authNumber: uuid, batch: 'S1', serial: String(dig.certs.length), responseData1: b64('<x/>'), responseData3: dig.sinPdf ? '' : b64('%PDF') });
  }
  if (/CancelFelGT/.test(url)) { dig.anuladas.push(cuerpo); return dig.anulaMal ? resp(500, 'x') : resp(200, { Codigo: '1', Mensaje: 'ok' }); }
  if (/GetDocument/.test(url)) return resp(200, { RESPONSE: [{ ResponseData1: b64('<x/>'), ResponseData3: b64('%PDF') }] });
  if (q.get('DATA1') === 'SHARED_GETINFONITcom') { if (dig.nitCaido) return resp(500, 'x'); const n = q.get('DATA2').split('|')[1]; return resp(200, { RESPONSE: dig.nits[n] ? [{ NIT: n, NOMBRE: dig.nits[n] }] : [] }); }
  if (q.get('DATA1') === 'SHARED_GETDTEINFO') { const c = dig.certs.find((x) => x.uuid === q.get('DATA2').split('|')[1]); return resp(200, { RESPONSE: c ? [{ GUID: c.uuid, SERIE: 'S1', NUMERO: '9', NIT_COMPRADOR: c.nuc.Buyer.TaxID, TOTAL: c.nuc.Totals.GrandTotal.InvoiceTotal, FECHA_DE_EMISION: c.nuc.Header.IssuedDateTime }] : [] }); }
  return resp(404, {});
}
const CARPETA = { getId: () => 'CARPETA', createFile: (b) => { const id = ('archivo' + archivos.length).padEnd(30, '0'); archivos.push({ id, n: b.n }); return { getUrl: () => 'https://drive/' + id }; } };
const ctx = {
  ContentService: { MimeType: {}, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) },
  console: { log() {}, warn() {}, error: (m) => { errores.push(String(m)); } }, JSON, Math, String, Number, Object, Array, RegExp, isFinite, isNaN, encodeURIComponent, decodeURIComponent,
  Date: class extends Date { constructor(...a) { if (!a.length) super(AHORA); else super(...a); } static now() { return AHORA; } },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => Object.assign({}, props) }) },
  CacheService: { getScriptCache: () => ({ get: (k) => (cache[k] && cache[k].hasta > AHORA ? cache[k].v : null), put: (k, v, s) => { cache[k] = { v, hasta: AHORA + s * 1000 }; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: (n) => hojas[n] || null, insertSheet: (n) => (hojas[n] = hoja([])) }) },
  Utilities: { formatDate: fmt, sleep() {}, DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, getUuid: () => 'secreto', computeHmacSha256Signature: (m, k) => Array.from(crypto.createHmac('sha256', k).update(m).digest()), computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
    base64Decode: (s) => Buffer.from(s, 'base64'), base64DecodeWebSafe: (s) => Buffer.from(s, 'base64url'), newBlob: (d, m, n) => ({ n, getDataAsString: () => Buffer.from(d).toString() }) },
  DriveApp: { getRootFolder: () => ({ createFolder: () => CARPETA }), getFolderById: () => CARPETA, getFileById: (id) => ({ getBlob: () => archivos.find((a) => a.id === id) }) }
};
vm.createContext(ctx);
['Código.js', 'felcertificador.js', 'facturasfel.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx));
Object.assign(ctx, { CFG_: () => ({ SHEET_ID: 'x' }), uf_: digifact, sesionDe_: (b) => b.ses || null, registrarAcceso_() {}, exigirSesion_: () => null, accesosDiag_: () => null, cupoDiag_: () => null, json_: (x) => x, esRobot_: () => robotOk, holaSoyRespaldo_: () => false,
  sendMail_: (to, s, t, h, att) => { correos.push({ to, n: (att || []).length }); return true; }, emailShell_: () => ({ text: '', html: '' }) });

/* NIT inventado con verificador correcto */
const nit = (base) => { const k = base.length + 1; let s = 0; [...base].forEach((d, i) => { s += d * (k - i); }); const v = (11 - s % 11) % 11; return base + (v === 10 ? 'K' : v); };
const N1 = nit('1234567'), N2 = nit('7654321');
const HEAD = ctx.SCHEMA_;
function reset(modo, extra) {
  AHORA = Date.parse('2026-12-22T10:00:00-06:00'); cache = {}; correos = []; formulas = []; archivos = []; pedidos = []; robotOk = false;
  dig = { certs: [], anuladas: [], emitiendoAlLlamar: [], tokens: 0, nits: { [N1]: 'PRUEBA,DE FACTURAS,,ANA MARIA', [N2]: 'HOTELES INVENTADOS, SOCIEDAD ANONIMA' } };
  props = Object.assign({ FEL_MODO: modo, FEL_PRUEBA_NIT: N2, FEL_PRUEBA_USUARIO: 'U_PRUEBA', FEL_PRUEBA_CLAVE: 'c1', FEL_REAL_NIT: N2, FEL_REAL_USUARIO: 'U_REAL', FEL_REAL_CLAVE: 'c2',
    FEL_DESDE: '2026-12-01', SESION_EXIGIR: '1', LINK_SECRET: 'llave de prueba', FEL_EMISOR: JSON.stringify({ nombre: 'EMISOR INVENTADO', direccion: 'CALLE 1', postal: '01010', municipio: 'GUATEMALA', departamento: 'GUATEMALA' }) }, extra || {});
  hojas = { Facturas: hoja([HEAD.Facturas]), Reservas: hoja([HEAD.Reservas]), Formularios: hoja([HEAD.Formularios]), CorreosFactura: hoja([HEAD.CorreosFactura]) };
  registro('HMX1', 'huesped@ejemplo.com');
}
const registro = (cod, correo, sinFirma) => { const f = HEAD.Formularios.map(() => ''); f[1] = cod; f[0] = '2026-12-10T00:00:00Z'; f[12] = correo; hojas.Formularios.filas.push(f); if (sinFirma !== true) hojas.CorreosFactura.filas.push(['2026-12-10T00:00:00Z', cod, correo, 'firma']); };
const reserva = (cod, o) => { o = Object.assign({ in: '2026-12-10', out: '2026-12-12', total: 100, mon: 'USD', st: 'accepted' }, o); hojas.Reservas.filas.push([cod, 'Casa', '1', o.in, o.out, 'Ana', 'Prueba', 2, 2, '', '', '', '', o.total, o.mon, o.st]); };
const pide = (cod, o) => { o = Object.assign({ nit: N1, nombre: 'Ana María Prueba', com: '', st: 'pendiente', at: '2026-12-12T18:00:00Z', ori: 'firma' }, o); hojas.Facturas.filas.push([o.at, cod, '1', '2026-12-10', o.nit, o.nombre, o.com, '', o.st, '', o.ori]); };
const filas = () => ctx.felLeer_(ctx.felHoja_()).filter((x) => x.estado !== 'resuelta');
const visto = (cod) => ctx.felVistoDe_(cod || 'HMX1'), aprueba = (aj, ses, v) => ctx.felRuta_('felAprobar', { codigo: 'HMX1', visto: v === undefined ? visto() : v, ajustes: aj }, ses);
const uno = (r, p) => { reset('encendido'); reserva('HMX1', r); pide('HMX1', p); const o = ctx.felProceso_(); return Object.assign({ o }, filas()[0]); };
const nuc = (i) => dig.certs[i || 0].nuc;

/* 1 · los modos */
reset(''); reserva('HMX1'); pide('HMX1'); ctx.felPasada_(); igual([ctx.felCfg_().modo, ctx.felProceso_().emitidas, pedidos.length], ['apagado', 0, 0], '1 · de fábrica apagado: no llama a nadie');
reset('cualquiercosa'); ok(ctx.felCfg_().modo === 'apagado', '1 · un modo mal escrito es apagado');
/* En prueba nunca sale un dato real: ni en la dirección ni en el cuerpo de ninguna llamada, por ningún camino. */
reset('prueba', { FEL_AVISAR: '1' }); const R = { cod: 'HMREAL77', nit: N1, nombre: 'Nombre Secreto Real', com: 'Que el concepto sea solo "hospedaje secreto". Gracias' };
reserva(R.cod, { total: 183.27 }); pide(R.cod, R); reserva('HMREAL88', { total: 91.13 }); pide('HMREAL88', { nit: 'CF', nombre: R.nombre }); registro(R.cod, 'secreto@ejemplo.com');
let r = ctx.felProceso_(); igual([r.simuladas, pedidos.length, hojas.Facturas.filas[1][8], correos.length], [2, 0, 'pendiente', 0], '1 · en prueba la pasada anota lo que saldría y no llama a nadie');
ctx.felRuta_('felCorrer', {}, { email: ctx.JUAN_CORREOS_[0] }); ctx.felRuta_('felEjemplo', {}, { email: ctx.JUAN_CORREOS_[0] });
{ const c = ctx.felCfg_(); ctx.felPreparar_(c, 'HMREAL99', [{ parte: 1, partes: 1, nit: N1, tipo_id: 'NIT', nombre: R.nombre, descripcion: 'hospedaje secreto HMREAL99', centavos: 135803 }], null);
  ctx.felEmitir_(c, filas().find((x) => x.codigo === 'HMREAL99').clave);   // a la fuerza, por si un cambio futuro llama directo
  ok(ctx.felCert_(c).nombreDeNit(N1) === null, '1 · en prueba no se consulta un NIT real');
  ctx.felCert_(c).anular({ uuid: 'UUID-1', nit: N1, fecha: '2026-12-22T10:00:00-06:00', motivo: R.nombre }); }
const salio = pedidos.map((p) => decodeURIComponent(p.url) + ' ' + (p.o.payload || '')).join('\n');
ok(dig.certs.length === 2 && dig.certs.every((c) => c.nuc.Buyer.TaxID === 'CF' && c.nuc.Buyer.Name === 'Comprador de ejemplo' && c.nuc.Totals.GrandTotal.InvoiceTotal === 100), '1 · en prueba solo se certifica la factura inventada, aunque se fuerce una real');
igual([N1, 'Secreto', 'secreto', 'HMREAL', '1358.03', '675.27'].filter((x) => salio.includes(x)), [], '1 · en prueba ningún dato real aparece en ninguna llamada');
ok(pedidos.length && pedidos.every((p) => p.url.startsWith('https://testnucgt.digifact.com/api/')), '1 · en prueba solo se habla con el ambiente de prueba');
reset('prueba'); reserva('HMX1'); pide('HMX1'); ctx.felProceso_();
props.FEL_MODO = 'encendido'; pedidos = []; r = ctx.felProceso_();
ok(r.emitidas === 1 && pedidos.every((p) => p.url.startsWith('https://nucgt.digifact.com/')) && JSON.parse(pedidos[0].o.payload).Username.endsWith('.U_REAL'), '1 · encendido: producción y sus credenciales; lo de prueba no cuenta como emitido');
ok(hojas.Facturas.filas[1][8] === 'emitida' && /drive/.test(hojas.Facturas.filas[1][9]) && !correos.length, '1 · encendido: marca el pedido con su PDF y NO le escribe al huésped (interruptor apagado)');
reset('encendido', { FEL_REAL_CLAVE: '' }); reserva('HMX1'); pide('HMX1'); r = ctx.felProceso_(); ok(!r.ok && /FEL_REAL_CLAVE/.test(r.error) && !pedidos.length, '1 · sin credenciales de producción no usa las de prueba');
reset('encendido', { FEL_AVISAR: '1' }); reserva('HMX1'); pide('HMX1', { com: 'Dos facturas' }); ctx.felProceso_(); ctx.felProceso_();
igual([correos, hojas.Facturas.filas[1][8]], [[{ to: 'huesped@ejemplo.com', n: 2 }], 'lista'], '1 · con FEL_AVISAR=1 sale UN correo con sus dos PDF y queda «lista»');

/* 2 · el documento */
reset('encendido'); reserva('HMX1', { total: 181.44 }); pide('HMX1', { nit: N1.slice(0, -1) + ' - ' + N1.slice(-1) }); ctx.felProceso_();
let n = nuc(), it = n.Items[0];
igual([n.Header.DocType, n.Header.Currency, n.Header.IssuedDateTime, n.Buyer.TaxID, n.Buyer.Name], ['FACT', 'GTQ', '2026-12-22T10:00:00-06:00', N1, 'PRUEBA DE FACTURAS ANA MARIA'], '2 · FACT en quetzales, con la fecha de hoy, NIT limpio (tenía guion y espacios) y el nombre de la SAT');
igual([it.Type, it.Totals.TotalItem, it.Price, it.Taxes.Tax, n.Totals.GrandTotal.InvoiceTotal], ['S', 1344.47, 1344.47, [{ Code: 1, Description: 'IVA', TaxableAmount: 1200.42, Amount: 144.05 }], 1344.47], '2 · US$181.44 × 7.41 = Q1344.47, IVA adentro, sin Turismo');
ok(it.Description === 'Hospedaje, 2 noches, del 10/12/2026 al 12/12/2026', '2 · las fechas de la estadía van en la descripción');
igual(n.Seller.AdditionlInfo.map((x) => x.Name + x.Value), ['TipoFrase1', 'CodigoEscenario1'], '2 · frase «Sujeto a pagos trimestrales ISR» (1:1)');
ok(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/.test(dig.certs[0].ref), '2 · la referencia es un GUID de 36');
r = uno({ total: 750.5, mon: 'GTQ' }); ok(r.total_gtq === '750.50', '2 · si pagó en quetzales, va tal cual');
{ let mal = 0; for (let c = 1; c < 200000; c += 37) [0, 10].forEach((tp) => { const t = ctx.felNuc_({ centavos: c }, { turismoPct: tp, frases: '1:1', emisor: {} }), x = t.Items[0], tx = x.Taxes.Tax, tur = tx[1] ? tx[1].Amount : 0; if (Math.round((tx[0].TaxableAmount + tx[0].Amount + tur) * 100) !== c || Math.abs(tx[0].Amount - tx[0].TaxableAmount * 0.12) > 0.0101 || Math.round((x.Price + tur) * 100) !== c) mal++; }); ok(!mal, '2 · base + IVA (+ Turismo) = total exacto en miles de montos'); }

/* 3 · casos reales */
r = uno({}, { nit: N1.slice(0, -1) + (N1.slice(-1) === '1' ? '2' : '1') }); ok(r.estado === 'apartada' && /no es válido/.test(r.motivo) && !dig.certs.length, '3 · NIT mal escrito: apartada');
r = uno({}, { nit: '99AB 1234567' }); ok(r.estado === 'apartada' && /extranjera/.test(r.motivo), '3 · identificación extranjera: apartada de fábrica');
reset('encendido', { FEL_EXTRANJERO: 'EXT' }); reserva('HMX1'); pide('HMX1', { nit: '99AB 1234567' }); ctx.felProceso_(); igual([nuc().Buyer.TaxID, nuc().Buyer.TaxIDType, nuc().Buyer.Name], ['99AB1234567', 'EXT', 'Ana María Prueba'], '3 · y con FEL_EXTRANJERO=EXT sale como extranjera');
r = uno({}, { nit: 'C/F', nombre: '' }); ok(r.estado === 'emitida' && nuc().Buyer.TaxID === 'CF' && nuc().Buyer.Name === 'Consumidor Final', '3 · CF');
r = uno({ total: 500 }, { nit: 'CF' }); ok(r.estado === 'apartada' && /2500/.test(r.motivo), '3 · CF desde el tope: apartada');
r = uno({}, { nit: '' }); ok(r.estado === 'apartada' && r.motivo === 'Falta el NIT', '3 · sin NIT no se asume CF');
r = uno({ total: 100.01, mon: 'GTQ' }, { com: 'Me la dividen en dos por favor' }); igual([filas().map((x) => x.total_gtq), filas().map((x) => x.estado), new Set(dig.certs.map((c) => c.ref)).size], [['50.01', '50.00'], ['emitida', 'emitida'], 2], '3 · dividida en dos: suma exacta y el primero lleva el centavo que sobra');
igual(ctx.felPartir_(10003, 5).join(), '2001,2001,2001,2000,2000', '3 · dividida en cinco: suma exacta');
r = uno({}, { com: '2 facturas por Q.1,000.00 cada una' }); ok(r.estado === 'apartada' && /no suma/.test(r.motivo), '3 · montos pedidos que no suman lo pagado: apartada');
r = uno({ out: '2026-12-14' }, { com: 'Que en la descripción se coloque 4 noches de hospedaje' }); ok(r.descripcion === '4 noches de hospedaje (del 10/12/2026 al 14/12/2026)', '3 · descripción pedida: ' + r.descripcion);
r = uno({}, { com: 'Que en la descripción se coloque 4 noches de hospedaje' }); ok(r.estado === 'apartada' && /4 noches/.test(r.motivo), '3 · pide 4 noches y fueron 2: apartada');
r = uno({}, { com: 'Descripción: hospedaje del 1/11/2026 al 3/11/2026' }); ok(r.estado === 'apartada' && /fechas/.test(r.motivo), '3 · pide otras fechas: apartada');
r = uno({}, { com: 'Que el concepto sea solo "Por Alojamiento". Gracias' }); ok(r.descripcion === 'Por Alojamiento', '3 · entre comillas: exacta');
r = uno({}, { com: 'Si cobran el IVA aparte no la quiero' }); ok(r.estado === 'apartada' && /hay que leer/.test(r.motivo), '3 · un comentario que no se entiende no se adivina');
r = uno({}, { nombre: 'Pedro López' }); ok(r.estado === 'apartada' && /no es el del NIT/.test(r.motivo), '3 · el nombre no es el del NIT: apartada');
r = uno({}, { nit: N2, nombre: 'Hoteles Inventados, S.A.' }); ok(r.estado === 'emitida', '3 · «S.A.» y «Sociedad Anónima» es el mismo nombre');
r = uno({}, { nit: nit('555555') }); ok(r.estado === 'apartada' && /SAT no reconoce/.test(r.motivo), '3 · NIT que la SAT no conoce: apartada');
r = uno({ st: 'cancelled' }); ok(r.estado === 'apartada' && /cancelada/.test(r.motivo), '3 · reserva cancelada: apartada');
r = uno({ st: '' }); ok(r.estado === 'apartada', '3 · reserva sin estado: apartada');
r = uno({ out: '2026-12-23' }); ok(r.o.esperan === 1 && !r.estado, '3 · la estadía no ha terminado: espera'); AHORA += 864e5; ctx.felProceso_(); ok(dig.certs.length === 1, '3 · y sale sola al terminar');
r = uno({ total: '' }); ok(r.estado === 'apartada' && /monto/.test(r.motivo), '3 · sin monto: apartada');
r = uno({ mon: 'EUR' }); ok(r.estado === 'apartada' && /moneda/.test(r.motivo), '3 · otra moneda: apartada');
reset('prueba'); pide(''); ctx.felProceso_(); ctx.felProceso_(); ok(filas().length === 1 && /encontrar la reserva/.test(filas()[0].motivo), '3 · sin reserva: una sola apartada');
reset('encendido'); dig.nitCaido = true; reserva('HMX1'); pide('HMX1'); r = ctx.felProceso_(); ok(r.esperan === 1 && !filas().length, '3 · si la consulta del NIT se cae, espera a la próxima pasada'); 

/* 4 · nunca dos veces */
reset('encendido'); reserva('HMX1'); pide('HMX1'); pide('hmx1'); pide('HM-X1'); ctx.felProceso_(); pide('HMX1'); ctx.felProceso_(); ctx.felProceso_();
ok(dig.certs.length === 1 && hojas.Facturas.filas.slice(1).every((f) => f[8] === 'emitida'), '4 · cuatro solicitudes de la misma reserva: una factura');
ok(dig.emitiendoAlLlamar.every((x) => x === 1), '4 · «emitiendo» estaba guardado antes de llamar');
pide('HMX1', { nit: N2 }); ctx.felProceso_(); ctx.felProceso_(); ok(dig.certs.length === 1 && filas().filter((x) => /otro NIT/.test(x.motivo)).length === 1, '4 · la piden otra vez con otro NIT: se aparta, no sale otra');
reset('encendido'); reserva('HMX1'); pide('HMX1'); pide('HMX1', { nit: N2 }); ctx.felProceso_(); ok(!dig.certs.length && /distinto NIT/.test(filas()[0].motivo), '4 · dos NIT distintos: apartada');
reset('encendido'); reserva('HMX1'); pide('HMX1', { st: 'lista' }); pide('HMX1'); ctx.felProceso_(); ok(!dig.certs.length && /cerrada a mano/.test(filas()[0].motivo), '4 · ya tiene una hecha a mano: apartada');
['antes', 'despues', { http: 500, json: { code: '500' } }, { http: 200, json: 'no es json' }, { http: 200, json: { code: '9', message: 'La referencia interna ya existe' } }, { http: 200, json: { code: '1' } }].forEach((f) => {
  reset('encendido'); reserva('HMX1'); pide('HMX1'); reserva('HMX2'); pide('HMX2'); dig.falla = [f]; ctx.felProceso_(); const tras = pedidos.filter((p) => /nuc_json/.test(p.url)).length;
  for (let i = 0; i < 5; i++) { AHORA += 36e5; ctx.felProceso_(); }
  const de1 = pedidos.filter((p) => /nuc_json/.test(p.url) && /HMX1/.test(p.o.payload)).length;
  ok(tras === 1 && de1 === 1 && filas()[0].estado === 'por_confirmar', '4 · respuesta perdida o rara (' + JSON.stringify(f) + '): por confirmar, se para la pasada y nunca se reintenta'); });
reset('encendido'); reserva('HMX1'); pide('HMX1'); dig.falla = ['despues']; ctx.felProceso_(); let k = filas()[0].clave; const JUAN = { email: ctx.JUAN_CORREOS_[0] };
dig.certs.push({ uuid: 'AJENA', nuc: { Buyer: { TaxID: N1 }, Header: {}, Totals: { GrandTotal: { InvoiceTotal: 5 } } } });
ok(!ctx.felRuta_('felResolver', { clave: k, uuid: 'AJENA' }, JUAN).ok, '4 · resolver con el número de otra factura: se niega');
ok(ctx.felRuta_('felResolver', { clave: k, uuid: 'UUID-1' }, JUAN).ok && filas()[0].estado === 'emitida' && hojas.Facturas.filas[1][8] === 'emitida', '4 · resolver con el número correcto: comprobado en Digifact y emitida');
reset('encendido'); reserva('HMX1'); pide('HMX1'); dig.falla = ['antes']; ctx.felProceso_(); k = filas()[0].clave; const ref1 = filas()[0].referencia; ctx.felRuta_('felResolver', { clave: k, no_salio: true }, JUAN); ctx.felProceso_();
ok(dig.certs.length === 1 && dig.certs[0].ref === ref1, '4 · «no salió» dicho por una persona: se emite con la MISMA referencia');
reset('encendido'); reserva('HMX1'); pide('HMX1'); const real = ctx.uf_; ctx.uf_ = (u, o) => { if (/nuc_json/.test(u)) { ctx.felProceso_(); } return real(u, o); }; ctx.felProceso_(); ctx.uf_ = real; ok(dig.certs.length === 1, '4 · dos pasadas a la vez: una factura');
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.uf_ = (u, o) => { if (/nuc_json/.test(u)) ctx.felEmitir_(ctx.felCfg_(), filas()[0].clave); return real(u, o); }; ctx.felProceso_(); ctx.uf_ = real; ctx.felEmitir_(ctx.felCfg_(), filas()[0].clave); ok(dig.certs.length === 1, '4 · pedir que se emita la misma mientras sale, y otra vez después: una factura');
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.felPreparar_(ctx.felCfg_(), 'HMX1', [{ parte: 1, partes: 1, nit: N1, tipo_id: 'NIT', nombre: 'X', centavos: 100 }], null); let h = hojas.FacturasFEL.filas[1]; h[6] = 'emitiendo'; h[ctx.FEL_COLS_.indexOf('intentada_el')] = new Date(AHORA).toISOString();
ctx.felProceso_(); ok(h[6] === 'emitiendo' && !dig.certs.length, '4 · otra ejecución la está emitiendo: no se toca'); AHORA += 46 * 6e4; ctx.felProceso_(); ok(h[6] === 'por_confirmar' && !dig.certs.length, '4 · se cortó a medias: por confirmar, no se repite');
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.felPreparar_(ctx.felCfg_(), 'HMX1', [{ parte: 1, partes: 1, nit: N1, tipo_id: 'NIT', nombre: 'X', centavos: 100 }], null); hojas.Facturas.filas[1][8] = 'done'; ctx.felProceso_(); ok(!dig.certs.length, '4 · la cerraron a mano antes de emitir: no sale');
reset('encendido'); reserva('HMX1'); pide('HMX1', { com: 'dos facturas' }); dig.falla = [null, { http: 400, json: { code: '7', message: 'Frase inválida' } }]; ctx.felProceso_(); ctx.felProceso_(); igual(filas().map((x) => x.estado), ['emitida', 'rechazada'], '4 · una rechazada queda con su motivo y no se repite'); ok(hojas.Facturas.filas[1][8] === 'pendiente', '4 · y el pedido no se da por hecho si falta una parte');
reset('encendido'); for (let i = 1; i < 6; i++) { reserva('HMX' + i); pide('HMX' + i); } dig.falla = Array(9).fill({ http: 400, json: { code: '7', message: 'mal' } }); ctx.felProceso_(); AHORA += 36e5; ctx.felProceso_(); ok(pedidos.filter((p) => /nuc_json/.test(p.url)).length === 3, '4 · con 3 rechazadas se frena solo');
reset('encendido', { FEL_MAX_POR_PASADA: '2' }); for (let i = 1; i < 6; i++) { reserva('HMX' + i); pide('HMX' + i); } r = ctx.felProceso_(); ok(r.emitidas === 2, '4 · tope por pasada');

/* 5 · token, PDF, anular y permisos */
reset('encendido'); reserva('HMX1'); pide('HMX1'); reserva('HMX2'); pide('HMX2'); ctx.felProceso_(); ok(dig.tokens === 1, '5 · un token para toda la pasada'); AHORA += 3600e3; pide('HMX3'); reserva('HMX3'); ctx.felProceso_(); ok(dig.tokens === 2 && dig.certs.length === 3, '5 · vencido: pide otro');
reserva('HMX4'); pide('HMX4'); dig.vencido = Object.keys(cache).filter((c) => /fel_tok/.test(c)).map((c) => cache[c].v)[0]; ctx.felProceso_(); ok(dig.tokens === 3 && dig.certs.length === 4, '5 · un 401 renueva el token y sigue');
reset('encendido'); dig.sinToken = true; reserva('HMX1'); pide('HMX1'); r = ctx.felProceso_(); ok(!r.ok && !dig.certs.length && !JSON.stringify(r).includes('c2'), '5 · credenciales malas: lo dice sin mostrarlas');
reset('encendido'); dig.sinPdf = true; reserva('HMX1'); pide('HMX1'); ctx.felProceso_(); ok(filas()[0].estado === 'emitida' && filas()[0].pdf_url && dig.certs.length === 1, '5 · si no vino el PDF, se baja aparte sin volver a emitir');
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.felProceso_(); const an = { uuid: 'UUID-1', confirmar: 'UUID-1', motivo: 'Datos equivocados' };
ok(!ctx.felRuta_('felAnular', an, null).ok && !ctx.felRuta_('felEstado', {}, { email: 'socio@ejemplo.com' }).ok, '5 · sin sesión o con la de otra persona: nada'); robotOk = true;
ok(ctx.felRuta_('felEstado', {}, null).ok && !ctx.felRuta_('felAnular', an, null).ok && !ctx.felRuta_('felResolver', { clave: 'x' }, null).ok && !dig.anuladas.length, '5 · el robot mira y corre, pero no anula ni resuelve'); robotOk = false;
ok(!ctx.felRuta_('felAnular', { uuid: 'UUID-1', motivo: 'Datos equivocados' }, JUAN).ok, '5 · anular pide confirmar el número');
ok(ctx.felRuta_('felAnular', an, JUAN).ok && dig.anuladas[0].Autorizacion === 'UUID-1' && filas()[0].estado === 'anulada', '5 · el administrador principal la anula'); ctx.felProceso_(); ok(dig.certs.length === 1, '5 · y no se vuelve a emitir sola');
ok(ctx.felRuta_('felReemitir', { codigo: 'HMX1', ajustes: { descripcion: 'Corregida' } }, JUAN).ok, '5 · volver a hacerla es otra decisión'); ctx.felProceso_(); ctx.felProceso_(); ok(dig.certs.length === 2 && nuc(1).Items[0].Description === 'Corregida' && dig.certs[1].ref !== dig.certs[0].ref, '5 · sale una vez, corregida y con otra referencia');
ok(!ctx.felRuta_('felReemitir', { codigo: 'HMX1' }, JUAN).ok, '5 · con una viva no se puede volver a hacer');
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.felProceso_(); dig.anulaMal = true; ctx.felRuta_('felAnular', an, JUAN); ok(filas()[0].estado === 'anulando', '5 · anulación sin respuesta clara: queda por revisar');
reset('encendido'); reserva('HMX1'); pide('HMX1', { nombre: 'Pedro López' }); ctx.felProceso_(); robotOk = true;
ok(!aprueba({ acepta_nombre: true }, null).ok && !aprueba({ acepta_nombre: true }, { email: 'socio@ejemplo.com' }).ok, '5 · en producción ni el robot ni otra persona aprueban'); ctx.felRuta_('felCorrer', {}, null); ok(!dig.certs.length, '5 · y la que tiene dudas sigue sin salir');
aprueba({ acepta_nombre: true }, JUAN); ctx.felProceso_(); ok(dig.certs.length === 1 && nuc().Buyer.Name === 'PRUEBA DE FACTURAS ANA MARIA' && filas().length === 1, '5 · una apartada aprobada sale en la próxima pasada, con el nombre de la SAT');
reset('prueba'); robotOk = true; reserva('HMX1'); pide('HMX1', { ori: '' }); ctx.felProceso_(); ok(aprueba({ acepta_pedido: true }, null).ok, '5 · en prueba el robot sí aprueba');
r = ctx.felRuta_('felEjemplo', {}, null); ok(r.ok && r.uuid === 'UUID-1', '5 · el ejemplo de Q100 sale en prueba'); props.FEL_MODO = 'encendido'; ok(!ctx.felRuta_('felEjemplo', {}, null).ok, '5 · y nunca en producción');

/* 6 · quién puede hacer que salga (revisión de seguridad) */
const EV = (b) => ({ postData: { contents: JSON.stringify(b) } }), manda = (b) => ctx.route_(EV(Object.assign({ action: 'invoiceRequest', code: 'HMX1', checkin: '2026-12-10', nit: N1, razon: 'Ana María Prueba' }, b)), 'POST'), origenes = () => hojas.Facturas.filas.slice(1).map((f) => f[10]);
reset('encendido'); reserva('HMX1'); manda({}); manda({ sig: 'mala' }); manda({ sig: ctx.linkSig_('OTRA1') }); manda({ origen: 'firma' }); manda({ ses: { email: 'x@ejemplo.com', apps: {} } });
igual(origenes(), ['', '', '', '', ''], '6 · sin firma, con una mala, con la de otra reserva o con sesión de otra app: sin comprobar');
ctx.felProceso_(); ok(!dig.certs.length && /Pedido sin comprobar/.test(filas()[0].motivo), '6 · un pedido sin comprobar se aparta, no sale');
manda({ sig: ctx.linkSig_('HMX1') }); manda({ nit: N2, razon: 'Otro' }); ctx.felProceso_(); ok(dig.certs.length === 1 && nuc().Buyer.TaxID === N1, '6 · el comprobado sale aunque haya otros sin comprobar, antes o después');
ok(hojas.Facturas.filas[7][8] === 'pendiente' && hojas.Facturas.filas[6][8] === 'emitida', '6 · y el sin comprobar con otro NIT no se da por hecho');
reset('encendido'); reserva('HMX1'); manda({ ses: { email: 'socio@ejemplo.com', apps: { hola: 'equipo' } } }); ctx.felProceso_(); ok(origenes()[0] === 'sesion' && dig.certs.length === 1, '6 · con sesión de Hola también sale');
reset('encendido'); reserva('HMX1'); manda({}); ctx.felProceso_(); aprueba({ acepta_pedido: true }, JUAN); manda({ nit: N1, razon: 'Ana Maria Cambiada' }); ctx.felProceso_(); ok(!dig.certs.length, '6 · si llega otro pedido después de aprobar, esa aprobación ya no vale');
aprueba({ acepta_pedido: true }, JUAN); ctx.felProceso_(); aprueba({ acepta_nombre: true }, JUAN); ctx.felProceso_(); ok(dig.certs.length === 1, '6 · dos dudas se aprueban una tras otra y sale');
reset('encendido', { FEL_DESDE: '' }); reserva('HMX1'); pide('HMX1'); r = ctx.felProceso_(); ok(!r.ok && /FEL_DESDE/.test(r.error) && !dig.certs.length, '6 · sin FEL_DESDE no emite');
reset('encendido', { SESION_EXIGIR: '' }); reserva('HMX1'); pide('HMX1'); r = ctx.felProceso_(); ok(!r.ok && /SESION_EXIGIR/.test(r.error) && !dig.certs.length, '6 · sin exigir sesión no emite: la firma la podría pedir cualquiera');
[[{}, { at: '2026-11-30T18:00:00Z' }], [{ in: '2026-11-29' }, {}], [{}, { at: '' }]].forEach(([a, b], i) => { r = uno(a, b); ok(!dig.certs.length && /antes de encender/.test(r.motivo), '6 · ' + ['pedido', 'estadía', 'sin fecha:'][i] + ' de antes de FEL_DESDE: apartada'); });
aprueba({ acepta_pedido: true }, JUAN); ctx.felProceso_(); ok(dig.certs.length === 1, '6 · y sale al aprobarla');
reset('encendido'); reserva('HMX1'); pide('HMX1', { st: 'done' }); const idF = '2026-12-12T18:00:00.000Z|HMX1';
const abrir = (ses) => ctx.resolveInvoice_({ id: idF, action: 'reopen' }, ses);
ok(!abrir(null).ok && !abrir({ email: 'x@ejemplo.com', apps: { hola: 'equipo' } }).ok && hojas.Facturas.filas[1][8] === 'done', '6 · reabrir pide administrador');
ok(abrir(JUAN).ok && hojas.Facturas.filas[1][8] === 'reabierta', '6 · reabrir deja «reabierta»'); pide('HMX1'); ctx.felProceso_(); ok(!dig.certs.length && /reabierto/.test(filas()[0].motivo), '6 · y una reabierta siempre se aparta');
const conCorreos = (...l) => { reset('encendido', { FEL_AVISAR: '1' }); hojas.Formularios.filas.length = hojas.CorreosFactura.filas.length = 1; l.forEach((c) => registro('HMX1', c)); reserva('HMX1'); pide('HMX1'); ctx.felProceso_(); return [correos.map((c) => c.to), filas()[0].aviso]; };
igual(conCorreos('a@ejemplo.com', 'A@ejemplo.com '), [['a@ejemplo.com'], filas()[0].aviso], '6 · el mismo correo dos veces es uno'); igual(conCorreos('a@ejemplo.com', 'b@ejemplo.com'), [[], 'correo por confirmar'], '6 · correos distintos: no se manda');
igual(conCorreos('a@ejemplo.com, b@ejemplo.com'), [[], 'correo por confirmar'], '6 · dos correos en un campo: no se manda'); ok(ctx.notifyInvoiceReady_({ code: 'HMX1' }).error === 'correo-por-confirmar', '6 · ni con el botón');
reset('encendido'); reserva('HMX1'); manda({ sig: ctx.linkSig_('HMX1'), razon: '=IMPORTXML("http://x")', comment: ' +1', apartment: '@x', nit: '=1+1', checkin: '=NOW()', code: 'HMX1' }); manda({ code: '=HMX1', razon: "'=1" }); ctx.appendSimple_('Facturas', ['=1', 3]);
igual([formulas, hojas.Facturas.filas[1].slice(3, 7), hojas.Facturas.filas[2][5]], [[], ['', '=1+1', '=IMPORTXML("http://x")', ' +1'], "'=1"], '6 · lo de afuera entra a la hoja como texto, nunca como fórmula');
reset('encendido'); reserva('HMX1', { total: 100 }); pide('HMX1', { nit: 'CF', nombre: '=HYPERLINK("x")' }); ctx.felProceso_(); ok(!formulas.length && filas()[0].nombre === '=HYPERLINK("x")' && nuc().Buyer.Name === '=HYPERLINK("x")', '6 · tampoco en FacturasFEL');

/* 7 · el panel */
const lista = () => ctx.listInvoices_(), cierra = () => ctx.resolveInvoice_({ id: idF, action: 'done' }, JUAN);
reset('encendido', { FEL_TC: '7.5' }); reserva('HMX1'); pide('HMX1'); ctx.fxRate_ = () => { throw new Error('no se usa'); };
igual([lista()[0].amountGtq, lista()[0].fxRate, lista()[0].auto, 'FacturasFEL' in hojas], [750, 7.5, null, false], '7 · el panel calcula con FEL_TC y mirar no crea la hoja'); ctx.felProceso_(); ok(Number(filas()[0].total_gtq) === lista()[0].amountGtq, '7 · y es el mismo monto de la factura');
igual([lista()[0].auto.estado, lista()[0].auto.ocupada, cierra(), hojas.Facturas.filas[1][8], ctx.adminAlerts_().invoices], ['emitida', true, { ok: false, error: 'factura-automatica' }, 'emitida', 0], '7 · emitida: se ve, no se cierra a mano y no cuenta como pendiente');
ctx.purgeAlerts_({ kind: 'invoices' }); ok(hojas.Facturas.filas[1][8] === 'emitida', '7 · vaciar las alertas no la archiva');
ok(ctx.notifyInvoiceReady_({ code: 'HMX1', file: { data: 'x' } }).error === 'factura-automatica' && !correos.length, '7 · no se adjunta otra'); ok(ctx.notifyInvoiceReady_({ code: 'HMX1' }).ok && correos[0].n === 1 && hojas.Facturas.filas[1][8] === 'lista' && !ctx.notifyInvoiceReady_({ code: 'HMX1' }).ok && correos.length === 1, '7 · mandar la emitida lleva su PDF, una sola vez');
reset('encendido'); reserva('HMX1'); pide('HMX1'); dig.falla = ['despues']; ctx.felProceso_(); r = lista()[0].auto; ok(r.estado === 'por_confirmar' && /^No la hagas a mano/.test(r.motivo) && !cierra().ok && ctx.adminAlerts_().invoices === 1, '7 · por confirmar: «No la hagas a mano», no se cierra y sigue contando'); ctx.purgeAlerts_({ kind: 'invoices' }); ok(hojas.Facturas.filas[1][8] === 'pendiente', '7 · ni se archiva');
reset('encendido'); reserva('HMX1'); pide('HMX1', { ori: '' }); ctx.felProceso_(); r = lista()[0].auto; ok(r.estado === 'apartada' && r.acepta === 'acepta_pedido' && !r.ocupada && cierra().ok, '7 · apartada: se ve el motivo y se puede hacer a mano');
reset('prueba'); reserva('HMX1'); pide('HMX1'); ctx.felProceso_(); r = lista()[0].auto; ok(r.estado === 'simulada' && r.prueba && cierra().ok, '7 · lo de prueba se ve como prueba y no estorba');

/* 9 · segunda ronda de seguridad */
reset('encendido'); reserva('HMX1'); pide('HMX1', { nombre: 'Pedro López' }); ctx.felProceso_(); const v0 = lista()[0].visto;
ok(v0 && v0 === ctx.felRuta_('felEstado', {}, JUAN).facturas[0].visto, '9 · el panel y felEstado dan lo que se está viendo'); pide('HMX1', { nombre: 'Pedro López', com: 'Que el concepto sea solo "Otra cosa"' });
r = aprueba({ acepta_nombre: true }, JUAN, v0); ok(!r.ok && /cambió/.test(r.error) && !aprueba({ acepta_nombre: true }, JUAN, '').ok, '9 · si el pedido cambió desde que se miró, o no se dice qué se miró, no se aprueba');
ok(aprueba({ acepta_nombre: true }, JUAN).ok, '9 · mirándolo de nuevo, sí'); pide('HMX1', { nombre: 'Otro Nombre' }); ctx.felProceso_(); ok(!dig.certs.length && /no es el del NIT/.test(filas()[0].motivo), '9 · aprobado y luego cambiado: la aprobación (aquí, del nombre) ya no vale');
{ const base = { filas: [{ nit: N1, nombre: 'Pedro López', comentario: '', estado: 'pendiente', comprobado: true, pedido: '2026-12-12' }], reserva: { status: 'cancelled', checkin: '2026-12-10', checkout: '2026-12-12', amount: 100, currency: 'USD' }, hoy: '2026-12-22', cfg: ctx.felCfg_(), sat: 'ANA' };
  const ev = (vv) => ctx.felEvaluar_(Object.assign({ ajustes: { acepta_cancelada: true, acepta_nombre: true, nit: 'CF', visto: vv } }, base)); ok(ev('viejo').que === 'apartar' && ev(ctx.felVisto_(base.filas)).que === 'emitir', '9 · sin coincidir se ignoran todos los ajustes, no solo uno'); }
const SOCIO = { email: 'socio@ejemplo.com', apps: { hola: 'equipo' } }, nota = (o, ses) => ctx.notifyInvoiceReady_(Object.assign({ code: 'HMX1' }, o), ses), est = () => hojas.Facturas.filas.slice(1).map((f) => f[8]);
const sinFirma = (modo) => { reset(modo || ''); hojas.Formularios.filas.length = hojas.CorreosFactura.filas.length = 1; registro('HMX1', 'malo@ejemplo.com', true); reserva('HMX1'); pide('HMX1'); };
sinFirma(); r = lista()[0].correo; igual([r.to, r.sugeridos, nota({}, SOCIO).error, correos.length, est()], ['', ['malo@ejemplo.com'], 'correo-por-confirmar', 0, ['pendiente']], '9 · sin correo firmado el panel lo sugiere, no lo manda y el pedido sigue igual');
ok(nota({ email: 'x@ejemplo.com' }).error === 'forbidden' && nota({ email: 'x@ejemplo.com' }, { email: 'y@ejemplo.com', apps: {} }).error === 'forbidden' && nota({ email: 'a@b, c@d.com' }, SOCIO).error === 'correo-invalido' && !correos.length, '9 · el correo solo lo confirma una sesión de Hola, y uno válido');
ok(nota({ email: 'Bueno@ejemplo.com' }, SOCIO).ok && correos[0].to === 'bueno@ejemplo.com' && est()[0] === 'lista', '9 · confirmado: se manda a ese'); igual([nota({}, SOCIO).error, correos.length], ['ya-lista', 1], '9 · un segundo toque no lo manda otra vez');
sinFirma('encendido'); ctx.felProceso_(); ok(nota({}, SOCIO).error === 'correo-por-confirmar' && nota({ email: 'bueno@ejemplo.com' }, SOCIO).ok && correos.length === 1 && correos[0].n === 1, '9 · una automática emitida sin correo comprobado tiene salida: confirmarlo');
{ const manda0 = ctx.sendMail_; let alMandar = '', dentro = null;
  reset(''); reserva('HMX1'); pide('HMX1'); ctx.sendMail_ = (to) => { alMandar = est()[0]; dentro = nota({}, SOCIO); return true; }; nota({}, SOCIO); igual([alMandar, dentro.error], ['lista', 'ya-lista'], '9 · se marca antes de mandar: dos toques a la vez son un correo');
  [() => false, () => { throw new Error('sin cupo'); }].forEach((f) => { reset('encendido'); reserva('HMX1'); pide('HMX1'); pide('HMX1', { st: 'lista', at: '2026-12-11T18:00:00Z' }); ctx.sendMail_ = f; r = nota({}, SOCIO); igual([r.ok, r.error, est()], [false, 'no-salio', ['reabierta', 'lista']], '9 · si el correo falla queda «reabierta», nunca «pendiente»'); ctx.sendMail_ = manda0; ctx.felProceso_(); ok(!dig.certs.length, '9 · y la automática no la emite'); errores.length = 0; }); }

/* 8 · el certificador es una sola pieza */
{ const leer = (f) => fs.readFileSync(path.join(DIR, f), 'utf8'), fel = leer('facturasfel.js'), otros = fs.readdirSync(DIR).filter((f) => /\.js$/.test(f) && f !== 'felcertificador.js');
  igual(otros.filter((f) => /digifact|nuc_json|CancelFelGT|SHARED_GET|felLlamar_|felToken_|felNuc_/i.test(leer(f))), [], '8 · nadie fuera de felcertificador.js conoce a Digifact');
  ok((fel.match(/FEL_CERTIFICADOR_/g) || []).length === 1, '8 · y se le llama solo por felCert_');
  const antes = ctx.FEL_CERTIFICADOR_; reset('encendido'); reserva('HMX1'); pide('HMX1'); let visto = null;
  ctx.FEL_CERTIFICADOR_ = { entrar: () => true, nombreDeNit: () => 'ANA MARIA PRUEBA', certificar: (c, f) => { visto = f; return { estado: 'emitida', uuid: 'OTRO-1', serie: 'A', numero: '1', pdf: b64('%PDF'), xml: '' }; } };
  ctx.felProceso_(); ctx.FEL_CERTIFICADOR_ = antes; ok(filas()[0].uuid === 'OTRO-1' && visto.centavos === 74100 && !pedidos.length, '8 · con otro certificador funciona sin tocar nada más'); }
ok(!errores.some((e) => !/^fel: sin token/.test(e)), 'sin errores escondidos: ' + JSON.stringify([...new Set(errores)]));
process.exit(fallo);
