/* Modelos de IA vigentes en Hola (8-dic-2026): el lector de documentos del registro fallaba con TODA foto («Aún no logramos
   leer el documento») porque sus dos modelos ya no existían y la API respondía 404. Revisa con dobles, sin red:
   1. holaModelos_ siempre termina con los vigentes (HOLA_MODELOS_VIGENTES_), aunque las Propiedades guarden uno viejo;
   2. readDocument_ con un modelo viejo en las Propiedades: el 404 pasa al siguiente y la lectura sale bien;
   3. ninguna llamada de Código.js arma su propia lista de modelos con un nombre escrito a mano (todo pasa por holaModelos_);
   4. shortMsg_ dice el mensaje de Anthropic, no «[object Object]»;
   5. «Intentar de nuevo» (nivel avanzado) relee con HOLA_MODELO_AVANZADO_ y nunca con el barato.
   node .github/modelos-vigentes.js apps-script */
const fs = require('fs'), path = require('path'), vm = require('vm');
const DIR = process.argv[2] || path.join(__dirname, '..', 'apps-script');
let fallo = 0; const ok = (c, m) => { if (c) console.log('✓ ' + m); else { console.log('::error::' + m); fallo = 1; } };
const SRC = fs.readFileSync(path.join(DIR, 'Código.js'), 'utf8');
const sacar = n => { const m = new RegExp('\\nfunction ' + n + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}').exec(SRC); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const varDe = n => { const m = new RegExp('\\nvar ' + n + ' = [^\\n]*').exec(SRC); if (!m) throw new Error('no encontré ' + n); return m[0]; };
const VIEJOS = /claude-3|claude-(sonnet|haiku|opus)-4\b|claude-(sonnet|haiku|opus)-4-/;
const llamadas = [];
const ctx = { console, JSON, String, Object, Array, Number,
  registrarUsoIA_() {}, goodRead_: t => /"full_name":\s*"[^"]+"/.test(t),
  uf_: (url, o) => { const m = JSON.parse(o.payload).model; llamadas.push(m);
    const vivo = !VIEJOS.test(m);
    return { getResponseCode: () => vivo ? 200 : 404, getContentText: () => JSON.stringify(vivo ? { content: [{ type: 'text', text: '{"full_name":"Ana Prueba","id_number":"1"}' }] } : { type: 'error', error: { type: 'not_found_error', message: 'model: ' + m } }) }; } };
vm.createContext(ctx);
vm.runInContext([varDe('HOLA_MODELOS_VIGENTES_'), varDe('HOLA_MODELO_AVANZADO_'), sacar('holaModelos_'), sacar('shortMsg_'), sacar('iaSinPensar_'), sacar('anthropicVision_'), sacar('readDocument_')].join('\n'), ctx);
const V = vm.runInContext('HOLA_MODELOS_VIGENTES_', ctx);
ok(V.length >= 2 && V.every(m => !VIEJOS.test(m)), 'los modelos vigentes no son de los retirados');
const viejo = { AI_MODEL_PRIMARY: 'claude-3-5-haiku-latest', AI_MODEL_FALLBACK: 'claude-sonnet-4-5' };
const lista = ctx.holaModelos_(viejo);
ok(lista.slice(-V.length).join() === V.join() && lista[0] === 'claude-3-5-haiku-latest', 'con Propiedades viejas, la lista igual termina con los vigentes');
ok(ctx.holaModelos_({ AI_MODEL_PRIMARY: V[0], AI_MODEL_FALLBACK: V[0] }).join() === V.join(), 'sin repetidos');
ctx.CFG_ = () => Object.assign({ ANTHROPIC_API_KEY: 'x' }, viejo);
const r = ctx.readDocument_({ media_type: 'image/jpeg', data: 'abc', prompt: 'p' });
ok(r.ok && /Ana Prueba/.test(r.text) && r.model === V[0] && llamadas[0] === 'claude-3-5-haiku-latest', 'readDocument_: el 404 de un modelo viejo pasa al vigente y la lectura sale');
llamadas.length = 0;
const AV = vm.runInContext('HOLA_MODELO_AVANZADO_', ctx);
const ra = ctx.readDocument_({ media_type: 'image/jpeg', data: 'abc', prompt: 'p', nivel: 'avanzado' });
ok(!VIEJOS.test(AV) && ra.ok && llamadas[0] === AV && llamadas.indexOf(V[0]) < 0, 'nivel avanzado: relee primero con ' + AV + ' y no con el barato');
ok(String(vm.runInContext('readDocument_', ctx)).indexOf('holaModelos_(cfg)') > 0, 'sin nivel, la lectura normal sigue con holaModelos_');
ok(ctx.shortMsg_({ type: 'error', error: { type: 'not_found_error', message: 'model: x' } }) === 'model: x', 'shortMsg_ dice el mensaje de Anthropic');
const sinFuncion = SRC.replace(/\nvar HOLA_MODELOS_VIGENTES_[^\n]*/, '').replace(/\nvar HOLA_MODELO_AVANZADO_[^\n]*/, '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n')
  .filter(l => /['"]claude-[a-z0-9.-]+['"]/.test(l) && !/registrarUsoIA_\(/.test(l) && !/^\s*\/\//.test(l));
ok(!sinFuncion.length, 'ningún modelo escrito a mano fuera de HOLA_MODELOS_VIGENTES_' + (sinFuncion.length ? ': ' + sinFuncion.map(l => l.trim().slice(0, 90)).join(' | ') : ''));
process.exit(fallo);
