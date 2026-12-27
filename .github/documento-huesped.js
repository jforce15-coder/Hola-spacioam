/* Ningún huésped se queda trabado porque no se leyó la foto de su documento (26-dic-2026). Con dobles, sin red:
   1. servidor: el modelo no gasta en pensar el espacio de la respuesta; una respuesta cortada, rechazada o vacía pasa al
      siguiente modelo y, si ninguno responde, es un error nuestro y no una lectura;
   2. teléfono: «el lector falló», «hay tope» y «se cortó la conexión» no se confunden con «la foto no se lee», y con el
      lector caído no se gasta otra lectura;
   3. salida: desde el primer fallo, el botón principal es seguir con esa foto y escribir los datos, en los dos idiomas;
   4. equipo: al segundo fallo se anota una incidencia (una sola por reserva) y se cierra al terminar el registro;
   5. huéspedes: el número sale de la reserva hasta que el huésped toca otro.
   6. aviso: «enviado» solo si el servidor lo tomó.
   7. cupo: el mayor entre la capacidad del alojamiento y las personas de una reserva confirmada.
   node .github/documento-huesped.js apps-script */
process.env.SOLO_CARGAR = '1';
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), APP = path.join(DIR, '..', 'app');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { ctx, reset, ver } = require('./hoja-segura.js');
const lee = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
const sacar = (src, n) => { const m = new RegExp('\\n(async )?function ' + n + '\\([\\s\\S]*?\\n\\}').exec(src); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const FOTO = 'data:image/jpeg;base64,AAAA', BUENA = '{"is_document":true,"full_name":"Ana Inventada","id_number":"1","rotation":0,"legible":true}';

/* ── 1 · servidor ── */
let pedidos = [], modelo;
ctx.registrarUsoIA_ = () => {};
ctx.Session = { getScriptTimeZone: () => 'America/Guatemala' };
ctx.CFG_ = () => ({ SHEET_ID: 'x', DRIVE_FOLDER: 'y', ANTHROPIC_API_KEY: 'x' });
ctx.uf_ = (u, o) => { const p = JSON.parse(o.payload); pedidos.push(p); const r = modelo(p); return { getResponseCode: () => r.code || 200, getContentText: () => JSON.stringify(r) }; };
const texto = (t, stop) => ({ content: [{ type: 'text', text: t }], stop_reason: stop || 'end_turn' });
const lectura = (nivel) => { pedidos = []; return ctx.readDocument_({ media_type: 'image/jpeg', data: 'AAAA', prompt: 'p', nivel: nivel || '' }); };
// el doble se porta como la API: si nadie apaga el pensamiento, se come los 500 y la respuesta llega sin texto
const piensa = (p) => ((p.thinking && /^(disabled|between_tools)$/.test(p.thinking.type)) || (p.output_config && p.output_config.effort === 'low')
  ? texto(BUENA) : { content: [{ type: 'thinking', thinking: '' }], stop_reason: 'max_tokens' });
modelo = piensa;
let r = lectura(); ok(r.ok && /Ana/.test(r.text) && pedidos.length === 1, 'una foto nítida se lee a la primera: el modelo no gasta la respuesta en pensar');
r = lectura('avanzado'); ok(r.ok && /Ana/.test(r.text) && pedidos.length === 1, '«Intentar de nuevo» también se lee a la primera');
ok(pedidos[0].max_tokens === 500, 'el tope por lectura sigue en 500');
ok(JSON.stringify([ctx.iaSinPensar_('claude-haiku-5-5'), ctx.iaSinPensar_('claude-sonnet-5-5'), ctx.iaSinPensar_('claude-haiku-4-5')])
  === '[{"thinking":{"type":"disabled"}},{"thinking":{"type":"between_tools"}},{}]', 'cada modelo recibe solo el campo que acepta');
[['cortada', texto('{"is_document":true,"full_name":"An', 'max_tokens')], ['rechazada', { content: [], stop_reason: 'refusal' }], ['vacia', texto('')]].forEach(([n, malo]) => {
  modelo = (p) => (pedidos.length === 1 ? malo : texto(BUENA));
  r = lectura(); ok(r.ok && pedidos.length === 2, 'respuesta ' + n + ': la lee el siguiente modelo');
  modelo = () => malo;
  r = lectura(); ok(!r.ok && r.error === 'respuesta-' + n, 'respuesta ' + n + ' en todos: es un error, no una lectura');
});
const normal = (g) => ctx.normalizeHospitable_({ code: 'HMX1', guests: g }, {}).reservedGuests;
ok(normal({ total: 1, adult_count: 1, pet_count: 1 }) === 1 && normal({ adult_count: 2, child_count: 1 }) === 3 && normal({}) === 1, 'el número de huéspedes sale del total, o de adultos y niños; las mascotas no cuentan');

/* ── 2 · teléfono ── */
const P = lee('primitives.jsx');
let llamadas, responde, avisos, admin = '';
const tel = { console, JSON, String, Math, RegExp, Error, Promise, window: { Backend: { reservaActual: 'HMX1', isConnected: () => true,
  call: async (a, b) => { llamadas.push(b); const x = responde(llamadas.length); if (x instanceof Error) throw x; return { ok: true, text: x }; },
  reportProblem: async (x) => { avisos.push(x); return { ok: true }; } } },
  localStorage: { getItem: () => admin }, downscaleForAI: async (d) => d, rotateDataUrl: async (d) => d, enhanceForAI: async (d) => d, loadImg: async () => ({ width: 10, height: 5 }) };
vm.createContext(tel);
vm.runInContext(['motivoLectura', 'detalleLectura', 'readDocumentAI', 'readDocumentRobust', 'docSalida', 'avisarDocTrabado'].filter((n) => P.includes('function ' + n + '(')).map((n) => sacar(P, n)).join('\n') + '\n' + /\nconst DOC_FALLOS_AVISO = [^\n]*/.exec(P)[0], tel);
const lee1 = async (f) => { llamadas = []; responde = f; return tel.readDocumentRobust(FOTO); };

/* ── 3 · textos de verdad ── */
const D = lee('data.jsx'), T = ['es', 'en'].map((_, k) => { const t = {}; ['docInvalid', 'docInvalid2', 'docNotId', 'docServicio', 'docTope', 'docRed', 'docFallbackManual'].forEach((c) => {
  t[c] = JSON.parse([...D.matchAll(new RegExp('\\n    ' + c + ': ("(?:[^"\\\\]|\\\\.)*")', 'g'))][k][1]); }); return t; });

(async () => {
  for (const [msg, motivo] of [['rate-limit', 'tope'], ['timeout', 'red'], ['network-error', 'red'], ['anthropic HTTP 529: overloaded', 'servicio'], ['anthropic-failed', 'servicio'], ['code-invalid', 'servicio'], ['no-anthropic-key', 'servicio']]) {
    const x = await lee1(() => new Error(msg));
    ok(!x.ok && x.reason === motivo && llamadas.length === 1, msg + ' → «' + motivo + '», con una sola llamada');
  }
  let x = await lee1(() => 'no puedo ayudarte'); ok(x.reason === 'servicio', 'una respuesta sin datos es un fallo del lector, no de la foto');
  x = await lee1(() => '{"is_document":true,"full_name":Ana Inventada}');
  ok(x.reason === 'servicio' && x.detalle === 'json-roto', 'una respuesta mal armada deja un detalle fijo, sin nada de lo leído');
  x = await lee1(() => new Error('algo con Ana Inventada')); ok(x.detalle === 'otro', 'un error desconocido tampoco lleva su texto');
  x = await lee1(() => new Error('anthropic HTTP 529: overloaded')); ok(x.detalle === 'http-529', 'un error conocido sí dice cuál fue');
  x = await lee1(() => '{"is_document":true,"full_name":""}'); ok(x.reason === 'invalid' && llamadas.length === 2, 'una foto que de verdad no se lee sigue siendo «no se lee», con su segundo intento');
  x = await lee1(() => '{"is_document":false}'); ok(x.reason === 'notId' && llamadas.length === 1, 'una foto que no es un documento lo dice');
  x = await lee1(() => BUENA); ok(x.ok && x.name === 'Ana Inventada', 'una lectura buena llena los datos');

  T.forEach((t, k) => {
    const L = k ? 'inglés' : 'español', s = (e, rel) => tel.docSalida({ error: e, relectura: !!rel }, t);
    ok(['invalid', 'servicio', 'tope', 'red'].every((e) => s(e).principal === 'manual' && s(e, true).principal === 'manual'), L + ': desde el primer fallo lo principal es escribir los datos con esa foto');
    ok(new Set(['invalid', 'notId', 'servicio', 'tope', 'red'].map((e) => s(e).texto)).size === 5, L + ': cada caso tiene su texto');
    ok(['servicio', 'tope'].every((e) => s(e).texto.includes(k ? 'not your photo' : 'no es tu foto')), L + ': si falló el lector, no se culpa a la foto');
    ok(s('notId').principal === 'foto' && !s('tope').releer && s('invalid').releer && !s('invalid', true).releer && s('red', true).releer, L + ': «Intentar de nuevo» sale solo donde sirve');
  });

  /* ── 4 · equipo ── */
  avisos = []; const malo = { reason: 'servicio', detalle: 'timeout' };
  ok(!(await tel.avisarDocTrabado({}, 1, malo)) && !avisos.length, 'un fallo no avisa');
  ok((await tel.avisarDocTrabado({}, 2, malo)) && avisos.length === 1 && avisos[0].stage === 'documento', 'el segundo fallo avisa al equipo');
  await tel.avisarDocTrabado({ avisado: true }, 3, malo); admin = 'a@prueba.test'; await tel.avisarDocTrabado({}, 2, malo); admin = '';
  ok(avisos.length === 1, 'no repite, y no avisa si lo está llenando el equipo');
  tel.window.Backend.reportProblem = async () => ({ ok: true, local: true });
  ok(!(await tel.avisarDocTrabado({}, 2, malo)), 'si el aviso no salió por la red, queda para el siguiente fallo');

  reset(); let correos = []; ctx.sendMail_ = (a, asunto, cuerpo, html) => { correos.push(asunto + cuerpo + html); return true; }; ctx.adminEmails_ = () => 'equipo@prueba.test';
  const inc = (o) => ctx.reportProblem_(Object.assign({ code: 'HMX1', stage: 'documento', note: 'tope · rate-limit' }, o));
  ok(inc().ok && ver().Incidencias.filas.length === 2 && correos.length === 1 && /tope de lecturas/.test(correos[0]), 'queda en Seguimiento y sale el correo de siempre al equipo');
  ok(inc().duplicate && correos.length === 1, 'la misma reserva no avisa dos veces');
  ok(!inc({ code: 'NOEXISTE' }).ok && correos.length === 1, 'un código que no existe no manda nada');
  ok(ctx.listIncidents_().pending.length === 1, 'la incidencia sigue pendiente aunque la reserva exista');
  ver().Reservas.filas[1][10] = 'completo';
  ok(ctx.listIncidents_().pending.length === 0, 'se cierra sola cuando el huésped termina su registro');
  inc(); ok(correos.length === 1, 'con el registro ya completo no avisa');
  ver().Reservas.filas[1][10] = ''; correos = []; inc({ note: '<b>texto de afuera</b>' });
  ok(correos.length === 1 && !/texto de afuera/.test(correos[0]), 'al correo no entra el texto que manda el teléfono');

  /* refuerzos de la incidencia */
  const filas = () => ver().Incidencias.filas.slice(1), I = ctx.SCHEMA_.Incidencias, col = (k) => filas()[0][I.indexOf(k)];
  reset(); inc({ note: 'servicio · Ana Inventada 1234' }); ok(col('note') === 'servicio', 'en la hoja solo entra un detalle de la lista');
  reset(); inc({ note: 'servicio · http-529' }); ok(col('note') === 'servicio · http-529', 'y el detalle conocido se conserva');
  reset(); inc({ code: ' hm-x 1 ' }); ok(col('code') === 'HMX1', 'se guarda el código de la reserva, no el que mandó el teléfono');
  reset(); inc({ device: 'x'.repeat(5000) }); ok(col('device').length === 200, 'el aparato se guarda corto');
  let puesto = false, ocupado = false; const pasos = [];
  ctx.LockService = { getScriptLock: () => ({ waitLock() { if (ocupado) throw new Error('ocupado'); puesto = true; }, tryLock: () => true, releaseLock() { puesto = false; } }) };
  ctx.sendMail_ = () => { pasos.push('correo ' + puesto); return true; };
  const agregar = ctx.agregarFila_; ctx.agregarFila_ = (h, f) => { pasos.push('fila ' + puesto); return agregar(h, f); };
  reset(); inc(); ctx.reportProblem_({ code: 'PERDIDO1', stage: 'quick' });
  ok(pasos.join() === 'fila true,correo false,fila true,correo false', 'se guarda dentro del candado y el correo sale fuera');
  inc(); ok(!puesto, 'una repetida suelta el candado');
  reset(); ocupado = true; ok(!inc().ok && !filas().length, 'sin candado no guarda ni dice que guardó'); ocupado = false;
  const guardado = {}; ctx.CacheService = { getScriptCache: () => ({ get: (k) => guardado[k] || null, put: (k, v) => { guardado[k] = v; }, remove() {} }) };
  reset(); pasos.length = 0; for (let i = 0; i < 25; i++) ctx.reportProblem_({ code: 'PERDIDO' + i, stage: 'quick' });
  ok(filas().length === 25 && pasos.filter((p) => /^correo/.test(p)).length === 10, 'reserva no encontrada: pasado el tope por hora, guarda sin mandar correo');
  inc(); ok(pasos.filter((p) => /^correo/.test(p)).length === 11, 'ese tope no calla el aviso de un documento');
  Object.keys(guardado).forEach((k) => delete guardado[k]);
  const cartas = []; ctx.sendMail_ = (a, asunto, cuerpo, html) => { cartas.push(html); return true; }; let esperas = 0;
  const candado = ctx.LockService; ctx.LockService = { getScriptLock: () => { const l = candado.getScriptLock(); return Object.assign({}, l, { waitLock() { esperas++; } }); } };
  reset(); const res = []; for (let i = 0; i < 40; i++) res.push(ctx.reportProblem_({ code: 'PERDIDO' + i, stage: 'quick' }));
  ok(filas().length === 30 && res.filter((x) => x.ok).length === 30 && res[30].error === 'tope', 'reserva no encontrada: también las filas tienen tope por hora, y pasado el tope no dice que guardó');
  ok(esperas === 30, 'el tope se revisa antes de tomar el candado');
  ok(cartas.length === 10 && cartas.map((h) => /hay más en Seguimiento/.test(h)).join() === Array(9).fill(false).concat(true).join(), 'solo el último correo de la hora dice que hay más en Seguimiento');
  ok(inc().ok && filas().length === 31, 'el tope de filas no calla el aviso de un documento');
  r = ctx.reportProblem_({ code: 'perdido 3', stage: 'quick' });
  ok(r.ok && r.duplicate && filas().length === 31 && esperas === 31, 'con el cupo de avisos lleno, un código que ya estaba anotado recibe que sí lo tenemos');
  ok(/Pasados 30 avisos en la hora ya no se guardan/.test(cartas[9]), 'el último correo dice que pasados 30 ya no se guardan');
  ctx.LockService = candado; Object.keys(guardado).forEach((k) => delete guardado[k]);
  reset(); ok(!ctx.reportProblem_({ code: 'A'.repeat(41), stage: 'quick' }).ok && !filas().length && ctx.reportProblem_({ code: 'A'.repeat(40), stage: 'quick' }).ok, 'un código demasiado largo no entra');

  /* ── 5 · cuántos huéspedes ── */
  const O = lee('screens-onboarding.jsx'); vm.runInContext((/\nfunction cupoDe\([^\n]*/.exec(O) || ['\nfunction cupoDe(r) { return r.maxCapacity; }'])[0] + sacar(O, 'cuentaHuespedes') + sacar(O, 'countElegidoDe'), tel);
  const c = tel.cuentaHuespedes, e = tel.countElegidoDe;
  ok(c({ count: 2 }, { reservedGuests: 1 }) === 1, 'la reserva cambió de 2 a 1: se pide un solo documento');
  ok(c({ count: 2, countElegido: true }, { reservedGuests: 1 }) === 2, 'si el huésped eligió 2, se respeta');
  ok(c({ count: 1 }, { reservedGuests: 3 }) === 3 && c({}, {}) === 1, 'sin elegir, manda la reserva');
  ok(!e({ count: 2, docs: [{ name: 'Ana' }, {}] }, { reservedGuests: 1 }) && e({ count: 2, docs: [{ name: 'Ana' }, { name: 'Luis' }] }, { reservedGuests: 1 }), 'un borrador de antes conserva el número solo si ya llenó a todos');

  /* ── 6 · «Notificar al equipo» dice la verdad ── */
  const avisa = async (respuestas) => { const estados = []; let n = 0;
    await vm.runInContext('(async (Backend, setReport, code, tried, stage, setTimeout) => { ' + /const notifyHost = [\s\S]*?\n  \};/.exec(O)[0] + ' await notifyHost(); await null; await null; await null; })', tel)(
      { reportProblem: async () => { const x = respuestas[n++]; if (x instanceof Error) throw x; return x; } }, (e) => estados.push(e), 'PERDIDO1', '', 'quick', (f) => f());
    return estados.join() + ' ' + n; };
  const LOCAL = { ok: true, local: true };
  ok(await avisa([{ ok: true }]) === 'sending,sent 1', 'si el servidor lo tomó, dice enviado');
  ok(await avisa([LOCAL, { ok: true }]) === 'sending,sent 2', 'si quedó solo en el teléfono, reintenta una vez');
  ok(await avisa([LOCAL, LOCAL]) === 'sending,failed 2' && await avisa([new Error('x'), new Error('x')]) === 'sending,failed 2', 'si no sale, nunca dice enviado');
  ok([/chat de tu reserva/, /reservation chat/].every((x) => x.test(D)), 'y le dice que nos escriba por el chat de su reserva, en los dos idiomas');

  /* ── 7 · cupo: una reserva de 7 en un alojamiento de 6 ── */
  const res7 = (o, g) => ctx.normalizeHospitable_(Object.assign({ code: 'HMX7', guests: g || { total: 7, adult_count: 6, child_count: 1 }, properties: [{ id: 'p', name: 'Casa Inventada', capacity: { max: 6 } }],
    reservation_status: { current: { category: 'accepted' } } }, o), {});
  const est = (c) => ({ reservation_status: { current: { category: c } } });
  ok(res7().cupo === 7 && res7().maxCapacity === 6, 'confirmada para 7 (6 adultos y 1 niño) en un alojamiento de 6: el cupo es 7 y la capacidad no cambia');
  ok(res7({}, { total: 6, adult_count: 6, child_count: 1 }).cupo === 7, 'si el total deja fuera al niño, cuenta igual');
  ok(['request', 'cancelled', 'not accepted', 'unknown', ''].every((x) => res7(est(x)).cupo === 6) && res7({}, { total: 2 }).cupo === 6, 'sin confirmar o sin dato, y con menos personas, vale la capacidad');
  ctx.CacheService = { getScriptCache: () => ({ get: () => null, put() {}, remove() {} }) };
  reset(); const H = ctx.SCHEMA_.Reservas; ctx.syncReservasSheet_([res7()]);
  const dela = () => ctx.findReservation_({ code: 'HMX7', cupo: 50, reservedGuests: 50, maxCapacity: 50 }).reservation;
  ok(dela().cupo === 7 && dela().maxCapacity === 6 && ctx.listFromSheet_().find((x) => x.code === 'HMX7').cupo === 7, 'la reserva guardada en la hoja da el mismo cupo, y lo que mande el teléfono no lo cambia');
  const fila7 = ver().Reservas.filas.find((f) => f[0] === 'HMX7'); fila7[H.indexOf('reservation_status')] = ''; ok(dela().cupo === 6, 'una fila sin estado se queda con la capacidad');
  ok(c({}, { reservedGuests: 7, maxCapacity: 6, cupo: 7 }) === 7 && c({ count: 40, countElegido: true }, { reservedGuests: 7, maxCapacity: 6, cupo: 7 }) === 7, 'el formulario pide a los 7, y no pasa del cupo aunque el borrador diga más');
  ok(c({}, { reservedGuests: 7, maxCapacity: 6 }) === 7 && c({ count: 2, countElegido: true }, { reservedGuests: 7, maxCapacity: 6 }) === 2, 'sin cupo del servidor no se recorta a nadie');
  ok([/capacityReached: "[^"]*chat de tu reserva/, /capacityReached: "[^"]*reservation chat/].every((x) => x.test(D)), 'al llegar al máximo dice que nos escriba por el chat de su reserva, en los dos idiomas');

  /* a la recepción le llegan todos */
  const siete = Array.from({ length: 7 }, (_, i) => ({ name: 'Persona Inventada ' + (i + 1), id: 'ID' + i, main: !i }));
  const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'); let hechos = '', meta7, lista7;
  vm.runInContext(sacar(cod, 'buildRegistrationPdf_').replace('buildRegistrationPdf_', 'pdfDeVerdad_'), ctx);
  Object.assign(ctx.Utilities, { newBlob: (h) => { hechos = h; return { getAs: () => ({ setName: () => ({}) }) }; } });
  ctx.buildRegistrationPdf_ = ctx.pdfDeVerdad_; ctx.notifyStation_ = (m, g) => { meta7 = m; lista7 = g; return { ok: true }; };
  reset(); ver().Reservas.filas[1] = ['HMX1', 'Casa Inventada', '', '2020-01-01', '2020-01-04', '', '', 7, 6, '', '', '', '', '', '', 'accepted'];
  ctx.submitForm_({ reservation: { code: 'HMX1', propertyName: 'Casa Inventada', checkin: '2020-01-01', checkout: '2020-01-04', maxCapacity: 50, cupo: 50 }, form: { booker: { type: 'self' }, guests: siete, contact: {}, count: 7 } });
  const carta = lista7 && ctx.stationMailContent_(meta7, lista7), guardado7 = ctx.getRegistrationScan_('HMX1').record;
  ok(carta && /Huéspedes registrados: 7/.test(carta.text) && /Personas autorizadas: 7/.test(carta.text) && !/Capacidad/.test(carta.text + hechos) && /Personas autorizadas/.test(hechos) && siete.every((g) => hechos.includes(g.name)), 'el correo a la recepción dice 7 personas autorizadas y su PDF los nombra a todos');
  ok(/Capacidad: hasta 6/.test(ctx.stationMailContent_({ maxCapacity: 6, cupo: 6 }, siete.slice(0, 2)).text), 'con el cupo de siempre sigue diciendo la capacidad');
  reset(); ctx.syncReservasSheet_([res7()]); ver().Formularios.filas.push(['', 'HMX7', 'Casa Inventada']);
  ok(/Personas autorizadas: 7/.test(ctx.stationMailContent_(ctx.metaForCode_('HMX7'), siete).text), 'lo que sale programado o se reenvía dice lo mismo');
  ok(guardado7.guests.length === 7 && guardado7.count === 7, 'y lo guardado, con lo que se reenvía, también tiene a los 7');
  process.exit(fallo);
})().catch((err) => { console.log('::error::' + err.stack); process.exit(1); });
