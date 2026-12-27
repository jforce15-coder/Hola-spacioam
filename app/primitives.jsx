/* ============================================================
   SPACIO AM — primitives: brand marks, motifs, UI atoms, icons
   ============================================================ */
const { useState, useEffect, useRef } = React;

/* ---------- BRAND MARKS (official logo files) ---------- */
function LogoMain({ width = 200, height, light = false, style }) {
  const onErr = (e) => { const el = e.target; if (el.dataset.fb) return; el.dataset.fb = "1"; el.replaceWith(Object.assign(document.createElement("span"), { textContent: "SPACIO AM", style: "font-family:var(--serif),Georgia,serif;font-size:" + (height ? height * 0.6 : 22) + "px;letter-spacing:.14em;color:var(--ink,#3E3F3F);white-space:nowrap" })); };
  return <img src={light ? "assets/brand/logo-primary-white.png" : "assets/brand/logo-primary-transparent.png"} alt="Spacio AM" onError={onErr}
    style={height ? { height, width: "auto", display: "block", ...style } : { width, height: "auto", display: "block", ...style }} />;
}
function LogoS({ size = 40, light = false, style }) {
  const onErr = (e) => { const el = e.target; if (el.dataset.fb) return; el.dataset.fb = "1"; el.style.display = "none"; };
  return <img src={light ? "assets/brand/logo-monogram-white.png" : "assets/brand/logo-monogram.png"} alt="Spacio AM" onError={onErr}
    style={{ width: "auto", height: size, display: "block", ...style }} />;
}
function LogoStamp({ size = 72, light = false, style }) {
  const onErr = (e) => { const el = e.target; if (el.dataset.fb) return; el.dataset.fb = "1"; el.replaceWith(Object.assign(document.createElement("span"), { textContent: "SPACIO AM", style: "font-family:var(--serif),Georgia,serif;font-size:" + (size * 0.3) + "px;letter-spacing:.14em;color:var(--ink,#3E3F3F)" })); };
  return <img src={light ? "assets/brand/logo-stamp-white.png" : "assets/brand/logo-stamp-transparent.png"} alt="Spacio AM" onError={onErr}
    style={{ width: size, height: size, objectFit: "contain", display: "block", ...style }} />;
}

/* ---------- SPARKLE (4-point accent) ---------- */
function Sparkle({ size = 14, color = C.peach, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill={color} style={style} aria-hidden="true">
      <path d="M50 4 C 52 32, 58 42, 96 50 C 58 58, 52 68, 50 96 C 48 68, 42 58, 4 50 C 42 42, 48 32, 50 4 Z" />
    </svg>
  );
}

/* ============================================================
   PETMA BRUSHSTROKE — volumetric 3D ribbon
   Lit-from-top gradient + bristle texture + tapered ends.
   Weaves BEHIND an element and re-emerges IN FRONT (see WeaveHero).
   ============================================================ */
const BRUSH_PATHS = {
  1: "M -150 360 C 170 150, 460 150, 660 330 C 840 490, 1080 470, 1360 250",
  2: "M -120 200 C 200 380, 430 110, 690 290 C 920 450, 1060 170, 1360 320",
  3: "M -150 300 C 220 470, 470 150, 700 250 C 930 350, 1090 470, 1360 220",
  4: "M -120 250 C 230 90, 470 430, 700 300 C 910 180, 1080 420, 1360 240",
};
let _brushId = 0;
/* PETMA 3D LINE — ONE thick brushstroke in #F5F3F0 @ ~30% opacity.
   Tapered brushstroke ends (fade mask + round caps); subtle in-hue
   shading gives volume. In WeaveHero it wraps BEHIND an element and
   re-emerges IN FRONT for depth. */
function Brush3D({ variant = 1, width = 92, opacity = 0.3, shadow = false, color = "#F5F3F0", style }) {
  const id = useRef(`br${_brushId++}`).current;
  const d = BRUSH_PATHS[variant];
  return (
    <svg viewBox="0 0 1200 540" preserveAspectRatio="none" aria-hidden="true"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none",
        opacity, filter: shadow ? "drop-shadow(0 6px 14px rgba(62,63,63,.10))" : "none", ...style }}>
      <defs>
        {/* volume within the single tone: faint highlight top → faint shade bottom */}
        <linearGradient id={`vol${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.5" stopColor={color} />
          <stop offset="1" stopColor="#E8E4DE" />
        </linearGradient>
        {/* wide fade at both ends → brushstroke taper */}
        <linearGradient id={`fade${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.18" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.82" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`mk${id}`}><rect x="-40" y="-40" width="1280" height="620" fill={`url(#fade${id})`} /></mask>
        <filter id={`soft${id}`} x="-10%" y="-30%" width="120%" height="160%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="0.8" />
        </filter>
      </defs>
      <g mask={`url(#mk${id})`} filter={`url(#soft${id})`}>
        {/* single body stroke with in-hue volume */}
        <path d={d} stroke={`url(#vol${id})`} strokeWidth={width} fill="none" strokeLinecap="round" />
        {/* soft top sheen — keeps it one line, just lit */}
        <path d={d} stroke="#FFFFFF" strokeWidth={width * 0.18} fill="none" strokeLinecap="round" opacity="0.45" transform={`translate(0,${-width * 0.2})`} />
      </g>
    </svg>
  );
}

/* Ambient, low-opacity brushstroke for screen backgrounds */
function FlowLine({ variant = 2, opacity = 0.5, width = 60 }) {
  return <Brush3D variant={variant} width={width} opacity={opacity * 0.6} />;
}

/* ============================================================
   WeaveHero — image card with the 3D ribbon weaving behind & in front.
   back layer (z0) shows on the alabaster margins around the card;
   the card (z1) occludes the middle; a masked front segment (z2)
   re-emerges ON the image with a drop-shadow → 3D depth.
   ============================================================ */
/* Una foto que nunca deja el hueco vacío: primero la previa borrosa (llega con el código) y encima, con un fundido, la foto.
   Si ya estaba en el teléfono, sale de una vez, sin fundido. La caja de afuera va con position relative y overflow hidden. */
function Foto({ src, alt = "", className = "", style }) {
  return <FotoUna key={src} src={src} alt={alt} className={className} style={style} />;
}
function FotoUna({ src, alt, className, style }) {
  const ref = React.useRef(null);
  const [url, setUrl] = React.useState(() => fotoRapida(src));
  const [paso, setPaso] = React.useState("previa");   // previa → fundido → lista
  React.useLayoutEffect(() => { const el = ref.current; if (el && el.complete && el.naturalWidth) setPaso("lista"); }, []);
  const previa = fotoPrevia(src);
  return (
    <>
      {paso !== "lista" && <span aria-hidden="true" className="sp-previa" style={previa ? { backgroundImage: `url("${previa}")` } : null} />}
      <img ref={ref} src={url} alt={alt} decoding="async" className={`${className} sp-foto${paso === "previa" ? " espera" : ""}`}
        style={{ position: "relative", width: "100%", height: "100%", objectFit: "cover", ...style }}
        onLoad={() => setPaso((p) => (p === "previa" ? "fundido" : p))}
        onTransitionEnd={(e) => { if (e.propertyName === "opacity") setPaso("lista"); }}
        onError={() => { if (url !== src) setUrl(src); }} />
    </>
  );
}

function WeaveHero({ img, height = 240, radius = "24px 24px 0 0", variant = 1, width = 86,
  frontMask = "radial-gradient(120% 90% at 24% 92%, #000 0 38%, transparent 60%)", overlay, children, style }) {
  return (
    <div className="sp-weave" style={{ position: "relative", ...style }}>
      {/* BACK — peeks out past the card edges */}
      <div style={{ position: "absolute", inset: "-26px -16px -22px", zIndex: 0, opacity: 0.92 }}>
        <Brush3D variant={variant} width={width} />
      </div>
      {/* CARD */}
      <div className="sp-imgwrap" style={{ position: "relative", zIndex: 1, height, borderRadius: radius, overflow: "hidden",
        boxShadow: "0 6px 22px rgba(62,63,63,.08)" }}>
        <Foto src={img} className="sp-img" />
        {overlay}
        {children}
      </div>
      {/* FRONT — masked segment re-emerges over the image */}
      <div style={{ position: "absolute", inset: "-26px -16px -22px", zIndex: 2,
        WebkitMaskImage: frontMask, maskImage: frontMask }}>
        <Brush3D variant={variant} width={width} shadow />
      </div>
    </div>
  );
}

/* ---------- GRAIN ---------- */
function Grain() {
  return (
    <svg style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", opacity: 0.035, mixBlendMode: "multiply", zIndex: 9 }} aria-hidden="true">
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" /></filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
}

/* ---------- BUTTON ---------- */
/* pending: se ve apagado pero se puede tocar, para explicar qué falta (un botón muerto deja al huésped sin saber qué hacer). */
function Btn({ children, onClick, variant = "solid", disabled, pending, full, style }) {
  const base = {
    fontFamily: C.sans, fontSize: 12, letterSpacing: "0.14em", fontWeight: 500,
    padding: "16px 30px", borderRadius: 14, cursor: disabled ? "not-allowed" : "pointer",
    border: "none", textTransform: "uppercase", width: full ? "100%" : "auto",
    opacity: disabled || pending ? 0.38 : 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 9,
    transition: "opacity .2s " + C.ease,
  };
  const variants = {
    solid:   { background: C.negro, color: C.alabaster },
    outline: { background: "transparent", color: C.negro, border: `1px solid ${C.grisCalido}` },
    peach:   { background: C.peach, color: C.white },
    ghost:   { background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}` },
  };
  return (
    <button className="sp-btn" onClick={disabled ? undefined : onClick} disabled={disabled} aria-disabled={pending || undefined}
      style={{ ...base, ...variants[variant], ...style }}>
      {children}
    </button>
  );
}

/* ---------- FIELD ---------- */
function Field({ label, value, onChange, placeholder, type = "text", required }) {
  const [focus, setFocus] = useState(false);
  return (
    <label style={{ display: "block", width: "100%" }}>
      <span style={{ display: "block", fontFamily: C.sans, fontSize: 10, letterSpacing: "0.18em",
        textTransform: "uppercase", color: C.tierra, marginBottom: 8, fontWeight: 500 }}>
        {label}{required && <span style={{ color: C.peach, marginLeft: 5 }}>•</span>}
      </span>
      <input type={type} value={value} placeholder={placeholder}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        onChange={(e) => onChange(e.target.value)}
        style={{ width: "100%", boxSizing: "border-box", padding: "14px 16px", borderRadius: 12,
          border: `1px solid ${focus ? C.tierra : C.grisCalido}`, background: C.alabaster,
          fontFamily: C.sans, fontSize: 15, color: C.negro, outline: "none", letterSpacing: "0.02em",
          transition: "border .2s ease, box-shadow .2s ease", boxShadow: focus ? `0 0 0 4px ${C.beige}` : "none" }} />
    </label>
  );
}

/* ---------- PHONE INPUT (country dial code + auto-detect on paste) ---------- */
function PhoneInput({ label, value, onChange, required, hint }) {
  const [focus, setFocus] = useState(false);
  const v = value || { code: "+502", number: "" };
  const handleNumber = (raw) => {
    const parsed = parsePhone(raw, v.code);
    onChange({ code: parsed.code, number: parsed.number });
  };
  return (
    <label style={{ display: "block", width: "100%" }}>
      <span style={{ display: "block", fontFamily: C.sans, fontSize: 10, letterSpacing: "0.18em",
        textTransform: "uppercase", color: C.tierra, marginBottom: 8, fontWeight: 500 }}>
        {label}{required && <span style={{ color: C.peach, marginLeft: 5 }}>•</span>}
      </span>
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ position: "relative", flexShrink: 0 }}>
          <select value={v.code} onChange={(e) => onChange({ ...v, code: e.target.value })}
            style={{ appearance: "none", WebkitAppearance: "none", padding: "14px 30px 14px 14px", borderRadius: 12,
              border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 14,
              color: C.negro, outline: "none", cursor: "pointer", letterSpacing: "0.02em" }}>
            {DIAL_CODES.map((c) => <option key={c.code + c.iso} value={c.code}>{c.iso} {c.code}</option>)}
          </select>
          <span style={{ position: "absolute", right: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <Icon name="chevron" size={14} color={C.tierra} />
          </span>
        </div>
        <input type="tel" value={v.number} placeholder="1234 5678"
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          onChange={(e) => handleNumber(e.target.value)}
          style={{ flex: 1, minWidth: 0, boxSizing: "border-box", padding: "14px 16px", borderRadius: 12,
            border: `1px solid ${focus ? C.tierra : C.grisCalido}`, background: C.alabaster,
            fontFamily: C.sans, fontSize: 15, color: C.negro, outline: "none", letterSpacing: "0.02em",
            transition: "border .2s ease, box-shadow .2s ease", boxShadow: focus ? `0 0 0 4px ${C.beige}` : "none" }} />
      </div>
      {hint && <span style={{ display: "block", fontFamily: C.sans, fontSize: 10.5, color: C.tierra, marginTop: 7, letterSpacing: "0.02em", lineHeight: 1.5 }}>{hint}</span>}
    </label>
  );
}

/* ---------- AI DOCUMENT READER ----------
   Sends the uploaded image to Claude vision, extracts EXACTLY what's on
   the document (never invents), and validates legibility / document type. */

/* claude.complete caps the whole request at ~262 KB. A modern phone photo's
   base64 easily exceeds that, so the model never sees it and the read fails
   even on a perfectly clear document. We downscale + JPEG-compress in-browser
   until the base64 fits a safe budget (documents stay legible at ~900px). */
function loadImg(src) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
}
/* Gira la foto (grados en sentido horario: 90/180/270). */
async function rotateDataUrl(dataUrl, deg) {
  deg = ((Math.round((+deg || 0) / 90) * 90) % 360 + 360) % 360;
  if (!deg) return dataUrl;
  try {
    const img = await loadImg(dataUrl), swap = deg % 180 !== 0;
    const c = document.createElement("canvas"); c.width = swap ? img.height : img.width; c.height = swap ? img.width : img.height;
    const ctx = c.getContext("2d"); ctx.translate(c.width / 2, c.height / 2); ctx.rotate(deg * Math.PI / 180);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    return c.toDataURL("image/jpeg", 0.85);
  } catch (e) { return dataUrl; }
}
/* Versión "rescatada" para fotos con sombras o reflejos: escala de grises con el
   contraste estirado por zonas (cada bloque se normaliza contra su propio claro/oscuro),
   así la sombra sobre una mitad y el brillo sobre otra dejan de tapar el texto. */
async function enhanceForAI(dataUrl) {
  try {
    const img = await loadImg(dataUrl);
    const k = Math.min(1, 1568 / Math.max(img.width, img.height));
    const w = Math.round(img.width * k), h = Math.round(img.height * k);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h), d = id.data, g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    const B = 8, bw = Math.ceil(w / B), bh = Math.ceil(h / B), lo = new Float32Array(B * B), hi = new Float32Array(B * B);
    for (let by = 0; by < B; by++) for (let bx = 0; bx < B; bx++) {
      const hist = new Uint32Array(256); let n = 0;
      for (let y = by * bh; y < Math.min(h, (by + 1) * bh); y += 2) for (let x = bx * bw; x < Math.min(w, (bx + 1) * bw); x += 2) { hist[g[y * w + x] | 0]++; n++; }
      let acc = 0, a = 0, b = 255; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * 0.02) { a = v; break; } }
      acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= n * 0.02) { b = v; break; } }
      lo[by * B + bx] = a; hi[by * B + bx] = Math.max(b, a + 40);
    }
    const at = (arr, fx, fy) => { const x0 = Math.max(0, Math.min(B - 1, Math.floor(fx))), y0 = Math.max(0, Math.min(B - 1, Math.floor(fy))), x1 = Math.min(B - 1, x0 + 1), y1 = Math.min(B - 1, y0 + 1), tx = Math.max(0, Math.min(1, fx - x0)), ty = Math.max(0, Math.min(1, fy - y0));
      return (arr[y0 * B + x0] * (1 - tx) + arr[y0 * B + x1] * tx) * (1 - ty) + (arr[y1 * B + x0] * (1 - tx) + arr[y1 * B + x1] * tx) * ty; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const fx = x / bw - 0.5, fy = y / bh - 0.5, a = at(lo, fx, fy), b = at(hi, fx, fy);
      const v = Math.max(0, Math.min(255, (g[y * w + x] - a) * 255 / (b - a))), i = (y * w + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(id, 0, 0);
    return c.toDataURL("image/jpeg", 0.85);
  } catch (e) { return dataUrl; }
}
async function downscaleForAI(dataUrl, budget = 480000) {
  try {
    const img = await loadImg(dataUrl);
    const draw = (maxDim, q) => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      return c.toDataURL("image/jpeg", q);
    };
    let du = dataUrl;
    for (const [dim, q] of [[1568, 0.85], [1400, 0.8], [1200, 0.75], [1024, 0.7], [900, 0.65]]) {
      du = draw(dim, q);
      const b64 = du.slice(du.indexOf(",") + 1);
      if (b64.length < budget) break;
    }
    return du;
  } catch (e) { return dataUrl; }
}

/* Comprime la foto del documento UNA vez, al subirla, y esa versión es la que
   se guarda y se envía. Antes se guardaba el original de cámara (3–6 MB): el
   envío pesaba tanto que se cortaba, y el localStorage del huésped se llenaba.
   1600px y q0.82 mantienen un documento perfectamente legible en ~300 KB. */
async function compressDocPhoto(dataUrl, budget = 420000) {
  try {
    const img = await loadImg(dataUrl);
    const draw = (maxDim, q) => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, w, h);
      return c.toDataURL("image/jpeg", q);
    };
    let du = dataUrl;
    for (const [dim, q] of [[1600, 0.82], [1400, 0.78], [1200, 0.74], [1024, 0.7]]) {
      du = draw(dim, q);
      if (du.slice(du.indexOf(",") + 1).length < budget) break;
    }
    // si el original ya era más liviano que el resultado, se queda el original
    return du.length < dataUrl.length ? du : dataUrl;
  } catch (e) { return dataUrl; }
}

/* Por qué no hubo lectura (26-dic-2026). «invalid» y «notId» hablan de la foto; estos tres son nuestros, y al huésped se le
   dice así. Antes cualquier fallo del servidor decía «no logramos leer el documento» y él repetía la foto en vano. */
function motivoLectura(e) {
  const m = String((e && e.message) || e || "");
  if (m === "rate-limit") return "tope";
  if (m === "timeout" || m === "network-error") return "red";
  return "servicio";
}
/* El detalle que acompaña al motivo sale de una lista cerrada: un mensaje de error puede traer pedazos de lo leído. */
function detalleLectura(e) {
  const m = String((e && e.message) || e || ""), http = /^anthropic HTTP (\d{3})\b/.exec(m);
  if (http) return "http-" + http[1];
  return /^(rate-limit|timeout|network-error|code-required|code-invalid|no-anthropic-key|anthropic-failed|invalid-image|respuesta-(cortada|rechazada|vacia))$/.test(m) ? m : "otro";
}
async function readDocumentAI(dataUrl, opts) {
  const o = opts || {};
  const src = /^data:(.*?);base64,/.test(dataUrl || "") ? await downscaleForAI(dataUrl) : dataUrl;
  const m = /^data:(.*?);base64,(.*)$/.exec(src || "");
  if (!m) return { ok: false, reason: "invalid" };
  const media_type = m[1], data = m[2];
  const supported = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!supported.includes(media_type)) return { ok: false, reason: "invalid" };
  const prompt = `Eres un lector de documentos de identidad (DPI de Guatemala, pasaportes, licencias, cédulas de cualquier país).
Las fotos las toman huéspedes con el teléfono: es NORMAL que tengan sombras, reflejos, brillo del plástico, poca luz, estén giradas, de lado o de cabeza, o algo inclinadas. Eso NO es motivo para rechazar.
${o.enhanced ? "Esta imagen fue pasada a escala de grises y se le estiró el contraste para atenuar sombras y reflejos.\n" : ""}Haz tu mejor esfuerzo por leer el NOMBRE COMPLETO y el NÚMERO del documento. Si la imagen está girada, léela mentalmente girada.
Si un dato se lee aunque sea parcialmente tapado por un reflejo, transcríbelo. Solo deja vacío lo que de verdad no se puede leer. No inventes letras ni dígitos que no veas.
Responde únicamente con un objeto JSON válido, sin texto adicional:
{"is_document": true|false, "doc_type": "dpi|pasaporte|licencia|otro|ninguno", "full_name": "", "id_number": "", "rotation": 0|90|180|270, "legible": true|false}
Reglas:
- is_document=false SOLO si la imagen claramente NO es un documento de identidad (foto de una persona, paisaje, captura, objeto).
- full_name: nombres + apellidos tal como aparecen. En pasaportes usa los campos de nombre o la zona MRZ (las líneas con <<< al pie) si el resto no se lee. En el DPI, el número es el CUI (13 dígitos, suele ir como 0000 00000 0000).
- rotation: cuántos grados hay que girar la imagen EN SENTIDO HORARIO para que el texto del documento quede derecho y legible (0 si ya está derecho).
- legible: true si lograste leer el nombre.`;
  try {
    let resp;
    const backend = window.Backend;
    if (backend && backend.isConnected && backend.isConnected()) {
      const json = await backend.call("readDocument", { media_type, data, prompt, code: backend.reservaActual || "", nivel: o.avanzado ? "avanzado" : "" });
      resp = json && json.text || "";
    } else if (window.claude && window.claude.complete) {
      resp = await window.claude.complete({
        model: "claude-sonnet-4-5", max_tokens: 500,
        messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "image", source: { type: "base64", media_type, data } }] }],
      });
    } else {
      return { ok: false, reason: "servicio", detalle: "sin-lector" };
    }
    const jm = /\{[\s\S]*\}/.exec(resp);
    if (!jm) return { ok: false, reason: "servicio", detalle: "sin-json" };
    let j;
    try { j = JSON.parse(jm[0]); } catch (e) { return { ok: false, reason: "servicio", detalle: "json-roto" }; }
    const rotation = [90, 180, 270].includes(+j.rotation) ? +j.rotation : 0;
    if (j.is_document === false) return { ok: false, reason: "notId", isDocument: false, rotation };
    // el nombre manda: si lo leyó, la lectura sirve aunque el modelo la marque "no legible"
    if (!(j.full_name || "").trim()) return { ok: false, reason: "invalid", isDocument: true, rotation };
    return { ok: true, isDocument: true, name: (j.full_name || "").trim(), id: (j.id_number || "").trim(), docType: j.doc_type, rotation };
  } catch (e) {
    return { ok: false, reason: motivoLectura(e), detalle: detalleLectura(e) };
  }
}

/* Lectura con rescate: 1) foto tal cual · 2) si vino girada, ya derecha · 3) versión con
   sombras/reflejos atenuados. Devuelve también la foto final, ya derecha y horizontal. */
async function readDocumentRobust(dataUrl, opts) {
  const av = opts && opts.avanzado ? { avanzado: true } : {};   // «Intentar de nuevo»: misma foto, modelo más avanzado
  let img = dataUrl, res = await readDocumentAI(img, av);
  if (res.rotation) { img = await rotateDataUrl(img, res.rotation); if (!res.ok) res = await readDocumentAI(img, av); }
  // solo si la foto no se leyó: con el lector caído o en su tope, otra llamada no ayuda y gasta otra lectura
  if (!res.ok && res.reason === "invalid") {
    const enh = await enhanceForAI(img), r2 = await readDocumentAI(enh, { ...av, enhanced: true });
    if (r2.ok || r2.reason === "notId") {
      if (r2.rotation) img = await rotateDataUrl(img, r2.rotation);
      res = r2;
    }
  }
  // un documento siempre se guarda en horizontal
  try { const im = await loadImg(img); if (im.height > im.width * 1.08 && res.isDocument !== false) { img = await rotateDataUrl(img, 270); } } catch (e) {}
  return { ...res, image: img };
}

/* Qué ve el huésped cuando no hubo lectura: el texto de lo que pasó de verdad y la salida principal. Desde el primer
   fallo, la principal es seguir con esa misma foto y escribir los datos; solo si la foto no parece un documento va
   primero tomar otra (escribir los datos queda al lado). */
function docSalida(d, t) {
  const propio = { servicio: t.docServicio, tope: t.docTope, red: t.docRed }[d.error];
  return {
    texto: propio || (d.error === "notId" ? t.docNotId : d.relectura ? t.docInvalid2 : t.docInvalid),
    principal: d.error === "notId" ? "foto" : "manual",
    releer: d.error === "red" || (d.error !== "tope" && !d.relectura),   // en el tope no sirve; la relectura es una sola
    consejos: !propio && !!d.relectura,
  };
}
/* Dos fallos del mismo huésped: el equipo se entera por las incidencias de siempre (Seguimiento y su correo). */
const DOC_FALLOS_AVISO = 2;
async function avisarDocTrabado(d, attempts, res) {
  if (attempts < DOC_FALLOS_AVISO || d.avisado) return false;
  const B = window.Backend, code = (B && B.reservaActual) || "";
  let admin = ""; try { admin = localStorage.getItem("spacioam_admin_session") || ""; } catch (e) {}
  if (!code || admin || !B.reportProblem) return false;   // si lo llena el equipo, ya lo sabe
  const r = await B.reportProblem({ code, stage: "documento", note: res.reason + (res.detalle ? " · " + res.detalle : "") }).catch(() => null);
  return !!(r && r.ok && !r.local);   // sin red no cuenta: se intenta otra vez en el siguiente fallo
}

/* ---------- DOCUMENT UPLOADER (upload → AI read → confirm / correct) ---------- */
function DocUploader({ t, roleLabel, badge, badgeColor, doc, update }) {
  const camRef = useRef(null);
  const fileRef = useRef(null);
  const d = doc || {};
  // Vista previa local (ds/velocidad.md, regla 3): la foto se ve al instante desde el
  // teléfono, antes de leerla y comprimirla. Solo se muestra; lo que se guarda sigue siendo dataUrl.
  const [preview, setPreview] = useState("");
  const [stage, setStage] = useState("");   // "" | prep (comprimiendo) | read (leyendo con IA)
  useEffect(() => () => { if (preview) try { URL.revokeObjectURL(preview); } catch (e) {} }, [preview]);
  const pick = (file, inputEl) => {
    // reset the input so re-selecting the SAME file fires onChange again
    if (inputEl) inputEl.value = "";
    if (!file) return;
    try { setPreview(URL.createObjectURL(file)); } catch (e) { setPreview(""); }
    setStage("prep");
    const reader = new FileReader();
    reader.onerror = () => setStage("");
    reader.onload = async () => {
      // comprimir ANTES de guardar: esta versión es la que se muestra, se
      // guarda en el dispositivo y se envía al backend.
      update({ file: file.name, fileId: "", dataUrl: reader.result, reading: true, error: null, manual: false, relectura: false, name: "", id: "" });
      const small = await compressDocPhoto(reader.result);
      update({ dataUrl: small });
      setStage("read");
      const res = await readDocumentRobust(small);
      setStage("");
      if (res.image && res.image !== small) update({ dataUrl: res.image });
      if (res.ok) {
        update({ reading: false, error: null, name: res.name, id: res.id, isDocument: true });
      } else {
        const attempts = (d.attempts || 0) + 1;
        // 1st–2nd try: inline message; the main button is «keep this photo + type the data» (docSalida).
        // 3rd try on an image we DO recognize as a document but can't read
        // cleanly → offer the friendly fallback popup (clear photo OR keep
        // this photo + type the data). The photo is always kept & submitted.
        const showFallback = attempts >= 3 && res.reason === "invalid" && res.isDocument === true;
        update({ reading: false, error: res.reason, attempts, lastWasDocument: !!res.isDocument, showFallback });
        if (await avisarDocTrabado(d, attempts, res)) update({ avisado: true });
      }
    };
    reader.readAsDataURL(file);
  };
  // «Intentar de nuevo» (Juan, 8-dic-2026): no pide otra foto; vuelve a leer la MISMA con un modelo más avanzado.
  // Si tampoco así se lee, entonces sí: otra foto o escribir los datos.
  const releer = async () => {
    if (!d.dataUrl) { fileRef.current.click(); return; }
    const foto = d.dataUrl, attempts = (d.attempts || 0) + 1;
    setStage("deep");
    update({ reading: true, error: null });
    const res = await readDocumentRobust(foto, { avanzado: true });
    setStage("");
    if (res.image && res.image !== foto) update({ dataUrl: res.image });
    if (res.ok) update({ reading: false, error: null, relectura: false, name: res.name, id: res.id, isDocument: true });
    else {
      update({ reading: false, error: res.reason, relectura: true, attempts, lastWasDocument: !!res.isDocument,
        showFallback: attempts >= 3 && res.reason === "invalid" && res.isDocument === true });
      if (await avisarDocTrabado(d, attempts, res)) update({ avisado: true });
    }
  };
  const salida = d.error ? docSalida(d, t) : null;
  const usarManual = () => update({ showFallback: false, manual: true, error: null, isDocument: true });
  const salidaBtn = (label, onClick, principal) => (
    <button key={label} className="sp-btn" onClick={onClick}
      style={{ flex: principal ? "1 1 100%" : "1 1 auto", background: principal ? C.negro : C.white, color: principal ? C.alabaster : C.negro,
        border: principal ? "none" : `1px solid ${C.grisCalido}`, borderRadius: 12, padding: principal ? "14px 16px" : "10px 14px", minHeight: principal ? 50 : 44,
        fontFamily: C.sans, fontSize: principal ? 14 : 12, letterSpacing: "0.02em", cursor: "pointer", fontWeight: principal ? 600 : 500 }}>{label}</button>
  );
  const showFields = d.file && !d.reading && (!d.error || d.manual);
  const pickBtn = (iconName, label, onClick, primary) => (
    <button className="sp-btn" onClick={onClick}
      style={{ background: primary ? C.negro : C.white, color: primary ? C.alabaster : C.negro,
        border: primary ? "none" : `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "11px 15px", minHeight: 44,
        fontFamily: C.sans, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", cursor: "pointer",
        display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 500 }}>
      <Icon name={iconName} size={15} color={primary ? C.alabaster : C.negro} /> {label}
    </button>
  );
  return (
    <div style={{ background: C.white, border: `1px solid ${d.file && !d.error ? C.taupe : (d.error ? "rgba(233,130,106,.5)" : C.grisCalido)}`,
      borderRadius: 18, padding: "18px 20px", transition: "border .2s ease" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ minWidth: 0, display: "flex", alignItems: "center", gap: 9 }}>
          <span style={{ fontFamily: C.serif, fontSize: 18, color: C.negro }}>{roleLabel}</span>
          {badge && <span style={{ fontFamily: C.sans, fontSize: 8.5, letterSpacing: "0.16em", textTransform: "uppercase",
            background: badgeColor || C.peach, color: C.white, padding: "4px 9px", borderRadius: 999, fontWeight: 600 }}>{badge}</span>}
          {d.file && !d.error && <span style={{ fontFamily: C.sans, fontSize: 9, letterSpacing: "0.14em", textTransform: "uppercase", color: C.taupe, fontWeight: 500 }}>✓</span>}
        </div>
        <input ref={camRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }}
          onChange={(e) => pick(e.target.files[0], e.target)} />
        <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }}
          onChange={(e) => pick(e.target.files[0], e.target)} />
        <div style={{ display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>
          {pickBtn("camera", t.takePhoto, () => camRef.current.click(), !d.file)}
          {pickBtn("image", t.chooseFile, () => fileRef.current.click(), false)}
        </div>
      </div>

      {(d.reading || stage) && (
        <div style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, marginTop: 14, display: "flex", alignItems: "center", gap: 11, letterSpacing: "0.02em" }}>
          {(preview || d.dataUrl) && <img src={preview || d.dataUrl} alt="" style={{ width: 64, height: 46, borderRadius: 9, objectFit: "cover", flexShrink: 0, border: `1px solid ${C.grisCalido}` }} />}
          <Spinner color={C.taupe} /> {stage === "prep" ? (t.code === "es" ? "Preparando tu foto…" : "Preparing your photo…") : stage === "deep" ? t.readingDeep : t.reading}
        </div>
      )}

      {d.error && !d.manual && (
        <div role="alert" style={{ marginTop: 14, background: "#FBEEEA", border: "1px solid rgba(233,130,106,.3)", borderRadius: 12, padding: "14px 16px" }}>
          <div style={{ display: "flex", gap: 11, alignItems: "flex-start" }}>
            {d.dataUrl && <img src={d.dataUrl} alt="" style={{ width: 46, height: 46, borderRadius: 9, objectFit: "cover", flexShrink: 0, border: `1px solid ${C.grisCalido}` }} />}
            <div style={{ minWidth: 0 }}>
              <p style={{ fontFamily: C.sans, fontSize: 12, color: C.negro, lineHeight: 1.55, margin: 0, letterSpacing: "0.01em" }}>
                {salida.texto}
              </p>
              {salida.consejos && <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, lineHeight: 1.5, margin: "7px 0 0", letterSpacing: "0.02em" }}>{t.docTips}</p>}
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            {salida.principal === "manual"
              ? [salidaBtn(t.docFallbackManual, usarManual, true), salidaBtn(t.docRetake, () => camRef.current.click(), false)]
              : [salidaBtn(t.docRetake, () => camRef.current.click(), true), salidaBtn(t.docFallbackManual, usarManual, false)]}
            {salida.releer && salidaBtn(t.retry, releer, false)}
          </div>
        </div>
      )}

      {d.showFallback && (
        <div style={{ position: "fixed", inset: 0, zIndex: 500, background: "rgba(62,63,63,.42)", backdropFilter: "blur(4px)",
          display: "grid", placeItems: "center", padding: 20 }}
          onClick={(e) => { if (e.target === e.currentTarget) update({ showFallback: false }); }}>
          <div style={{ width: "min(440px,100%)", background: C.white, borderRadius: 22, padding: "clamp(24px,5vw,30px)",
            boxShadow: "0 28px 80px rgba(62,63,63,.18)", animation: "rise .3s " + C.ease + " both" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 12 }}>
              <Sparkle size={13} color={C.peach} />
              <span style={{ fontFamily: C.serif, fontSize: 22, color: C.negro, lineHeight: 1.15 }}>{t.docFallbackTitle}</span>
            </div>
            {d.dataUrl && <img src={d.dataUrl} alt="" style={{ width: "100%", maxHeight: 150, objectFit: "contain", borderRadius: 12, border: `1px solid ${C.grisCalido}`, background: C.beige, marginBottom: 14 }} />}
            <p style={{ fontFamily: C.sans, fontSize: 12.5, color: C.tierra, lineHeight: 1.6, margin: "0 0 18px", letterSpacing: "0.01em" }}>{t.docFallbackBody}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {salidaBtn(t.docFallbackManual, usarManual, true)}
              {salidaBtn(t.docFallbackUpload, () => { update({ showFallback: false }); camRef.current.click(); }, false)}
            </div>
            <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, lineHeight: 1.5, margin: "14px 0 0", textAlign: "center", letterSpacing: "0.02em" }}>{t.docFallbackTip}</p>
          </div>
        </div>
      )}

      {showFields && (
        <div style={{ background: C.beige, borderRadius: 12, padding: 16, marginTop: 14, animation: "rise .4s " + C.ease + " both" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 14 }}>
            <Sparkle size={11} color={C.taupe} />
            <span style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.taupe, fontWeight: 500 }}>{d.manual ? t.docManualLabel : t.autoFilled}</span>
          </div>
          {d.manual && d.dataUrl && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              <img src={d.dataUrl} alt="" style={{ width: 44, height: 44, borderRadius: 9, objectFit: "cover", border: `1px solid ${C.grisCalido}` }} />
            </div>
          )}
          <Field label={t.fullName} value={d.name || ""} required onChange={(v) => update({ name: v })} />
          <div style={{ marginTop: 12 }}><Field label={t.idNumber} value={d.id || ""} required={!!d.pideId} onChange={(v) => update({ id: v })} /></div>
          <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "12px 0 0", letterSpacing: "0.02em", lineHeight: 1.5 }}>{t.confirmData}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- LAYOUT WRAPPERS ---------- */
function Screen({ children, maxW = 460, flowTop = true, pad }) {
  return (
    <div className="sp-screen" style={{ position: "relative", background: C.alabaster, alignItems: "center", overflow: "clip" }}>
      {flowTop && (
        <div style={{ position: "absolute", top: -60, left: "50%", transform: "translateX(-50%)", width: "min(820px,150%)", height: 320, opacity: 0.4, pointerEvents: "none" }}>
          <FlowLine variant={2} width={64} />
        </div>
      )}
      <div className="sp-center" style={{ maxWidth: maxW, position: "relative", zIndex: 2,
        padding: pad || "clamp(30px,6vh,76px) clamp(20px,5vw,28px) 64px", margin: "auto" }}>
        {children}
      </div>
    </div>
  );
}

function TopBar({ t, onSwitchLang, onHome }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 26 }}>
      {/* las dos piezas miden 44 px para el dedo; el margen negativo deja el dibujo donde estaba */}
      <button onClick={onHome} className="sp-link" title={onHome ? (t && t.code === "en" ? "Back" : "Un paso atrás") : undefined}
        aria-label={onHome ? (t && t.code === "en" ? "Back" : "Un paso atrás") : undefined}
        style={{ background: "none", border: "none", padding: 8, margin: -8, minWidth: 44, minHeight: 44, cursor: onHome ? "pointer" : "default",
          display: "flex", alignItems: "center", justifyContent: "flex-start" }}>
        <LogoS size={28} />
      </button>
      <button onClick={onSwitchLang} className="sp-link" aria-label={t.code === "es" ? "English" : "Español"}
        style={{ background: "transparent", border: "none", padding: "8px 0", margin: "-8px 0", minHeight: 44, cursor: "pointer", display: "flex", alignItems: "center" }}>
        <span style={{ border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "7px 15px", fontFamily: C.sans, fontSize: 10, letterSpacing: "0.18em",
          color: C.tierra, fontWeight: 500 }}>{t.code === "es" ? "EN" : "ES"}</span>
      </button>
    </div>
  );
}

function Steps({ step, t, labels }) {
  const ls = labels || [t.stepBooker, t.stepDocs, t.stepContact, t.stepRules];
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 30px", maxWidth: 360 }}>
      {ls.map((l, i) => (
        <React.Fragment key={l}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", display: "grid", placeItems: "center",
              background: i <= step ? C.negro : C.alabaster, border: `1px solid ${i <= step ? C.negro : C.grisCalido}`,
              transition: "all .36s " + C.ease }}>
              {i < step
                ? <Icon name="check" size={13} color={C.alabaster} />
                : <span style={{ color: i === step ? C.peach : C.tierra, fontSize: 10, fontFamily: C.sans, fontWeight: 600 }}>{i + 1}</span>}
            </div>
            <span style={{ fontFamily: C.sans, fontSize: 8.5, letterSpacing: "0.14em", textTransform: "uppercase",
              color: i <= step ? C.negro : C.tierra, fontWeight: 500 }}>{l}</span>
          </div>
          {i < ls.length - 1 && <div style={{ flex: 1, height: 1, background: i < step ? C.negro : C.grisCalido,
            margin: "0 8px", marginBottom: 18, transition: "background .36s " + C.ease }} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function H({ children, sub, align = "center" }) {
  return (
    <div style={{ textAlign: align, marginBottom: 28 }}>
      <h1 style={{ fontFamily: C.serif, fontWeight: 400, fontSize: 36, lineHeight: 1.08, color: C.negro,
        margin: 0, letterSpacing: "-0.01em", textWrap: "balance" }}>{children}</h1>
      {sub && <p style={{ fontFamily: C.sans, fontSize: 13.5, lineHeight: 1.65, color: C.tierra,
        margin: align === "center" ? "14px auto 0" : "14px 0 0", maxWidth: 380, letterSpacing: "0.02em", textWrap: "pretty" }}>{sub}</p>}
    </div>
  );
}

function Alert({ tone = "soft", title, body }) {
  const block = tone === "block";
  return (
    <div style={{ display: "flex", gap: 13, alignItems: "flex-start",
      background: block ? "#FBEEEA" : C.beige, border: `1px solid ${block ? "rgba(233,130,106,.3)" : C.grisCalido}`,
      borderRadius: 16, padding: "16px 18px", marginBottom: 20 }}>
      <div style={{ flexShrink: 0, marginTop: 2 }}><Sparkle size={13} color={C.peach} /></div>
      <div>
        <div style={{ fontFamily: C.serif, fontSize: 18, color: C.negro, marginBottom: 5, lineHeight: 1.2 }}>{title}</div>
        <div style={{ fontFamily: C.sans, fontSize: 12.5, lineHeight: 1.6, color: C.tierra, letterSpacing: "0.01em" }}>{body}</div>
      </div>
    </div>
  );
}

function Spinner({ color = C.alabaster, size = 14 }) {
  return <span className="sp-spin" style={{ width: size, height: size, border: `2px solid ${C.grisCalido}`,
    borderTopColor: color, borderRadius: "50%", display: "inline-block" }} />;
}

/* ---------- LINE-ART ICONS (Lucide-weight, 1.4 stroke) ---------- */
const Icon = ({ name, size = 22, color = C.negro, strokeWidth = 1.4 }) => {
  const s = { width: size, height: size, stroke: color, strokeWidth, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  const p = {
    checkin: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 9h18M8 3v4M16 3v4M8 14l3 3 5-6" /></>,
    visits: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11l2 2 4-4" /></>,
    parqueo: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M9 16V8h3.5a2.5 2.5 0 0 1 0 5H9" /></>,
    factura: <><path d="M6 3h9l3 3v13.5a.5.5 0 0 1-.8.4L15 18l-1.5 1.4a.7.7 0 0 1-1 0L11 18l-1.5 1.4a.7.7 0 0 1-1 0L7 18l-1.2 1.3a.5.5 0 0 1-.8-.4V3z" /><path d="M9 8h6M9 11h6M9 14h4" /></>,
    zap: <path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z" />,
    flame: <><path d="M12 3c1 3-2 4-2 7a2 2 0 0 0 4 0c0-1-.5-2-.5-2 2 1 3.5 3 3.5 5.5a5 5 0 0 1-10 0C7 9 11 8 12 3z" /></>,
    tv: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M8 21h8" /></>,
    wifi: <><path d="M2 8.5C5.5 5.5 18.5 5.5 22 8.5M5 12c3-2.5 11-2.5 14 0M8 15.5c2-1.5 6-1.5 8 0" /><circle cx="12" cy="19" r="1" /></>,
    manual: <><path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z" /><path d="M8 7h7M8 11h7M8 15h4" /></>,
    chat: <><path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-6.5A8 8 0 1 1 21 12z" /></>,
    review: <><path d="M12 3l2.5 6 6.5.5-5 4.3 1.6 6.4L12 16.8 6.4 20.2 8 13.8l-5-4.3L9.5 9z" /></>,
    emergency: <><path d="M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z" /><path d="M12 8v4M12 16h.01" /></>,
    activities: <><path d="M3 17l4-8 4 5 3-6 4 9" /><circle cx="18" cy="6" r="2" /></>,
    amenities: <><path d="M3 21V10l9-7 9 7v11" /><path d="M9 21v-6h6v6" /></>,
    upsells: <><path d="M12 2l2.4 5.6L20 9l-4 4.3.9 6.1L12 16.7 7.1 19.4 8 13.3 4 9l5.6-1.4z" /></>,
    selflove: <><path d="M12 21s-7-4.5-7-9.5A4 4 0 0 1 12 8a4 4 0 0 1 7 3.5C19 16.5 12 21 12 21z" /></>,
    check: <path d="M5 12l4 4 10-11" />,
    help: <><circle cx="12" cy="12" r="9.2" /><path d="M9.2 9a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1-1.4 1.9v.4" /><path d="M12 17.6v.05" /></>,
    arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
    arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
    copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></>,
    link: <><path d="M10 13.5a4 4 0 0 0 5.7.4l2.8-2.8a4 4 0 0 0-5.6-5.7l-1.3 1.3" /><path d="M14 10.5a4 4 0 0 0-5.7-.4l-2.8 2.8a4 4 0 0 0 5.6 5.7l1.3-1.3" /></>,
    refresh: <><path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
    upload: <><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></>,
    camera: <><path d="M4 8a2 2 0 0 1 2-2h1.5l1-2h5l1 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="3.4" /></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.6" /><path d="M21 16l-5-5-8 8" /></>,
    download: <><path d="M12 4v12M7 11l5 5 5-5" /><path d="M4 20h16" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    pin: <><path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
    phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L20 18v3a1 1 0 0 1-1 1A16 16 0 0 1 3 6a1 1 0 0 1 1-1" />,
    whatsapp: <><path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.2-5.3A8.5 8.5 0 1 1 21 11.5z" /><path d="M8.5 9c0 4 2.5 6.5 6.5 6.5" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="M16.2 16.2L21 21" /></>,
    folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
    folderOpen: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V11" /><path d="M3 9h18l-2 9.2a1 1 0 0 1-1 .8H6a1 1 0 0 1-1-.8z" /></>,
    chevron: <path d="M6 9l6 6 6-6" />,
    chevronDown: <path d="M6 9l6 6 6-6" />,
    chevronUp: <path d="M6 15l6-6 6 6" />,
    alert: <><path d="M12 3l9 16H3z" /><path d="M12 10v4M12 17h.01" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>,
    key: <><circle cx="8" cy="14" r="4" /><path d="M11 11l9-9M17 4l3 3M14 7l3 3" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    trash: <><path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="M3 3l18 18M10.6 10.6a3 3 0 004.2 4.2M9.9 5.1A9.6 9.6 0 0112 5c6.5 0 10 7 10 7a17 17 0 01-3.3 4M6.6 6.6A17 17 0 002 12s3.5 7 10 7a9.6 9.6 0 003.6-.7" /></>,
    x: <path d="M6 6l12 12M18 6L6 18" />,
  };
  return <svg viewBox="0 0 24 24" style={s} aria-hidden="true">{p[name]}</svg>;
};

/* ---------- MOVIMIENTO CON SENTIDO (hub.spacioam.com/ds/movimiento.md) ----------
   Las piezas (window.SAMov) vienen de hub.spacioam.com/ds/movimiento.js. Si no cargaron (la red), todo funciona igual,
   sin animar: el texto del error, el cambio de pestaña y la fila que se va siguen ahí. Con prefers-reduced-motion,
   SAMov no anima (solo el borde rojo, el hueco se cierra de una vez). */
/* 4 · el no se ve antes de leerlo: el campo se sacude y queda en rojo hasta que se vuelve a escribir (va con su texto). */
function saSacudir(...els) { if (!window.SAMov) return; els.forEach((el) => { if (el) window.SAMov.sacudir(el); }); }
/* 6 · nada salta: el alto de la fila baja a 0 y después se quita (listo). gap: el espacio del contenedor, que también se cierra. */
function saQuitar(el, listo, gap) {
  if (!el || !window.SAMov) { listo(); return; }
  window.SAMov.quitar(el, listo);
  if (gap && el.classList.contains("sa-se-va")) el.style.marginBottom = -gap + "px";
}
/* 5 · la píldora viaja: la barra (ref) tiene un <i className="sa-pildora"> y la opción elegida lleva aria-pressed o aria-selected.
   La primera vez se pone sin animar; después se desliza. Sin SAMov, la opción elegida conserva su propio fondo. */
function useSaPildora(ref, valor) {
  React.useLayoutEffect(() => {
    const b = ref.current; if (!b || !window.SAMov) return undefined;
    const poner = () => {
      const on = b.querySelector('[aria-pressed="true"],[aria-selected="true"]'), p = b.querySelector(".sa-pildora");
      if (!on || !p || !on.offsetWidth) return;
      const primera = !p.style.width; if (primera) p.style.transition = "none";
      window.SAMov.pildora(b, on);
      if (primera) { void p.offsetWidth; p.style.transition = ""; }
      b.setAttribute("data-pildora", "lista");
    };
    poner(); window.addEventListener("resize", poner);
    return () => window.removeEventListener("resize", poner);
  }, [valor]);
}
/* 3 · sale de donde tocaste: al abrirse, el panel crece desde el botón que lo abrió. */
function useSaDesde(abierto, panelRef, botonRef) {
  React.useLayoutEffect(() => { if (abierto && window.SAMov && panelRef.current && botonRef.current) window.SAMov.desde(panelRef.current, botonRef.current); }, [abierto]);
}
/* el fundido de siempre, solo si SAMov no está (si está, lo reemplaza sa-desde) */
const saFundido = (a) => (window.SAMov ? undefined : a);

Object.assign(window, {
  saSacudir, saQuitar, useSaPildora, useSaDesde, saFundido,
  LogoMain, LogoS, LogoStamp, Sparkle, FlowLine, Brush3D, WeaveHero, Foto, Grain, Btn, Field,
  PhoneInput, DocUploader, readDocumentAI, readDocumentRobust, rotateDataUrl, compressDocPhoto, Screen, TopBar, Steps, H, Alert, Spinner, Icon,
});
