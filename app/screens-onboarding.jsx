/* ============================================================
   SPACIO AM — onboarding screens
   Language · Code · Overview · Booker · Docs · Contact · Rules · Done
   Flow: quién reserva → documentos (primero) → contacto → normas
   ============================================================ */
const { useState: useStateO, useEffect: useEffectO, useRef: useRefO } = React;

/* ---------- LANGUAGE (brushstroke baked into photo — unchanged) ---------- */
function LangScreen({ onPick }) {
  return (
    <Screen maxW={460} flowTop={false} pad="0 0 48px">
      <div style={{ position: "absolute", top: -30, left: 0, right: 0, height: 320, opacity: 0.45, pointerEvents: "none" }}>
        <FlowLine variant={2} opacity={0.45} />
      </div>
      <div className="lang-arriba" style={{ position: "relative", zIndex: 2, padding: "44px 30px 0", textAlign: "center" }}>
        <div className="reveal" style={{ display: "flex", justifyContent: "center" }}>
          <LogoMain width={216} />
        </div>
        <p className="reveal lang-lema" style={{ animationDelay: ".08s", fontFamily: C.serif, fontStyle: "normal", fontWeight: 400,
          fontSize: 24, lineHeight: 1.34, color: C.negro, margin: "30px auto 0", maxWidth: 380, letterSpacing: "0", textWrap: "balance" }}>
          {T.es.slogan}
        </p>
      </div>

      <div className="reveal lang-tarjeta" style={{ animationDelay: ".16s", position: "relative", zIndex: 2, margin: "34px clamp(18px,5vw,26px) 0" }}>
        {/* En pantallas bajas (iPhone SE con la barra de Safari) la foto se encoge para que «English» se vea sin bajar:
            el huésped que no habla español no debe adivinar que hay otra opción abajo. Medidas en index.html (.lang-foto). */}
        <div className="sp-imgwrap lang-foto" style={{ position: "relative", borderRadius: "24px 24px 0 0",
          overflow: "hidden", boxShadow: "0 6px 22px rgba(62,63,63,.08)" }}>
          <Foto src={IMG.weave} className="sp-img" />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(62,63,63,.18), transparent 44%)" }} />
        </div>
        <div style={{ position: "relative", zIndex: 3, background: C.white, padding: "22px 24px 10px", borderRadius: "0 0 24px 24px",
          boxShadow: "0 18px 50px rgba(62,63,63,.1)" }}>
          <div style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.28em", textTransform: "uppercase",
            color: C.tierra, textAlign: "center", marginBottom: 16, fontWeight: 500 }}>
            {T.es.chooseLang} · {T.en.chooseLang}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
            {Object.values(T).map((lang) => (
              <button key={lang.code} className="sp-row" onClick={() => onPick(lang.code)}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%",
                  background: C.alabaster, border: `1px solid ${C.grisCalido}`, borderRadius: 14, padding: "16px 20px", cursor: "pointer" }}>
                <span style={{ fontFamily: C.sans, fontSize: 15, color: C.negro, letterSpacing: "0.02em" }}>{lang.label}</span>
                <Icon name="arrow" size={18} color={C.peach} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Screen>
  );
}

/* ---------- SEEK RESERVATION — pop-up autogestionable por el huésped ----------
   Si el código no está en la caché, en vez de un error seco el huésped ve una
   explicación y puede lanzar la búsqueda en vivo él mismo, con tiempo estimado.
   Dos niveles: rápida (hoy + 5 días, ~30 s) y ampliada (60 días, ~2 min). */
function SeekReservationSheet({ t, seek, code, onRun, onClose }) {
  const { stage, running, elapsed = 0, eta = 30, tried, timedOut, offline, tope, fails = 0 } = seek;
  // Escalar a "notificar al host" nunca debe quedar bloqueado: se ofrece cuando
  // ya no hay más niveles de búsqueda, cuando algo falló (timeout / sin red) o
  // tras dos intentos sin éxito.
  const canReport = !stage || timedOut || offline || tope || fails >= 2;
  const [report, setReport] = useStateO(""); // "" | sending | sent | failed
  // «Enviado» solo si el servidor lo tomó: con local: true el aviso quedó en este teléfono y nadie del equipo lo ve.
  // Se intenta dos veces y, si no sale, se le dice al huésped por dónde escribirnos.
  const notifyHost = async () => {
    setReport("sending");
    for (let i = 0; i < 2; i++) {
      if (i) await new Promise((r) => setTimeout(r, 1500));
      const r = await Backend.reportProblem({ code, stage: tried || stage || "deep" }).catch(() => null);
      if (r && r.ok && !r.local) { setReport("sent"); return; }
    }
    setReport("failed");
  };
  const pct = running ? Math.min(96, Math.round((elapsed / eta) * 100)) : 0;
  const left = Math.max(0, eta - elapsed);
  const heading = report === "sent" ? t.seekReportTitle : report === "failed" ? t.seekFailTitle
    : running ? t.seekRunningTitle : offline ? t.seekOfflineTitle : tope ? t.seekFullTitle : timedOut ? t.seekSlowTitle
    : stage === "deep" ? t.seekWiderTitle : stage === "quick" ? t.seekTitle : t.seekNoneTitle;
  const bodyCopy = report === "sent" ? t.seekReportBody : report === "failed" ? t.seekFailBody
    : running ? t.seekRunningBody : offline ? t.seekOfflineBody : tope ? t.seekFullBody : timedOut ? t.seekSlowBody
    : stage === "deep" ? t.seekWiderBody : stage === "quick" ? t.seekBody : t.seekNoneBody;
  return (
    <div onClick={() => !running && onClose()} style={{ position: "fixed", inset: 0, zIndex: 90, background: "rgba(62,63,63,.34)",
      backdropFilter: "blur(6px)", display: "grid", placeItems: "center", padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} className="reveal" style={{ width: "100%", maxWidth: 400, background: C.white,
        borderRadius: 24, border: `1px solid ${C.grisCalido}`, boxShadow: "0 28px 80px rgba(62,63,63,.14)", padding: "30px 26px 26px" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 18 }}>
          <span style={{ width: 44, height: 44, borderRadius: 13, background: "rgba(233,130,106,.12)", display: "grid", placeItems: "center" }}>
            <Icon name={report === "sent" ? "check" : report === "failed" ? "mail" : running ? "refresh" : "search"} size={19} color={C.peach} />
          </span>
        </div>
        <h2 style={{ fontFamily: C.serif, fontSize: 24, lineHeight: 1.22, color: C.negro, margin: "0 0 10px", textAlign: "center", textWrap: "balance" }}>{heading}</h2>
        <p aria-live="polite" style={{ fontFamily: C.sans, fontSize: 12.5, lineHeight: 1.75, color: C.tierra, margin: 0, textAlign: "center",
          letterSpacing: "0.02em", textWrap: "pretty" }}>{bodyCopy}</p>
        <div style={{ margin: "18px 0 0", padding: "12px 14px", background: C.alabaster, borderRadius: 12,
          border: `1px solid ${C.beige}`, textAlign: "center" }}>
          <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.24em", textTransform: "uppercase", color: C.taupe, fontWeight: 500 }}>{report === "sent" || report === "failed" ? t.seekReportRef : t.seekCodeLabel}</div>
          <div style={{ fontFamily: C.sans, fontSize: 17, letterSpacing: "0.16em", color: C.negro, fontWeight: 500, marginTop: 4 }}>{code}</div>
        </div>
        {report === "sent" ? (
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            <Btn full onClick={() => onRun("quick")}>
              <Icon name="refresh" size={16} color={C.alabaster} /> {t.seekTryAgainLater}
            </Btn>
            <button onClick={onClose} className="sp-row" style={{ background: "transparent", border: "none", padding: "10px 4px",
              fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.06em", color: C.tierra, cursor: "pointer" }}>
              {t.seekClose}
            </button>
          </div>
        ) : report === "failed" ? (
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            <Btn full onClick={notifyHost}>
              <Icon name="refresh" size={16} color={C.alabaster} /> {t.seekFailRetry}
            </Btn>
            <button onClick={onClose} className="sp-row" style={{ background: "transparent", border: "none", padding: "10px 4px", minHeight: 44,
              fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.06em", color: C.tierra, cursor: "pointer" }}>
              {t.seekClose}
            </button>
          </div>
        ) : running ? (
          <div style={{ marginTop: 20 }}>
            <div style={{ height: 3, borderRadius: 2, background: C.beige, overflow: "hidden" }}>
              <div style={{ height: "100%", width: pct + "%", background: C.peach, transition: "width .9s linear" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 9 }}>
              <span style={{ fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.06em", color: C.tierra }}>{t.seekElapsed} {elapsed}s</span>
              <span style={{ fontFamily: C.sans, fontSize: 10.5, letterSpacing: "0.06em", color: C.taupe }}>
                {left > 0 ? `${t.seekRemaining} ~${left}s` : t.seekAlmost}
              </span>
            </div>
            <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.taupe, textAlign: "center", marginTop: 14, letterSpacing: "0.04em", lineHeight: 1.7 }}>{t.seekDontClose}</p>
          </div>
        ) : (
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            {stage && (
              <>
                <Btn full onClick={() => onRun(stage)}>
                  <Icon name="refresh" size={16} color={C.alabaster} /> {timedOut || tope ? t.seekRetryCta : stage === "deep" ? t.seekWiderCta : t.seekCta}
                </Btn>
                {!tope && <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.taupe, textAlign: "center", margin: 0, letterSpacing: "0.06em" }}>
                  {t.seekEta} {stage === "deep" ? t.seekEtaWide : t.seekEtaQuick}
                </p>}
              </>
            )}
            {canReport && (
              <button onClick={notifyHost} disabled={report === "sending"} className="sp-btn"
                style={{ background: "transparent", border: `1px solid ${C.peach}`, borderRadius: 999, padding: "11px 18px",
                  fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.06em", color: C.peach, cursor: "pointer",
                  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: report === "sending" ? 0.5 : 1 }}>
                <Icon name="mail" size={15} color={C.peach} /> {report === "sending" ? t.seekReportSending : t.seekContact}
              </button>
            )}
            <button onClick={onClose} className="sp-row" style={{ background: "transparent", border: "none", padding: "10px 4px",
              fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.06em", color: C.tierra, cursor: "pointer" }}>
              {stage ? t.seekBackToCode : t.seekClose}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- RESERVATION CODE ---------- */
function CodeScreen({ t, linkErr, onClearLinkErr, onResolved, onAdmin, onSwitchLang }) {
  const [code, setCode] = useStateO("");
  const [err, setErr] = useStateO("");
  const [loading, setLoading] = useStateO(false);
  const [showLogin, setShowLogin] = useStateO(false);
  // Búsqueda escalonada autogestionable por el huésped:
  //   sync = ""      → solo caché, instantáneo
  //   sync = "quick" → hoy + 5 días (~30 s)
  //   sync = "deep"  → 60 días (~2 min)
  // Si la caché falla, la búsqueda rápida corre sola, sin pop-up ni botón (Juan, 8-dic-2026): el huésped solo ve
  // una espera un poco más larga, con su barra. El pop-up queda para cuando esa búsqueda no la encuentra o falla.
  const [seek, setSeek] = useStateO(null); // { stage, running, elapsed, eta, done } — el pop-up
  const [auto, setAuto] = useStateO(null); // { elapsed, eta } — la búsqueda automática, dentro de la tarjeta
  const codeRef = React.useRef(null);
  const vencida = () => { setErr(t.expired); saSacudir(codeRef.current); };   // el código se sacude con su texto (Movimiento con sentido, regla 4)
  // acceso permitido hasta 10 días después del checkout; luego, vencida. Vive aquí y no dentro de submit: runSeek
  // no la veía y, cuando la búsqueda en vivo SÍ encontraba la reserva, se caía y mostraba «Intentar de nuevo».
  const isExpired = (res) => {
    const co = res && res.checkout ? String(res.checkout).slice(0, 10) : "";
    if (!co) return false;
    const limit = new Date(co + "T12:00:00").getTime() + 10 * 86400000;
    return Date.now() > limit;
  };
  const entrar = (res) => { setSeek(null); setAuto(null); if (isExpired(res)) { vencida(); return; } onResolved(res); };
  // búsqueda en vivo con su reloj; inline = la automática (barra en la tarjeta), si no, desde el pop-up
  const runSeek = (stage, inline) => {
    const eta = stage === "quick" ? 30 : 120;
    const fails = (seek && seek.fails) || 0;
    if (inline) { setLoading(true); setAuto({ elapsed: 0, eta }); } else setSeek({ stage, running: true, elapsed: 0, eta, fails });
    const t0 = Date.now();
    const tick = setInterval(() => {
      const elapsed = Math.round((Date.now() - t0) / 1000);
      if (inline) setAuto((a) => (a ? { ...a, elapsed } : a));
      else setSeek((s) => (s && s.running ? { ...s, elapsed } : s));
    }, 1000);
    const fallo = (extra) => { clearInterval(tick); setLoading(false); setAuto(null);
      setSeek({ running: false, tried: stage, fails: fails + 1, ...extra }); };
    Backend.findReservation(code, stage).then(({ reservation: res, canSync, timedOut, offline, tope }) => {
      if (!res) { fallo({ stage: canSync || "", timedOut: timedOut, offline: offline, tope: tope }); return; }
      clearInterval(tick); setLoading(false);
      entrar(res);
    }).catch(() => fallo({ stage: stage, timedOut: true }));
  };
  const submit = (sync) => {
    setErr(""); if (onClearLinkErr) onClearLinkErr(); setLoading(true);
    // demo/local codes resolve instantly; otherwise ask the backend.
    const local = findReservation(code);
    if (local) { setTimeout(() => { setLoading(false); entrar(local); }, 500); return; }
    Backend.findReservation(code, sync).then(({ reservation: res, canSync, timedOut, offline, tope }) => {
      if (res) { setLoading(false); entrar(res); return; }
      // no está en la caché: la reserva suele ser reciente → la búsqueda rápida corre sola
      if (!sync && canSync === "quick" && !timedOut && !offline) { runSeek("quick", true); return; }
      setLoading(false);
      setSeek({ stage: canSync || "", running: false, timedOut: timedOut, offline: offline, tope: tope, fails: sync ? 1 : 0 });
    }).catch(() => { setLoading(false); setSeek({ stage: sync || "quick", running: false, timedOut: true, fails: 1 }); });
  };
  return (
    <Screen maxW={480}>
      {showLogin && <AdminLogin t={t} onClose={() => setShowLogin(false)} onSuccess={(email) => { setShowLogin(false); onAdmin(email); }} />}
      {seek && <SeekReservationSheet t={t} seek={seek} code={code} onRun={runSeek} onClose={() => setSeek(null)} />}
      <TopBar t={t} onSwitchLang={onSwitchLang} />
      <div className="reveal"><H sub={t.reservationSub}>{t.reservationTitle}</H></div>
      <div className="reveal" style={{ animationDelay: ".08s", background: C.white, borderRadius: 22, padding: 26,
        border: `1px solid ${C.grisCalido}`, boxShadow: "0 4px 16px rgba(62,63,63,.05)" }}>
        <input ref={codeRef} value={code} placeholder={t.reservationPh} readOnly={!!auto}
          onChange={(e) => { setCode(e.target.value.replace(/\s+/g, "").toUpperCase()); setErr(""); }}
          onKeyDown={(e) => e.key === "Enter" && submit("")}
          style={{ width: "100%", boxSizing: "border-box", textAlign: "center", padding: "18px 12px",
            fontFamily: C.sans, fontSize: 24, letterSpacing: "0.18em", color: C.negro, fontWeight: 500,
            border: `1px solid ${C.grisCalido}`, borderRadius: 14, background: C.alabaster, outline: "none" }} />
        {linkErr && !err && (
          <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginTop: 14, padding: "12px 14px",
            background: "rgba(233,130,106,.09)", border: "1px solid rgba(233,130,106,.32)", borderRadius: 12 }}>
            <span style={{ flexShrink: 0, marginTop: 1 }}><Icon name="lock" size={14} color={C.peach} /></span>
            <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.negro, margin: 0, letterSpacing: "0.02em", lineHeight: 1.65, textWrap: "pretty" }}>
              {linkErr === "expired" ? t.linkExpired : t.linkInvalid}
            </p>
          </div>
        )}
        {err && <p style={{ color: C.peach, fontFamily: C.sans, fontSize: 12, marginTop: 12, textAlign: "center", letterSpacing: "0.02em" }}>{err}</p>}
        <div style={{ marginTop: 18 }}>
          <Btn full onClick={() => submit("")} disabled={loading || normCode(code).length < 3}>
            {loading ? <><Spinner /> {auto ? t.seekRunningTitle : t.validating}</> : t.validate}
          </Btn>
        </div>
        {auto && (
          <div style={{ marginTop: 14 }} role="status" aria-live="polite">
            <div style={{ height: 3, borderRadius: 2, background: C.beige, overflow: "hidden" }}>
              <div style={{ height: "100%", width: Math.max(4, Math.min(96, Math.round((auto.elapsed / auto.eta) * 100))) + "%",
                background: C.peach, transition: "width .9s linear" }} />
            </div>
            <p style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, textAlign: "center", margin: "10px 0 0",
              letterSpacing: "0.02em", lineHeight: 1.6, textWrap: "pretty" }}>{t.seekAutoBody}</p>
          </div>
        )}
      </div>
      <div style={{ display: "flex", gap: 11, alignItems: "flex-start", marginTop: 22, padding: "0 4px" }}>
        <span style={{ flexShrink: 0, marginTop: 1 }}><Icon name="lock" size={14} color={C.taupe} /></span>
        <p style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, margin: 0, letterSpacing: "0.02em", lineHeight: 1.7, textWrap: "pretty" }}>{t.codeHelp}</p>
      </div>
      {/* acceso discreto de administración: al final de la pantalla, en su propio lugar (en la esquina tapaba «EN» en teléfonos) */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}>
        <button onClick={() => { const s = (function(){try{return localStorage.getItem("spacioam_admin_session")||""}catch(e){return ""}})(); if (s) onAdmin(s); else setShowLogin(true); }} title={t.adminLoginTitle} aria-label={t.adminLoginTitle}
          className="sp-link" style={{ width: 44, height: 44, borderRadius: 12, border: "none", background: "transparent",
            cursor: "pointer", display: "grid", placeItems: "center", opacity: 0.5, transition: "opacity .18s " + C.ease }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = 1)} onMouseLeave={(e) => (e.currentTarget.style.opacity = 0.5)}>
          <Icon name="lock" size={16} color={C.tierra} />
        </button>
      </div>
    </Screen>
  );
}

/* ---------- STAY OVERVIEW ---------- */
function OverviewScreen({ t, res, onStart, onExit, onSwitchLang }) {
  const nights = nightsBetween(res.checkin, res.checkout);
  const dia = (iso) => fechaDia(iso, t.code);   // «mié, 25 nov» / «Wed, Nov 25»
  const row = (label, value) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "13px 0",
      borderBottom: `1px solid ${C.beige}` }}>
      <span style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: C.tierra, fontWeight: 500 }}>{label}</span>
      <span style={{ fontFamily: C.serif, fontSize: 20, color: C.negro }}>{value}</span>
    </div>
  );
  return (
    <Screen maxW={500}>
      <TopBar t={t} onSwitchLang={onSwitchLang} onHome={onExit} />
      <div className="reveal"><H>{t.foundTitle}</H></div>
      <div className="reveal" style={{ animationDelay: ".08s", position: "relative", marginBottom: -1 }}>
        <WeaveHero img={resListingPhoto(res)} variant={3} height="clamp(220px,30vh,288px)" width={90}
          frontMask="radial-gradient(130% 92% at 78% 86%, #000 0 38%, transparent 60%)"
          overlay={<>
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(62,63,63,.58), transparent 52%)" }} />
            <div style={{ position: "absolute", left: 22, bottom: 18, zIndex: 5 }}>
              <div style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.24em", textTransform: "uppercase",
                color: "rgba(255,255,255,.82)", marginBottom: 5, fontWeight: 500 }}>{res.propertyName}</div>
              <div style={{ fontFamily: C.serif, fontSize: 28, color: C.white, lineHeight: 1 }}>{res.propertyShort}</div>
            </div>
          </>} />
      </div>
      <div className="reveal" style={{ animationDelay: ".14s", background: C.white, borderRadius: "0 0 24px 24px",
        padding: "10px 26px 26px", border: `1px solid ${C.grisCalido}`, borderTop: "none" }}>
        {row(t.checkin, dia(res.checkin))}
        {row(t.checkout, dia(res.checkout))}
        {row(t.nights, nights)}
        {row(t.capacity, `${t.upTo} ${cupoDe(res)}`)}
        <div style={{ marginTop: 22 }}><Btn full onClick={onStart}>{t.startForm} <Icon name="arrow" size={17} color={C.alabaster} /></Btn></div>
      </div>
    </Screen>
  );
}

/* ---------- AVISO DEL PASO ----------
   «Siguiente» ya no se apaga del todo: si falta algo, al tocarlo se dice qué falta. El aviso va dentro de la barra
   de abajo (siempre a la vista, también sobre el teclado) y se sacude con su texto (Movimiento con sentido, regla 4). */
function avisar(setErr, ref, msg) {
  setErr(msg);
  // solo la sacudida (sin el borde rojo de los campos: es un texto, no un campo)
  requestAnimationFrame(() => { const el = ref.current; if (!el) return; el.classList.remove("sa-sacude"); void el.offsetWidth;
    el.classList.add("sa-sacude"); setTimeout(() => el.classList.remove("sa-sacude"), 500); });
}
function PasoAviso({ err, errRef }) {
  if (!err) return null;
  return (
    <p ref={errRef} role="alert" style={{ flexBasis: "100%", margin: 0, color: C.peach, fontFamily: C.sans, fontSize: 12.5,
      lineHeight: 1.45, letterSpacing: "0.02em", textAlign: "center", textWrap: "pretty" }}>{err}</p>
  );
}

/* pideId: se retomó de este teléfono, que no guarda el número del documento; sin él no se sigue. */
const docListo = (d) => !!(d && d.file && !d.reading && (!d.error || d.manual) && (d.name || "").trim() && (!d.pideId || (d.id || "").trim()));
const soloFaltaNumero = (d) => !!d && !docListo(d) && docListo({ ...d, pideId: false });

/* ---------- BOOKER — ¿quién reserva? (self / tercero + datos del encargado) ---------- */
const encargadoListo = (b) => !!(docListo(b.doc) && (b.phone?.number || "").trim() && (b.email || "").trim());
/* En grupos grandes solo los conductores suben documento; los acompañantes van con su nombre. */
function docsDe(form, res) {
  const docs = form.docs || [], count = cuentaHuespedes(form, res), largeCap = res.maxCapacity > 8;
  const drivers = Math.min(Math.max(1, form.drivers || 1), count);
  const listos = Array.from({ length: count }).every((_, i) => (largeCap && i >= drivers ? !!((docs[i] && docs[i].name) || "").trim() : docListo(docs[i])));
  return { docs, count, largeCap, drivers, listos };
}
/* El primer paso con un documento pendiente ("booker" o "docs"), o "" si están todos. Lo usan los pasos y finish. */
function pasoQueFalta(form, res) {
  if (form.booker?.type === "third" && !encargadoListo(form.booker)) return "booker";
  return docsDe(form, res).listos ? "" : "docs";
}
const faltaEncargado = (t, b) => (soloFaltaNumero(b.doc) ? t.faltaNumero : t.requiredFields);
const faltaDocs = (t, x) => (x.docs.slice(0, x.largeCap ? x.drivers : x.count).some(soloFaltaNumero) ? t.faltaNumero : x.largeCap ? t.allDriversRequired : t.allDocsRequired);

function BookerScreen({ t, res, form, setForm, revisar, onBack, onNext, onSwitchLang }) {
  const b = form.booker;
  const managerReady = () => encargadoListo(b);
  const [err, setErr] = useStateO(() => (revisar && b.type === "third" && !managerReady() ? faltaEncargado(t, b) : ""));
  const errRef = useRefO(null);
  const setB = (patch) => setForm((prev) => ({ ...prev, booker: { ...prev.booker, ...patch } }));
  const updateDoc = (patch) => setForm((prev) => ({ ...prev, booker: { ...prev.booker, doc: { ...prev.booker.doc, ...patch } } }));
  const proceed = () => {
    setErr("");
    if (!b.type) { avisar(setErr, errRef, t.bookerPick); return; }
    if (b.type === "third" && !managerReady()) { avisar(setErr, errRef, faltaEncargado(t, b)); return; }
    onNext();
  };
  const opt = (value, title, desc) => (
    <button className="sp-row" onClick={() => { setB({ type: value }); setErr(""); }}
      style={{ display: "flex", alignItems: "flex-start", gap: 14, width: "100%", textAlign: "left", cursor: "pointer",
        background: b.type === value ? C.beige : C.alabaster, border: `1.5px solid ${b.type === value ? C.negro : C.grisCalido}`,
        borderRadius: 16, padding: "18px 20px" }}>
      <span style={{ width: 22, height: 22, borderRadius: "50%", flexShrink: 0, marginTop: 1, display: "grid", placeItems: "center",
        border: `1.5px solid ${b.type === value ? C.negro : C.grisCalido}`, background: b.type === value ? C.negro : "transparent" }}>
        {b.type === value && <span style={{ width: 8, height: 8, borderRadius: "50%", background: C.alabaster }} />}
      </span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: "block", fontFamily: C.serif, fontSize: 19, color: C.negro, lineHeight: 1.2 }}>{title}</span>
        <span style={{ display: "block", fontFamily: C.sans, fontSize: 12, color: C.tierra, marginTop: 4, letterSpacing: "0.01em", lineHeight: 1.5 }}>{desc}</span>
      </span>
    </button>
  );
  return (
    <Screen maxW={560}>
      <TopBar t={t} onSwitchLang={onSwitchLang} />
      <Steps step={0} t={t} />
      <H sub={t.bookerSub}>{t.bookerTitle}</H>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {opt("self", t.bookerSelf, t.bookerSelfDesc)}
        {opt("third", t.bookerThird, t.bookerThirdDesc)}
      </div>

      {b.type === "third" && (
        <div style={{ marginTop: 20, animation: "rise .4s " + C.ease + " both" }}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontFamily: C.serif, fontSize: 22, color: C.negro, lineHeight: 1.15 }}>{t.managerTitle}</div>
            <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "6px 0 0", letterSpacing: "0.01em", lineHeight: 1.55 }}>{t.managerSub}</p>
          </div>
          <DocUploader t={t} roleLabel={t.manager} badge={t.manager} badgeColor={C.taupe} doc={b.doc} update={updateDoc} />
          <div style={{ background: C.white, borderRadius: 18, border: `1px solid ${C.grisCalido}`, padding: "20px 22px", marginTop: 14 }}>
            <PhoneInput label={t.phone} value={b.phone} required hint={t.phoneHint} onChange={(v) => setB({ phone: v })} />
            <div style={{ marginTop: 16 }}>
              <PhoneInput label={t.emergency} value={b.emergency} hint={t.emergencyHint} onChange={(v) => setB({ emergency: v })} />
            </div>
            <div style={{ marginTop: 16 }}>
              <Field label={t.email} type="email" value={b.email} required onChange={(v) => setB({ email: v })} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 11, alignItems: "flex-start", marginTop: 14, background: C.beige, borderRadius: 14, padding: "14px 16px" }}>
            <span style={{ flexShrink: 0, marginTop: 1 }}><Sparkle size={12} color={C.taupe} /></span>
            <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, lineHeight: 1.6, margin: 0, letterSpacing: "0.01em" }}>{t.managerNote}</p>
          </div>
        </div>
      )}

      <div className="paso-acciones" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
        <PasoAviso err={(!b.type || (b.type === "third" && !managerReady())) ? err : ""} errRef={errRef} />
        <Btn variant="outline" onClick={onBack}>{t.back}</Btn>
        <div style={{ flex: 1 }} />
        <Btn onClick={proceed} pending={!b.type || (b.type === "third" && !managerReady())}>{t.next}</Btn>
      </div>
    </Screen>
  );
}

/* ---------- DOCUMENTS FIRST (count + each guest's ID via AI read) ---------- */
/* Hasta cuántas personas se pueden registrar: lo dice el servidor (cupoReserva_ en Código.js), nunca el formulario.
   Una reserva guardada en el teléfono antes de esto no trae cupo: vale la capacidad del alojamiento hasta que se refresca. */
function cupoDe(res) { const r = res || {}; return Number(r.cupo) || Number(r.maxCapacity) || Number(r.reservedGuests) || 1; }
/* Cuántos huéspedes se registran: el número de la reserva, hasta que el huésped toca otro (countElegido). Antes el
   formulario guardaba el número al abrir y, si la reserva cambiaba de 2 a 1, seguía pidiendo el documento de un segundo. */
function cuentaHuespedes(form, res) {
  const f = form || {}, r = res || {};
  const n = (f.countElegido && f.count) || r.reservedGuests || f.count || 1;
  return r.cupo ? Math.min(n, cupoDe(r)) : n;   // sin cupo del servidor no se recorta a nadie
}
/* Un borrador de antes no dice si el número lo eligió el huésped: cuenta como elegido solo si ya llenó a todos. */
function countElegidoDe(f, res) {
  if (!f) return false;
  if (f.countElegido !== undefined) return !!f.countElegido;
  const n = f.count || 0;
  return n > 0 && n !== (res && res.reservedGuests) && (f.docs || []).slice(0, n).filter((d) => d && (d.name || "").trim()).length >= n;
}
function DocsScreen({ t, res, form, setForm, revisar, onBack, onNext, onSwitchLang }) {
  const max = cupoDe(res);
  const pedidos = docsDe(form, res), { docs, count, largeCap, drivers, listos: allDone } = pedidos;
  const [err, setErr] = useStateO(() => (revisar && !allDone ? faltaDocs(t, pedidos) : ""));
  const errRef = useRefO(null);
  const setCount = (n) => {
    setForm((prev) => {
      const docs = [...(prev.docs || [])];
      while (docs.length < n) docs.push({});
      return { ...prev, count: n, countElegido: true, docs };
    });
  };
  const updateDoc = (i, patch) => {
    setForm((prev) => {
      const docs = [...(prev.docs || [])];
      docs[i] = { ...(docs[i] || {}), ...patch };
      return { ...prev, docs };
    });
  };
  const setDrivers = (n) => setForm((prev) => ({ ...prev, drivers: Math.min(Math.max(1, n), count) }));
  const mismatch = count !== res.reservedGuests;
  const proceed = () => {
    if (!allDone) { avisar(setErr, errRef, faltaDocs(t, pedidos)); return; }
    onNext();
  };
  return (
    <Screen maxW={560}>
      <TopBar t={t} onSwitchLang={onSwitchLang} />
      <Steps step={1} t={t} />
      <H sub={t.guestsSub}>{t.guestsTitle}</H>

      <div style={{ background: C.white, borderRadius: 18, border: `1px solid ${C.grisCalido}`, padding: "20px 22px", marginBottom: 18 }}>
        <div style={{ fontFamily: C.sans, fontSize: 12.5, color: C.negro, marginBottom: 4, letterSpacing: "0.02em", fontWeight: 500 }}>{t.howMany}</div>
        <div style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, marginBottom: 16, letterSpacing: "0.02em" }}>{max > res.maxCapacity ? t.capacityReserva : t.capacityNote} {max} {t.people}.</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <button key={n} className="sp-btn" onClick={() => setCount(n)}
              style={{ width: 46, height: 46, borderRadius: 12, cursor: "pointer", fontFamily: C.sans, fontSize: 15, fontWeight: 500,
                border: `1px solid ${n === count ? C.negro : C.grisCalido}`, background: n === count ? C.negro : C.alabaster,
                color: n === count ? C.alabaster : C.negro, transition: "all .18s " + C.ease }}>{n}</button>
          ))}
        </div>
        {count >= max && <div style={{ fontFamily: C.sans, fontSize: 12, color: C.negro, lineHeight: 1.6, marginTop: 12, letterSpacing: "0.02em" }}>{t.capacityReached}</div>}
      </div>

      {largeCap && (
        <div style={{ background: C.white, borderRadius: 18, border: `1px solid ${C.grisCalido}`, padding: "20px 22px", marginBottom: 18 }}>
          <div style={{ fontFamily: C.sans, fontSize: 12.5, color: C.negro, marginBottom: 4, letterSpacing: "0.02em", fontWeight: 500 }}>{t.driversHowMany}</div>
          <div style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, marginBottom: 16, letterSpacing: "0.02em", lineHeight: 1.55 }}>{t.driversNote}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
              <button key={n} className="sp-btn" onClick={() => setDrivers(n)}
                style={{ width: 46, height: 46, borderRadius: 12, cursor: "pointer", fontFamily: C.sans, fontSize: 15, fontWeight: 500,
                  border: `1px solid ${n === drivers ? C.negro : C.grisCalido}`, background: n === drivers ? C.negro : C.alabaster,
                  color: n === drivers ? C.alabaster : C.negro, transition: "all .18s " + C.ease }}>{n}</button>
            ))}
          </div>
        </div>
      )}

      <Alert tone="soft" title={t.mismatchTitle} body={
        <>
          {t.regReminderBase}
          <span style={{ display: "block", marginTop: 8, color: mismatch ? C.peach : C.tierra }}>
            {mismatch
              ? t.regReminderMismatch.replace("{res}", res.reservedGuests).replace("{n}", count)
              : t.regReminderMatch}
          </span>
        </>
      } />

      <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, lineHeight: 1.6, margin: "0 0 16px", letterSpacing: "0.02em" }}>{largeCap ? t.driversNote : t.docsSub}</p>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {Array.from({ length: count }).map((_, i) => (
          largeCap && i >= drivers
            ? <div key={i} style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 16, padding: "16px 18px" }}>
                <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, marginBottom: 10 }}>{t.passengerN} {i - drivers + 1}</div>
                <Field label={t.passengerName} value={docs[i]?.name || ""} required onChange={(v) => updateDoc(i, { name: v, nameOnly: true })} />
              </div>
            : <DocUploader key={i} t={t} roleLabel={`${largeCap ? t.driverN : t.guestN} ${i + 1}`} badge={i === 0 ? t.main : null}
                doc={docs[i]} update={(patch) => updateDoc(i, patch)} />
        ))}
      </div>

      <div style={{ display: "flex", gap: 12, alignItems: "flex-start", background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 14, padding: "14px 16px", marginTop: 18 }}>
        <span style={{ flexShrink: 0, marginTop: 1 }}><Icon name="lock" size={16} color={C.taupe} /></span>
        <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, lineHeight: 1.6, margin: 0, letterSpacing: "0.01em" }}>{t.encryption}</p>
      </div>
      <div className="paso-acciones" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
        <PasoAviso err={!allDone ? err : ""} errRef={errRef} />
        <Btn variant="outline" onClick={onBack}>{t.back}</Btn>
        <div style={{ flex: 1 }} />
        <Btn onClick={proceed} pending={!allDone}>{t.next}</Btn>
      </div>
    </Screen>
  );
}

/* ---------- CONTACT — main guest only (email · phone · emergency) ---------- */
function ContactScreen({ t, res, form, setForm, onBack, onNext, onSwitchLang }) {
  const c = form.contact;
  const [err, setErr] = useStateO("");
  const errRef = useRefO(null);
  const setC = (patch) => setForm({ ...form, contact: { ...form.contact, ...patch } });
  const mainName = (form.docs?.[0]?.name || "").split(" ")[0] || "";
  const ready = (c.email || "").trim() && (c.phone?.number || "").trim();
  const proceed = () => {
    if (!ready) { avisar(setErr, errRef, t.requiredFields); return; }
    onNext();
  };
  return (
    <Screen maxW={520}>
      <TopBar t={t} onSwitchLang={onSwitchLang} />
      <Steps step={2} t={t} />
      <H sub={t.contactSub}>{t.contactTitle}</H>
      <div style={{ background: C.white, borderRadius: 18, border: `1px solid ${C.grisCalido}`, padding: "20px 22px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 16 }}>
          <span style={{ fontFamily: C.serif, fontSize: 18, color: C.negro }}>{t.mainGuestContact}</span>
          {mainName && <span style={{ fontFamily: C.sans, fontSize: 11, color: C.tierra, letterSpacing: "0.02em" }}>· {mainName}</span>}
        </div>
        <Field label={t.email} type="email" value={c.email} required onChange={(v) => setC({ email: v })} />
        <div style={{ marginTop: 16 }}>
          <PhoneInput label={t.phone} value={c.phone} required hint={t.phoneHint} onChange={(v) => setC({ phone: v })} />
        </div>
        <div style={{ marginTop: 16 }}>
          <PhoneInput label={t.emergency} value={c.emergency} hint={t.emergencyHint} onChange={(v) => setC({ emergency: v })} />
        </div>
      </div>
      <div className="paso-acciones" style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 24 }}>
        <PasoAviso err={!ready ? err : ""} errRef={errRef} />
        <Btn variant="outline" onClick={onBack}>{t.back}</Btn>
        <div style={{ flex: 1 }} />
        <Btn onClick={proceed} pending={!ready}>{t.next}</Btn>
      </div>
    </Screen>
  );
}

/* ---------- HOUSE RULES + FINES · unified accept (Siguiente = Aceptar) ---------- */
function downloadRules() {
  const a = document.createElement("a");
  a.href = "assets/docs/Spacio AM - Normas de Convivencia.pdf";
  a.download = "Spacio AM - Normas de Convivencia.pdf";
  a.target = "_blank"; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
}

function fineAmountLabel(f, t) {
  if (f.custom) return t[f.custom];
  let s = money(f.amount);
  if (f.prefix) s = `${t[f.prefix]} ${s}`;
  if (f.note && f.note !== "graveNote") s = `${s} ${t[f.note]}`;
  return s;
}

function RulesScreen({ t, onBack, onAccept, onSwitchLang }) {
  /* Antes los huéspedes se quedaban aquí: el botón final se perdía al fondo, entre bloques de color.
     Ahora el botón de aceptar está arriba, en una barra fija abajo (siempre visible) y otra vez al final.
     Las normas se leen como lista plegable y las sanciones en un bloque claro, sin ruido. */
  const es = t.code !== "en";
  const [sending, setSending] = useStateO(false);
  const [finesOpen, setFinesOpen] = useStateO(false);
  const [abierta, setAbierta] = useStateO(null);
  const rules = RULES[t.code];
  const topFineIds = ["noise", "extraGuest", "smoking", "lateCheckout", "strangers"];
  const allFines = FINES.flatMap((g) => g.items);
  const topFines = topFineIds.map((id) => allFines.find((f) => f.id === id)).filter(Boolean);
  const go = () => {
    if (sending) return;
    setSending(true);
    setTimeout(() => { setSending(false); onAccept(); }, 700);
  };
  const ctaLabel = sending ? <><Spinner /> {t.sending}</> : <>{t.acceptAndFinish} <Icon name="arrow" size={17} color={C.white} /></>;
  const fineRow = (f, i) => (
    <div key={f.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14,
      padding: "12px 0", borderTop: i === 0 ? "none" : `1px solid ${C.grisCalido}` }}>
      <span style={{ fontFamily: C.sans, fontSize: 13, color: C.negro, letterSpacing: "0.01em", lineHeight: 1.4 }}>{t.fineNames[f.id]}</span>
      <span style={{ fontFamily: C.sans, fontSize: f.custom ? 12 : 15, fontWeight: 600, color: C.negro, flexShrink: 0, textAlign: "right", maxWidth: 150, letterSpacing: "0.01em" }}>{fineAmountLabel(f, t)}</span>
    </div>
  );
  return (
    <Screen maxW={620}>
      <TopBar t={t} onSwitchLang={onSwitchLang} />
      <Steps step={3} t={t} />
      <H sub={es ? "Un resumen corto. Puedes aceptar ahora o leerlas con calma abajo." : "A short summary. Accept now or read them calmly below."}>{t.rulesTitle}</H>

      {/* 1 · aceptar sin bajar */}
      <div className="rules-cta" style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 20, padding: "18px 18px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <span style={{ width: 28, height: 28, borderRadius: 9, background: "rgba(233,130,106,.14)", display: "grid", placeItems: "center", flexShrink: 0 }}><Icon name="check" size={15} color={C.peach} /></span>
          <p style={{ fontFamily: C.sans, fontSize: 13, color: C.negro, lineHeight: 1.55, margin: 0, letterSpacing: "0.01em" }}>{t.acceptUnified}</p>
        </div>
        <Btn variant="peach" full onClick={go} disabled={sending} style={{ minHeight: 54, fontSize: 13.5, letterSpacing: "0.06em" }}>{ctaLabel}</Btn>
      </div>

      {/* 2 · las normas, plegadas: se abren de una en una */}
      <div style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.22em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, margin: "28px 4px 10px" }}>
        {es ? "Lo que pedimos durante tu estadía" : "What we ask during your stay"}
      </div>
      <div style={{ background: C.white, border: `1px solid ${C.grisCalido}`, borderRadius: 20, overflow: "hidden" }}>
        {rules.map((sec, k) => {
          const on = abierta === k;
          return (
            <div key={sec.n} style={{ borderTop: k === 0 ? "none" : `1px solid ${C.grisCalido}` }}>
              <button onClick={() => setAbierta(on ? null : k)} aria-expanded={on} className="sp-btn rules-row"
                style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", background: "transparent", border: "none", cursor: "pointer", textAlign: "left", minHeight: 58 }}>
                <span style={{ fontFamily: C.serif, fontSize: 15, color: C.taupe, width: 22, flexShrink: 0 }}>{sec.n}</span>
                <span style={{ flex: 1, fontFamily: C.serif, fontSize: 19, color: C.negro, lineHeight: 1.2 }}>{sec.title}</span>
                <span style={{ flexShrink: 0, transform: on ? "rotate(180deg)" : "none", transition: "transform .2s " + C.ease }}><Icon name="chevronDown" size={17} color={C.tierra} /></span>
              </button>
              {on && (
                <ul style={{ margin: 0, padding: "0 18px 18px 54px", listStyle: "none", display: "flex", flexDirection: "column", gap: 10, animation: "rise .25s " + C.ease + " both" }}>
                  {sec.items.map((it, i) => (
                    <li key={i} style={{ fontFamily: C.sans, fontSize: 13, color: C.tierra, lineHeight: 1.6, letterSpacing: "0.01em", position: "relative" }}>
                      <span style={{ position: "absolute", left: -14, top: 9, width: 5, height: 5, borderRadius: "50%", background: C.grisCalido }} />{it}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {/* 3 · sanciones: bloque claro, las 5 más comunes */}
      <div style={{ background: C.beige, borderRadius: 20, padding: "20px 20px 14px", marginTop: 14 }}>
        <div style={{ fontFamily: C.serif, fontSize: 21, color: C.negro, marginBottom: 2 }}>{t.finesTitle}</div>
        <p style={{ fontFamily: C.sans, fontSize: 12, color: C.tierra, margin: "0 0 8px", letterSpacing: "0.01em", lineHeight: 1.5 }}>{finesOpen ? t.finesSub : t.finesTopSub}</p>
        {!finesOpen && topFines.map((f, i) => fineRow(f, i))}
        {finesOpen && FINES.map((grp) => (
          <div key={grp.group} style={{ marginBottom: 12 }}>
            <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.2em", textTransform: "uppercase", color: C.tierra, fontWeight: 600, margin: "8px 0 2px" }}>{t.fineGroupNames[grp.group]}</div>
            {grp.items.map((f, i) => fineRow(f, i))}
          </div>
        ))}
        <button onClick={() => setFinesOpen((v) => !v)} className="sp-btn"
          style={{ marginTop: 6, width: "100%", background: "transparent", color: C.negro, border: "none",
            padding: "12px 0 4px", minHeight: 44, fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.04em", cursor: "pointer", fontWeight: 600,
            display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          {finesOpen ? t.finesCollapse : t.finesExpand}
          <Icon name={finesOpen ? "chevronUp" : "chevronDown"} size={15} color={C.negro} />
        </button>
      </div>

      <div style={{ display: "flex", justifyContent: "center", marginTop: 16 }}>
        <button onClick={downloadRules} className="sp-btn" style={{ background: "transparent", color: C.tierra, border: "none",
          padding: "10px 12px", minHeight: 44, fontFamily: C.sans, fontSize: 11.5, letterSpacing: "0.03em", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 7 }}>
          <Icon name="download" size={14} color={C.tierra} /> {t.downloadFull}
        </button>
      </div>

      {/* 4 · al final, otra vez */}
      <div style={{ marginTop: 14 }}>
        <Btn variant="peach" full onClick={go} disabled={sending} style={{ minHeight: 54, fontSize: 13.5, letterSpacing: "0.06em" }}>{ctaLabel}</Btn>
      </div>
      <div style={{ height: 96 }} />

      {/* 5 · barra fija abajo: siempre a la mano */}
      <div className="rules-bar" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 60, padding: "12px 16px calc(12px + env(safe-area-inset-bottom))",
        background: "rgba(250,250,250,.92)", backdropFilter: "blur(16px) saturate(140%)", WebkitBackdropFilter: "blur(16px) saturate(140%)", borderTop: `1px solid ${C.grisCalido}` }}>
        <div style={{ maxWidth: 620, margin: "0 auto", display: "flex", gap: 10 }}>
          <Btn variant="outline" onClick={onBack} style={{ minHeight: 52 }}>{t.back}</Btn>
          <Btn variant="peach" onClick={go} disabled={sending} style={{ flex: 1, minHeight: 52, fontSize: 13, letterSpacing: "0.05em", padding: "14px 16px" }}>{sending ? <><Spinner /> {t.sending}</> : <>{es ? "Aceptar y finalizar" : "Accept & finish"} <Icon name="arrow" size={16} color={C.white} /></>}</Btn>
        </div>
      </div>
    </Screen>
  );
}

/* ---------- DONE ---------- */
function DoneScreen({ t, onEnter }) {
  const items = t.doneNextItems || [];
  return (
    <Screen maxW={480}>
      <div style={{ textAlign: "center", paddingTop: 18 }}>
        <div className="reveal" style={{ display: "flex", justifyContent: "center", marginBottom: 26 }}>
          <div className="sp-float"><LogoStamp size={92} /></div>
        </div>
        <div className="reveal" style={{ animationDelay: ".08s" }}><H sub={t.doneSub}>{t.doneTitle}</H></div>
        <p className="reveal" style={{ animationDelay: ".14s", fontFamily: C.serif, fontWeight: 400,
          fontSize: 22, lineHeight: 1.35, color: C.negro, margin: "8px auto 30px", maxWidth: 360, letterSpacing: "-0.01em", textWrap: "balance" }}>
          {t.doneQuote}
        </p>

        {/* qué hay al otro lado del botón: el paso siguiente, explicado */}
        <div className="reveal" style={{ animationDelay: ".18s", textAlign: "left", background: C.white,
          border: `1px solid ${C.grisCalido}`, borderRadius: 20, padding: "20px 20px 22px", marginBottom: 22 }}>
          <div style={{ fontFamily: C.sans, fontSize: 9.5, letterSpacing: "0.24em", textTransform: "uppercase",
            color: C.peach, fontWeight: 500, marginBottom: 9 }}>{t.doneNextLabel}</div>
          <div style={{ fontFamily: C.serif, fontWeight: 400, fontSize: 19, lineHeight: 1.25, color: C.negro,
            letterSpacing: "-0.01em", textWrap: "pretty" }}>{t.doneNextTitle}</div>
          <p style={{ fontFamily: C.sans, fontSize: 11.5, color: C.tierra, lineHeight: 1.6, letterSpacing: "0.02em", margin: "10px 0 16px" }}>{t.doneNextBody}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {items.map(([icon, title, sub]) => (
              <div key={icon} style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <span style={{ width: 32, height: 32, borderRadius: 10, flexShrink: 0, display: "grid", placeItems: "center", background: C.beige }}>
                  <Icon name={icon} size={16} color={C.negro} />
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: "block", fontFamily: C.sans, fontSize: 12, color: C.negro, fontWeight: 500, letterSpacing: "0.03em" }}>{title}</span>
                  <span style={{ display: "block", fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.03em", marginTop: 2, lineHeight: 1.45 }}>{sub}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="reveal" style={{ animationDelay: ".24s" }}>
          <Btn variant="peach" onClick={onEnter}>{t.enterSpace} <Icon name="arrow" size={17} color={C.white} /></Btn>
          <p style={{ fontFamily: C.sans, fontSize: 10.5, color: C.tierra, letterSpacing: "0.04em", margin: "14px 0 0", lineHeight: 1.5 }}>{t.doneNextFoot}</p>
        </div>
      </div>
    </Screen>
  );
}

Object.assign(window, { LangScreen, CodeScreen, OverviewScreen, BookerScreen, DocsScreen, ContactScreen, RulesScreen, DoneScreen });
