/* ═══ EL CERTIFICADOR ══ la única pieza que sabe con quién se habla ══════════════════════════════════════════════
   Hoy: Digifact. Para cambiarlo (Juan contrata por io.gt) se reescribe SOLO este archivo; facturasfel.js no conoce direcciones,
   tokens, formatos ni códigos de respuesta, y la prueba .github/facturas-fel.js revisa que siga así.
   FEL_CERTIFICADOR_ tiene siempre estas seis funciones. cfg: { modo: prueba | encendido, nit, usuario, clave, emisor, frases, turismoPct }
     entrar(cfg)              → true si las credenciales sirven
     nombreDeNit(cfg, nit)    → nombre en la SAT · '' si no existe · null si no se pudo saber
     certificar(cfg, f)       → { estado: emitida | rechazada | por_confirmar | por_emitir, motivo, uuid, serie, numero, pdf, xml } (pdf y xml en base64)
                                f: { nit, tipo_id: NIT | CUI | CF | EXT, nombre, descripcion, centavos, codigo, referencia (GUID fijo), fecha }
                                «rechazada» y «por_emitir» solo si es SEGURO que no salió; con cualquier duda, «por_confirmar»
     documento(cfg, uuid)     → { pdf, xml } | null
     consultar(cfg, uuid)     → { total, nit, serie, numero, fecha } | null
     anular(cfg, { uuid, nit, fecha, motivo }) → { estado: anulada | no | duda, motivo }
   Quien llama es felCert_ (facturasfel.js), que en prueba cambia todo por el ejemplo antes de llegar aquí. */
var FEL_URL_ = { prueba: 'https://testnucgt.digifact.com/api/', encendido: 'https://nucgt.digifact.com/gt.com.apinuc/api/' };
var FEL_CERTIFICADOR_ = {
  entrar: function (cfg) { return !!felToken_(cfg); },
  nombreDeNit: function (cfg, nit) {
    var r = felLlamar_(cfg, 'get', 'Shared', { COUNTRY: 'GT', TAXID: felNit12_(cfg.nit), DATA1: 'SHARED_GETINFONITcom', DATA2: 'NIT|' + nit, USERNAME: cfg.usuario });
    if (r.http !== 200 || !r.json || !Array.isArray(r.json.RESPONSE)) return null;
    var x = r.json.RESPONSE[0]; if (!x) return '';
    return String(x.NOMBRE || '').replace(/,+/g, ' ').replace(/\s+/g, ' ').trim();
  },
  certificar: function (cfg, f) {
    return felLeerCert_(felLlamar_(cfg, 'post', 'v2/transform/nuc_json', { TAXID: felNit12_(cfg.nit), FORMAT: 'XML|HTML|PDF', USERNAME: cfg.usuario }, felNuc_(f, cfg)));
  },
  documento: function (cfg, uuid) {
    var r = felLlamar_(cfg, 'get', 'GetDocument', { AUTHNUMBER: uuid, TAXID: felNit12_(cfg.nit), FORMAT: 'XML|PDF', USERNAME: cfg.usuario }), d = r.json && r.json.RESPONSE && r.json.RESPONSE[0];
    return d ? { pdf: d.ResponseData3 || '', xml: d.ResponseData1 || '' } : null;
  },
  consultar: function (cfg, uuid) {
    var r = felLlamar_(cfg, 'get', 'Shared', { COUNTRY: 'GT', TAXID: felNit12_(cfg.nit), DATA1: 'SHARED_GETDTEINFO', DATA2: 'AUTHNUMBER|' + uuid, USERNAME: cfg.usuario }), d = r.json && r.json.RESPONSE && r.json.RESPONSE[0];
    return d ? { total: Number(d.TOTAL), nit: String(d.NIT_COMPRADOR || ''), serie: String(d.SERIE || ''), numero: String(d.NUMERO || ''), fecha: String(d.FECHA_DE_EMISION || '') } : null;
  },
  anular: function (cfg, x) {
    var r = felLlamar_(cfg, 'post', 'CancelFelGT', null, { Taxid: cfg.nit, Autorizacion: x.uuid, IdReceptor: x.nit, FechaEmisionDocumentoAnular: x.fecha.slice(0, 19), MotivoAnulacion: x.motivo, Username: cfg.usuario }), j = r.json || {};
    if (r.http === 200 && String(j.Codigo) === '1') return { estado: 'anulada', motivo: '' };
    if (r.http === 401 || (r.json && j.Codigo && r.http >= 200 && r.http < 500)) return { estado: 'no', motivo: String(j.Mensaje || 'No aceptó las credenciales').slice(0, 200) };
    return { estado: 'duda', motivo: '' };
  }
};

function felHttp_(cfg, metodo, ruta, query, cuerpo, token) {
  var u = FEL_URL_[cfg.modo] + ruta + (query ? '?' + Object.keys(query).map(function (k) { return k + '=' + encodeURIComponent(query[k]); }).join('&') : '');
  var o = { method: metodo, muteHttpExceptions: true, headers: token ? { Authorization: token } : {} };
  if (cuerpo) { o.contentType = 'application/json'; o.payload = JSON.stringify(cuerpo); }
  try {
    var r = uf_(u, o), j = null; try { j = JSON.parse(r.getContentText() || ''); } catch (e) {}
    return { http: r.getResponseCode(), json: j };
  } catch (e) { return { http: 0, json: null, error: String(e && e.message || e).split('?')[0].slice(0, 120) }; }
}
function felNit12_(n) { return ('000000000000' + n).slice(-12); }
function felTokenClave_(cfg) { return 'fel_tok_' + cfg.modo + '_' + cfg.nit + '_' + cfg.usuario; }
function felToken_(cfg, nuevo) {
  var c = CacheService.getScriptCache(), k = felTokenClave_(cfg), t = nuevo ? null : c.get(k);
  if (t) return t;
  var r = felHttp_(cfg, 'post', 'login/get_token', null, { Username: 'GT.' + felNit12_(cfg.nit) + '.' + cfg.usuario, Password: cfg.clave });
  t = r.http === 200 && r.json && (r.json.token || r.json.Token); if (!t) { console.error('fel: sin token (HTTP ' + r.http + ')'); return ''; }
  var seg = 1200;   // sin fecha de vencimiento legible: 20 min
  try { var p = String(t).split('.')[1]; seg = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p + '==='.slice((p.length + 3) % 4))).getDataAsString()).exp - Date.now() / 1000 - 120; } catch (e) {}
  if (seg > 0) c.put(k, String(t), Math.min(21600, Math.floor(seg)));
  return String(t);
}
/* Con el token al día. Un 401 es «no autorizado»: no se procesó nada, así que se renueva y se repite UNA vez. */
function felLlamar_(cfg, metodo, ruta, query, cuerpo) {
  var t = felToken_(cfg); if (!t) return { http: 401, json: null };
  var r = felHttp_(cfg, metodo, ruta, query, cuerpo, t);
  if (r.http !== 401) return r;
  t = felToken_(cfg, true); return t ? felHttp_(cfg, metodo, ruta, query, cuerpo, t) : r;
}
/* ── El documento (puro) ── f: { nit, tipo_id, nombre, descripcion, centavos, codigo, referencia, fecha } */
function felNuc_(f, cfg) {
  var e = cfg.emisor, q = function (c) { return c / 100; }, info = function (n, v, d) { return { Name: n, Data: d == null ? null : String(d), Value: String(v) }; };
  var base = Math.round(f.centavos / (1.12 + cfg.turismoPct / 100)), tur = cfg.turismoPct ? Math.round(base * cfg.turismoPct / 100) : 0;
  var iva = f.centavos - tur - base, precio = f.centavos - tur;   // el precio lleva el IVA adentro; Turismo se suma aparte
  var imp = [{ Code: 1, Description: 'IVA', TaxableAmount: q(base), Amount: q(iva) }];
  if (tur) imp.push({ Code: 1, Description: 'TURISMO HOSPEDAJE', TaxableAmount: q(base), Amount: q(tur) });
  var frases = []; cfg.frases.split(',').forEach(function (x, i) { var p = x.trim().split(':'); frases.push(info('TipoFrase', p[0], i + 1), info('CodigoEscenario', p[1], i + 1)); });
  var buyer = { TaxID: f.nit, Name: f.nombre };
  if (f.tipo_id === 'CUI' || f.tipo_id === 'EXT') buyer.TaxIDType = f.tipo_id;
  return { Version: '1.00', CountryCode: 'GT',
    Header: { DocType: 'FACT', IssuedDateTime: f.fecha, Currency: 'GTQ' },
    Seller: { TaxID: cfg.nit, TaxIDAdditionalInfo: [info('AfiliacionIVA', 'GEN')], Name: e.nombre, AdditionlInfo: frases,   // «AdditionlInfo» y «Aditional…»: así los escribe Digifact
      BranchInfo: { Code: Number(e.establecimiento || 1), AddressInfo: { Address: e.direccion, City: String(e.postal), District: e.municipio, State: e.departamento, Country: 'GT' } } },
    Buyer: buyer,
    Items: [{ Type: 'S', Description: f.descripcion, Qty: 1, Price: q(precio), Taxes: { Tax: imp }, Totals: { TotalItem: q(f.centavos) } }],
    Totals: { TotalTaxes: { TotalTax: imp.map(function (t) { return { Description: t.Description, Amount: t.Amount }; }) }, GrandTotal: { InvoiceTotal: q(f.centavos) } },
    AdditionalDocumentInfo: { AdditionalInfo: [{ Code: f.referencia, Type: 'ADENDA', AditionalInfo: [info('VALIDAR_REFERENCIA_INTERNA', 'VALIDAR'), info('NoReferencia', f.codigo)] }] } };
}
/* Lee la respuesta de certificar. Solo hay «rechazada» cuando Digifact dice con claridad que no; todo lo demás queda por confirmar. */
function felLeerCert_(r) {
  var j = r.json || {}, uuid = String(j.authNumber || '').trim(), cod = String(j.code == null ? '' : j.code), msg = [j.message, j.description].filter(Boolean).join(' · ').replace(/\s+/g, ' ').slice(0, 300);
  if (r.http === 401) return { estado: 'por_emitir', motivo: 'Digifact no aceptó las credenciales' };
  if (r.http === 200 && cod === '1' && uuid) return { estado: 'emitida', motivo: '', uuid: uuid, serie: String(j.batch || ''), numero: String(j.serial || ''), pdf: j.responseData3 || '', xml: j.responseData1 || '' };
  if (!uuid && r.json && cod && cod !== '1' && (r.http === 200 || r.http === 400 || r.http === 406) && !/referencia|tiempo|time ?-?out|intente|conex|conting|duplicad/i.test(msg)) return { estado: 'rechazada', motivo: 'Digifact la rechazó (' + cod + '): ' + msg };
  return { estado: 'por_confirmar', uuid: uuid, motivo: 'No se sabe si salió (HTTP ' + r.http + (cod ? ', código ' + cod : '') + '). ' + (msg || r.error || '') };
}
