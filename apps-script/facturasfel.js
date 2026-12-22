/* ═══ FACTURAS AUTOMÁTICAS (FEL) ══════════════════════════════════════════════════════════════
   Juan, 22-dic-2026: «ponerlo directo […] que Spacio AM pueda generar facturas de forma automática».
   Vive en Hola porque aquí están los pedidos (hoja «Facturas»), las reservas con lo que pagó el huésped y su correo.

   CÓMO FUNCIONA
   · quickSync llama a felPasada_ una vez por hora. Toma los pedidos abiertos, los junta por reserva, decide
     (felEvaluar_, pura) y emite como mucho FEL_MAX_POR_PASADA. Lo que tiene dudas queda «apartada» con su motivo.
   · Cada factura es una fila de la hoja «FacturasFEL» (la crea sola). No se certifica nada sin su fila en «emitiendo».
   · Con el certificador se habla solo por felcertificador.js; cambiarlo es cambiar ese archivo.
   · En prueba nunca sale un dato real: la pasada decide y anota «simulada» (lo que saldría) sin llamar a nadie, y lo único
     que se certifica es la factura inventada de felEjemplo.

   POR QUÉ NO PUEDE SALIR DOS VECES
   1. La clave es ambiente | reserva | versión | parte: una reserva pedida diez veces tiene una sola fila.
   2. «emitiendo» se guarda con candado ANTES de llamar. Solo una fila en «por_emitir» puede pasar a «emitiendo».
   3. La referencia (GUID) sale de la clave, siempre la misma, y va con VALIDAR_REFERENCIA_INTERNA.
   4. Si la respuesta se pierde o no se entiende, queda «por_confirmar» y NADA la reintenta: el certificador de hoy no documenta
      cómo buscar por referencia, así que una persona da el número de autorización (se comprueba allá) o dice que no salió.

   QUIÉN PUEDE HACER QUE SALGA
   · invoiceRequest es pública: solo cuenta como comprobado el pedido que llega con la firma del enlace de la reserva o con sesión
     (columna «origen» de Facturas). Los demás se apartan, y nunca bloquean ni cambian a uno comprobado.
   · En «encendido» las dudas las aprueba solo el administrador principal con su sesión; el robot mira y corre.

   PROPIEDADES DEL SCRIPT DE HOLA (⚙ Configuración del proyecto → Propiedades de la secuencia de comandos). Nunca en el código:
     FEL_MODO                 apagado (de fábrica) | prueba | encendido
     FEL_PRUEBA_NIT · FEL_PRUEBA_USUARIO · FEL_PRUEBA_CLAVE      credenciales del ambiente de prueba
     FEL_REAL_NIT · FEL_REAL_USUARIO · FEL_REAL_CLAVE            credenciales de producción
     FEL_EMISOR               JSON: {"nombre","direccion","postal","municipio","departamento","establecimiento":1}
     FEL_DESDE                AAAA-MM-DD: desde qué día salen solas. Un pedido hecho antes, o de una estadía que empezó antes, se aparta
     SESION_EXIGIR            1 (la de sesion.js): en «encendido» es obligatoria, para que las acciones del panel pidan sesión
     FEL_AVISAR               1 = mandarle el PDF al huésped (de fábrica, no). Solo en «encendido»
   Ajustes con valor de fábrica: FEL_TC 7.41 · FEL_FRASES 1:1 · FEL_MAX_POR_PASADA 5 ·
     FEL_CF_TOPE 2500 (desde ese total, un CF se aparta; por confirmar con el contador; 0 = sin tope)
     FEL_EXTRANJERO vacío = se aparta | EXT = se manda como identificación extranjera (por confirmar con el certificador)
     FEL_TURISMO_PCT 0 = sin línea de Turismo Hospedaje (por confirmar con el contador) */

var FEL_HOJA_ = 'FacturasFEL';
var FEL_COLS_ = ['clave','ambiente','codigo','version','parte','partes','estado','motivo','referencia','nit','tipo_id','nombre','descripcion',
  'total_gtq','fecha_emision','uuid','serie','numero','pdf_url','xml_url','aviso','huella','ajustes','acepta','intentada_el','actualizada_el'];
var FEL_TZ_ = 'America/Guatemala';
var FEL_CERRADOS_ = { lista: 1, enviada: 1, done: 1 };   // estados de la hoja «Facturas» que ya atendió una persona
var FEL_ATORADA_MS_ = 45 * 60000;    // más que lo que puede durar una ejecución: quien la tenía en «emitiendo» ya murió
var FEL_FRENO_ = 3;                  // con 3 por confirmar o rechazadas sin resolver no sale ninguna más

/* ── Configuración ── */
/* Quetzales por dólar para facturar: única fuente, para el módulo y para el panel. */
function felTc_() { var v = Number(PropertiesService.getScriptProperties().getProperty('FEL_TC')); return v > 0 ? v : 7.41; }
function felFx_() { return { rate: felTc_(), source: 'cambio fijo para facturas' }; }
function felCfg_() {
  var p = PropertiesService.getScriptProperties().getProperties(), g = function (k) { return String(p[k] == null ? '' : p[k]).trim(); };
  var num = function (k, d) { var v = g(k); return v !== '' && isFinite(Number(v)) ? Number(v) : d; };
  var modo = g('FEL_MODO').toLowerCase(); if (modo !== 'prueba' && modo !== 'encendido') modo = 'apagado';
  var pre = modo === 'encendido' ? 'FEL_REAL_' : 'FEL_PRUEBA_', emisor = null;
  try { emisor = JSON.parse(g('FEL_EMISOR') || 'null'); } catch (e) {}
  var c = { modo: modo, nit: felNit_(g(pre + 'NIT')), usuario: g(pre + 'USUARIO'), clave: g(pre + 'CLAVE'), emisor: emisor,
    tc: felTc_(), frases: g('FEL_FRASES') || '1:1', max: Math.max(1, Math.min(20, num('FEL_MAX_POR_PASADA', 5))),
    cfTope: num('FEL_CF_TOPE', 2500), extranjero: g('FEL_EXTRANJERO').toUpperCase() === 'EXT', turismoPct: Math.max(0, num('FEL_TURISMO_PCT', 0)),
    desde: /^\d{4}-\d{2}-\d{2}$/.test(g('FEL_DESDE')) ? g('FEL_DESDE') : '', avisar: modo === 'encendido' && g('FEL_AVISAR') === '1' };
  c.falta = modo === 'apagado' ? [] : [[c.nit, pre + 'NIT'], [c.usuario, pre + 'USUARIO'], [c.clave, pre + 'CLAVE'], [c.desde, 'FEL_DESDE'], [modo !== 'encendido' || g('SESION_EXIGIR') === '1', 'SESION_EXIGIR'],
    [emisor && emisor.nombre && emisor.direccion && emisor.postal && emisor.municipio && emisor.departamento, 'FEL_EMISOR']]
    .filter(function (x) { return !x[0]; }).map(function (x) { return x[1]; });
  return c;
}

/* ── Identificación del que recibe ── */
function felNit_(v) { return String(v == null ? '' : v).toUpperCase().replace(/[^0-9A-Z]/g, ''); }
function felNitValido_(n) {
  if (!/^\d{1,11}[0-9K]$/.test(n)) return false;
  var s = 0, k = n.length;
  for (var i = 0; i < k - 1; i++) s += Number(n.charAt(i)) * (k - i);
  var v = (11 - s % 11) % 11;
  return n.charAt(k - 1) === (v === 10 ? 'K' : String(v));
}
function felCuiValido_(n) {
  if (!/^\d{13}$/.test(n)) return false;
  var s = 0; for (var i = 0; i < 8; i++) s += Number(n.charAt(i)) * (i + 2);
  var depto = Number(n.slice(9, 11)), muni = Number(n.slice(11));
  return s % 11 === Number(n.charAt(8)) && depto >= 1 && depto <= 22 && muni >= 1 && muni <= 40;
}
/* → { tipo: NIT | CUI | CF | EXT | '' , id } */
function felIdentidad_(v) {
  var n = felNit_(v);
  if (!n) return { tipo: '', id: '' };
  if (n === 'CF' || n === 'CONSUMIDORFINAL') return { tipo: 'CF', id: 'CF' };
  if (felNitValido_(n)) return { tipo: 'NIT', id: n };
  if (felCuiValido_(n)) return { tipo: 'CUI', id: n };
  if (/^\d{1,8}[0-9K]$/.test(n)) return { tipo: '', id: n };   // tamaño de NIT de Guatemala pero el verificador no cuadra: mal escrito
  return { tipo: 'EXT', id: n };
}
function felPalabras_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\bS\.?\s*A\.?(?=\W|$)|\bSOCIEDAD\s+ANONIMA\b/g, ' ')
    .replace(/[^A-Z0-9Ñ]+/g, ' ').split(' ').filter(function (w, i, a) { return w.length > 2 && !/^(DEL|LAS|LOS|THE|AND|LTDA|LIMITADA|COMPANIA|CIA)$/.test(w) && a.indexOf(w) === i; });
}
/* ¿El nombre que dio el huésped es el que tiene el NIT? Ante la duda, no. */
function felMismoNombre_(dado, sat) {
  var a = felPalabras_(dado), b = felPalabras_(sat); if (!a.length || !b.length) return false;
  var com = a.filter(function (w) { return b.indexOf(w) >= 0; }).length, min = Math.min(a.length, b.length), max = Math.max(a.length, b.length);
  return min === 1 ? com === 1 && max === 1 : com >= 2 && com / min >= 0.75;
}

/* ── Montos: siempre en centavos ── */
function felCentavosGtq_(monto, moneda, tc) {
  var c = Math.round(Number(monto) * 100); moneda = String(moneda || '').toUpperCase();
  if (monto === '' || monto == null || !isFinite(c) || c <= 0) return null;
  if (moneda === 'GTQ') return c;
  return moneda === 'USD' ? Math.round(c * tc + 1e-6) : null;
}
function felPartir_(centavos, n) {   // la suma es exacta; los centavos que sobran van en las primeras
  var base = Math.floor(centavos / n), sobra = centavos - base * n, out = [];
  for (var i = 0; i < n; i++) out.push(base + (i < sobra ? 1 : 0));
  return out;
}

/* ── Lo que el huésped pidió en el comentario ──
   → { descripcion, exacta, partes, cadaUna, dudas: [] }. Lo que no se entiende es una duda: no se adivina. */
var FEL_NUM_ = { UNA: 1, DOS: 2, TRES: 3, CUATRO: 4, CINCO: 5, SEIS: 6, SIETE: 7, OCHO: 8, NUEVE: 9, DIEZ: 10 };
function felNum_(s) { var u = String(s).toUpperCase(); return FEL_NUM_[u] || Number(u) || 0; }
function felFechas_(t) {
  var out = [], m, rx = /\b(\d{1,2})[\/-](\d{1,2})[\/-](\d{4}|\d{2})\b/g;
  while ((m = rx.exec(t))) out.push((m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2));
  return out;
}
function felPedido_(comentario) {
  var t = String(comentario || '').replace(/\s+/g, ' ').trim(), out = { descripcion: '', exacta: false, partes: 1, cadaUna: null, dudas: [] };
  if (!t) return out;
  var N = '(\\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)', ns = [], m;
  var quita = function (rx, f) { t = t.replace(rx, function () { if (f) f(arguments); return ' '; }); };
  quita(/\S+@\S+\.\w+/g);
  quita(/Q\.?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:cada una|c\/u)/gi, function (a) { out.cadaUna = Math.round(Number(a[1].replace(/,/g, '')) * 100); });
  quita(new RegExp('(?:divid\\w*|valor total|monto total)[^.]{0,40}?\\b(?:en|entre)\\s+' + N + '\\b', 'gi'), function (a) { ns.push(felNum_(a[1])); });
  quita(new RegExp('\\b' + N + '\\s+facturas\\b', 'gi'), function (a) { ns.push(felNum_(a[1])); });
  ns = ns.filter(function (n, i) { return ns.indexOf(n) === i; });
  if (ns.length > 1 || (ns.length && (ns[0] < 1 || ns[0] > 10))) out.dudas.push('No queda claro en cuántas facturas dividirla');
  else if (ns.length) out.partes = ns[0];
  else if (/\bdivid/i.test(t)) out.dudas.push('Pide dividirla y no dice en cuántas');
  // descripción: entre comillas, o desde «N noches…», «hospedaje», «alojamiento», «estadía»
  m = /["“«]([^"”»]{3,200})["”»]/.exec(t) || /((?:por\s+)?(?:\b(?:\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+noches?\s+(?:de\s+)?)?(?:hospedaje|alojamiento|estad[ií]a)\b(?:\s+(?:del?|desde|por|en|al)\s+[^.;·]{2,150})?)/i.exec(t);
  if (m && (m[1].length > 2)) {
    out.descripcion = m[1].trim(); out.exacta = /["“«]/.test(m[0].charAt(0)) || /\bsol(o|amente)\b/i.test(t);
    t = t.replace(m[0], ' ').replace(/(que\s+)?(en\s+)?(la\s+factura\s+)?(debe\s+(de\s+)?ir\s+)?(con\s+)?(el\s+|la\s+)?(descripci[oó]n|concepto)(\s+(de\s+la\s+factura|sea|solo|solamente|diga|debe\s+(de\s+)?decir|se\s+coloque))*\s*:?/gi, ' ')
      .replace(/si puede salir( por)?|requiero que la factura sea,?( por)?/gi, ' ');
  }
  quita(/(por favor|porfa(vor)?|favor|much[ao]s gracias|gracias|agradecer[ée]|saludos|hola|buen(os|as) (d[ií]as|tardes|noches)|n\/a|ningun[oa]|solicito (la )?factura)/gi);
  quita(/(enviar(la|lo|mela)?|mandar(la|lo)?)?\s*(a|al|por)?\s*(mis?|el|los)?\s*correos?( electr[oó]nicos?)?\s*:?/gi);
  quita(/direcci[oó]n( (de la empresa|del cliente|fiscal|indicada por el hu[eé]sped))?\s*:?\s*[^·]*/gi);
  if (ns.length) quita(/divid\w*|(el )?(monto|valor) total/gi);
  quita(/moneda\s*:?\s*(GTQ|quetzales)/gi); quita(/monto en quetzales/gi); quita(/cada una/gi);
  if (/\bc\/?f\b/i.test(t)) out.dudas.push('Escribió «CF» en el comentario: ¿va a su NIT o a consumidor final?');
  if (/[^\W\d_]{4,}|\d{3,}/.test(t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) || /[^\x00-\x7F\u00C0-\u017F\u2010-\u203A«»·¡¿]/.test(t)) out.dudas.push('Pidió algo que hay que leer: «' + String(comentario).replace(/\s+/g, ' ').trim().slice(0, 160) + '»');
  return out;
}

/* ── La decisión (pura) ──
   d: { filas: [{estado, nit, nombre, comentario}], reserva, hoy: 'yyyy-MM-dd', cfg, sat: undefined (sin consultar) | '' (no existe) | nombre, ajustes }
   ajustes: lo que una persona aprobó: { nit, nombre, descripcion, partes, acepta_nombre, acepta_comentario, acepta_cancelada, acepta_pedido + visto }
   → { que: 'nada' | 'esperar' | 'consultar' | 'apartar' | 'emitir', motivo, nit, facturas: [...] } */
function felEvaluar_(d) {
  var ab = d.filas.filter(function (f) { return !FEL_CERRADOS_[f.estado]; }), r = d.reserva, a = (d.ajustes || {}).visto === felVisto_(d.filas) ? d.ajustes : {}, cfg = d.cfg;   // una aprobación solo vale para lo que se vio al darla
  var ap = function (m, acepta) { return { que: 'apartar', motivo: m, acepta: acepta || '' }; };   // acepta: la aprobación que la destraba
  if (!ab.length) return { que: 'nada' };
  if (ab.length < d.filas.length) return ap('Esta reserva ya tiene otra solicitud cerrada a mano: puede que ya tenga factura');
  if (!r) return ap('Falta encontrar la reserva');
  if (/cancel|declin|denied|expired|reject/i.test(r.status || '') && !a.acepta_cancelada) return ap('La reserva está cancelada', 'acepta_cancelada');
  if (!a.acepta_cancelada && !/^accepted$/i.test(r.status || '')) return ap('No se sabe si la reserva sigue en pie', 'acepta_cancelada');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.checkin || '') || !/^\d{4}-\d{2}-\d{2}$/.test(r.checkout || '')) return ap('La reserva no tiene fechas');
  var pq = [];
  if (ab.some(function (f) { return f.estado === 'reabierta'; })) pq.push('Pedido reabierto');
  if (!ab.every(function (f) { return f.comprobado; })) pq.push('Pedido sin comprobar');
  if (!cfg.desde || r.checkin < cfg.desde || ab.some(function (f) { return !f.pedido || f.pedido < cfg.desde; })) pq.push('Es de antes de encender las facturas automáticas');
  if (pq.length && !a.acepta_pedido) return ap(pq.join(' · ') + ': puede que ya tenga factura o que no la pidiera el huésped', 'acepta_pedido');
  if (r.checkout > d.hoy) return { que: 'esperar', motivo: 'La estadía termina el ' + r.checkout };
  var total = felCentavosGtq_(r.amount, r.currency, cfg.tc);
  if (!total) return ap(r.amount ? 'La moneda de la reserva no es quetzales ni dólares' : 'La reserva no tiene el monto que pagó el huésped');

  // a nombre de quién
  var ids = {}; ab.forEach(function (f) { var i = felIdentidad_(f.nit); ids[i.tipo + i.id] = i; });
  var id = a.nit ? felIdentidad_(a.nit) : Object.keys(ids).length === 1 ? ids[Object.keys(ids)[0]] : null;
  if (!id) return ap('Hay solicitudes de la misma reserva con distinto NIT');
  if (!id.tipo) return ap(id.id ? 'El NIT no es válido: revisa si está mal escrito' : 'Falta el NIT');
  if (id.tipo === 'EXT' && !cfg.extranjero) return ap('Es una identificación extranjera: falta que el certificador confirme cómo se manda');
  if (id.id.length > 13) return ap('La identificación tiene más de 13 caracteres y no la reciben');
  if (id.tipo === 'CF' && cfg.cfTope && total >= cfg.cfTope * 100) return ap('Consumidor final desde Q' + cfg.cfTope + ': pide el NIT o el DPI');
  var nombre = String(a.nombre || ab[ab.length - 1].nombre || '').replace(/\s+/g, ' ').trim();
  if (id.tipo === 'NIT') {
    if (d.sat === undefined) return { que: 'consultar', nit: id.id };
    if (!d.sat) return ap('La SAT no reconoce ese NIT');
    if (!a.acepta_nombre && !felMismoNombre_(nombre, d.sat)) return ap('El nombre que dio el huésped no es el del NIT (' + d.sat + ')', 'acepta_nombre');
    nombre = d.sat;
  } else if (id.tipo === 'CF') { if (nombre.length < 2 || /^c\/?f$/i.test(nombre)) nombre = 'Consumidor Final'; }
  else if (nombre.length < 2) return ap('Falta el nombre');
  if (nombre.length > 100) return ap('El nombre pasa de 100 letras');

  // qué dice y en cuántas
  var com = []; ab.forEach(function (f) { var c = String(f.comentario || '').replace(/\s+/g, ' ').trim(); if (c && com.indexOf(c) < 0) com.push(c); });
  var peds = com.map(felPedido_), dudas = [], partes = 1, desc = '', exacta = false, cada = null;
  peds.forEach(function (p) {
    dudas = dudas.concat(p.dudas);
    if (p.partes > 1) { if (partes > 1 && partes !== p.partes) dudas.push('Pidieron dividirla de dos maneras'); partes = p.partes; }
    if (p.cadaUna) cada = p.cadaUna;
    if (p.descripcion) { if (desc && desc.toLowerCase() !== p.descripcion.toLowerCase()) dudas.push('Pidieron dos descripciones distintas'); desc = p.descripcion; exacta = p.exacta; }
  });
  if (cada && cada * partes !== total) dudas.push('El monto que pidieron no suma lo que pagó el huésped');
  var noches = Math.round((Date.parse(r.checkout) - Date.parse(r.checkin)) / 864e5), nn = /(\d{1,2}|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+noches?/i.exec(desc);
  if (nn && felNum_(nn[1]) !== noches) dudas.push('Piden ' + nn[1] + ' noches y la estadía fue de ' + noches);
  if (felFechas_(desc).some(function (f) { return f < r.checkin || f > r.checkout; })) dudas.push('Las fechas que piden no son las de la estadía');
  if (dudas.length && !a.acepta_comentario) return ap(dudas[0], 'acepta_comentario');
  if (a.partes) partes = Number(a.partes);
  if (!(partes >= 1 && partes <= 10 && partes === Math.floor(partes))) return ap('No queda claro en cuántas facturas dividirla');
  var dia = function (f) { return f.split('-').reverse().join('/'); }, fechas = 'del ' + dia(r.checkin) + ' al ' + dia(r.checkout);
  if (a.descripcion) desc = String(a.descripcion).trim();
  else if (dudas.length || !desc) desc = 'Hospedaje, ' + noches + (noches === 1 ? ' noche, ' : ' noches, ') + fechas;
  else { desc = desc.charAt(0).toUpperCase() + desc.slice(1); if (!exacta && !/\d{1,2}[\/-]\d{1,2}/.test(desc)) desc += ' (' + fechas + ')'; }
  return { que: 'emitir', facturas: felPartir_(total, partes).map(function (c, i) {
    return { parte: i + 1, partes: partes, nit: id.id, tipo_id: id.tipo, nombre: nombre, descripcion: (partes > 1 && !exacta ? desc + ' · parte ' + (i + 1) + ' de ' + partes : desc).slice(0, 500), centavos: c };
  }) };
}

function felReferencia_(clave) {   // GUID fijo: la misma factura lleva siempre la misma referencia
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'spacioam-fel|' + clave, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
  return [h.slice(0, 8), h.slice(8, 12), '5' + h.slice(13, 16), 'a' + h.slice(17, 20), h.slice(20, 32)].join('-');
}

/* Los pedidos de una reserva que cuentan: si hay uno comprobado abierto, los abiertos sin comprobar no opinan. Los que cerró
   o reabrió una persona cuentan siempre. */
function felCuentan_(l) {
  if (!l.some(function (p) { return p.comprobado && !FEL_CERRADOS_[p.estado]; })) return l;
  return l.filter(function (p) { return p.comprobado || FEL_CERRADOS_[p.estado] || p.estado === 'reabierta'; });
}
/* Lo que la persona tenía a la vista al aprobar: si después llega otro pedido o cambia, su aprobación ya no vale. */
function felVistoDe_(cod) { return felVisto_(felCuentan_(felPedidos_().filter(function (p) { return p.codigo === cod; }))); }
function felVistos_() {   // { codigo: visto } de todos los pedidos, con una sola lectura
  var g = {}; felPedidos_().forEach(function (p) { (g[p.codigo] = g[p.codigo] || []).push(p); }); Object.keys(g).forEach(function (k) { g[k] = felVisto_(felCuentan_(g[k])); }); return g;
}
function felVisto_(l) { return felHash_(l.map(function (p) { return [p.nit, p.nombre, p.comentario, p.estado]; })); }

/* ── La puerta al certificador (felcertificador.js) ── Nada de este archivo lo llama sin pasar por aquí.
   En prueba NUNCA sale un dato real (Juan, 22-dic-2026): se certifica siempre la misma factura inventada, sin importar qué
   se pidió, y no se consulta ningún NIT. */
var FEL_EJEMPLO_ = { nit: 'CF', tipo_id: 'CF', nombre: 'Comprador de ejemplo', descripcion: 'Hospedaje de ejemplo, 1 noche', centavos: 10000, codigo: 'EJEMPLO' };
function felCert_(cfg) {
  var c = FEL_CERTIFICADOR_, prueba = cfg.modo !== 'encendido';
  return {
    entrar: function () { return c.entrar(cfg); },
    nombreDeNit: function (nit) { return prueba ? null : c.nombreDeNit(cfg, nit); },
    certificar: function (f) { return c.certificar(cfg, prueba ? Object.assign({}, FEL_EJEMPLO_, { referencia: f.referencia, fecha: f.fecha }) : f); },
    documento: function (uuid) { return c.documento(cfg, uuid); },
    consultar: function (uuid) { return c.consultar(cfg, uuid); },
    anular: function (x) { return c.anular(cfg, prueba ? Object.assign({}, x, { nit: FEL_EJEMPLO_.nit, motivo: 'Prueba de anulación' }) : x); }
  };
}

/* ── La hoja FacturasFEL ── */
function felHoja_() {
  var ss = SpreadsheetApp.openById(CFG_().SHEET_ID), sh = ss.getSheetByName(FEL_HOJA_);
  if (!sh) { sh = ss.insertSheet(FEL_HOJA_); ponerFilas_(sh.getRange(1, 1, 1, FEL_COLS_.length), [FEL_COLS_]); sh.setFrozenRows(1); }
  return sh;
}
function felLeer_(sh) {
  if (sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, FEL_COLS_.length).getValues().map(function (v, i) {
    var o = { fila: i + 2 }; FEL_COLS_.forEach(function (c, k) { o[c] = String(v[k] == null ? '' : v[k]).replace(/^'/, ''); }); return o;
  });
}
/* Todo se guarda como texto: un NIT con ceros o un nombre que empieza con «=» queda tal cual. */
function felFila_(o) { return FEL_COLS_.map(function (c) { return o[c] == null ? '' : String(o[c]); }); }
function felEscribir_(sh, o) {
  o.actualizada_el = nowISO_();
  var fila = o.fila || sh.getLastRow() + 1, r = sh.getRange(fila, 1, 1, FEL_COLS_.length);
  r.setNumberFormat('@'); ponerFilas_(r, [felFila_(o)]); o.fila = fila;
}
function felConCandado_(fn) {
  var l = LockService.getScriptLock(); if (!l.tryLock(20000)) return null;
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); }
}
/* Cambia una fila solo si sigue en el estado esperado. Devuelve la fila ya cambiada, o null si otro la movió. */
function felPasar_(clave, desde, cambios) {
  return felConCandado_(function () {
    var sh = felHoja_(), o = felLeer_(sh).filter(function (x) { return x.clave === clave; })[0];
    if (!o || desde.indexOf(o.estado) < 0) return null;
    Object.keys(cambios).forEach(function (k) { o[k] = cambios[k]; });
    felEscribir_(sh, o); return o;
  });
}

/* ── Los pedidos (hoja «Facturas») ── */
function felPedidos_() {
  var sh = SpreadsheetApp.openById(CFG_().SHEET_ID).getSheetByName('Facturas'); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, SCHEMA_['Facturas'].length).getValues().map(function (r, i) {
    var t = function (v) { return String(v == null ? '' : v).replace(/^'/, '').trim(); };
    return { fila: i + 2, id: String(r[0] && isFinite(new Date(r[0])) ? new Date(r[0]).toISOString() : r[0]) + '|' + r[1], codigo: normCode_(r[1]), entrada: toDateStr_(r[3]), nit: t(r[4]), nombre: t(r[5]), comentario: t(r[6]), estado: t(r[8]).toLowerCase(),
      pedido: isNaN(new Date(r[0] || NaN)) ? '' : Utilities.formatDate(new Date(r[0]), FEL_TZ_, 'yyyy-MM-dd'), comprobado: /^(firma|sesion)$/.test(t(r[10])) };
  }).filter(function (p) { return p.codigo || p.nit || p.nombre; });
}
function felPonerPedido_(fila, estado, url) {
  var sh = SpreadsheetApp.openById(CFG_().SHEET_ID).getSheetByName('Facturas'); sh.getRange(fila, 9).setValue(estado); if (url) sh.getRange(fila, 10).setValue(url);
}
/* nit: el de la factura que salió. Un pedido sin comprobar que pide otro NIT no se da por hecho. */
function felMarcarPedidos_(codigo, estado, url, tambienLista, nit) {
  var l = felPedidos_().filter(function (p) { return p.codigo === codigo; }), van = felCuentan_(l);
  l.forEach(function (p) {
    if (nit && van.indexOf(p) < 0 && felIdentidad_(p.nit).id !== nit) return;
    if ((FEL_CERRADOS_[p.estado] && !(tambienLista && p.estado === 'lista'))) return;
    felPonerPedido_(p.fila, estado, url);
  });
}
function felGrupo_(p) { return p.codigo || 'SIN-' + felHash_([p.nit, p.nombre, p.entrada]); }   // sin reserva: por lo que dice el pedido
function felHash_(x) { return felReferencia_(JSON.stringify(x)).slice(0, 13); }

/* ── La pasada ── */
function felPasada_() {   // la llama quickSync
  var cfg = felCfg_(); if (cfg.modo === 'apagado') return;
  var c = CacheService.getScriptCache(); if (c.get('fel_pasada')) return; c.put('fel_pasada', '1', 3300);
  var r = felProceso_(); console.log('fel ' + JSON.stringify(r));
}
function felProceso_() {
  var cfg = felCfg_(), t0 = Date.now(), out = { ok: true, modo: cfg.modo, emitidas: 0, apartadas: 0, simuladas: 0, esperan: 0, por_confirmar: 0, rechazadas: 0 };
  if (cfg.modo === 'apagado') return out;
  if (typeof holaSoyRespaldo_ === 'function' && holaSoyRespaldo_()) return { ok: false, error: 'Este proyecto es el respaldo' };
  var prueba = cfg.modo === 'prueba';   // en prueba decide y anota qué saldría, sin llamar a nadie: no necesita credenciales
  if (!prueba && cfg.falta.length) return { ok: false, modo: cfg.modo, error: 'Falta en las Propiedades: ' + cfg.falta.join(', ') };
  felAtoradas_(cfg);
  if (!prueba && !felCert_(cfg).entrar()) return { ok: false, modo: cfg.modo, error: 'El certificador no dio acceso: revisa el usuario y la clave' };
  var hoy = Utilities.formatDate(new Date(), FEL_TZ_, 'yyyy-MM-dd'), grupos = {}, filas = felLeer_(felHoja_()).filter(function (x) { return x.ambiente === cfg.modo; });
  felPedidos_().forEach(function (p) { var k = felGrupo_(p); (grupos[k] = grupos[k] || []).push(p); });
  var cupo = cfg.max, lento = function () { return Date.now() - t0 > 90000; };
  // 1 · lo ya preparado que quedó por emitir
  if (!prueba) filas.filter(function (x) { return x.estado === 'por_emitir'; }).forEach(function (x) { if (cupo > 0 && !lento() && !out.freno) { cupo--; felSumar_(out, felEmitir_(cfg, x.clave)); } });
  // 2 · pedidos nuevos
  Object.keys(grupos).forEach(function (cod) {
    if (cupo <= 0 || lento() || out.freno) return;
    var cuentan = felCuentan_(grupos[cod]), abiertas = cuentan.filter(function (p) { return !FEL_CERRADOS_[p.estado]; }); if (!abiertas.length) return;
    var suyas = filas.filter(function (x) { return x.codigo === cod; }), ver = Math.max.apply(null, suyas.map(function (x) { return Number(x.version); }).concat(1));
    suyas = suyas.filter(function (x) { return Number(x.version) === ver; });   // solo la versión viva
    var hechas = suyas.filter(function (x) { return x.parte; });
    if (hechas.length) { felRepetida_(cfg, cod, grupos[cod].filter(function (p) { return !FEL_CERRADOS_[p.estado]; }), hechas, suyas); return; }
    var prev = suyas.filter(function (x) { return /\|apartada$/.test(x.clave); })[0], ajustes = {}; try { ajustes = JSON.parse(prev && prev.ajustes || '{}'); } catch (e) {} if (ajustes.visto !== felVisto_(cuentan)) ajustes = {};
    var reserva = cod.indexOf('SIN-') === 0 ? null : findInReservasSheet_(cod);
    var huella = felHash_([felVisto_(cuentan), cuentan.map(function (p) { return [p.comprobado, p.pedido]; }), reserva && [reserva.status, reserva.amount, reserva.currency, reserva.checkin, reserva.checkout], ajustes, cfg.tc, cfg.extranjero, cfg.cfTope, cfg.desde]);
    if (prev && prev.huella === huella && (prev.estado === 'apartada' || prev.estado === 'simulada')) { out[prev.estado + 's']++; return; }   // nada cambió
    var d = { filas: cuentan, reserva: reserva, hoy: hoy, cfg: cfg, ajustes: ajustes }, v = felEvaluar_(d);
    if (v.que === 'consultar') { var sat = prueba ? String(ajustes.nombre || abiertas[abiertas.length - 1].nombre || '') : felCert_(cfg).nombreDeNit(v.nit); if (sat === null) { out.esperan++; return; } d.sat = sat; v = felEvaluar_(d); }
    if (v.que === 'esperar') out.esperan++;
    else if (v.que === 'apartar') { felApartar_(cfg, cod, v.motivo, huella, prev, '', null, v.acepta); out.apartadas++; }
    else if (v.que === 'emitir' && prueba) { felApartar_(cfg, cod, v.facturas[0].tipo_id === 'NIT' ? 'Falta comparar el nombre con la SAT: en prueba no se consulta' : '', huella, prev, '', v.facturas); out.simuladas++; }
    else if (v.que === 'emitir') {
      if (v.facturas.length > cupo && cupo < cfg.max) { cupo = 0; return; }   // una dividida no se empieza a medias
      felPreparar_(cfg, cod, v.facturas, prev).forEach(function (k) { if (!out.freno) { cupo--; felSumar_(out, felEmitir_(cfg, k)); } });
    }
  });
  // una apartada cuyo pedido ya se cerró a mano (o ya tiene su reserva) deja de estar pendiente
  filas.filter(function (x) { return (x.estado === 'apartada' || x.estado === 'simulada') && !(grupos[x.codigo] || []).some(function (p) { return !FEL_CERRADOS_[p.estado]; }); }).forEach(function (x) { felPasar_(x.clave, ['apartada', 'simulada'], { estado: 'resuelta' }); });
  if (prueba) return out;
  // 3 · lo que faltó: PDF, marcar el pedido, avisar
  felLeer_(felHoja_()).filter(function (x) { return x.ambiente === cfg.modo && x.estado === 'emitida' && (!x.pdf_url || !x.aviso); }).forEach(function (x) { if (!lento()) felCerrar_(cfg, x.codigo, x.version); });
  return out;
}
function felSumar_(out, est) {
  var k = { emitida: 'emitidas', por_confirmar: 'por_confirmar', rechazada: 'rechazadas' }[est]; if (k) out[k]++;
  if (est === 'por_confirmar' || est === 'por_emitir' || est === 'freno') out.freno = true;   // no contesta claro: no se sigue en esta pasada
}
function felAtoradas_(cfg) {   // quien emitía se cayó a medias: no se sabe si salió
  felLeer_(felHoja_()).forEach(function (x) {
    if (x.ambiente === cfg.modo && x.estado === 'emitiendo' && Date.now() - Date.parse(x.intentada_el || 0) > FEL_ATORADA_MS_) felPasar_(x.clave, ['emitiendo'], { estado: 'por_confirmar', motivo: 'Se cortó mientras se emitía: no se sabe si salió' });
  });
}
/* Anota una decisión que no emite: «apartada», o en prueba «simulada» (lo que saldría). */
function felApartar_(cfg, cod, motivo, huella, prev, sufijo, saldrian, acepta) {
  felConCandado_(function () {
    var sh = felHoja_(), v = prev && prev.version || '1', clave = [cfg.modo, cod, v, sufijo || 'apartada'].join('|'), o = felLeer_(sh).filter(function (x) { return x.clave === clave; })[0] || { clave: clave, ambiente: cfg.modo, codigo: cod, version: v };
    o.estado = saldrian ? 'simulada' : 'apartada'; o.motivo = motivo; o.acepta = acepta || ''; o.huella = huella;
    if (saldrian) { var f = saldrian[0]; o.partes = saldrian.length; o.nit = f.nit; o.tipo_id = f.tipo_id; o.nombre = f.nombre; o.descripcion = f.descripcion; o.total_gtq = (saldrian.reduce(function (a, b) { return a + b.centavos; }, 0) / 100).toFixed(2); }
    felEscribir_(sh, o);
  });
}
/* Deja las filas «por_emitir» de una reserva, todas juntas y una sola vez. */
function felPreparar_(cfg, cod, facturas, prev) {
  return felConCandado_(function () {
    var sh = felHoja_(), v = prev && prev.version || '1', ya = felLeer_(sh).filter(function (x) { return x.ambiente === cfg.modo && x.codigo === cod; });
    if (ya.some(function (x) { return x.parte && x.version === v; })) return [];
    var ap = ya.filter(function (x) { return x.clave === [cfg.modo, cod, v, 'apartada'].join('|'); })[0];
    var nuevas = facturas.map(function (f) {
      var clave = [cfg.modo, cod, v, f.parte + '/' + f.partes].join('|');
      return { clave: clave, ambiente: cfg.modo, codigo: cod, version: v, parte: f.parte, partes: f.partes, estado: 'por_emitir', referencia: felReferencia_(cfg.nit + '|' + clave),
        nit: f.nit, tipo_id: f.tipo_id, nombre: f.nombre, descripcion: f.descripcion, total_gtq: (f.centavos / 100).toFixed(2), actualizada_el: nowISO_() };
    });
    var rg = sh.getRange(sh.getLastRow() + 1, 1, nuevas.length, FEL_COLS_.length);   // todas las partes en una sola escritura: nunca media factura dividida
    rg.setNumberFormat('@'); ponerFilas_(rg, nuevas.map(felFila_));
    if (ap) { ap.estado = 'resuelta'; felEscribir_(sh, ap); }
    return nuevas.map(function (o) { return o.clave; });
  }) || [];
}
/* Otra solicitud de una reserva que ya se está emitiendo o ya se emitió: nunca genera otra factura. */
function felRepetida_(cfg, cod, abiertas, hechas, suyas) {
  var ult = hechas.filter(function (x) { return x.tipo_id; }).slice(-1)[0]; if (!ult || ult.estado === 'anulada') return;
  var otra = abiertas.filter(function (p) { return felIdentidad_(p.nit).id !== ult.nit; }), m = 'Ya tiene factura y ahora la piden con otro NIT: anularla o dejarla lo decide una persona';
  if (otra.length && ult.nit && !hechas.some(function (x) { return x.ajustes; })) { var h = felHash_(otra.map(function (p) { return p.nit; })); if (!suyas.some(function (x) { return x.huella === h; })) felApartar_(cfg, cod, m, h, ult, 'repetida'); return; }
  if (cfg.modo === 'encendido' && hechas.every(function (x) { return x.estado === 'emitida' && x.pdf_url; }) && abiertas.some(function (p) { return p.estado !== 'emitida'; })) felMarcarPedidos_(cod, 'emitida', ult.pdf_url, false, ult.nit);
}

/* Emite UNA factura. El orden importa: «emitiendo» queda guardado antes de llamar y solo quien lo guardó llama. */
function felEmitir_(cfg, clave) {
  var ahora = new Date(), fecha = Utilities.formatDate(ahora, FEL_TZ_, "yyyy-MM-dd'T'HH:mm:ss") + '-06:00';
  if (!felCert_(cfg).entrar()) return 'por_emitir';
  var o = felConCandado_(function () {
    var sh = felHoja_(), t = felLeer_(sh), x = t.filter(function (y) { return y.clave === clave; })[0];
    if (!x || x.estado !== 'por_emitir' || x.ambiente !== cfg.modo) return null;
    if (t.filter(function (y) { return y.ambiente === cfg.modo && (y.estado === 'por_confirmar' || y.estado === 'rechazada'); }).length >= FEL_FRENO_) return { freno: true };
    if (t.some(function (y) { return y.ambiente === x.ambiente && y.codigo === x.codigo && y.version === x.version && y.clave !== clave && (y.estado === 'por_confirmar' || y.estado === 'rechazada'); })) return null;   // su hermana está en duda
    if (felPedidos_().some(function (p) { return p.codigo === x.codigo && FEL_CERRADOS_[p.estado]; })) {   // alguien la hizo a mano entre tanto
      x.estado = 'reemplazada'; x.motivo = 'La cerraron a mano antes de emitirla'; felEscribir_(sh, x); return null;
    }
    x.estado = 'emitiendo'; x.motivo = ''; x.intentada_el = nowISO_(); x.fecha_emision = fecha; felEscribir_(sh, x); return x;
  });
  if (!o) return ''; if (o.freno) return 'freno';
  var r = felCert_(cfg).certificar({ nit: o.nit, tipo_id: o.tipo_id, nombre: o.nombre, descripcion: o.descripcion, centavos: Math.round(Number(o.total_gtq) * 100), codigo: o.codigo, referencia: o.referencia, fecha: fecha });
  if (r.uuid) console.log('fel ' + o.referencia + ' → ' + r.uuid);   // si la hoja fallara justo ahora, el número queda en el registro
  for (var g = null, i = 0; !g && i < 4; i++) {   // este resultado no se puede perder: se insiste
    try { g = felPasar_(clave, ['emitiendo', 'por_confirmar'], { estado: r.estado, motivo: r.motivo, uuid: r.uuid || '', serie: r.serie || '', numero: r.numero || '' }); } catch (e) { console.error('fel guardar: ' + e); Utilities.sleep(1500); }
  }
  if (r.estado === 'emitida' && g) { felGuardarDocs_(clave, r.pdf, r.xml); felCerrar_(cfg, o.codigo, o.version); }
  return r.estado;
}

/* ── Después de emitir ── */
function felCarpeta_() {   // en la unidad de alma@, privada; no dentro de la carpeta de documentos de Hola, que se comparte
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('FEL_CARPETA');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { console.warn('felCarpeta_: ' + e); } }
  var f = DriveApp.getRootFolder().createFolder('Facturas FEL · Spacio AM'); p.setProperty('FEL_CARPETA', f.getId()); return f;
}
function felGuardarDocs_(clave, pdf, xml) {
  try {
    var x = felLeer_(felHoja_()).filter(function (y) { return y.clave === clave; })[0], c = {}, nom = 'factura_' + x.codigo + (x.partes > 1 ? '_' + x.parte + 'de' + x.partes : '') + (x.ambiente === 'prueba' ? '_PRUEBA' : ''), car = felCarpeta_();
    if (pdf && !x.pdf_url) c.pdf_url = car.createFile(Utilities.newBlob(Utilities.base64Decode(pdf), 'application/pdf', nom + '.pdf')).getUrl();
    if (xml && !x.xml_url) c.xml_url = car.createFile(Utilities.newBlob(Utilities.base64Decode(xml), 'application/xml', nom + '.xml')).getUrl();
    if (Object.keys(c).length) felPasar_(clave, ['emitida'], c);
  } catch (e) { console.error('felGuardarDocs_: ' + e); }   // la factura ya está guardada; el PDF se baja en la próxima pasada
}
function felCerrar_(cfg, cod, version) {
  var mias = function () { return felLeer_(felHoja_()).filter(function (x) { return x.ambiente === cfg.modo && x.codigo === cod && x.version === version && x.parte; }); }, l = mias();
  l.filter(function (x) { return x.estado === 'emitida' && !x.pdf_url; }).forEach(function (x) {
    var d = felCert_(cfg).documento(x.uuid); if (d) felGuardarDocs_(x.clave, d.pdf, d.xml);
  });
  l = mias(); if (!l.length || l.length !== Number(l[0].partes) || !l.every(function (x) { return x.estado === 'emitida' && x.pdf_url; })) return;
  if (cfg.modo !== 'encendido') return;   // la prueba no toca el pedido ni le escribe a nadie
  if (l[0].aviso) return;   // ya se intentó: lo que falte lo ve una persona
  felMarcarPedidos_(cod, 'emitida', l[0].pdf_url, false, l[0].nit);
  if (!cfg.avisar) return;
  felMandar_(cod);
}
/* Le manda al huésped los PDF de su factura ya emitida: sola (FEL_AVISAR) o con el botón del panel (notifyInvoiceReady_).
   Siempre a un correo comprobado o confirmado (correosDe_). Se anota antes de mandar: dos toques seguidos son un correo. */
function felMandar_(cod) {
  var l = felVivas_(felLeerSi_())[cod] || []; l = l.filter(function (x) { return x.parte; });
  if (!l.length || l.length !== Number(l[0].partes) || !l.every(function (x) { return x.estado === 'emitida'; })) return { ok: false, error: 'La factura todavía no está emitida' };
  if (!l.every(function (x) { return x.pdf_url; })) return { ok: false, error: 'Falta bajar el PDF: sale en la próxima pasada' };
  var c = correosDe_()(cod), to = c.to; if (!to) { felPasar_(l[0].clave, ['emitida'], { aviso: 'correo por confirmar' }); return { ok: false, error: c.error }; }
  var mio = felConCandado_(function () {
    var sh = felHoja_(), x = felLeer_(sh).filter(function (y) { return y.clave === l[0].clave; })[0];
    if (!x || x.estado !== 'emitida' || /^mandad?/.test(x.aviso)) return null;
    x.aviso = 'mandando'; felEscribir_(sh, x); return x;
  });
  if (!mio) return { ok: false, error: 'Ya se le mandó o se está mandando' };
  var ok = false;
  try { ok = facturaCorreo_(to, cod, (findInReservasSheet_(cod) || {}).apartment, l.map(function (x) { return DriveApp.getFileById(/[-\w]{25,}/.exec(x.pdf_url)[0]).getBlob(); })); } catch (e) { console.error('fel aviso: ' + e); }
  felPasar_(l[0].clave, ['emitida'], { aviso: ok ? 'mandada ' + nowISO_() : 'no se pudo mandar' });
  if (ok) felMarcarPedidos_(cod, 'lista', '');
  return { ok: ok, to: to, fileUrl: l[0].pdf_url };
}

/* ── Lo que ve el panel ── */
function felLeerSi_() { var sh = SpreadsheetApp.openById(CFG_().SHEET_ID).getSheetByName(FEL_HOJA_); return sh ? felLeer_(sh) : []; }   // sin crear la hoja
/* Las filas reales (nunca las de prueba) de la última versión de cada reserva: { codigo: [filas] } */
function felVivas_(filas, ambiente) {
  var m = {}; filas.forEach(function (x) { if (x.ambiente === (ambiente || 'encendido') && x.estado !== 'resuelta') (m[x.codigo] = m[x.codigo] || []).push(x); });
  Object.keys(m).forEach(function (k) { var v = Math.max.apply(null, m[k].map(function (x) { return Number(x.version); })); m[k] = m[k].filter(function (x) { return Number(x.version) === v; }); });
  return m;
}
/* Con uno de estos, el pedido no se cierra a mano ni se le adjunta otra factura. */
var FEL_OCUPADA_ = { por_emitir: 1, emitiendo: 1, por_confirmar: 1, emitida: 1, anulando: 1 };
function felResumen_(l, prueba) {
  var est = ['anulando', 'por_confirmar', 'emitiendo', 'por_emitir', 'rechazada', 'emitida', 'anulada', 'reemplazada', 'apartada', 'simulada'].filter(function (e) { return l.some(function (x) { return x.estado === e; }); })[0];
  var ex = l.filter(function (x) { return x.estado === est; }), aviso = l.map(function (x) { return x.aviso; }).filter(Boolean)[0] || '', rep = l.filter(function (x) { return x.estado === 'apartada'; })[0];
  return { estado: est, prueba: !!prueba, ocupada: !prueba && l.some(function (x) { return FEL_OCUPADA_[x.estado]; }), acepta: !prueba && est === 'apartada' && ex[0].acepta || '',
    motivo: (/^(por_confirmar|emitiendo|anulando)$/.test(est) && !prueba ? 'No la hagas a mano. ' : '') + (ex[0].motivo || (rep && rep.motivo) || ''), total: ex[0].total_gtq, partes: Number(ex[0].partes) || 1,
    numeros: l.filter(function (x) { return x.estado === 'emitida'; }).map(function (x) { return { serie: x.serie, numero: x.numero }; }), aviso: aviso };
}
/* → función (pedido) → resumen | null. En prueba, lo que saldría; lo real siempre gana. */
function felParaPanel_() {
  var filas = felLeerSi_(), real = felVivas_(filas), sim = felCfg_().modo === 'prueba' ? felVivas_(filas, 'prueba') : {};
  return function (p) { var k = felGrupo_(p); return real[k] ? felResumen_(real[k]) : sim[k] ? felResumen_(sim[k], true) : null; };
}
/* ¿Ya salió completa? Entonces no es un pendiente. */
function felSalio_(l) { return !!l && felResumen_(l).estado === 'emitida'; }
/* ¿Se puede cerrar a mano este código? '' si sí, o por qué no. */
function felNoCerrar_(codigo) {
  var l = felVivas_(felLeerSi_())[normCode_(codigo)]; if (!l) return '';
  return felResumen_(l).ocupada ? 'factura-automatica' : '';
}

/* ── Lo que hace una persona ── */
/* Administrador de Hola con sesión. */
function felAdmin_(ses) { return felPrincipal_(ses) || !!ses && /^admin/i.test(String((ses.apps || {}).hola || '')); }
function felPrincipal_(ses) { return !!ses && JUAN_CORREOS_.indexOf(String(ses.email || '').trim().toLowerCase()) >= 0; }
/* felEstado · felCorrer · felAprobar · felEjemplo: administrador principal o robot. felAnular · felResolver · felReemitir: solo el principal con su sesión. */
function felRuta_(accion, b, ses) {
  var yo = felPrincipal_(ses), cfg = felCfg_();
  if (!yo && !esRobot_(b)) return { ok: false, error: 'forbidden' };
  if (accion === 'felEstado') return felEstado_(cfg);
  if (cfg.modo === 'apagado') return { ok: false, error: 'La emisión está apagada (FEL_MODO)' };
  if (accion === 'felCorrer') return felProceso_();
  if (accion === 'felAprobar' && cfg.modo === 'encendido' && !yo) return { ok: false, error: 'En producción aprueba solo el administrador principal con su sesión' };
  if (accion === 'felAprobar') return felAprobar_(cfg, b, yo ? ses.email : 'robot');
  if (cfg.falta.length) return { ok: false, error: 'Falta en las Propiedades: ' + cfg.falta.join(', ') };
  if (accion === 'felEjemplo') return felEjemplo_(cfg);
  if (!yo) return { ok: false, error: 'Esto solo lo hace el administrador principal con su sesión' };
  if (accion === 'felAnular') return felAnular_(cfg, b);
  if (accion === 'felResolver') return felResolver_(cfg, b);
  if (accion === 'felReemitir') return felReemitir_(cfg, b);
  return { ok: false, error: 'unknown action: ' + accion };
}
function felEstado_(cfg) {
  var l = felLeerSi_().filter(function (x) { return x.estado !== 'resuelta' && (cfg.modo === 'apagado' || x.ambiente === cfg.modo); }), n = {};
  l.forEach(function (x) { n[x.estado] = (n[x.estado] || 0) + 1; }); var vistos = felVistos_();
  return { ok: true, modo: cfg.modo, falta: cfg.falta, avisar: cfg.avisar, cuenta: n, facturas: l.map(function (x) { return { clave: x.clave, codigo: x.codigo, estado: x.estado, motivo: x.motivo, visto: vistos[x.codigo] || '', nombre: x.nombre, total: x.total_gtq, uuid: x.uuid, serie: x.serie, numero: x.numero, pdf: x.pdf_url, aviso: x.aviso }; }) };
}
/* Resuelve una apartada: { codigo, visto (el que da el panel o felEstado), ajustes: { nit, nombre, descripcion, partes, acepta_nombre, acepta_comentario, acepta_cancelada, acepta_pedido } }.
   Se suma a lo ya aprobado y la emite la próxima pasada. */
function felAprobar_(cfg, b, quien) {
  var a = b.ajustes || {}, ok = {}, cod = normCode_(b.codigo); ['nit', 'nombre', 'descripcion', 'partes', 'acepta_nombre', 'acepta_comentario', 'acepta_cancelada', 'acepta_pedido'].forEach(function (k) { if (a[k]) ok[k] = a[k]; });
  if (!Object.keys(ok).length) return { ok: false, error: 'Di qué se aprueba' };
  var x = felLeer_(felHoja_()).filter(function (y) { return y.ambiente === cfg.modo && y.codigo === cod && y.estado === 'apartada' && /\|apartada$/.test(y.clave); }).slice(-1)[0], antes = {};
  if (!x) return { ok: false, error: 'Esa reserva no está apartada' };
  ok.visto = felVistoDe_(cod); ok.por = quien;
  if (b.visto !== ok.visto || (b.motivo && b.motivo !== x.motivo)) return { ok: false, error: 'El pedido cambió desde que lo miraste: vuelve a abrirlo' };
  try { antes = JSON.parse(x.ajustes || '{}'); } catch (e) {} if (antes.visto !== ok.visto) antes = {};
  return felPasar_(x.clave, ['apartada'], { ajustes: JSON.stringify(Object.assign(antes, ok)), motivo: 'Aprobada: sale en la próxima pasada', acepta: '' }) ? { ok: true } : { ok: false, error: 'ocupado' };
}
/* La factura inventada (FEL_EJEMPLO_), para comprobar las credenciales: lo único que se certifica en prueba. */
function felEjemplo_(cfg) {
  if (cfg.modo !== 'prueba') return { ok: false, error: 'El ejemplo solo sale en prueba' };
  var cod = 'EJEMPLO' + Utilities.formatDate(new Date(), FEL_TZ_, 'yyyyMMddHHmmss');
  var k = felPreparar_(cfg, cod, [Object.assign({ parte: 1, partes: 1 }, FEL_EJEMPLO_)], null)[0]; if (!k) return { ok: false, error: 'ocupado' };
  felEmitir_(cfg, k);
  var x = felLeer_(felHoja_()).filter(function (y) { return y.clave === k; })[0];
  return { ok: x.estado === 'emitida', estado: x.estado, motivo: x.motivo, uuid: x.uuid, serie: x.serie, numero: x.numero, pdf: x.pdf_url };
}
/* Anular: { uuid, confirmar: el mismo uuid, motivo } */
function felAnular_(cfg, b) {
  var u = String(b.uuid || '').trim().toUpperCase(), m = String(b.motivo || '').trim();
  if (!u || u !== String(b.confirmar || '').trim().toUpperCase()) return { ok: false, error: 'Escribe dos veces el número de autorización' };
  if (m.length < 5) return { ok: false, error: 'Falta el motivo' };
  var x = felLeer_(felHoja_()).filter(function (y) { return y.ambiente === cfg.modo && y.uuid.toUpperCase() === u; })[0];
  if (!x || !felPasar_(x.clave, ['emitida'], { estado: 'anulando', motivo: m })) return { ok: false, error: 'Esa factura no está emitida aquí' };
  var r = felCert_(cfg).anular({ uuid: x.uuid, nit: x.nit, fecha: x.fecha_emision, motivo: m }), ok = r.estado === 'anulada', no = r.estado === 'no', duda = 'No se sabe si se anuló: revísala con el certificador';
  felPasar_(x.clave, ['anulando'], { estado: ok ? 'anulada' : no ? 'emitida' : 'anulando', motivo: ok ? m : no ? 'No se anuló: ' + r.motivo : duda });
  if (ok && cfg.modo === 'encendido') felMarcarPedidos_(x.codigo, 'anulada', '', true);
  return { ok: ok, error: ok ? '' : no ? r.motivo : duda };
}
/* Una «por_confirmar»: { clave, uuid } si salió (se comprueba allá) o { clave, no_salio: true } si se revisó allá y no está. */
function felResolver_(cfg, b) {
  if (typeof b.anulada === 'boolean') return { ok: !!felPasar_(b.clave, ['anulando'], { estado: b.anulada ? 'anulada' : 'emitida' }) };   // una anulación sin respuesta clara, ya revisada allá
  var x = felLeer_(felHoja_()).filter(function (y) { return y.clave === b.clave && y.ambiente === cfg.modo && y.estado === 'por_confirmar'; })[0];
  if (!x) return { ok: false, error: 'Esa no está por confirmar' };
  if (b.no_salio === true) return x.uuid ? { ok: false, error: 'El certificador dio un número de autorización: confírmala con él' } : { ok: !!felPasar_(x.clave, ['por_confirmar'], { estado: 'por_emitir', motivo: '' }) };
  var u = String(b.uuid || x.uuid || '').trim(); if (!u) return { ok: false, error: 'Falta el número de autorización' };
  var d = felCert_(cfg).consultar(u); if (!d) return { ok: false, error: 'El certificador no encontró ese número' };
  if (Math.round(d.total * 100) !== Math.round(Number(x.total_gtq) * 100) || (d.nit && felNit_(d.nit).replace(/^0+/, '') !== x.nit.replace(/^0+/, ''))) return { ok: false, error: 'Ese número es de otra factura: no coincide el total o el NIT' };
  if (felLeer_(felHoja_()).some(function (y) { return y.clave !== x.clave && y.uuid.toUpperCase() === u.toUpperCase(); })) return { ok: false, error: 'Ese número ya es de otra factura de la lista' };
  if (!felPasar_(x.clave, ['por_confirmar'], { estado: 'emitida', motivo: '', uuid: u, serie: d.serie, numero: d.numero, fecha_emision: d.fecha || x.fecha_emision })) return { ok: false, error: 'ocupado' };
  felCerrar_(cfg, x.codigo, x.version); return { ok: true };
}
/* Volver a hacer una anulada o rechazada, corregida: { codigo, ajustes }. Abre otra versión; si alguna parte sigue viva, se niega. */
function felReemitir_(cfg, b) {
  var cod = normCode_(b.codigo);
  return felConCandado_(function () {
    var sh = felHoja_(), l = felLeer_(sh).filter(function (y) { return y.ambiente === cfg.modo && y.codigo === cod && y.parte; });
    if (!l.length || !l.every(function (y) { return y.estado === 'anulada' || y.estado === 'rechazada' || y.estado === 'reemplazada'; })) return { ok: false, error: 'Primero tienen que estar anuladas o rechazadas todas sus facturas' };
    var v = String(Math.max.apply(null, l.map(function (y) { return Number(y.version); })) + 1);
    l.forEach(function (y) { if (y.estado === 'rechazada') { y.estado = 'reemplazada'; felEscribir_(sh, y); } });
    felEscribir_(sh, { clave: [cfg.modo, cod, v, 'apartada'].join('|'), ambiente: cfg.modo, codigo: cod, version: v, estado: 'apartada', motivo: 'Se vuelve a hacer',
      ajustes: JSON.stringify(Object.assign({}, b.ajustes, { acepta_pedido: true, visto: felVistoDe_(cod) })) });
    return { ok: true };
  }) || { ok: false, error: 'ocupado' };
}
