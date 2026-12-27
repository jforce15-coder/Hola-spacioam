/* ============================================================
   SPACIO AM — ADMIN login + control panel + reservation summary
   · Hidden login (email + password) → control panel
   · Roster pulled from Hospitable (API / MCP adapter; demo fallback)
   · Quick-view dropdown (today default) + status + property filters
   · Compact, image-free list for fast scanning
   · Per row: view summary · download (print → PDF) · resend email
   · Summary = all collected data + identity docs watermarked
   ============================================================ */
const { useState: useStateAd, useMemo: useMemoAd, useEffect: useEffectAd, useRef: useRefAd, useCallback: useCallbackAd } = React;

/* ---------- ADMIN LOGIN MODAL ---------- */
function AdminLogin({ t, onClose, onSuccess }) {
  const [email, setEmail] = useStateAd("");
  const [pass, setPass] = useStateAd("");
  const [err, setErr] = useStateAd("");
  const [busy, setBusy] = useStateAd(false);
  const [needPass, setNeedPass] = useStateAd(false);   // primer ingreso: crear contraseña
  const passRef = useRefAd(null), np1Ref = useRefAd(null), np2Ref = useRefAd(null);   // el campo con error se sacude (Movimiento con sentido, regla 4)
  const [np1, setNp1] = useStateAd("");
  const [np2, setNp2] = useStateAd("");
  const es = t.code === "es";
  // guarda identidad + permisos del control unificado para el header y Mi cuenta
  const finish = (e, profile) => {
    try {
      if (profile) {
        const p = adminProfile();
        saveAdminProfile({ ...p, userId: profile.user_id || p.userId, name: profile.nombre || p.name || "",
          avatar: profile.foto || p.avatar || "", secondary: profile.email_alterno || p.secondary || "",
          role: (window.SAAuth ? window.SAAuth.roleFor(profile) : (profile.apps && profile.apps.hola)) || p.role || "" });
      }
    } catch (_) {}
    setBusy(false); onSuccess(e);
  };
  // respaldo: un admin guardado en el servidor (hoja Admins, con hash). Nada se compara en el navegador.
  const legacy = (e) => {
    const mal = () => { setBusy(false); setErr(t.adminLoginErr); saSacudir(passRef.current); };
    Backend.adminLogin(e, pass).then((r) => {
      if (r && r.ok) finish(e, null); else mal();
    }).catch(mal);
  };
  const submit = () => {
    setErr(""); setBusy(true);
    const e = (email || "").trim().toLowerCase();
    if (!window.SAAuth) { legacy(e); return; }
    window.SAAuth.login(e, pass).then((r) => {
      // ok + permiso en ESTA app (SAAuth.roleFor usa la clave correcta) → entra
      if (r && r.ok && r.profile && window.SAAuth.roleFor(r.profile)) { finish(e, r.profile); return; }
      // primer ingreso: existe pero aún no tiene contraseña
      if (r && r.error === "needs_password") { setBusy(false); setNeedPass(true); return; }
      // sin permiso en hola, o endpoint caído → login viejo
      legacy(e);
    }).catch(() => legacy(e));
  };
  const createPass = () => {
    setErr(""); const e = (email || "").trim().toLowerCase();
    if ((np1 || "").length < 6) { setErr(es ? "Mínimo 6 caracteres." : "At least 6 characters."); saSacudir(np1Ref.current); return; }
    if (np1 !== np2) { setErr(es ? "Las contraseñas no coinciden." : "Passwords don't match."); saSacudir(np2Ref.current); return; }
    setBusy(true);
    window.SAAuth.setInitialPassword(e, np1).then((r) => {
      if (r && r.ok && r.profile && window.SAAuth.roleFor(r.profile)) finish(e, r.profile);
      else { setBusy(false); setErr(t.adminLoginErr); }
    }).catch(() => { setBusy(false); setErr(t.adminLoginErr); });
  };
  const fieldStyle = { width: "100%", boxSizing: "border-box", padding: "13px 15px", borderRadius: 12,
    border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 15, color: C.negro, outline: "none", letterSpacing: "0.01em" };
  const lbl = { display: "block", fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginBottom: 7, fontWeight: 500 };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(62,63,63,.42)", backdropFilter: "blur(4px)",
      display: "grid", placeItems: "center", padding: 20 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: "min(400px,94vw)", background: C.white, borderRadius: 22, padding: "clamp(26px,5vw,34px)",
        boxShadow: "0 28px 80px rgba(62,63,63,.18)", animation: "rise .3s " + C.ease + " both" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
          <span style={{ width: 52, height: 52, borderRadius: 15, background: C.beige, display: "grid", placeItems: "center" }}>
            <Icon name="lock" size={22} color={C.negro} />
          </span>
        </div>
        {needPass ? (
          <React.Fragment>
            <div style={{ textAlign: "center", marginBottom: 22 }}>
              <div style={{ fontFamily: C.serif, fontSize: 24, color: C.negro, lineHeight: 1.1 }}>{es ? "Crea tu contraseña" : "Create your password"}</div>
              <p style={{ fontFamily: C.sans, fontSize: 12.5, color: C.tierra, margin: "8px 0 0", letterSpacing: "0.02em" }}>{es ? "Es tu primer ingreso con " + e_lower(email) : "First sign-in for " + e_lower(email)}</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div><span style={lbl}>{es ? "Nueva contraseña" : "New password"}</span>
                <input ref={np1Ref} type="password" value={np1} autoFocus onChange={(e) => { setNp1(e.target.value); setErr(""); }} style={fieldStyle} placeholder="••••••••" /></div>
              <div><span style={lbl}>{es ? "Repítela" : "Repeat it"}</span>
                <input ref={np2Ref} type="password" value={np2} onChange={(e) => { setNp2(e.target.value); setErr(""); }} onKeyDown={(e) => e.key === "Enter" && createPass()} style={fieldStyle} placeholder="••••••••" /></div>
              {err && <p style={{ color: C.peach, fontFamily: C.sans, fontSize: 12, margin: 0, letterSpacing: "0.02em" }}>{err}</p>}
              <div style={{ marginTop: 6 }}><Btn full onClick={createPass} disabled={busy || !np1 || !np2}>{busy ? <><Spinner /> {t.validating}</> : (es ? "Crear y entrar" : "Create & enter")}</Btn></div>
            </div>
          </React.Fragment>
        ) : (
          <React.Fragment>
            <div style={{ textAlign: "center", marginBottom: 22 }}>
              <div style={{ fontFamily: C.serif, fontSize: 26, color: C.negro, lineHeight: 1.1 }}>{t.adminLoginTitle}</div>
              <p style={{ fontFamily: C.sans, fontSize: 12.5, color: C.tierra, margin: "8px 0 0", letterSpacing: "0.02em" }}>{t.adminLoginSub}</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <span style={lbl}>{t.adminLoginEmail}</span>
                <input type="email" value={email} autoFocus onChange={(e) => { setEmail(e.target.value); setErr(""); }}
                  onKeyDown={(e) => e.key === "Enter" && submit()} style={fieldStyle} placeholder="nombre@spacioam.com" />
              </div>
              <div>
                <span style={lbl}>{t.adminLoginPass}</span>
                <input ref={passRef} type="password" value={pass} onChange={(e) => { setPass(e.target.value); setErr(""); }}
                  onKeyDown={(e) => e.key === "Enter" && submit()} style={fieldStyle} placeholder="••••••••" />
              </div>
              {err && <p style={{ color: C.peach, fontFamily: C.sans, fontSize: 12, margin: 0, letterSpacing: "0.02em" }}>{err}</p>}
              {(() => {   /* Rastro: por qué te sacó la última vez (js/sa-sesion.js · SASesion.salidas), si fue en la última hora */
                let s = null; try { s = ((window.SASesion && window.SASesion.salidas && window.SASesion.salidas()) || []).filter((x) => x.h === location.host && Date.now() - x.t < 3600000)[0] || null; } catch (_) {}
                return s ? <p style={{ color: C.tierra, fontFamily: C.sans, fontSize: 11, margin: 0, lineHeight: 1.45 }}>{(es ? "Te sacó a las " : "Signed out at ") + new Date(s.t).toLocaleTimeString(es ? "es" : "en", { hour: "2-digit", minute: "2-digit" }) + " · " + s.m + (s.x ? " · " + s.x : "")}</p> : null;
              })()}
              <div style={{ marginTop: 6 }}>
                <Btn full onClick={submit} disabled={busy || !email || !pass}>{busy ? <><Spinner /> {t.validating}</> : t.adminLoginBtn}</Btn>
              </div>
              <p style={{ textAlign: "center", fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "4px 0 0", letterSpacing: "0.03em" }}>{t.adminLoginHint}</p>
            </div>
          </React.Fragment>
        )}
      </div>
    </div>
  );
}
function e_lower(s) { return (s || "").trim().toLowerCase(); }

/* ---------- BACKEND CONNECTION MODAL ---------- */
function HospitablePanel({ t, onClose, onSaved }) {
  const cfg0 = Backend.loadConfig();
  const fromConfig = (window.SPACIO_CONFIG && window.SPACIO_CONFIG.backendUrl) || "";
  const [endpoint, setEndpoint] = useStateAd(cfg0.endpoint || fromConfig || "");
  const [testState, setTestState] = useStateAd(""); // "" | testing | ok | fail
  const connected = Backend.isConnected();
  const fieldStyle = { width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: 12,
    border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 13, color: C.negro, outline: "none", letterSpacing: "0.01em" };
  const save = () => { Backend.saveConfig({ endpoint: endpoint.trim() }); onSaved(); };
  const disconnect = () => { Backend.disconnect(); onSaved(); };
  const test = async () => {
    setTestState("testing");
    try {
      Backend.saveConfig({ endpoint: endpoint.trim() });
      await Backend.ping();
      setTestState("ok");
    } catch (e) { setTestState("fail"); }
  };
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 400, background: "rgba(62,63,63,.42)", backdropFilter: "blur(4px)",
      display: "grid", placeItems: "center", padding: 20 }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width: "min(460px,94vw)", background: C.white, borderRadius: 22, padding: "clamp(24px,5vw,32px)",
        boxShadow: "0 28px 80px rgba(62,63,63,.18)", animation: "rise .3s " + C.ease + " both" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
          <div>
            <div style={{ fontFamily: C.serif, fontSize: 24, color: C.negro, lineHeight: 1.1 }}>{t.hospTitle}</div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 7, marginTop: 8 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: connected ? "#1F8A5B" : C.taupe }} />
              <span style={{ fontFamily: C.sans, fontSize: 11.5, color: connected ? "#1F8A5B" : C.tierra, letterSpacing: "0.02em" }}>{connected ? t.hospConnected : t.hospDisconnected}</span>
            </div>
          </div>
          <button onClick={onClose} className="sp-btn" style={{ width: 38, height: 38, borderRadius: 11, border: `1px solid ${C.grisCalido}`, background: C.white, cursor: "pointer", display: "grid", placeItems: "center" }}><Icon name="x" size={17} color={C.negro} /></button>
        </div>

        <span style={{ display: "block", fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginBottom: 7, fontWeight: 500 }}>{t.hospEndpoint}</span>
        <input value={endpoint} onChange={(e) => { setEndpoint(e.target.value); setTestState(""); }} style={fieldStyle} placeholder={t.hospEndpointPh} />

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, minHeight: 22 }}>
          <button onClick={test} disabled={!endpoint.trim() || testState === "testing"} className="sp-btn"
            style={{ background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "8px 14px",
              fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 7, opacity: !endpoint.trim() ? 0.5 : 1 }}>
            {testState === "testing" ? <><Spinner /> {t.hospTesting}</> : <><Icon name="refresh" size={14} color={C.negro} /> {t.hospTest}</>}
          </button>
          {testState === "ok" && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: C.sans, fontSize: 12, color: "#1F8A5B", letterSpacing: "0.02em" }}><Icon name="check" size={15} color="#1F8A5B" /> {t.hospOk}</span>}
          {testState === "fail" && <span style={{ fontFamily: C.sans, fontSize: 12, color: C.peach, letterSpacing: "0.02em" }}>{t.hospFail}</span>}
        </div>

        <p style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, lineHeight: 1.6, margin: "16px 0 18px", letterSpacing: "0.01em" }}>{t.hospNote}</p>

        <div style={{ display: "flex", gap: 10 }}>
          {connected && <Btn variant="outline" onClick={disconnect}>{t.hospDisconnect}</Btn>}
          <div style={{ flex: 1 }} />
          <Btn variant="peach" onClick={save} disabled={!endpoint.trim()}>{t.hospSave}</Btn>
        </div>
      </div>
    </div>
  );
}

/* ---------- WATERMARKED IDENTITY DOCUMENT ----------
   Circular Spacio AM stamp + the phrase "Documentación de registro"
   repeated in evenly-spaced parallel rows across the whole document,
   all at low opacity so the ID data stays fully legible. */
function WatermarkedDoc({ src, t }) {
  const label = (t.sumWatermark || "Documentación de registro").toUpperCase();
  // ONE tile holds the phrase drawn HORIZONTALLY (never rotated inside the tile),
  // in a 2-row brick layout so there are no vertical alignment channels. The
  // whole layer is then rotated as a unit via CSS transform → rows stay perfectly
  // straight and continuous edge to edge, with no clipping or overlap. Bold + a
  // touch less transparency per the brand request.
  const W = 380, H = 116;
  const wm = encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}'>` +
    `<g font-family='Montserrat,Arial,sans-serif' font-size='12.5' font-weight='700' letter-spacing='2.5' fill='%23938B8A' fill-opacity='0.25'>` +
    `<text x='8' y='42'>${label}</text>` +
    `<text x='${8 + W / 2}' y='100'>${label}</text>` +
    `<text x='${8 - W / 2}' y='100'>${label}</text>` +
    `</g></svg>`
  );
  if (!src) {
    return (
      <div style={{ minHeight: 120, borderRadius: 12, border: `1px dashed ${C.grisCalido}`, background: C.beige,
        display: "grid", placeItems: "center", fontFamily: C.sans, fontSize: 12, color: C.tierra, letterSpacing: "0.02em", padding: 20, textAlign: "center" }}>
        {t.sumNoImage}
      </div>
    );
  }
  return (
    <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", border: `1px solid ${C.grisCalido}`, background: C.white }}>
      <img src={src} alt="documento" style={{ display: "block", width: "100%", height: "auto", objectFit: "contain" }} />
      {/* straight parallel rows: horizontal tile, whole layer rotated as a unit */}
      <div style={{ position: "absolute", top: "-60%", left: "-30%", width: "160%", height: "220%",
        transform: "rotate(-22deg)", transformOrigin: "center", backgroundImage: `url("data:image/svg+xml,${wm}")`,
        backgroundRepeat: "repeat", backgroundSize: `${W}px ${H}px`, pointerEvents: "none" }} />
      {/* small circular stamp in a corner — neon peach tint, 40% opacity */}
      <div style={{ position: "absolute", right: "5%", bottom: "6%", width: "8%", maxWidth: 36, aspectRatio: "1", opacity: 0.6,
        pointerEvents: "none", background: "#FF6F52",
        WebkitMaskImage: "url(assets/brand/logo-stamp-transparent.png)", maskImage: "url(assets/brand/logo-stamp-transparent.png)",
        WebkitMaskSize: "contain", maskSize: "contain", WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat",
        WebkitMaskPosition: "center", maskPosition: "center" }} />
    </div>
  );
}

/* ---------- SUMMARY ROW HELPERS ---------- */
function SumRow({ label, value }) {
  if (!value) return null;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16, padding: "10px 0", borderBottom: `1px solid ${C.beige}` }}>
      <span className="sum-label" style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: C.earthDark || "#6E6663", fontWeight: 600, flexShrink: 0 }}>{label}</span>
      <span style={{ fontFamily: C.sans, fontSize: 14, color: C.negro, textAlign: "right", letterSpacing: "0.01em", fontWeight: 500 }}>{value}</span>
    </div>
  );
}
function SumSection({ title, children }) {
  return (
    <div className="sum-section" style={{ marginTop: 26 }}>
      <div style={{ fontFamily: C.serif, fontSize: 20, color: C.negro, marginBottom: 6, lineHeight: 1.15 }}>{title}</div>
      {children}
    </div>
  );
}
const phoneStr = (p) => {
  if (!p) return null;
  if (typeof p === "string") return p.trim() || null;
  return (p.number || "").trim() ? `${p.code || "+502"} ${p.number}` : null;
};

/* Robust print: clone the summary into a body-level portal so no ancestor
   (fixed overlay / #root / transforms) can clip it. Critically, WAIT for every
   image (ID docs + stamps) to decode before printing — otherwise iOS prints
   collapsed-height boxes and truncates to a single page. */
function printSummary() {
  const src = document.getElementById("summary-print");
  if (!src) { window.print(); return; }
  const clone = src.cloneNode(true);
  clone.removeAttribute("id");
  clone.querySelectorAll(".sum-noprint").forEach((n) => n.remove());
  clone.style.width = "100%"; clone.style.maxWidth = "none"; clone.style.boxShadow = "none";
  clone.style.borderRadius = "0"; clone.style.animation = "none"; clone.style.padding = "0";

  // Open the summary as its OWN top-level document and print that. This is the
  // only reliable way when the app runs inside an iframe (e.g. a preview): an
  // in-place window.print() there prints the whole parent page, not the report.
  const css = "@page{margin:14mm}" +
    "*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;box-sizing:border-box}" +
    "html,body{margin:0;padding:0;background:#fff;color:#3E3F3F;font-family:Montserrat,-apple-system,system-ui,Segoe UI,sans-serif}" +
    "body{padding:24px}" +
    "img{max-width:100%!important;max-height:190mm!important;height:auto!important;display:block}" +
    ".sum-section{break-inside:auto;page-break-inside:auto}" +
    ".sum-guest-list{display:block!important;break-inside:auto;page-break-inside:auto}" +
    ".sum-guest-list>*{margin-bottom:18px}" +
    ".sum-card{break-inside:avoid;page-break-inside:avoid}" +
    /* each registered guest prints on its own page so info/photos never split; rules stay with the last guest */
    ".sum-guest-list>.sum-card{break-before:page;page-break-before:always}" +
    ".sum-noprint{display:none!important}";
  const doc = "<!doctype html><html><head><meta charset='utf-8'><base href='" + location.href + "'><title>Resumen de registro</title><style>" +
    css + "</style></head><body>" + clone.outerHTML + "</body></html>";

  let w = null;
  try { w = window.open("", "_blank"); } catch (e) { w = null; }
  if (w && w.document) {
    w.document.open(); w.document.write(doc); w.document.close();
    const go = () => {
      const imgs = Array.from(w.document.images || []);
      Promise.all(imgs.map((im) => im.complete ? Promise.resolve() : new Promise((r) => { im.onload = im.onerror = () => r(); })))
        .then(() => setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 300));
    };
    if (w.document.readyState === "complete") go(); else w.onload = go;
    return;
  }
  // fallback (popup blocked): in-place portal print
  const old = document.getElementById("print-portal");
  if (old) old.remove();
  const portal = document.createElement("div");
  portal.id = "print-portal";
  portal.appendChild(clone);
  document.body.appendChild(portal);
  let done = false;
  const cleanup = () => { if (done) return; done = true; portal.remove(); window.removeEventListener("afterprint", cleanup); };
  window.addEventListener("afterprint", cleanup);
  const imgs = Array.from(portal.querySelectorAll("img"));
  Promise.all(imgs.map((img) => (img.complete && img.naturalWidth > 0) ? Promise.resolve() : (img.decode ? img.decode().catch(() => {}) : new Promise((res) => { img.onload = img.onerror = () => res(); }))))
    .then(() => requestAnimationFrame(() => setTimeout(() => { try { window.print(); } catch (e) {} }, 150)));
  setTimeout(cleanup, 60000);
}


/* ============================================================
   DESCARGAR PDF DEL REGISTRO — archivo .pdf real, idéntico al del Hub.
   Lo arma hub.spacioam.com/js/sa-registro-pdf.js (una sola fuente). Antes de armarlo
   espera a TODOS los documentos de identidad y reintenta los que fallen.
   ============================================================ */
function holaAviso(texto, ms) {
  let el = document.getElementById("hola-aviso");
  if (!el) {
    el = document.createElement("div"); el.id = "hola-aviso"; el.setAttribute("role", "status");
    el.style.cssText = "position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;background:#3E3F3F;color:#FAFAFA;" +
      "font-family:Montserrat,system-ui,sans-serif;font-size:13px;letter-spacing:.02em;padding:12px 18px;border-radius:999px;box-shadow:0 10px 30px rgba(62,63,63,.25);max-width:90vw;text-align:center;transition:opacity .2s";
    document.body.appendChild(el);
  }
  el.textContent = texto; el.style.opacity = "1";
  clearTimeout(el._t);
  if (ms) el._t = setTimeout(() => { el.style.opacity = "0"; setTimeout(() => el.remove(), 250); }, ms);
}
function cargarPdfLib() {
  if (window.SARegistroPDF) return Promise.resolve();
  return new Promise((ok, mal) => {
    const s = document.createElement("script"); s.src = "https://hub.spacioam.com/js/sa-registro-pdf.js";
    s.onload = () => ok(); s.onerror = () => mal(new Error("pdf-lib")); document.head.appendChild(s);
  });
}
let _pdfOcupado = false;
async function descargarRegistro(h, rec, docImgs) {
  if (_pdfOcupado) return; _pdfOcupado = true;
  try {
    holaAviso("Preparando PDF…");
    await cargarPdfLib();
    let r = rec;
    if (!r && Backend.isConnected && Backend.isConnected()) { holaAviso("Leyendo el registro…"); r = await Backend.getRegistration(h.code); }
    if (r && docImgs) r = { ...r, guests: (r.guests || []).map((g) => (g && !g.docImage && g.docFileId && docImgs[g.docFileId]) ? { ...g, docImage: docImgs[g.docFileId] } : g) };
    const res = await window.SARegistroPDF.descargar({ h, rec: r || null, imagen: (id) => Backend.getDocImage(id), alAvanzar: (t) => holaAviso(t) });
    holaAviso(res.faltan ? "PDF descargado · " + res.faltan + " documento(s) no cargaron; vuelve a intentarlo en un momento" : "PDF descargado", res.faltan ? 6000 : 2500);
  } catch (e) {
    holaAviso("No se pudo generar el PDF. Revisa tu conexión e intenta de nuevo.", 5000);
  } finally { _pdfOcupado = false; }
}

/* ============================================================
   ENLACE FIRMADO POR RESERVA
   Genera hola.spacioam.com/#r=CODIGO&s=FIRMA&t=seccion — el huésped entra
   directo, sin escribir su código. Se puede apuntar a una sección concreta.
   ============================================================ */
const GUEST_LINK_TILES = ["", "checkin", "wifi", "parqueo", "manual", "amenities", "visits", "factura"];
function GuestLinkButton({ t, h }) {
  const es = t.code === "es";
  const [open, setOpen] = useStateAd(false);
  const [tile, setTile] = useStateAd("");
  const [url, setUrl] = useStateAd("");
  const [fail, setFail] = useStateAd("");
  const [copied, setCopied] = useStateAd(false);
  const [busy, setBusy] = useStateAd(false);
  const base = typeof window !== "undefined" ? window.location.origin : "";
  const gen = (tl) => {
    setBusy(true); setCopied(false); setFail("");
    Backend.guestLink({ code: h.code, tile: tl, base })
      .then((r) => {
        if (r && r.url) { setUrl(r.url); return; }
        setUrl("");
        // distingue "sin backend" de "backend viejo sin esta función": el
        // segundo es el caso real hasta que se pegue el Code.gs nuevo
        const err = (r && r.error) || "";
        setFail(err === "no-endpoint" ? "conn" : err === "forbidden" ? "sesion" : "stale");
      })
      .catch(() => { setUrl(""); setFail("stale"); })
      .finally(() => setBusy(false));
  };
  useEffectAd(() => { if (open) gen(tile); }, [open, tile]);
  const copy = () => {
    if (!url) return;
    try { navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch (e) {}
  };
  const label = (k) => k === "" ? (es ? "Menú completo" : "Full menu") : (t.tiles && t.tiles[k] ? t.tiles[k].t : k);
  return (
    <>
      <Btn variant="ghost" onClick={() => setOpen(true)} style={{ padding: "11px 16px" }}>
        <Icon name="link" size={15} color={C.negro} /> {es ? "Enlace directo" : "Direct link"}
      </Btn>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(62,63,63,.34)",
          backdropFilter: "blur(6px)", display: "grid", placeItems: "center", padding: 20 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 460, background: C.white, borderRadius: 22,
            border: `1px solid ${C.grisCalido}`, boxShadow: "0 28px 80px rgba(62,63,63,.14)", padding: "26px 24px 22px" }}>
            <h3 style={{ fontFamily: C.serif, fontSize: 22, color: C.negro, margin: "0 0 6px" }}>{es ? "Enlace directo" : "Direct link"}</h3>
            <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, letterSpacing: "0.03em", lineHeight: 1.7, margin: "0 0 18px", textWrap: "pretty" }}>
              {es ? "El huésped entra a su estancia sin escribir el código. El enlace es único por reserva y deja de funcionar un día después del check-out."
                  : "The guest enters their stay without typing the code. The link is unique per reservation and stops working a day after check-out."}
            </p>
            <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.2em", textTransform: "uppercase", color: C.taupe, fontWeight: 600, marginBottom: 8 }}>
              {es ? "Abrir en" : "Open at"}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 16 }}>
              {GUEST_LINK_TILES.map((k) => (
                <button key={k || "all"} onClick={() => setTile(k)} className="sp-btn"
                  style={{ background: tile === k ? C.negro : "transparent", color: tile === k ? C.alabaster : C.tierra,
                    border: `1px solid ${tile === k ? C.negro : C.grisCalido}`, borderRadius: 999, padding: "7px 13px",
                    fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.04em", cursor: "pointer", fontWeight: 500 }}>
                  {label(k)}
                </button>
              ))}
            </div>
            <div style={{ background: fail ? "rgba(233,130,106,.09)" : C.alabaster, border: `1px solid ${fail ? "rgba(233,130,106,.32)" : C.grisCalido}`,
              borderRadius: 12, padding: "12px 14px", fontFamily: C.sans, fontSize: fail ? 11.5 : 11, color: C.negro,
              letterSpacing: "0.02em", lineHeight: fail ? 1.65 : 1.4, wordBreak: fail ? "normal" : "break-all", minHeight: 20, textWrap: "pretty" }}>
              {busy ? (es ? "Generando…" : "Generating…")
                : url ? url
                : fail === "conn" ? (es ? "No hay conexión con el backend. Conéctalo desde Gestionar conexión." : "No backend connection. Connect it from Manage connection.")
                : fail === "sesion" ? (es ? "Vuelve a entrar con tu usuario para crear el enlace." : "Sign in again to create the link.")
                : (es ? "Falta actualizar el backend. Pega el Code.gs nuevo en Apps Script y crea una versión nueva de la implementación."
                      : "The backend needs updating. Paste the new Code.gs into Apps Script and create a new deployment version.")}
            </div>
            <div style={{ display: "flex", gap: 9, marginTop: 16 }}>
              <Btn variant="peach" onClick={copy} disabled={!url} style={{ padding: "11px 18px", opacity: url ? 1 : 0.4 }}>
                <Icon name={copied ? "check" : "copy"} size={15} color={C.white} /> {copied ? (es ? "Copiado" : "Copied") : (es ? "Copiar enlace" : "Copy link")}
              </Btn>
              <Btn variant="ghost" onClick={() => setOpen(false)} style={{ padding: "11px 16px" }}>{es ? "Cerrar" : "Close"}</Btn>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ============================================================
   RESERVATION SUMMARY — full document (email / PDF to admins)
   ============================================================ */
function ReservationSummary({ t, h, rec: localRec, onClose, onResend, autoPrint, avail, onReset, resetting, done }) {
  const lang = t.code;
  const es = lang === "es";
  const av = avail || { email: false, whatsapp: false };
  const generated = new Date().toLocaleString(lang === "en" ? "en-US" : "es-GT", { dateStyle: "long", timeStyle: "short" });
  const fmtDateTime = (v) => { try { return new Date(typeof v === "number" ? v : v).toLocaleString(lang === "en" ? "en-US" : "es-GT", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { return "—"; } };
  const [fetchedRec, setFetchedRec] = useStateAd(null);
  const [loadingRec, setLoadingRec] = useStateAd(false);
  const [recErr, setRecErr] = useStateAd("");
  const [docImgs, setDocImgs] = useStateAd({});     // fileId → data URL
  const [docsLoading, setDocsLoading] = useStateAd(false);
  const retryDoc = (id) => {
    if (!id) return;
    setDocsLoading(true);
    Backend.getDocImage(id).then((img) => {
      if (img) setDocImgs((prev) => ({ ...prev, [id]: img }));
      setDocsLoading(false);
    }).catch(() => setDocsLoading(false));
  };
  const [confirmReset, setConfirmReset] = useStateAd(false);
  const rec = localRec || fetchedRec;
  const guests = rec?.guests || [];
  const booker = rec?.booker;
  const sumDone = !!rec || h.statusForm === "completo";
  // no local record but the booking is completed → pull the full data from the backend
  useEffectAd(() => {
    if (!localRec && h.statusForm === "completo" && Backend.isConnected()) {
      setLoadingRec(true);
      Backend.getRegistration(h.code).then((r) => {
        setFetchedRec(r);
        setRecErr(r ? "" : (Backend._lastRegError || "not-found"));
        setLoadingRec(false);
        // los documentos llegan después, uno por uno (así nada se cae por tamaño)
        const ids = ((r && r.guests) || []).map((g) => g.docFileId).filter(Boolean);
        if (!ids.length) return;
        // en paralelo: cada documento aparece en cuanto llega (antes iban en fila
        // y el botón de descargar esperaba minutos por el último)
        setDocsLoading(true);
        let left = ids.length;
        ids.forEach((id) => {
          Backend.getDocImage(id).then((img) => {
            if (img) setDocImgs((prev) => ({ ...prev, [id]: img }));
            if (--left === 0) setDocsLoading(false);
          }).catch(() => { if (--left === 0) setDocsLoading(false); });
        });
      }).catch(() => { setRecErr("network-error"); setLoadingRec(false); });
    }
  }, []);
  useEffectAd(() => {
    if (!autoPrint) return;   // (ya no se usa: Descargar genera el PDF directamente)
  }, [autoPrint, loadingRec, docsLoading]);

  // Documentos que falten en el registro local (antes solo se pedían cuando el registro venía del
  // servidor; con el registro local, las imágenes guardadas por id nunca se cargaban).
  useEffectAd(() => {
    if (!localRec || !Backend.isConnected || !Backend.isConnected()) return;
    const ids = (localRec.guests || []).filter((g) => g && !g.docImage && g.docFileId).map((g) => g.docFileId);
    if (!ids.length) return;
    setDocsLoading(true);
    let left = ids.length;
    ids.forEach((id) => {
      Backend.getDocImage(id).then((img) => { if (img) setDocImgs((prev) => ({ ...prev, [id]: img })); })
        .catch(() => {}).finally(() => { if (--left === 0) setDocsLoading(false); });
    });
  }, []);
  // registro de envíos de ESTA reserva (solo admin) — para ver si hubo problema
  const [logRows, setLogRows] = useStateAd(null);
  const [logOpen, setLogOpen] = useStateAd(false);
  useEffectAd(() => {
    if (!(Backend.isConnected && Backend.isConnected() && Backend.listSendLog)) return;
    Backend.listSendLog({ code: h.code, limit: 20 }).then((l) => { if (l) setLogRows(l); });
  }, []);

  return (
    <div className="sum-overlay" style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(62,63,63,.42)", backdropFilter: "blur(4px)",
      display: "flex", justifyContent: "center", alignItems: "flex-start", overflowY: "auto", padding: "clamp(12px,4vh,40px) 0" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div id="summary-print" style={{ width: "min(720px,94vw)", background: C.white, borderRadius: 22, boxShadow: "0 28px 80px rgba(62,63,63,.18)",
        padding: "clamp(22px,4vw,40px)", animation: "rise .3s " + C.ease + " both" }}>

        {/* toolbar */}
        <div className="sum-noprint" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 22, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
            <Btn variant="peach" onClick={() => descargarRegistro(h, rec, docImgs)} style={{ padding: "11px 18px" }}><Icon name="download" size={15} color={C.white} /> {t.sumPrint}</Btn>
            <Btn variant="ghost" onClick={av.email ? () => onResend("email") : undefined} disabled={!av.email} style={{ padding: "11px 16px", opacity: av.email ? 1 : 0.4, cursor: av.email ? "pointer" : "not-allowed" }} title={av.email ? "" : (es ? "Sin correo en esta propiedad" : "No email")}><Icon name="mail" size={15} color={C.negro} /> {es ? "Correo" : "Email"}</Btn>
            <Btn variant="ghost" onClick={av.whatsapp ? () => onResend("whatsapp") : undefined} disabled={!av.whatsapp} style={{ padding: "11px 16px", opacity: av.whatsapp ? 1 : 0.4, cursor: av.whatsapp ? "pointer" : "not-allowed" }} title={av.whatsapp ? (es ? "Incluye al administrador" : "") : (es ? "Sin WhatsApp en esta propiedad" : "No WhatsApp")}><Icon name="whatsapp" size={15} color={C.negro} /> WhatsApp</Btn>
            <GuestLinkButton t={t} h={h} />          </div>          <button onClick={onClose} className="sp-btn" style={{ width: 40, height: 40, borderRadius: 12, border: `1px solid ${C.grisCalido}`,
            background: C.white, cursor: "pointer", display: "grid", placeItems: "center" }}><Icon name="x" size={18} color={C.negro} /></button>
        </div>

        {/* estado de envíos de esta reserva (solo admin, no se imprime) — colapsable */}
        {logRows && logRows.length > 0 && (() => {
          const errCount = logRows.filter((r) => r.status !== "OK").length;
          const okCount = logRows.length - errCount;
          return (
          <div className="sum-noprint" style={{ border: `1px solid ${C.grisCalido}`, borderRadius: 14, marginBottom: 20, background: C.alabaster, overflow: "hidden" }}>
            <button onClick={() => setLogOpen((v) => !v)} className="sp-btn" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
              background: "transparent", border: "none", cursor: "pointer", padding: "12px 15px", textAlign: "left" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <span style={{ fontFamily: C.sans, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 700 }}>{es ? "Estado de envíos" : "Send status"}</span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: C.sans, fontSize: 10.5, color: "#177A4F", letterSpacing: "0.02em" }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#1F8A5B" }} />{okCount}</span>
                  {errCount > 0 && <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: C.sans, fontSize: 10.5, color: C.peach, letterSpacing: "0.02em" }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.peach }} />{errCount}</span>}
                </span>
              </span>
              <span style={{ flexShrink: 0, transform: logOpen ? "rotate(180deg)" : "none", transition: "transform .18s " + C.ease }}><Icon name="chevron" size={16} color={C.tierra} /></span>
            </button>
            {logOpen && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "2px 15px 14px" }}>
              {logRows.map((r, i) => {
                const ok = r.status === "OK";
                const chLabel = { "email": es ? "Correo encargado" : "Manager email", "whatsapp": "WhatsApp", "email-huesped": es ? "Correo huésped" : "Guest email", "pdf": "PDF", "guardado": es ? "Guardado" : "Save" }[r.channel] || r.channel;
                let when = ""; try { when = new Date(r.at).toLocaleString(es ? "es-GT" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) {}
                return (
                  <div key={i} style={{ display: "flex", gap: 9, alignItems: "flex-start" }}>
                    <span style={{ flexShrink: 0, marginTop: 5, width: 7, height: 7, borderRadius: "50%", background: ok ? "#1F8A5B" : C.peach }} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span style={{ fontFamily: C.sans, fontSize: 11.5, color: C.negro, letterSpacing: "0.01em" }}><b>{chLabel}</b>{r.to ? ` · ${r.to}` : ""}</span>
                      {!ok && r.detail && <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.peach, lineHeight: 1.5, marginTop: 2, wordBreak: "break-word", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }} title={r.detail}>{r.detail}</div>}
                    </div>
                    <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 9.5, color: C.tierra, whiteSpace: "nowrap" }}>{when}</span>
                  </div>
                );
              })}
            </div>
            )}
          </div>
          );
        })()}

        {/* letterhead */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, paddingBottom: 20, borderBottom: `1.5px solid ${C.negro}` }}>
          <div>
            <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.28em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, marginBottom: 8 }}>{t.sumTitle}</div>
            <div style={{ fontFamily: C.serif, fontSize: 30, color: C.negro, lineHeight: 1.05 }}>{h.propertyShort}</div>
            {(() => {
              // only show the subtitle line when it adds info beyond the title
              const sub = (h.propertyName && h.propertyName !== h.propertyShort) ? h.propertyName : "";
              const apt = (h.apartment && !String(sub || h.propertyShort).includes(h.apartment)) ? h.apartment : "";
              const line = [sub, apt].filter(Boolean).join(" · ");
              return line ? <div style={{ fontFamily: C.sans, fontSize: 12, color: C.negro, marginTop: 4, letterSpacing: "0.02em" }}>{line}</div> : null;
            })()}
          </div>
          <LogoStamp size={64} />
        </div>

        {/* status pill */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, background: sumDone ? "rgba(31,138,91,.12)" : C.beige,
            border: `1px solid ${sumDone ? "rgba(31,138,91,.4)" : C.grisCalido}`, borderRadius: 999, padding: "6px 13px",
            fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", color: sumDone ? "#177A4F" : C.negro, fontWeight: 700 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: sumDone ? "#1F8A5B" : C.taupe }} />
            {sumDone ? t.adminStatusDone : t.adminStatusPending}
          </span>
          <span style={{ fontFamily: C.sans, fontSize: 11, color: C.negro, letterSpacing: "0.02em" }}>{t.sumGenerated}: {generated}</span>
          {rec && (rec.completedAt || rec.acceptedRulesAt) && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: C.sans, fontSize: 11, color: C.negro, letterSpacing: "0.02em",
              background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "6px 13px" }}>
              <Icon name="clock" size={13} color={C.peach} /> {es ? "Formulario recibido" : "Form received"}: {fmtDateTime(rec.completedAt || rec.acceptedRulesAt)}
            </span>
          )}
          {rec && rec.startedAt && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: C.sans, fontSize: 11, color: C.negro, letterSpacing: "0.02em",
              background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "6px 13px" }}>
              <Icon name="clock" size={13} color={C.tierra} /> {es ? "Formulario iniciado" : "Form started"}: {fmtDateTime(rec.startedAt)}
            </span>
          )}
          {rec && rec.completedBy && rec.completedBy !== "huésped" && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: C.sans, fontSize: 11, color: C.negro, letterSpacing: "0.02em",
              background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "6px 13px" }}>
              {es ? "Finalizado por" : "Finished by"}: {rec.completedBy}
            </span>
          )}
        </div>

        {rec?.docsFolderUrl && (
          <a href={rec.docsFolderUrl} target="_blank" rel="noopener" className="sum-noprint" style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 14, textDecoration: "none",
            background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "9px 15px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em", fontWeight: 500 }}>
            <Icon name="download" size={14} color={C.negro} /> {t.sumOpenFolder}
          </a>
        )}

        {/* booking */}
        <SumSection title={t.sumBooking}>
          <SumRow label={t.sumBooking} value={h.code} />
          <SumRow label={t.checkin} value={`${h.checkin} · 3:00 PM`} />
          <SumRow label={t.checkout} value={`${h.checkout} · 11:00 AM`} />
          <SumRow label={t.capacity} value={`${t.upTo} ${h.maxCapacity}`} />
          <SumRow label={t.adminAssignedTo} value={h.assignedEmail} />
        </SumSection>

        {!rec && (
          <div style={{ marginTop: 22, background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 14, padding: "16px 18px",
            fontFamily: C.sans, fontSize: 12.5, color: C.negro, lineHeight: 1.6, letterSpacing: "0.01em", display: "flex", alignItems: "center", gap: 10 }}>
            {loadingRec ? <><Spinner color={C.taupe} /> {t.reading}</> : (
              recErr && h.statusForm === "completo"
                ? <div>
                    <div>{es ? "No pudimos leer el registro desde la base de datos." : "We couldn't read the registration from the database."}</div>
                    <div style={{ fontSize: 11, color: C.tierra, marginTop: 4 }}>
                      {recErr === "timeout" ? (es ? "La consulta tardó demasiado. Vuelve a abrir el resumen." : "The query timed out. Open the summary again.")
                        : recErr === "not-found" ? (es ? "El envío del huésped se cortó antes de guardar sus datos, así que no hay nada que mostrar. Reinicia el formulario para que lo llene de nuevo." : "The guest's submission was cut off before their data was saved, so there's nothing to show. Reset the form so they fill it in again.")
                        : recErr}
                    </div>
                    <button onClick={() => { setRecErr(""); setLoadingRec(true); Backend.getRegistration(h.code).then((r) => { setFetchedRec(r); setRecErr(r ? "" : (Backend._lastRegError || "not-found")); setLoadingRec(false); }); }}
                      className="sp-btn" style={{ marginTop: 10, background: C.negro, color: C.alabaster, border: "none", borderRadius: 10, padding: "8px 15px",
                        fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.06em", cursor: "pointer" }}>{es ? "Reintentar" : "Retry"}</button>
                  </div>
                : (h.statusForm === "completo" ? t.adminDoneElsewhere : t.adminNoDocs)
            )}
          </div>
        )}

        {rec && (<>
          {/* who booked */}
          <SumSection title={t.sumBookedBy}>
            <div style={{ fontFamily: C.sans, fontSize: 13, color: C.negro, letterSpacing: "0.01em", lineHeight: 1.6 }}>
              {booker?.type === "third" ? t.sumBookerThird : t.sumBookerSelf}
            </div>
            {booker?.type === "third" && booker.doc && (
              <div className="sum-card" style={{ marginTop: 14, background: C.beige, borderRadius: 14, padding: "16px 18px" }}>
                <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.negro, fontWeight: 600, marginBottom: 10 }}>{t.sumManager}</div>
                <SumRow label={t.fullName} value={booker.doc.name} />
                <SumRow label={t.idNumber} value={booker.doc.id} />
                <SumRow label={t.phone} value={phoneStr(booker.phone)} />
                <SumRow label={t.emergency} value={phoneStr(booker.emergency)} />
                <SumRow label={t.email} value={booker.email} />
                {booker.doc.docImage && <div style={{ marginTop: 14 }}><WatermarkedDoc src={booker.doc.docImage} t={t} /></div>}
              </div>
            )}
          </SumSection>

          {/* contact */}
          <SumSection title={t.sumContact}>
            <SumRow label={t.email} value={rec.contact?.email} />
            <SumRow label={t.phone} value={phoneStr(rec.contact?.phone)} />
            <SumRow label={t.sumEmergency} value={phoneStr(rec.contact?.emergency)} />
          </SumSection>

          {/* guests + documents */}
          <SumSection title={`${t.sumGuests} (${guests.length})`}>
            <div className="sum-guest-list" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {guests.map((g, i) => (
                <div key={i} className="sum-card" style={{ border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "16px 18px", background: C.alabaster }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8 }}>
                    <span style={{ fontFamily: C.serif, fontSize: 18, color: C.negro }}>{t.sumGuest} {i + 1}</span>
                    {g.main && <span style={{ fontFamily: C.sans, fontSize: 8.5, letterSpacing: "0.16em", textTransform: "uppercase", background: C.peach, color: C.white, padding: "4px 9px", borderRadius: 999, fontWeight: 600 }}>{t.main}</span>}
                    {g.manual && <span style={{ fontFamily: C.sans, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.tierra }}>· {t.editManual}</span>}
                  </div>
                  <SumRow label={t.fullName} value={g.name || "—"} />
                  <SumRow label={t.idNumber} value={g.id || "—"} />
                  <div style={{ marginTop: 14, fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.negro, fontWeight: 600, marginBottom: 8 }}>{t.sumDocs}</div>
                  {(() => {
                    const img = g.docImage || (g.docFileId && docImgs[g.docFileId]);
                    if (img) return <WatermarkedDoc src={img} t={t} />;
                    if (g.docFileId && docsLoading) return (
                      <div className="sa-esq sum-noprint" aria-label={es ? "Cargando documento" : "Loading document"} style={{ maxWidth: 340 }}><i className="g" /></div>
                    );
                    if (g.docFileId) return (
                      <div style={{ display: "flex", flexDirection: "column", gap: 9, alignItems: "flex-start" }}>
                        <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, letterSpacing: "0.02em" }}>
                          {es ? "No pudimos traer la imagen del documento." : "We couldn't load the document image."}
                        </div>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} className="sum-noprint">
                          <button onClick={() => retryDoc(g.docFileId)} className="sp-btn"
                            style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 10, padding: "9px 15px",
                              fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}>
                            <Icon name="refresh" size={14} color={C.alabaster} /> {es ? "Reintentar" : "Retry"}
                          </button>
                          {g.docUrl && (
                            <a href={g.docUrl} target="_blank" rel="noopener" style={{ display: "inline-flex", alignItems: "center", gap: 8, textDecoration: "none",
                              background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "9px 15px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em" }}>
                              <Icon name="review" size={14} color={C.negro} /> {t.sumViewDoc}</a>
                          )}
                        </div>
                      </div>
                    );
                    if (g.docUrl) return (
                      <a href={g.docUrl} target="_blank" rel="noopener" className="sum-noprint" style={{ display: "inline-flex", alignItems: "center", gap: 8, textDecoration: "none",
                        background: C.negro, color: C.alabaster, borderRadius: 10, padding: "10px 16px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em", fontWeight: 500 }}>
                        <Icon name="review" size={14} color={C.alabaster} /> {t.sumViewDoc}</a>
                    );
                    return <WatermarkedDoc src={null} t={t} />;
                  })()}
                </div>
              ))}
            </div>
          </SumSection>

          {/* rules acceptance */}
          <SumSection title={t.sumRules}>
            <div style={{ display: "flex", gap: 11, alignItems: "flex-start", background: C.beige, borderRadius: 14, padding: "14px 16px" }}>
              <span style={{ flexShrink: 0, marginTop: 1 }}><Icon name="check" size={16} color="#1F8A5B" /></span>
              <div style={{ fontFamily: C.sans, fontSize: 12.5, color: C.negro, lineHeight: 1.6, letterSpacing: "0.01em" }}>
                {t.sumRulesAccepted}
                {rec.acceptedRulesAt && <span style={{ display: "block", color: C.negro, marginTop: 3, fontSize: 11.5 }}>
                  {new Date(rec.acceptedRulesAt).toLocaleString(lang === "en" ? "en-US" : "es-GT", { dateStyle: "long", timeStyle: "short" })}
                </span>}
              </div>
            </div>
          </SumSection>
        </>)}

        {done && onReset && (
          <div className="sum-noprint" style={{ marginTop: 26, paddingTop: 20, borderTop: `1px solid ${C.beige}` }}>
            {confirmReset ? (
              <div style={{ background: C.alabaster, border: `1px solid rgba(233,130,106,.45)`, borderRadius: 14, padding: "16px 18px" }}>
                <div style={{ fontFamily: C.serif, fontSize: 16, color: C.negro, marginBottom: 6 }}>
                  {es ? "¿Reiniciar este formulario?" : "Reset this form?"}
                </div>
                <p style={{ fontFamily: C.sans, fontSize: 11.5, lineHeight: 1.65, color: C.tierra, margin: "0 0 14px", letterSpacing: "0.01em", maxWidth: 460 }}>
                  {es
                    ? `El huésped ${h.guestName || h.code} volverá a llenar su registro desde cero. El registro anterior queda guardado en la hoja marcado como reiniciado.`
                    : `Guest ${h.guestName || h.code} will fill in the registration again from scratch. The previous record stays in the sheet, marked as reset.`}
                </p>
                <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                  <button onClick={resetting ? undefined : onReset} className="sp-btn"
                    style={{ background: C.peach, color: C.white, border: "none", borderRadius: 11, padding: "10px 17px", fontFamily: C.sans, fontSize: 11,
                      letterSpacing: "0.05em", fontWeight: 500, cursor: resetting ? "wait" : "pointer", opacity: resetting ? 0.6 : 1, display: "inline-flex", alignItems: "center", gap: 7 }}>
                    <Icon name="refresh" size={14} color={C.white} />
                    {resetting ? (es ? "Reiniciando…" : "Resetting…") : (es ? "Sí, reiniciar" : "Yes, reset")}
                  </button>
                  <button onClick={() => setConfirmReset(false)} className="sp-btn"
                    style={{ background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 11, padding: "10px 17px",
                      fontFamily: C.sans, fontSize: 11, letterSpacing: "0.05em", cursor: "pointer" }}>
                    {es ? "Cancelar" : "Cancel"}
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setConfirmReset(true)} className="sp-btn"
                style={{ background: "transparent", color: C.peach, border: `1px solid rgba(233,130,106,.5)`, borderRadius: 11, padding: "10px 16px",
                  fontFamily: C.sans, fontSize: 11, letterSpacing: "0.05em", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}>
                <Icon name="refresh" size={14} color={C.peach} /> {es ? "Reiniciar formulario" : "Reset form"}
              </button>
            )}
          </div>
        )}

        <div style={{ textAlign: "center", marginTop: 30, paddingTop: 20, borderTop: `1px solid ${C.beige}` }}>
          <div style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.06em", color: C.negro }}>hola@spacioam.com · spacioam.com</div>
        </div>
      </div>
    </div>
  );
}

/* ---------- styled select ---------- */
function AdSelect({ label, value, onChange, options }) {
  return (
    <label style={{ display: "block", minWidth: 150 }}>
      <span style={{ display: "block", fontFamily: C.sans, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginBottom: 6, fontWeight: 600 }}>{label}</span>
      <div style={{ position: "relative" }}>
        <select value={value} onChange={(e) => onChange(e.target.value)}
          style={{ appearance: "none", WebkitAppearance: "none", width: "100%", padding: "10px 34px 10px 13px", borderRadius: 11,
            border: `1px solid ${C.grisCalido}`, background: C.white, fontFamily: C.sans, fontSize: 13, color: C.negro, cursor: "pointer", outline: "none", letterSpacing: "0.01em" }}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}><Icon name="chevron" size={15} color={C.tierra} /></span>
      </div>
    </label>
  );
}

/* ---- perfil del administrador (nombre/foto en este dispositivo) ---- */
function adminProfile() { try { return JSON.parse(localStorage.getItem("spacioam_admin_profile")) || {}; } catch (e) { return {}; } }
function saveAdminProfile(p) { try { localStorage.setItem("spacioam_admin_profile", JSON.stringify(p)); } catch (e) {} }
function loadFormsFirst() { try { return JSON.parse(localStorage.getItem("spacioam_admin_formsFirst2")) || {}; } catch (e) { return {}; } }
function saveFormsFirst(o) { try { localStorage.setItem("spacioam_admin_formsFirst2", JSON.stringify(o)); } catch (e) {} }
function loadFormsBaseline() { try { return JSON.parse(localStorage.getItem("spacioam_admin_formsBaseline2")); } catch (e) { return null; } }
function saveFormsBaseline(o) { try { localStorage.setItem("spacioam_admin_formsBaseline2", JSON.stringify(o)); } catch (e) {} }

/* Construye las notificaciones del panel a partir de seguimiento + registros. */
function buildAdminNotis({ roster, records, gacc, strm, alerts, formsFirst, es, goTab, openReservation, lt, openLt }) {
  const out = [];
  (lt || []).forEach((l) => {
    if (l.estado !== "activa") return;
    const who = (l.guest && l.guest.nombre) || l.code, ctx = [l.propertyName, l.code].filter(Boolean).join(" · ");
    const go = () => openLt && openLt(l.code);
    if (l.counts.revision) out.push({ id: "ltrev|" + l.code + "|" + l.counts.revision, tipo: "accion", subcat: "Long Term",
      texto: es ? (who + " subió un comprobante.") : (who + " uploaded a receipt."), contexto: ctx, ts: Date.now(), peso: 26000, abrir: go });
    if (l.unread) out.push({ id: "ltmsg|" + l.code + "|" + l.unread, tipo: "accion", subcat: "Long Term",
      texto: es ? (who + " te escribió.") : (who + " sent a message."), contexto: ctx, ts: Date.now(), peso: 24000, abrir: go });
    if (l.counts.luzSinMonto) out.push({ id: "ltluz|" + l.code + "|" + l.counts.luzSinMonto, tipo: "accion", subcat: "Long Term",
      texto: es ? (who + ": falta el monto de luz.") : (who + ": electricity amount missing."), contexto: ctx, ts: Date.now(), peso: 21000, abrir: go });
    if (l.counts.vencido) out.push({ id: "ltdue|" + l.code + "|" + l.counts.vencido, tipo: "alerta", subcat: "Long Term",
      texto: es ? (who + ": " + l.counts.vencido + " pago" + (l.counts.vencido === 1 ? "" : "s") + " vencido" + (l.counts.vencido === 1 ? "" : "s") + ".") : (who + ": " + l.counts.vencido + " overdue payment(s)."),
      contexto: ctx, ts: Date.now(), peso: 29000, abrir: go });
  });
  (roster || []).forEach((h) => {
    const code = normCode(h.code);
    const done = h.statusForm === "completo" || (records && records[h.id]);
    if (!done || !code) return;
    const ts = formsFirst[code]; if (!ts) return;
    if (Date.now() - ts > 7 * 86400000) return;   // solo avisos recientes
    // solo si el check-in es hoy o mañana
    const b = checkinBucket ? checkinBucket(h.checkin) : null;
    if (b !== "today" && b !== "tomorrow") return;
    out.push({ id: "form|" + code, tipo: "accion", subcat: es ? "Registro completado" : "Form completed",
      texto: es ? ((h.guestName || h.propertyName || h.code) + " completó su registro.") : ((h.guestName || h.propertyName || h.code) + " completed their form."),
      contexto: [h.propertyName, h.checkin].filter(Boolean).join(" · "), ts, peso: 4000,
      abrir: () => openReservation && openReservation(h) });
  });
  (gacc || []).forEach((g) => {
    if (g.status === "aprobado" || g.status === "rechazado") return;
    const n = (g.guests || []).length;
    out.push({ id: "gacc|" + g.id, tipo: "accion", subcat: es ? "Nuevos invitados" : "Guest access",
      texto: es ? (n + " " + (n === 1 ? "invitado" : "invitados") + " por autorizar.") : (n + " guest(s) to approve."),
      contexto: (g.apartment || g.code || ""), ts: g.at || Date.now(), peso: 22000, abrir: () => goTab && goTab("seguimiento") });
  });
  (strm || []).forEach((s) => {
    if (s.status === "resuelto") return;
    out.push({ id: "strm|" + s.id, tipo: "accion", subcat: es ? "Código QR de streaming" : "Streaming QR",
      texto: es ? "Un huésped envió el QR de su TV." : "A guest sent their TV QR.",
      contexto: (s.apartment || s.code || ""), ts: s.at || Date.now(), peso: 16000, abrir: () => goTab && goTab("seguimiento") });
  });
  const dayAnchor = new Date(); dayAnchor.setHours(0, 0, 0, 0);
  const dayTs = dayAnchor.getTime();  // estable durante el día → el push no se repite
  if (alerts && alerts.invoices > 0) out.push({ id: "inv|" + alerts.invoices, tipo: "alerta", subcat: es ? "Facturas" : "Invoices",
    texto: es ? (alerts.invoices + " factura" + (alerts.invoices === 1 ? "" : "s") + " por revisar.") : (alerts.invoices + " invoice(s) to review."),
    contexto: "", ts: dayTs, peso: 30000, abrir: () => goTab && goTab("seguimiento") });
  if (alerts && alerts.incidents > 0) out.push({ id: "inc|" + alerts.incidents, tipo: "alerta", subcat: es ? "Incidencias" : "Incidents",
    texto: es ? (alerts.incidents + " incidencia" + (alerts.incidents === 1 ? "" : "s") + " de acceso.") : (alerts.incidents + " access incident(s)."),
    contexto: "", ts: dayTs, peso: 28000, abrir: () => goTab && goTab("seguimiento") });
  return out.sort((a, b) => (b.peso || 0) - (a.peso || 0) || (b.ts || 0) - (a.ts || 0));
}

/* Un solo botón de actualizar: el icono gira y una barra estima el avance. */
function RefreshControl({ t, connected, refreshing, deep, onRefresh, onDeep, onConnect }) {
  const es = t.code === "es";
  const [pct, setPct] = useStateAd(0);
  const [left, setLeft] = useStateAd(0);
  const raf = useRefAd(null);
  useEffectAd(() => {
    if (!refreshing) { setPct(0); setLeft(0); if (raf.current) cancelAnimationFrame(raf.current); return; }
    const est = (deep ? 60 : 12) * 1000, start = Date.now();
    const tick = () => { const e = Date.now() - start; setPct(Math.min(0.94, e / est)); setLeft(Math.max(0, Math.ceil((est - e) / 1000))); raf.current = requestAnimationFrame(tick); };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [refreshing, deep]);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 13, flexWrap: "wrap", marginBottom: 14 }}>
      <button onClick={refreshing ? undefined : onRefresh} disabled={refreshing} title={es ? "Actualizar" : "Refresh"} className="sp-btn"
        style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 42, height: 42, borderRadius: "50%",
          background: C.white, border: `1px solid ${C.grisCalido}`, cursor: refreshing ? "wait" : "pointer", flexShrink: 0, boxShadow: "0 4px 16px rgba(62,63,63,.05)" }}>
        <span className={refreshing ? "sp-spin" : ""} style={{ display: "inline-flex" }}><Icon name="refresh" size={18} color={refreshing ? C.peach : C.negro} /></span>
      </button>
      {refreshing ? (
        <div style={{ flex: 1, minWidth: 160, maxWidth: 320 }}>
          <div style={{ height: 6, borderRadius: 999, background: C.beige, overflow: "hidden" }}>
            <div style={{ height: "100%", width: (pct * 100) + "%", background: C.peach, borderRadius: 999, transition: "width .2s linear" }} />
          </div>
          <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.04em", marginTop: 5 }}>
            {es ? "Actualizando" : "Updating"}{left ? " · ~" + left + "s" : "…"}
          </div>
        </div>
      ) : (
        <React.Fragment>
          <span style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, letterSpacing: "0.02em" }}>
            {connected ? (es ? "Datos al día" : "Up to date") : (es ? "Sin conexión con el backend" : "Backend offline")}
          </span>
          {connected && onDeep && (
            <button onClick={onDeep} className="sp-link" style={{ background: "transparent", border: "none", cursor: "pointer", color: C.tierra,
              fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.06em", textDecoration: "underline", textUnderlineOffset: 3 }}>
              {es ? "Sincronización completa" : "Full sync"}
            </button>
          )}
          {!connected && onConnect && (
            <button onClick={onConnect} className="sp-btn" style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 10,
              padding: "8px 14px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em", cursor: "pointer", fontWeight: 500 }}>
              {es ? "Conectar" : "Connect"}
            </button>
          )}
        </React.Fragment>
      )}
    </div>
  );
}

/* Mi cuenta (admin) — foto, nombre, correo (+ secundario) y contraseña.
   Lo que el control unificado soporta se escribe allá (SAAuth); el resto queda
   en este dispositivo. */
function AdminAccountModal({ t, profile, email, onSave, onClose }) {
  const es = t.code === "es";
  const auth = !!window.SAAuth;
  const [name, setName] = useStateAd(profile.name || "");
  const [avatar, setAvatar] = useStateAd(profile.avatar || "");
  const [mail, setMail] = useStateAd(email || "");
  const [secondary, setSecondary] = useStateAd(profile.secondary || "");
  const [curPass, setCurPass] = useStateAd("");
  const [newPass, setNewPass] = useStateAd("");
  const [busy, setBusy] = useStateAd(false);
  const [msg, setMsg] = useStateAd("");
  const fileRef = useRefAd(null);
  const pick = (f) => { if (!f) return; const r = new FileReader(); r.onload = () => setAvatar(String(r.result || "")); r.readAsDataURL(f); };
  const save = async () => {
    setBusy(true); setMsg("");
    let newEmail = (email || "").toLowerCase();
    try {
      if (auth) {
        if (avatar && avatar !== (profile.avatar || "")) { try { await window.SAAuth.setPhoto(email, avatar); } catch (e) {} }
        const wantMail = (mail || "").trim().toLowerCase();
        if (wantMail && wantMail !== newEmail) {
          const r = await window.SAAuth.setEmail(email, wantMail);
          if (r && r.ok) newEmail = wantMail; else { setBusy(false); setMsg(es ? "No se pudo cambiar el correo." : "Couldn't change email."); return; }
        }
        if (curPass && newPass) {
          if (newPass.length < 6) { setBusy(false); setMsg(es ? "La contraseña nueva es muy corta." : "New password too short."); return; }
          const r = await window.SAAuth.setPassword(newEmail, curPass, newPass);
          if (!(r && r.ok)) { setBusy(false); setMsg(es ? "Contraseña actual incorrecta." : "Current password incorrect."); return; }
        }
      }
    } catch (e) {}
    onSave({ name, avatar, secondary, email: newEmail });
  };
  const lbl = { display: "block", fontFamily: C.sans, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginBottom: 6, fontWeight: 600 };
  const inp = { width: "100%", boxSizing: "border-box", padding: "11px 13px", borderRadius: 11, border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 13.5, color: C.negro, outline: "none", letterSpacing: "0.01em" };
  return (
    <div onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(62,63,63,.42)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", padding: 20 }}>
      <div style={{ width: "min(440px,94vw)", maxHeight: "90vh", overflowY: "auto", background: C.white, borderRadius: 22, padding: "clamp(22px,5vw,28px)", boxShadow: "0 28px 80px rgba(62,63,63,.18)", animation: "rise .3s " + C.ease + " both" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 16 }}>
          <Sparkle size={13} color={C.peach} />
          <span style={{ fontFamily: C.serif, fontSize: 22, color: C.negro }}>{es ? "Mi cuenta" : "My account"}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", overflow: "hidden", background: C.beige, border: `1px solid ${C.grisCalido}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontFamily: C.sans, fontSize: 20, fontWeight: 600, color: C.tierra }}>
            {avatar ? <img src={avatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initialsOf(name || email)}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => pick(e.target.files && e.target.files[0])} />
            <button onClick={() => fileRef.current && fileRef.current.click()} className="sp-btn" style={{ background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "8px 14px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em", cursor: "pointer" }}>{es ? "Cambiar foto" : "Change photo"}</button>
            {avatar && <button onClick={() => setAvatar("")} className="sp-link" style={{ background: "transparent", border: "none", cursor: "pointer", color: C.tierra, fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.06em", textDecoration: "underline", textUnderlineOffset: 3, textAlign: "left" }}>{es ? "Quitar" : "Remove"}</button>}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
          <div><span style={lbl}>{es ? "Nombre" : "Name"}</span><input value={name} onChange={(e) => setName(e.target.value)} style={inp} placeholder={es ? "Tu nombre" : "Your name"} /></div>
          <div><span style={lbl}>{es ? "Correo principal" : "Primary email"}</span><input value={mail} onChange={(e) => { setMail(e.target.value); setMsg(""); }} disabled={!auth} style={{ ...inp, opacity: auth ? 1 : 0.6, cursor: auth ? "text" : "not-allowed" }} placeholder="nombre@spacioam.com" /></div>
          <div><span style={lbl}>{es ? "Correo secundario" : "Secondary email"}</span><input value={secondary} onChange={(e) => setSecondary(e.target.value)} style={inp} placeholder={es ? "opcional" : "optional"} /></div>
          {auth && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div><span style={lbl}>{es ? "Contraseña actual" : "Current password"}</span><input type="password" value={curPass} onChange={(e) => { setCurPass(e.target.value); setMsg(""); }} style={inp} placeholder="••••••" /></div>
              <div><span style={lbl}>{es ? "Nueva" : "New"}</span><input type="password" value={newPass} onChange={(e) => { setNewPass(e.target.value); setMsg(""); }} style={inp} placeholder="••••••" /></div>
            </div>
          )}
        </div>
        {msg && <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.peach, margin: "12px 0 0", letterSpacing: "0.01em" }}>{msg}</p>}
        {!auth && <p style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, lineHeight: 1.55, margin: "12px 0 0", letterSpacing: "0.01em" }}>{es ? "El cambio de correo y contraseña se sincroniza al conectar el acceso unificado de Spacio AM." : "Email and password sync once Spacio AM's unified login is connected."}</p>}
        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button onClick={busy ? undefined : save} className="sp-btn" style={{ flex: 1, background: C.negro, color: C.alabaster, border: "none", borderRadius: 12, padding: "12px", fontFamily: C.sans, fontSize: 12, letterSpacing: "0.06em", cursor: busy ? "wait" : "pointer", fontWeight: 500, opacity: busy ? 0.6 : 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}>{busy ? <><Spinner /> {es ? "Guardando…" : "Saving…"}</> : (es ? "Guardar" : "Save")}</button>
          <button onClick={onClose} className="sp-btn" style={{ background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "12px 18px", fontFamily: C.sans, fontSize: 12, letterSpacing: "0.06em", cursor: "pointer" }}>{es ? "Cerrar" : "Close"}</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- MENÚ COMPARTIDO DE SPACIO AM (botón roca) ----------
   El mismo menú del Hub, Epi y GSP: se carga desde hub.spacioam.com, así cada mejora (y el anillo) llega sola.
   Solo lo pide el panel de administración: las pantallas de huéspedes ni siquiera descargan el archivo.
   Se carga en segundo plano (no frena la primera pintura). Después del menú van alma-client.js (window.ALMA,
   la ficha de voz del Apps Script de ALMA; sa-sesion.js le agrega la sesión firmada del equipo) y alma-voz.js
   (Alma por voz al deslizar el botón hacia el centro), igual que en Mi. Si algo falla, se queda la navegación
   propia de Hola (NavTabs) y, sin Alma, el menú funciona igual. */
const SA_MENU_HUB = "https://hub.spacioam.com/js/";
let saMenuCarga = null;
function saMenuCargar() {
  if (window.SANav) return Promise.resolve(true);
  if (saMenuCarga) return saMenuCarga;
  const ld = (src) => new Promise((ok, ko) => {
    const s = document.createElement("script"); s.src = src; s.async = false; s.onload = ok; s.onerror = ko; document.head.appendChild(s);
  });
  saMenuCarga = ld(SA_MENU_HUB + "sa-nav.js")
    .then(() => ld(SA_MENU_HUB + "alma-client.js").then(() => ld(SA_MENU_HUB + "alma-voz.js")).catch(() => {}))
    .then(() => !!window.SANav)
    .catch(() => { saMenuCarga = null; return false; });
  return saMenuCarga;
}

/* ============================================================
   ADMIN SCREEN — roster with dropdown filters + actions
   ============================================================ */
function AdminScreen({ t, adminEmail, onBack, onSwitchLang, onPreviewGuest, onResetForm, onManualForm }) {
  const [mode, setMode] = useStateAd("today");        // yesterday · today · tomorrow · next3 · last3 · range
  const [status, setStatus] = useStateAd("both");     // both · pending · progress · done
  const [order, setOrder] = useStateAd("desc");        // orden por check-in: desc (recientes) · asc
  const [manualOpen2, setManualOpen2] = useStateAd(false);
  const [propSel, setPropSel] = useStateAd([]);
  const [from, setFrom] = useStateAd("");
  const [to, setTo] = useStateAd("");
  const [summary, setSummary] = useStateAd(null);
  const [toast, setToast] = useStateAd("");
  const [hospOpen, setHospOpen] = useStateAd(false);
  const [notiOpen, setNotiOpen] = useStateAd(false);
  const [accOpen, setAccOpen] = useStateAd(false);
  const [deepRun, setDeepRun] = useStateAd(false);
  const [profile, setProfile] = useStateAd(() => adminProfile());
  const [gaccTop, setGaccTop] = useStateAd(() => (Backend.cachedList && Backend.cachedList("gacc")) || null);
  const [strmTop, setStrmTop] = useStateAd(() => (Backend.cachedList && Backend.cachedList("strm")) || null);
  const [reqsTop, setReqsTop] = useStateAd(() => (Backend.cachedList && Backend.cachedList("reqs")) || null);
  const [alerts, setAlerts] = useStateAd(null);
  const [ltTop, setLtTop] = useStateAd(() => (Backend.isConnected() && Backend.cachedList && Backend.cachedList("lt")) || null);
  const [ltOpen, setLtOpen] = useStateAd("");
  const [notiDismiss, setNotiDismiss] = useStateAd(() => { try { return JSON.parse(localStorage.getItem("spacioam_admin_notiDismiss") || "{}"); } catch (e) { return {}; } });
  // arranca con lo último que este dispositivo ya tenía: el panel pinta al
  // instante y la hoja se relee en segundo plano (nunca spinner en blanco).
  const [roster, setRoster] = useStateAd(() => {
    const c = Backend.cachedRoster && Backend.cachedRoster();
    return c ? c.list : null;
  });
  const [meta, setMeta] = useStateAd(null);
  const [tab, setTab] = useStateAd("registros");
  /* Menú compartido: true cuando sa-nav.js cargó; entonces se esconde la navegación propia (igual que en Epi). */
  const [menuOk, setMenuOk] = useStateAd(() => !!window.SANav);
  useEffectAd(() => {
    let vivo = true;
    saMenuCargar().then((ok) => { if (vivo && ok) setMenuOk(true); });
    // al salir del panel (cerrar sesión o vista del huésped) el menú se esconde: los huéspedes no lo ven.
    return () => { vivo = false; try { if (window.SANav) window.SANav.hide(true); } catch (e) {} };
  }, []);
  useEffectAd(() => {
    if (!menuOk || !window.SANav) return;
    const es = t.code === "es";
    /* Alma por voz (js/alma-voz.js con la ficha de alma-client.js): deslizar el botón hacia el centro. */
    const alma = window.SAAlmaVoz || null;
    try {
      window.SANav.update({
        app: "hola", home: { k: "registros", l: t.tabRegistros }, current: tab, hidden: false,
        items: [
          { k: "seguimiento", l: t.tabSeguimiento, icon: "list" },
          { k: "longterm", l: (t.lt && t.lt.tab) || (es ? "Estadías largas" : "Long stays"), icon: "calendar" },
          { k: "propiedades", l: t.tabPropiedades, icon: "door" },
        ],
        apps: null,   // las apps permitidas se leen de la sesión (sa-sesion.js)
        alma,
        onNavigate: (k) => { setTab(k); try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) {} },
      });
    } catch (e) { setMenuOk(false); }
  });
  const [focusProp, setFocusProp] = useStateAd("");
  const [connected, setConnected] = useStateAd(HospitableAPI.isConnected());
  const [refreshing, setRefreshing] = useStateAd(false);

  // cache-first: the stored DB is always the source of truth for display.
  const loadRoster = ({ full, deep } = {}) => {
    if (full) {
      // Actualizar: sync live from Hospitable (persists names/photos to the
      // sheet), THEN re-read the cache so what we show == what's stored —
      // including status_form (completed), which the live feed doesn't carry.
      // Default = fast window: today + next 5 days, no photo scraping (seconds).
      // deep = full 6-month sync (minutes) — only when explicitly asked.
      // si algo falla se conserva la lista anterior (antes se reemplazaba por vacío → "0 completos · 0 pendientes")
      setRefreshing(true);
      Backend.refreshRoster(deep ? { days: 0, fast: false } : { days: 90, fast: true }, (l2, m2) => { if (Array.isArray(l2) && l2.length) setRoster(l2); setMeta(m2); })
        .then((list) => { if (Array.isArray(list) && list.length) setRoster(list); setMeta(Backend._lastMeta); setRefreshing(false); })
        .catch(() => { setMeta({ error: "network-error" }); setRefreshing(false); });
      return;
    }
    setRefreshing(true);
    if (Backend.listDrafts) Backend.listDrafts().then((d) => { if (d) setDrafts(d); }).catch(() => {});
    // cache-only by default: the stored DB (synced 5am/3pm) is the source of
    // truth. Si ya había datos en el dispositivo se siguen viendo mientras llega.
    Backend.listCached().then((list) => { if (Array.isArray(list)) setRoster((prev) => (list.length || !prev || !prev.length ? list : prev)); setMeta((m) => (m && m.syncedAt ? m : Backend._lastMeta)); setRefreshing(false); })
      .catch(() => setRefreshing(false));
  };
  useEffectAd(() => { loadRoster(); }, []);
  // relee la hoja cada 45 s mientras el panel está abierto: un formulario recién
  // enviado aparece como completado solo, sin tener que refrescar la página.
  useEffectAd(() => {
    const id = setInterval(() => { if (!document.hidden) loadRoster(); }, 45000);
    const onShow = () => { if (!document.hidden) loadRoster(); };
    document.addEventListener("visibilitychange", onShow);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onShow); };
  }, []);
  // seguimiento → notificaciones: invitados / streaming / contadores de alertas
  useEffectAd(() => {
    const load = () => {
      if (Backend.listGuestAccess) Backend.listGuestAccess().then((l) => { if (l) setGaccTop(l); }).catch(() => {});
      if (Backend.listStreaming) Backend.listStreaming().then((l) => { if (l) setStrmTop(l); }).catch(() => {});
      if (Backend.listRequests) Backend.listRequests().then((l) => { if (l) setReqsTop(l); }).catch(() => {});
      if (Backend.ltList) Backend.ltList().then((r) => { if (r && r.ok) setLtTop(r.list); }).catch(() => {});
      if (Backend.isConnected && Backend.isConnected() && Backend.call) Backend.call("adminAlerts").then((a) => { if (a && a.ok) setAlerts(a); }).catch(() => {});
    };
    load(); const id = setInterval(() => { if (!document.hidden) load(); }, 60000);
    return () => clearInterval(id);
  }, [connected]);
  const [avail, setAvail] = useStateAd(() => FotoLocal.leer("avail") || {});
  useEffectAd(() => {
    if (!roster || !roster.length) return;
    if (!(Backend.isConnected && Backend.isConnected() && Backend.contactsAvailability)) return;
    const names = [...new Set(roster.map((r) => r.propertyName).filter(Boolean))];
    Backend.contactsAvailability(names).then((a) => { if (a) setAvail(a); });
  }, [roster]);
  const availFor = (h) => avail[h.propertyName] || { email: false, whatsapp: false };

  const store = loadStore();
  const records = store.records || {};
  const recordFor = (h) => {
    if (records[h.id]) return records[h.id];
    const r = findReservation(h.code);
    if (r && records[r.id]) return records[r.id];
    return null;
  };

  const [drafts, setDrafts] = useStateAd({});
  const draftOf = (h) => drafts[normCode(h.code)] || null;
  const isCancelled = (h) => /cancel/i.test(String(h.status || h.reservationStatus || h.estado || h.statusForm || ""));
  const stateOf = (h, rec) => {
    if (isDone(h, rec)) return "done";
    const s = String(h.statusForm || "").toLowerCase();
    if (h.started || h.inProgress || /proceso|progress|parcial|iniciad/.test(s) || (draftOf(h) && draftOf(h).startedAt)) return "progress";
    return "pending";
  };
  const isDone = (h, rec) => (!!rec || h.statusForm === "completo") && !resetCodes.has(normCode(h.code));
  // formularios reiniciados por el admin en esta sesión (la hoja ya se actualizó)
  const [resetCodes, setResetCodes] = useStateAd(() => new Set());
  const [resetting, setResetting] = useStateAd("");
  const doReset = (h) => {
    const es = t.code === "es";
    setResetting(h.code);
    return Promise.resolve(onResetForm ? onResetForm(h) : null).then(() => {
      setResetCodes((prev) => new Set([...prev, normCode(h.code)]));
      setResetting("");
      setToast(es ? "Formulario reiniciado" : "Form reset");
      setTimeout(() => setToast(""), 3200);
      loadRoster();
    }).catch(() => { setResetting(""); });
  };
  const rows = useMemoAd(() => {
    if (!roster) return null;
    // dedupe by normalized code — the sheet can hold repeated rows for a code
    // (e.g. an older empty-name row + a newer synced one). Keep the BEST:
    // prefer a row that has a real property name and/or is marked completo.
    const byCode = new Map();
    const score = (h) => (h.statusForm === "completo" ? 2 : 0) + (String(h.propertyName || "").trim() && h.propertyName !== "Spacio AM" ? 1 : 0);
    roster.forEach((h) => {
      const k = normCode(h.code) || h.id;
      const cur = byCode.get(k);
      if (!cur || score(h) > score(cur)) byCode.set(k, h);
    });
    const uniq = [...byCode.values()];
    const list = uniq.map((h) => ({ h, rec: recordFor(h), bucket: checkinBucket(h.checkin) }));
    const inRange = (iso) => {
      if (mode === "all") return true;
      if (mode === "range") {
        if (!from && !to) return true;
        const c = toDay(iso + "T12:00:00");
        if (from && c < toDay(from + "T12:00:00")) return false;
        if (to && c > toDay(to + "T12:00:00")) return false;
        return true;
      }
      const d = checkinDiff(iso);
      if (mode === "next3") return d >= 0 && d <= 2;   // hoy, mañana, pasado mañana
      if (mode === "last3") return d <= 0 && d >= -2;  // hoy y los 2 días previos
      if (mode === "yesterday") return d === -1;
      if (mode === "today") return d === 0;
      if (mode === "tomorrow") return d === 1;
      return true;
    };
    return list
      .filter((row) => inRange(row.h.checkin))
      .filter((row) => !isCancelled(row.h))
      .filter((row) => propSel.length === 0 || propSel.indexOf(row.h.propertyName) >= 0)
      .filter((row) => {
        if (status === "both") return true;
        const s = stateOf(row.h, row.rec);
        return status === "done" ? s === "done" : status === "progress" ? s === "progress" : s !== "done";
      })
      .sort((a, b) => {
        // orden por hora de llenado del formulario; sin llenar = "más reciente"
        const firstMap = loadFormsFirst();
        const ts = (row) => {
          if (stateOf(row.h, row.rec) !== "done") return Infinity;
          const c = row.rec && row.rec.completedAt ? new Date(row.rec.completedAt).getTime() : 0;
          return c || firstMap[normCode(row.h.code)] || 0;
        };
        const cmp = ts(a) - ts(b);          // ascendente: más antiguo primero
        return order === "asc" ? cmp : -cmp; // desc: más reciente primero
      });
  }, [roster, mode, from, to, JSON.stringify(propSel), status, order, JSON.stringify(Object.keys(records))]);

  // ── perfil del admin + notificaciones del panel ──
  const adminName = profile.name || (adminEmail ? adminEmail.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Administrador");
  const user = { name: adminName, email: adminEmail, avatar: profile.avatar || "" };
  useEffectAd(() => {
    if (!roster) return;
    const completedNow = {};
    roster.forEach((h) => { const code = normCode(h.code); if (code && (h.statusForm === "completo" || records[h.id])) completedNow[code] = 1; });
    // primera vez en este dispositivo: todo lo ya completado es "base" (no avisa).
    let base = loadFormsBaseline();
    if (base == null) { saveFormsBaseline(completedNow); return; }
    // de aquí en adelante, solo las NUEVAS terminaciones generan notificación.
    const first = loadFormsFirst(); let changed = false;
    Object.keys(completedNow).forEach((code) => { if (!base[code] && !first[code]) { first[code] = Date.now(); changed = true; } });
    if (changed) saveFormsFirst(first);
  }, [roster]);
  const notis = useMemoAd(() => buildAdminNotis({
    roster, records, gacc: gaccTop, strm: strmTop, alerts, formsFirst: loadFormsFirst(), es: t.code === "es",
    goTab: setTab, openReservation: (h) => { setTab("registros"); setSummary({ h, rec: recordFor(h), autoPrint: false }); },
    lt: ltTop, openLt: (code) => { setTab("longterm"); setLtOpen(code); },
  }).filter((n) => !notiDismiss[n.id]), [roster, gaccTop, strmTop, alerts, ltTop, notiDismiss, t.code]);
  const dismissNoti = (n) => setNotiDismiss((p) => { const u = { ...p, [n.id]: 1 }; try { localStorage.setItem("spacioam_admin_notiDismiss", JSON.stringify(u)); } catch (e) {} return u; });

  const doneCount = rows ? rows.filter((r) => isDone(r.h, r.rec)).length : 0;
  const pendingCount = rows ? rows.length - doneCount : 0;

  /* Estado del último envío a la propiedad (correo y WhatsApp a recepción) para pintar los botones de reenvío. */
  const [envios, setEnvios] = useStateAd({});
  const cargarEnvios = useCallbackAd((codes) => {
    if (!codes || !codes.length) return;
    try { if (!(Backend.isConnected && Backend.isConnected() && Backend.call)) return; } catch (e) { return; }
    Backend.call("sendStatus", { codes }).then((r) => { if (r && r.ok && r.status) setEnvios((prev) => Object.assign({}, prev, r.status)); }).catch(() => {});
  }, []);
  const codigosHechos = (rows || []).filter(({ h, rec }) => isDone(h, rec)).map(({ h }) => normCode(h.code)).filter(Boolean).join(",");
  useEffectAd(() => {
    const c = codigosHechos ? codigosHechos.split(",") : [];
    cargarEnvios(c);
    const iv = setInterval(() => cargarEnvios(c), 60000);
    return () => clearInterval(iv);
  }, [codigosHechos]);
  const resend = (h, channel) => {
    const ch = channel || "email";
    setToast(t.adminResending || "Enviando…");
    const done = (msg) => { setToast(msg); setTimeout(() => setToast(""), 4000); };
    try {
      if (Backend.isConnected && Backend.isConnected() && Backend.call) {
        Backend.call("resendRegistration", { code: h.code, channel: ch })
          .then((r) => { setTimeout(() => cargarEnvios([normCode(h.code)]), 2500); setTimeout(() => cargarEnvios([normCode(h.code)]), 75000); return r; })
          .then((r) => done(r && r.ok
            ? `${ch === "whatsapp" ? "WhatsApp" : t.adminResent} ${r.to || ""}`
            : ((t.adminResendFail || "No se pudo enviar") + (r && r.error ? " · " + r.error : ""))))
          .catch(() => done(t.adminResendFail || "No se pudo enviar"));
      } else { done(t.adminResendFail || "Conecta el backend para enviar"); }
    } catch (e) { done(t.adminResendFail || "No se pudo enviar"); }
  };

  const quickOptions = [
    { value: "yesterday", label: t.adminYesterday },
    { value: "today", label: t.adminToday },
    { value: "tomorrow", label: t.adminTomorrow },
    { value: "next3", label: t.adminNext3 },
    { value: "last3", label: t.adminLast3 },
    { value: "range", label: t.adminRange },
  ];
  const statusOptions = [
    { value: "both", label: t.adminBoth },
    { value: "pending", label: t.adminOnlyPending },
    { value: "progress", label: t.code === "es" ? "En proceso" : "In progress" },
    { value: "done", label: t.adminOnlyDone },
  ];
  const orderOptions = [
    { value: "desc", label: t.code === "es" ? "Más reciente primero" : "Newest first" },
    { value: "asc", label: t.code === "es" ? "Más antiguo primero" : "Oldest first" },
  ];
  const propertyOptions = [{ value: "all", label: t.adminAllProps },
    ...[...new Set((roster || []).map((r) => r.propertyName).filter(Boolean))].sort().map((p) => ({ value: p, label: p }))];

  return (
    <React.Fragment>
      <AppHeader t={t} lang={t.code} onSwitchLang={onSwitchLang} user={user} isAdmin
        connected={connected} syncing={refreshing} notiTotal={notis.length} onNotiOpen={() => setNotiOpen(true)}
        onAccount={() => setAccOpen(true)} onFarol={() => setHospOpen(true)}
        onSetup={isPrimaryAdmin(adminEmail) ? () => setTab("accesos") : null} setupLabel={t.code === "es" ? "Accesos" : "Access"}
        onLogout={onBack} showFarol />
    <div style={{ minHeight: "100vh", background: C.alabaster, position: "relative", overflow: "hidden" }}>
      <div style={{ maxWidth: 1040, margin: "0 auto", padding: "clamp(18px,3vh,28px) clamp(16px,4vw,30px) 64px", position: "relative", zIndex: 2 }}>

        {/* tabs · estilo mi-spacioam (subrayado peach + barra inferior en móvil).
            Con el menú compartido activo se esconden; si sa-nav.js no cargó, siguen siendo la navegación. */}
        {!menuOk && <NavTabs t={t} active={tab} onSelect={setTab}
          tabs={[
            { id: "registros", icon: "checkin", label: t.tabRegistros },
            { id: "seguimiento", icon: "activities", label: t.tabSeguimiento },
            { id: "longterm", icon: "clock", label: (t.lt && t.lt.tab) || (es ? "Estadías largas" : "Long stays") },
            { id: "propiedades", icon: "amenities", label: t.tabPropiedades },
          ]} />}

        {tab === "longterm" && <LongTermScreen t={t} roster={roster} openCode={ltOpen} onOpened={() => setLtOpen("")}
          onToast={(m) => { setToast(m); setTimeout(() => setToast(""), 2600); }} />}

        {tab === "propiedades" && <PropertyInfoScreen t={t} roster={roster} focusProp={focusProp} onToast={(m) => { setToast(m); setTimeout(() => setToast(""), 2600); }} />}
        {tab === "seguimiento" && <SeguimientoScreen t={t} roster={roster} initialReqs={reqsTop} initialGacc={gaccTop} initialStrm={strmTop} />}
        {tab === "accesos" && isPrimaryAdmin(adminEmail) && (
          <React.Fragment>
            <button onClick={() => setTab("registros")} className="sp-link" style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer",
              display: "inline-flex", alignItems: "center", gap: 7, fontFamily: C.sans, fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: C.tierra, fontWeight: 500, marginBottom: 14 }}>
              <Icon name="arrowLeft" size={15} color={C.tierra} /> {t.code === "es" ? "Volver a registros" : "Back to records"}
            </button>
            <AdminAccessScreen t={t} onToast={(m) => { setToast(m); setTimeout(() => setToast(""), 2600); }} />
          </React.Fragment>
        )}

        {tab === "registros" && (<>
        {/* encabezado del panel — solo en registros */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontFamily: C.sans, fontSize: 11, fontWeight: 600, letterSpacing: "0.28em", textTransform: "uppercase", color: C.tierra, marginBottom: 12, display: "inline-flex", alignItems: "center", gap: 8 }}>
            <Sparkle size={11} color={C.peach} /> {t.code === "es" ? "Panel de administración" : "Admin panel"}
          </div>
          <h1 style={{ fontFamily: C.serif, fontWeight: 400, fontSize: "clamp(28px,4.4vw,44px)", color: C.negro, margin: 0, lineHeight: 1.04, letterSpacing: "-0.015em" }}>{t.adminTitle}</h1>
          <p style={{ fontFamily: C.sans, fontSize: 12.5, color: C.tierra, margin: "10px 0 0", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 460 }}>{t.adminSub}</p>
        </div>

        {/* actualizar backend + buscador — solo en registros */}
        <RefreshControl t={t} connected={connected} refreshing={refreshing} deep={deepRun}
          onRefresh={() => { setDeepRun(false); loadRoster({ full: true }); }}
          onDeep={() => { setDeepRun(true); loadRoster({ full: true, deep: true }); }}
          onConnect={() => setHospOpen(true)} />

        <AdminGlobalSearch t={t} roster={roster} recordFor={recordFor}
          onOpenReservation={(h) => { setTab("registros"); setSummary({ h, rec: recordFor(h), autoPrint: false }); }}
          onOpenProperty={(name) => { setTab("propiedades"); setFocusProp(name); }} />

        {/* counts — KPI editorial (mi-spacioam) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 12, marginBottom: 18, maxWidth: 420 }}>
          <div style={{ background: C.beige, borderRadius: 16, padding: "16px 18px" }}>
            <div style={{ fontFamily: C.sans, fontSize: 30, color: "#3d6b52", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1 }}>{doneCount}</div>
            <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginTop: 8, fontWeight: 600 }}>{t.adminComplete}</div>
          </div>
          <div style={{ background: C.beige, borderRadius: 16, padding: "16px 18px" }}>
            <div style={{ fontFamily: C.sans, fontSize: 30, color: C.peach, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1 }}>{pendingCount}</div>
            <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginTop: 8, fontWeight: 600 }}>{t.adminPending}</div>
          </div>
        </div>

        {/* filtros — píldoras */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: mode === "range" ? 12 : 6, alignItems: "center" }}>
          <PillSelect value={mode} onChange={setMode} options={quickOptions} icon="clock" minWidth={180} />
          <PillSelect value={status} onChange={setStatus} options={statusOptions} minWidth={170} />
          <PillSelect multi searchable value={propSel} onChange={setPropSel} options={propertyOptions} icon="pin"
            placeholder={t.code === "es" ? "propiedades" : "properties"} minWidth={250} />
          <PillSelect value={order} onChange={setOrder} options={orderOptions} icon="activities" minWidth={200} />
        </div>

        {mode === "range" && (
          <div style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap", background: C.white, border: `1px solid ${C.grisCalido}`,
            borderRadius: 14, padding: "14px 16px", marginBottom: 12, animation: "rise .3s " + C.ease + " both" }}>
            <label style={{ display: "block" }}>
              <span style={{ display: "block", fontFamily: C.sans, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginBottom: 6, fontWeight: 600 }}>{t.adminFrom}</span>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
                style={{ padding: "10px 13px", borderRadius: 11, border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 13, color: C.negro, outline: "none" }} />
            </label>
            <label style={{ display: "block" }}>
              <span style={{ display: "block", fontFamily: C.sans, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginBottom: 6, fontWeight: 600 }}>{t.adminTo}</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
                style={{ padding: "10px 13px", borderRadius: 11, border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 13, color: C.negro, outline: "none" }} />
            </label>
            <Btn variant="outline" onClick={() => { setFrom(""); setTo(""); }} style={{ padding: "11px 16px" }}>{t.adminClear}</Btn>
          </div>
        )}
        <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "0 0 14px", letterSpacing: "0.03em" }}>{t.adminFilterNote}</p>

        {/* list */}
        {roster === null ? (
          <div className="sa-esq" aria-label={t.hospSyncing}><i className="c" /><i className="c" /><i className="c" /><i className="c" /></div>
        ) : rows.length === 0 ? (
          <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "38px 20px", textAlign: "center",
            fontFamily: C.sans, fontSize: 13, color: C.tierra, letterSpacing: "0.02em" }}>{t.adminEmpty}</div>
        ) : (
          <div className="reg-lista">
            {rows.map(({ h, rec, bucket }, idx) => (
              <AdminRow key={(h.id || h.code) + "-" + idx} t={t} h={h} rec={rec} bucket={bucket} first={idx === 0} avail={availFor(h)}
                done={isDone(h, rec)} state={stateOf(h, rec)} draft={draftOf(h)} envio={envios[normCode(h.code)]}
                onPreview={onPreviewGuest ? () => onPreviewGuest(h) : null}
                onOpenForm={onManualForm ? () => onManualForm(h) : null}
                onView={() => setSummary({ h, rec, autoPrint: false })}
                onDownload={() => descargarRegistro(h, rec)}
                onResend={(ch) => resend(h, ch)} />
            ))}
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, marginTop: 24, opacity: 0.9 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: connected ? "#1F8A5B" : C.taupe }} />
            <span style={{ fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.06em", color: C.tierra }}>{connected ? t.adminSyncNote : t.hospDisconnected}</span>
          </div>
          {connected && meta && (meta.error || meta.note) && (
            <span style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.02em", color: C.peach, textAlign: "center", maxWidth: 520 }}>
              {meta.error ? meta.error :
               meta.note === "no-properties" ? "El backend no encontró propiedades en tu cuenta de Hospitable." :
               meta.note === "no-token" ? "Falta el token de Hospitable en el backend." : String(meta.note)}
            </span>
          )}
          {connected && meta && !meta.error && !meta.note && typeof meta.reservationsRaw === "number" && (
            <span style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.02em", color: C.tierra }}>
              {meta.syncedAt ? "Sincronizado " + new Date(meta.syncedAt).toLocaleTimeString("es-GT", { hour: "2-digit", minute: "2-digit" }) + " · " : ""}{meta.propertiesCount} propiedades · {meta.reservationsRaw} reservas leídas{typeof meta.added === "number" ? " · " + meta.added + " nuevas · " + meta.updated + " con cambios" : ""}{typeof meta.reservationsStatus === "string" ? " · " + meta.reservationsStatus : ""}{meta.notInSheet ? " · " + meta.notInSheet + " aún sin guardar en la hoja" : ""}{meta.truncated ? " · búsqueda cortada por tiempo" : ""}{meta.sheetPending ? " · leyendo la hoja…" : (typeof meta.sheetRows === "number" ? " · hoja " + meta.sheetRows + " filas" : "")}{meta.sheetError ? " · la hoja no respondió (" + meta.sheetError + ")" : ""}
            </span>
          )}
        </div>
        </>)}
      </div>

      {summary && (
        <ReservationSummary t={t} h={summary.h} rec={summary.rec} autoPrint={summary.autoPrint} avail={availFor(summary.h)}
          done={isDone(summary.h, summary.rec)} resetting={resetting === summary.h.code}
          onReset={onResetForm ? () => doReset(summary.h).then(() => setSummary(null)) : null}
          onClose={() => setSummary(null)} onResend={(ch) => resend(summary.h, ch)} />
      )}
      {hospOpen && (
        <HospitablePanel t={t} onClose={() => setHospOpen(false)}
          onSaved={() => { setHospOpen(false); setConnected(HospitableAPI.isConnected()); loadRoster(); }} />
      )}
      {toast && (
        <div style={{ position: "fixed", left: "50%", bottom: 28, transform: "translateX(-50%)", zIndex: 400,
          background: C.negro, color: C.alabaster, borderRadius: 999, padding: "13px 22px", boxShadow: "0 12px 40px rgba(62,63,63,.24)",
          fontFamily: C.sans, fontSize: 12.5, letterSpacing: "0.02em", display: "inline-flex", alignItems: "center", gap: 9, animation: "rise .3s " + C.ease + " both" }}>
          <Icon name="mail" size={16} color={C.peach} /> {toast}
        </div>
      )}
      {window.NotiCenter && <NotiCenter open={notiOpen} onClose={() => setNotiOpen(false)} notis={notis} onDismiss={dismissNoti} es={t.code === "es"} />}
      {window.NotiPush && <NotiPush notis={notis} storeKey="spacioam_admin_notiSeen" onOpen={() => setNotiOpen(true)} es={t.code === "es"} />}
      {accOpen && <AdminAccountModal t={t} profile={profile} email={adminEmail}
        onSave={(p) => {
          const np = { ...profile, name: p.name, avatar: p.avatar, secondary: p.secondary };
          setProfile(np); saveAdminProfile(np); setAccOpen(false);
          if (p.email && p.email !== (adminEmail || "").toLowerCase()) {
            try { localStorage.setItem("spacioam_admin_session", p.email); } catch (e) {}
            location.reload(); return;
          }
          setToast(t.code === "es" ? "Cuenta actualizada" : "Account updated"); setTimeout(() => setToast(""), 2600);
        }}
        onClose={() => setAccOpen(false)} />}
      {manualOpen2 && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setManualOpen2(false); }}
          style={{ position: "fixed", inset: 0, zIndex: 320, background: "rgba(62,63,63,.42)", backdropFilter: "blur(4px)", display: "grid", placeItems: "center", padding: 20 }}>
          <ManualFormModal t={t} onClose={() => setManualOpen2(false)} onOpen={(res) => { setManualOpen2(false); onManualForm && onManualForm(res); }} />
        </div>
      )}
    </div>
    </React.Fragment>
  );
}

/* Ingresar un formulario manualmente: el admin escribe el código de reserva,
   se resuelve contra el backend y se abre el registro del huésped para llenarlo. */
function ManualFormModal({ t, onClose, onOpen }) {
  const es = t.code === "es";
  const [code, setCode] = useStateAd("");
  const [busy, setBusy] = useStateAd(false);
  const [err, setErr] = useStateAd("");
  const codeRef = useRefAd(null);
  const go = () => {
    const c = (code || "").trim();
    if (!c) { saSacudir(codeRef.current); return; }
    setBusy(true); setErr("");
    Backend.findReservation(c, "").then(({ reservation }) => {
      setBusy(false);
      if (reservation) onOpen(reservation);
      else { setErr(es ? "No encontramos esa reserva. Revisa el código." : "Reservation not found. Check the code."); saSacudir(codeRef.current); }
    }).catch(() => { setBusy(false); setErr(es ? "No se pudo consultar. Intenta de nuevo." : "Lookup failed. Try again."); });
  };
  return (
    <div style={{ width: "min(400px,94vw)", background: C.white, borderRadius: 22, padding: "clamp(24px,5vw,30px)", boxShadow: "0 28px 80px rgba(62,63,63,.18)", animation: "rise .3s " + C.ease + " both" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 14 }}>
        <Sparkle size={13} color={C.peach} />
        <span style={{ fontFamily: C.serif, fontSize: 22, color: C.negro }}>{es ? "Ingresar formulario" : "Add form"}</span>
      </div>
      <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "0 0 16px", letterSpacing: "0.01em", lineHeight: 1.55 }}>
        {es ? "Escribe el código de reserva y abriremos el registro para llenarlo por el huésped." : "Enter the reservation code and we'll open the registration to fill it in."}
      </p>
      <input ref={codeRef} value={code} autoFocus onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(""); }} onKeyDown={(e) => e.key === "Enter" && go()}
        placeholder={es ? "Código de reserva" : "Reservation code"}
        style={{ width: "100%", boxSizing: "border-box", padding: "13px 15px", borderRadius: 12, border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 15, letterSpacing: "0.08em", color: C.negro, outline: "none", textTransform: "uppercase" }} />
      {err && <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.peach, margin: "10px 0 0", letterSpacing: "0.01em" }}>{err}</p>}
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <button onClick={busy ? undefined : go} className="sp-btn" style={{ flex: 1, background: C.negro, color: C.alabaster, border: "none", borderRadius: 999, padding: "12px", fontFamily: C.sans, fontSize: 12, letterSpacing: "0.06em", cursor: busy ? "wait" : "pointer", fontWeight: 500, opacity: busy ? 0.6 : 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          {busy ? <><Spinner /> {t.validating || (es ? "Buscando…" : "Looking up…")}</> : (es ? "Abrir registro" : "Open form")}
        </button>
        <button onClick={onClose} className="sp-btn" style={{ background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "12px 18px", fontFamily: C.sans, fontSize: 12, letterSpacing: "0.06em", cursor: "pointer" }}>{es ? "Cerrar" : "Close"}</button>
      </div>
    </div>
  );
}

/* compact, image-free row */
/* Color de un botón de reenvío según el último envío: verde llegó, ámbar en camino, rojo no llegó, neutro nunca se envió. */
function envioTono(x, es) {
  if (!x) return { bg: C.white, bd: C.grisCalido, fg: C.negro, txt: es ? "Aún no se ha enviado" : "Not sent yet" };
  const f = (() => { try { return new Date(x.at).toLocaleString(es ? "es-GT" : "en-US", { timeZone: "America/Guatemala", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); } catch (e) { return ""; } })();
  if (x.e === "error" || x.e === "no_entregado") return { bg: "rgba(192,57,43,.08)", bd: "rgba(192,57,43,.55)", fg: "#B03A2E", txt: (es ? (x.e === "no_entregado" ? "No le llegó" : "No se envió") : "Not delivered") + (f ? " · " + f : "") + (x.det ? " · " + x.det : "") };
  if (x.e === "cola") return { bg: "rgba(233,130,106,.12)", bd: "rgba(233,130,106,.55)", fg: "#8a5020", txt: (es ? "En camino (ALMA lo está enviando)" : "On its way") + (f ? " · " + f : "") };
  const leido = x.e === "leido", entregado = leido || x.e === "entregado";
  return { bg: "rgba(31,138,91,.10)", bd: "rgba(31,138,91,.5)", fg: "#177A4F", txt: (es ? (leido ? "Leído" : entregado ? "Entregado" : "Enviado") : (leido ? "Read" : entregado ? "Delivered" : "Sent")) + (f ? " · " + f : "") };
}
function AdminRow({ t, h, rec, bucket, first, avail, onView, onDownload, onResend, done: doneProp, state, onPreview, onOpenForm, draft, envio }) {
  const [abierta, setAbierta] = useStateAd(false);
  const done = doneProp != null ? doneProp : (!!rec || h.statusForm === "completo");
  const es = t.code === "es";
  const st = state || (done ? "done" : "pending");
  const ST = {
    done: { label: es ? "Completo" : "Complete", fg: "#177A4F", dot: "#1F8A5B", bg: "rgba(31,138,91,.1)", bd: "rgba(31,138,91,.3)" },
    progress: { label: es ? "En proceso" : "In progress", fg: "#8a5020", dot: "#E9826A", bg: "rgba(233,130,106,.12)", bd: "rgba(233,130,106,.4)" },
    pending: { label: es ? "Pendiente" : "Pending", fg: C.tierra, dot: C.taupe, bg: C.beige, bd: C.grisCalido },
  }[st];
  const [copied, setCopied] = useStateAd(false);
  const copyCode = () => { try { navigator.clipboard.writeText(h.code); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch (e) {} };
  const av = avail || { email: false, whatsapp: false };
  const bucketLabel = { yesterday: t.adminYesterday, today: t.adminToday, tomorrow: t.adminTomorrow, dayAfter: t.adminDayAfter }[bucket];
  const guestName = (rec?.guests?.[0]?.name) || h.guestName;
  // hora de inicio y de envío (Borradores); hoy solo la hora, otro día con fecha
  const hm = (v) => {
    if (!v) return "";
    const d = new Date(v); if (isNaN(d)) return "";
    const tz = "America/Guatemala", loc = es ? "es-GT" : "en-US";
    const sameDay = d.toLocaleDateString("en-CA", { timeZone: tz }) === new Date().toLocaleDateString("en-CA", { timeZone: tz });
    return d.toLocaleString(loc, sameDay ? { timeZone: tz, hour: "2-digit", minute: "2-digit" } : { timeZone: tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  };
  const startedTxt = hm((draft && draft.startedAt) || rec?.startedAt);
  const sentTxt = done ? hm((draft && draft.submittedAt) || rec?.completedAt) : "";
  const stepLbl = { booker: es ? "reserva" : "booking", docs: es ? "documentos" : "documents", contact: es ? "contacto" : "contact", rules: es ? "normas" : "rules" }[draft && draft.step];
  const byAdmin = done && draft && draft.completedBy && draft.completedBy !== "huésped";
  const actionBtn = (icon, label, onClick, dark) => (
    <button onClick={onClick} className="sp-btn" title={label}
      style={{ background: dark ? C.negro : C.white, color: dark ? C.alabaster : C.negro, border: dark ? "none" : `1px solid ${C.grisCalido}`,
        borderRadius: 999, padding: "7px 13px", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6,
        fontFamily: C.sans, fontSize: 10, letterSpacing: "0.05em", fontWeight: 500, whiteSpace: "nowrap" }}>
      <Icon name={icon} size={13} color={dark ? C.alabaster : C.negro} /> {label}
    </button>
  );
  // reenvío por canal — inactivo si la propiedad no tiene ese contacto
  const resendBtn = (icon, on, channel, title) => {
    const tn = envioTono(envio && envio[channel], es);
    return (
      <button onClick={on ? () => onResend(channel) : undefined} className="sp-btn" disabled={!on}
        title={on ? title + " · " + tn.txt : (es ? "Sin " + (channel === "whatsapp" ? "WhatsApp" : "correo") + " en esta propiedad" : "No " + channel + " for this property")}
        aria-label={on ? title + " · " + tn.txt : undefined}
        style={{ background: on ? tn.bg : C.white, color: on ? tn.fg : C.warmGrey || C.grisCalido, border: `1px solid ${on ? tn.bd : C.grisCalido}`,
          borderRadius: 999, width: 34, height: 32, cursor: on ? "pointer" : "not-allowed", opacity: on ? 1 : 0.4,
          display: "inline-flex", alignItems: "center", justifyContent: "center", transition: "background .3s, border-color .3s" }}>
        <Icon name={icon} size={14} color={on ? tn.fg : C.tierra} />
      </button>
    );
  };
  /* Estado de los envíos en una línea (tarjeta abierta): qué le llegó a la propiedad y qué no. */
  const envioLinea = (ch, nombre) => { const x = envio && envio[ch]; if (!x || !av[ch]) return null; const tn = envioTono(x, es); return <span style={{ color: tn.fg }}>{nombre} · {tn.txt}</span>; };
  const prop = h.propertyShort || h.propertyName || "";
  const apto = h.apartment && !String(prop).includes(h.apartment) ? h.apartment : "";
  const sub = h.propertyName && h.propertyName !== prop ? h.propertyName : "";
  return (
    <div className={"reg-card reg-" + st + (abierta ? " abierta" : "")} style={{ position: "relative", background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16,
      padding: abierta ? "12px 14px 14px 18px" : "0", display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
      {/* franja de estado a la izquierda: se lee de un vistazo */}
      <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 5, background: ST.dot }} />
      {/* 1 · propiedad + estado (cerrada: solo esto, en una línea; toca para ver todo) */}
      <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta}
        style={{ all: "unset", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
          padding: abierta ? "0" : "11px 14px 11px 18px", minHeight: 24 }}>
        <span style={{ minWidth: 0, display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{ fontFamily: C.serif, fontSize: abierta ? 19 : 16.5, color: C.negro, lineHeight: 1.1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{prop}{apto ? " · " + apto : ""}</span>
          {!abierta && <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, whiteSpace: "nowrap" }}>{fmtDay(h.checkin, t.code)}</span>}
        </span>
        <span style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 8 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, background: ST.bg, border: `1px solid ${ST.bd}`, borderRadius: 999, padding: abierta ? "5px 11px" : "3px 9px",
            fontFamily: C.sans, fontSize: 9, letterSpacing: "0.08em", textTransform: "uppercase", color: ST.fg, fontWeight: 700 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: ST.dot }} />{ST.label}
          </span>
          <span aria-hidden="true" style={{ display: "inline-flex", transform: abierta ? "rotate(180deg)" : "none", transition: "transform .3s " + C.ease }}>
            <Icon name="chevron" size={14} color={C.tierra} />
          </span>
        </span>
      </button>
      {abierta && sub && <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.02em", marginTop: -6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>}
      {abierta && <React.Fragment>
      {/* 2 · huésped, código y llegada */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 7, background: C.beige, borderRadius: 10, padding: "6px 10px" }}>
          <Icon name="checkin" size={14} color={C.negro} />
          <span style={{ fontFamily: C.sans, fontSize: 12.5, color: C.negro, fontWeight: 600 }}>{fmtDay(h.checkin, t.code)}</span>
          {bucketLabel && <span style={{ fontFamily: C.sans, fontSize: 9, letterSpacing: "0.08em", color: C.peach, textTransform: "uppercase", fontWeight: 700 }}>{bucketLabel}</span>}
        </span>
        <span style={{ minWidth: 0, fontFamily: C.sans, fontSize: 12.5, color: C.negro, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: "1 1 120px" }}>{guestName}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.12em", color: C.tierra, fontWeight: 600 }}>{h.code}</span>
          <button onClick={copyCode} title={es ? "Copiar código" : "Copy code"} aria-label={es ? "Copiar código" : "Copy code"} className="sp-btn"
            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 28, height: 28, borderRadius: 8,
              border: `1px solid ${C.grisCalido}`, background: copied ? "rgba(31,138,91,.12)" : C.white, cursor: "pointer", padding: 0 }}>
            <Icon name={copied ? "check" : "copy"} size={13} color={copied ? "#1F8A5B" : C.tierra} />
          </button>
        </span>
      </div>
      {(startedTxt || sentTxt || (!done && stepLbl) || byAdmin) && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.02em" }}>
          {startedTxt && <span>{es ? "Iniciado" : "Started"} · {startedTxt}</span>}
          {sentTxt && <span style={{ color: C.negro }}>{es ? "Enviado" : "Sent"} · {sentTxt}</span>}
          {!done && stepLbl && <span>{es ? "Se quedó en" : "Stopped at"}: {stepLbl}</span>}
          {byAdmin && <span>{es ? "Finalizado por admin" : "Finished by admin"}</span>}
        </div>
      )}
      {done && (envioLinea("email", es ? "Correo" : "Email") || envioLinea("whatsapp", "WhatsApp")) && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.02em" }}>
          {envioLinea("email", es ? "Correo" : "Email")}{envioLinea("whatsapp", "WhatsApp")}
        </div>
      )}
      {/* 3 · acciones */}
      <div style={{ display: "flex", gap: 7, alignItems: "center", flexWrap: "wrap", borderTop: `1px solid ${C.beige}`, paddingTop: 10 }}>
        {done ? (
          <React.Fragment>
            {actionBtn("review", t.adminView, onView, true)}
            {actionBtn("download", t.adminDownload, onDownload, false)}
            {onPreview && actionBtn("eye", es ? "Mi espacio" : "Guest space", onPreview, false)}
            <span style={{ flex: 1 }} />
            <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
              <span style={{ fontFamily: C.sans, fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: C.tierra }}>{es ? "Reenviar" : "Resend"}</span>
              {resendBtn("mail", av.email, "email", es ? "Reenviar por correo" : "Resend by email")}
              {resendBtn("whatsapp", av.whatsapp, "whatsapp", es ? "Reenviar por WhatsApp (incluye al administrador)" : "Resend by WhatsApp")}
            </span>
          </React.Fragment>
        ) : (
          onOpenForm ? actionBtn("checkin", draft && draft.hasForm ? (es ? "Finalizar formulario" : "Finish form") : (es ? "Llenar formulario" : "Fill form"), onOpenForm, true)
            : <span style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra }}>{es ? "Esperando el registro del huésped" : "Waiting for the guest"}</span>
        )}
      </div>
      </React.Fragment>}
    </div>
  );
}

/* ============================================================
   ESTACIONES — propiedades + 2 correos / 2 teléfonos por propiedad.
   A esos contactos se envía el formulario completado.
   ============================================================ */
function StationsScreen({ t, onToast }) {
  const [list, setList] = useStateAd(null);   // null = loading
  const [drafts, setDrafts] = useStateAd({});
  const [savingIdx, setSavingIdx] = useStateAd(-1);

  // Nombre para MOSTRAR: normaliza los guiones al formato de Hospitable
  // ("Z10-Fiamene-404" → "Z10 - Fiamene - 404").
  const nk = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  const disp = (s) => (/-/.test(s) ? String(s).replace(/\s*[-–—]\s*/g, " - ").replace(/\s{2,}/g, " ").trim() : s);

  useEffectAd(() => {
    Backend.listStations().then((rows) => {
      // reconciliar filas cuyo nombre difiere solo en espacios/guiones: se fusionan
      // en una sola tarjeta con el nombre en formato Hospitable.
      const byKey = new Map();
      (rows || []).forEach((r) => {
        const k = nk(r.propertyName); const cur = byKey.get(k);
        const merged = cur ? { ...cur } : { propertyName: disp(r.propertyName), propertyId: "", email1: "", email2: "", phone1: "", phone2: "" };
        merged.propertyName = disp(r.propertyName);
        merged.propertyId = merged.propertyId || r.propertyId || "";
        ["email1", "email2", "phone1", "phone2"].forEach((f) => { if (!merged[f] && r[f]) merged[f] = r[f]; });
        byKey.set(k, merged);
      });
      const clean = [...byKey.values()].sort((a, b) => a.propertyName.localeCompare(b.propertyName));
      setList(clean);
      const d = {};
      clean.forEach((r) => { d[r.propertyName] = { email1: r.email1 || "", email2: r.email2 || "", phone1: r.phone1 || "", phone2: r.phone2 || "" }; });
      setDrafts(d);
    });
  }, []);

  const upd = (name, key, val) => setDrafts((d) => ({ ...d, [name]: { ...(d[name] || {}), [key]: val } }));
  const save = async (st, idx) => {
    setSavingIdx(idx);
    const d = drafts[st.propertyName] || {};
    try { await Backend.saveStation({ propertyId: st.propertyId || "", propertyName: st.propertyName, ...d }); onToast(`${t.stSaved} · ${st.propertyName}`); }
    catch (e) { onToast(t.hospFail); }
    setSavingIdx(-1);
  };

  const field = (name, key, label, type) => (
    <label style={{ display: "block", flex: "1 1 200px", minWidth: 160 }}>
      <span style={{ display: "block", fontFamily: C.sans, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, marginBottom: 6, fontWeight: 600 }}>{label}</span>
      <input type={type} value={(drafts[name] || {})[key] || ""} onChange={(e) => upd(name, key, e.target.value)}
        placeholder={type === "email" ? "correo@ejemplo.com" : "+502 0000 0000"}
        style={{ width: "100%", boxSizing: "border-box", padding: "10px 13px", borderRadius: 11, border: `1px solid ${C.grisCalido}`,
          background: C.alabaster, fontFamily: C.sans, fontSize: 13, color: C.negro, outline: "none", letterSpacing: "0.01em" }} />
    </label>
  );

  return (
    <div>
      <p style={{ fontFamily: C.sans, fontSize: 12.5, color: C.tierra, margin: "0 0 18px", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 520 }}>{t.stSub}</p>
      {list === null ? (
        <div className="sa-esq" aria-label={t.stLoading}><i className="g" /><i className="g" /><i className="g" /></div>
      ) : list.length === 0 ? (
        <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "38px 20px", textAlign: "center",
          fontFamily: C.sans, fontSize: 13, color: C.tierra }}>{t.stEmpty}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {list.map((st, idx) => (
            <div key={st.propertyName + idx} style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "16px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 14, flexWrap: "wrap" }}>
                <span style={{ fontFamily: C.serif, fontSize: 20, color: C.negro, lineHeight: 1.1 }}>{st.propertyName}</span>
                <button onClick={() => save(st, idx)} className="sp-btn" disabled={savingIdx === idx}
                  style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 10, padding: "9px 18px",
                    fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 7 }}>
                  {savingIdx === idx ? <><Spinner /> {t.stSave}</> : <><Icon name="check" size={14} color={C.alabaster} /> {t.stSave}</>}
                </button>
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
                {field(st.propertyName, "email1", t.stEmail1, "email")}
                {field(st.propertyName, "email2", t.stEmail2, "email")}
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                {field(st.propertyName, "phone1", t.stPhone1, "tel")}
                {field(st.propertyName, "phone2", t.stPhone2, "tel")}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   PROPIEDADES — parqueo, wifi, cerradura, tipo (por propiedad)
   ============================================================ */
const PROP_INFO_KEY = "spacioam_property_info";
function loadPropInfo() { try { return JSON.parse(localStorage.getItem(PROP_INFO_KEY)) || {}; } catch (e) { return {}; } }
function savePropInfoAll(o) { try { localStorage.setItem(PROP_INFO_KEY, JSON.stringify(o)); } catch (e) {} }

/* ============================================================
   ESTÁNDAR LOCAL (sin IA / sin tokens)
   ------------------------------------------------------------
   Toma la información ya guardada de cada propiedad (llegada,
   dirección, parqueo, nota) y la ordena en la estructura estándar
   { arrivalIntro, arrivalSteps[], parking, wifiNote, tip }.
   Solo reordena y limpia lo que el admin ya escribió — no inventa
   datos y nunca incluye el código de ingreso (va aparte).
   ============================================================ */
function stdSplitSteps(text) {
  if (!text) return [];
  let t = String(text).replace(/\r/g, "");
  t = t.replace(/[✦◾▪•●◦]/g, "\n").replace(/✔️|✔|✚|➤|→/g, "\n");
  t = t.replace(/\s*paso\s*\d+\s*[:.\-–)]*/gi, "\n").replace(/\s*step\s*\d+\s*[:.\-–)]*/gi, "\n");
  const parts = t.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  const skipLabel = /^(hora|horario|time|dirección|direccion|address|apartamento|apartment|número de apartamento|numero de apartamento|casa|piso|cómo encontrar|como encontrar|cómo entrar|como entrar|cómo ubicar|como ubicar|cómo llegar|como llegar|how to find|contacto|contact|internet|wi-?fi|estacionamiento|aparcamiento|parqueo|parking|basura|trash|agua|agua potable|drinkable water|códigos? de acceso|codigos? de acceso|access codes?|protocolo (de|para)( el)? ingreso|check-?in protocol|ingreso al edificio|llegada a tu apartamento|servicios extra)\s*[:：]?\s*$/i;
  const codeRe = /(código de acceso|codigo de acceso|access code|recibir[aá]s un c[oó]digo|you will receive an access code|se habilita autom|automatically enabled|si llegas (antes|a antes)|if you arrive before)/i;
  const dropRe = /^(wifi|wi-fi|red|network|contraseñ|contrasen|password|contacto|contact|si necesitas? (ayuda|asistencia)|si necesita ayuda|if you need (assistance|help)|el agua del ecofiltro|the water from|si necesitas? (tirar|deshacerte|dispose)|número whatsapp|numero whatsapp|clave wifi|internet)/i;
  const steps = [];
  parts.forEach((raw) => {
    let l = raw.replace(/^\s*\d+\s*[).\-–]\s*/, "").trim();
    l = l.replace(/^(protocolo[^:：]*|cómo[^:：]*|como[^:：]*|ingreso[^:：]*|llegada[^:：]*|primer paso[^:：]*)\s*[:：]\s*/i, "").trim();
    if (!l) return;
    if (skipLabel.test(l)) return;
    if (codeRe.test(l)) return;
    if (dropRe.test(l)) return;
    if (/^(google\s*maps|mapas de google|waze)\s*[:：]?/i.test(l)) return;
    if (/^https?:\/\//i.test(l)) return;
    l = l.replace(/\s*https?:\/\/\S+/gi, "").trim();
    if (l.length < 3) return;
    steps.push(l);
  });
  return steps.slice(0, 6);
}
function localStandardize(raw) {
  raw = raw || {};
  const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const dir = clean(raw.direccion), apt = clean(raw.apartamento), piso = clean(raw.piso);
  const steps = stdSplitSteps(String(raw.llegada || ""));
  let intro = "";
  if (dir) {
    intro = "Tu espacio está en " + dir;
    if (apt && dir.toLowerCase().indexOf(apt.toLowerCase()) === -1) intro += ", apartamento " + apt;
    if (piso && dir.toLowerCase().indexOf("piso") === -1) intro += ", piso " + piso;
    intro += ".";
  }
  const has = raw.tieneParqueo;
  let parking = clean(raw.notaParqueo);
  const num = clean(raw.numeroParqueo);
  if (!parking) {
    if (has === "yes" || has === "si" || has === "sí") parking = "Cuentas con parqueo asignado" + (num ? " · No. " + num : "") + ".";
    else if (has === "no") parking = clean(raw.parqueoExterno) || "Este alojamiento no cuenta con parqueo propio.";
  } else if (num && parking.toLowerCase().indexOf(num.toLowerCase()) === -1) {
    parking += (parking.endsWith(".") ? "" : ".") + " Parqueo No. " + num + ".";
  }
  if ((has === "no" || !parking) && clean(raw.parqueoExterno) && parking.toLowerCase().indexOf(clean(raw.parqueoExterno).toLowerCase()) === -1) {
    parking = (parking ? parking + " " : "") + clean(raw.parqueoExterno);
  }
  const tip = clean(raw.notaAdicional);
  if (!steps.length && !parking && !intro && !tip) return null;
  const block = { arrivalIntro: intro, arrivalSteps: steps, parking: parking, wifiNote: "", tip: tip };
  return { es: block, en: block };
}

function PropertyInfoScreen({ t, roster, focusProp, onToast }) {
  const [store, setStore] = useStateAd(loadPropInfo());
  // hydrated: false mientras esperamos al backend → NADA se escribe todavía
  const [hydrated, setHydrated] = useStateAd(!(Backend.isConnected && Backend.isConnected()));
  useEffectAd(() => {
    if (hydrated) return;
    let alive = true;
    Backend.listPropertyInfo().then((info) => {
      if (!alive) return;
      if (info && Object.keys(info).length) {
        // el backend manda; lo local solo rellena lo que el backend no tiene
        const merged = { ...loadPropInfo(), ...info };
        savePropInfoAll(merged);
        setStore(merged);
      }
      setHydrated(true);
    }).catch(() => { if (alive) setHydrated(true); });
    return () => { alive = false; };
  }, []);
  const [openKey, setOpenKey] = useStateAd(null);
  // el buscador global puede pedir abrir una propiedad concreta
  useEffectAd(() => { if (focusProp) setOpenKey(focusProp); }, [focusProp]);
  const autosave = useRefAd({ keys: new Set(), stKeys: new Set(), t1: null, mounted: false });
  const get = (name) => store[name] || {};
  const set = (name, patch) => { autosave.current.keys.add(name); setStore((s) => ({ ...s, [name]: { ...(s[name] || {}), ...patch } })); };
  // instrucciones generales compartidas: editar una propiedad propaga a todo su grupo
  const INSTR_FIELDS = ["address", "arrival", "tip", "maps", "waze"];
  const instrGroup = (name) => { const a = (get(name).instrApply || []).filter((x) => x !== name); return [...new Set([name, ...a])]; };
  const setInstr = (name, patch) => {
    const group = instrGroup(name);
    group.forEach((m) => autosave.current.keys.add(m));
    setStore((s) => { const n = { ...s }; group.forEach((m) => { n[m] = { ...(n[m] || {}), ...patch }; }); return n; });
  };
  const toggleInstrApply = (name, target) => {
    if (target === name) return;
    const cur = instrGroup(name);
    const has = cur.includes(target);
    const group = has ? cur.filter((x) => x !== target) : [...cur, target];
    [...cur, ...group, target].forEach((m) => autosave.current.keys.add(m));
    setStore((s) => {
      const n = { ...s };
      if (!has) { const src = n[name] || {}; const inh = {}; INSTR_FIELDS.forEach((f) => { if (src[f] != null) inh[f] = src[f]; }); n[target] = { ...(n[target] || {}), ...inh }; }
      group.forEach((m) => { n[m] = { ...(n[m] || {}), instrApply: group.filter((x) => x !== m) }; });
      if (has) n[target] = { ...(n[target] || {}), instrApply: [] };
      return n;
    });
  };

  // contact block per property (was the old “Contactos” tab) — 2 emails + 2 phones
  const [stations, setStations] = useStateAd({});
  useEffectAd(() => {
    if (Backend.listStations) Backend.listStations().then((rows) => {
      const m = {};
      (rows || []).forEach((r) => { m[r.propertyName] = { email1: r.email1 || "", email2: r.email2 || "", phone1: r.phone1 || "", phone2: r.phone2 || "", propertyId: r.propertyId || "" }; });
      setStations(m);
    });
  }, []);
  const getC = (name) => stations[name] || {};
  const setC = (name, patch) => { autosave.current.stKeys.add(name); setStations((s) => ({ ...s, [name]: { ...(s[name] || {}), ...patch } })); };
  // toda propiedad = reservas en la ventana ∪ todos los listados de Hospitable,
  // así aparecen también las que no tienen una reserva próxima.
  // El nombre de Hospitable (roster) es la fuente de verdad: si un registro
  // guardado difiere solo en espacios/guiones/mayúsculas, se colapsa al de Hospitable.
  const nkName = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
  const liveNames = useMemoAd(() => [...new Set((roster || []).map((r) => r.propertyName).filter(Boolean))], [roster]);
  const canonName = useCallbackAd((name) => { const k = nkName(name); return liveNames.find((n) => nkName(n) === k) || name; }, [liveNames]);
  // nombre para MOSTRAR: usa el exacto de Hospitable si está; si no, normaliza los
  // guiones al formato de Hospitable ("Z10-Fiamene-404" → "Z10 - Fiamene - 404").
  const displayName = useCallbackAd((name) => {
    const live = canonName(name);
    if (live !== name) return live;
    return /-/.test(name) ? String(name).replace(/\s*[-–—]\s*/g, " - ").replace(/\s{2,}/g, " ").trim() : name;
  }, [canonName]);
  const props = useMemoAd(() => {
    const byKey = new Map(); // nk -> nombre a mostrar (prefiere el de Hospitable)
    const add = (nm, isLive) => {
      if (!nm || nm === "__manual__" || nm === "__hidden__") return;
      const k = nkName(nm); const cur = byKey.get(k);
      if (!cur || (isLive && !cur.live)) byKey.set(k, { name: isLive ? nm : canonName(nm), live: isLive || (cur && cur.live) });
    };
    (roster || []).forEach((r) => add(r.propertyName, true));
    Object.keys(stations).forEach((n) => add(n, false));
    Object.keys(store).forEach((n) => { if (n !== "__manual__") add(n, false); });
    return [...byKey.values()].map((v) => v.name).sort();
  }, [roster, stations, store, liveNames]);
  // autosave: guarda store + contactos poco después de cada cambio, sin botón
  useEffectAd(() => {
    if (!hydrated) return;               // nunca sobrescribas antes de hidratar
    savePropInfoAll(store);
    if (!autosave.current.mounted) { autosave.current.mounted = true; return; }
    clearTimeout(autosave.current.t1);
    autosave.current.t1 = setTimeout(() => {
      const keys = [...autosave.current.keys]; autosave.current.keys = new Set();
      keys.forEach((k) => { try { Backend.call && Backend.call("savePropertyInfo", { property: k, info: store[k] || {} }).catch(() => {}); } catch (e) {} });
      const sk = [...autosave.current.stKeys]; autosave.current.stKeys = new Set();
      sk.forEach((k) => { const c = stations[k] || {}; try { Backend.saveStation && Backend.saveStation({ propertyId: c.propertyId || "", propertyName: k, email1: c.email1 || "", email2: c.email2 || "", phone1: c.phone1 || "", phone2: c.phone2 || "" }); } catch (e) {} });
      if (keys.length || sk.length) onToast(t.code === "es" ? "Guardado automáticamente" : "Saved automatically");
    }, 900);
  }, [store, stations, hydrated]);
  // building defaults from the check-in data, so instruction fields pre-fill
  const buildingOf = (name) => (typeof matchBuilding === "function" ? matchBuilding({ propertyName: name, apartment: "" }) : null);
  const es = t.code === "es";

  // ---- Estándar de instrucciones (copywriting con IA, disparado manualmente) ----
  const [aligning, setAligning] = useStateAd("");   // "" | "<name>" | "__all__"
  const [alignMsg, setAlignMsg] = useStateAd("");
  const hashStr = (s) => { let h = 5381; s = String(s || ""); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) & 0xffffffff; return (h >>> 0).toString(36); };
  const bff = (v, bv) => (v != null && String(v) !== "") ? v : (bv != null ? bv : "");
  const effectiveRaw = (name) => {
    const info = get(name), b = buildingOf(name) || {};
    return {
      propiedad: name,
      apartamento: bff(info.unit, b.apartment) || "",
      piso: String(info.floor || ""),
      direccion: bff(info.address, b.address) || "",
      llegada: bff(info.arrival, b.arrival) || "",
      notaAdicional: bff(info.tip, b.tip) || "",
      cerradura: bff(info.lock, b.lock) || "",
      contactoNombre: bff(info.contactName, b.contactName) || "",
      contactoTelefono: bff(info.contactPhone, b.contactPhone) || "",
      tieneParqueo: info.hasParking || "",
      numeroParqueo: info.parkNumber || "",
      parqueoPropiedad: info.parkOwnership || "",
      hayOpcionParqueo: info.parkOption || "",
      parqueoExterno: info.parkExtInfo || "",
      enlaceParqueo: info.parkLink || "",
      notaParqueo: info.parkNote || "",
      wifiRed: info.wifiNet || "",
      wifiClave: info.wifiPass || "",
    };
  };
  const rawSig = (name) => hashStr(JSON.stringify(effectiveRaw(name)));
  const hasStdContent = (name) => { const r = effectiveRaw(name); return !!(String(r.llegada).trim() || String(r.notaParqueo).trim() || String(r.parqueoExterno).trim() || r.tieneParqueo); };
  const stdState = (name) => {
    if (!hasStdContent(name)) return "empty";
    const meta = get(name).stdMeta;
    if (!meta || !meta.hash) return "none";
    return meta.hash === rawSig(name) ? "ok" : "stale";
  };
  const pendingProps = props.filter((n) => { const s = stdState(n); return s === "none" || s === "stale"; });
  const alignOne = async (name) => {
    const raw = effectiveRaw(name); const hash = hashStr(JSON.stringify(raw));
    const std = localStandardize(raw);
    if (!std) return false;
    const patch = { std, stdMeta: { hash, at: Date.now(), by: "local" } };
    setStore((s) => ({ ...s, [name]: { ...(s[name] || {}), ...patch } }));
    // fusiona sobre el registro vivo, no sobre localStorage (que puede estar
    // vacío en este dispositivo y borraría wifi/parqueo/cerradura al guardar)
    const base = (store && store[name]) || loadPropInfo()[name] || {};
    const cur = { ...loadPropInfo() }; cur[name] = { ...base, ...patch }; savePropInfoAll(cur);
    try { Backend.call && Backend.call("savePropertyInfo", { property: name, info: cur[name] }).catch(() => {}); } catch (e) {}
    return true;
  };
  const alignSingle = async (name) => {
    if (aligning) return;
    setAligning(name); setAlignMsg("");
    const ok = await alignOne(name);
    setAligning("");
    onToast(ok ? `${es ? "Estándar aplicado" : "Standard applied"} · ${name}` : (es ? "No hay información suficiente para alinear" : "Not enough info to align"));
  };
  const alignAll = async () => {
    if (aligning) return;
    const list = [...pendingProps]; if (!list.length) return;
    setAligning("__all__");
    let done = 0, fail = 0;
    for (const name of list) {
      setAlignMsg(`${es ? "Alineando" : "Aligning"} ${name}… (${done + fail + 1}/${list.length})`);
      (await alignOne(name)) ? done++ : fail++;
    }
    setAligning(""); setAlignMsg("");
    onToast(`${es ? "Estándar aplicado a" : "Standard applied to"} ${done}${fail ? ` · ${fail} ${es ? "con error" : "failed"}` : ""}`);
  };

  // ---- RECONCILIACIÓN DE NOMBRES (renombres en Hospitable) ----
  // Cuando una propiedad se renombra en Hospitable, su info queda guardada bajo el
  // nombre viejo (huérfana). Reconciliamos por: (1) hospId durable, (2) nombre
  // normalizado idéntico → automático; (3) parecido → confirmación manual.
  const [recOpen, setRecOpen] = useStateAd(false);
  const [stdOpen, setStdOpen] = useStateAd(false);
  const [orphanTarget, setOrphanTarget] = useStateAd({}); // oldName -> chosen newName
  const firstBatchRef = useRefAd(false);
  const BATCH_FLAG = "spacioam_std_batch_done";
  const normKey = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const META_ONLY = new Set(["instrApply", "std", "stdMeta", "hospId"]);
  const recHasData = (rec) => !!rec && Object.keys(rec).some((k) => !META_ONLY.has(k) && rec[k] != null && !(typeof rec[k] === "string" && rec[k].trim() === "") && !(Array.isArray(rec[k]) && rec[k].length === 0));
  const idOfName = (name) => (stations[name] || {}).propertyId || (get(name).hospId) || "";
  const bigrams = (s) => { const g = {}; for (let i = 0; i < s.length - 1; i++) { const b = s.slice(i, i + 2); g[b] = (g[b] || 0) + 1; } return g; };
  const simScore = (a, b) => { if (!a || !b) return 0; if (a === b) return 1; const ga = bigrams(a), gb = bigrams(b); let inter = 0, na = 0, nb = 0; for (const k in ga) na += ga[k]; for (const k in gb) nb += gb[k]; for (const k in ga) if (gb[k]) inter += Math.min(ga[k], gb[k]); return (2 * inter) / (na + nb || 1); };
  const orphans = useMemoAd(() => { const cur = new Set(props); return Object.keys(store).filter((k) => k !== "__manual__" && k !== "__hidden__" && !cur.has(k) && recHasData(store[k])); }, [store, props]);
  const bestTargetFor = (oldName) => {
    const oid = (store[oldName] || {}).hospId || "";
    if (oid) { const byIdEmpty = props.find((p) => idOfName(p) === oid && !recHasData(store[p])); const byId = byIdEmpty || props.find((p) => idOfName(p) === oid); if (byId) return { name: byId, conf: "id" }; }
    const ok = normKey(oldName);
    const exact = props.find((p) => normKey(p) === ok);
    if (exact) return { name: exact, conf: "exact" };
    let best = null, bestScore = 0;
    props.forEach((p) => { const s = simScore(ok, normKey(p)); if (s > bestScore) { bestScore = s; best = p; } });
    if (best && bestScore >= 0.68) return { name: best, conf: "fuzzy", score: bestScore };
    return null;
  };
  const manualOrphans = orphans.filter((o) => { const tt = bestTargetFor(o); return !tt || tt.conf === "fuzzy"; });
  const mergeRecords = (oldRec, newRec, newName) => {
    const merged = { ...(oldRec || {}) };
    Object.keys(newRec || {}).forEach((k) => { const v = newRec[k]; if (v != null && !(typeof v === "string" && v.trim() === "") && !(Array.isArray(v) && v.length === 0)) merged[k] = v; });
    merged.hospId = idOfName(newName) || (oldRec && oldRec.hospId) || "";
    return merged;
  };
  const mergeInto = (oldName, newName) => {
    if (!newName || newName === oldName) return;
    const merged = mergeRecords(store[oldName], store[newName], newName);
    const next = { ...store }; next[newName] = merged; delete next[oldName];
    setStore(next); savePropInfoAll(next);
    try { Backend.call && Backend.call("savePropertyInfo", { property: newName, info: merged }).catch(() => {}); } catch (e) {}
    try { Backend.call && Backend.call("savePropertyInfo", { property: oldName, info: {}, replace: true }).catch(() => {}); } catch (e) {}
    onToast(es ? `Fusionado: ${oldName} → ${newName}` : `Merged: ${oldName} → ${newName}`);
  };
  const discardOrphan = (oldName) => {
    const next = { ...store }; delete next[oldName];
    setStore(next); savePropInfoAll(next);
    try { Backend.call && Backend.call("savePropertyInfo", { property: oldName, info: {}, replace: true }).catch(() => {}); } catch (e) {}
    onToast(es ? `Descartada: ${oldName}` : `Discarded: ${oldName}`);
  };
  // MIGRAR nombres a la ortografía exacta de Hospitable: si un registro guardado
  // (info o contacto) coincide en forma normalizada con un nombre del roster pero
  // difiere en espacios/guiones/mayúsculas, se mueve al nombre exacto de Hospitable.
  useEffectAd(() => {
    if (!hydrated) return;            // no toques nada antes de hidratar
    if (!liveNames.length) return;
    const liveByKey = {}; liveNames.forEach((n) => { liveByKey[nkName(n)] = n; });
    // info store
    setStore((s) => {
      let ch = false; const n = { ...s };
      Object.keys(s).forEach((old) => {
        if (old === "__manual__") return;
        const live = liveByKey[nkName(old)];
        if (live && live !== old) {
          const merged = { ...(n[live] || {}) };
          Object.keys(s[old] || {}).forEach((k) => { const v = s[old][k]; if (v != null && !(typeof v === "string" && v.trim() === "") && !(Array.isArray(v) && v.length === 0)) merged[k] = v; });
          n[live] = merged; delete n[old]; ch = true;
          try { Backend.call && Backend.call("savePropertyInfo", { property: live, info: merged }).catch(() => {}); } catch (e) {}
          try { Backend.call && Backend.call("savePropertyInfo", { property: old, info: {}, replace: true }).catch(() => {}); } catch (e) {}
        }
      });
      if (ch) savePropInfoAll(n);
      return ch ? n : s;
    });
    // contactos (stations)
    setStations((s) => {
      let ch = false; const n = { ...s };
      Object.keys(s).forEach((old) => {
        const live = liveByKey[nkName(old)];
        if (live && live !== old) {
          const merged = { ...(n[live] || {}), ...Object.fromEntries(Object.entries(s[old] || {}).filter(([, v]) => v != null && v !== "")) };
          n[live] = merged; delete n[old]; ch = true;
          try { Backend.saveStation && Backend.saveStation({ propertyId: merged.propertyId || "", propertyName: live, email1: merged.email1 || "", email2: merged.email2 || "", phone1: merged.phone1 || "", phone2: merged.phone2 || "" }); } catch (e) {}
        }
      });
      return ch ? n : s;
    });
  }, [liveNames.join("|"), hydrated]);

  // estampar hospId durable en cada info que tenga estación con id (previene futuros huérfanos)
  useEffectAd(() => {
    const ids = {}; Object.keys(stations).forEach((n) => { if (stations[n].propertyId) ids[n] = stations[n].propertyId; });
    if (!Object.keys(ids).length) return;
    setStore((s) => { let ch = false; const n = { ...s }; Object.keys(ids).forEach((nm) => { if (n[nm] && n[nm].hospId !== ids[nm]) { n[nm] = { ...n[nm], hospId: ids[nm] }; ch = true; } }); return ch ? n : s; });
  }, [stations]);
  // auto-reconciliar coincidencias seguras (por id o nombre normalizado idéntico)
  useEffectAd(() => {
    if (!hydrated) return;            // no toques nada antes de hidratar
    if (!props.length) return;
    const auto = orphans.map((o) => ({ o, t: bestTargetFor(o) })).filter((x) => x.t && (x.t.conf === "id" || x.t.conf === "exact"));
    if (!auto.length) return;
    const next = { ...store };
    auto.forEach(({ o, t }) => {
      if (!next[o]) return;
      const merged = mergeRecords(next[o], next[t.name], t.name);
      next[t.name] = merged; delete next[o];
      try { Backend.call && Backend.call("savePropertyInfo", { property: t.name, info: merged }).catch(() => {}); } catch (e) {}
      try { Backend.call && Backend.call("savePropertyInfo", { property: o, info: {}, replace: true }).catch(() => {}); } catch (e) {}
    });
    setStore(next); savePropInfoAll(next);
    onToast(es ? `Nombres reconciliados automáticamente: ${auto.length}` : `Names auto-reconciled: ${auto.length}`);
  }, [props.join("|"), Object.keys(store).join("|"), Object.keys(stations).join("|"), hydrated]);
  // PRIMER BATCH automático: alinear todo una sola vez (local, sin tokens), tras reconciliar.
  // Se omite si hay un estándar precargado (seed) — ese tiene prioridad.
  useEffectAd(() => {
    if (!hydrated) return;            // no toques nada antes de hidratar
    if (firstBatchRef.current) return;
    if (window.SPACIO_STD_SEED) { firstBatchRef.current = true; return; }
    try { if (localStorage.getItem(BATCH_FLAG)) { firstBatchRef.current = true; return; } } catch (e) {}
    if (!props.length) return;
    // esperar a que la reconciliación automática termine
    const hasAutoPending = orphans.some((o) => { const tt = bestTargetFor(o); return tt && (tt.conf === "id" || tt.conf === "exact"); });
    if (hasAutoPending) return;
    if (!pendingProps.length) return;
    firstBatchRef.current = true;
    try { localStorage.setItem(BATCH_FLAG, String(Date.now())); } catch (e) {}
    (async () => { await alignAll(); })();
  }, [props.join("|"), pendingProps.length, orphans.length, hydrated]);

  // SEED estándar precargado (estandarización hecha por Claude, cero tokens del web app).
  // Si existe window.SPACIO_STD_SEED, aplica el std ya hecho a las propiedades que coincidan.
  useEffectAd(() => {
    if (!hydrated) return;            // no toques nada antes de hidratar
    const seed = window.SPACIO_STD_SEED; if (!seed || !props.length) return;
    const nk = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    const entries = Array.isArray(seed) ? seed : Object.keys(seed).map((k) => ({ match: [nk(k)], std: seed[k] }));
    const next = { ...store }; let changed = false;
    props.forEach((name) => {
      const rec = next[name] || {};
      const key = nk(name);
      const found = entries.find((e) => (e.match || []).some((m) => key.indexOf(nk(m)) !== -1));
      if (!found || !found.std) return;
      const sig = found.sig || (rec.stdMeta && rec.stdMeta.seedSig);
      if (rec.stdMeta && rec.stdMeta.by === "seed" && rec.stdMeta.seedSig === (found.sig || "")) return; // ya aplicado
      next[name] = { ...rec, std: found.std, stdMeta: { hash: rawSig(name), at: Date.now(), by: "seed", seedSig: found.sig || "" } };
      changed = true;
      try { Backend.call && Backend.call("savePropertyInfo", { property: name, info: next[name] }).catch(() => {}); } catch (e) {}
    });
    if (changed) { setStore(next); savePropInfoAll(next); onToast(es ? "Estándar precargado aplicado" : "Preloaded standard applied"); }
  }, [props.join("|"), hydrated]);

  // MERGE dirigido (window.SPACIO_MERGE_MAP): fusiona nombres distintos que NO
  // coinciden por normalización (ej. "…- 11102" → "…- 1102"). Corre una vez por
  // sig y escribe al backend, así aplica en todos los dispositivos.
  useEffectAd(() => {
    if (!hydrated) return;            // no toques nada antes de hidratar
    const map = window.SPACIO_MERGE_MAP; if (!map || !map.length) return;
    const nkm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    const findKey = (obj, name) => { const k = nkm(name); return Object.keys(obj).find((n) => nkm(n) === k); };
    map.forEach((m) => {
      const flag = "spacioam_merge_" + nkm(m.from) + "_" + nkm(m.to) + "_" + (m.sig || "v1");
      try { if (localStorage.getItem(flag)) return; } catch (e) {}
      // info store
      setStore((s) => {
        const fromK = findKey(s, m.from); if (!fromK) return s;
        const toName = findKey(s, m.to) || m.to;
        const merged = { ...(s[toName] || {}) };
        Object.keys(s[fromK] || {}).forEach((k) => { const v = s[fromK][k]; const cur = merged[k]; const curEmpty = cur == null || (typeof cur === "string" && cur.trim() === "") || (Array.isArray(cur) && cur.length === 0); if (curEmpty && v != null && !(typeof v === "string" && v.trim() === "") && !(Array.isArray(v) && v.length === 0)) merged[k] = v; });
        const n = { ...s }; n[toName] = merged; delete n[fromK];
        savePropInfoAll(n);
        try { Backend.call && Backend.call("savePropertyInfo", { property: toName, info: merged }).catch(() => {}); } catch (e) {}
        try { Backend.call && Backend.call("savePropertyInfo", { property: fromK, info: {}, replace: true }).catch(() => {}); } catch (e) {}
        return n;
      });
      // contactos
      setStations((s) => {
        const fromK = findKey(s, m.from); if (!fromK) return s;
        const toName = findKey(s, m.to) || m.to;
        const merged = { ...(s[toName] || {}) };
        Object.entries(s[fromK] || {}).forEach(([k, v]) => { if ((merged[k] == null || merged[k] === "") && v) merged[k] = v; });
        const n = { ...s }; n[toName] = merged; delete n[fromK];
        try { Backend.saveStation && Backend.saveStation({ propertyId: merged.propertyId || "", propertyName: toName, email1: merged.email1 || "", email2: merged.email2 || "", phone1: merged.phone1 || "", phone2: merged.phone2 || "" }); } catch (e) {}
        return n;
      });
      try { localStorage.setItem(flag, String(Date.now())); } catch (e) {}
      onToast(es ? `Fusionado: ${m.from} → ${m.to}` : `Merged: ${m.from} → ${m.to}`);
    });
  }, [props.join("|"), Object.keys(store).join("|"), hydrated]);

  // Exportar la información guardada de todas las propiedades (para estandarizar fuera del web app)
  const exportPropInfo = () => {
    const out = {};
    props.forEach((name) => { out[name] = { raw: effectiveRaw(name), stored: get(name) }; });
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "spacioam-propiedades-info.json";
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    onToast(es ? "Información exportada" : "Info exported");
  };

  // ---- Manual de la casa (aplica a varias propiedades) — clave especial __manual__ ----
  const manualSeed = () => (typeof HOUSE_MANUAL_EXTRAS !== "undefined"
    ? Object.keys(HOUSE_MANUAL_EXTRAS).map((k) => ({ id: k, title: HOUSE_MANUAL_EXTRAS[k].title, icon: HOUSE_MANUAL_EXTRAS[k].icon || "manual", intro: HOUSE_MANUAL_EXTRAS[k].intro || "", steps: (HOUSE_MANUAL_EXTRAS[k].steps || []).slice() }))
    : []);
  useEffectAd(() => { if (hydrated && !store.__manual__) setStore((s) => ({ ...s, __manual__: { items: manualSeed(), assign: {} } })); }, [hydrated]);
  const manual = store.__manual__ || { items: [], assign: {} };
  const manualItems = manual.items || [];
  const manualAssign = manual.assign || {};
  const setManual = (patch) => { autosave.current.keys.add("__manual__"); setStore((s) => ({ ...s, __manual__: { ...(s.__manual__ || { items: [], assign: {} }), ...patch } })); };
  const setManualItem = (id, patch) => setManual({ items: manualItems.map((it) => it.id === id ? { ...it, ...patch } : it) });
  const toggleAssign = (id, name) => { const cur = manualAssign[id] || []; const has = cur.includes(name); setManual({ assign: { ...manualAssign, [id]: has ? cur.filter((x) => x !== name) : [...cur, name] } }); };
  const addManualItem = () => { const id = "m" + Date.now().toString(36); setManual({ items: [...manualItems, { id, title: "", icon: "manual", intro: "", steps: [] }] }); };
  const removeManualItem = (id) => { const a = { ...manualAssign }; delete a[id]; setManual({ items: manualItems.filter((it) => it.id !== id), assign: a }); };
  const [manualOpen, setManualOpen] = useStateAd(false);
  const saveManual = () => {
    const all = { ...loadPropInfo(), __manual__: store.__manual__ || { items: [], assign: {} } };
    savePropInfoAll(all);
    try { Backend.call && Backend.call("savePropertyInfo", { property: "__manual__", info: store.__manual__ || {} }).catch(() => {}); } catch (e) {}
    onToast(es ? "Manual de la casa guardado" : "House manual saved");
  };

  // ---- Farol: campos pendientes por propiedad ----
  const eff = (v, bv) => (v != null && String(v) !== "") ? v : bv;
  const missingFields = (name) => {
    const info = get(name), c = getC(name), b = buildingOf(name);
    const miss = [];
    if (!String(info.wifiNet || "") || !String(info.wifiPass || "")) miss.push(t.piWifi);
    if (!String(info.lock || "")) miss.push(t.piLock);
    if (!String(info.hasParking || "")) miss.push(t.piParking);
    if (!(String(c.email1 || "") || String(c.phone1 || ""))) miss.push(t.piContact);
    if (!eff(info.address, b && b.address)) miss.push(t.ckAddress);
    if (!eff(info.arrival, b && b.arrival)) miss.push(t.ckArrival);
    if (!String(info.propType || "")) miss.push(t.piType);
    return miss;
  };

  const save = (name) => {
    const all = { ...loadPropInfo(), [name]: store[name] || {} };
    savePropInfoAll(all);
    const c = stations[name] || {};
    try { Backend.call && Backend.call("savePropertyInfo", { property: name, info: store[name] || {} }).catch(() => {}); } catch (e) {}
    try { Backend.saveStation && Backend.saveStation({ propertyId: c.propertyId || "", propertyName: name, email1: c.email1 || "", email2: c.email2 || "", phone1: c.phone1 || "", phone2: c.phone2 || "" }); } catch (e) {}
    // if the admin pasted a LISTING url (airbnb/booking), resolve its og:image (high-res) and store it
    const purl = (store[name] || {}).photoUrl || "";
    if (/airbnb\.|booking\.com|hospitable|\/rooms\//i.test(purl) && !/\.(jpg|jpeg|png|webp)(\?|$)/i.test(purl) && Backend.call) {
      Backend.call("listingPhoto", { url: purl }).then((r) => {
        if (r && r.ok && r.image) {
          const cur = { ...loadPropInfo() };
          cur[name] = { ...(cur[name] || {}), photoUrl: r.image };
          savePropInfoAll(cur); setStore((s) => ({ ...s, [name]: { ...(s[name] || {}), photoUrl: r.image } }));
          try { Backend.call("savePropertyInfo", { property: name, info: cur[name] }).catch(() => {}); } catch (e) {}
        }
      }).catch(() => {});
    }
    onToast(`${t.piSaved} · ${name}`);
  };

  // ---- Ocultar / eliminar propiedades ----
  const [showHidden, setShowHidden] = useStateAd(false);
  const hiddenList = (store.__hidden__ && store.__hidden__.names) || [];
  const isHidden = (name) => hiddenList.some((h) => nkName(h) === nkName(name));
  const inRoster = (name) => (roster || []).some((r) => nkName(r.propertyName) === nkName(name));
  const persistHidden = (names) => {
    const rec = { names };
    setStore((s) => ({ ...s, __hidden__: rec }));
    const all = { ...loadPropInfo(), __hidden__: rec }; savePropInfoAll(all);
    try { Backend.call && Backend.call("savePropertyInfo", { property: "__hidden__", info: rec }).catch(() => {}); } catch (e) {}
  };
  const toggleHidden = (name) => {
    const on = isHidden(name);
    persistHidden(on ? hiddenList.filter((h) => nkName(h) !== nkName(name)) : [...hiddenList, canonName(name)]);
    if (openKey === name) setOpenKey(null);
    onToast(on ? (es ? `Se muestra: ${name}` : `Shown: ${name}`) : (es ? `Oculta: ${name}` : `Hidden: ${name}`));
  };
  // eliminar: solo para propiedades que ya NO existen en Hospitable (huérfanas);
  // las que siguen en el roster reaparecerían, así que esas solo se ocultan.
  const deleteProp = (name) => {
    if (!window.confirm(es ? `¿Eliminar \u00ab${name}\u00bb y toda su información guardada? Esta acción no se puede deshacer.` : `Delete \u201c${name}\u201d and all its saved info? This cannot be undone.`)) return;
    setStore((s) => { const n = { ...s }; const k = Object.keys(n).find((x) => nkName(x) === nkName(name)); if (k) delete n[k]; if (n.__hidden__) n.__hidden__ = { names: (n.__hidden__.names || []).filter((h) => nkName(h) !== nkName(name)) }; savePropInfoAll(n); return n; });
    setStations((s) => { const n = { ...s }; const k = Object.keys(n).find((x) => nkName(x) === nkName(name)); if (k) delete n[k]; return n; });
    const k = Object.keys(store).find((x) => nkName(x) === nkName(name)) || name;
    try { Backend.call && Backend.call("savePropertyInfo", { property: k, info: {}, replace: true }).catch(() => {}); } catch (e) {}
    if (openKey === name) setOpenKey(null);
    onToast(es ? `Eliminada: ${name}` : `Deleted: ${name}`);
  };
  const visibleProps = props.filter((n) => showHidden || !isHidden(n));
  const hiddenCount = props.filter((n) => isHidden(n)).length;
  // filtros de la pestaña Propiedades: buscador + zona/edificio (sin carpetas)
  const [propQuery, setPropQuery] = useStateAd("");
  const [zonaSel, setZonaSel] = useStateAd([]);
  const [edSel, setEdSel] = useStateAd([]);
  const zonaOpts = useMemoAd(() => {
    const s = new Set(); visibleProps.forEach((n) => { const z = splitPropName(n).zone; if (z) s.add(z); });
    return [{ value: "all", label: es ? "Todas las zonas" : "All zones" }].concat([...s].sort((a, b) => a.localeCompare(b, "es")).map((z) => ({ value: z, label: z })));
  }, [visibleProps.join("|")]);
  const edOpts = useMemoAd(() => {
    const s = new Set(); visibleProps.forEach((n) => { const { zone, building } = splitPropName(n); if (building && (zonaSel.length === 0 || zonaSel.indexOf(zone) >= 0)) s.add(building); });
    return [{ value: "all", label: es ? "Todos los edificios" : "All buildings" }].concat([...s].sort((a, b) => a.localeCompare(b, "es")).map((b) => ({ value: b, label: b })));
  }, [visibleProps.join("|"), zonaSel.join("|")]);
  /* BUSCADOR INTELIGENTE: separa lo que es un TEMA (parqueo, wifi, cerradura…) de lo que es la
     PROPIEDAD (edificio, número de apto, zona). «Brunelo parqueo» → todos los Brunelo, solo parqueo.
     «Brunelo 705» → la ficha completa. «Brunelo 705 parqueo» → solo el parqueo del 705. */
  const busqueda = useMemoAd(() => analizarBusquedaProp(propQuery), [propQuery]);
  const filteredProps = useMemoAd(() => {
    const pal = busqueda.palabras;
    return visibleProps.filter((n) => {
      const { zone, building } = splitPropName(n);
      if (zonaSel.length && zonaSel.indexOf(zone) < 0) return false;
      if (edSel.length && edSel.indexOf(building) < 0) return false;
      if (pal.length && !coincidePropiedad(n, pal)) return false;
      return true;
    }).sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  }, [visibleProps.join("|"), zonaSel.join("|"), edSel.join("|"), busqueda]);
  // una sola propiedad (sin tema) → su ficha se abre sola
  useEffectAd(() => {
    if (busqueda.palabras.length && !busqueda.temas.length && filteredProps.length === 1) setOpenKey(filteredProps[0]);
  }, [busqueda, filteredProps.join("|")]);
  const toggleTema = (k) => {
    const tema = TEMAS_PROP.find((x) => x.k === k); if (!tema) return;
    const on = busqueda.temas.indexOf(k) >= 0;
    const base = busqueda.palabras.join(" ");
    const temas = on ? busqueda.temas.filter((x) => x !== k) : busqueda.temas.concat(k);
    setPropQuery([base].concat(temas.map((x) => TEMAS_PROP.find((y) => y.k === x).palabra)).filter(Boolean).join(" ") + (temas.length ? "" : (base ? " " : "")));
  };

  const seg = (name, field, options) => (
    <div style={{ display: "inline-flex", gap: 4, background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: 3, flexWrap: "wrap" }}>
      {options.map(([val, label]) => {
        const on = get(name)[field] === val;
        return <button key={val} onClick={() => set(name, { [field]: val })} className="sp-btn"
          style={{ background: on ? C.negro : "transparent", color: on ? C.alabaster : C.negro, border: "none", borderRadius: 8,
            padding: "7px 13px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.02em", cursor: "pointer", fontWeight: on ? 600 : 500 }}>{label}</button>;
      })}
    </div>
  );
  const label = (s) => <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, margin: "16px 0 8px" }}>{s}</div>;
  const fieldStyle = { width: "100%", boxSizing: "border-box", padding: "10px 13px", borderRadius: 10, border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 13, color: C.negro, outline: "none", marginTop: 8 };

  return (
    <div>
      <p style={{ fontFamily: C.sans, fontSize: 12.5, color: C.tierra, margin: "0 0 18px", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 520 }}>{t.piSub}</p>

      {/* RECONCILIACIÓN DE NOMBRES — huérfanas por renombre en Hospitable (confirmación manual) */}
      {manualOrphans.length > 0 && (
        <div style={{ background: C.white, border: "1px solid rgba(233,130,106,.35)", borderRadius: 16, marginBottom: 14, overflow: "hidden" }}>
          <button onClick={() => setRecOpen((v) => !v)} className="sp-btn" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "transparent", border: "none", padding: "15px 18px", cursor: "pointer", textAlign: "left" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: C.peach, boxShadow: "0 0 0 3px rgba(233,130,106,.16)" }} />
              <span style={{ fontFamily: C.serif, fontSize: 18, color: C.negro }}>{es ? "Nombres por reconciliar" : "Names to reconcile"}</span>
              <span style={{ fontFamily: C.sans, fontSize: 10.5, fontWeight: 700, color: C.peach, background: "rgba(233,130,106,.12)", borderRadius: 999, padding: "2px 9px" }}>{manualOrphans.length}</span>
            </span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.tierra} strokeWidth="1.25" style={{ transform: recOpen ? "rotate(180deg)" : "none", transition: "transform .18s" }}><path d="M6 9l6 6 6-6" /></svg>
          </button>
          {recOpen && (
            <div style={{ padding: "0 18px 16px" }}>
              <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "0 0 14px", letterSpacing: "0.01em", lineHeight: 1.55, maxWidth: 560 }}>
                {es ? "Estas propiedades tienen información guardada bajo un nombre que ya no coincide con Hospitable. Confirma a qué propiedad actual pertenece cada una para conservar sus datos." : "These properties have info saved under a name that no longer matches Hospitable. Confirm which current property each belongs to so its data is kept."}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {manualOrphans.map((o) => {
                  const sug = bestTargetFor(o);
                  const chosen = orphanTarget[o] || (sug && sug.name) || "";
                  return (
                    <div key={o} style={{ background: C.alabaster, border: `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "12px 13px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 9, flexWrap: "wrap" }}>
                        <span style={{ fontFamily: C.sans, fontSize: 8.5, letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700, color: C.peach, background: "rgba(233,130,106,.12)", borderRadius: 999, padding: "3px 9px" }}>{es ? "Nombre anterior" : "Old name"}</span>
                        <span style={{ fontFamily: C.sans, fontSize: 13, color: C.negro }}>{o}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={C.tierra} strokeWidth="1.25"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                        <select value={chosen} onChange={(e) => setOrphanTarget((m) => ({ ...m, [o]: e.target.value }))} style={{ flex: "1 1 220px", minWidth: 200, padding: "9px 11px", borderRadius: 10, border: `1px solid ${C.grisCalido}`, background: C.white, fontFamily: C.sans, fontSize: 12.5, color: C.negro, outline: "none" }}>
                          <option value="">{es ? "Elegir propiedad actual…" : "Choose current property…"}</option>
                          {props.map((p) => <option key={p} value={p}>{p}{normKey(p) === normKey(o) ? "  ·  =" : ""}</option>)}
                        </select>
                        <button onClick={() => mergeInto(o, chosen)} disabled={!chosen} className="sp-btn" style={{ background: chosen ? C.negro : C.beige, color: chosen ? C.alabaster : C.tierra, border: "none", borderRadius: 10, padding: "9px 15px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.03em", cursor: chosen ? "pointer" : "default", fontWeight: 500 }}>{es ? "Fusionar" : "Merge"}</button>
                        <button onClick={() => discardOrphan(o)} className="sp-btn" style={{ background: "transparent", color: C.tierra, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "9px 13px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.03em", cursor: "pointer" }}>{es ? "Descartar" : "Discard"}</button>
                      </div>
                      {sug && sug.conf === "fuzzy" && <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "8px 0 0", letterSpacing: "0.01em" }}>{es ? "Sugerencia por similitud — verifica antes de fusionar." : "Similarity suggestion — verify before merging."}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ESTÁNDAR DE INSTRUCCIONES — colapsable. Primer batch automático; luego manual (por propiedad o todas) */}
      {pendingProps.length > 0 && (
        <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, marginBottom: 14, overflow: "hidden" }}>
          <button onClick={() => setStdOpen((v) => !v)} className="sp-btn" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "transparent", border: "none", padding: "15px 18px", cursor: "pointer", textAlign: "left" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: C.peach, boxShadow: "0 0 0 3px rgba(233,130,106,.16)" }} />
              <span style={{ fontFamily: C.serif, fontSize: 18, color: C.negro }}>{es ? "Estándar de instrucciones" : "Instruction standard"}</span>
              <span style={{ fontFamily: C.sans, fontSize: 10.5, fontWeight: 700, color: C.peach, background: "rgba(233,130,106,.12)", borderRadius: 999, padding: "2px 9px" }}>{pendingProps.length}</span>
            </span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={C.tierra} strokeWidth="1.25" style={{ transform: stdOpen ? "rotate(180deg)" : "none", transition: "transform .18s" }}><path d="M6 9l6 6 6-6" /></svg>
          </button>
          {stdOpen && (
            <div style={{ padding: "0 18px 16px" }}>
              <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "0 0 14px", letterSpacing: "0.01em", lineHeight: 1.55, maxWidth: 560 }}>
                {es
                  ? `${pendingProps.length} ${pendingProps.length === 1 ? "propiedad nueva o modificada" : "propiedades nuevas o modificadas"} por alinear. Al alinear se ordenan las instrucciones de check-in y parqueo ya guardadas en la estructura estándar de Spacio AM — sin cambiar los datos.`
                  : `${pendingProps.length} new or modified ${pendingProps.length === 1 ? "property" : "properties"} to align. Aligning reorders the saved check-in and parking info into Spacio AM's standard structure — facts unchanged.`}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
                {pendingProps.map((n) => {
                  const st = stdState(n);
                  const busy = !!aligning;
                  return (
                    <div key={n} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: C.alabaster, border: `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "9px 12px" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
                        <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 8.5, letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700, borderRadius: 999, padding: "3px 9px", color: st === "none" ? C.peach : "#9A7B12", background: st === "none" ? "rgba(233,130,106,.12)" : "rgba(176,137,0,.14)" }}>{st === "none" ? (es ? "Nueva" : "New") : (es ? "Modificada" : "Modified")}</span>
                        <span style={{ fontFamily: C.sans, fontSize: 13, color: C.negro, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName(n)}</span>
                      </span>
                      <button onClick={() => alignSingle(n)} disabled={busy} className="sp-btn" style={{ flexShrink: 0, background: "transparent", color: busy ? C.tierra : C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "7px 13px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.03em", cursor: busy ? "default" : "pointer", fontWeight: 500 }}>{aligning === n ? (es ? "Alineando…" : "Aligning…") : (es ? "Alinear" : "Align")}</button>
                    </div>
                  );
                })}
              </div>
              {alignMsg && <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, margin: "0 0 12px", letterSpacing: "0.01em" }}>{alignMsg}</p>}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button onClick={alignAll} disabled={!!aligning} className="sp-btn" style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 11, padding: "11px 18px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", cursor: aligning ? "default" : "pointer", fontWeight: 500, opacity: aligning ? 0.6 : 1 }}>
                  {aligning === "__all__" ? (es ? "Alineando todas…" : "Aligning all…") : (es ? "Alinear todas al estándar" : "Align all to standard")}
                </button>
                <button onClick={exportPropInfo} className="sp-btn" style={{ background: "transparent", color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 11, padding: "11px 18px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em", cursor: "pointer", fontWeight: 500 }}>
                  {es ? "Exportar información" : "Export info"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MANUAL DE LA CASA — aplica a varias propiedades */}
      <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, overflow: "hidden", marginBottom: 14 }}>
        <button onClick={() => setManualOpen((o) => !o)} className="sp-btn" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%",
          background: "transparent", border: "none", cursor: "pointer", padding: "16px 18px", textAlign: "left" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Icon name="manual" size={18} color={C.peach} />
            <span style={{ fontFamily: C.serif, fontSize: 19, color: C.negro }}>{es ? "Manual de la casa" : "House manual"}</span>
          </span>
          <Icon name={manualOpen ? "chevronUp" : "chevronDown"} size={18} color={C.tierra} />
        </button>
        {manualOpen && (
          <div style={{ padding: "0 18px 20px" }}>
            <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, margin: "-2px 0 14px", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 520 }}>
              {es ? "Cada instrucción puede aplicarse a varias propiedades. Marca las propiedades a las que aplica y aparecerá en su manual del bento." : "Each instruction can apply to several properties. Select the ones it applies to and it will appear in their bento manual."}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {manualItems.map((it) => (
                <div key={it.id} style={{ border: `1px solid ${C.grisCalido}`, borderRadius: 14, padding: "14px 15px", background: C.alabaster }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
                    <input value={it.title || ""} onChange={(e) => setManualItem(it.id, { title: e.target.value })} placeholder={es ? "Título (ej. Estufa de inducción)" : "Title"} style={{ ...fieldStyle, marginTop: 0, flex: 1, fontFamily: C.serif, fontSize: 15 }} />
                    <button onClick={() => removeManualItem(it.id)} className="sp-btn" title={es ? "Eliminar" : "Delete"} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4, flexShrink: 0 }}><Icon name="x" size={16} color={C.tierra} /></button>
                  </div>
                  <textarea value={it.intro || ""} onChange={(e) => setManualItem(it.id, { intro: e.target.value })} placeholder={es ? "Introducción (opcional)" : "Intro (optional)"} rows={2} style={{ ...fieldStyle, marginTop: 0, resize: "vertical" }} />
                  <textarea value={(it.steps || []).join("\n")} onChange={(e) => setManualItem(it.id, { steps: e.target.value.split("\n").map((s) => s.trimStart()).filter((s, i, a) => s !== "" || i < a.length) })} placeholder={es ? "Pasos — uno por línea" : "Steps — one per line"} rows={4} style={{ ...fieldStyle, resize: "vertical" }} />
                  <div style={{ fontFamily: C.sans, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, margin: "12px 0 8px" }}>{es ? "Aplica a" : "Applies to"}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                    {props.map((pn) => {
                      const on = (manualAssign[it.id] || []).includes(pn);
                      return <button key={pn} onClick={() => toggleAssign(it.id, pn)} className="sp-btn" style={{ background: on ? C.negro : C.white, color: on ? C.alabaster : C.negro,
                        border: `1px solid ${on ? C.negro : C.grisCalido}`, borderRadius: 999, padding: "7px 13px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.02em", cursor: "pointer", fontWeight: on ? 600 : 500, display: "inline-flex", alignItems: "center", gap: 6 }}>
                        {on && <Icon name="check" size={12} color={C.alabaster} />}{pn}</button>;
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
              <button onClick={addManualItem} className="sp-btn" style={{ background: "transparent", color: C.negro, border: `1px dashed ${C.grisCalido}`, borderRadius: 11, padding: "10px 16px",
                fontFamily: C.sans, fontSize: 11, letterSpacing: "0.04em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 7 }}><Icon name="user" size={14} color={C.negro} /> {es ? "Agregar instrucción" : "Add instruction"}</button>
              <button onClick={saveManual} className="sp-btn" style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 11, padding: "10px 18px",
                fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 7 }}><Icon name="check" size={14} color={C.alabaster} /> {es ? "Guardar manual" : "Save manual"}</button>
            </div>
          </div>
        )}
      </div>

      {props.length === 0 ? (
        <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "38px 20px", textAlign: "center", fontFamily: C.sans, fontSize: 13, color: C.tierra }}>{t.stEmpty}</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {hiddenCount > 0 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "2px 4px 6px" }}>
              <span style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, letterSpacing: "0.02em" }}>{hiddenCount} {es ? (hiddenCount === 1 ? "propiedad oculta" : "propiedades ocultas") : (hiddenCount === 1 ? "hidden property" : "hidden properties")}</span>
              <button onClick={() => setShowHidden((v) => !v)} className="sp-btn" style={{ background: "transparent", color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "6px 13px", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.04em", cursor: "pointer", fontWeight: 500 }}>{showHidden ? (es ? "Ocultar" : "Hide") : (es ? "Mostrar ocultas" : "Show hidden")}</button>
            </div>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 4, alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flex: "1 1 100%", minWidth: 220, background: C.white, border: `1.5px solid ${propQuery ? C.negro : C.grisCalido}`, borderRadius: 16, padding: "13px 16px", boxShadow: "0 4px 18px rgba(62,63,63,.06)" }}>
              <Icon name="search" size={18} color={C.negro} />
              <input value={propQuery} onChange={(e) => setPropQuery(e.target.value)} placeholder={es ? "Ej.: Brunelo parqueo · Brunelo 705 · 705 wifi" : "e.g. Brunelo parking · Brunelo 705 · 705 wifi"} enterKeyHint="search"
                style={{ border: "none", outline: "none", background: "transparent", width: "100%", fontFamily: C.sans, fontSize: 15, color: C.negro, letterSpacing: "0.01em" }} />
              {propQuery && <button onClick={() => setPropQuery("")} style={{ border: "none", background: "transparent", cursor: "pointer", display: "inline-flex", color: C.tierra }}><Icon name="x" size={14} color={C.tierra} /></button>}
            </div>
            <PillSelect multi searchable value={zonaSel} onChange={(v) => { setZonaSel(v); setEdSel([]); }} options={zonaOpts} icon="pin" placeholder={es ? "zonas" : "zones"} minWidth={180} />
            <PillSelect multi searchable value={edSel} onChange={setEdSel} options={edOpts} icon="folder" placeholder={es ? "edificios" : "buildings"} minWidth={190} />
          </div>
          <div className="prop-temas" style={{ display: "flex", gap: 7, overflowX: "auto", padding: "8px 2px 6px", scrollbarWidth: "none" }}>
            {TEMAS_PROP.map((tm) => {
              const on = busqueda.temas.indexOf(tm.k) >= 0;
              return (
                <button key={tm.k} onClick={() => toggleTema(tm.k)} className="sp-btn" aria-pressed={on}
                  style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 999, padding: "8px 13px", cursor: "pointer",
                    fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.02em", fontWeight: on ? 600 : 500,
                    background: on ? C.negro : C.white, color: on ? C.alabaster : C.negro, border: `1px solid ${on ? C.negro : C.grisCalido}` }}>
                  {on && <Icon name="check" size={12} color={C.alabaster} />}{es ? tm.es : tm.en}
                </button>
              );
            })}
          </div>
          <div style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, letterSpacing: "0.04em", margin: "2px 2px 8px" }}>
            {filteredProps.length} {es ? (filteredProps.length === 1 ? "propiedad" : "propiedades") : (filteredProps.length === 1 ? "property" : "properties")}
            {busqueda.temas.length > 0 && <span> · {es ? "mostrando solo" : "showing only"} {busqueda.temas.map((k) => { const tm = TEMAS_PROP.find((x) => x.k === k); return es ? tm.es : tm.en; }).join(", ").toLowerCase()}</span>}
          </div>
          {filteredProps.length ? (busqueda.temas.length ? filteredProps.map((n) => renderTemas(n, busqueda.temas)) : filteredProps.map((n) => renderProp(n))) : (
            <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "30px 20px", textAlign: "center", fontFamily: C.sans, fontSize: 12.5, color: C.tierra }}>{es ? "Sin resultados con estos filtros." : "No results with these filters."}</div>
          )}
        </div>
      )}
    </div>
  );

  /* Cada bloque del editor de una propiedad. El buscador inteligente muestra solo los que se piden
     («Brunelo parqueo»); la ficha completa los muestra todos. */
  function seccion(name, key) {
    const info = get(name);
    switch (key) {
      case "parqueo": return (<React.Fragment>
{/* PARQUEO */}
                    {label(t.piParking)}
                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <span style={{ fontFamily: C.sans, fontSize: 12, color: C.negro }}>{t.piHasParking}</span>
                      {seg(name, "hasParking", [["yes", t.piYes], ["no", t.piNo]])}
                    </div>
                    {info.hasParking === "yes" && <input value={info.parkNumber || ""} onChange={(e) => set(name, { parkNumber: e.target.value })} placeholder={t.piParkNumber} style={fieldStyle} />}
                    {info.hasParking === "no" && <>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
                        <span style={{ fontFamily: C.sans, fontSize: 12, color: C.negro }}>{t.piParkOption}</span>
                        {seg(name, "parkOption", [["yes", t.piYes], ["no", t.piNo]])}
                      </div>
                      {info.parkOption === "yes" && <>
                        <div style={{ marginTop: 12 }}>{seg(name, "parkOwnership", [["own", t.piParkOwn], ["third", t.piParkThird]])}</div>
                        {info.parkOwnership === "own" && <input value={info.parkLink || ""} onChange={(e) => set(name, { parkLink: e.target.value })} placeholder={t.piParkLink} style={fieldStyle} />}
                        {info.parkOwnership === "third" && <textarea value={info.parkExtInfo || ""} onChange={(e) => set(name, { parkExtInfo: e.target.value })} placeholder={t.piParkExtInfo} rows={2} style={{ ...fieldStyle, resize: "vertical" }} />}
                      </>}
                    </>}

                    <textarea value={info.parkNote || ""} onChange={(e) => set(name, { parkNote: e.target.value })} placeholder={es ? "Nota de parqueo (texto libre que verá el huésped)" : "Parking note (free text shown to guest)"} rows={2} style={{ ...fieldStyle, resize: "vertical" }} />
      </React.Fragment>);
      case "wifi": return (<React.Fragment>
{/* WIFI */}
                    {label(t.piWifi)}
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <input value={info.wifiNet || ""} onChange={(e) => set(name, { wifiNet: e.target.value })} placeholder={t.piWifiNet} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                      <input value={info.wifiPass || ""} onChange={(e) => set(name, { wifiPass: e.target.value })} placeholder={t.piWifiPass} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                    </div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
                      <input value={info.wifiNetBk || ""} onChange={(e) => set(name, { wifiNetBk: e.target.value })} placeholder={`${t.piWifiBackup} — ${t.piWifiNet}`} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                      <input value={info.wifiPassBk || ""} onChange={(e) => set(name, { wifiPassBk: e.target.value })} placeholder={`${t.piWifiBackup} — ${t.piWifiPass}`} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                    </div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
                      <input value={info.wifiNetBk2 || ""} onChange={(e) => set(name, { wifiNetBk2: e.target.value })} placeholder={`${t.piWifiBackup} 2 — ${t.piWifiNet}`} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                      <input value={info.wifiPassBk2 || ""} onChange={(e) => set(name, { wifiPassBk2: e.target.value })} placeholder={`${t.piWifiBackup} 2 — ${t.piWifiPass}`} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                    </div>
                    <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "8px 0 0", letterSpacing: "0.02em" }}>{t.piWifiBackupNote}</p>
      </React.Fragment>);
      case "cerradura": return (<React.Fragment>
{/* CERRADURA */}
                    {label(t.piLock)}
                    {seg(name, "lock", [["smart", t.piLockSmart], ["box", t.piLockBox], ["key", t.piLockKey], ["other", t.piLockOther]])}
                    {info.lock === "smart" && (
                      <div style={{ marginTop: 10 }}>{seg(name, "smartBrand", [["Igloohome", "Igloohome"], ["Nuki", "Nuki"], ["Smart Life", "Smart Life"], ["Kwikset", "Kwikset"], ["other", t.piLockOther]])}</div>
                    )}
      </React.Fragment>);
      case "tipo": return (<React.Fragment>
{/* TIPO */}
                    {label(t.piType)}
                    {seg(name, "propType", [["apt", t.piTypeApt], ["condo", t.piTypeCondo], ["off", t.piTypeOff]])}
      </React.Fragment>);
      case "contacto": return (<React.Fragment>
{/* CONTACTO (recibe el formulario completado) */}
                    {label(t.piContact)}
                    <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "-2px 0 10px", letterSpacing: "0.02em", lineHeight: 1.5 }}>{t.piContactNote}</p>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <input value={getC(name).email1 || ""} onChange={(e) => setC(name, { email1: e.target.value })} placeholder={t.stEmail1} type="email" style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                      <input value={getC(name).email2 || ""} onChange={(e) => setC(name, { email2: e.target.value })} placeholder={t.stEmail2} type="email" style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                    </div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
                      <input value={getC(name).phone1 || ""} onChange={(e) => setC(name, { phone1: e.target.value })} placeholder={t.stPhone1} type="tel" style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                      <input value={getC(name).phone2 || ""} onChange={(e) => setC(name, { phone2: e.target.value })} placeholder={t.stPhone2} type="tel" style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                    </div>
      </React.Fragment>);
      case "instrucciones": return (<React.Fragment>
{/* INSTRUCCIONES GENERALES (edificio / condominio / región) */}
                    {label(t.piInstructions)}
                    <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "-2px 0 10px", letterSpacing: "0.02em", lineHeight: 1.5 }}>{t.piInstructionsNote}</p>
                    <input value={info.address != null ? info.address : (buildingOf(name)?.address || "")} onChange={(e) => setInstr(name, { address: e.target.value })} placeholder={t.ckAddress} style={{ ...fieldStyle, marginTop: 0 }} />
                    <textarea value={info.arrival != null ? info.arrival : (buildingOf(name)?.arrival || "")} onChange={(e) => setInstr(name, { arrival: e.target.value })} placeholder={t.ckArrival} rows={4} style={{ ...fieldStyle, resize: "vertical" }} />
                    <textarea value={info.tip != null ? info.tip : (buildingOf(name)?.tip || "")} onChange={(e) => setInstr(name, { tip: e.target.value })} placeholder={t.piCheckinNote} rows={2} style={{ ...fieldStyle, resize: "vertical" }} />
                    <input value={info.maps != null ? info.maps : (buildingOf(name)?.maps || "")} onChange={(e) => setInstr(name, { maps: e.target.value })} placeholder={t.ckMaps + " URL"} style={{ ...fieldStyle }} />
                    <input value={info.waze != null ? info.waze : (buildingOf(name)?.waze || "")} onChange={(e) => setInstr(name, { waze: e.target.value })} placeholder={t.ckWaze + " URL"} style={{ ...fieldStyle }} />
                    {/* Aplica estas instrucciones a otras propiedades (compartidas y sincronizadas) */}
                    <div style={{ fontFamily: C.sans, fontSize: 9, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, margin: "14px 0 4px" }}>{es ? "Aplica estas instrucciones a" : "Apply these instructions to"}</div>
                    <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "0 0 9px", letterSpacing: "0.02em", lineHeight: 1.5 }}>{es ? "Las propiedades marcadas comparten estas mismas instrucciones; al editar una se actualizan todas." : "Selected properties share these instructions; editing one updates them all."}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                      {props.filter((pn) => pn !== name).map((pn) => {
                        const on = (info.instrApply || []).includes(pn);
                        return <button key={pn} onClick={() => toggleInstrApply(name, pn)} className="sp-btn" style={{ background: on ? C.negro : C.white, color: on ? C.alabaster : C.negro,
                          border: `1px solid ${on ? C.negro : C.grisCalido}`, borderRadius: 999, padding: "7px 13px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.02em", cursor: "pointer", fontWeight: on ? 600 : 500, display: "inline-flex", alignItems: "center", gap: 6 }}>
                          {on && <Icon name="check" size={12} color={C.alabaster} />}{pn}</button>;
                      })}
                    </div>
                    <input value={info.photoUrl || ""} onChange={(e) => set(name, { photoUrl: e.target.value })} placeholder={t.piPhotoUrl} style={{ ...fieldStyle, marginTop: 12 }} />
                    <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "6px 0 0", letterSpacing: "0.02em", lineHeight: 1.5 }}>{t.piPhotoNote}</p>
      </React.Fragment>);
      case "sitio": return (<React.Fragment>
{/* EN SITIO */}
                    {label(es ? "En sitio (piso, unidad, contacto)" : "On site (floor, unit, contact)")}
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <input value={info.floor || ""} onChange={(e) => set(name, { floor: e.target.value })} placeholder={es ? "Piso / nivel" : "Floor / level"} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 120px" }} />
                      <input value={info.unit || ""} onChange={(e) => set(name, { unit: e.target.value })} placeholder={es ? "Unidad / apto" : "Unit / apt"} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 120px" }} />
                    </div>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
                      <input value={info.contactName || ""} onChange={(e) => set(name, { contactName: e.target.value })} placeholder={es ? "Contacto en sitio (nombre)" : "On-site contact (name)"} style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                      <input value={info.contactPhone || ""} onChange={(e) => set(name, { contactPhone: e.target.value })} placeholder={es ? "Teléfono del contacto" : "Contact phone"} type="tel" style={{ ...fieldStyle, marginTop: 0, flex: "1 1 160px" }} />
                    </div>
      </React.Fragment>);
      case "amenidades": return (<React.Fragment>
{/* AMENIDADES */}
                    {label(es ? "Amenidades (una por línea)" : "Amenities (one per line)")}
                    <textarea value={(info.amenities || []).join("\n")} onChange={(e) => set(name, { amenities: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })} placeholder={es ? "Piscina\nGimnasio\nRooftop" : "Pool\nGym\nRooftop"} rows={4} style={{ ...fieldStyle, marginTop: 8, resize: "vertical" }} />
                    <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, margin: "6px 0 0", letterSpacing: "0.02em", lineHeight: 1.5 }}>{es ? "Si dejas esto vacío, se usan las amenidades de Hospitable." : "If left empty, Hospitable amenities are used."}</p>
      </React.Fragment>);
      default: return null;
    }
  }

  /* Tarjeta del buscador: la propiedad con SOLO los temas pedidos, editables ahí mismo (se guardan solos). */
  function renderTemas(name, temas) {
    const miss = missingFields(name);
    return (
      <div key={name} style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "14px 18px 18px", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ flexShrink: 0, width: 9, height: 9, borderRadius: "50%", background: miss.length ? C.peach : "#1F8A5B" }} />
          <span style={{ flex: 1, minWidth: 0, fontFamily: C.serif, fontSize: 19, color: C.negro, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName(name)}</span>
          <button onClick={() => { setPropQuery(""); setOpenKey(name); setTimeout(() => setPropQuery(displayName(name)), 0); }} className="sp-btn"
            style={{ flexShrink: 0, background: "transparent", border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "6px 12px", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.04em", color: C.negro, cursor: "pointer" }}>
            {es ? "Ficha completa" : "Full sheet"}
          </button>
        </div>
        {temas.map((k) => <React.Fragment key={k}>{seccion(name, k)}</React.Fragment>)}
      </div>
    );
  }

  function renderProp(name) {
            const info = get(name);
            const open = openKey === name;
            const miss = missingFields(name);
            const hid = isHidden(name);
            return (
              <div key={name} style={{ background: C.white, border: `1px solid ${hid ? C.grisCalido : C.grisCalido}`, borderRadius: 16, overflow: "hidden", opacity: hid ? 0.62 : 1 }}>
                <div style={{ display: "flex", alignItems: "center", padding: "16px 12px 16px 18px", gap: 8 }}>
                  <button onClick={() => setOpenKey(open ? null : name)} className="sp-btn" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flex: 1, minWidth: 0,
                    background: "transparent", border: "none", cursor: "pointer", padding: 0, textAlign: "left" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
                      <span title={miss.length ? (es ? "Campos pendientes" : "Pending fields") : (es ? "Completo" : "Complete")} style={{ flexShrink: 0, width: 10, height: 10, borderRadius: "50%",
                        background: miss.length ? C.peach : "#1F8A5B", boxShadow: `0 0 0 3px ${miss.length ? "rgba(233,130,106,.16)" : "rgba(31,138,91,.16)"}` }} />
                      <span style={{ fontFamily: C.serif, fontSize: 19, color: C.negro, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayName(name)}</span>
                      {hid && <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 8.5, letterSpacing: "0.12em", textTransform: "uppercase", color: C.tierra, fontWeight: 700, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "2px 9px" }}>{es ? "Oculta" : "Hidden"}</span>}
                      {miss.length > 0 && !hid && <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.08em", textTransform: "uppercase", color: C.peach, fontWeight: 600 }}>· {miss.length} {es ? "pendientes" : "pending"}</span>}
                    </span>
                    <Icon name={open ? "chevronUp" : "chevronDown"} size={18} color={C.tierra} />
                  </button>
                  <button onClick={() => toggleHidden(name)} className="sp-btn" title={hid ? (es ? "Mostrar" : "Show") : (es ? "Ocultar" : "Hide")} style={{ flexShrink: 0, background: "transparent", border: `1px solid ${C.grisCalido}`, borderRadius: 9, padding: "6px 7px", cursor: "pointer", display: "grid", placeItems: "center" }}><Icon name={hid ? "eye" : "eyeOff"} size={15} color={C.tierra} /></button>
                  {!inRoster(name) && <button onClick={() => deleteProp(name)} className="sp-btn" title={es ? "Eliminar" : "Delete"} style={{ flexShrink: 0, background: "transparent", border: `1px solid ${C.grisCalido}`, borderRadius: 9, padding: "6px 7px", cursor: "pointer", display: "grid", placeItems: "center" }}><Icon name="trash" size={15} color={C.tierra} /></button>}
                </div>
                {open && (
                  <div style={{ padding: "0 18px 20px" }}>
                    {miss.length > 0 && (
                      <div style={{ background: "#FBEEEA", border: "1px solid rgba(233,130,106,.3)", borderRadius: 12, padding: "12px 15px", marginBottom: 4 }}>
                        <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.peach, fontWeight: 700, marginBottom: 6 }}>{es ? "Campos pendientes" : "Pending fields"}</div>
                        <div style={{ fontFamily: C.sans, fontSize: 12, color: C.negro, letterSpacing: "0.01em", lineHeight: 1.5 }}>{miss.join(" · ")}</div>
                      </div>
                    )}
                    {/* ESTÁNDAR DE INSTRUCCIONES — estado + botón + vista previa de pasos */}
                    {hasStdContent(name) && (() => {
                      const st = stdState(name);
                      const sc = (info.std && info.std[es ? "es" : "en"]) || null;
                      const busy = !!aligning;
                      return (
                        <div style={{ background: C.alabaster, border: `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "14px 15px", margin: "12px 0 4px" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ width: 9, height: 9, borderRadius: "50%", background: st === "ok" ? "#1F8A5B" : C.peach }} />
                              <span style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600 }}>{es ? "Estándar de instrucciones" : "Instruction standard"}</span>
                            </span>
                            <button onClick={() => alignSingle(name)} disabled={busy} className="sp-btn" style={{ background: st === "ok" ? "transparent" : C.negro, color: st === "ok" ? C.negro : C.alabaster, border: `1px solid ${st === "ok" ? C.grisCalido : C.negro}`, borderRadius: 10, padding: "7px 13px", fontFamily: C.sans, fontSize: 11, letterSpacing: "0.03em", cursor: busy ? "default" : "pointer", fontWeight: 500 }}>{aligning === name ? (es ? "Alineando…" : "Aligning…") : st === "ok" ? (es ? "Rehacer" : "Redo") : (es ? "Alinear al estándar" : "Align to standard")}</button>
                          </div>
                          <p style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, margin: "9px 0 0", letterSpacing: "0.01em", lineHeight: 1.5 }}>
                            {st === "ok" ? (es ? "Alineado. Los textos que ve el huésped usan la versión estándar." : "Aligned. Guest-facing texts use the standard version.")
                              : st === "stale" ? (es ? "Se modificaron las instrucciones desde la última alineación." : "Instructions changed since last alignment.")
                              : (es ? "Aún sin alinear al estándar." : "Not aligned to the standard yet.")}
                          </p>
                          {sc && sc.arrivalSteps && sc.arrivalSteps.length > 0 && (
                            <ol style={{ margin: "12px 0 0", padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
                              {sc.arrivalSteps.map((s, i) => (
                                <li key={i} style={{ display: "flex", gap: 10 }}>
                                  <span style={{ flexShrink: 0, width: 20, height: 20, borderRadius: "50%", background: C.peach, color: C.white, fontFamily: C.sans, fontSize: 10.5, display: "grid", placeItems: "center" }}>{i + 1}</span>
                                  <span style={{ fontFamily: C.sans, fontSize: 12, color: C.negro, lineHeight: 1.5, letterSpacing: "0.01em" }}>{s}</span>
                                </li>
                              ))}
                            </ol>
                          )}
                        </div>
                      );
                    })()}
                    {SECCIONES_PROP.map((k) => <React.Fragment key={k}>{seccion(name, k)}</React.Fragment>)}

                    <div style={{ marginTop: 20 }}>
                      <button onClick={() => save(name)} className="sp-btn" style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 10, padding: "10px 20px",
                        fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 7 }}>
                        <Icon name="check" size={14} color={C.alabaster} /> {t.piSave}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
  }
}

/* ============================================================
   CARPETAS DE PROPIEDADES — Zona › Edificio › Propiedad
   Los nombres vienen jerarquizados de Hospitable con "-" entre niveles
   ("Z10 - Fiamene - 404"). Se agrupan en carpetas plegables; un nombre sin
   guiones queda suelto al final. La carpeta se abre sola si contiene la
   propiedad que está expandida.
   ============================================================ */
const SECCIONES_PROP = ["parqueo", "wifi", "cerradura", "tipo", "contacto", "instrucciones", "sitio", "amenidades"];
/* Temas del buscador de propiedades y las palabras (con y sin acento, español e inglés) que los activan. */
const TEMAS_PROP = [
  { k: "parqueo", es: "Parqueo", en: "Parking", palabra: "parqueo", claves: ["parqueo", "parqueos", "parking", "estacionamiento", "estacionar", "garage", "garaje", "sotano"] },
  { k: "wifi", es: "WiFi", en: "WiFi", palabra: "wifi", claves: ["wifi", "wi-fi", "internet", "red", "clave", "contrasena", "password"] },
  { k: "cerradura", es: "Cerradura", en: "Lock", palabra: "cerradura", claves: ["cerradura", "chapa", "lock", "candado", "llave", "caja", "smart", "igloohome", "nuki"] },
  { k: "instrucciones", es: "Llegada y dirección", en: "Arrival & address", palabra: "llegada", claves: ["llegada", "llegar", "direccion", "address", "arrival", "instrucciones", "ingreso", "maps", "waze", "ubicacion"] },
  { k: "contacto", es: "Recepción", en: "Front desk", palabra: "recepcion", claves: ["contacto", "contactos", "recepcion", "garita", "correo", "email", "telefono", "whatsapp", "administracion"] },
  { k: "sitio", es: "Piso y unidad", en: "Floor & unit", palabra: "piso", claves: ["piso", "nivel", "unidad", "encargado", "sitio"] },
  { k: "tipo", es: "Tipo", en: "Type", palabra: "tipo", claves: ["tipo", "type", "condominio", "oficina"] },
  { k: "amenidades", es: "Amenidades", en: "Amenities", palabra: "amenidades", claves: ["amenidades", "amenities", "piscina", "gimnasio", "rooftop", "gym"] },
];
const _nkBusq = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function analizarBusquedaProp(q) {
  const palabras = [], temas = [];
  _nkBusq(q).split(/[\s,;·]+/).filter(Boolean).forEach((w) => {
    const tm = TEMAS_PROP.find((x) => x.claves.indexOf(w) >= 0 || (w.length >= 5 && x.claves.some((c) => c.indexOf(w) === 0)));
    if (tm) { if (temas.indexOf(tm.k) < 0) temas.push(tm.k); }
    else palabras.push(w);
  });
  return { palabras, temas };
}
/* Cada palabra tiene que aparecer en el nombre. Los números se comparan como número de apto
   («705» no encuentra «1705»), y las palabras toleran una letra de más o de menos (Brunelo/Brunello). */
function coincidePropiedad(nombre, palabras) {
  const n = _nkBusq(nombre), trozos = n.split(/[^a-z0-9]+/).filter(Boolean);
  return palabras.every((w) => {
    if (/^\d+$/.test(w)) return trozos.some((t) => t === w || t.replace(/^0+/, "") === w.replace(/^0+/, ""));
    if (n.indexOf(w) >= 0) return true;
    const sinDobles = (x) => x.replace(/(.)\1+/g, "$1");
    return trozos.some((t) => sinDobles(t).indexOf(sinDobles(w)) === 0);
  });
}
function splitPropName(name) {
  const parts = String(name || "").split(/\s*[-–—]\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 3) return { zone: parts[0], building: parts[1], leaf: parts.slice(2).join(" - ") };
  if (parts.length === 2) return { zone: parts[0], building: parts[1], leaf: "" };
  return { zone: "", building: "", leaf: name };
}

function PropFolder({ label, count, pending, tone, defaultOpen, children }) {
  const [open, setOpen] = useStateAd(!!defaultOpen);
  // si el buscador enfoca una propiedad de dentro, la carpeta se abre sola
  useEffectAd(() => { if (defaultOpen) setOpen(true); }, [defaultOpen]);
  const deep = tone === "building";
  return (
    <div style={{ background: deep ? C.white : C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: deep ? 14 : 16, overflow: "hidden" }}>
      <button onClick={() => setOpen((v) => !v)} className="sp-btn"
        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", gap: 10,
          background: "transparent", border: "none", cursor: "pointer", padding: deep ? "13px 14px" : "15px 16px", textAlign: "left" }}>
        <span style={{ display: "flex", alignItems: "center", gap: 11, minWidth: 0 }}>
          <Icon name={open ? "folderOpen" : "folder"} size={deep ? 15 : 17} color={deep ? C.tierra : C.negro} />
          <span style={{ fontFamily: deep ? C.sans : C.serif, fontSize: deep ? 13 : 18, letterSpacing: deep ? "0.05em" : "0",
            color: C.negro, fontWeight: deep ? 600 : 400, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
        </span>
        <span style={{ display: "flex", alignItems: "center", gap: 9, flexShrink: 0 }}>
          {pending > 0 ? (
            <span title={`${pending} con campos pendientes`} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: C.sans, fontSize: 10.5,
              color: C.peach, background: "rgba(233,130,106,.12)", border: "1px solid rgba(233,130,106,.34)", borderRadius: 999, padding: "3px 9px", fontWeight: 600 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: C.peach }} />{pending}/{count}
            </span>
          ) : (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: C.sans, fontSize: 10.5, color: "#177A4F",
              background: "rgba(31,138,91,.1)", border: "1px solid rgba(31,138,91,.32)", borderRadius: 999, padding: "3px 9px", fontWeight: 600 }}>
              <span style={{ width: 6, height: 6, borderRadius: 999, background: "#1F8A5B" }} />{count}
            </span>
          )}
          <span style={{ display: "grid", placeItems: "center", transform: open ? "rotate(180deg)" : "none", transition: "transform 180ms cubic-bezier(.22,.61,.36,1)" }}>
            <Icon name="chevron" size={14} color={C.taupe} />
          </span>
        </span>
      </button>
      {open && <div style={{ padding: deep ? "0 12px 12px" : "0 12px 13px", display: "flex", flexDirection: "column", gap: 9 }}>{children}</div>}
    </div>
  );
}

function renderPropertyTree(names, renderProp, es, openKey, missingCount) {
  const pendingIn = (list) => list.filter((n) => (missingCount ? missingCount(n) : 0) > 0).length;
  const zones = new Map();
  const loose = [];
  names.forEach((n) => {
    const { zone, building } = splitPropName(n);
    if (!zone) { loose.push(n); return; }
    if (!zones.has(zone)) zones.set(zone, new Map());
    const b = zones.get(zone);
    const bk = building || (es ? "Sin edificio" : "No building");
    if (!b.has(bk)) b.set(bk, []);
    b.get(bk).push(n);
  });
  const openZone = openKey ? splitPropName(openKey).zone : "";
  const openBuilding = openKey ? splitPropName(openKey).building : "";
  const zoneKeys = [...zones.keys()].sort((a, b) => a.localeCompare(b, "es"));
  return (
    <>
      {zoneKeys.map((z) => {
        const buildings = zones.get(z);
        const total = [...buildings.values()].reduce((n, l) => n + l.length, 0);
        const bKeys = [...buildings.keys()].sort((a, b) => a.localeCompare(b, "es"));
        return (
          <PropFolder key={z} label={z} count={total} pending={pendingIn([...buildings.values()].flat())} defaultOpen={z === openZone}>
            {bKeys.map((b) => (
              <PropFolder key={b} label={b} count={buildings.get(b).length} pending={pendingIn(buildings.get(b))} tone="building" defaultOpen={z === openZone && b === openBuilding}>
                {buildings.get(b).sort((x, y) => x.localeCompare(y, "es", { numeric: true })).map((n) => renderProp(n))}
              </PropFolder>
            ))}
          </PropFolder>
        );
      })}
      {loose.map((n) => renderProp(n))}
    </>
  );
}

/* ============================================================
   SEGUIMIENTO — pendientes hoy, facturas, día adicional, early
   ============================================================ */
/* botón admin: adjuntar la factura y avisar al huésped.
   El archivo (PDF o imagen) viaja adjunto en el correo y queda guardado en la
   carpeta "Facturas" de Drive. Sin archivo, el aviso se envía igual. */
/* Cómo va la factura automática (iv.auto, de facturasfel.js). «ocupada»: ya salió o está en camino, no se cierra a mano. */
function invoiceAuto(iv, es) {
  const a = iv.auto; if (!a) return null;
  const T = {
    por_emitir: ["Por emitir", "Queued"], emitiendo: ["Emitiendo", "Issuing"], por_confirmar: ["Por confirmar", "To confirm"],
    emitida: ["Emitida", "Issued"], rechazada: ["Rechazada", "Rejected"], apartada: ["Apartada", "Set aside"],
    anulando: ["Anulando", "Voiding"], anulada: ["Anulada", "Voided"], reemplazada: ["Cerrada a mano", "Closed by hand"], simulada: ["Saldría", "Would be issued"],
  }[a.estado] || [a.estado, a.estado];
  const nums = (a.numeros || []).map((n) => `${es ? "Serie" : "Series"} ${n.serie} · ${n.numero}`).join("  |  ");
  return { ...a, titulo: (a.prueba ? (es ? "Prueba · " : "Test · ") : "") + T[es ? 0 : 1], bien: a.estado === "emitida" || a.estado === "simulada",
    detalle: [nums, a.partes > 1 && (es ? `${a.partes} facturas` : `${a.partes} invoices`), a.motivo, a.estado === "emitida" && a.aviso && !/^mandada/.test(a.aviso) && `${es ? "Correo" : "Email"}: ${a.aviso}`].filter(Boolean).join(" · ") };
}
const invoicePendiente = (iv) => !(iv.auto && !iv.auto.prueba && iv.auto.estado === "emitida");
/* Una apartada se destraba aquí, una por una, y solo la ve el administrador principal (el backend también lo exige). */
function InvoiceApproveButton({ t, iv, auto, onDone }) {
  const es = t.code === "es";
  const [state, setState] = useStateAd("");   // "" | sending
  const [err, setErr] = useStateAd("");
  if (!auto || !auto.acepta || !isPrimaryAdmin(FotoLocal.quien())) return null;
  const approve = () => {
    if (!window.confirm((es ? "¿Emitir esta factura de todas formas?\n\n" : "Issue this invoice anyway?\n\n") + auto.motivo)) return;
    setState("sending"); setErr("");
    Backend.call("felAprobar", { codigo: iv.code, motivo: auto.motivo, visto: iv.visto, ajustes: { [auto.acepta]: true } })
      .then(() => { setState(""); if (onDone) onDone(); }).catch((e) => { setState(""); setErr((e && e.message) || t.hospFail); if (onDone) onDone(); });
  };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
      <button onClick={approve} disabled={state === "sending"} className="sp-btn"
        style={{ background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "8px 14px",
          fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer" }}>{es ? "Aprobar y emitir" : "Approve & issue"}</button>
      {err && <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.peach, letterSpacing: "0.02em" }}>{err}</span>}
    </span>
  );
}
function InvoiceNotifyButton({ t, iv, onDone }) {
  const es = t.code === "es";
  const auto = invoiceAuto(iv, es), propia = !!(auto && auto.ocupada);
  const falta = !!(iv.correo && !iv.correo.to), sug = (iv.correo && iv.correo.sugeridos) || [];
  const [pide, setPide] = useStateAd(false);
  const [correo, setCorreo] = useStateAd(sug.length === 1 ? sug[0] : "");
  const [state, setState] = useStateAd("");   // "" | sending | done | fail
  const [file, setFile] = useStateAd(null);   // { name, mime, data }
  const [err, setErr] = useStateAd("");
  const inputRef = React.useRef(null);
  const pick = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) { setErr(es ? "El archivo pesa más de 8 MB." : "File is larger than 8 MB."); return; }
    setErr("");
    const fr = new FileReader();
    fr.onload = () => setFile({ name: f.name, mime: f.type || "application/pdf", data: String(fr.result) });
    fr.onerror = () => setErr(es ? "No pudimos leer el archivo." : "Couldn't read the file.");
    fr.readAsDataURL(f);
  };
  const motivo = (m) => m === "correo-por-confirmar" ? (es ? "Confirma el correo antes de mandarla." : "Confirm the email before sending.")
    : m === "correo-invalido" ? (es ? "Ese correo no es válido." : "That email is not valid.")
    : m === "ya-lista" ? (es ? "Ya estaba lista: no se mandó otra vez." : "Already marked ready: not sent again.")
    : m === "no-salio" ? (es ? "El correo no salió. Sigue abierta: vuelve a intentarlo." : "The email failed. Still open: try again.")
    : m === "forbidden" ? (es ? "Vuelve a entrar con tu usuario para confirmar el correo." : "Sign in again to confirm the email.")
    : m === "factura-automatica" ? (es ? "Esta factura ya salió sola: no se adjunta otra." : "This invoice was already issued automatically.")
    : m === "ocupado" ? (es ? "Hola está ocupado. Prueba en un minuto." : "Hola is busy. Try again in a minute.")
    : propia && m ? m : "";
  const fallo = (e) => { const m = motivo(e); setErr(m); setState(m ? "" : "fail"); };   // con motivo, el botón sigue diciendo qué hace
  const notify = () => {
    // sin un correo comprobado, primero se confirma o se escribe
    if (falta && !pide) { setPide(true); return; }
    setState("sending"); setErr("");
    Backend.call("notifyInvoiceReady", { code: iv.code, apartment: iv.apartment, file: file || null, ...(falta ? { email: correo.trim() } : {}) })
      .then((r) => {
        if (r && r.ok) { setState("done"); if (onDone) setTimeout(onDone, 900); }
        else fallo(r && r.error);
      })
      .catch((e) => fallo(e && e.message));
  };
  if (state === "done") return <span style={{ fontFamily: C.sans, fontSize: 11, color: "#1F8A5B", letterSpacing: "0.02em", display: "inline-flex", alignItems: "center", gap: 6 }}><Icon name="check" size={14} color="#1F8A5B" /> {t.segInvoiceSent}</span>;
  if (propia && auto.estado !== "emitida") return null;   // en camino: todavía no hay nada que mandar
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
      <input ref={inputRef} type="file" accept="application/pdf,image/*" onChange={pick} style={{ display: "none" }} />
      {propia ? null : file ? (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 7, background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "6px 12px", maxWidth: 240 }}>
          <Icon name="factura" size={13} color={C.peach} />
          <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.negro, letterSpacing: "0.02em", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{file.name}</span>
          <button onClick={() => setFile(null)} title={es ? "Quitar" : "Remove"} className="sp-btn" style={{ border: "none", background: "transparent", cursor: "pointer", padding: 0, display: "inline-flex" }}>
            <Icon name="x" size={12} color={C.tierra} />
          </button>
        </span>
      ) : (
        <button onClick={() => inputRef.current && inputRef.current.click()} className="sp-btn"
          style={{ background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "8px 14px",
            fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}>
          <Icon name="upload" size={13} color={C.tierra} /> {es ? "Adjuntar factura" : "Attach invoice"}
        </button>
      )}
      {falta && pide && (
        <span style={{ flex: "1 1 100%", display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, letterSpacing: "0.02em", lineHeight: 1.5 }}>
            {sug.length > 1 ? (es ? "Hay más de un correo en sus registros: " : "More than one email on file: ") + sug.join(" · ")
              : sug.length ? (es ? "Este correo viene de un registro sin comprobar. Confírmalo o escribe el correcto." : "This email comes from an unverified form. Confirm it or type the right one.")
              : (es ? "No hay correo del huésped. Escríbelo." : "No guest email on file. Type it.")}
          </span>
          <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} aria-label={es ? "Correo del huésped" : "Guest email"} placeholder={es ? "Correo del huésped" : "Guest email"}
            style={{ width: "100%", maxWidth: 320, boxSizing: "border-box", padding: "9px 12px", borderRadius: 10, border: `1px solid ${C.grisCalido}`, background: C.alabaster, fontFamily: C.sans, fontSize: 16, color: C.negro, outline: "none" }} />
        </span>
      )}
      <button onClick={notify} disabled={state === "sending" || (falta && pide && !correo.trim())} className="sp-btn"
        style={{ opacity: falta && pide && !correo.trim() ? 0.45 : 1, background: C.negro, color: C.alabaster, border: "none", borderRadius: 10, padding: "8px 14px",
          fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 7 }}>
        <Icon name="mail" size={13} color={C.alabaster} /> {state === "sending" ? t.segInvoiceSending : (state === "fail" ? t.hospFail : (falta && pide ? (es ? "Confirmar correo y enviar" : "Confirm email & send") : propia ? (es ? "Enviar factura al huésped" : "Send invoice to guest") : file ? (es ? "Enviar factura y marcar lista" : "Send invoice & mark ready") : t.segInvoiceReady))}
      </button>
      {err && <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.peach, letterSpacing: "0.02em" }}>{err}</span>}
    </span>
  );
}

/* ============================================================
   BUSCADOR GLOBAL — reservas + propiedades desde cualquier pestaña
   Con 54 propiedades es más rápido escribir "1402" o un nombre que navegar
   carpetas. Resultados agrupados; al elegir, salta a la pestaña correcta.
   ============================================================ */
function AdminGlobalSearch({ t, roster, recordFor, onOpenReservation, onOpenProperty }) {
  const [q, setQ] = useStateAd("");
  const [focused, setFocused] = useStateAd(false);
  const es = t.code === "es";
  const nq = String(q || "").trim().toLowerCase();
  const results = useMemoAd(() => {
    if (nq.length < 2) return { resv: [], props: [] };
    const hit = (s) => String(s || "").toLowerCase().indexOf(nq) >= 0;
    const resv = (roster || []).filter((h) =>
      hit(h.code) || hit(h.guestFirstName) || hit(h.guestLastName) || hit(h.guestName) || hit(h.propertyName) || hit(h.apartment)
    ).sort((a, b) => String(a.checkin || "").localeCompare(String(b.checkin || ""))).slice(0, 6);
    const props = [...new Set((roster || []).map((r) => r.propertyName).filter(Boolean))]
      .filter((p) => hit(p)).sort((a, b) => a.localeCompare(b, "es", { numeric: true })).slice(0, 6);
    return { resv, props };
  }, [nq, roster]);
  const total = results.resv.length + results.props.length;
  const open = focused && nq.length >= 2;
  const rowStyle = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%",
    background: "transparent", border: "none", borderTop: `1px solid ${C.beige}`, padding: "11px 15px", cursor: "pointer", textAlign: "left" };
  const groupLabel = (txt) => (
    <div style={{ fontFamily: C.sans, fontSize: 9, letterSpacing: "0.2em", textTransform: "uppercase", color: C.taupe,
      fontWeight: 600, padding: "11px 15px 5px" }}>{txt}</div>
  );
  return (
    <div style={{ position: "relative", marginBottom: 14, maxWidth: 520 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: C.white, border: `1px solid ${C.grisCalido}`,
        borderRadius: open ? "14px 14px 0 0" : 14, padding: "11px 14px" }}>
        <Icon name="search" size={16} color={C.taupe} />
        <input value={q} onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 160)}
          placeholder={t.searchPlaceholder}
          style={{ flex: 1, minWidth: 0, background: "transparent", border: "none", outline: "none",
            fontFamily: C.sans, fontSize: 12.5, letterSpacing: "0.03em", color: C.negro }} />
        {q && (
          <button onClick={() => setQ("")} className="sp-btn" aria-label="limpiar"
            style={{ width: 22, height: 22, borderRadius: 999, background: C.beige, border: "none", display: "grid", placeItems: "center", cursor: "pointer" }}>
            <Icon name="x" size={11} color={C.tierra} />
          </button>
        )}
      </div>
      {open && (
        <div style={{ position: "absolute", top: "100%", left: 0, right: 0, zIndex: 30, background: C.white,
          border: `1px solid ${C.grisCalido}`, borderTop: "none", borderRadius: "0 0 14px 14px",
          boxShadow: "0 18px 48px rgba(62,63,63,.12)", overflow: "hidden", maxHeight: 380, overflowY: "auto" }}>
          {!total && (
            <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.taupe, letterSpacing: "0.04em", padding: "16px 15px" }}>{t.searchEmpty}</div>
          )}
          {results.resv.length > 0 && groupLabel(t.searchResv)}
          {results.resv.map((h) => {
            const done = h.statusForm === "completo" || !!(recordFor && recordFor(h));
            return (
              <button key={h.id || h.code} onClick={() => { setQ(""); onOpenReservation(h); }} className="sp-row" style={rowStyle}>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontFamily: C.sans, fontSize: 12, color: C.negro, letterSpacing: "0.05em", fontWeight: 500 }}>{h.code}</span>
                  <span style={{ display: "block", fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.03em", marginTop: 2,
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {[h.guestFirstName, h.guestLastName].filter(Boolean).join(" ") || h.guestName || "—"} · {h.propertyName}
                  </span>
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 9, flexShrink: 0 }}>
                  <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra }}>{h.checkin}</span>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: done ? "#1F8A5B" : C.peach }} />
                </span>
              </button>
            );
          })}
          {results.props.length > 0 && groupLabel(t.searchProps)}
          {results.props.map((p) => (
            <button key={p} onClick={() => { setQ(""); onOpenProperty(p); }} className="sp-row" style={rowStyle}>
              <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <Icon name="folderOpen" size={15} color={C.tierra} />
                <span style={{ fontFamily: C.sans, fontSize: 12, color: C.negro, letterSpacing: "0.04em",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p}</span>
              </span>
              <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.peach, letterSpacing: "0.05em", flexShrink: 0 }}>{t.searchOpen}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   ALERTAS DEL PANEL — notificaciones flotantes estilo iOS
   Se apilan arriba al centro, con blur y sombra suave. Cada una lleva a su
   sección; la de sincronización actualiza en el sitio. Se pueden descartar
   (vuelven al recargar si el pendiente sigue ahí) y se colapsan en una píldora
   cuando hay más de dos.
   ============================================================ */
function AlertToast({ item, index, expanded, onExpand, onDismiss, onKill, disabled, t }) {
  const [inn, setInn] = useStateAd(false);
  const [menu, setMenu] = useStateAd(false);
  useEffectAd(() => { const id = setTimeout(() => setInn(true), 40 + index * 70); return () => clearTimeout(id); }, []);
  // Colapsadas: la primera va en flujo y las demás quedan DETRÁS, absolutas y
  // empujadas hacia abajo, de modo que solo asoman por el borde inferior. Así
  // no hay constantes de altura que fallen cuando una tarjeta ocupa 3 líneas.
  const behind = !expanded && index > 0;
  const depth = Math.min(index, 2);
  return (
    <div onClick={behind ? onExpand : undefined}
      style={{ cursor: behind ? "pointer" : "default",
        position: behind ? "absolute" : "relative", top: behind ? 0 : "auto", left: 0, right: 0,
        marginBottom: expanded ? 8 : 0, zIndex: 40 - index,
        transform: inn ? `translateY(${behind ? depth * 7 : 0}px) scale(${behind ? 1 - depth * 0.04 : 1})` : "translateY(-14px) scale(.97)",
        opacity: inn ? (behind && depth >= 2 ? 0.55 : 1) : 0,
        transition: "transform 360ms cubic-bezier(.22,.61,.36,1), opacity 360ms cubic-bezier(.22,.61,.36,1)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 13, width: "100%", boxSizing: "border-box",
        background: "rgba(250,250,250,.9)", backdropFilter: "blur(20px) saturate(140%)", WebkitBackdropFilter: "blur(20px) saturate(140%)",
        border: `1px solid ${item.urgent ? "rgba(233,130,106,.34)" : "rgba(62,63,63,.08)"}`,
        borderRadius: 20, padding: "12px 13px 12px 15px", boxShadow: "0 14px 42px rgba(62,63,63,.13)" }}>
        <span style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, display: "grid", placeItems: "center",
          background: item.urgent ? "rgba(233,130,106,.14)" : "rgba(62,63,63,.06)" }}>
          <Icon name={item.icon} size={15} color={item.urgent ? C.peach : C.tierra} />
        </span>
        <span style={{ minWidth: 0, flex: 1 }}>
          <span style={{ display: "block", fontFamily: C.sans, fontSize: 12, letterSpacing: "0.03em", color: C.negro, fontWeight: 600, lineHeight: 1.35 }}>{item.label}</span>
          {item.sub && <span style={{ display: "block", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.03em", color: C.tierra, marginTop: 2,
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.sub}</span>}
        </span>
        <button onClick={(e) => { e.stopPropagation(); item.act(); }} disabled={disabled} className="sp-btn"
          style={{ flexShrink: 0, background: item.urgent ? C.negro : "transparent", color: item.urgent ? C.alabaster : C.tierra,
            border: item.urgent ? "none" : `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "7px 14px", fontFamily: C.sans,
            fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer", fontWeight: 500, opacity: disabled ? 0.5 : 1 }}>
          {disabled ? "…" : item.cta}
        </button>
        <button onClick={(e) => { e.stopPropagation(); if (onKill) setMenu((m) => !m); else onDismiss(); }} className="sp-btn" aria-label="cerrar"
          style={{ flexShrink: 0, width: 26, height: 26, borderRadius: 999, background: menu ? "rgba(62,63,63,.07)" : "transparent", border: "none",
            display: "grid", placeItems: "center", cursor: "pointer" }}>
          <Icon name="x" size={13} color={C.taupe} />
        </button>
      </div>
      {menu && onKill && (
        <div onClick={(e) => e.stopPropagation()} style={{ marginTop: 6, background: "rgba(250,250,250,.96)",
          backdropFilter: "blur(20px) saturate(140%)", WebkitBackdropFilter: "blur(20px) saturate(140%)",
          border: "1px solid rgba(62,63,63,.08)", borderRadius: 16, padding: 6, boxShadow: "0 14px 42px rgba(62,63,63,.14)" }}>
          <button onClick={() => { setMenu(false); onDismiss(); }} className="sp-row"
            style={{ display: "block", width: "100%", textAlign: "left", background: "transparent", border: "none", borderRadius: 11,
              padding: "9px 11px", cursor: "pointer", fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.03em", color: C.negro }}>
            {t.alertHide}
          </button>
          <button onClick={() => { setMenu(false); onKill(); }} className="sp-row"
            style={{ display: "block", width: "100%", textAlign: "left", background: "transparent", border: "none", borderRadius: 11,
              padding: "9px 11px", cursor: "pointer", fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.03em", color: C.peach, fontWeight: 500 }}>
            {t.alertKill}
            <span style={{ display: "block", fontSize: 10, color: C.tierra, fontWeight: 400, marginTop: 2, letterSpacing: "0.03em" }}>{t.alertKillHint}</span>
          </button>
        </div>
      )}
    </div>
  );
}

const ALERT_HIDE_KEY = "spacioam_alerts_hidden";
function loadHiddenAlerts() { try { return JSON.parse(localStorage.getItem(ALERT_HIDE_KEY)) || {}; } catch (e) { return {}; } }

function AdminAlertsBar({ t, onGoTab, onRefresh, refreshing }) {
  const [a, setA] = useStateAd(null);
  // "ocultar por ahora" → solo esta sesión. "eliminar permanentemente" → se
  // archiva en la hoja Y se recuerda aquí, para que no reaparezca nunca.
  const [hidden, setHidden] = useStateAd({});
  const [killed, setKilled] = useStateAd(loadHiddenAlerts);
  const hide = (key) => setHidden((h) => ({ ...h, [key]: 1 }));
  const kill = (key) => {
    setKilled((k) => {
      const n = { ...k, [key]: 1 };
      try { localStorage.setItem(ALERT_HIDE_KEY, JSON.stringify(n)); } catch (e) {}
      return n;
    });
    const kind = { inv: "invoices", req: "requests", inc: "incidents" }[key];
    if (kind) { try { Backend.purgeAlerts({ kind }).then(() => setTimeout(load, 1200)).catch(() => {}); } catch (e) {} }
  };
  const [expanded, setExpanded] = useStateAd(false);
  const [muted, setMuted] = useStateAd(false);
  const load = () => { Backend.adminAlerts().then((r) => r && setA(r)).catch(() => {}); };
  useEffectAd(() => {
    load();
    const iv = setInterval(load, 120000); // se refresca solo cada 2 min
    return () => clearInterval(iv);
  }, []);
  if (!a) return null;
  const all = [];
  if (a.staleSync) all.push({ key: "sync", icon: "refresh", label: t.alertStale, sub: t.alertStaleSub, cta: t.alertStaleCta, act: () => { onRefresh(); setTimeout(load, 4000); }, urgent: true });
  if (a.incidents) all.push({ key: "inc", icon: "review", label: t.alertIncidents(a.incidents), cta: t.alertGoTo, act: () => onGoTab("seguimiento"), urgent: true });
  if (a.invoices) all.push({ key: "inv", icon: "factura", label: t.alertInvoices(a.invoices), cta: t.alertGoTo, act: () => onGoTab("seguimiento") });
  if (a.requests) all.push({ key: "req", icon: "clock", label: t.alertRequests(a.requests), cta: t.alertGoTo, act: () => onGoTab("seguimiento") });
  const items = all.filter((i) => !hidden[i.key] && !killed[i.key]);

  if (!items.length) return (
    <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 16, fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", color: C.tierra }}>
      <Icon name="check" size={14} color="#1F8A5B" /> {t.alertAllClear}
    </div>
  );
  // silenciadas → píldora discreta para volver a mostrarlas
  if (muted) return (
    <button onClick={() => setMuted(false)} className="sp-btn"
      style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 16, background: C.white,
        border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "7px 14px", cursor: "pointer",
        fontFamily: C.sans, fontSize: 11, letterSpacing: "0.05em", color: C.negro, fontWeight: 500 }}>
      <span style={{ width: 6, height: 6, borderRadius: 999, background: C.peach }} />
      {t.alertShow(items.length)}
    </button>
  );
  const shown = expanded ? items : items.slice(0, 3);
  return (
    <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
        <div style={{ width: "100%", maxWidth: 470 }}>
          <div style={{ position: "relative", paddingBottom: expanded ? 0 : (shown.length > 1 ? 16 : 0) }}>
            {shown.map((it, i) => (
              <AlertToast key={it.key} item={it} index={i} expanded={expanded} t={t}
                onExpand={() => setExpanded(true)}
                onDismiss={() => hide(it.key)}
                onKill={it.key === "sync" ? null : () => kill(it.key)}
                disabled={it.key === "sync" && refreshing} />
            ))}
          </div>
          {items.length > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 8 }}>
              {!expanded && (
                <button onClick={() => setExpanded(true)} className="sp-btn" style={{ background: "transparent", border: "none", cursor: "pointer",
                  fontFamily: C.sans, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: C.tierra, fontWeight: 500 }}>
                  {t.alertExpand(items.length)}
                </button>
              )}
              {expanded && (
                <button onClick={() => setExpanded(false)} className="sp-btn" style={{ background: "transparent", border: "none", cursor: "pointer",
                  fontFamily: C.sans, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: C.tierra, fontWeight: 500 }}>
                  {t.alertCollapse}
                </button>
              )}
              <button onClick={() => setMuted(true)} className="sp-btn" style={{ background: "transparent", border: "none", cursor: "pointer",
                fontFamily: C.sans, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: C.taupe, fontWeight: 500 }}>
                {t.alertMute}
              </button>
            </div>
          )}
        </div>
    </div>
  );
}

/* ============================================================
   INCIDENCIAS — problemas por resolver + errores frecuentes
   ============================================================ */
const INC_ERR_KEY = { "codigo-incompleto": "errCodigoIncompleto", "caracter-confundido": "errCaracterConfundido",
  "orden-invertido": "errOrdenInvertido", "codigo-distinto": "errCodigoDistinto",
  "reserva-no-sincronizada": "errReservaNoSincronizada", otro: "errOtro" };

function IncidentLinkPicker({ t, inc, roster, onDone }) {
  const [q, setQ] = useStateAd("");
  const [busy, setBusy] = useStateAd(false);
  const list = (roster || []).filter((r) => {
    if (!q.trim()) return false;
    const s = `${r.code} ${r.guestFirstName || ""} ${r.guestLastName || ""} ${r.propertyName || ""} ${r.apartment || ""}`.toLowerCase();
    return s.indexOf(q.trim().toLowerCase()) >= 0;
  }).slice(0, 6);
  const link = (r) => { setBusy(true); Backend.resolveIncident({ id: inc.id, action: "link", linkedCode: r.code }).then(() => onDone()).catch(() => onDone()); };
  return (
    <div style={{ marginTop: 12, padding: 14, background: C.alabaster, border: `1px solid ${C.grisCalido}`, borderRadius: 12 }}>
      <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.04em", lineHeight: 1.7, marginBottom: 10 }}>{t.segIncLinkHint}</div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.segIncSearch}
        style={{ width: "100%", boxSizing: "border-box", background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 10,
          padding: "10px 12px", fontFamily: C.sans, fontSize: 12, letterSpacing: "0.04em", color: C.negro, outline: "none" }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
        {list.map((r) => (
          <button key={r.code} onClick={() => link(r)} disabled={busy} className="sp-row"
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: C.white,
              border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "9px 12px", cursor: "pointer", textAlign: "left" }}>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: C.sans, fontSize: 12, color: C.negro, letterSpacing: "0.05em", fontWeight: 500 }}>{r.code}</span>
              <span style={{ display: "block", fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.04em", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {[r.guestFirstName, r.guestLastName].filter(Boolean).join(" ")} · {r.propertyName}{r.apartment ? ` · ${r.apartment}` : ""}
              </span>
            </span>
            <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.peach, letterSpacing: "0.05em", flexShrink: 0 }}>{t.segIncLinkCta}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function IncidentsBlock({ t, roster, sectionTitle, sectionNote, onCount }) {
  const [data, setData] = useStateAd(null);
  const [openId, setOpenId] = useStateAd("");
  const reload = () => Backend.listIncidents().then((d) => { setData(d); if (onCount) onCount((d.pending || []).length); }).catch(() => {});
  useEffectAd(() => { reload(); }, []);
  if (!data) return null;
  const pending = data.pending || [], frequent = data.frequent || [];
  const fmt = (ms) => { const d = new Date(ms); return isNaN(d) ? "" : d.toLocaleString(); };
  const groups = {};
  frequent.forEach((f) => { const k = f.errorType || "otro"; (groups[k] = groups[k] || []).push(f); });
  return (
    <>
      <div style={{ marginTop: 30 }}>
        <h3 style={{ fontFamily: C.serif, fontSize: 19, color: C.negro, margin: "0 0 5px" }}>{t.segIncTitle}</h3>
        <p style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, letterSpacing: "0.04em", lineHeight: 1.75, margin: "0 0 14px", maxWidth: 620, textWrap: "pretty" }}>{t.segIncNote}</p>
        {!pending.length ? (
          <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.taupe, letterSpacing: "0.04em" }}>{t.segIncEmpty}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {pending.map((inc) => (
              <div key={inc.id} style={{ background: C.white, border: "1px solid rgba(233,130,106,.38)", borderRadius: 16, padding: "15px 17px", boxShadow: "0 4px 16px rgba(62,63,63,.05)" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.22em", textTransform: "uppercase", color: C.taupe, fontWeight: 500 }}>{inc.stage === "documento" ? t.segIncDoc : inc.stage === "recepcion" ? t.segIncRecep : inc.stage === "registro" ? t.segIncReg : t.segIncCode}</div>
                    <div style={{ fontFamily: C.sans, fontSize: 16, letterSpacing: "0.14em", color: C.negro, fontWeight: 500, marginTop: 3 }}>{inc.code}</div>
                    <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.04em", marginTop: 4 }}>{fmt(inc.at)}{inc.stage === "documento" ? " · " + (t.segIncMotivo[String(inc.note || "").split(" · ")[0]] || t.segIncMotivo.invalid) : ""}</div>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {inc.stage !== "documento" && inc.stage !== "recepcion" && inc.stage !== "registro" && <button onClick={() => setOpenId(openId === inc.id ? "" : inc.id)} className="sp-btn"
                      style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 999, padding: "8px 15px",
                        fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer", fontWeight: 500 }}>
                      {t.segIncLink}
                    </button>}
                    <button onClick={() => Backend.resolveIncident({ id: inc.id, action: "dismiss" }).then(reload).catch(reload)} className="sp-btn"
                      style={{ background: "transparent", color: C.tierra, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "8px 15px",
                        fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer" }}>
                      {t.segIncDismiss}
                    </button>
                  </div>
                </div>
                {openId === inc.id && <IncidentLinkPicker t={t} inc={inc} roster={roster} onDone={() => { setOpenId(""); reload(); }} />}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ marginTop: 30 }}>
        <h3 style={{ fontFamily: C.serif, fontSize: 19, color: C.negro, margin: "0 0 5px" }}>{t.segFreqTitle}</h3>
        <p style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, letterSpacing: "0.04em", lineHeight: 1.75, margin: "0 0 14px", maxWidth: 620, textWrap: "pretty" }}>{t.segFreqNote}</p>
        {!frequent.length ? (
          <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.taupe, letterSpacing: "0.04em" }}>{t.segFreqEmpty}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {Object.keys(groups).map((k) => (
              <div key={k} style={{ background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "14px 17px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                  <span style={{ fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.05em", color: C.negro, fontWeight: 600 }}>{t[INC_ERR_KEY[k] || "errOtro"] || k}</span>
                  <span style={{ fontFamily: C.sans, fontSize: 11.5, color: C.peach, fontWeight: 600 }}>{groups[k].length}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 10 }}>
                  {groups[k].map((f) => (
                    <div key={f.id} style={{ display: "flex", gap: 10, flexWrap: "wrap", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.04em", color: C.tierra }}>
                      <span>{t.segFreqTyped}: <b style={{ color: C.negro, fontWeight: 500 }}>{f.code}</b></span>
                      <span style={{ color: C.warmGrey || C.grisCalido }}>→</span>
                      <span>{t.segFreqReal}: <b style={{ color: C.negro, fontWeight: 500 }}>{f.linkedCode}</b></span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/* Valor copiable de un toque (mismo gesto que el código en Registros).
   Al copiar va SOLO el valor — sin etiqueta y sin símbolo de moneda. */
function CopyVal({ t, label, value, copyValue, wide }) {
  const es = t.code === "es";
  const [copied, setCopied] = useStateAd(false);
  if (value === null || value === undefined || value === "") return null;
  const raw = String(copyValue != null ? copyValue : value);
  const copy = () => { try { navigator.clipboard.writeText(raw); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch (e) {} };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0, flex: wide ? "1 1 100%" : "0 1 auto" }}>
      {label && <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 8.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 700 }}>{label}</span>}
      <span style={{ fontFamily: C.sans, fontSize: 12.5, color: C.negro, letterSpacing: "0.03em", fontWeight: 500, minWidth: 0, overflowWrap: "anywhere" }}>{String(value)}</span>
      <button onClick={copy} title={es ? "Copiar" : "Copy"} className="sp-btn"
        style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", width: 22, height: 22, borderRadius: 7,
          border: `1px solid ${C.grisCalido}`, background: copied ? "rgba(31,138,91,.12)" : C.white, cursor: "pointer", padding: 0 }}>
        <Icon name={copied ? "check" : "copy"} size={12} color={copied ? "#1F8A5B" : C.tierra} />
      </button>
    </span>
  );
}

function SeguimientoScreen({ t, roster, initialReqs, initialGacc, initialStrm }) {
  const store = typeof loadStore === "function" ? loadStore() : {};
  const es = t.code === "es";
  const [, force] = useStateAd(0);
  const [busyKey, setBusyKey] = useStateAd("");
  const connected = !!(Backend.isConnected && Backend.isConnected());
  // marca local (fallback sin conexión): decision por solicitud
  const reqKey = (r) => `${r.type}|${r.code}|${r.at || ""}`;
  const [marksV, setMarksV] = useStateAd(0);
  const marks = (loadStore().reqMarks) || {};
  const setMark = (r, patch) => {
    const s = loadStore();
    const m = { ...(s.reqMarks || {}) };
    m[reqKey(r)] = { ...(m[reqKey(r)] || {}), ...patch };
    saveStore({ ...s, reqMarks: m });
    setMarksV((n) => n + 1);
  };
  // solicitudes: del backend (cualquier dispositivo) o de localStorage si no hay conexión
  const [reqs, setReqs] = useStateAd(initialReqs || (Backend.cachedList && Backend.cachedList("reqs")) || null);
  const reload = () => {
    if (connected && Backend.listRequests) {
      Backend.listRequests().then((list) => { if (list) setReqs(list); }).catch(() => {});
    } else {
      setReqs((loadStore().hostRequests || []).map((r) => ({ ...r, decision: null })));
    }
  };
  useEffectAd(() => { if (!connected) reload(); }, [connected]);
  // decisión efectiva: la del backend, o la marca local como respaldo
  const decisionOf = (r) => r.decision || (marks[reqKey(r)] && marks[reqKey(r)].decision) || null;
  // aprobar / rechazar → registra y avisa al huésped por correo
  const resolveReq = (r, decision) => {
    setBusyKey(reqKey(r) + "|" + decision);
    const payload = { code: r.code, kind: r.type, apartment: r.apartment, decision };
    if (connected && Backend.hostRequestResolve) {
      Backend.hostRequestResolve(payload).catch(() => {}).then(() => { setBusyKey(""); reload(); });
    } else {
      setMark(r, { decision }); setBusyKey("");
    }
  };
  // borrar → quita la solicitud de la lista (sin avisar al huésped)
  const deleteReq = (r) => {
    if (typeof window !== "undefined" && window.confirm && !window.confirm(t.segDeleteConfirm)) return;
    if (connected && Backend.hostRequestResolve) {
      Backend.hostRequestResolve({ code: r.code, kind: r.type, apartment: r.apartment, decision: "deleted" }).catch(() => {}).then(() => reload());
    } else {
      const s = loadStore();
      const list = (s.hostRequests || []).filter((x) => reqKey(x) !== reqKey(r));
      const m = { ...(s.reqMarks || {}) }; delete m[reqKey(r)];
      saveStore({ ...s, hostRequests: list, reqMarks: m });
    }
    setReqs((prev) => (prev || []).filter((x) => reqKey(x) !== reqKey(r)));
  };
  // documento más viejo + retención (control de almacenamiento)
  const [stor, setStor] = useStateAd(null);
  const [storBusy, setStorBusy] = useStateAd(false);
  const refreshStor = () => {
    if (!(Backend.isConnected && Backend.isConnected() && Backend.storageStats)) return;
    setStorBusy(true);
    Backend.storageStats({ fresh: true }).then((s) => { if (s && s.ok) setStor(s); }).catch(() => {}).then(() => setStorBusy(false));
  };
  // solicitudes de nuevos invitados (pestaña Invitados) y fotos de QR de streaming
  const [gacc, setGacc] = useStateAd(initialGacc || (Backend.cachedList && Backend.cachedList("gacc")) || null);
  const [strm, setStrm] = useStateAd(initialStrm || (Backend.cachedList && Backend.cachedList("strm")) || null);
  const [gaBusy, setGaBusy] = useStateAd("");
  const reloadGacc = () => { if (Backend.listGuestAccess) Backend.listGuestAccess().then((l) => { if (l) setGacc(l); }).catch(() => {}); };
  const reloadStrm = () => { if (Backend.listStreaming) Backend.listStreaming().then((l) => { if (l) setStrm(l); }).catch(() => {}); };
  // facturas: de la hoja (mismo origen que el contador de alertas), no de localStorage
  const [invoices, setInvoices] = useStateAd(() => (Backend.cachedList && Backend.cachedList("invoices")) || null);
  const reloadInvoices = () => Backend.listInvoices().then((l) => setInvoices(l || [])).catch(() => setInvoices([]));
  // UNA sola llamada para toda la pestaña: antes eran cinco encadenadas
  // (solicitudes, invitados, streaming, facturas, almacenamiento) y cada una
  // es un viaje completo a Apps Script.
  const [loadingAll, setLoadingAll] = useStateAd(true);
  useEffectAd(() => {
    let alive = true;
    const fallback = () => { reload(); reloadGacc(); reloadStrm(); reloadInvoices(); };
    if (connected && Backend.seguimientoAll) {
      Backend.seguimientoAll().then((j) => {
        if (!alive) return;
        setLoadingAll(false);
        if (!j) { fallback(); return; }
        setReqs(j.requests || []); setGacc(j.gacc || []); setStrm(j.streaming || []);
        setInvoices(j.invoices || []);
        if (j.storage && j.storage.ok) setStor(j.storage);
      }).catch(() => { if (alive) { setLoadingAll(false); fallback(); } });
    } else { setLoadingAll(false); fallback(); }
    return () => { alive = false; };
  }, [connected]);
  // fecha de check-in / checkout por código (para mostrar y para caducar solicitudes)
  const infoOf = (code) => (roster || []).find((x) => normCode(x.code) === normCode(code)) || {};
  const todayISO = new Date().toLocaleDateString("en-CA");
  // caducidad: early / maletas / noche extra vencen pasado el check-in;
  // salida tardía vence pasado el checkout. Se ocultan aunque no tengan respuesta.
  const isExpired = (r) => {
    const i = infoOf(r.code); const ci = i.checkin, co = i.checkout;
    if (["early", "luggage", "day"].indexOf(r.type) >= 0) return !!(ci && todayISO > ci);
    return !!(co && todayISO > co);
  };
  // el resto de seguimiento (invitados, streaming) caduca el día después del checkout
  const expiredByCheckout = (code, resolved) => {
    if (resolved) return false;
    const co = infoOf(code).checkout;
    return !!(co && todayISO > co);
  };
  const hostReqs = reqs || [];
  const dayReqs = hostReqs.filter((r) => (r.type === "late" || r.type === "day") && !isExpired(r));
  const earlyReqs = hostReqs.filter((r) => (r.type === "early" || r.type === "luggage") && !isExpired(r));
  const suggestions = store.suggestions || [];

  const checkbox = (r, label) => {
    const done = !!(marks[reqKey(r)] && marks[reqKey(r)].done);
    return (
      <button onClick={() => setMark(r, { done: !done })} className="sp-btn" style={{ display: "inline-flex", alignItems: "center", gap: 8,
        background: done ? "rgba(31,138,91,.1)" : C.white, border: `1px solid ${done ? "rgba(31,138,91,.4)" : C.grisCalido}`, borderRadius: 999,
        padding: "6px 12px", cursor: "pointer", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.04em", color: done ? "#177A4F" : C.tierra, fontWeight: 500 }}>
        <span style={{ width: 15, height: 15, borderRadius: 4, border: `1.5px solid ${done ? "#1F8A5B" : C.taupe}`, background: done ? "#1F8A5B" : "transparent", display: "grid", placeItems: "center" }}>
          {done && <Icon name="check" size={10} color={C.white} />}
        </span>
        {done ? (es ? "Gestionado" : "Handled") : label}
      </button>
    );
  };
  // aprobar · rechazar · borrar — con aviso al huésped al resolver
  const trashBtn = (r) => (
    <button onClick={() => deleteReq(r)} className="sp-btn" title={t.segDelete}
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 10,
        background: C.white, border: `1px solid ${C.grisCalido}`, color: C.tierra, cursor: "pointer" }}>
      <Icon name="trash" size={15} color={C.tierra} />
    </button>
  );
  const resolveBtns = (r) => {
    const decision = decisionOf(r);
    const busy = busyKey.indexOf(reqKey(r) + "|") === 0;
    if (decision === "approved" || decision === "rejected") {
      const ap = decision === "approved";
      return (
        <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 7, borderRadius: 999, padding: "7px 14px", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", fontWeight: 600,
            background: ap ? "rgba(31,138,91,.1)" : "rgba(233,130,106,.12)", border: `1px solid ${ap ? "rgba(31,138,91,.4)" : "rgba(233,130,106,.45)"}`, color: ap ? "#177A4F" : C.peach }}>
            <Icon name={ap ? "check" : "x"} size={13} color={ap ? "#1F8A5B" : C.peach} /> {ap ? t.segApproved : t.segRejected}
          </span>
          {trashBtn(r)}
        </div>
      );
    }
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button onClick={() => resolveReq(r, "approved")} disabled={busy} className="sp-btn"
          style={{ display: "inline-flex", alignItems: "center", gap: 7, background: C.negro, color: C.alabaster, border: "none", borderRadius: 999,
            padding: "7px 15px", cursor: busy ? "wait" : "pointer", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", fontWeight: 500, opacity: busy ? 0.6 : 1 }}>
          <Icon name="check" size={13} color={C.alabaster} /> {t.segApprove}
        </button>
        <button onClick={() => resolveReq(r, "rejected")} disabled={busy} className="sp-btn"
          style={{ display: "inline-flex", alignItems: "center", gap: 7, background: C.white, color: C.peach, border: `1px solid rgba(233,130,106,.5)`, borderRadius: 999,
            padding: "7px 15px", cursor: busy ? "wait" : "pointer", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", fontWeight: 500, opacity: busy ? 0.6 : 1 }}>
          <Icon name="x" size={13} color={C.peach} /> {t.segReject}
        </button>
        {trashBtn(r)}
      </div>
    );
  };

  const card = (children, key) => <div key={key} style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 14, padding: "14px 16px" }}>{children}</div>;
  const sectionHead = (icon, title, count) => (
    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 12px" }}>
      <Icon name={icon} size={17} color={C.peach} />
      <span style={{ fontFamily: C.serif, fontSize: 20, color: C.negro }}>{title}</span>
      <span style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, background: C.beige, borderRadius: 999, padding: "2px 9px", fontWeight: 600 }}>{count}</span>
    </div>
  );
  // mientras llega la llamada de la pestaña, la forma de una tarjeta; «sin solicitudes» solo cuando ya lo sabemos
  const empty = () => (connected && loadingAll)
    ? <div className="sa-esq" aria-label={es ? "Cargando" : "Loading"}><i className="c" /></div>
    : <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: 0, letterSpacing: "0.02em" }}>{t.segEmpty}</p>;
  const reqLabel = { early: t.segReqEarly, late: t.segReqLate, day: t.segReqDay, luggage: t.segReqLuggage };

  const fmtDate = (iso) => { try { return new Date(iso).toLocaleDateString(es ? "es-GT" : "en-US", { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return "—"; } };
  const fmtBytes = (n) => { n = Number(n) || 0; if (n < 1024) return n + " B"; if (n < 1048576) return (n / 1024).toFixed(0) + " KB"; if (n < 1073741824) return (n / 1048576).toFixed(1) + " MB"; return (n / 1073741824).toFixed(2) + " GB"; };
  // etiquetas claras por tipo de solicitud, con color propio
  const TYPE_META = {
    early: { es: "Early check-in", en: "Early check-in", c: "#AF490E" },
    luggage: { es: "Dejar maletas", en: "Luggage drop-off", c: "#3B6691" },
    day: { es: "Noche adicional", en: "Extra night", c: "#866537" },
    late: { es: "Salida tardía", en: "Late check-out", c: "#6D3B91" },
  };
  const typeChip = (type) => {
    const m = TYPE_META[type] || { es: type, en: type, c: C.tierra };
    return <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: C.sans, fontSize: 10, letterSpacing: "0.06em", fontWeight: 700, textTransform: "uppercase", color: m.c, background: m.c + "18", border: `1px solid ${m.c}55`, borderRadius: 999, padding: "3px 10px" }}>{es ? m.es : m.en}</span>;
  };
  const reqMeta = (r) => {
    const ci = infoOf(r.code).checkin;
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 5, flexWrap: "wrap" }}>
        {typeChip(r.type)}
        <span style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra }}>{r.code}{ci ? ` · Check-in ${fmtDate(ci)}` : ""}</span>
      </div>
    );
  };
  const storStat = (label, value, accent) => (
    <div>
      <div style={{ fontFamily: C.sans, fontSize: 8.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, marginBottom: 6 }}>{label}</div>
      <div style={{ fontFamily: C.sans, fontSize: 17, color: accent ? C.peach : C.negro, fontWeight: 500, letterSpacing: "0.01em" }}>{value}</div>
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
      {connected && loadingAll && (reqs || gacc || strm || invoices) && (
        <div role="status" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: C.sans, fontSize: 11, color: C.tierra, letterSpacing: "0.04em" }}>
          <Spinner color={C.taupe} /> {es ? "Actualizando…" : "Updating…"}
        </div>
      )}
      {(stor || (connected && loadingAll)) && (
        <section>
          <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "0 0 12px", flexWrap: "wrap" }}>
            <Icon name="lock" size={17} color={C.peach} />
            <span style={{ fontFamily: C.serif, fontSize: 20, color: C.negro }}>{t.storTitle}</span>
            {stor && (
              <button onClick={refreshStor} disabled={storBusy} className="sp-btn"
                style={{ marginLeft: "auto", background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 999,
                  padding: "6px 12px", fontFamily: C.sans, fontSize: 10, letterSpacing: "0.06em", textTransform: "uppercase",
                  cursor: storBusy ? "wait" : "pointer", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 7, opacity: storBusy ? 0.6 : 1 }}>
                {storBusy ? <Spinner color={C.taupe} /> : <Icon name="refresh" size={13} color={C.tierra} />}
                {es ? "Actualizar" : "Refresh"}
              </button>
            )}
          </div>
          {!stor ? (
            <div className="sa-esq" aria-label={t.reading}><i className="c" /></div>
          ) : stor.stored > 0 ? (
            <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 14, padding: "18px 20px",
              display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 18 }}>
              {storStat(t.storOldest, stor.oldest ? fmtDate(stor.oldest) : "—")}
              {storStat(t.storAge, stor.oldestAgeDays != null ? `${stor.oldestAgeDays} ${t.storDays}` : "—", true)}
              {storStat(t.storStored, String(stor.stored))}
              {storStat(es ? "Memoria" : "Storage", stor.bytes != null ? (stor.bytesPartial ? "≈ " : "") + fmtBytes(stor.bytes) : "—", true)}
              {storStat(t.storNextPurge, stor.nextPurge ? fmtDate(stor.nextPurge) : "—")}
              {storStat(t.storRetention, `${stor.retentionMonths} ${t.storMonths}`)}
            </div>
          ) : (
            <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: 0, letterSpacing: "0.02em" }}>{t.storNone}</p>
          )}
        </section>
      )}
      <section>
        {sectionHead("factura", t.segInvoices, (invoices || []).filter(invoicePendiente).length)}
        {(invoices || []).length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(invoices || []).map((iv, i) => {
              const deadline = iv.deadline ? new Date(iv.deadline) : new Date((iv.at || Date.now()) + 5 * 86400000);
              const auto = invoiceAuto(iv, es);
              const n2 = (v) => Number(v).toFixed(2);
              const money = (v) => Number(v).toLocaleString(es ? "es-GT" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
              return card(
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontFamily: C.serif, fontSize: 16, color: C.negro }}>{iv.name || "—"}</div>
                      {iv.apartment && <div style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, marginTop: 2, letterSpacing: "0.02em" }}>{iv.apartment}</div>}
                    </div>
                    <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 10, color: C.peach, background: "rgba(233,130,106,.12)", borderRadius: 999, padding: "5px 11px", letterSpacing: "0.03em", fontWeight: 600 }}>
                      {t.segDeadline}: {deadline.toISOString().slice(0, 10)}
                    </span>
                  </div>

                  {auto && (
                    <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
                      <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 10, letterSpacing: "0.03em", fontWeight: 600, borderRadius: 999, padding: "5px 11px",
                        color: auto.bien ? "#1F8A5B" : C.negro, background: auto.bien ? "rgba(31,138,91,.10)" : C.beige }}>{auto.titulo}</span>
                      {auto.detalle && <span style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, letterSpacing: "0.02em", minWidth: 0 }}>{auto.detalle}</span>}
                    </div>
                  )}

                  {/* datos copiables de un toque */}
                  <div style={{ marginTop: 12, background: C.beige, borderRadius: 12, padding: "12px 14px", display: "flex", flexWrap: "wrap", gap: "10px 22px" }}>
                    <CopyVal t={t} label={es ? "Reserva" : "Code"} value={iv.code} />
                    <CopyVal t={t} label="NIT" value={iv.nit} />
                    {iv.amountGtq != null && <CopyVal t={t} label={es ? "Monto" : "Amount"} value={`Q ${money(iv.amountGtq)}`} copyValue={n2(iv.amountGtq)} />}
                    {iv.amountUsd != null && <CopyVal t={t} label="USD" value={`$ ${money(iv.amountUsd)}`} copyValue={n2(iv.amountUsd)} />}
                    {iv.comment && <CopyVal t={t} wide label={es ? "Descripción" : "Description"} value={iv.comment} />}
                    {iv.amountGtq != null && iv.fxRate && (
                      <span style={{ flex: "1 1 100%", fontFamily: C.sans, fontSize: 10, color: C.tierra, letterSpacing: "0.04em" }}>
                        {(es ? "Tipo de cambio " : "Exchange rate ")}{String(iv.fxRate)}{iv.fxSource ? ` · ${iv.fxSource}` : ""}{iv.fxDate ? ` · ${iv.fxDate}` : ""}
                      </span>
                    )}
                    {iv.amountGtq == null && (
                      <span style={{ flex: "1 1 100%", fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.02em" }}>
                        {es ? "Monto no disponible para esta reserva — se toma del pago registrado en Hospitable." : "No amount available for this reservation."}
                      </span>
                    )}
                  </div>
                  <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <InvoiceNotifyButton t={t} iv={iv} onDone={reloadInvoices} />
                    <InvoiceApproveButton t={t} iv={iv} auto={auto} onDone={reloadInvoices} />
                    {iv.id && !(auto && auto.ocupada) && (
                      <button onClick={() => Backend.resolveInvoice({ id: iv.id, action: "done" }).then(reloadInvoices).catch(reloadInvoices)} className="sp-btn"
                        style={{ background: "transparent", color: C.tierra, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "8px 14px",
                          fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer" }}>
                        {t.segInvoiceDone}
                      </button>
                    )}
                  </div>
                </div>, i
              );
            })}
          </div>
        ) : empty()}
      </section>

      <section>
        {sectionHead("clock", t.segDayReq, dayReqs.length)}
        {dayReqs.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {dayReqs.map((r, i) => card(
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div><div style={{ fontFamily: C.serif, fontSize: 16, color: C.negro }}>{r.apartment || r.code}</div>
                  {reqMeta(r)}</div>
                {resolveBtns(r)}
              </div>, i
            ))}
          </div>
        ) : empty()}
      </section>

      <section>
        {sectionHead("clock", t.segEarly, earlyReqs.length)}
        {earlyReqs.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {earlyReqs.map((r, i) => card(
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div><div style={{ fontFamily: C.serif, fontSize: 16, color: C.negro }}>{r.apartment || r.code}</div>
                  {reqMeta(r)}</div>
                {resolveBtns(r)}
              </div>, i
            ))}
          </div>
        ) : empty()}
      </section>

      <section>
        {sectionHead("visits", es ? "Nuevos invitados" : "Guest access requests", (gacc || []).filter((g) => !expiredByCheckout(g.code, g.status === "aprobado" || g.status === "rechazado")).length)}
        {(gacc || []).filter((g) => !expiredByCheckout(g.code, g.status === "aprobado" || g.status === "rechazado")).length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(gacc || []).filter((g) => !expiredByCheckout(g.code, g.status === "aprobado" || g.status === "rechazado")).map((g, i) => {
              const resolved = g.status === "aprobado" || g.status === "rechazado";
              const ap = g.status === "aprobado";
              const busy = gaBusy === g.id;
              const act = (decision) => {
                setGaBusy(g.id);
                Promise.resolve(Backend.resolveGuestAccess({ id: g.id, code: g.code, apartment: g.apartment, decision }))
                  .then(() => { setGaBusy(""); reloadGacc(); }).catch(() => setGaBusy(""));
              };
              return card(
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontFamily: C.serif, fontSize: 16, color: C.negro }}>{g.apartment || g.code}</div>
                      <div style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, marginTop: 2 }}>
                        {g.code} · {g.guests.length} {es ? (g.guests.length === 1 ? "invitado" : "invitados") : "guests"}
                        {g.needsApproval ? (es ? " · requiere aprobación" : " · needs approval") : (es ? " · autorizado automáticamente" : " · auto-approved")}
                      </div>
                    </div>
                    {resolved ? (
                      <span style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 7, borderRadius: 999, padding: "6px 13px", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", fontWeight: 600,
                        background: ap ? "rgba(31,138,91,.1)" : "rgba(233,130,106,.12)", border: `1px solid ${ap ? "rgba(31,138,91,.4)" : "rgba(233,130,106,.45)"}`, color: ap ? "#177A4F" : C.peach }}>
                        <Icon name={ap ? "check" : "x"} size={13} color={ap ? "#1F8A5B" : C.peach} /> {ap ? t.segApproved : t.segRejected}
                      </span>
                    ) : (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button onClick={() => act("approved")} disabled={busy} className="sp-btn"
                          style={{ display: "inline-flex", alignItems: "center", gap: 7, background: C.negro, color: C.alabaster, border: "none", borderRadius: 999,
                            padding: "7px 15px", cursor: busy ? "wait" : "pointer", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", fontWeight: 500, opacity: busy ? 0.6 : 1 }}>
                          <Icon name="check" size={13} color={C.alabaster} /> {t.segApprove}
                        </button>
                        <button onClick={() => act("rejected")} disabled={busy} className="sp-btn"
                          style={{ display: "inline-flex", alignItems: "center", gap: 7, background: C.white, color: C.peach, border: `1px solid rgba(233,130,106,.5)`, borderRadius: 999,
                            padding: "7px 15px", cursor: busy ? "wait" : "pointer", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", fontWeight: 500, opacity: busy ? 0.6 : 1 }}>
                          <Icon name="x" size={13} color={C.peach} /> {t.segReject}
                        </button>
                        <button onClick={() => act("deleted")} disabled={busy} className="sp-btn" title={t.segDelete}
                          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 10,
                            background: C.white, border: `1px solid ${C.grisCalido}`, cursor: busy ? "wait" : "pointer" }}>
                          <Icon name="trash" size={15} color={C.tierra} />
                        </button>
                      </div>
                    )}
                  </div>
                  <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 5 }}>
                    {g.guests.map((p, j) => (
                      <div key={j} style={{ fontFamily: C.sans, fontSize: 11.5, color: C.negro, letterSpacing: "0.01em" }}>
                        {p.name || "—"}<span style={{ color: C.tierra }}>{p.id ? " · " + p.id : ""}{p.date ? " · " + p.date : ""}{p.time ? " " + p.time : ""}</span>
                      </div>
                    ))}
                  </div>
                </div>, g.id || i
              );
            })}
          </div>
        ) : empty()}
      </section>

      <section>
        {sectionHead("tv", es ? "Códigos QR de streaming" : "Streaming QR codes", (strm || []).filter((s) => !expiredByCheckout(s.code, s.status === "resuelto")).length)}
        {(strm || []).filter((s) => !expiredByCheckout(s.code, s.status === "resuelto")).length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {(strm || []).filter((s) => !expiredByCheckout(s.code, s.status === "resuelto")).map((s, i) => card(
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                  {s.url && /^data:/.test(s.url) && <img src={s.url} alt="" style={{ width: 46, height: 46, objectFit: "cover", borderRadius: 10, border: `1px solid ${C.grisCalido}` }} />}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: C.serif, fontSize: 16, color: C.negro }}>{s.apartment || s.code}</div>
                    <div style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, marginTop: 2 }}>
                      {s.code}{s.at ? " · " + new Date(s.at).toLocaleDateString(es ? "es-GT" : "en-US", { day: "numeric", month: "short" }) : ""}
                      {s.status === "resuelto" ? (es ? " · resuelto" : " · done") : ""}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  {s.url && !/^data:/.test(s.url) && (
                    <a href={s.url} target="_blank" rel="noreferrer" className="sp-btn" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 7,
                      background: C.white, color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "8px 14px", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em" }}>
                      <Icon name="image" size={14} color={C.negro} /> {es ? "Ver foto" : "View photo"}
                    </a>
                  )}
                  {s.status !== "resuelto" && (
                    <button onClick={() => Backend.resolveStreaming({ id: s.id, action: "done" }).then(reloadStrm).catch(reloadStrm)} className="sp-btn"
                      style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 10, padding: "8px 14px", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer" }}>
                      {es ? "Marcar resuelto" : "Mark done"}
                    </button>
                  )}
                  <button onClick={() => Backend.resolveStreaming({ id: s.id, action: "delete" }).then(reloadStrm).catch(reloadStrm)} className="sp-btn" title={t.segDelete}
                    style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 34, height: 34, borderRadius: 10, background: C.white, border: `1px solid ${C.grisCalido}`, cursor: "pointer" }}>
                    <Icon name="trash" size={15} color={C.tierra} />
                  </button>
                </div>
              </div>, s.id || i
            ))}
          </div>
        ) : empty()}
      </section>

      <IncidentsBlock t={t} roster={roster} />

      <section>
        {sectionHead("review", t.segSuggestions, suggestions.length)}
        {suggestions.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {suggestions.map((s, i) => card(
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
                  <div style={{ fontFamily: C.serif, fontSize: 16, color: C.negro }}>{s.propertyName || s.apartment || s.code}</div>
                  <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 10, color: C.tierra }}>{new Date(s.at).toLocaleDateString("en-CA")}</span>
                </div>
                <p style={{ fontFamily: C.sans, fontSize: 12.5, color: C.tierra, lineHeight: 1.55, margin: "6px 0 0", letterSpacing: "0.01em" }}>{s.text}</p>
              </div>, i
            ))}
          </div>
        ) : empty()}
      </section>
    </div>
  );
}

/* ============================================================
   ACCESOS — el administrador principal crea/elimina otros admins
   ============================================================ */
function AdminAccessScreen({ t, onToast }) {
  const [list, setList] = useStateAd([]);
  useEffectAd(() => { Backend.listAdmins().then((l) => { if (Array.isArray(l)) setList(l.map((a) => ({ email: a.email || a }))); }); }, []);
  const emailRef = useRefAd(null), passRef = useRefAd(null);   // el campo con error se sacude (regla 4)
  const [email, setEmail] = useStateAd("");
  const [pass, setPass] = useStateAd("");
  const [err, setErr] = useStateAd("");
  const [busy, setBusy] = useStateAd(false);
  const es = t.code === "es";
  const [testTo, setTestTo] = useStateAd(ADMIN_CREDENTIALS.email || "");
  const [testMsg, setTestMsg] = useStateAd(null); // { ok, text }
  const [testBusy, setTestBusy] = useStateAd(false);
  const sendTest = () => {
    const e = (testTo || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { setTestMsg({ ok: false, text: es ? "Correo inválido." : "Invalid email." }); return; }
    if (!Backend.isConnected()) { setTestMsg({ ok: false, text: es ? "El backend no está conectado." : "Backend not connected." }); return; }
    setTestBusy(true); setTestMsg(null);
    Backend.sendTestEmail(e).then((r) => {
      setTestBusy(false);
      setTestMsg({ ok: true, text: (es ? "Correo de prueba enviado a " : "Test email sent to ") + (r.to || e) + "." });
    }).catch((error) => {
      setTestBusy(false);
      setTestMsg({ ok: false, text: (es ? "No se pudo enviar. " : "Could not send. ") + (error && error.message || error) });
    });
  };
  const [waTo, setWaTo] = useStateAd("");
  const [waMsg, setWaMsg] = useStateAd(null);
  const [waBusy, setWaBusy] = useStateAd(false);
  const [contacts, setContacts] = useStateAd(null);
  const [contactsBusy, setContactsBusy] = useStateAd(false);
  const [copied, setCopied] = useStateAd(false);
  const [sendLog, setSendLog] = useStateAd(null);
  const [logBusy, setLogBusy] = useStateAd(false);
  const [hideWhatsapp, setHideWhatsapp] = useStateAd(true);   // WhatsApp aún no implementado → oculto por defecto
  const [showFullLog, setShowFullLog] = useStateAd(false);
  const [elevenOpen, setElevenOpen] = useStateAd(false);     // números ElevenLabs minimizados
  const isWa = (ch) => String(ch || "").toLowerCase().indexOf("whatsapp") >= 0;
  const faultReport = useMemoAd(() => {
    const fails = (sendLog || []).filter((r) => r.status !== "OK" && !(hideWhatsapp && isWa(r.channel)));
    const byCh = {};
    fails.forEach((r) => { const ch = isWa(r.channel) ? "whatsapp" : "email"; (byCh[ch] = byCh[ch] || []).push(r); });
    return Object.keys(byCh).map((ch) => {
      const byProp = {};
      byCh[ch].forEach((r) => { const p = r.property || r.code || "—"; (byProp[p] = byProp[p] || []).push(r); });
      const props = Object.keys(byProp).map((p) => ({ name: p, count: byProp[p].length, last: byProp[p][0] })).sort((a, b) => b.count - a.count);
      return { ch, total: byCh[ch].length, props };
    }).sort((a, b) => b.total - a.total);
  }, [sendLog, hideWhatsapp]);
  const loadLog = () => {
    if (!Backend.isConnected() || !Backend.listSendLog) return;
    setLogBusy(true);
    Backend.listSendLog(80).then((l) => { setLogBusy(false); if (l) setSendLog(l); }).catch(() => setLogBusy(false));
  };
  useEffectAd(() => { loadLog(); }, []);
  const loadContacts = () => {
    if (!Backend.isConnected()) return;
    setContactsBusy(true);
    Backend.listContacts().then((r) => { setContactsBusy(false); if (r && r.ok) setContacts(r); }).catch(() => setContactsBusy(false));
  };
  useEffectAd(() => { loadContacts(); }, []);
  const copyNums = () => {
    const txt = (contacts && contacts.numbers || []).join(", ");
    try { navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch (e) {}
  };
  const sendWaTest = () => {
    if (!Backend.isConnected()) { setWaMsg({ ok: false, text: es ? "El backend no está conectado." : "Backend not connected." }); return; }
    setWaBusy(true); setWaMsg(null);
    Backend.sendTestWhatsApp((waTo || "").trim()).then((r) => {
      setWaBusy(false);
      setWaMsg({ ok: true, text: (es ? "WhatsApp de prueba enviado a " : "Test WhatsApp sent to ") + (r.to || "") + "." });
    }).catch((error) => {
      setWaBusy(false);
      setWaMsg({ ok: false, text: (es ? "No se pudo enviar. " : "Could not send. ") + (error && error.message || error) });
    });
  };
  // cross-device: load the admin list from the backend when connected
  useEffectAd(() => {
    if (Backend.isConnected()) Backend.listAdmins().then((rows) => { if (rows) setList(rows); });
  }, []);
  const add = () => {
    const e = (email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { setErr(t.accEmailErr); saSacudir(emailRef.current); return; }
    if ((pass || "").length < 6) { setErr(t.accPassErr); saSacudir(passRef.current); return; }
    if (e === ADMIN_CREDENTIALS.email || list.some((a) => a.email === e)) { setErr(t.accDup); saSacudir(emailRef.current); return; }
    setBusy(true);
    // solo en el servidor (con hash): el teléfono no guarda contraseñas
    Backend.saveAdmin(e, pass, ADMIN_CREDENTIALS.email).then(() => {
      setBusy(false);
      setList((l) => [...l.filter((a) => a.email !== e), { email: e }]);
      setEmail(""); setPass(""); setErr("");
      onToast(`${t.accAdded} · ${e}`);
    }).catch(() => { setBusy(false); setList((l) => [...l.filter((a) => a.email !== e), { email: e }]); setEmail(""); setPass(""); onToast(`${t.accAdded} · ${e}`); });
  };
  const remove = (e, fila) => {
    saQuitar(fila, () => setList((l) => l.filter((a) => a.email !== e)), 8);   // el hueco se cierra suave (regla 6)
    Backend.removeAdmin(e).catch(() => {});
    onToast(t.accRemoved);
  };
  const fieldStyle = { width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: 12, border: `1px solid ${C.grisCalido}`,
    background: C.alabaster, fontFamily: C.sans, fontSize: 13.5, color: C.negro, outline: "none", letterSpacing: "0.01em" };
  return (
    <div>
      <p style={{ fontFamily: C.sans, fontSize: 12.5, color: C.tierra, margin: "0 0 18px", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 520 }}>{t.accSub}</p>

      <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "18px 18px", marginBottom: 18 }}>
        <div style={{ fontFamily: C.serif, fontSize: 19, color: C.negro, marginBottom: 14 }}>{t.accNew}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input ref={emailRef} value={email} onChange={(e) => { setEmail(e.target.value); setErr(""); }} placeholder={t.accEmail} type="email" style={fieldStyle} />
          <input ref={passRef} value={pass} onChange={(e) => { setPass(e.target.value); setErr(""); }} placeholder={t.accPass} type="text" style={fieldStyle} />
          {err && <span style={{ fontFamily: C.sans, fontSize: 11.5, color: C.peach, letterSpacing: "0.02em" }}>{err}</span>}
          <button onClick={add} className="sp-btn" style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 11, padding: "11px 18px",
            fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "flex-start" }}>
            <Icon name="user" size={14} color={C.alabaster} /> {t.accCreate}
          </button>
        </div>
      </div>

      <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, marginBottom: 10 }}>{t.accCurrent}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "13px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <div style={{ fontFamily: C.sans, fontSize: 13, color: C.negro, letterSpacing: "0.01em" }}>{ADMIN_CREDENTIALS.email}</div>
            <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, marginTop: 2, letterSpacing: "0.04em", textTransform: "uppercase" }}>{t.accPrimary}</div>
          </div>
        </div>
        {list.map((a) => (
          <div key={a.email} style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "13px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div style={{ fontFamily: C.sans, fontSize: 13, color: C.negro, letterSpacing: "0.01em" }}>{a.email}</div>
            <button onClick={(ev) => remove(a.email, ev.currentTarget.parentNode)} className="sp-btn" title={t.accRemove} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4 }}>
              <Icon name="x" size={16} color={C.tierra} />
            </button>
          </div>
        ))}
      </div>

      <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "18px 18px", marginTop: 22 }}>
        <div style={{ fontFamily: C.serif, fontSize: 19, color: C.negro, marginBottom: 4 }}>{es ? "Prueba de correo" : "Email test"}</div>
        <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "0 0 14px", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 460 }}>
          {es ? "Envía un mensaje de prueba para verificar que el sistema de correos está funcionando." : "Send a test message to verify that outgoing email is working."}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input value={testTo} onChange={(e) => { setTestTo(e.target.value); setTestMsg(null); }} placeholder={es ? "Correo de destino" : "Recipient email"} type="email" style={fieldStyle} />
          {testMsg && <span style={{ fontFamily: C.sans, fontSize: 11.5, color: testMsg.ok ? "#1F8A5B" : C.peach, letterSpacing: "0.02em", lineHeight: 1.5 }}>{testMsg.text}</span>}
          <button onClick={sendTest} disabled={testBusy} className="sp-btn" style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 11, padding: "11px 18px",
            fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", cursor: testBusy ? "default" : "pointer", opacity: testBusy ? 0.6 : 1, fontWeight: 500, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "flex-start" }}>
            <Icon name="review" size={14} color={C.alabaster} /> {testBusy ? (es ? "Enviando…" : "Sending…") : (es ? "Enviar correo de prueba" : "Send test email")}
          </button>
        </div>
      </div>

      <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "18px 18px", marginTop: 18 }}>
        <div style={{ fontFamily: C.serif, fontSize: 19, color: C.negro, marginBottom: 4 }}>{es ? "Prueba de WhatsApp" : "WhatsApp test"}</div>
        <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "0 0 14px", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 460 }}>
          {es ? "Envía el formulario de ejemplo (PDF) por WhatsApp a los números configurados. Puedes escribir uno o dos números (con código de país, sin +) para probar; si lo dejas vacío usa los de la configuración." : "Sends the example form (PDF) via WhatsApp to the configured numbers. Enter one or two numbers (country code, no +) to test, or leave blank to use the configured ones."}
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input value={waTo} onChange={(e) => { setWaTo(e.target.value); setWaMsg(null); }} placeholder={es ? "Ej: 50255555555, 50244444444" : "e.g. 50255555555, 50244444444"} type="text" style={fieldStyle} />
          {waMsg && <span style={{ fontFamily: C.sans, fontSize: 11.5, color: waMsg.ok ? "#1F8A5B" : C.peach, letterSpacing: "0.02em", lineHeight: 1.5 }}>{waMsg.text}</span>}
          <button onClick={sendWaTest} disabled={waBusy} className="sp-btn" style={{ background: C.negro, color: C.alabaster, border: "none", borderRadius: 11, padding: "11px 18px",
            fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", cursor: waBusy ? "default" : "pointer", opacity: waBusy ? 0.6 : 1, fontWeight: 500, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, alignSelf: "flex-start" }}>
            <Icon name="review" size={14} color={C.alabaster} /> {waBusy ? (es ? "Enviando…" : "Sending…") : (es ? "Enviar WhatsApp de prueba" : "Send test WhatsApp")}
          </button>
        </div>
      </div>

      {/* REGISTRO DE ENVÍOS — diagnóstico de correos y WhatsApp */}
      <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "18px 18px", marginTop: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 4 }}>
          <div style={{ fontFamily: C.serif, fontSize: 19, color: C.negro }}>{es ? "Reporte de fallos" : "Fault report"}</div>
          <button onClick={loadLog} disabled={logBusy} className="sp-btn" style={{ background: "transparent", color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 9, padding: "8px 14px",
            fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.04em", cursor: logBusy ? "default" : "pointer", opacity: logBusy ? 0.6 : 1, fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 7 }}>
            <Icon name="review" size={13} color={C.negro} /> {logBusy ? (es ? "Leyendo envíos…" : "Reading sends…") : (es ? "Actualizar" : "Refresh")}
          </button>
        </div>
        <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "0 0 12px", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 520 }}>
          {es ? "Qué propiedades están fallando y por qué medio. El registro completo está abajo si lo necesitas." : "Which properties are failing and on which channel. The full log is below if you need it."}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "0 0 14px" }}>
          <button onClick={() => setHideWhatsapp((v) => !v)} className="sp-btn" style={{ display: "inline-flex", alignItems: "center", gap: 8, background: hideWhatsapp ? C.beige : C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 999, padding: "6px 13px", cursor: "pointer", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.04em", color: C.negro, fontWeight: 500 }}>
            <span style={{ width: 15, height: 15, borderRadius: 4, border: `1.5px solid ${hideWhatsapp ? "#1F8A5B" : C.taupe}`, background: hideWhatsapp ? "#1F8A5B" : "transparent", display: "grid", placeItems: "center" }}>{hideWhatsapp && <Icon name="check" size={10} color={C.white} />}</span>
            {es ? "Ocultar WhatsApp (aún no implementado)" : "Hide WhatsApp (not yet live)"}
          </button>
        </div>
        {sendLog === null && logBusy ? (
          <div className="sa-esq" aria-label={es ? "Cargando fallos" : "Loading failures"}><i /><i className="corta" /><i className="c" /></div>
        ) : sendLog === null ? (
          <div style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, padding: "10px 0", letterSpacing: "0.02em" }}>{es ? "Conecta el backend para ver los fallos." : "Connect the backend to view failures."}</div>
        ) : faultReport.length === 0 ? (
          <div style={{ display: "flex", alignItems: "center", gap: 9, fontFamily: C.sans, fontSize: 12.5, color: "#177A4F", padding: "10px 0", letterSpacing: "0.02em" }}><Icon name="check" size={15} color="#1F8A5B" /> {es ? "Sin fallos de envío. Todo salió." : "No send failures. All clear."}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* GRÁFICO — propiedades con más fallos (barras horizontales) */}
            {(() => {
              const byProp = {};
              faultReport.forEach((g) => g.props.forEach((p) => {
                const k = p.name || "—";
                if (!byProp[k]) byProp[k] = { name: k, email: 0, whatsapp: 0, total: 0 };
                byProp[k][g.ch] = (byProp[k][g.ch] || 0) + p.count; byProp[k].total += p.count;
              }));
              const rows = Object.values(byProp).sort((a, b) => b.total - a.total).slice(0, 8);
              const max = Math.max(1, ...rows.map((r) => r.total));
              return (
                <div style={{ border: `1px solid ${C.grisCalido}`, borderRadius: 14, padding: "16px 18px" }}>
                  <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, marginBottom: 14 }}>{es ? "Propiedades con más fallos" : "Properties with most failures"}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                    {rows.map((r) => (
                      <div key={r.name} style={{ display: "grid", gridTemplateColumns: "minmax(90px,1.3fr) 3fr auto", alignItems: "center", gap: 12 }}>
                        <span style={{ fontFamily: C.sans, fontSize: 11.5, color: C.negro, letterSpacing: "0.01em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={r.name}>{r.name}</span>
                        <div style={{ display: "flex", height: 16, borderRadius: 999, overflow: "hidden", background: C.beige, width: (r.total / max * 100) + "%", minWidth: 3 }}>
                          {r.email > 0 && <div title={"Correo: " + r.email} style={{ width: (r.email / r.total * 100) + "%", background: C.peach }} />}
                          {r.whatsapp > 0 && <div title={"WhatsApp: " + r.whatsapp} style={{ width: (r.whatsapp / r.total * 100) + "%", background: "#3B6691" }} />}
                        </div>
                        <span style={{ fontFamily: C.sans, fontSize: 12, fontWeight: 700, color: C.peach, fontVariantNumeric: "tabular-nums", minWidth: 18, textAlign: "right" }}>{r.total}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: "flex", gap: 16, marginTop: 14, flexWrap: "wrap" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: C.sans, fontSize: 10, letterSpacing: "0.06em", color: C.tierra }}><span style={{ width: 9, height: 9, borderRadius: 2, background: C.peach }} /> {es ? "Correo" : "Email"}</span>
                    {!hideWhatsapp && <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontFamily: C.sans, fontSize: 10, letterSpacing: "0.06em", color: C.tierra }}><span style={{ width: 9, height: 9, borderRadius: 2, background: "#3B6691" }} /> WhatsApp</span>}
                  </div>
                </div>
              );
            })()}
            {faultReport.map((g) => (
              <div key={g.ch} style={{ border: `1px solid ${C.grisCalido}`, borderRadius: 13, overflow: "hidden" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "11px 14px", background: C.beige }}>
                  <span style={{ fontFamily: C.sans, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700, color: C.negro }}>{g.ch === "whatsapp" ? "WhatsApp" : (es ? "Correo" : "Email")}</span>
                  <span style={{ fontFamily: C.sans, fontSize: 11, color: C.peach, fontWeight: 600 }}>{g.total} {es ? (g.total === 1 ? "fallo" : "fallos") : (g.total === 1 ? "failure" : "failures")}</span>
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {g.props.map((p) => { let when = ""; try { when = new Date(p.last.at).toLocaleDateString(es ? "es-GT" : "en-US", { day: "numeric", month: "short" }); } catch (e) {}
                    return (
                    <div key={p.name} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, padding: "10px 14px", borderTop: `1px solid ${C.beige}` }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontFamily: C.sans, fontSize: 12.5, color: C.negro, letterSpacing: "0.01em" }}>{p.name}</div>
                        {p.last && p.last.detail && <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.peach, lineHeight: 1.5, marginTop: 2, wordBreak: "break-word" }}>{p.last.detail}</div>}
                      </div>
                      <div style={{ flexShrink: 0, textAlign: "right" }}>
                        <span style={{ fontFamily: C.sans, fontSize: 12, color: C.peach, fontWeight: 700 }}>{p.count}</span>
                        {when && <div style={{ fontFamily: C.sans, fontSize: 9.5, color: C.tierra, marginTop: 2 }}>{when}</div>}
                      </div>
                    </div>);
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
        <button onClick={() => { if (!showFullLog) loadLog(); setShowFullLog((v) => !v); }} className="sp-btn" style={{ marginTop: 14, background: "transparent", color: C.negro, border: `1px solid ${C.grisCalido}`, borderRadius: 10, padding: "9px 15px", fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.05em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 7 }}>
          <Icon name={showFullLog ? "chevronUp" : "chevron"} size={14} color={C.negro} /> {showFullLog ? (es ? "Ocultar registro completo" : "Hide full log") : (es ? "Ver registro completo" : "View full log")}
        </button>
        {showFullLog && (<React.Fragment>
        {sendLog === null ? (
          <div style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, padding: "10px 0", letterSpacing: "0.02em" }}>{es ? "Conecta el backend para ver el registro." : "Connect the backend to view the log."}</div>
        ) : sendLog.length === 0 ? (
          <div style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, padding: "10px 0", letterSpacing: "0.02em" }}>{es ? "Aún no hay envíos registrados." : "No sends logged yet."}</div>
        ) : (
          <div style={{ border: `1px solid ${C.beige}`, borderRadius: 12, overflow: "hidden", maxHeight: 420, overflowY: "auto" }}>
            {sendLog.map((r, i) => {
              const ok = r.status === "OK";
              const chLabel = { "email": "Correo", "whatsapp": "WhatsApp", "email-huesped": "Correo huésped", "prueba-email": "Prueba correo", "prueba-whatsapp": "Prueba WhatsApp", "pdf": "PDF" }[r.channel] || r.channel;
              let when = r.at; try { when = new Date(r.at).toLocaleString(es ? "es-GT" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) {}
              return (
                <div key={i} style={{ borderTop: i === 0 ? "none" : `1px solid ${C.beige}`, padding: "11px 14px", display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span style={{ flexShrink: 0, marginTop: 3, width: 8, height: 8, borderRadius: "50%", background: ok ? "#1F8A5B" : C.peach }} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
                      <span style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700, color: ok ? "#177A4F" : C.peach }}>{chLabel}</span>
                      <span style={{ fontFamily: C.sans, fontSize: 12, color: C.negro, letterSpacing: "0.01em" }}>{r.property || r.code || "—"}</span>
                      <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.02em" }}>{r.to || ""}</span>
                    </div>
                    {!ok && r.detail && <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.peach, letterSpacing: "0.01em", lineHeight: 1.5, marginTop: 3, wordBreak: "break-word" }}>{r.detail}</div>}
                    {ok && r.detail && <div style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.01em", marginTop: 2 }}>{r.detail}</div>}
                  </div>
                  <span style={{ flexShrink: 0, fontFamily: C.sans, fontSize: 10, color: C.tierra, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>{when}</span>
                </div>
              );
            })}
          </div>
        )}
        </React.Fragment>)}
      </div>

      <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "16px 18px", marginTop: 18 }}>
        <button onClick={() => { if (!elevenOpen && !contacts) loadContacts(); setElevenOpen((v) => !v); }} className="sp-btn" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", background: "transparent", border: "none", cursor: "pointer", padding: 0, textAlign: "left" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
            <span style={{ fontFamily: C.serif, fontSize: 19, color: C.negro }}>{es ? "Números internos para ElevenLabs" : "Internal numbers for ElevenLabs"}</span>
            {contacts && (contacts.numbers || []).length > 0 && <span style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra }}>· {(contacts.numbers || []).length}</span>}
          </span>
          <Icon name={elevenOpen ? "chevronUp" : "chevron"} size={16} color={C.tierra} />
        </button>
        {elevenOpen && (<React.Fragment>
        <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "12px 0 14px", letterSpacing: "0.02em", lineHeight: 1.55, maxWidth: 480 }}>
          {es ? "Lista actual de WhatsApp de recepción (de todas las propiedades, sin el administrador). Cópiala y pégala en la regla de números internos del prompt del agente de ElevenLabs cada vez que agregues o cambies un número." : "Current list of reception WhatsApp numbers (all properties, admin excluded). Copy and paste it into the internal-numbers rule of the ElevenLabs agent prompt whenever a number changes."}
        </p>
        {contactsBusy && !contacts ? (
          <div className="sa-esq" aria-label={es ? "Cargando números" : "Loading numbers"}><i className="c" /></div>
        ) : contacts ? (<>
          <div style={{ background: C.beige, border: `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "13px 15px", fontFamily: C.sans, fontSize: 13, color: C.negro, letterSpacing: "0.02em", lineHeight: 1.7, wordBreak: "break-word" }}>
            {(contacts.numbers || []).length ? (contacts.numbers || []).join(", ") : (es ? "Sin números configurados." : "No numbers configured.")}
          </div>
          <button onClick={copyNums} className="sp-btn" style={{ marginTop: 12, background: C.negro, color: C.alabaster, border: "none", borderRadius: 11, padding: "10px 16px",
            fontFamily: C.sans, fontSize: 11, letterSpacing: "0.06em", cursor: "pointer", fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 8, alignSelf: "flex-start" }}>
            <Icon name="copy" size={14} color={C.alabaster} /> {copied ? (es ? "¡Copiado!" : "Copied!") : (es ? "Copiar lista" : "Copy list")}
          </button>
          {(contacts.properties || []).length > 0 && (<>
            <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, margin: "20px 0 10px" }}>{es ? "Contactos editados desde el panel" : "Contacts edited from the panel"}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(contacts.properties || []).map((p, i) => (
                <div key={i} style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 12, padding: "12px 15px" }}>
                  <div style={{ fontFamily: C.sans, fontSize: 13, color: C.negro, letterSpacing: "0.01em", marginBottom: 4 }}>{p.name}</div>
                  <div style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, letterSpacing: "0.02em", lineHeight: 1.6 }}>
                    {[...(p.whatsapps || []).map((w) => "WA " + w), ...(p.emails || [])].join("  ·  ") || "—"}
                  </div>
                </div>
              ))}
            </div>
          </>)}
        </>) : (
          <div style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra }}>{es ? "Conéctate al backend para ver la lista." : "Connect the backend to see the list."}</div>
        )}
        </React.Fragment>)}
      </div>
    </div>
  );
}

Object.assign(window, { AdminScreen, AdminLogin, HospitablePanel, ReservationSummary, WatermarkedDoc, StationsScreen, PropertyInfoScreen, SeguimientoScreen, AdminAccessScreen, loadPropInfo });
