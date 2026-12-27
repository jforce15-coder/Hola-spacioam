/* El registro toma los datos de la reserva del servidor (27-dic-2026). Con dobles, sin red:
   1. propiedad, apartamento, fechas y cupo salen de la hoja, también en la carta y el correo a la recepción;
   2. una reserva recién hecha se busca en Hospitable antes de decir que no; una puesta a mano en la hoja vale igual;
   3. un código que no existe no se guarda, y queda en Seguimiento;
   4. con Hospitable caído o a medias se guarda «por comprobar» y sale solo cuando la reserva aparece;
   5. más personas que el cupo: se guarda y el equipo se entera; la lista tiene un límite;
   6. el teléfono no repite un código que no existe y espera si el servidor sigue buscando.
   7. búsquedas en Hospitable: un cupo por hora entre todos, por peso; lo que está en la hoja no lo usa; la lista se limpia sola.
   8. borradores: se guardan con la reserva en la hoja, con un límite de fotos; si no, el texto queda en el teléfono.
   node .github/registro-servidor.js apps-script */
process.env.SOLO_CARGAR = '1';
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script'), APP = path.join(DIR, '..', 'app');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const { ctx, reset, ver } = require('./hoja-segura.js');
const prueba = (m, f) => { try { ok(f(), m); } catch (e) { ok(false, m + ' → ' + e.message); } };

/* Hospitable de mentira: `modo` dice cómo responde. Corre listReservations_ de verdad. */
let modo = 'bien', enHospitable = [], pedidos = 0, cartas = [], recepcion = [], cache = {}, props = {};
const DIA = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
ctx.CFG_ = () => ({ SHEET_ID: 'x', DRIVE_FOLDER: 'y', RETENTION_MONTHS: 3, HOSPITABLE_TOKEN: 'x' });
ctx.hosFetch_ = () => (modo === 'caido' ? { code: 503, json: {} } : { code: 200, json: { data: [{ id: 'p1', name: 'Casa Inventada', capacity: { max: 6 } }] } });
ctx.hosFetchAll_ = (urls) => { pedidos++; return urls.map((u, i) => (modo === 'medias' && i ? { code: 500, json: {} } : { code: 200, json: { data: i ? [] : enHospitable } })); };
ctx.snapshotRead_ = () => null; ctx.snapshotWriteList_ = () => {}; ctx.allStoredPhotos_ = () => ({});
ctx.Session = { getScriptTimeZone: () => 'America/Guatemala' };
ctx.Utilities.sleep = () => {};
ctx.CacheService = { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) };
ctx.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => props }) };
ctx.sendMail_ = (a, asunto, texto, html) => { cartas.push({ a, asunto, html: String(html || '') }); return true; };
ctx.adminEmails_ = () => 'equipo@prueba.test'; ctx.guestWelcomeContent_ = (m) => ({ subject: 'Bienvenida ' + m.propertyName, text: '', html: '' });
ctx.contactsFor_ = (p) => ({ emails: ['recepcion de ' + p], whatsapps: [] });
ctx.notifyStation_ = (m, g, pdf, a) => { recepcion.push({ m, g, a: a[0], texto: ctx.stationMailContent_(m, g).text, pdf }); return { ok: true }; };
ctx.notifyWhatsApp_ = () => ({ ok: false, error: 'sin-numeros' });
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'); let hecho = '';
vm.runInContext(/\nfunction buildRegistrationPdf_\([\s\S]*?\n\}/.exec(cod)[0], ctx);
ctx.Utilities.newBlob = (h) => { hecho = String(h); return { getAs: () => ({ setName: () => ({ html: String(h) }) }) }; };

const FILA = (code, o) => { o = Object.assign({ casa: 'Casa Inventada', apto: '12', ci: DIA(-1), co: DIA(2), n: 2, cap: 4, st: 'accepted' }, o); return [code, o.casa, o.apto, o.ci, o.co, 'Ana', 'Inventada', o.n, o.cap, '', '', '', '', '', '', o.st]; };
const nueva = (filas) => { reset(); cache = {}; props = {}; cartas = []; recepcion = []; pedidos = 0; modo = 'bien'; enHospitable = []; hecho = ''; ver().Reservas.filas.splice(1); (filas || []).forEach((f) => ver().Reservas.filas.push(f)); };
const gente = (n) => Array.from({ length: n }, (_, i) => ({ name: 'Persona Inventada ' + (i + 1), id: 'ID' + i, main: !i }));
const manda = (code, n, meta) => ctx.submitForm_({ reservation: Object.assign({ code, propertyName: 'Otra Casa', apartment: '99', checkin: '2020-01-01', checkout: '2020-01-09', maxCapacity: 50, cupo: 50 }, meta), form: { booker: { type: 'self' }, guests: gente(n || 2), contact: { email: 'ana@ejemplo.com' }, count: n || 2 } });
const F = () => ver().Formularios.filas.slice(1), H = () => ver().Huespedes.filas.slice(1), avisos = () => cartas.filter((c) => c.a === 'equipo@prueba.test');
const HOS = (code, o) => Object.assign({ id: code, code, property_id: 'p1', check_in: DIA(-1), check_out: DIA(2), guests: { total: 2 }, reservation_status: { current: { category: 'accepted' } } }, o);

/* una pasada de quickSync, y el reloj movido */
const pasada = () => { const n = ctx.regPorComprobarRevisar_(); ctx.regRecepcionEnviar_(); if (ctx.regPorComprobarBuscar_) ctx.regPorComprobarBuscar_(); return n; };
const RELOJ = Date.now; const hace = (ms) => { const l = JSON.parse(props.REG_POR_COMPROBAR); l.forEach((x) => { x.t -= ms; }); props.REG_POR_COMPROBAR = JSON.stringify(l); };
const enLista = () => JSON.parse(props.REG_POR_COMPROBAR || '[]').length, R = () => ver().RecepcionProgramada.filas.slice(1), MIN = 60000, DOC = (k) => ver().Documentos.filas.slice(1).map((d) => d[k]);
const pend = (code, filaRes) => { nueva(); modo = 'caido'; manda(code); if (filaRes) ver().Reservas.filas.push(FILA(code, filaRes)); };

/* 1 */
prueba('lo guardado sale de la reserva, no de lo que manda el teléfono', () => { nueva([FILA('HMA1')]); const r = manda('hm-a1');
  return r.ok && F().length === 1 && F()[0].slice(1, 6).join() === ['HMA1', 'Casa Inventada', '12', DIA(-1), DIA(2)].join() && H().every((h) => h[2] === '12' && h[3] === DIA(-1)) && pedidos === 0; });
prueba('la recepción y la bienvenida son las de la propiedad de la reserva', () => recepcion.length === 1 && recepcion[0].a === 'recepcion de Casa Inventada' && cartas.some((c) => c.a === 'ana@ejemplo.com' && c.asunto === 'Bienvenida Casa Inventada'));
prueba('el teléfono manda cupo 50, y la carta y el correo dicen el de la hoja', () => /Capacidad: hasta 4/.test(recepcion[0].texto) && /hasta 4/.test(hecho) && !/50/.test(recepcion[0].texto) && !/Personas autorizadas/.test(hecho));
prueba('un reenvío no duplica nada y sale otra vez', () => { manda('HMA1'); return F().length === 1 && H().length === 2 && recepcion.length === 2; });
prueba('una reserva que llega en unos días queda programada con su fecha de verdad', () => { nueva([FILA('HMA2', { ci: DIA(9), co: DIA(12) })]); manda('HMA2');
  return !recepcion.length && ver().RecepcionProgramada.filas[1].slice(0, 3).join() === ['HMA2', 'Casa Inventada', DIA(9)].join(); });
/* 2 */
prueba('una reserva recién hecha se busca en Hospitable y entra completa', () => { nueva(); enHospitable = [HOS('HMN1')]; const r = manda('HMN1');
  return r.ok && !r.porComprobar && F()[0][2] === 'Casa Inventada' && F()[0][18] === 'completo' && recepcion.length === 1 && ver().Reservas.filas[1][10] === 'completo'; });
prueba('si la hoja estaba ocupada al sincronizar, también', () => { nueva(); enHospitable = [HOS('HMN2')]; const s = ctx.syncReservasSheet_; let veces = 0; ctx.syncReservasSheet_ = (l) => (veces++ ? s(l) : { busy: true });
  let r; try { r = manda('HMN2'); } finally { ctx.syncReservasSheet_ = s; } return r.ok && !r.porComprobar && ver().Reservas.filas[1][10] === 'completo'; });
prueba('una reserva puesta a mano en la hoja vale, aunque Hospitable esté caído', () => { nueva([FILA('DIRECTA 01', { n: '', cap: '', st: '' })]); modo = 'caido'; const r = manda('directa01', 3);
  return r.ok && !r.porComprobar && F()[0][1] === 'DIRECTA 01' && recepcion.length === 1 && !avisos().length; });
prueba('si la hoja no responde, vale la copia de Drive', () => { nueva(); const b = ctx.findInReservasSheet_, sn = ctx.snapshotRead_; ctx.findInReservasSheet_ = () => { throw new Error('tarda'); };
  ctx.snapshotRead_ = () => ({ list: [{ code: 'HMS1', propertyName: 'Casa Inventada', apartment: '12', checkin: DIA(-1), checkout: DIA(2), maxCapacity: 4, cupo: 4 }] });
  let r; try { r = manda('HMS1'); } finally { ctx.findInReservasSheet_ = b; ctx.snapshotRead_ = sn; } return r.ok && F()[0][2] === 'Casa Inventada' && recepcion.length === 1; });
/* 3 */
prueba('un código que no existe no se guarda ni sale a nadie, y queda en Seguimiento', () => { nueva(); const r = manda('NOEXISTE1');
  return r.ok === false && r.error === 'code-invalid' && !F().length && !H().length && !recepcion.length && !cartas.some((c) => c.a !== 'equipo@prueba.test') && ver().Incidencias.filas.length === 2; });
prueba('al repetirlo no se vuelve a buscar ni se anota dos veces', () => { const antes = pedidos; manda('NOEXISTE1'); return antes > 0 && pedidos === antes && ver().Incidencias.filas.length === 2; });
prueba('sin código, o con uno larguísimo, ni se busca', () => { nueva(); return !manda('').ok && !manda('A'.repeat(41)).ok && pedidos === 0 && !F().length; });
prueba('un reintento mientras se busca no abre otra búsqueda', () => { nueva(); cache.reg_busca_HMB1 = '1'; const r = manda('HMB1'); return r.error === 'buscando' && pedidos === 0; });
/* 4 */
['caido', 'medias'].forEach((m) => prueba('Hospitable ' + (m === 'caido' ? 'caído' : 'a medias') + ': se guarda «por comprobar», avisa al equipo y espera', () => { nueva(); modo = m; const r = manda('HMP1');
  return r.ok && r.porComprobar && F()[0][18] === 'por comprobar' && H().length === 2 && !recepcion.length && cartas.length === 1 && cartas[0].a === 'equipo@prueba.test'; }));
prueba('mientras la reserva no aparezca, se queda guardado', () => ctx.regPorComprobarRevisar_() === 0 && F()[0][18] === 'por comprobar');
prueba('cuando aparece, se completa con sus datos y sale una sola vez', () => { ver().Reservas.filas.push(FILA('HMP1')); const n = pasada(); const otra = pasada();
  return n === 1 && otra === 0 && F()[0].slice(1, 6).join() === ['HMP1', 'Casa Inventada', '12', DIA(-1), DIA(2)].join() && F()[0][18] === 'completo' && H().every((h) => h[2] === '12') && ver().Reservas.filas[1][10] === 'completo'
    && recepcion.length === 1 && recepcion[0].a === 'recepcion de Casa Inventada' && recepcion[0].g.length === 2 && /Capacidad: hasta 4/.test(recepcion[0].texto) && cartas.filter((c) => c.a === 'ana@ejemplo.com').length === 1; });
prueba('la lista por comprobar tiene límite', () => { nueva(); modo = 'caido'; const r = Array.from({ length: 52 }, (_, i) => manda('HMQ' + i, 1)); return r.filter((x) => x.ok).length === 50 && r[51].error === 'ocupado' && F().length === 50; });
prueba('si no se pudo guardar por comprobar, no dice que sí', () => { nueva(); modo = 'caido'; const g = ctx.submitFormSave_; ctx.submitFormSave_ = () => { throw new Error('x'); }; let r; try { r = manda('HMP2'); } finally { ctx.submitFormSave_ = g; } return r.ok === false; });
prueba('si el correo de la recepción falla, se reintenta en la pasada siguiente', () => { pend('HMR1', {}); const bien = ctx.notifyStation_; ctx.notifyStation_ = () => ({ ok: false, error: 'x' });
  try { pasada(); } finally { ctx.notifyStation_ = bien; } const antes = recepcion.length, estado = R()[0][3]; pasada(); pasada(); return antes === 0 && estado === 'pendiente' && recepcion.length === 1 && R()[0][3] === 'enviado' && R().length === 1; });
prueba('y deja de intentarlo a las 6 veces', () => { pend('HMR2', {}); const bien = ctx.notifyStation_; let n = 0; ctx.notifyStation_ = () => { n++; return { ok: false, error: 'x' }; };
  try { for (let i = 0; i < 9; i++) pasada(); } finally { ctx.notifyStation_ = bien; } return n === 6 && R()[0][3] === 'error'; });
prueba('si la pasada se corta antes de terminar, la siguiente la completa', () => { pend('HMR3', {}); const m = ctx.markReservaStatus_; ctx.markReservaStatus_ = () => { throw new Error('corte'); };
  try { ctx.regPorComprobarRevisar_(); } catch (e) {} finally { ctx.markReservaStatus_ = m; } const quedo = enLista() === 1 && F()[0][18] === 'por comprobar' && R()[0][3] === 'pendiente';
  pasada(); return quedo && enLista() === 0 && F()[0][18] === 'completo' && R().length === 1 && recepcion.length === 1; });
prueba('un envío cortado a la mitad se retoma a los 15 minutos, no antes', () => { pend('HMR4', {}); ctx.regPorComprobarRevisar_(); const f = R()[0]; f[3] = 'enviando'; f[7] = 'intento 1'; f[6] = new Date(RELOJ() - 5 * MIN).toISOString(); ctx.regRecepcionEnviar_(); const antes = recepcion.length;
  f[6] = new Date(RELOJ() - 16 * MIN).toISOString(); ctx.regRecepcionEnviar_(); return antes === 0 && recepcion.length === 1; });
prueba('una fila «enviando» de antes, sin hora, no se toca', () => { nueva([FILA('HMR5')]); manda('HMR5'); const f = R()[0]; f[3] = 'enviando'; f[6] = ''; f[7] = ''; ctx.regRecepcionEnviar_(); return recepcion.length === 1; });
prueba('un código recién anotado sin filas se queda en la lista; a los 15 minutos sale', () => { nueva([FILA('HMR6')]); ctx.regPorComprobarPoner_('HMR6'); pasada(); const antes = enLista(); hace(16 * MIN); pasada(); return antes === 1 && enLista() === 0; });
prueba('las fotos: en la duda, 3 meses desde hoy; al completar, desde la salida de verdad', () => { nueva(); modo = 'caido'; const mes = (d) => new Date(d).toISOString().slice(0, 10);
  ctx.submitForm_({ reservation: { code: 'HMR7', checkout: '2020-01-09' }, form: { guests: [{ name: 'Persona Inventada', main: true, docImage: 'data:image/jpeg;base64,xx' }] } }); const antes = mes(DOC(8)[0]); ver().Reservas.filas.push(FILA('HMR7', { co: '2099-02-10' })); pasada();
  return antes === mes(ctx.checkoutPlusMonths_('', 3)) && mes(DOC(8)[0]) === '2099-05-10' && DOC(9)[0] === false; });
prueba('a los 30 días sin aparecer, el equipo se entera una vez y no se borra nada', () => { pend('HMR8'); cartas = []; hace(29 * 1440 * MIN); pasada(); const antes = cartas.length; hace(2 * 1440 * MIN); pasada(); pasada(); return antes === 0 && avisos().length === 1 && enLista() === 0 && F().length === 1 && H().length === 2; });
prueba('si ya entró un registro más nuevo, el viejo se cierra sin salir', () => { pend('HMR9', {}); F()[0][0] = new Date(RELOJ() - 8 * 60 * MIN).toISOString(); H().forEach((h) => { h[0] = F()[0][0]; }); manda('HMR9', 3); const antes = recepcion.length, bienv = cartas.filter((c) => c.a === 'ana@ejemplo.com').length; pasada();
  const g = ctx.getRegistrationScan_('HMR9').record.guests; return antes === 1 && recepcion.length === 1 && cartas.filter((c) => c.a === 'ana@ejemplo.com').length === bienv && F()[0][18] === 'reemplazado' && F()[1][18] === 'completo' && g.length === 3 && enLista() === 0; });
['HMG1', 'HMG2'].forEach((c, i) => prueba(i ? 'si no se guardó pero salió a la recepción, sigue como antes' : 'si no se guardó y el envío era para después, no dice que quedó', () => { nueva([FILA(c, i ? {} : { ci: DIA(9), co: DIA(12) })]); const g = ctx.submitFormSave_; ctx.submitFormSave_ = () => { throw new Error('x'); }; let r; try { r = manda(c); } finally { ctx.submitFormSave_ = g; }
  return i ? r.ok && recepcion.length === 1 : r.ok === false && r.error === 'no-guardado' && !cartas.length; }));
prueba('la bienvenida va a un solo correo válido', () => ['a@ejemplo.com,b@ejemplo.com', 'a@ejemplo.com b@ejemplo.com', 'nada'].every((c) => { nueva([FILA('HMW1')]); const r = ctx.submitForm_({ reservation: { code: 'HMW1' }, form: { guests: gente(1), contact: { email: c } } }); return r.ok && !cartas.length; })
  && (() => { nueva([FILA('HMW1')]); ctx.submitForm_({ reservation: { code: 'HMW1' }, form: { guests: gente(1), contact: { email: ' Ana@Ejemplo.com ' } } }); return cartas.length === 1; })());

prueba('si algo falla siempre al completar, 10 pasadas no repiten ningún correo', () => { pend('HMK1', {}); const antes = cartas.length, m = ctx.markReservaStatus_; ctx.markReservaStatus_ = () => { throw new Error('corte'); };
  try { for (let i = 0; i < 10; i++) pasada(); } finally { ctx.markReservaStatus_ = m; } const cero = recepcion.length === 0 && cartas.length === antes && R().length === 1 && R()[0][3] === 'pendiente'; pasada(); return cero && recepcion.length === 1; });
prueba('una reserva cancelada se cierra sin enviar; si la hoja no se lee, sale', () => { nueva([FILA('HMK2', { ci: DIA(9), co: DIA(12) })]); manda('HMK2'); R()[0][2] = DIA(0); ver().Reservas.filas[1][15] = 'cancelled'; const T = ctx.regRecepcionEsHora_; ctx.regRecepcionEsHora_ = () => true; const b = ctx.findInReservasSheet_; let a, c;
  try { pasada(); a = recepcion.length === 0 && R()[0][3] === 'cancelada'; R()[0][3] = 'pendiente'; ctx.findInReservasSheet_ = () => { throw new Error('tarda'); }; pasada(); c = recepcion.length === 1 && R()[0][3] === 'enviado'; } finally { ctx.regRecepcionEsHora_ = T; ctx.findInReservasSheet_ = b; } return a && c; });
prueba('salen primero los que menos se han intentado', () => { nueva([0, 1, 2, 3, 4, 5].map((i) => FILA('HMQ' + i))); [0, 1, 2, 3, 4, 5].forEach((i) => manda('HMQ' + i)); R().forEach((f, i) => { f[3] = 'pendiente'; f[7] = i < 5 ? 'intento 2: x' : ''; }); recepcion = []; ctx.regRecepcionEnviar_(); return recepcion.length === 5 && recepcion[0].m.code === 'HMQ5'; });
prueba('al acabarse los intentos, el equipo recibe un correo y lo ve en el panel hasta que lo cierre', () => { nueva([FILA('HMK3')]); manda('HMK3'); R()[0][3] = 'pendiente'; cartas = []; const bien = ctx.notifyStation_; ctx.notifyStation_ = () => ({ ok: false, error: 'x' }); let antes; try { for (let i = 0; i < 5; i++) pasada(); antes = avisos().length; for (let i = 0; i < 4; i++) pasada(); } finally { ctx.notifyStation_ = bien; }
  const p = ctx.listIncidents_().pending; return antes === 0 && avisos().length === 1 && p.length === 1 && p[0].stage === 'recepcion' && p[0].code === 'HMK3' && ctx.adminAlerts_().incidents === 1; });
prueba('esa alerta no se puede crear desde el teléfono', () => { nueva(); ctx.reportProblem_({ code: 'NOESTA', stage: 'recepcion' }); ctx.reportProblem_({ code: 'NOESTB', stage: 'registro' }); return ctx.listIncidents_().pending.every((p) => !p.stage); });

/* 5 */
prueba('un cupo de 1 sí avisa; sin dato en la hoja, no', () => { nueva([FILA('HMU1', { n: 1, cap: 1 }), FILA('HMU2', { n: '', cap: '' })]); manda('HMU2', 2); const sin = avisos().length; manda('HMU1', 2); return sin === 0 && avisos().length === 1 && /hasta 2/.test(recepcion[0].texto); });
prueba('más personas que el cupo: se guarda todo, sale a la recepción y el equipo se entera una vez', () => { nueva([FILA('HMC1')]); manda('HMC1', 6); manda('HMC1', 6);
  return H().length === 6 && recepcion[0].g.length === 6 && avisos().length === 1 && /Más personas que el cupo/.test(avisos()[0].asunto) && !/Persona Inventada/.test(avisos()[0].html); });
prueba('una reserva confirmada para 7 en un alojamiento de 6 no avisa', () => { nueva([FILA('HMC2', { n: 7, cap: 6 })]); manda('HMC2', 7); return H().length === 7 && !avisos().length && /Personas autorizadas: 7/.test(recepcion[0].texto); });
prueba('la lista tiene un límite', () => { nueva([FILA('HMC3')]); manda('HMC3', 500); return H().length === 40 && F()[0][15] === 40 && avisos().length === 1; });
prueba('una lista mal armada no tumba el registro', () => { nueva([FILA('HMC4')]); return ctx.submitForm_({ reservation: { code: 'HMC4' }, form: { guests: 'x' } }).ok && F().length === 1; });

/* 7 */
const busca = (code, sync) => ctx.findReservation_({ code, sync });
const llenar = (t) => { let n = 0; while (n < 99 && busca('LLENA' + (t || '') + n, t || 'quick').error !== 'tope') n++; return n; }, INC = () => ver().Incidencias.filas.slice(1), H60 = (f) => { const D0 = ctx.Date; ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(RELOJ() + 60 * MIN); } static now() { return RELOJ() + 60 * MIN; } }; try { return f(); } finally { ctx.Date = D0; } };
const llenaReg = () => { let n = 0; while (n < 99 && !manda('NOHAY' + n).porComprobar) n++; return n; };
prueba('por hora: 60 de peso, la rápida 2 y la amplia 5', () => { nueva(); const solas = llenar('quick'); nueva(); const amplias = llenar('deep'), rapidas = llenar('quick'); return solas === 30 && amplias === 6 && rapidas === 15; });
prueba('pasado el cupo no se le pide nada a Hospitable, y dice hasta dónde seguir', () => { const van = pedidos, a = busca('NOESTAC', 'quick'), b = busca('NOESTAC', 'deep'); return pedidos === van && a.error === 'tope' && a.canSync === 'quick' && b.error === 'tope' && b.canSync === 'deep'; });
prueba('enviar el registro tiene su cupo aparte: 5 búsquedas', () => { const r = manda('NOHAYX'); nueva(); const n = llenaReg(); return r.error === 'code-invalid' && n === 5 && busca('NOESTAD', 'quick').error === 'not-found'; });
prueba('al llenarse, el equipo recibe un solo correo', () => { nueva(); llenar('quick'); llenar('deep'); return avisos().filter((c) => /muchas búsquedas/i.test(c.asunto)).length === 1; });
prueba('sin candado pasan las rápidas y no las amplias', () => { nueva(); const L = ctx.LockService; ctx.LockService = { getScriptLock: () => ({ tryLock: () => false, waitLock() {}, releaseLock() {} }) }; try { return busca('NOESTAE', 'quick').error === 'not-found' && busca('NOESTAE', 'deep').error === 'tope'; } finally { ctx.LockService = L; } });
prueba('si la caché falla, se busca igual y el registro se guarda', () => { nueva(); enHospitable = [HOS('HMV1'), HOS('HMV2'), HOS('HMV3')]; const C = ctx.CacheService; ctx.CacheService = { getScriptCache: () => { throw new Error('caché'); } }; try { return busca('HMV1', 'quick').ok && busca('HMV2', 'deep').ok && manda('HMV3').ok; } finally { ctx.CacheService = C; } });
prueba('«no está» se recuerda, sin tapar una reserva que aparece en la hoja', () => { nueva(); busca('HMV4', 'quick'); busca('HMV4', 'deep'); const van = pedidos, a = busca('HMV4', 'quick'), b = busca('HMV4', 'deep'); const igual = pedidos === van && a.canSync === 'deep' && b.canSync === '' && a.error === 'not-found'; ver().Reservas.filas.push(FILA('HMV4')); return igual && busca('HMV4', 'quick').ok; });
prueba('con Hospitable a medias, «no está» no se recuerda', () => { nueva(); modo = 'caido'; busca('HMV5', 'quick'); busca('HMV5', 'deep'); modo = 'bien'; enHospitable = [HOS('HMV5')]; return busca('HMV5', 'quick').ok; });
prueba('con la lista llena de códigos que no existen, se limpia de a 20 y un huésped de verdad entra', () => { nueva(); llenaReg(); for (let i = 0; i < 49; i++) manda('FALSO' + i); const llena = enLista(), filasF = F().length, filasH = H().length; const sin = manda('HMV6').error; hace(16 * MIN); const van = llenar('quick');
  pasada(); const queda = enLista(); const r = manda('HMV6'); for (let i = 0; i < 30; i++) pasada(); const limpia = enLista(); ver().Reservas.filas.push(FILA('HMV6')); hace(0); pasada();
  return llena === 50 && sin === 'ocupado' && van === 30 && queda === 30 && r.porComprobar === true && limpia === 1 && F().filter((f) => f[1] === 'HMV6')[0][18] === 'completo' && recepcion.length === 1 && F().length === filasF + 1 && H().length === filasH + 2 && ctx.listIncidents_().pending.filter((p) => p.stage === 'registro').length === 50; });
const cuenta = (que, f) => { const o = ctx[que]; let n = 0; ctx[que] = (...a) => { n++; return o(...a); }; try { f(); } finally { ctx[que] = o; } return n; };
prueba('una sola búsqueda responde por 20 códigos sin leer la hoja por cada uno', () => { nueva(); modo = 'caido'; for (let i = 0; i < 25; i++) manda('FALSO' + i); hace(16 * MIN); modo = 'bien'; enHospitable = [HOS('FALSO3')]; let lecturas; const una = cuenta('listReservations_', () => { lecturas = cuenta('findInReservasSheet_', () => ctx.regPorComprobarBuscar_()); });
  return una === 1 && lecturas === 0 && enLista() === 6 && !INC().some((r) => r[1] === 'FALSO3') && ver().Reservas.filas.some((f) => f[0] === 'FALSO3'); });
prueba('las alertas del panel leen Reservas una vez, y ninguna si solo hay de registro o recepción', () => { nueva([FILA('HMZ1'), FILA('HMZ2')]); const inc = (c, s) => ver().Incidencias.filas.push([new Date().toISOString(), c, s, '', 'pendiente', '', '', '', '']); inc('HMZ1', 'registro'); inc('HMZ2', 'recepcion'); const mapa = ctx.reservasPorCodigo_; let n, m, p; const lee = () => cuenta('findInReservasSheet_', () => { m = cuenta('reservasPorCodigo_', () => { p = ctx.listIncidents_().pending.length; }); });
  n = lee(); const a = n === 0 && m === 0 && p === 2; inc('HMZ1', 'deep'); inc('HMZ2', 'documento'); inc('NOESTA', 'deep'); n = lee(); return a && n === 0 && m === 1 && p === 4 && INC()[2][4] === 'auto'; });
prueba('si la salida ya pasó, se completa sin enviar nada y queda en Envíos', () => { pend('HMZ3', { ci: DIA(-9), co: DIA(-5) }); const antes = cartas.length; pasada(); pasada(); const log = ver().EnviosLog.filas.filter((f) => f[2] === 'HMZ3' && /salida ya pasó/.test(String(f[6]))).length;
  return F()[0][18] === 'completo' && enLista() === 0 && recepcion.length === 0 && cartas.length === antes && log === 1; });
prueba('ni aunque una pasada cortada la hubiera dejado pendiente', () => { pend('HMZ4', {}); const m = ctx.markReservaStatus_; ctx.markReservaStatus_ = () => { throw new Error('corte'); }; try { pasada(); } finally { ctx.markReservaStatus_ = m; } Object.assign(ver().Reservas.filas[1], { 3: DIA(-9), 4: DIA(-5) }); pasada(); return R()[0][3] === 'vencida' && recepcion.length === 0; });
prueba('una cancelada con llegada de hace más de 60 días ni lee Reservas', () => { nueva([FILA('HMZ5')]); manda('HMZ5'); R()[0][3] = 'cancelada'; R()[0][2] = DIA(-62); const vieja = cuenta('reservasPorCodigo_', () => ctx.regRecepcionEnviar_()); R()[0][2] = DIA(-50); return vieja === 0 && cuenta('reservasPorCodigo_', () => ctx.regRecepcionEnviar_()) === 1; });
prueba('si la búsqueda completa se corta 3 pasadas seguidas, se avisa una vez al día', () => { pend('HMZ6'); hace(16 * MIN); cartas = []; const L = ctx.listReservations_, corta = (n) => { ctx.listReservations_ = () => ({ reservations: [], meta: { reservationsStatus: 200, truncated: 2 } }); try { for (let i = 0; i < n; i++) pasada(); } finally { ctx.listReservations_ = L; } };
  corta(2); const dos = cartas.length; corta(5); const una = cartas.length, log = ver().EnviosLog.filas.filter((f) => f[1] === 'busqueda-completa').length; const x = JSON.parse(props.REG_BUSCAR_CORTADA); x.dia = '2020-01-01'; props.REG_BUSCAR_CORTADA = JSON.stringify(x); corta(1); const otroDia = cartas.length; modo = 'bien'; pasada(); return dos === 0 && una === 1 && log === 1 && otroDia === 2 && enLista() === 0 && JSON.parse(props.REG_BUSCAR_CORTADA).n === 0; });
prueba('si Hospitable no responde completo, nadie sale de la lista', () => { pend('HMV7'); hace(16 * MIN); modo = 'medias'; pasada(); modo = 'caido'; pasada(); return enLista() === 1 && !INC().length; });
prueba('si ya salió de la lista y su reserva aparece después, se completa y la alerta se cierra', () => { pend('HMV8'); hace(16 * MIN); modo = 'bien'; pasada(); const fuera = enLista() === 0 && INC().length === 1 && INC()[0][4] === 'pendiente'; ver().Reservas.filas.push(FILA('HMV8')); pasada(); return fuera && F()[0][18] === 'completo' && recepcion.length === 1 && INC()[0][4] === 'auto' && enLista() === 0; });
prueba('una reserva que solo encuentra la búsqueda completa se queda, y la pasada siguiente la completa', () => { pend('HMV9'); hace(16 * MIN); modo = 'bien'; enHospitable = [HOS('HMV9')]; pasada(); const n = INC().length; pasada(); return n === 0 && F()[0][18] === 'completo' && recepcion.length === 1; });
prueba('el correo «por comprobar» llega como mucho 10 veces por hora, y el último lo dice', () => { nueva(); modo = 'caido'; for (let i = 0; i < 15; i++) manda('DUDA' + i); const a = avisos().filter((c) => /por comprobar/.test(c.asunto)); return a.length === 10 && /último correo/.test(a[9].html) && !/último correo/.test(a[8].html) && F().length === 15; });
prueba('una cancelada queda en Envíos y, si vuelve a estar aceptada, sale una sola vez', () => { nueva([FILA('HMY1', { ci: DIA(9), co: DIA(12) })]); manda('HMY1'); R()[0][2] = DIA(0); const st = (s) => { ver().Reservas.filas[1][15] = s; }, T = ctx.regRecepcionEsHora_; ctx.regRecepcionEsHora_ = () => true; let a, b, c;
  try { st('cancelled'); pasada(); a = R()[0][3] === 'cancelada' && ver().EnviosLog.filas.some((f) => /cancelada/.test(String(f[6])) && f[2] === 'HMY1'); st(''); pasada(); b = R()[0][3] === 'cancelada'; const bien = ctx.notifyStation_; ctx.notifyStation_ = () => ({ ok: false, error: 'x' }); st('accepted'); pasada(); ctx.notifyStation_ = bien; const vuelve = R()[0][3] === 'pendiente'; st('cancelled'); pasada(); st('accepted'); pasada(); c = vuelve && R()[0][3] === 'cancelada' && recepcion.length === 0; } finally { ctx.regRecepcionEsHora_ = T; }
  nueva([FILA('HMY2', { ci: DIA(9), co: DIA(12) })]); manda('HMY2'); R()[0][3] = 'cancelada'; R()[0][2] = DIA(0); ctx.regRecepcionEsHora_ = () => true; try { pasada(); pasada(); } finally { ctx.regRecepcionEsHora_ = T; } return a && b && c && recepcion.length === 1 && R()[0][3] === 'enviado'; });
prueba('si aparece ya cancelada, no sale la bienvenida', () => { pend('HMY3', { st: 'cancelled' }); pasada(); return F()[0][18] === 'completo' && !cartas.some((c) => c.a === 'ana@ejemplo.com') && recepcion.length === 0; });
prueba('pasado el cupo, el registro queda por comprobar, nunca «no existe»', () => { nueva(); llenaReg(); reset(); ver().Reservas.filas.splice(1); props = {}; const van = pedidos, r = manda('HMT1'); return r.ok && r.porComprobar && F()[0][18] === 'por comprobar' && pedidos === van; });
prueba('y sale solo cuando la reserva aparece', () => { ver().Reservas.filas.push(FILA('HMT1')); pasada(); return F()[0][18] === 'completo' && recepcion.length === 1; });
prueba('una reserva que ya está en la hoja nunca se frena ni gasta cupo', () => { ver().Reservas.filas.push(FILA('HMT2')); const llena = [busca('HMT2', ''), busca('HMT2', 'quick'), busca('HMT2', 'deep')].every((x) => x.ok) && manda('HMT2').ok && !manda('HMT2').porComprobar;
  nueva([FILA('HMT3')]); for (let i = 0; i < 60; i++) busca('HMT3', 'quick'); enHospitable = [HOS('HMT4')]; return llena && busca('HMT4', 'quick').ok; });
prueba('abrir Hola con un código que no está, sin buscar, tampoco gasta', () => { nueva(); for (let i = 0; i < 60; i++) busca('NOESTA', ''); enHospitable = [HOS('HMT5')]; return busca('HMT5', 'quick').ok; });
prueba('a la hora siguiente hay cupo otra vez', () => { nueva(); llenar('quick'); return busca('NOESTAZ', 'quick').error === 'tope' && H60(() => busca('NOESTAZ', 'quick').error) === 'not-found'; });

/* 8 */
let subidas = 0; const borra = (code, n) => { const g = ctx.saveDocImage_; ctx.saveDocImage_ = () => ({ id: 'foto' + (++subidas), name: 'x', url: '' }); try { return ctx.saveDraft_({ code, step: 'docs', reservation: {}, form: { docs: Array.from({ length: n }, (_, i) => ({ name: 'Persona Inventada', file: 'a.jpg', dataUrl: 'data:image/jpeg;base64,xx', _sig: 's' + i })) } }); } finally { ctx.saveDocImage_ = g; } };
const guardados = {}; ctx.draftInfo_ = (c) => guardados[c] || null; ctx.draftUpsert_ = (c, p) => { guardados[c] = p; };
prueba('un borrador guarda sus fotos solo si la reserva está en la hoja', () => { nueva([FILA('HMB1')]); subidas = 0; const no = borra('HMB2', 2), van = subidas; const si = borra('hm-b1', 2); return no.ok === false && no.error === 'sin-reserva' && van === 0 && !guardados.HMB2 && si.ok && subidas === 2 && si.ids.s1 === 'foto2'; });
prueba('si la hoja no responde, vale la copia de Drive', () => { nueva(); const b = ctx.findInReservasSheet_, sn = ctx.snapshotRead_; ctx.findInReservasSheet_ = () => { throw new Error('tarda'); }; ctx.snapshotRead_ = () => ({ list: [{ code: 'HMB3' }] }); try { return borra('HMB3', 1).ok && !borra('HMB4', 1).ok; } finally { ctx.findInReservasSheet_ = b; ctx.snapshotRead_ = sn; } });
prueba('pasado el límite de fotos por hora, el texto se guarda igual y otra reserva sigue', () => { nueva([FILA('HMB5'), FILA('HMB6')]); subidas = 0; borra('HMB5', 41); const r = borra('HMB5', 41); const f = JSON.parse(guardados.HMB5.form_json); return r.ok && subidas === 60 && Object.keys(r.ids).length === 19 && f.docs.length === 41 && !f.docs[40].fileId && !/base64|_sig/.test(guardados.HMB5.form_json) && borra('HMB6', 1).ids.s0 && H60(() => borra('HMB5', 1)).ids.s0; });
prueba('una salida que no es una fecha no cuenta como pasada: se envía como siempre', () => { const casos = ['10/01/2020', 'Fri Jan 10', '2020'].map((co, i) => { pend('HMB' + (70 + i), { co }); pasada(); return recepcion.length; }); if (casos.join() !== '1,1,1') throw new Error(casos.join()); return true; });
prueba('pasados 50 registros sin comprobar en el día, un aviso; no frena ninguno', () => { nueva(); modo = 'caido'; const av = () => avisos().filter((c) => /Muchos registros por comprobar/.test(c.asunto)).length; const T = ctx.REG_POR_COMPROBAR_MAX_; ctx.REG_POR_COMPROBAR_MAX_ = 99; let a, r; try { for (let i = 0; i < 50; i++) manda('SINC' + i); manda('SINC1'); a = av(); r = [manda('SINC50'), manda('SINC51'), manda('SINC52')]; } finally { ctx.REG_POR_COMPROBAR_MAX_ = T; }
  const uno = av(); const x = JSON.parse(props.REG_SIN_COMPROBAR); x.dia = '2020-01-01'; props.REG_SIN_COMPROBAR = JSON.stringify(x); manda('SINC1'); return a === 0 && r.every((q) => q.ok) && uno === 1 && av() === 1; });

/* 6 · teléfono */
(async () => {
  const D = fs.readFileSync(path.join(APP, 'data.jsx'), 'utf8'), fn = /\n  async submitForm\([\s\S]*?\n  \},/.exec(D)[0].trim().replace(/,$/, '');
  const corre = async (resp, guardada) => { let n = 0; const o = vm.runInNewContext('({ ' + fn + ' })', { setTimeout: (f) => f(), Promise, String });
    Object.assign(o, { isConnected: () => true, firmaDe: () => '', call: async (a) => { if (a === 'findReservation') return { raw: true, json: { reservation: guardada ? { statusForm: 'completo' } : null } }; const x = resp[Math.min(n++, resp.length - 1)]; if (x.error) throw new Error(x.error); return x; } }); const r = await o.submitForm({ code: 'X' }, {}); return [r.ok, r.error || '', n].join(); };
  ok(await corre([{ error: 'code-invalid' }]) === 'false,code-invalid,1', 'el teléfono no repite un código que no existe');
  ok(await corre([{ error: 'timeout' }, { error: 'buscando' }, { error: 'buscando' }, { error: 'buscando' }, { ok: true }]) === 'true,,5', 'y si el servidor sigue buscando, espera');
  ok(await corre([{ error: 'timeout' }]) === 'false,timeout,3', 'los demás fallos se reintentan 3 veces, como antes');
  ok(await corre([{ error: 'timeout' }], true) === 'true,,3' && await corre([{ error: 'no-guardado' }], true) === 'false,no-guardado,3', 'si se cortó pero el servidor sí lo guardó, cuenta como enviado');
  const fr = /\n  async findReservation\([\s\S]*?\n  \},/.exec(D)[0].trim().replace(/,$/, ''), o = vm.runInNewContext('({ ' + fr + ' })', { findReservation: () => null });
  Object.assign(o, { isConnected: () => true, saveReservation() {}, cachedReservation: () => null, call: async () => ({ raw: true, json: { ok: false, error: 'tope', canSync: 'quick' } }) });
  const t = await o.findReservation('X', 'quick'); ok(t.tope === true && t.canSync === 'quick' && !t.reservation, 'si no se buscó, el teléfono ofrece intentar otra vez o avisar, no dice que no existe');
  const fd = /\n  async saveDraft\([\s\S]*?\n  \},/.exec(D)[0].trim().replace(/,$/, ''); let nd = 0; const od = vm.runInNewContext('({ ' + fd + ' })', { setTimeout: (f) => f(), Promise });
  Object.assign(od, { isConnected: () => true, call: async () => { nd++; throw new Error('sin-reserva'); } }); const rd = await od.saveDraft({}); ok(rd.ok === false && nd === 1, 'si la reserva aún no está en la hoja, el teléfono no insiste con el borrador');
  const A = fs.readFileSync(path.join(APP, 'app.jsx'), 'utf8'), trozo = /const BORRADOR_KEY[\s\S]*?\n(?=\nfunction emptyForm)/.exec(A); let ls = {}, reloj = 1e12;
  const cx = trozo && vm.createContext({ JSON, normCode: (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), Date: { now: () => reloj }, localStorage: { getItem: (k) => ls[k] || null, setItem: (k, v) => { ls[k] = v; }, removeItem: (k) => { delete ls[k]; } } });
  if (trozo) vm.runInContext(trozo[0], cx);
  const guarda = () => cx.borradorGuardar('hm-b1', 'docs', { docs: [{ name: 'Persona Inventada', id: 'ID-NUMERO-1', file: 'a.jpg', dataUrl: 'data:xx', _sig: 's' }, { name: 'Otra Inventada' }], booker: { type: 'third', doc: { id: 'ID-NUMERO-2', dataUrl: 'data:yy' } }, contact: { email: 'ana@ejemplo.com' } });
  const caso = (m, f) => { let v = false; try { ls = {}; reloj = 1e12; v = f(); } catch (e) { m += ' → ' + e.message; } ok(v, m); }, HORA = 36e5;
  caso('el teléfono guarda lo escrito, sin fotos ni números de documento', () => { guarda(); const l = cx.borradorLeer('HMB1').form; return l.docs[0].name === 'Persona Inventada' && l.contact.email === 'ana@ejemplo.com' && !/data:|ID-NUMERO/.test(JSON.stringify(ls)) && l.docs[0].pideId && l.booker.doc.pideId && !l.docs[1].pideId; });
  caso('al volver a guardar lo retomado, el número se sigue pidiendo', () => { guarda(); cx.borradorGuardar('HMB1', 'docs', cx.borradorLeer('HMB1').form); return cx.borradorLeer('HMB1').form.docs[0].pideId === true; });
  caso('al día se borra, también si se abre con otro código o sin entrar', () => ['HMOTRO', '', undefined, 'HMB1'].every((c) => { reloj = 1e12; guarda(); reloj += 23 * HORA; cx.borradorLeer(c); const sigue = Object.keys(ls).length === 1; reloj += 2 * HORA; return !cx.borradorLeer(c) && sigue && !Object.keys(ls).length; }));
  caso('en un teléfono compartido, una reserva no ve lo de otra', () => { guarda(); const no = ['HMOTRO', '', null].every((c) => !cx.borradorLeer(c)); cx.borradorGuardar('HMOTRO', 'docs', { docs: [{ name: 'Tercera Inventada' }] }); return no && !cx.borradorLeer('HMB1') && !/Persona Inventada/.test(JSON.stringify(ls)); });
  caso('un guardado viejo no borra la copia nueva', () => { const at = guarda(); cx.borradorBorrar('HMB1', at - 1); const queda = !!cx.borradorLeer('HMB1'); cx.borradorBorrar('HMB1', at); return queda && !cx.borradorLeer('HMB1'); });
  const O = fs.readFileSync(path.join(APP, 'screens-onboarding.jsx'), 'utf8'), dl = /const docListo = ([^\n]*);\n/.exec(O); const listo = dl && vm.runInNewContext(dl[1]), doc = { file: 'a.jpg', name: 'Persona Inventada' };
  ok(!!dl && listo(doc) && !listo({ ...doc, pideId: true }) && !listo({ ...doc, pideId: true, id: ' ' }) && listo({ ...doc, pideId: true, id: '1' }) && !listo({ ...doc, file: '' }), 'sin el número que falta, o sin la foto, no se puede seguir');

  /* 9 · retomar: restoreDraft de verdad, con dobles */
  const rs = /\n  const restoreDraft = async [\s\S]*?\n  \};/.exec(A)[0], PIX = 'data:image/png;base64,FOTO';
  const retoma = ({ form, foto, alCargar, local }) => { let f = { docs: [], booker: {} }; const c = vm.createContext({ Promise, Date, Object, draftIds: { current: {} }, draftFor: { current: 'RES-A' }, startedAtRef: { current: '' }, emptyForm: () => ({ docs: [], booker: { doc: {} }, contact: {} }), countElegidoDe: () => false,
      sigOf: (u) => u, touched: (x) => !!x.docs.length, borradorLeer: () => local || null, setForm: (g) => { f = g(f); } });
    c.Backend = { getDraft: async () => { if (alCargar === 'borrador') c.draftFor.current = 'RES-B'; return { form, startedAt: '2099-01-01', updatedAt: '2099-01-01', status: '' }; }, getDocImage: async () => { if (alCargar === 'foto') c.draftFor.current = 'RES-B'; if (foto === 'error') throw new Error('red'); return foto; } };
    return vm.runInContext(rs + '\nrestoreDraft', c)({ code: 'RES-A' }, false).then((d) => ({ f, d, inicio: c.startedAtRef.current })); };
  const conFoto = { docs: [{ name: 'Persona Inventada', id: '1', file: 'a.jpg', fileId: 'F1' }], booker: { type: 'third', doc: { name: 'Otra Inventada', file: 'b.jpg', fileId: 'F2' } } };
  const bien = await retoma({ form: conFoto, foto: PIX }); ok(bien.f.docs[0].dataUrl === PIX && bien.f.docs[0].file === 'a.jpg' && listo(bien.f.docs[0]), 'al retomar, la foto guardada vuelve y no se pide otra vez');
  for (const cuando of ['borrador', 'foto']) { const x = await retoma({ form: conFoto, foto: PIX, alCargar: cuando }); ok(!x.f.docs.length && x.d === null && (cuando === 'foto' || !x.inicio), 'si se abre otra reserva mientras carga (' + cuando + '), lo de la primera no entra'); }
  for (const foto of ['', 'error']) { const x = await retoma({ form: conFoto, foto }); const d = x.f.docs[0], e = x.f.booker.doc; ok(d.name === 'Persona Inventada' && !d.file && !e.file && !listo(d) && !listo(e), 'una foto que no se descarga (' + (foto || 'vacía') + ') se pide otra vez, y el nombre queda'); }
  const sf = await retoma({ form: { docs: [{ name: 'Persona Inventada', file: 'a.jpg' }], booker: {} }, foto: PIX }); ok(sf.f.docs[0].file === '' && sf.f.docs[0].name === 'Persona Inventada', 'una foto que nunca se guardó también se pide');
  const regla = /const docListo[\s\S]*?\n(?=const faltaEncargado)/.exec(O), cuentan = /function cupoDe\([\s\S]*?\n(?=\/\* Un borrador de antes)/.exec(O);
  const falta = regla && vm.runInNewContext(cuentan[0] + regla[0] + '\npasoQueFalta', {}), G = (o) => ({ name: 'Persona Inventada', file: 'a.jpg', ...o }), R2 = { reservedGuests: 2, maxCapacity: 4 }, R12 = { reservedGuests: 3, maxCapacity: 12 }, yo = { type: 'self' };
  ok(!!falta && falta({ booker: yo, docs: [G(), G()] }, R2) === '' && falta({ booker: yo, docs: [G(), G({ file: '' })] }, R2) === 'docs' && falta({ booker: yo, docs: [G()] }, R2) === 'docs' && falta({ booker: yo, docs: [G(), G({ pideId: true })] }, R2) === 'docs', 'antes de enviar se revisa cada documento y, si falta uno, se vuelve a ese paso');
  ok(!!falta && falta({ booker: yo, docs: [G(), { name: 'Uno' }, { name: 'Dos' }] }, R12) === '' && falta({ booker: yo, docs: [G(), { name: 'Uno' }, {}] }, R12) === 'docs' && falta({ booker: yo, drivers: 2, docs: [G(), { name: 'Uno' }, { name: 'Dos' }] }, R12) === 'docs', 'en un grupo grande los acompañantes van sin foto, con su nombre');
  ok(!!falta && falta({ booker: { type: 'third', doc: G({ file: '' }), phone: { number: '1' }, email: 'a@ejemplo.com' }, docs: [G(), G()] }, R2) === 'booker' && falta({ booker: { type: 'third', doc: G(), phone: { number: '1' }, email: 'a@ejemplo.com' }, docs: [G(), G()] }, R2) === '', 'el documento de quien reservó también se revisa');
  const fin = /\n  const finish = \(\) => \{[\s\S]*?\n  \};/.exec(A)[0]; const va = {}; let toco = 0;
  try { vm.runInNewContext('(() => {' + fin + '\nfinish(); })()', { form: {}, res: {}, pasoQueFalta: () => 'docs', setRevisar: () => {}, setStage: (s) => { va.paso = s; }, loadStore: () => { toco++; return {}; } }); } catch (e) {}
  ok(va.paso === 'docs' && toco === 0, 'y en ese caso no se guarda ni se envía nada');
  const P = fs.readFileSync(path.join(APP, 'primitives.jsx'), 'utf8'), pone = /reader\.onload = async[\s\S]*?update\((\{[\s\S]*?\})\);/.exec(P), puesto = { fileId: 'F1', ...vm.runInNewContext('(' + pone[1] + ')', { file: { name: 'n.jpg' }, reader: { result: PIX } }) };
  ok(puesto.fileId === '' && puesto.file === 'n.jpg', 'al cambiar una foto retomada, deja de apuntar a la anterior');
  process.exit(fallo);
})();
