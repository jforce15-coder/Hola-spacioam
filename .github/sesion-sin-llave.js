/* Prueba con dobles: la sesión le pregunta al login sin llave de reserva escrita (Decisión 169 del Hub,
   docs/decisiones/169-verify-sin-llave.md). Carga apps-script/sesion.js y revisa:
   1. verify va sin llave: ni escrita en el código ni la de la propiedad LOGIN_TOKEN.
   2. El login dice que sí → entra con el perfil del login; dice «suspended» → no entra.
   3. El login todavía pide la llave («token») → no deja a nadie afuera: la firma local (LOGIN_SECRETO) decide, y una firma
      de otra llave no entra.
   node .github/sesion-sin-llave.js [carpeta apps-script] */
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const firmados = b => Array.from(Buffer.from(b)).map(x => (x > 127 ? x - 256 : x));
const buf = b => Buffer.from((Array.isArray(b) ? b : Array.from(b)).map(x => x & 255));
const UT = {
  DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, sleep() {},
  base64EncodeWebSafe: b => buf(typeof b === 'string' ? firmados(Buffer.from(b)) : b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
  base64DecodeWebSafe: s => firmados(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64')),
  computeDigest: (alg, d) => firmados(crypto.createHash('sha256').update(typeof d === 'string' ? Buffer.from(d, 'utf8') : buf(d)).digest()),
  computeHmacSha256Signature: (d, k) => firmados(crypto.createHmac('sha256', k).update(d).digest()),
  newBlob: b => ({ getDataAsString: () => (typeof b === 'string' ? b : buf(b).toString('utf8')) })
};
const b64u = x => Buffer.from(x).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const SECRETO = 'x'.repeat(48), props = {}, cache = {};
let respuestaLogin = null, enviados = [];
const ctx = {
  console: { log() {}, warn() {}, error() {} }, JSON, Date, Math, String, Number, Object, Array, RegExp, Error, Utilities: UT,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); }, remove: k => { delete cache[k]; } }) },
  LockService: { getUserLock: () => ({ hasLock: () => false, tryLock: () => true, releaseLock() {} }) },
  uf_: (u, o) => { enviados.push(JSON.parse(o.payload)); return { getContentText: () => JSON.stringify(respuestaLogin), getResponseCode: () => 200 }; }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(DIR, 'sesion.js'), 'utf8'), ctx, { filename: 'sesion.js' });
const firmar = (d, sec) => { const c = b64u(JSON.stringify(d)); return c + '.' + b64u(crypto.createHmac('sha256', sec).update(c).digest()); };
const limpiar = () => { for (const k in cache) delete cache[k]; enviados = []; };
const prof = { email: 'equipo@prueba.test', nombre: 'Equipo', apps: { hola: 'equipo' } };
const sesion = (sec) => firmar({ e: prof.email, n: 'Equipo', apps: prof.apps, p: prof, iat: Date.now(), exp: Date.now() + 864e5 }, sec || SECRETO);

/* Sin LOGIN_SECRETO, Hola siempre le pregunta al login. */
props.LOGIN_TOKEN = 'llave-de-propiedad'; respuestaLogin = { ok: true, profile: Object.assign({}, prof, { nombre: 'Del login' }) };
const r1 = ctx.sesionDe_({ session: sesion() });
ok(r1 && r1.nombre === 'Del login', 'el login dice que sí: entra con el perfil del login');
ok(enviados.length > 0 && enviados.every(b => b.action === 'verify' && !('token' in b)), 'verify va sin llave: ni escrita en el código ni la de la propiedad');
limpiar(); respuestaLogin = { ok: false, error: 'suspended' };
ok(ctx.sesionDe_({ session: sesion() }) === null, 'el login dice «suspended»: no entra');

/* El login todavía pide la llave: decide la firma local. */
limpiar(); respuestaLogin = { ok: false, error: 'token' };
ok(ctx.sesionDe_({ session: sesion() }) === null && ctx.SES_DUDA_ === true, 'el login pide la llave y no hay LOGIN_SECRETO: no entra, pero queda en duda (no cierra la sesión)');
props.LOGIN_SECRETO = SECRETO; limpiar();
const r2 = ctx.sesionDe_({ session: sesion() });
ok(r2 && r2.email === prof.email, 'con LOGIN_SECRETO, la firma válida entra sin depender del login');
limpiar();
ok(ctx.sesionDe_({ session: sesion('otra-llave-'.repeat(5)) }) === null, 'el login pide la llave y la firma es de otra llave: no entra');

process.exit(fallo);
