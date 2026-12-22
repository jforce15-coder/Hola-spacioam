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
function hoja(filas) {
  return { filas, getLastRow: () => filas.length, setFrozenRows() {}, appendRow: (r) => filas.push(r.slice()),
    getRange: (f, c, nf, nc) => ({ setNumberFormat() { return this; },
      getValues: () => Array.from({ length: nf || 1 }, (_, i) => Array.from({ length: nc || 1 }, (_, j) => { const r = filas[f - 1 + i]; return r && r[c - 1 + j] !== undefined ? r[c - 1 + j] : ''; })),
      setValue: (v) => { filas[f - 1][c - 1] = v; },
      setValues: (vs) => vs.forEach((v, i) => { const r = filas[f - 1 + i] = filas[f - 1 + i] || []; v.forEach((x, j) => { r[c - 1 + j] = x; }); }) }) };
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
  console: { log() {}, warn() {}, error: (m) => { errores.push(String(m)); } }, JSON, Math, String, Number, Object, Array, RegExp, isFinite, isNaN, encodeURIComponent, decodeURIComponent,
  Date: class extends Date { constructor(...a) { if (!a.length) super(AHORA); else super(...a); } static now() { return AHORA; } },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => Object.assign({}, props) }) },
  CacheService: { getScriptCache: () => ({ get: (k) => (cache[k] && cache[k].hasta > AHORA ? cache[k].v : null), put: (k, v, s) => { cache[k] = { v, hasta: AHORA + s * 1000 }; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
  SpreadsheetApp: { flush() {}, openById: () => ({ getSheetByName: (n) => hojas[n] || null, insertSheet: (n) => (hojas[n] = hoja([])) }) },
  Utilities: { formatDate: fmt, sleep() {}, DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
    base64Decode: (s) => Buffer.from(s, 'base64'), base64DecodeWebSafe: (s) => Buffer.from(s, 'base64url'), newBlob: (d, m, n) => ({ n, getDataAsString: () => Buffer.from(d).toString() }) },
  DriveApp: { getRootFolder: () => ({ createFolder: () => CARPETA }), getFolderById: () => CARPETA, getFileById: (id) => ({ getBlob: () => archivos.find((a) => a.id === id) }) }
};
vm.createContext(ctx);
['Código.js', 'facturasfel.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), ctx));
Object.assign(ctx, { CFG_: () => ({ SHEET_ID: 'x' }), uf_: digifact, guestEmailForCode_: () => 'huesped@ejemplo.com', esRobot_: () => robotOk, holaSoyRespaldo_: () => false,
  sendMail_: (to, s, t, h, att) => { correos.push({ to, n: (att || []).length }); return true; }, emailShell_: () => ({ text: '', html: '' }) });

/* NIT inventado con verificador correcto */
const nit = (base) => { const k = base.length + 1; let s = 0; [...base].forEach((d, i) => { s += d * (k - i); }); const v = (11 - s % 11) % 11; return base + (v === 10 ? 'K' : v); };
const N1 = nit('1234567'), N2 = nit('7654321');
const HEAD = ctx.SCHEMA_;
function reset(modo, extra) {
  AHORA = Date.parse('2026-12-22T10:00:00-06:00'); cache = {}; correos = []; archivos = []; pedidos = []; robotOk = false;
  dig = { certs: [], anuladas: [], emitiendoAlLlamar: [], tokens: 0, nits: { [N1]: 'PRUEBA,DE FACTURAS,,ANA MARIA', [N2]: 'HOTELES INVENTADOS, SOCIEDAD ANONIMA' } };
  props = Object.assign({ FEL_MODO: modo, FEL_PRUEBA_NIT: N2, FEL_PRUEBA_USUARIO: 'U_PRUEBA', FEL_PRUEBA_CLAVE: 'c1', FEL_REAL_NIT: N2, FEL_REAL_USUARIO: 'U_REAL', FEL_REAL_CLAVE: 'c2',
    FEL_EMISOR: JSON.stringify({ nombre: 'EMISOR INVENTADO', direccion: 'CALLE 1', postal: '01010', municipio: 'GUATEMALA', departamento: 'GUATEMALA' }) }, extra || {});
  hojas = { Facturas: hoja([HEAD.Facturas]), Reservas: hoja([HEAD.Reservas]) };
}
const reserva = (cod, o) => { o = Object.assign({ in: '2026-12-10', out: '2026-12-12', total: 100, mon: 'USD', st: 'accepted' }, o); hojas.Reservas.filas.push([cod, 'Casa', '1', o.in, o.out, 'Ana', 'Prueba', 2, 2, '', '', '', '', o.total, o.mon, o.st]); };
const pide = (cod, o) => { o = Object.assign({ nit: N1, nombre: 'Ana María Prueba', com: '', st: 'pendiente' }, o); hojas.Facturas.filas.push(['2026-12-12T00:00:00Z', cod, '1', '2026-12-10', o.nit, o.nombre, o.com, '', o.st, '']); };
const filas = () => ctx.felLeer_(ctx.felHoja_()).filter((x) => x.estado !== 'resuelta');
const uno = (r, p) => { reset('prueba'); reserva('HMX1', r); pide('HMX1', p); const o = ctx.felProceso_(); return Object.assign({ o }, filas()[0]); };
const nuc = (i) => dig.certs[i || 0].nuc;

/* 1 · los modos */
reset(''); reserva('HMX1'); pide('HMX1'); ctx.felPasada_(); igual([ctx.felCfg_().modo, ctx.felProceso_().emitidas, pedidos.length], ['apagado', 0, 0], '1 · de fábrica apagado: no llama a nadie');
reset('cualquiercosa'); ok(ctx.felCfg_().modo === 'apagado', '1 · un modo mal escrito es apagado');
reset('prueba'); reserva('HMX1'); pide('HMX1'); let r = ctx.felProceso_();
ok(r.emitidas === 1 && pedidos.every((p) => p.url.startsWith('https://testnucgt.digifact.com/api/')), '1 · en prueba emite solo contra el ambiente de prueba');
ok(hojas.Facturas.filas[1][8] === 'pendiente' && !correos.length && /_PRUEBA\.pdf$/.test(archivos[0].n), '1 · en prueba no toca el pedido ni le escribe a nadie');
props.FEL_MODO = 'encendido'; pedidos = []; r = ctx.felProceso_();
ok(r.emitidas === 1 && pedidos.every((p) => p.url.startsWith('https://nucgt.digifact.com/')) && JSON.parse(pedidos[0].o.payload).Username.endsWith('.U_REAL'), '1 · encendido: producción y sus credenciales; lo de prueba no cuenta como emitido');
ok(hojas.Facturas.filas[1][8] === 'emitida' && /drive/.test(hojas.Facturas.filas[1][9]) && !correos.length, '1 · encendido: marca el pedido con su PDF y NO le escribe al huésped (interruptor apagado)');
reset('encendido', { FEL_REAL_CLAVE: '' }); reserva('HMX1'); pide('HMX1'); r = ctx.felProceso_(); ok(!r.ok && /FEL_REAL_CLAVE/.test(r.error) && !pedidos.length, '1 · sin credenciales de producción no usa las de prueba');
reset('encendido', { FEL_AVISAR: '1' }); reserva('HMX1'); pide('HMX1', { com: 'Dos facturas' }); ctx.felProceso_(); ctx.felProceso_();
igual([correos, hojas.Facturas.filas[1][8]], [[{ to: 'huesped@ejemplo.com', n: 2 }], 'lista'], '1 · con FEL_AVISAR=1 sale UN correo con sus dos PDF y queda «lista»');

/* 2 · el documento */
reset('prueba'); reserva('HMX1', { total: 181.44 }); pide('HMX1', { nit: N1.slice(0, -1) + ' - ' + N1.slice(-1) }); ctx.felProceso_();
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
reset('prueba', { FEL_EXTRANJERO: 'EXT' }); reserva('HMX1'); pide('HMX1', { nit: '99AB 1234567' }); ctx.felProceso_(); igual([nuc().Buyer.TaxID, nuc().Buyer.TaxIDType, nuc().Buyer.Name], ['99AB1234567', 'EXT', 'Ana María Prueba'], '3 · y con FEL_EXTRANJERO=EXT sale como extranjera');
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
reset('prueba'); dig.nitCaido = true; reserva('HMX1'); pide('HMX1'); r = ctx.felProceso_(); ok(r.esperan === 1 && !filas().length, '3 · si la consulta del NIT se cae, espera a la próxima pasada'); 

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
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.felPreparar_(ctx.felCfg_(), 'HMX1', [{ parte: 1, partes: 1, nit: N1, tipo_id: 'NIT', nombre: 'X', centavos: 100 }], null); let h = hojas.FacturasFEL.filas[1]; h[6] = 'emitiendo'; h[23] = new Date(AHORA).toISOString();
ctx.felProceso_(); ok(h[6] === 'emitiendo' && !dig.certs.length, '4 · otra ejecución la está emitiendo: no se toca'); AHORA += 46 * 6e4; ctx.felProceso_(); ok(h[6] === 'por_confirmar' && !dig.certs.length, '4 · se cortó a medias: por confirmar, no se repite');
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.felPreparar_(ctx.felCfg_(), 'HMX1', [{ parte: 1, partes: 1, nit: N1, tipo_id: 'NIT', nombre: 'X', centavos: 100 }], null); hojas.Facturas.filas[1][8] = 'done'; ctx.felProceso_(); ok(!dig.certs.length, '4 · la cerraron a mano antes de emitir: no sale');
reset('encendido'); reserva('HMX1'); pide('HMX1', { com: 'dos facturas' }); dig.falla = [null, { http: 400, json: { code: '7', message: 'Frase inválida' } }]; ctx.felProceso_(); ctx.felProceso_(); igual(filas().map((x) => x.estado), ['emitida', 'rechazada'], '4 · una rechazada queda con su motivo y no se repite'); ok(hojas.Facturas.filas[1][8] === 'pendiente', '4 · y el pedido no se da por hecho si falta una parte');
reset('encendido'); for (let i = 1; i < 6; i++) { reserva('HMX' + i); pide('HMX' + i); } dig.falla = Array(9).fill({ http: 400, json: { code: '7', message: 'mal' } }); ctx.felProceso_(); AHORA += 36e5; ctx.felProceso_(); ok(pedidos.filter((p) => /nuc_json/.test(p.url)).length === 3, '4 · con 3 rechazadas se frena solo');
reset('encendido', { FEL_MAX_POR_PASADA: '2' }); for (let i = 1; i < 6; i++) { reserva('HMX' + i); pide('HMX' + i); } r = ctx.felProceso_(); ok(r.emitidas === 2, '4 · tope por pasada');

/* 5 · token, PDF, anular y permisos */
reset('prueba'); reserva('HMX1'); pide('HMX1'); reserva('HMX2'); pide('HMX2'); ctx.felProceso_(); ok(dig.tokens === 1, '5 · un token para toda la pasada'); AHORA += 3600e3; pide('HMX3'); reserva('HMX3'); ctx.felProceso_(); ok(dig.tokens === 2 && dig.certs.length === 3, '5 · vencido: pide otro');
reserva('HMX4'); pide('HMX4'); dig.vencido = Object.keys(cache).filter((c) => /fel_tok/.test(c)).map((c) => cache[c].v)[0]; ctx.felProceso_(); ok(dig.tokens === 3 && dig.certs.length === 4, '5 · un 401 renueva el token y sigue');
reset('prueba'); dig.sinToken = true; reserva('HMX1'); pide('HMX1'); r = ctx.felProceso_(); ok(!r.ok && !dig.certs.length && !JSON.stringify(r).includes('c1'), '5 · credenciales malas: lo dice sin mostrarlas');
reset('prueba'); dig.sinPdf = true; reserva('HMX1'); pide('HMX1'); ctx.felProceso_(); ok(filas()[0].estado === 'emitida' && filas()[0].pdf_url && dig.certs.length === 1, '5 · si no vino el PDF, se baja aparte sin volver a emitir');
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.felProceso_(); const an = { uuid: 'UUID-1', confirmar: 'UUID-1', motivo: 'Datos equivocados' };
ok(!ctx.felRuta_('felAnular', an, null).ok && !ctx.felRuta_('felEstado', {}, { email: 'socio@ejemplo.com' }).ok, '5 · sin sesión o con la de otra persona: nada'); robotOk = true;
ok(ctx.felRuta_('felEstado', {}, null).ok && !ctx.felRuta_('felAnular', an, null).ok && !ctx.felRuta_('felResolver', { clave: 'x' }, null).ok && !dig.anuladas.length, '5 · el robot mira y corre, pero no anula ni resuelve'); robotOk = false;
ok(!ctx.felRuta_('felAnular', { uuid: 'UUID-1', motivo: 'Datos equivocados' }, JUAN).ok, '5 · anular pide confirmar el número');
ok(ctx.felRuta_('felAnular', an, JUAN).ok && dig.anuladas[0].Autorizacion === 'UUID-1' && filas()[0].estado === 'anulada', '5 · el administrador principal la anula'); ctx.felProceso_(); ok(dig.certs.length === 1, '5 · y no se vuelve a emitir sola');
ok(ctx.felRuta_('felReemitir', { codigo: 'HMX1', ajustes: { descripcion: 'Corregida' } }, JUAN).ok, '5 · volver a hacerla es otra decisión'); ctx.felProceso_(); ctx.felProceso_(); ok(dig.certs.length === 2 && nuc(1).Items[0].Description === 'Corregida' && dig.certs[1].ref !== dig.certs[0].ref, '5 · sale una vez, corregida y con otra referencia');
ok(!ctx.felRuta_('felReemitir', { codigo: 'HMX1' }, JUAN).ok, '5 · con una viva no se puede volver a hacer');
reset('encendido'); reserva('HMX1'); pide('HMX1'); ctx.felProceso_(); dig.anulaMal = true; ctx.felRuta_('felAnular', an, JUAN); ok(filas()[0].estado === 'anulando', '5 · anulación sin respuesta clara: queda por revisar');
reset('prueba'); reserva('HMX1'); pide('HMX1', { nombre: 'Pedro López' }); ctx.felProceso_(); robotOk = true; ctx.felRuta_('felAprobar', { codigo: 'HMX1', ajustes: { acepta_nombre: true } }, null); ctx.felProceso_(); ok(dig.certs.length === 1 && nuc().Buyer.Name === 'PRUEBA DE FACTURAS ANA MARIA' && filas().length === 1, '5 · una apartada aprobada sale en la próxima pasada, con el nombre de la SAT');
r = ctx.felRuta_('felEjemplo', {}, null); ok(r.ok && r.uuid === 'UUID-2', '5 · el ejemplo de Q100 sale en prueba'); props.FEL_MODO = 'encendido'; ok(!ctx.felRuta_('felEjemplo', {}, null).ok, '5 · y nunca en producción');
ok(!errores.some((e) => !/^fel: sin token/.test(e)), 'sin errores escondidos: ' + JSON.stringify([...new Set(errores)]));
process.exit(fallo);
