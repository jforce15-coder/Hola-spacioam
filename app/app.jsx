/* ============================================================
   SPACIO AM — root app: state machine, routing, persistence
   ============================================================ */
const { useState: useStateA, useEffect: useEffectA, useRef: useRefA } = React;

const STORE_KEY = "spacioam_guest_v4";
const loadStore = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; } };
const saveStore = (o) => { try { localStorage.setItem(STORE_KEY, JSON.stringify(o)); } catch (e) {} };

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/* ---- AUTOMATIC DOCUMENT DELETION ----
   Documents are purged automatically 3 months after checkout. Runs on
   every load: any stored record past its purge date has its document
   data removed and is flagged docsPurged. */
function purgeExpiredDocuments() {
  const store = loadStore();
  const records = store.records || {};
  let changed = false;
  const now = Date.now();
  for (const id in records) {
    const r = records[id];
    if (r && r.docsPurgeAt && !r.docsPurged && now >= r.docsPurgeAt) {
      delete r.docs;
      r.docsPurged = true;
      changed = true;
    }
  }
  if (changed) saveStore({ ...store, records });
}

/* a completed registration keeps access to Mi espacio through checkout day.
   Match by reservation id OR by normalized code (the resolved id can differ
   between the registration session and later logins). */
function completedRecordFor(res) {
  if (!res) return null;
  const recs = loadStore().records || {};
  if (recs[res.id] && recs[res.id].completedAt) return recs[res.id];
  const code = normCode(res.code);
  if (code) { for (const k in recs) { if (recs[k].completedAt && normCode(recs[k].code) === code) return recs[k]; } }
  return null;
}
function isCompleted(res) {
  return !!completedRecordFor(res);
}

/* El administrador reinició el formulario: el registro local de este dispositivo
   ya no vale, hay que volver a llenarlo. */
function dropLocalRecord(res) {
  if (!res) return;
  const store = loadStore();
  const records = { ...(store.records || {}) };
  const code = normCode(res.code);
  let changed = false;
  Object.keys(records).forEach((k) => {
    if (k === res.id || (code && normCode(records[k]?.code) === code)) { delete records[k]; changed = true; }
  });
  if (changed) saveStore({ ...store, records });
}

/* ---- LO ESCRITO, EN ESTE TELÉFONO ----
   Solo mientras el servidor no lo tiene (reserva recién hecha, sin conexión): el texto, sin fotos ni
   números de documento (pideId: se piden otra vez). Se borra cuando el servidor lo guarda o el registro sale, y al día, abra
   quien abra Hola. Uno solo por teléfono, y solo se lee con el código de su reserva. */
const BORRADOR_KEY = "spacioam_borrador", BORRADOR_DIAS = 1;
function borradorLeer(code) {
  try {
    const b = JSON.parse(localStorage.getItem(BORRADOR_KEY));
    if (!b || !b.form) return null;
    const edad = Date.now() - b.at;
    if (!(edad >= 0 && edad <= BORRADOR_DIAS * 86400000)) { localStorage.removeItem(BORRADOR_KEY); return null; }
    return b.code && b.code === normCode(code) ? b : null;
  } catch (e) { return null; }
}
function borradorGuardar(code, step, f) {
  const limpio = (d) => { if (!d) return d; const { dataUrl, _sig, id, ...rest } = d; return id || d.pideId ? { ...rest, pideId: true } : rest; };
  const b = { code: normCode(code), at: Date.now(), step, form: { ...f, docs: (f.docs || []).map(limpio), booker: f.booker ? { ...f.booker, doc: limpio(f.booker.doc) } : f.booker } };
  try { localStorage.setItem(BORRADOR_KEY, JSON.stringify(b)); } catch (e) {}
  return b.at;
}
/* at: borra solo si sigue siendo esa copia (otro paso pudo guardar una más nueva) */
function borradorBorrar(code, at) { const b = borradorLeer(code); if (b && (!at || b.at === at)) try { localStorage.removeItem(BORRADOR_KEY); } catch (e) {} }

function emptyForm(res) {
  return {
    booker: { type: null, doc: {}, phone: { code: "+502", number: "" }, emergency: { code: "+502", number: "" }, email: "" },
    count: res?.reservedGuests || 1,
    docs: [],
    contact: { email: "", phone: { code: "+502", number: "" }, emergency: { code: "+502", number: "" } },
  };
}

/* ---- SESIÓN DEL HUÉSPED ----
   Escribir el código de reserva ES iniciar sesión. Guardamos la reserva en el
   dispositivo: al volver a abrir hola.spacioam.com el huésped entra directo a
   Mi espacio y los datos se refrescan en segundo plano. La sesión caduca el día
   después del checkout. */
const SESSION_KEY = "spacioam_session";
function loadSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; } catch (e) { return null; } }
function saveSession(res) {
  try { if (res && res.code) localStorage.setItem(SESSION_KEY, JSON.stringify({ at: Date.now(), code: res.code, res })); } catch (e) {}
}
function clearSession() { try { localStorage.removeItem(SESSION_KEY); } catch (e) {} }
function sessionAlive(s) {
  if (!(s && s.res && s.res.code)) return false;
  const co = s.res.checkout;
  if (!co) return Date.now() - (s.at || 0) < 7 * 86400000;
  return Date.now() < new Date(co + "T12:00:00").getTime() + 2 * 86400000;
}
function adminSession() { try { return localStorage.getItem("spacioam_admin_session") || ""; } catch (e) { return ""; } }

/* Punto de partida al abrir la app: enlace firmado > sesión de admin >
   sesión del huésped > pantalla de código. */
function bootState() {
  const hash = (typeof window !== "undefined" && window.location.hash) || "";
  // enlace de Long Term: ?lt= o #lt= (o capturado por index.html antes de cargar la app). Entra directo, sin idioma ni código.
  let ltTok = "";
  try { const m = /[?&#]lt=([A-Za-z0-9_-]+)/.exec(window.location.search + "&" + hash); ltTok = (m && m[1]) || window.__SPACIO_LT__ || sessionStorage.getItem("spacioam_lt_token") || ""; } catch (e) {}
  if (ltTok) { try { sessionStorage.setItem("spacioam_lt_token", ltTok); } catch (e) {} return { stage: "lt", res: null, ltToken: ltTok }; }
  if (/[#&]r=/.test(hash) || /invite=/.test(hash)) return { stage: loadStore().lang ? "code" : "lang", res: null };
  if (adminSession()) return { stage: "admin", res: null };
  const s = loadSession();
  if (s && sessionAlive(s)) {
    const done = isCompleted(s.res) || s.res.statusForm === "completo";
    return { stage: done ? "bento" : "overview", res: s.res };
  }
  return { stage: loadStore().lang ? "code" : "lang", res: null };
}

/* ---------- AVISO DE REGISTRO COMPLETO (lightbox que se cierra solo) ----------
   Reemplaza la pantalla intermedia: el huésped ya está en Mi espacio y este
   aviso se retira a los 6 s o cuando él lo cierre. */
function DoneLightbox({ t, falla, onClose }) {
  const [show, setShow] = useStateA(false);
  const es = t.code === "es";
  useEffectA(() => {
    const a = requestAnimationFrame(() => setShow(true));
    const tm = falla ? 0 : setTimeout(() => { setShow(false); setTimeout(onClose, 380); }, 6000);   // si no salió, espera a que lo lea
    return () => { cancelAnimationFrame(a); clearTimeout(tm); };
  }, []);
  // al enviarlo otra vez, a los 30 s se puede cerrar; el envío sigue atrás y, si no sale, este aviso vuelve
  const enviando = !!(falla && falla.enviando), [tarda, setTarda] = useStateA(false);
  useEffectA(() => { setTarda(false); if (!enviando) return; const tm = setTimeout(() => setTarda(true), 30000); return () => clearTimeout(tm); }, [enviando]);
  const close = () => { if (enviando && !tarda) return; setShow(false); setTimeout(onClose, 380); };
  return (
    <div onClick={close} role={falla ? "alertdialog" : undefined} aria-label={falla ? (falla.reserva ? t.regFallaTitle : t.regDudaTitle) : undefined} aria-live="polite" style={{ position: "fixed", inset: 0, zIndex: 420, display: "grid", placeItems: "center", padding: 22,
      background: "rgba(62,63,63,.55)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)",
      opacity: show ? 1 : 0, transition: "opacity .36s var(--ease)" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "min(400px,100%)", background: "var(--surface,#fff)", borderRadius: 28,
        padding: "clamp(26px,6vw,34px)", textAlign: "center", boxShadow: "0 28px 80px rgba(62,63,63,.10)",
        transform: show ? "none" : "translateY(12px)", transition: "transform .36s var(--ease)" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <span style={{ width: 54, height: 54, borderRadius: 999, background: "var(--accent-tint,rgba(233,130,106,.12))", display: "grid", placeItems: "center" }}>
            <Icon name={falla ? "mail" : "check"} size={26} color="var(--accent,#E9826A)" />
          </span>
        </div>
        <div style={{ fontFamily: "var(--serif)", fontSize: 26, color: "var(--fg,#3E3F3F)", lineHeight: 1.12, letterSpacing: "-0.01em" }}>
          {falla ? (falla.reserva ? t.regFallaTitle : t.regDudaTitle) : t.doneTitle || (es ? "Tu registro quedó listo" : "Your registration is complete")}
        </div>
        <p style={{ fontFamily: "var(--sans)", fontSize: 13, color: "var(--fg-muted,#6F6867)", lineHeight: 1.7, letterSpacing: "0.02em", margin: "10px 0 0" }}>
          {falla ? (falla.reserva ? t.regFallaBody : t.regDudaBody) : es ? "Ya tienes todo en Mi espacio: llegada, Wi\u2011Fi, parqueo y la guía de la casa."
              : "Everything is in Mi espacio now: arrival, Wi\u2011Fi, parking and the house guide."}
        </p>
        {falla && !falla.reserva && (
          <div style={{ marginTop: 22 }}><Btn full disabled={falla.enviando} onClick={falla.reenviar}>{falla.enviando ? <><Spinner /> {t.regReenviando}</> : t.regReenviar}</Btn></div>
        )}
        {falla && !falla.reserva ? (enviando && !tarda ? null : <button onClick={close} className="sp-row" style={{ marginTop: 8, background: "transparent", border: "none", padding: "10px 16px", minHeight: 44,
          fontFamily: "var(--sans)", fontSize: 12, letterSpacing: "0.06em", color: "var(--fg-muted,#6F6867)", cursor: "pointer" }}>{t.seekClose}</button>) : <button onClick={close} className="sp-btn" style={{ marginTop: 22, background: "var(--fg,#3E3F3F)", color: "var(--bg,#FAFAFA)", border: "none",
          borderRadius: 999, padding: "13px 26px", minHeight: 44, fontFamily: "var(--sans)", fontSize: 11.5, letterSpacing: "0.14em", textTransform: "uppercase", cursor: "pointer", fontWeight: 500 }}>
          {falla ? t.seekClose : es ? "Ver mi espacio" : "See my space"}
        </button>}
      </div>
    </div>
  );
}

function App() {
  const boot = useRefA(bootState()).current;
  const [lang, setLang] = useStateA(loadStore().lang || (boot.stage !== "lang" ? "es" : null));
  const [stage, setStage] = useStateA(boot.stage);
  const [res, setRes] = useStateA(boot.res);
  const [siblings, setSiblings] = useStateA(boot.res ? [boot.res] : []);
  const [form, setForm] = useStateA(emptyForm(boot.res));
  const [tile, setTile] = useStateA(null);
  const [revisar, setRevisar] = useStateA(false);   // finish lo devolvió a un paso: se abre diciendo qué falta
  const [adminPreview, setAdminPreview] = useStateA(false);
  const resAbierta = useRefA(null); resAbierta.current = res;   // la reserva que está en pantalla cuando responde el servidor
  const [doneToast, setDoneToast] = useStateA(false);
  const [regFalla, setRegFalla] = useStateA(null);   // el registro no salió: { reserva } o { reenviar, enviando }
  const [acctOpen, setAcctOpen] = useStateA(false);
  const [acctNudge, setAcctNudge] = useStateA(false);
  const [inviteEmail, setInviteEmail] = useStateA("");
  const acctTimer = useRefA(null);
  /* ---- BORRADOR DEL FORMULARIO ----
     Al pasar cada paso se guarda en el backend: queda la hora de inicio, el
     huésped puede retomarlo en otro dispositivo y el administrador puede
     abrir un formulario iniciado y finalizarlo. Las fotos suben una sola vez. */
  const draftIds = useRefA({});       // firma de la foto → fileId en Drive
  const draftFor = useRefA("");
  const startedAtRef = useRefA("");
  const sigOf = (u) => (u && /^data:/.test(u) ? u.length + ":" + u.slice(-48) : "");
  const touched = (f) => !!(f && (f.booker?.type || (f.docs || []).some((d) => d && (d.name || d.dataUrl))));
  const pushDraft = (step, f) => {
    if (!res || !Backend.saveDraft) return;
    const ids = draftIds.current;
    const pack = (d) => {
      if (!d) return d;
      const { dataUrl, ...rest } = d;
      const s = sigOf(dataUrl);
      if (!s) return rest;
      return ids[s] ? { ...rest, fileId: ids[s] } : { ...rest, dataUrl, _sig: s };
    };
    const src = f || form;
    const payload = { ...src, docs: (src.docs || []).map(pack), booker: src.booker ? { ...src.booker, doc: pack(src.booker.doc) } : src.booker };
    const local = adminPreview ? 0 : borradorGuardar(res.code, step, payload);
    Backend.saveDraft({ code: res.code, step,
      reservation: { code: res.code, propertyName: res.propertyName, apartment: res.apartment, checkin: res.checkin, checkout: res.checkout },
      form: payload }).then((r) => { if (local && r && (r.ok || r.offline)) borradorBorrar(res.code, local); if (r && r.ok && r.ids) Object.assign(ids, r.ids); }).catch(() => {});
  };
  const restoreDraft = async (r, force) => {
    if (!r || !Backend.getDraft) return null;
    const ids = draftIds.current, sigue = () => draftFor.current === r.code;   // si mientras carga se abre otra reserva, esto ya no se usa
    let d = await Backend.getDraft(r.code).catch(() => null);
    // force: lo abre el administrador, que no usa lo guardado en su teléfono
    const local = force ? null : borradorLeer(r.code);
    if (local && (!d || (d.status !== "enviado" && (!d.form || local.at > new Date(d.updatedAt).getTime())))) d = { ...(d || {}), form: local.form, step: local.step };
    if (!d || !sigue()) return null;
    if (d.startedAt) startedAtRef.current = d.startedAt;
    if (!d.form || d.status === "enviado") return d;
    const img = async (x) => {
      if (!x) return x;
      if (!x.fileId) return x.file ? { ...x, file: "" } : x;   // su foto no quedó guardada: se le pide otra vez
      const u = await Backend.getDocImage(x.fileId, r.code).catch(() => "");
      if (!u) return { ...x, file: "" };   // no se pudo traer: se le pide otra vez, para que el registro no salga sin ella
      ids[sigOf(u)] = x.fileId;
      return { ...x, dataUrl: u };
    };
    const base = emptyForm(r), f = d.form;
    const docs = await Promise.all((f.docs || []).map(img));
    const bdoc = await img(f.booker && f.booker.doc);
    const merged = { ...base, ...f, docs, countElegido: countElegidoDe(f, r),
      booker: { ...base.booker, ...(f.booker || {}), doc: bdoc || {} },
      contact: { ...base.contact, ...(f.contact || {}) } };
    if (!sigue()) return null;
    setForm((cur) => (!force && touched(cur) ? cur : merged));
    return d;
  };
  const t = lang ? T[lang] : T.es;

  // purge expired documents once, on mount
  useEffectA(() => {
    purgeExpiredDocuments(); borradorLeer("");   // también al volver a una pestaña que quedó abierta
    const alVolver = () => { if (!document.hidden) borradorLeer(""); };
    document.addEventListener("visibilitychange", alVolver);
    return () => document.removeEventListener("visibilitychange", alVolver);
  }, []);

  // sesión restaurada: la reserva guardada se muestra al instante y se refresca
  // en segundo plano (sin spinner, sin bloquear al huésped).
  useEffectA(() => {
    if (!boot.res) return;
    Backend.findReservation(boot.res.code, "").then(({ reservation: r, fresh }) => {
      if (!r) return;
      saveSession(r);
      // el administrador reinició este formulario → el huésped vuelve al registro.
      // Solo con evidencia POSITIVA del servidor (marca de reinicio posterior al
      // registro guardado): nunca por una respuesta local, un timeout o sin red.
      const rec = completedRecordFor(r);
      const doneAt = rec ? new Date(rec.completedAt || 0).getTime() : 0;
      if (fresh && Backend.isConnected() && rec && r.resetAt && r.resetAt > doneAt && r.statusForm !== "completo") {
        dropLocalRecord(r);
        setTile(null); setRes(r); setSiblings([r]); setForm(emptyForm(r)); setStage("overview");
        return;
      }
      setRes((cur) => (cur && normCode(cur.code) === normCode(r.code) ? { ...cur, ...r } : cur));
    }).catch(() => {});
  }, []);

  /* Ficha de la propiedad (WiFi, llegada, parqueo, manual de la casa) → localStorage, para el bento.
     Seguridad (28-nov-2026): se pide SOLO con una reserva abierta y mandando su código; sin sesión el servidor devuelve
     únicamente la ficha de esa propiedad (completa solo cerca de las fechas de la estancia). En modo huésped lo que
     llega REEMPLAZA lo guardado: así se borran las copias viejas con las fichas de todas las propiedades. Con sesión de
     administrador (panel o vista previa) se mezcla, como antes: el panel hidrata su propia copia completa. */
  const PROP_INFO_LS = "spacioam_property_info";
  const [, forcePropInfo] = useStateA(0);
  const conSesionAdmin = () => !!(adminSession() || (window.SASesion && window.SASesion.leer && window.SASesion.leer()));
  useEffectA(() => {
    // dispositivo de huésped sin reserva abierta: no se guarda ninguna ficha
    if (!res && !conSesionAdmin()) { try { localStorage.removeItem(PROP_INFO_LS); } catch (e) {} }
  }, []);
  const resCode = (res && res.code) || "";
  useEffectA(() => {
    Backend.reservaActual = resCode;
    if (!resCode || !(Backend.isConnected && Backend.isConnected() && Backend.listPropertyInfo)) return;
    const huesped = !adminPreview && !conSesionAdmin();
    let vivo = true;
    Backend.listPropertyInfo(resCode).then((info) => {
      if (!vivo || !info) return;
      try {
        const cur = huesped ? {} : (JSON.parse(localStorage.getItem(PROP_INFO_LS)) || {});
        localStorage.setItem(PROP_INFO_LS, JSON.stringify({ ...cur, ...info }));
        forcePropInfo((n) => n + 1);
      } catch (e) {}
    });
    return () => { vivo = false; };
  }, [resCode]);

  // enlace firmado (#r=CODIGO&s=FIRMA&t=seccion) — el huésped entra directo a
  // su estancia, sin escribir el código. La firma se valida en el backend.
  const [linkErr, setLinkErr] = useStateA("");
  useEffectA(() => {
    const h = window.location.hash || "";
    const m = h.match(/[#&]r=([^&]+)/);
    const sg = h.match(/[#&]s=([^&]+)/);
    if (!m || !sg) return;
    const code = decodeURIComponent(m[1] || "");
    const tl = (h.match(/[#&]t=([^&]+)/) || [])[1];
    const want = tl ? decodeURIComponent(tl) : "";
    if (!lang) setLang("es");
    Backend.openLink({ code, sig: decodeURIComponent(sg[1] || "") }).then(({ reservation: r, error }) => {
      if (!r) {
        // enlace inválido o vencido → pantalla de código normal, con aviso
        window.location.hash = "";
        setLinkErr(error === "expired" ? "expired" : "invalid");
        setStage("code");
        return;
      }
      setRes(r); setSiblings([r]);
      if (want && T.es.tiles[want]) { setTile(want); setStage("tile"); window.location.hash = want; }
      else { window.location.hash = ""; setStage("bento"); }
    }).catch(() => { window.location.hash = ""; setLinkErr("invalid"); setStage("code"); });
  }, []);

  // invite link (#invite=CODE&email=…) — a secondary guest lands here from the
  // email; resolve the reservation by code and open account creation synced to it.
  useEffectA(() => {
    const h = window.location.hash || "";
    const m = h.match(/invite=([^&]+)/);
    if (!m) return;
    const code = decodeURIComponent(m[1] || "");
    const em = (h.match(/email=([^&]+)/) || [])[1];
    const inviteEmail = em ? decodeURIComponent(em) : "";
    if (!code) return;
    if (!lang) setLang("es");
    Backend.findReservation(code, "quick").then(({ reservation: r }) => {
      if (!r) return;
      window.location.hash = "";
      setRes(r); setSiblings([r]); setInviteEmail(inviteEmail); setStage("bento");
      setTimeout(() => setAcctOpen(true), 400);
    }).catch(() => {});
  }, []);

  // hash routing for bento tiles
  useEffectA(() => {
    const onHash = () => {
      if (stage !== "bento" && stage !== "tile") return;
      const h = window.location.hash.replace("#", "");
      if (h && T.es.tiles[h]) { setTile(h); setStage("tile"); }
      else { setTile(null); setStage("bento"); }
    };
    // al ENTRAR a la estancia, respeta el #hash con el que llegó el huésped:
    // así hola.spacioam.com/#amenities abre esa sección directamente tras validar
    // el código, en vez de quedarse en el menú.
    if (stage === "bento") onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [stage]);

  useEffectA(() => { window.scrollTo(0, 0); }, [stage, tile]);
  // el huésped vuelve a un formulario sin terminar (otro dispositivo o recarga): se retoma lo que ya llenó
  useEffectA(() => {
    if (stage !== "overview" || !res || adminPreview || draftFor.current === res.code) return;
    draftFor.current = res.code; draftIds.current = {}; startedAtRef.current = "";
    restoreDraft(res, false);
  }, [stage, res]);

  // aviso de cuenta — NUNCA en la primera visita. Solo a partir de la segunda
  // vez que el huésped entra a Mi espacio, y como banda discreta arriba.
  useEffectA(() => {
    clearTimeout(acctTimer.current);
    if (stage === "bento" && res && !adminPreview) {
      const store = loadStore();
      const prompted = store.acctPrompted?.[res.id];
      const hasAccount = store.account && store.account.reservationIds?.includes(res.id);
      // cuenta una visita por SESIÓN del navegador, no por recarga
      let visits = (store.visits || {})[res.id] || 0;
      const mark = `spacioam_v_${res.id}`;
      let fresh = false;
      try { fresh = !sessionStorage.getItem(mark); } catch (e) { fresh = false; }
      if (fresh) {
        visits += 1;
        try { sessionStorage.setItem(mark, "1"); } catch (e) {}
        saveStore({ ...store, visits: { ...(store.visits || {}), [res.id]: visits } });
      }
      if (!prompted && !hasAccount && visits >= 2) {
        acctTimer.current = setTimeout(() => setAcctNudge(true), 2600);
      }
    } else {
      setAcctNudge(false); setAcctOpen(false);
    }
    return () => clearTimeout(acctTimer.current);
  }, [stage, res]);
  const pickLang = (c) => { setLang(c); saveStore({ ...loadStore(), lang: c }); setStage("code"); };
  const switchLang = () => { const n = lang === "es" ? "en" : "es"; setLang(n); saveStore({ ...loadStore(), lang: n }); };

  const goBento = (r, sibs) => { setRes(r); setSiblings(sibs); setStage("bento"); };

  const onResolved = (r) => {
    saveSession(r);
    // el huésped validó su código → marca la reserva "en proceso" en el panel
    if (!adminPreview) { try { Backend.formStarted && Backend.formStarted(r.code); } catch (e) {} }
    // demo account (pre-completed) or an already-registered reservation → Mi espacio directly
    if (r.group) { goBento(r, groupReservations(r.group) || [r]); return; }
    // completed = local record (this browser) OR backend says status "completo"
    if (isCompleted(r) || r.statusForm === "completo") { goBento(r, [r]); return; }
    draftFor.current = "";   // con el formulario vacío, se retoma lo de esta reserva aunque ya se hubiera abierto antes
    setRes(r); setSiblings([r]); setForm(emptyForm(r)); setStage("overview");
  };

  const switchStay = (r) => { window.location.hash = ""; setTile(null); setRes(r); };

  // ADMIN — seed one completed demo form, then open the control panel
  const [adminEmail, setAdminEmail] = useStateA(() => adminSession());
  const seedAdminRecord = () => {
    const store = loadStore();
    const records = { ...(store.records || {}) };
    const seed = adminSeedRecord();
    if (!records[seed.resId]) { records[seed.resId] = seed.record; saveStore({ ...store, records }); }
  };
  const goAdmin = (email) => {
    const em = email || adminEmail || "";
    setAdminEmail(em);
    try { if (em) localStorage.setItem("spacioam_admin_session", em); } catch (e) {}
    seedAdminRecord();
    setStage("admin");
  };
  // sesión de administrador activa → el panel abre solo al cargar la app
  useEffectA(() => { if (boot.stage === "admin") seedAdminRecord(); }, []);
  /* Sesión única desde el Hub: en la pantalla inicial, si hay sesión firmada (hub.spacioam.com/js/sa-sesion.js)
     de alguien con acceso a Hola, entra directo al panel. Los huéspedes (sin sesión) no ven ningún cambio. */
  useEffectA(() => {
    const inicio = boot.stage === "code" || boot.stage === "lang";
    const enlaceHuesped = /[#&]r=|invite=/.test(window.location.hash || "");
    if (!inicio || enlaceHuesped || !(window.SASesion && window.SASesion.leer())) return;
    let vivo = true;
    const entrar = (p) => {
      try {
        const prev = adminProfile();
        saveAdminProfile({ ...prev, userId: p.user_id || prev.userId, name: p.nombre || prev.name || "",
          avatar: p.foto || prev.avatar || "", secondary: p.email_alterno || prev.secondary || "", role: p.apps.hola });
      } catch (_) {}
      goAdmin(String(p.email || "").toLowerCase());
    };
    // Entrada instantánea con el perfil de la sesión; la firma se comprueba en segundo plano.
    const r = window.SASesion.perfilRapido && window.SASesion.perfilRapido();
    if (r && r.apps && r.apps.hola) {
      entrar(r);
      window.SASesion.confirmar("hola", () => { FotoLocal.borrar(); try { localStorage.removeItem("spacioam_admin_session"); } catch (e) {} location.reload(); });
      return;
    }
    window.SASesion.verificar().then((p) => { if (vivo && p && p.apps && p.apps.hola) entrar(p); });
    return () => { vivo = false; };
  }, []);
  const leaveAdmin = () => {
    FotoLocal.borrar();   // cerrar sesión: no queda ninguna copia de huéspedes ni contratos en el teléfono
    try { localStorage.removeItem("spacioam_admin_session"); } catch (e) {}
    setAdminEmail(""); setStage("code");
  };

  /* el administrador entra a “Mi espacio” tal como lo ve el huésped */
  const previewGuest = (h) => {
    window.location.hash = "";
    const r = { ...h };
    setTile(null); setRes(r); setSiblings([r]); setAdminPreview(true); setStage("bento");
  };
  const exitPreview = () => {
    window.location.hash = "";
    setTile(null); setAdminPreview(false); setRes(null); setSiblings([]); setStage("admin");
  };

  /* el admin ingresa un formulario manualmente: abre el registro del huésped
     para esa reserva (formulario si falta, Mi espacio si ya está completo). */
  const manualForm = (r) => {
    if (!r) return;
    window.location.hash = "";
    const done = isCompleted(r) || r.statusForm === "completo";
    draftIds.current = {}; startedAtRef.current = ""; draftFor.current = r.code;
    setTile(null); setRes(r); setSiblings([r]); setForm(emptyForm(r)); setAdminPreview(true);
    setStage(done ? "bento" : "overview");
    // formulario iniciado por el huésped → se abre con lo que ya llenó, en el paso donde se quedó
    if (!done) restoreDraft(r, true).then((d) => {
      if (d && d.form && d.status !== "enviado" && ["booker", "docs", "contact", "rules"].includes(d.step)) setStage(d.step);
    });
  };

  /* el administrador reinicia un formulario mal enviado: la reserva vuelve a
     pedirle el registro al huésped (en la hoja queda la traza del anterior) */
  const resetGuestForm = (h) => {
    const store = loadStore();
    const records = { ...(store.records || {}) };
    const n = normCode(h.code);
    Object.keys(records).forEach((k) => {
      if (k === h.id || normCode(records[k]?.code) === n) delete records[k];
    });
    saveStore({ ...store, records });
    return Backend.resetForm({ code: h.code, by: adminEmail });
  };

  const finish = () => {
    // la misma regla de cada paso: si falta un documento, no sale; se vuelve a ese paso, que dice qué falta
    const falta = pasoQueFalta(form, res);
    if (falta) { setRevisar(true); setStage(falta); return; }
    const store = loadStore();
    const records = { ...(store.records || {}) };
    const emails = [form.contact?.email, form.booker?.type === "third" ? form.booker?.email : null].filter(Boolean);
    const completedAt = Date.now();
    const startedAt = startedAtRef.current || "";
    const completedBy = adminPreview ? (adminEmail || "admin") : "";
    // documents auto-delete 3 months after checkout
    const purgeAt = new Date(res.checkout + "T12:00:00").getTime() + ADMIN_SETTINGS.docRetentionMonths * MONTH_MS;
    const cuantos = cuentaHuespedes(form, res);
    const guests = (form.docs || []).slice(0, cuantos).map((d, i) => ({
      name: d.name || "", id: d.id || "", docImage: d.dataUrl || null, manual: !!d.manual, main: i === 0,
    }));
    records[res.id] = {
      completedAt, startedAt, completedBy, count: cuantos, code: res.code, resId: res.id,
      firstName: (form.docs?.[0]?.name || "").split(" ")[0] || "",
      booker: { type: form.booker?.type,
        doc: form.booker?.type === "third" ? { name: form.booker?.doc?.name || "", id: form.booker?.doc?.id || "", docImage: form.booker?.doc?.dataUrl || null } : null,
        phone: form.booker?.phone, emergency: form.booker?.emergency, email: form.booker?.email },
      guests,
      contact: form.contact,
      emails, acceptedRulesAt: completedAt,
      docsPurgeAt: purgeAt, docsPurged: false, docs: true,
    };
    saveStore({ ...store, records });
    // 1) marca 'completo' YA (llamada mínima, con reintentos): el panel lo detecta
    //    al instante aunque el envío grande (fotos + PDF + correos) tarde o falle.
    try { Backend.formCompleted && Backend.formCompleted(res.code); } catch (e) {}
    // 2) send to backend (Sheets + Drive) — non-blocking; demo works offline
    try {
      const enviado = records[res.id];
      const mandar = () => Backend.submitForm(
        { code: res.code, propertyName: res.propertyName, apartment: res.apartment, checkin: res.checkin, checkout: res.checkout, maxCapacity: res.maxCapacity, cupo: res.cupo },
        { booker: records[res.id].booker, guests, contact: form.contact, count: cuantos, acceptedRulesAt: completedAt, startedAt, completedBy }
      ).catch(() => null).then((r) => {
        const abierta = () => resAbierta.current && normCode(resAbierta.current.code) === normCode(res.code);
        if (r && (r.ok || r.offline)) {
          borradorBorrar(res.code);
          if (!completedRecordFor(res)) { const st = loadStore(); saveStore({ ...st, records: { ...(st.records || {}), [res.id]: enviado } }); }   // salió al enviarlo otra vez
          return abierta();
        }
        // no quedó guardado, o no lo sabemos: no se le dice que quedó listo, y lo escrito sigue ahí para enviarlo otra vez
        dropLocalRecord(res);
        if (!abierta()) return false;   // ya está en otra reserva: ahí no se le mueve nada
        setDoneToast(false); setTile(null); setStage("rules");
        setRegFalla(r && r.error === "code-invalid" ? { reserva: true } : { reenviar: () => {
          setRegFalla({ enviando: true });
          mandar().then((salio) => { if (salio) { setRegFalla(null); setDoneToast(true); goBento(res, siblings.length ? siblings : [res]); } });
        } });
        return false;
      });
      mandar();
    } catch (e) { /* offline / no endpoint */ }
    // 3) el huésped entra directo a Mi espacio; el aviso es un lightbox que se
    //    cierra solo (antes había una pantalla intermedia con un botón).
    saveSession(res);
    setDoneToast(true);
    goBento(res, siblings.length ? siblings : [res]);
  };
  const onDoneEnter = () => goBento(res, siblings.length ? siblings : [res]);

  /* Un paso atrás desde el resumen de la reserva: cierra la sesión de ese
     código y vuelve a la pantalla del código (útil para el administrador que
     entró a revisar o para cancelar un formulario empezado por error). */
  const exitToCode = () => {
    if (adminPreview) { exitPreview(); return; }
    clearSession();
    setTile(null); setRes(null); setSiblings([]); setForm(emptyForm(null)); setStage("code");
  };

  // log out of Mi espacio → back to the reservation-code screen
  const onLogout = () => {
    if (adminPreview) { exitPreview(); return; }
    window.location.hash = "";
    clearSession();
    setTile(null); setAcctOpen(false); setAcctNudge(false); setRes(null); setSiblings([]);
    setStage("code");
  };

  // account creation
  const acctEmails = () => {
    const rec = loadStore().records?.[res?.id];
    const set = new Set();
    if (form?.contact?.email) set.add(form.contact.email.trim());
    if (form?.booker?.type === "third" && form?.booker?.email) set.add(form.booker.email.trim());
    (rec?.emails || []).forEach((e) => e && set.add(e));
    if (set.size === 0) { set.add("huesped@correo.com"); set.add("familia@correo.com"); }
    return [...set];
  };
  const dismissAcct = () => {
    const store = loadStore();
    saveStore({ ...store, acctPrompted: { ...(store.acctPrompted || {}), [res.id]: true } });
    setAcctOpen(false); setAcctNudge(false);
  };
  const createAccount = ({ email, pass, sharedEmails }) => {
    const store = loadStore();
    const existing = store.account || { reservationIds: [] };
    const ids = new Set(existing.reservationIds || []);
    (siblings.length ? siblings : [res]).forEach((r) => ids.add(r.id));
    saveStore({ ...store, account: { email, reservationIds: [...ids] },
      acctPrompted: { ...(store.acctPrompted || {}), [res.id]: true } });
    // persist account to backend (Usuarios tab)
    try {
      Backend.createAccount({
        email, password: pass,
        reservationCodes: (siblings.length ? siblings : [res]).map((r) => r.code),
        sharedEmails: sharedEmails || [],
      }).catch(() => {});
    } catch (e) { /* offline / no endpoint */ }
  };

  const firstName = (() => {
    const rec = completedRecordFor(res) || loadStore().records?.[res?.id];
    const fromForm = form?.docs?.[0]?.name || "";
    const fromRec = rec?.firstName || "";
    const fromRes = res?.guestFirstName || (res?.guestName || "").trim();
    return ((fromForm || fromRec || fromRes || "").split(" ")[0]) || "";
  })();

  let view;
  switch (stage) {
    case "lang":     view = <LangScreen onPick={pickLang} />; break;
    case "code":     view = <CodeScreen t={t} linkErr={linkErr} onClearLinkErr={() => setLinkErr("")} onResolved={onResolved} onAdmin={goAdmin} onSwitchLang={switchLang} />; break;
    case "overview": view = <OverviewScreen t={t} res={res} onStart={() => { if (!startedAtRef.current) startedAtRef.current = new Date().toISOString(); if (!adminPreview) { try { Backend.formStarted && Backend.formStarted(res.code, true); } catch (e) {} } setStage("booker"); }} onExit={exitToCode} onSwitchLang={switchLang} />; break;
    case "booker":   view = <BookerScreen t={t} res={res} form={form} setForm={setForm} revisar={revisar} onBack={() => setStage("overview")} onNext={() => { setRevisar(false); pushDraft("docs"); setStage("docs"); }} onSwitchLang={switchLang} />; break;
    case "docs":     view = <DocsScreen t={t} res={res} form={form} setForm={setForm} revisar={revisar} onBack={() => setStage("booker")} onNext={() => { setRevisar(false); pushDraft("contact"); setStage("contact"); }} onSwitchLang={switchLang} />; break;
    case "contact":  view = <ContactScreen t={t} res={res} form={form} setForm={setForm} onBack={() => setStage("docs")} onNext={() => { pushDraft("rules"); setStage("rules"); }} onSwitchLang={switchLang} />; break;
    case "rules":    view = <RulesScreen t={t} onBack={() => setStage("contact")} onAccept={finish} onSwitchLang={switchLang} />; break;
    case "done":     view = <DoneScreen t={t} onEnter={onDoneEnter} />; break;
    case "bento":    view = <BentoScreen t={t} res={res} siblings={siblings} onSwitch={switchStay} firstName={firstName} emails={acctEmails()} onSwitchLang={switchLang} onLogout={onLogout} holdTour={doneToast} />; break;
    case "admin":    view = <AdminScreen t={t} adminEmail={adminEmail} onBack={leaveAdmin} onSwitchLang={switchLang} onPreviewGuest={previewGuest} onResetForm={resetGuestForm} onManualForm={manualForm} />; break;
    case "lt":       view = <LtGuestScreen t={t} token={boot.ltToken} onSwitchLang={switchLang} />; break;
    case "tile":     view = <TileDetail t={t} tileKey={tile} res={res} onBack={() => { window.location.hash = ""; }} />; break;
    default:         view = <LangScreen onPick={pickLang} />;
  }

  return (
    <div className="sp-stage">
      {adminPreview && stage !== "admin" && (
        <div style={{ position: "fixed", left: 0, right: 0, top: 0, zIndex: 70, display: "flex", alignItems: "center", justifyContent: "center", gap: 14,
          background: "rgba(62,63,63,.94)", backdropFilter: "blur(20px) saturate(120%)", padding: "9px 16px" }}>
          <span style={{ fontFamily: C.sans, fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: "#FAFAFA", fontWeight: 500 }}>
            {t.code === "es" ? "Vista del huésped" : "Guest view"}{res?.code ? " · " + res.code : ""}
          </span>
          <button onClick={exitPreview} className="sp-btn" style={{ background: "transparent", border: "1px solid rgba(250,250,250,.35)", borderRadius: 999,
            padding: "5px 13px", fontFamily: C.sans, fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "#FAFAFA", cursor: "pointer" }}>
            {t.code === "es" ? "Volver al panel" : "Back to panel"}
          </button>
        </div>
      )}
      <div style={adminPreview && stage !== "admin" ? { paddingTop: 38 } : undefined} key={stage + (tile || "") + (res?.id || "")}>{view}</div>
      {doneToast && <DoneLightbox t={t} onClose={() => setDoneToast(false)} />}
      {regFalla && <DoneLightbox t={t} falla={regFalla} onClose={() => setRegFalla(null)} />}
      {acctNudge && !acctOpen && res && stage === "bento" && (
        <AccountNudge t={t} onOpen={() => { setAcctNudge(false); setAcctOpen(true); }} onDismiss={dismissAcct} />
      )}
      {acctOpen && res && (
        <AccountModal t={t} emails={inviteEmail ? [inviteEmail] : acctEmails()} maxShare={cupoDe(res)} invited={!!inviteEmail}
          onClose={dismissAcct} onCreated={createAccount} />
      )}
    </div>
  );
}

Object.assign(window, { loadStore, saveStore });
ReactDOM.createRoot(document.getElementById("root")).render(<App />);
