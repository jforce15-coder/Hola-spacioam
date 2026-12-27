/* El registro toma los datos de la reserva del servidor (27-dic-2026). Con dobles, sin red:
   1. propiedad, apartamento, fechas y cupo salen de la hoja, también en la carta y el correo a la recepción;
   2. una reserva recién hecha se busca en Hospitable antes de decir que no; una puesta a mano en la hoja vale igual;
   3. un código que no existe no se guarda, y queda en Seguimiento;
   4. con Hospitable caído o a medias se guarda «por comprobar» y sale solo cuando la reserva aparece;
   5. más personas que el cupo: se guarda y el equipo se entera; la lista tiene un límite;
   6. el teléfono no repite un código que no existe y espera si el servidor sigue buscando.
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
const cod = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8'); let hecho = '';
vm.runInContext(/\nfunction buildRegistrationPdf_\([\s\S]*?\n\}/.exec(cod)[0], ctx);
ctx.Utilities.newBlob = (h) => { hecho = String(h); return { getAs: () => ({ setName: () => ({ html: String(h) }) }) }; };

const FILA = (code, o) => { o = Object.assign({ casa: 'Casa Inventada', apto: '12', ci: DIA(-1), co: DIA(2), n: 2, cap: 4, st: 'accepted' }, o); return [code, o.casa, o.apto, o.ci, o.co, 'Ana', 'Inventada', o.n, o.cap, '', '', '', '', '', '', o.st]; };
const nueva = (filas) => { reset(); cache = {}; props = {}; cartas = []; recepcion = []; pedidos = 0; modo = 'bien'; enHospitable = []; hecho = ''; ver().Reservas.filas.splice(1); (filas || []).forEach((f) => ver().Reservas.filas.push(f)); };
const gente = (n) => Array.from({ length: n }, (_, i) => ({ name: 'Persona Inventada ' + (i + 1), id: 'ID' + i, main: !i }));
const manda = (code, n, meta) => ctx.submitForm_({ reservation: Object.assign({ code, propertyName: 'Otra Casa', apartment: '99', checkin: '2020-01-01', checkout: '2020-01-09', maxCapacity: 50, cupo: 50 }, meta), form: { booker: { type: 'self' }, guests: gente(n || 2), contact: { email: 'ana@ejemplo.com' }, count: n || 2 } });
const F = () => ver().Formularios.filas.slice(1), H = () => ver().Huespedes.filas.slice(1), avisos = () => cartas.filter((c) => c.a === 'equipo@prueba.test');
const HOS = (code, o) => Object.assign({ id: code, code, property_id: 'p1', check_in: DIA(-1), check_out: DIA(2), guests: { total: 2 }, reservation_status: { current: { category: 'accepted' } } }, o);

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
prueba('cuando aparece, se completa con sus datos y sale una sola vez', () => { ver().Reservas.filas.push(FILA('HMP1')); const n = ctx.regPorComprobarRevisar_(); const otra = ctx.regPorComprobarRevisar_();
  return n === 1 && otra === 0 && F()[0].slice(1, 6).join() === ['HMP1', 'Casa Inventada', '12', DIA(-1), DIA(2)].join() && F()[0][18] === 'completo' && H().every((h) => h[2] === '12') && ver().Reservas.filas[1][10] === 'completo'
    && recepcion.length === 1 && recepcion[0].a === 'recepcion de Casa Inventada' && recepcion[0].g.length === 2 && /Capacidad: hasta 4/.test(recepcion[0].texto) && cartas.filter((c) => c.a === 'ana@ejemplo.com').length === 1; });
prueba('la lista por comprobar tiene límite', () => { nueva(); modo = 'caido'; const r = Array.from({ length: 52 }, (_, i) => manda('HMQ' + i, 1)); return r.filter((x) => x.ok).length === 50 && r[51].error === 'ocupado' && F().length === 50; });
prueba('si no se pudo guardar por comprobar, no dice que sí', () => { nueva(); modo = 'caido'; const g = ctx.submitFormSave_; ctx.submitFormSave_ = () => { throw new Error('x'); }; let r; try { r = manda('HMP2'); } finally { ctx.submitFormSave_ = g; } return r.ok === false; });
/* 5 */
prueba('más personas que el cupo: se guarda todo, sale a la recepción y el equipo se entera una vez', () => { nueva([FILA('HMC1')]); manda('HMC1', 6); manda('HMC1', 6);
  return H().length === 6 && recepcion[0].g.length === 6 && avisos().length === 1 && /Más personas que el cupo/.test(avisos()[0].asunto) && !/Persona Inventada/.test(avisos()[0].html); });
prueba('una reserva confirmada para 7 en un alojamiento de 6 no avisa', () => { nueva([FILA('HMC2', { n: 7, cap: 6 })]); manda('HMC2', 7); return H().length === 7 && !avisos().length && /Personas autorizadas: 7/.test(recepcion[0].texto); });
prueba('la lista tiene un límite', () => { nueva([FILA('HMC3')]); manda('HMC3', 500); return H().length === 40 && F()[0][15] === 40 && avisos().length === 1; });
prueba('una lista mal armada no tumba el registro', () => { nueva([FILA('HMC4')]); return ctx.submitForm_({ reservation: { code: 'HMC4' }, form: { guests: 'x' } }).ok && F().length === 1; });

/* 6 · teléfono */
(async () => {
  const D = fs.readFileSync(path.join(APP, 'data.jsx'), 'utf8'), fn = /\n  async submitForm\([\s\S]*?\n  \},/.exec(D)[0].trim().replace(/,$/, '');
  const corre = async (resp) => { let n = 0; const o = vm.runInNewContext('({ ' + fn + ' })', { setTimeout: (f) => f(), Promise, String });
    Object.assign(o, { isConnected: () => true, firmaDe: () => '', call: async () => { const x = resp[Math.min(n++, resp.length - 1)]; if (x.error) throw new Error(x.error); return x; } }); const r = await o.submitForm({ code: 'X' }, {}); return [r.ok, r.error || '', n].join(); };
  ok(await corre([{ error: 'code-invalid' }]) === 'false,code-invalid,1', 'el teléfono no repite un código que no existe');
  ok(await corre([{ error: 'timeout' }, { error: 'buscando' }, { error: 'buscando' }, { error: 'buscando' }, { ok: true }]) === 'true,,5', 'y si el servidor sigue buscando, espera');
  ok(await corre([{ error: 'timeout' }]) === 'false,timeout,3', 'los demás fallos se reintentan 3 veces, como antes');
  process.exit(fallo);
})();
