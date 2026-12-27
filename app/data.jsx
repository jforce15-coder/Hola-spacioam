/* ============================================================
   SPACIO AM — GUEST APP · data layer
   tokens · i18n · demo data · rules · image map
   ============================================================ */

/* ---------- DESIGN TOKENS ---------- */
const C = {
  alabaster: "#FAFAFA",
  beige:     "#F5F3F0",
  beigeDeep: "#ECD1BD",
  taupe:     "#B2A193",
  tierra:    "#6F6867",
  earth:     "#938B8A",
  grisCalido:"#D8D4CE",
  negro:     "#3E3F3F",
  peach:     "#E9826A",
  white:     "#FFFFFF",
  serif: "'Valky','Cormorant Garamond',Georgia,serif",
  sans:  "'Montserrat','Helvetica Neue',Arial,sans-serif",
  ease:  "cubic-bezier(.22,.61,.36,1)",
};

/* ---------- EDITORIAL PHOTOGRAPHY ---------- */
const IMG = {
  living:   "assets/photos/living.jpeg",
  bedroom:  "assets/photos/bedroom.jpeg",
  nook:     "assets/photos/nook.jpeg",
  antigua:  "assets/photos/antigua.jpeg",
  rooftop:  "assets/photos/rooftop.jpeg",
  selfcare: "assets/photos/selfcare.jpeg",
  welcome:  "assets/photos/welcome-table.jpeg",
  weave:    "assets/photos/welcome-weave.jpeg",
  kitchen:  "assets/photos/kitchen.jpeg",
  morning:  "assets/photos/morning.jpeg",
};

/* FOTO INSTANTÁNEA (Hub, ds/velocidad.md, regla 3 · dic-2026): de cada foto de marca hay una previa de 20 px (~150 bytes) que
   viaja con el código y una copia rápida en assets/photos/rapidas (webp de 960 px, 6 veces más liviana). <Foto> (primitives.jsx)
   pinta la previa borrosa con el texto y la rápida aparece encima; si la rápida falla, se usa la original.
   Foto nueva en IMG: corre «python3 tools/fotos-rapidas.py» y pega aquí la línea que imprime (.github/fotos-instante.js avisa). */
const FOTO_PREVIA = {
  "antigua": "data:image/webp;base64,UklGRpYAAABXRUJQVlA4IIoAAAAQBACdASoUAA0APu1iqU2ppaQiMAgBMB2JYgCdMoACbmwW/NYBL9BJcAD+rMj7gVNaQOsj3ltxSaS7CRDJupxDSfo22WednEMoJTiQ6hUc/9SJvu03opWKrlk32RTR4QA6pPAdOgWPpxaZXCn3iJJVEObLodhxv+9SkS1HhlfnzOKcCndPgZXCAAA=",
  "bedroom": "data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAACQAwCdASoUAA0APu1iqU2ppaOiMAgBMB2JQBOgAwrpY0m/3KXAAP7qwi5/5kYXVG1q0g5/0ybuJkf8q0prhoJzNsZK+mnWezD47GqHtYlwLm73RtLIhYp+6X2vCPvrmqlFRzJfnfrugywXynBvjAAA",
  "kitchen": "data:image/webp;base64,UklGRpQAAABXRUJQVlA4IIgAAADQAwCdASoUAA0APu1iqU2ppaOiMAgBMB2JZACdABh39+Qs8kmTfAAA/sccmDwhomKzzg2NarzaGOCyHFPHVH57EDHi+dDsO3qzBwE3TuPfrvlnXHHA+rVMhljWTHeC82R9+HlhNpJmxvGSB5y4JTPk8b7dmMqkpoT26IV9a3W5XGdjYGkPYAAA",
  "living": "data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAAAwBACdASoUAA0APu1iqU2ppaOiMAgBMB2JYgCdMoRwABy3YVsuzFhVo4AA4cDOZkk7UuZGPxGs6n2fqZEV+R+HZpx+7Gd2gdQQOwsAaQ9tpuFxgnLRHSniC+xuE9PH+DWn2Sy8t37386EaXuy4vlLcCwx5qvaAAAA=",
  "morning": "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAADwAwCdASoUAA0APu1iqk2ppaQiMAgBMB2JYgCdMoAC8M6tj2/sH6XgAPwrFI29KtyLw/dksk6OObSHzV8oOe+rBPi/I0SX+qsDpQjhL3vl+2cMhU1BDU2Jb1dvR+S+nHRFnkpVYsmVpBPpweHgDWlc/YFqSJ7qxQAAAA==",
  "nook": "data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAADwAwCdASoUAA0APu1iqU2ppaOiMAgBMB2JQBWF4AA5QdyffRuXGpeAAP7wFmAnuUF5gmjfoPMtgC45et8QXIBt1HqIkBYJqtKXCEFAAS98gPDMxLKuB5Jf6Y33DKdoxW+JwB6Kkskx9cEBSvGfMY3yQNeqDEEAAAA=",
  "rooftop": "data:image/webp;base64,UklGRpIAAABXRUJQVlA4IIYAAADwAwCdASoUAA0APu1iqU2ppaOiMAgBMB2JYgCdMoR3ACGnD/RDZdlgAP6bGPEzACl3hvvulfpLxcvL0A65kDmV7H+iNsGQ1ScZc4NIlHLZoQnqEvPcKfhbgpH6k7Y4pW9VfUIzEDM+p+0umJ5o9X4ESO8c/dYWnIEkRc6qOrwtRHWvUeIAAA==",
  "selfcare": "data:image/webp;base64,UklGRn4AAABXRUJQVlA4IHIAAADwAwCdASoUAA0APu1iqU2ppaOiMAgBMB2JQBOmUI4AAyEG8TfCTNroAPz6AVjwZQRhm4nVw3guAeouiExNbeEJEI5hrfJmHyeGeJIZ7aBakUeE8TPeyxycmjfr3t8+q6GTdjHq6zYYx+I083xOHpa2AAA=",
  "welcome-table": "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAAAQBACdASoNABQAPu1iqU2ppaQiMAgBMB2JYgCdMoRwAB6DSCikr4u8IAD+6sPFe4563iqluWOxQBz/I32t5DO7vbNABg9E4sCCZoUwwbGp9LvB/pJZ4wnqt1n+Kh9eJei4IDPjE7oA5hd6bHX8XOhnY4LhK3mtXAAAAA==",
  "welcome-weave": "data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAACQAwCdASoUAA0APu1iqU2ppaOiMAgBMB2JZgCdABRdSg5nm9FQAP5as3lmVVCsKb2RVEyDEuZVaVweMjB/o+gbLoJNARJ67cAELiZfrgebuJwj9Y53Y9gp5ETKKfMGj9T/hrIRYTX80GtSBErUY3Sca62Egg9ENIAAAA==",
};
const FOTO_RUTA = /^assets\/photos\/([a-z-]+)\.jpeg$/;
function fotoPrevia(src) { const m = FOTO_RUTA.exec(src || ""); return (m && FOTO_PREVIA[m[1]]) || ""; }
function fotoRapida(src) { const m = FOTO_RUTA.exec(src || ""); return m && FOTO_PREVIA[m[1]] ? "assets/photos/rapidas/" + m[1] + "-960.webp" : src; }

/* Hero photo per stay. Priority:
   1) admin-set high-res photo URL for the property (Propiedades tab) — used
      directly as <img src>, no re-encode, so it stays full resolution.
   2) generic on-brand fallback. */
const HERO_GENERIC = IMG.morning;
function resPhoto(res) {
  // BENTO — foto genérica de marca (o la que el admin fije). Nunca el thumbnail.
  try {
    const pi = (window.loadPropInfo ? window.loadPropInfo() : {})[res && res.propertyName] || {};
    if (pi.photoUrl && /^https?:\/\//.test(pi.photoUrl)) return pi.photoUrl;
  } catch (e) {}
  return HERO_GENERIC;
}
/* OVERVIEW ("Encontramos tu estancia") — foto genérica de marca, distinta a la
   del bento y NO ligada a un espacio específico (detalle de bienvenida), para
   no dar a entender que se ofrece un alojamiento distinto al reservado. */
const HERO_OVERVIEW = IMG.welcome;
function resListingPhoto(res) {
  return HERO_OVERVIEW;
}
function resName(res) {
  return (res && (res.propertyShort || res.propertyName || res.apartment)) || "Spacio AM";
}
/* Title-case a person's name: first letter of each word up, rest down (MARTIN → Martin) */
function titleCaseName(s) {
  return String(s || "").toLowerCase().replace(/(^|[\s'’-])([a-záéíóúñü])/g, (m, p, c) => p + c.toUpperCase());
}

/* ---------- ADMIN-CONFIGURABLE SETTINGS ---------- */
const ADMIN_SETTINGS = {
  currency: "$",
  // documents are purged automatically this many months after checkout
  docRetentionMonths: 3,
};
const money = (v) => `${ADMIN_SETTINGS.currency}${Number(v).toLocaleString()}`;

/* ---------- COUNTRY DIAL CODES (default Guatemala +502) ---------- */
const DIAL_CODES = [
  { code: "+502", iso: "GT", name: "Guatemala" },
  { code: "+1",   iso: "US", name: "USA / Canadá" },
  { code: "+52",  iso: "MX", name: "México" },
  { code: "+503", iso: "SV", name: "El Salvador" },
  { code: "+504", iso: "HN", name: "Honduras" },
  { code: "+505", iso: "NI", name: "Nicaragua" },
  { code: "+506", iso: "CR", name: "Costa Rica" },
  { code: "+507", iso: "PA", name: "Panamá" },
  { code: "+57",  iso: "CO", name: "Colombia" },
  { code: "+58",  iso: "VE", name: "Venezuela" },
  { code: "+51",  iso: "PE", name: "Perú" },
  { code: "+56",  iso: "CL", name: "Chile" },
  { code: "+54",  iso: "AR", name: "Argentina" },
  { code: "+55",  iso: "BR", name: "Brasil" },
  { code: "+34",  iso: "ES", name: "España" },
  { code: "+44",  iso: "GB", name: "Reino Unido" },
  { code: "+33",  iso: "FR", name: "Francia" },
  { code: "+49",  iso: "DE", name: "Alemania" },
  { code: "+39",  iso: "IT", name: "Italia" },
];
// sorted longest-first so "+502" matches before "+50" / "+5"
const DIAL_CODES_SORTED = [...DIAL_CODES].sort((a, b) => b.code.length - a.code.length);

/* ---------- i18n ---------- */
const T = {
  es: {
    code: "es", label: "Español",
    chooseLang: "Elige tu idioma",
    slogan: "Hay espacios donde despertar se siente como un sueño.",
    reservationTitle: "Tu código de reserva",
    reservationSub: "Lo encuentras en el mensaje que te enviamos a través de la plataforma. Con él preparamos todo para tu llegada.",
    reservationPh: "Ej. HM54HBZMKH",
    codeHelp: "Tu código de reserva lo recibes por correo o mensaje al confirmar tu reserva en la plataforma (Airbnb, Booking, etc.). Suele tener entre 8 y 10 letras y números. Si no lo encuentras o no funciona, escríbenos y con gusto te ayudamos.",
    validate: "Validar reserva", validating: "Validando…",
    notFound: "No encontramos esa reserva. Revisa el código o escríbenos.",
    seekTitle: "Tu reserva podría ser muy reciente",
    seekBody: "Todavía no aparece en nuestro sistema. Si reservaste hace poco, buscarla en vivo suele resolverlo. También vale revisar que el código esté completo.",
    seekCta: "Encontrar mi reserva",
    seekEta: "Tiempo estimado:", seekEtaQuick: "unos 30 segundos", seekEtaWide: "1 a 2 minutos",
    seekCodeLabel: "Código ingresado",
    seekRunningTitle: "Buscando tu reserva",
    seekRunningBody: "Estamos consultando la plataforma donde reservaste. Suele tardar menos de lo estimado.",
    seekElapsed: "Transcurrido:", seekRemaining: "Faltan", seekAlmost: "Casi listo…",
    seekDontClose: "No cierres esta ventana mientras buscamos.",
    seekAutoBody: "Un momento: estamos trayendo tu reserva desde la plataforma donde reservaste. Puede tardar unos segundos.",
    seekWiderTitle: "Aún no aparece",
    seekWiderBody: "Buscamos entre las reservas de los próximos días y no está. Podemos ampliar la búsqueda a los próximos dos meses.",
    seekWiderCta: "Ampliar la búsqueda",
    seekNoneTitle: "No pudimos encontrarla",
    seekNoneBody: "Revisa que el código esté tal como aparece en tu confirmación — sin espacios y con todas sus letras. Si está correcto, notifícanos el problema aquí y el equipo lo revisa con tu código de referencia.",
    seekBackToCode: "Revisar mi código", seekClose: "Cerrar",
    seekFullTitle: "Estamos recibiendo muchas búsquedas",
    seekFullBody: "Tu reserva puede tardar unos 10 minutos en aparecer. Intenta otra vez o escríbenos por el chat de tu reserva.",
    seekSlowTitle: "La búsqueda tardó más de lo normal",
    seekSlowBody: "No alcanzamos a terminar. Suele funcionar al segundo intento — tu reserva no se pierde.",
    seekOfflineTitle: "No pudimos conectar",
    seekOfflineBody: "Revisa tu conexión e inténtalo otra vez. Si sigue igual, notifícanos el problema y el equipo lo resuelve con tu código de referencia.",
    seekRetryCta: "Intentar de nuevo",
    seekContact: "Notificar problema al host",
    seekReportTitle: "Aviso enviado",
    seekReportBody: "Ya notificamos al equipo con tu código de referencia. Estamos revisándolo y te contactaremos en breve. Puedes volver a intentar en unos minutos.",
    seekReportSending: "Enviando aviso…",
    seekFailTitle: "El aviso no salió",
    seekFailBody: "No pudimos avisarle al equipo. Escríbenos por el chat de tu reserva y mándanos este código; por ahí te ayudamos.",
    seekFailRetry: "Enviar otra vez",
    seekReportRef: "Referencia",
    seekTryAgainLater: "Intentar de nuevo",
    linkExpired: "Ese enlace ya venció. Escribe tu código de reserva para entrar.",
    linkInvalid: "Ese enlace no es válido. Escribe tu código de reserva para entrar.",
    segInvoiceDone: "Marcar resuelta",
    alertsTitle: "Pendientes",
    alertInvoices: (n) => n === 1 ? "1 factura pendiente" : `${n} facturas pendientes`,
    alertIncidents: (n) => n === 1 ? "1 error pendiente de revisión" : `${n} errores pendientes de revisión`,
    alertRequests: (n) => n === 1 ? "1 solicitud sin responder" : `${n} solicitudes sin responder`,
    alertStale: "Reservas sin actualizar",
    alertStaleSub: "La última sincronización fue hace más de 45 minutos",
    alertExpand: (n) => `Ver las ${n}`,
    alertMute: "Silenciar",
    alertCollapse: "Agrupar",
    searchPlaceholder: "Buscar reserva, huésped o propiedad…",
    searchResv: "Reservas", searchProps: "Propiedades",
    searchEmpty: "Sin resultados.", searchOpen: "Abrir",
    alertShow: (n) => n === 1 ? "1 notificación" : `${n} notificaciones`,
    alertStaleCta: "Actualizar ahora",
    alertGoTo: "Ver",
    alertAllClear: "Todo al día",
    segIncTitle: "Problemas por resolver",
    segIncNote: "Huéspedes que no encontraron su reserva, o que fallaron 2 veces con la foto de su documento. La alerta se cierra sola si la reserva aparece o si el huésped termina su registro.",
    segIncEmpty: "Sin problemas pendientes.",
    segIncCode: "Código que ingresó el huésped",
    segIncReg: "Registro sin reserva en Hospitable", segIncRecep: "El registro no salió a la recepción", segIncDoc: "Documento sin leer · reserva",
    segIncMotivo: { invalid: "La foto no se pudo leer", notId: "La foto no parecía un documento", servicio: "El lector de documentos falló", tope: "Se llegó al tope de lecturas de esta hora", red: "Se cortó la conexión" },
    segIncLink: "Vincular a una reserva",
    segIncLinkHint: "Elige la reserva real. La alerta se archiva y el error queda registrado para análisis.",
    segIncLinkCta: "Vincular",
    segIncDismiss: "Descartar",
    segIncSearch: "Buscar por código, nombre o propiedad",
    segFreqTitle: "Errores frecuentes de huéspedes",
    segFreqNote: "Incidencias ya vinculadas, agrupadas por tipo de error. Sirven para encontrar patrones y mejorar el flujo.",
    segFreqEmpty: "Aún no hay errores registrados.",
    segFreqTyped: "Ingresó", segFreqReal: "Reserva real",
    errCodigoIncompleto: "Código incompleto",
    errCaracterConfundido: "Carácter confundido",
    errOrdenInvertido: "Orden invertido",
    errCodigoDistinto: "Código distinto",
    errReservaNoSincronizada: "Reserva no sincronizada",
    errOtro: "Otro",
    expired: "Esta reserva ya ha vencido. El acceso a tu espacio está disponible hasta 10 días después del checkout. Si necesitas algo, escríbenos.",
    alreadyDone: "Bienvenido de vuelta — tu registro ya está completo.",
    pickResTitle: "Tus reservas", pickResSub: "Selecciona la estancia que quieres ver.",
    nights: "noches", guests: "huéspedes", people: "personas", upTo: "hasta",
    foundTitle: "Encontramos tu estancia",
    property: "Alojamiento", checkin: "Check-in", checkout: "Check-out", capacity: "Capacidad",
    startForm: "Comenzar registro",

    /* stepped flow labels */
    stepBooker: "Reserva", stepDocs: "Documentos", stepContact: "Contacto", stepRules: "Normas", stepDone: "Listo",

    /* booker (who is reserving) */
    bookerTitle: "¿Quién realiza esta reserva?",
    bookerSub: "Cuéntanos si tú te hospedas o si reservas a nombre de otra persona.",
    bookerSelf: "Yo me hospedaré",
    bookerSelfDesc: "Eres huésped de esta estancia.",
    bookerThird: "Reservo a nombre de alguien más",
    bookerThirdDesc: "No te hospedarás; gestionas la reserva para otra persona.",
    managerTitle: "Datos de la persona encargada",
    managerSub: "Como no te hospedarás, no cuentas dentro de la capacidad del alojamiento. Solo necesitamos tu documento y contacto.",
    managerNote: "Esta persona no ocupa un lugar dentro de la capacidad máxima del alojamiento.",

    /* guests + docs */
    guestsTitle: "Documentos de los huéspedes",
    guestsSub: "Primero validamos la identidad de cada huésped. Después pediremos los datos de contacto.",
    howMany: "¿Cuántas personas se hospedan en total?",
    capacityNote: "Este alojamiento admite hasta",
    capacityReserva: "Tu reserva es para",
    capacityReached: "Es el máximo de personas para tu reserva. Si se hospedan más, escríbenos por el chat de tu reserva antes de llegar.",
    mismatchTitle: "Antes de subir los documentos",
    regReminderBase: "Es indispensable registrar a todas las personas que ingresarán al alojamiento. El ingreso de personas no registradas puede tener consecuencias que afecten tu proceso de ingreso — administración puede restringir el acceso y aplicar multas.",
    regReminderMatch: "Registraste el mismo número de huéspedes que indica tu reserva, así que estás cubierto para el ingreso.",
    regReminderMismatch: "Tu reserva en la plataforma indica {res} huésped(es) y registraste {n}. Mientras se respete la capacidad no hay problema de nuestro lado, pero te recomendamos actualizar el número en tu reserva de la plataforma una vez que termines de llenar este formulario.",
    docsSub: "Sube el documento de cada huésped. Lo leeremos automáticamente y podrás confirmar o corregir los datos antes de continuar.",
    faltaNumero: "Escribe otra vez el número de identificación: no lo guardamos en este teléfono.",
    allDocsRequired: "Valida el documento de cada huésped para continuar.",
    guestN: "Huésped", main: "principal", manager: "encargado",
    driverN: "Conductor", passengerN: "Acompañante", driversHowMany: "¿Cuántas personas irán manejando?",
    driversNote: "Por la capacidad de este alojamiento, solo necesitamos el documento de quienes irán manejando. Del resto basta con el nombre completo.",
    passengerName: "Nombre completo del acompañante", allDriversRequired: "Valida el documento de cada conductor y completa los nombres para continuar.",
    fullName: "Nombre completo", idNumber: "Número de identificación",
    uploadDoc: "Subir documento", changeDoc: "Cambiar documento", reading: "Leyendo documento…",
    takePhoto: "Tomar foto", chooseFile: "Subir archivo",
    docsAllGuestsWarn: "Sube el documento de cada persona que se hospedará. Administración puede restringir el ingreso de personas no registradas y aplicar multas por su acceso.",
    autoFilled: "Datos leídos del documento", confirmData: "Confirma que coincidan con el documento.",
    docInvalid: "No logramos leer el documento en esta foto. Puedes seguir con ella: escribe tú el nombre y el número.",
    docServicio: "Nuestro lector de documentos no está respondiendo; no es tu foto. Sigue con ella y escribe tú el nombre y el número.",
    docTope: "Por ahora no podemos leer más fotos automáticamente; no es tu foto. Sigue con ella y escribe tú el nombre y el número.",
    docRed: "Se cortó la conexión mientras leíamos tu foto. Sigue con ella y escribe tú el nombre y el número, o intenta de nuevo con mejor señal.",
    docInvalid2: "Seguimos sin poder leerlo. Sigue con esta foto y escribe tú el nombre y el número, o toma otra más de cerca y sin sombras.",
    docRetake: "Tomar otra foto", readingDeep: "Leyendo con más detalle…",
    docTips: "Buena luz · sin reflejos · documento completo dentro del recuadro",
    docManualLabel: "Escribe los datos del documento",
    docNotId: "La imagen no parece un documento de identidad. Sube una foto de tu DPI, pasaporte o licencia.",
    docFallbackTitle: "Vamos a resolverlo juntos",
    docFallbackBody: "Intentamos leer tu documento varias veces y no lo logramos con claridad. No te preocupes — puedes tomar una última foto nítida, o usar la que ya subiste y escribir el nombre y número tú mismo. En ambos casos usamos la foto que subiste.",
    docFallbackUpload: "Tomar una foto clara",
    docFallbackManual: "Usar esta foto y escribir los datos",
    docFallbackTip: "Consejo: buena luz, sin reflejos y el documento completo dentro del recuadro.",
    retry: "Intentar de nuevo",
    encryption: "Cifrado de extremo a extremo. Solo el equipo autorizado puede acceder a tus documentos, y se eliminan automáticamente un tiempo después de finalizada tu reserva.",

    /* contact */
    contactTitle: "Datos de contacto",
    contactSub: "Solo necesitamos un contacto del huésped principal. No pedimos el teléfono de cada huésped.",
    mainGuestContact: "Huésped principal",
    email: "Correo electrónico", phone: "Teléfono", emergency: "Teléfono de emergencia",
    emergencyHint: "Un número distinto al tuyo, por si necesitamos avisar a alguien.",
    phoneHint: "Selecciona el código de país. Por defecto +502.",

    /* rules */
    rulesTitle: "Normas de convivencia",
    rulesSub: "Nuestro deseo es que cada estadía se sienta como un descanso profundo. Léelas con calma.",
    finesTitle: "Cuadro de sanciones",
    finesSub: "Montos aplicables según el caso. Queremos que todos disfruten de la misma calma.",
    finesTopSub: "Estas son las más frecuentes. Puedes ver el cuadro completo si lo deseas.",
    finesExpand: "Ver todas las sanciones", finesCollapse: "Ver menos",
    downloadFull: "Descargar versión completa",
    downloadNote: "Opcional. No necesitas descargarla para aceptar.",
    acceptUnified: "Al continuar, confirmas que leíste y aceptas las normas de convivencia y el cuadro de sanciones de Spacio AM.",
    acceptAndFinish: "Aceptar y finalizar registro", sending: "Enviando…",
    reparacion: "+ reparación", upToWord: "hasta", perGuestNight: "por huésped / noche",
    lateCheckoutFine: "1 noche + reservas perdidas",

    /* done */
    regFallaTitle: "Tu registro no salió",
    regFallaBody: "No pudimos confirmar tu reserva. Escríbenos por el chat de tu reserva y te ayudamos a terminarlo.",
    regDudaTitle: "No pudimos confirmar tu registro",
    regDudaBody: "Envíalo otra vez; si ya nos había llegado, no se duplica. Si sigue sin salir, escríbenos por el chat de tu reserva.",
    regReenviar: "Enviar otra vez", regReenviando: "Enviando…",
    doneTitle: "Todo listo",
    doneSub: "Tu registro fue enviado. El corazón ya empezó a sentir que este viaje está por empezar.",
    doneQuote: "Nos llena de emoción la posibilidad de compartir este espacio contigo.",
    enterSpace: "Entrar a tu espacio",
    doneNextLabel: "Un paso más",
    doneNextTitle: "Todo lo que necesitas saber ya te está esperando.",
    doneNextBody: "Al entrar a tu espacio encontrarás, en un solo lugar:",
    doneNextItems: [
      ["checkin", "Check-in y check-out", "Cómo entrar paso a paso, códigos y horarios"],
      ["parqueo", "Parqueo", "Dónde estacionar y cómo ingresar"],
      ["wifi", "WiFi", "Red y contraseña"],
      ["amenities", "Amenidades y manual", "Todo lo que puedes disfrutar"],
    ],
    doneNextFoot: "Te recomendamos revisarlo antes de tu llegada.",
    ckPulse: "Empieza aquí",
    acctNudge: "Guarda tu acceso",
    acctNudgeSub: "Entra sin escribir tu código la próxima vez",
    acctNudgeCta: "Crear",
    alertHide: "Ocultar por ahora",
    alertKill: "Eliminar permanentemente",
    alertKillHint: "Se archiva en la hoja y no vuelve a aparecer.",

    /* account popup */
    acctTitle: "¿Quieres guardar tu acceso?",
    acctSub: "Crea un usuario para ingresar fácilmente en el futuro, sin necesidad de recordar tu número de reserva. Además, podrás invitar a tus acompañantes para que tengan su propia cuenta.",
    acctYes: "Sí, crear usuario", acctNo: "Ahora no",
    acctChooseEmail: "Elige tu usuario", acctChooseEmailSub: "Usaremos uno de los correos que nos diste.",
    acctPassword: "Crea una contraseña", acctPasswordPh: "Mínimo 6 caracteres",
    acctCreate: "Crear usuario", acctCreated: "Usuario creado",
    shareTitle: "¿Compartir el acceso?",
    shareSub: "Puedes invitar a otras personas para que también vean esta sección. Les enviaremos un correo para crear su contraseña.",
    shareYes: "Sí, compartir", shareNo: "No, gracias",
    shareEmailsTitle: "Correos de los invitados",
    shareEmailsSub: "Hasta {n} personas según la capacidad del alojamiento.",
    shareSend: "Enviar invitaciones", shareSent: "Invitaciones enviadas",
    shareSentDesc: "Les pedimos crear su contraseña para acceder a toda la información.",
    close: "Cerrar", finishAcct: "Listo",

    /* switcher / misc */
    switchStay: "Cambiar de estancia", yourStays: "Tus estancias",

    /* ADMIN panel */
    adminTitle: "Control de registros",
    adminSub: "Formularios de check-in de tus alojamientos, sincronizados con Hospitable.",
    adminToday: "Hoy", adminTomorrow: "Mañana", adminDayAfter: "Pasado mañana", adminUpcoming: "Próximos",
    adminYesterday: "Ayer", adminNext3: "Siguientes 3 días", adminLast3: "Últimos 3 días",
    adminAll: "Todos", adminRange: "Rango de fechas", adminFrom: "Desde", adminTo: "Hasta", adminApply: "Aplicar", adminClear: "Limpiar",
    adminQuick: "Vista rápida", adminStatusFilter: "Estado", adminPropertyFilter: "Propiedad", adminAllProps: "Todas las propiedades",
    adminOnlyPending: "Solo pendientes", adminOnlyDone: "Solo completados", adminBoth: "Todos los estados",
    /* admin login */
    adminLoginTitle: "Acceso de administración", adminLoginSub: "Ingresa con tu correo y contraseña.",
    adminLoginEmail: "Correo electrónico", adminLoginPass: "Contraseña", adminLoginBtn: "Ingresar",
    adminLoginErr: "Correo o contraseña incorrectos.", adminLoginHint: "Acceso restringido a Spacio AM.",
    /* backend / hospitable connection */
    hospTitle: "Conexión del backend", hospConnected: "Backend conectado · datos en vivo", hospDisconnected: "Sin backend · mostrando datos de demostración",
    hospConnect: "Conectar", hospDisconnect: "Desconectar", hospManage: "Gestionar conexión",
    hospEndpoint: "URL del Web App (Google Apps Script)", hospEndpointPh: "https://script.google.com/macros/s/…/exec",
    hospTest: "Probar conexión", hospTesting: "Probando…", hospOk: "Conexión exitosa", hospFail: "No se pudo conectar. Revisa la URL.",
    hospSave: "Guardar y conectar",
    hospNote: "Las reservas se obtienen de Hospitable a través del backend (API REST). El token vive en el servidor, nunca en el navegador.",
    hospSyncing: "Sincronizando reservas…",
    adminFilterNote: "Se filtra por fecha de check-in.",
    adminStatusDone: "Completo", adminStatusPending: "Pendiente",
    adminComplete: "completos", adminPending: "pendientes",
    adminGuest: "Huésped de la reserva", adminCheckinCol: "Check-in", adminStatusCol: "Estado",
    adminView: "Ver resumen", adminDownload: "Descargar", adminResend: "Reenviar correo",
    adminResent: "Enviado a", adminResending: "Enviando…", adminResendFail: "No se pudo enviar. Revisa el backend.", adminNoDocs: "Documentos aún no recopilados.", adminEmpty: "No hay reservas en este rango.",
    adminDoneElsewhere: "Este registro se completó desde otro dispositivo. Los datos y documentos están guardados en la base de datos (hoja ‘Formularios’/‘Huespedes’ y carpeta de Drive).",
    sumViewDoc: "Ver documento", sumOpenFolder: "Abrir carpeta de documentos",
    adminSyncNote: "Reservas obtenidas de Hospitable", adminSeeded: "Demo", adminRefreshNow: "Actualizar",
    adminSyncAll: "Sincronizar todo", adminSyncAllHint: "Sincroniza los próximos 6 meses. Tarda varios minutos; úsalo solo si falta una reserva lejana.",
    hospSyncingQuick: "Actualizando próximos 5 días…",
    adminAssignedTo: "Recepción asignada",
    /* stations / estaciones */
    tabRegistros: "Registros", tabEstaciones: "Contactos",
    tabPropiedades: "Propiedades", tabSeguimiento: "Seguimiento", tabAccesos: "Accesos",
    accSub: "Como administrador principal, puedes crear accesos para otros administradores.",
    accNew: "Nuevo acceso de administrador", accEmail: "Correo", accPass: "Contraseña (mín. 6)", accCreate: "Crear acceso",
    accCurrent: "Accesos actuales", accPrimary: "Administrador principal", accRemove: "Eliminar",
    accAdded: "Acceso creado", accRemoved: "Acceso eliminado", accDup: "Ese correo ya tiene acceso.",
    accEmailErr: "Ingresa un correo válido.", accPassErr: "La contraseña debe tener al menos 6 caracteres.",
    piTitle: "Información de propiedades", piSub: "Configura parqueo, WiFi, tipo de cerradura y tipo de propiedad de cada alojamiento.",
    piParking: "Parqueo", piHasParking: "¿Tiene parqueo?", piYes: "Sí", piNo: "No", piParkNumber: "Número de parqueo",
    piParkOption: "¿Hay opción de parqueo?", piParkOwn: "Propia", piParkThird: "De tercero", piParkLink: "Enlace de pago", piParkExtInfo: "Información del parqueo externo",
    piWifi: "WiFi", piWifiNet: "Red", piWifiPass: "Contraseña", piWifiBackup: "Red y contraseña de respaldo", piWifiBackupNote: "Solo se muestra si el huésped inicia el troubleshooting.",
    piLock: "Tipo de cerradura", piLockSmart: "Smart lock", piLockBox: "Caja de seguridad", piLockKey: "Llave", piLockOther: "Otro", piSmartBrand: "Marca",
    piType: "Tipo de propiedad", piTypeApt: "Apartamento en edificio", piTypeCondo: "Casa en condominio", piTypeOff: "Propiedad fuera de condominio",
    piContact: "Contacto (recepción)", piContactNote: "A estos correos se envía el formulario completado de esta propiedad.",
    piInstructions: "Instrucciones generales", piInstructionsNote: "Aplican a todo el edificio, condominio o región. Editar aquí actualiza lo que ve el huésped en su check-in.",
    piCheckinNote: "Nota de check-out (dónde dejar la tarjeta o llave y el costo de reposición si no se devuelve)",
    piPhotoUrl: "Foto del alojamiento (URL)",
    piPhotoNote: "Pega el enlace del anuncio (Airbnb, Booking) o una URL de imagen directa. Usamos la imagen en alta resolución.",
    piSave: "Guardar", piSaved: "Guardado",
    segTitle: "Seguimiento", segPending: "Registros pendientes de hoy", segInvoices: "Facturas solicitadas", segDayReq: "Solicitudes de día adicional", segEarly: "Early check-in / permiso de maletas",
    segDeadline: "Vence", segNone: "Sin pendientes", segMarkDone: "Marcar hecho", segUpload: "Cargar factura", segEmpty: "Nada por aquí por ahora.",
    segReqEarly: "Early check-in", segReqLate: "Late check-out", segReqDay: "Noche adicional", segReqLuggage: "Permiso de maletas",
    segSuggestions: "Sugerencias de huéspedes",
    segApprove: "Aprobar", segReject: "Rechazar", segDelete: "Borrar", segApproved: "Aprobado", segRejected: "Rechazado",
    segResolveSent: "Huésped notificado por correo", segResolveNoEmail: "Sin correo del huésped", segDeleteConfirm: "¿Borrar esta solicitud? No se notifica al huésped.", segResolving: "Enviando…",
    storTitle: "Documentos almacenados", storStored: "Documentos guardados", storOldest: "Documento más antiguo",
    storAge: "Antigüedad", storDays: "días", storRetention: "Retención", storMonths: "meses", storNextPurge: "Próxima purga automática", storNone: "Sin documentos almacenados por ahora.",
    segInvoiceReady: "Marcar lista y avisar", segInvoiceSending: "Enviando…", segInvoiceSent: "Huésped avisado",
    stTitle: "Contactos", stSub: "Asigna a cada propiedad los correos y teléfonos que recibirán el formulario completado.",
    stEmail1: "Correo 1", stEmail2: "Correo 2", stPhone1: "Teléfono 1", stPhone2: "Teléfono 2",
    stSave: "Guardar", stSaved: "Guardado", stEmpty: "No hay propiedades para mostrar.", stLoading: "Cargando propiedades…",

    /* SUMMARY document */
    sumTitle: "Resumen de registro", sumBooking: "Reserva", sumProperty: "Alojamiento", sumBookedBy: "Quién reservó",
    sumBookerSelf: "El huésped principal realizó la reserva",
    sumBookerThird: "Reserva gestionada por un tercero (no se hospeda)",
    sumManager: "Persona encargada", sumGuests: "Huéspedes registrados", sumGuest: "Huésped",
    sumContact: "Contacto", sumEmergency: "Emergencia", sumRules: "Normas de convivencia",
    sumRulesAccepted: "Aceptadas al finalizar el registro", sumDocs: "Documentos de identidad",
    sumWatermark: "Documentación de registro", sumGenerated: "Generado",
    sumSendTo: "Enviar a", sumPrint: "Descargar PDF", sumClose: "Cerrar", sumNoImage: "Sin imagen (datos manuales)",

    requiredFields: "Completa los campos requeridos antes de continuar.", bookerPick: "Elige una opción para continuar.",
    editManual: "Escribir datos manualmente",
    back: "Atrás", next: "Siguiente", continue: "Continuar", understand: "Entiendo, continuar",
    hello: "Hola", yourStay: "Tu estancia", logout: "Salir",
    bentoSub: "Todo lo que necesitas para sentirte en casa, en un solo lugar.",
    copy: "Copiar contraseña", copied: "Copiado",

    fineNames: {
      noise:      "Ruido excesivo, fiesta o after party",
      extraGuest: "Huésped adicional no declarado",
      lateCheckout:"Check-out tardío",
      alcohol:    "Consumo de alcohol en áreas comunes",
      smoking:    "Fumar en zona no autorizada / colilla desechada (cada una)",
      trash:      "Basura mal manejada (sin bolsa, sin clasificar o en pasillos)",
      doors:      "No cerrar puertas peatonales o portones",
      strangers:  "Permitir el ingreso de personas desconocidas",
      delivery:   "Ingreso de repartidores al edificio",
      damage:     "Daño o mal uso de instalaciones o mobiliario",
      amenityUse: "Uso no autorizado de amenidades o área social",
      toilet:     "Objetos arrojados al inodoro (daño a tuberías)",
      throwing:   "Arrojar objetos o basura por balcón o ventana",
      speeding:   "Exceso de velocidad en el parqueo",
      pets:       "Mascota no autorizada",
      lights:     "Dejar luces encendidas en áreas comunes",
      content:    "Producción o contenido comercial no autorizado (incl. adultos)",
      grave:      "Armas, sustancias ilícitas o reincidencia en faltas",
      other:      "Cualquier otra falta no corregida tras aviso",
    },
    fineGroupNames: {
      convivencia: "Convivencia, ruido y ocupación",
      humo:        "Humo y basura",
      seguridad:   "Seguridad y accesos",
      danos:       "Daños a la propiedad y áreas comunes",
      contenido:   "Producción de contenido",
      graves:      "Faltas graves",
      general:     "General",
    },

    ckInstructions: "Instrucciones de llegada", ckAddress: "Dirección", ckFloor: "Piso", ckUnit: "Unidad", ckHowToArrive: "Cómo llegar", ckMaps: "Google Maps", ckWaze: "Waze", ckArrival: "Al llegar", ckContactName: "Te recibe", ckCodeNote: "El acceso es con código digital. Encontrarás tu código en la misma plataforma donde hiciste la reserva (Airbnb, Booking, etc.).", ckCheckoutTitle: "Tu check-out", ckCheckoutSteps: ["Avísanos en el momento de tu salida.", "Deja la tarjeta o llave en el mismo lugar donde las encontraste al ingresar.", "Nuestro equipo de limpieza llega a las 11:00 a.m. para preparar el espacio."], ckCheckoutFee: "Una tarjeta o llave no devuelta tiene un costo de reposición de $50.",
    ckEarlyLate: "¿Necesitas ajustar tus horarios?", ckEarly: "Solicitar early check-in", ckLate: "Solicitar late check-out", ckFlexNote: "Estas opciones no garantizan el ingreso o salida anticipada; las coordinamos según disponibilidad.",
    ckEarlyIntro: "Nuestro check-in estándar es a las 3:00 p.m. No podemos garantizar el ingreso anticipado, pero tenemos estas opciones para ti:",
    ckLateIntro: "Nuestra salida estándar es a las 11:00 a.m. No podemos garantizar la salida tardía, pero tenemos estas opciones:",
    ckSelectOpt: "Selecciona la opción que prefieras", ckBack: "Volver",
    ckEO1t: "Early check-in (sujeto a disponibilidad)", ckEO1d: "Si el apartamento no está ocupado la noche anterior, podríamos ofrecerlo sin costo. Lo confirmamos hasta las 10:00 p.m. del día previo y te avisamos por correo.",
    ckEO2t: "Almacenamiento de equipaje", ckEO2d: "A partir de las 12:00 p.m. guardamos tus pertenencias sin costo para que empieces a disfrutar. Avísanos al llegar al edificio.",
    ckEO3t: "Noche adicional", ckEO3d: "Reserva la noche anterior para ingresar a la hora que desees, sin restricciones.",
    ckLO1t: "Almacenamiento de equipaje", ckLO1d: "Guardamos tus pertenencias en el apartamento hasta las 2:00 p.m. sin costo. Todo debe estar empacado y fuera del camino para el equipo de limpieza.",
    ckLO2t: "Noche adicional", ckLO2d: "Reserva una noche extra para salir a tu conveniencia.",
    ckSentEarly: "Programamos la verificación de disponibilidad. Recibirás un correo la noche anterior (hacia las 10:00 p.m.) confirmando si es posible.",
    ckSentLuggage: "Perfecto. Avisamos a nuestro equipo. Recuerda escribirnos en cuanto estés en el edificio para apoyarte.",
    ckSentNight: "Enviamos tu solicitud de noche adicional a nuestro equipo para darte seguimiento.",
    ckSentTitle: "Solicitud recibida",
    parkOwn: "Parqueo incluido", parkPayUs: "Parqueo adicional (con nosotros)", parkPayBuilding: "Parqueo de pago en el edificio", parkExternal: "Parqueo cercano", parkPayLink: "Reservar y pagar", parkNoteTitle: "Instrucciones",
    wifiPending: "La red y la contraseña de este espacio te las mandamos por mensaje antes de tu llegada. Si ya estás aquí, escríbenos y te las pasamos al momento.", wifiQuick: "Conexión rápida", wifiConnected: "Conectando…", wifiTrouble: "¿Tienes problemas con el internet?", wifiTroubleOpen: "Solucionar",
    wifiStep1: "Verifica que la red aparezca en las opciones de WiFi de tu dispositivo.",
    wifiStep2: "Si NO aparece, es posible que el router se haya reiniciado. Localiza el router: en la parte de atrás tiene un sticker con la red y la contraseña por defecto.",
    wifiBackupTitle: "Redes de respaldo", wifiByLevelNote: "Conéctate a la red que corresponde al nivel de tu apartamento.",
    facturaTitle: "Solicitar factura", facturaNit: "NIT", facturaName: "Razón social", facturaComment: "Comentario", facturaSend: "Enviar solicitud",
    facturaNote: "La facturación se genera en un plazo de 5 días hábiles posteriores a la fecha de check-in. Asegúrate de que tus datos sean correctos.",
    facturaSent: "Solicitud enviada", facturaSentDesc: "Recibimos tus datos. La factura se generará dentro de los próximos 5 días hábiles.",
    guestReqTitle: "Ingreso de invitados", guestReqSub: "Registra a quien venga a verte. Las visitas se permiten de 6:00 a.m. a 6:00 p.m.",
    guestName: "Nombre completo", guestDoc: "Documento", guestId: "Número de identificación", guestDate: "Fecha de ingreso", guestTime: "Hora aproximada",
    guestAdd: "Agregar otro invitado", guestReqSend: "Enviar solicitud", guestReqOne: "Invitado",
    guestReqAutoSent: "Solicitud enviada", guestReqAutoDesc: "Enviamos la autorización a la recepción del alojamiento. Te confirmaremos el ingreso.",
    guestReqManualTitle: "Requiere aprobación del anfitrión", guestReqManualDesc: "Por la cantidad de invitados, el anfitrión debe revisar y aprobar el ingreso manualmente. Enviar este formulario no es suficiente — te contactaremos para confirmar.",
    guestTimeWarn: "Recuerda: el ingreso de invitados es de 6:00 a.m. a 6:00 p.m.",
    tiles: {
      checkin:   { t: "Check-in & Check-out", d: "Horarios y detalles de llegada" },
      visits:    { t: "Ingreso de invitados", d: "Registra a quien venga a verte" },
      wifi:      { t: "WiFi", d: "Conéctate en segundos" },
      parqueo:   { t: "Parqueo", d: "Dónde y cómo estacionar" },
      factura:   { t: "Solicitar factura", d: "Datos fiscales de tu estancia" },
      manual:    { t: "Manual de la casa", d: "Cómo funciona todo" },
      chat:      { t: "Chatea con nosotros", d: "Estamos para ti 24/7" },
      review:    { t: "Sugerencias", d: "Cuéntanos cómo lo hacemos" },
      emergency: { t: "Emergencias", d: "Números importantes" },
      activities:{ t: "Actividades", d: "Qué hacer cerca" },
      amenities: { t: "Amenidades", d: "Lo que ofrece el edificio" },
      upsells:   { t: "Experiencias", d: "Mejora tu estancia" },
      selflove:  { t: "Self Love Club", d: "Un momento para ti" },
    },
  },

  en: {
    code: "en", label: "English",
    chooseLang: "Choose your language",
    slogan: "There are spaces you dream of waking up in again.",
    reservationTitle: "Your reservation code",
    reservationSub: "You'll find it in the message we sent through the platform. It lets us tailor everything for your arrival.",
    reservationPh: "e.g. HM54HBZMKH",
    codeHelp: "You receive your reservation code by email or message when you confirm your booking on the platform (Airbnb, Booking, etc.). It's usually 8–10 letters and numbers. If you can't find it or it doesn't work, message us and we'll gladly help.",
    validate: "Validate reservation", validating: "Validating…",
    notFound: "We couldn't find that reservation. Check the code or message us.",
    seekTitle: "Your reservation may be very recent",
    seekBody: "It hasn't reached our system yet. If you booked a short while ago, a live search usually solves it. It's also worth checking the code is complete.",
    seekCta: "Find my reservation",
    seekEta: "Estimated time:", seekEtaQuick: "about 30 seconds", seekEtaWide: "1 to 2 minutes",
    seekCodeLabel: "Code entered",
    seekRunningTitle: "Looking for your reservation",
    seekRunningBody: "We're checking the platform you booked on. It usually takes less than estimated.",
    seekElapsed: "Elapsed:", seekRemaining: "About", seekAlmost: "Almost there…",
    seekDontClose: "Please keep this window open while we search.",
    seekAutoBody: "One moment: we're bringing your reservation over from the platform you booked on. It may take a few seconds.",
    seekWiderTitle: "Still not showing",
    seekWiderBody: "We searched the coming days and it isn't there. We can widen the search to the next two months.",
    seekWiderCta: "Widen the search",
    seekNoneTitle: "We couldn't find it",
    seekNoneBody: "Check the code exactly as it appears in your confirmation — no spaces, every letter. If it's correct, report the problem here and the team will review it with your reference code.",
    seekBackToCode: "Check my code", seekClose: "Close",
    seekFullTitle: "We're getting a lot of searches",
    seekFullBody: "Your reservation may take about 10 minutes to show up. Try again or message us in your reservation chat.",
    seekSlowTitle: "The search took longer than usual",
    seekSlowBody: "We didn't finish in time. A second attempt usually works — your reservation isn't lost.",
    seekOfflineTitle: "We couldn't connect",
    seekOfflineBody: "Check your connection and try again. If it persists, report the problem and the team will resolve it with your reference code.",
    seekRetryCta: "Try again",
    seekContact: "Report a problem to the host",
    seekReportTitle: "Notice sent",
    seekReportBody: "We've notified the team with your reference code. We're looking into it and will be in touch shortly. You can try again in a few minutes.",
    seekReportSending: "Sending notice…",
    seekFailTitle: "The notice wasn't sent",
    seekFailBody: "We couldn't reach the team. Message us in your reservation chat and send us this code; we'll help you there.",
    seekFailRetry: "Send again",
    seekReportRef: "Reference",
    seekTryAgainLater: "Try again",
    linkExpired: "That link has expired. Enter your reservation code to continue.",
    linkInvalid: "That link isn't valid. Enter your reservation code to continue.",
    segInvoiceDone: "Mark resolved",
    alertsTitle: "Pending",
    alertInvoices: (n) => n === 1 ? "1 invoice pending" : `${n} invoices pending`,
    alertIncidents: (n) => n === 1 ? "1 error pending review" : `${n} errors pending review`,
    alertRequests: (n) => n === 1 ? "1 request unanswered" : `${n} requests unanswered`,
    alertStale: "Reservations out of date",
    alertStaleSub: "Last sync was over 45 minutes ago",
    alertExpand: (n) => `Show all ${n}`,
    alertMute: "Mute",
    alertCollapse: "Collapse",
    searchPlaceholder: "Search reservation, guest or property…",
    searchResv: "Reservations", searchProps: "Properties",
    searchEmpty: "No results.", searchOpen: "Open",
    alertShow: (n) => n === 1 ? "1 notification" : `${n} notifications`,
    alertStaleCta: "Refresh now",
    alertGoTo: "View",
    alertAllClear: "All up to date",
    segIncTitle: "Problems to resolve",
    segIncNote: "Guests who couldn't find their reservation, or whose ID photo failed twice. The alert closes itself if the reservation shows up or the guest finishes registering.",
    segIncEmpty: "No pending problems.",
    segIncCode: "Code the guest entered",
    segIncReg: "Registration without a reservation in Hospitable", segIncRecep: "The registration didn't reach reception", segIncDoc: "Document not read · reservation",
    segIncMotivo: { invalid: "The photo couldn't be read", notId: "The photo didn't look like an ID", servicio: "The document reader failed", tope: "This hour's reading limit was reached", red: "The connection dropped" },
    segIncLink: "Link to a reservation",
    segIncLinkHint: "Pick the real reservation. The alert is archived and the error logged for analysis.",
    segIncLinkCta: "Link",
    segIncDismiss: "Dismiss",
    segIncSearch: "Search by code, name or property",
    segFreqTitle: "Frequent guest errors",
    segFreqNote: "Incidents already linked, grouped by error type. Useful for spotting patterns and improving the flow.",
    segFreqEmpty: "No errors logged yet.",
    segFreqTyped: "Entered", segFreqReal: "Real reservation",
    errCodigoIncompleto: "Incomplete code",
    errCaracterConfundido: "Character confused",
    errOrdenInvertido: "Reversed order",
    errCodigoDistinto: "Different code",
    errReservaNoSincronizada: "Reservation not synced",
    errOtro: "Other",
    expired: "This reservation has expired. Access to your space is available up to 10 days after checkout. If you need anything, message us.",
    alreadyDone: "Welcome back — your check-in is already complete.",
    pickResTitle: "Your reservations", pickResSub: "Select the stay you'd like to view.",
    nights: "nights", guests: "guests", people: "people", upTo: "up to",
    foundTitle: "We found your stay",
    property: "Property", checkin: "Check-in", checkout: "Check-out", capacity: "Capacity",
    startForm: "Start check-in",

    stepBooker: "Booking", stepDocs: "Documents", stepContact: "Contact", stepRules: "Rules", stepDone: "Done",

    bookerTitle: "Who is making this booking?",
    bookerSub: "Tell us whether you're staying or booking on someone else's behalf.",
    bookerSelf: "I'll be staying",
    bookerSelfDesc: "You are a guest of this stay.",
    bookerThird: "I'm booking for someone else",
    bookerThirdDesc: "You won't stay; you manage the booking for another person.",
    managerTitle: "Person in charge",
    managerSub: "Since you won't stay, you don't count toward the property's capacity. We just need your ID and contact.",
    managerNote: "This person does not take a spot in the property's maximum capacity.",

    guestsTitle: "Guest documents",
    guestsSub: "First we verify each guest's identity. Contact details come afterwards.",
    howMany: "How many people are staying in total?",
    capacityNote: "This property hosts up to",
    capacityReserva: "Your reservation is for",
    capacityReached: "That's the maximum number of people for your reservation. If more are staying, message us in your reservation chat before you arrive.",
    mismatchTitle: "Before uploading documents",
    regReminderBase: "It is essential to register everyone who will enter the property. Allowing unregistered people in can have consequences that affect your entry — management may deny access and apply fines.",
    regReminderMatch: "You registered the same number of guests your reservation lists, so you're covered for entry.",
    regReminderMismatch: "Your reservation on the platform lists {res} guest(s) and you registered {n}. As long as capacity is respected there's no problem on our side, but we recommend updating the number on your platform reservation once you finish this form.",
    docsSub: "Upload each guest's ID. We'll read it automatically and you can confirm or correct the data before continuing.",
    faltaNumero: "Please enter the ID number again: we don't keep it on this phone.",
    allDocsRequired: "Validate each guest's document to continue.",
    guestN: "Guest", main: "primary", manager: "manager",
    driverN: "Driver", passengerN: "Passenger", driversHowMany: "How many people will be driving?",
    driversNote: "Given this property's capacity, we only need the ID of those who will be driving. For everyone else, the full name is enough.",
    passengerName: "Passenger's full name", allDriversRequired: "Validate each driver's document and complete the names to continue.",
    fullName: "Full name", idNumber: "ID number",
    uploadDoc: "Upload document", changeDoc: "Change document", reading: "Reading document…",
    takePhoto: "Take photo", chooseFile: "Upload file",
    docsAllGuestsWarn: "Upload the ID of every person who will stay. Management may deny entry to unregistered people and apply fines for their access.",
    autoFilled: "Read from document", confirmData: "Confirm they match the document.",
    docInvalid: "We couldn't read the document in this photo. You can continue with it: type the name and number yourself.",
    docServicio: "Our document reader isn't responding; it's not your photo. Continue with it and type the name and number yourself.",
    docTope: "We can't read more photos automatically right now; it's not your photo. Continue with it and type the name and number yourself.",
    docRed: "The connection dropped while we were reading your photo. Continue with it and type the name and number yourself, or try again with a better signal.",
    docInvalid2: "We still can't read it. Continue with this photo and type the name and number yourself, or take a closer one without shadows.",
    docRetake: "Take another photo", readingDeep: "Reading in more detail…",
    docTips: "Good light · no glare · whole document inside the frame",
    docManualLabel: "Type the document details",
    docNotId: "This image doesn't look like an ID. Upload a photo of your ID, passport or license.",
    docFallbackTitle: "Let's sort this out together",
    docFallbackBody: "We tried to read your document a few times and couldn't do it clearly. No worries — take one last sharp photo, or use the one you already uploaded and type the name and number yourself. Either way we use the photo you uploaded.",
    docFallbackUpload: "Take a clear photo",
    docFallbackManual: "Use this photo and type the details",
    docFallbackTip: "Tip: good light, no glare, and the whole document inside the frame.",
    retry: "Try again",
    encryption: "End-to-end encrypted. Only the authorized team can access your documents, and they're deleted automatically some time after your stay ends.",

    contactTitle: "Contact details",
    contactSub: "We only need one contact for the primary guest. We don't ask for each guest's phone.",
    mainGuestContact: "Primary guest",
    email: "Email", phone: "Phone", emergency: "Emergency phone",
    emergencyHint: "A number other than yours, in case we need to reach someone.",
    phoneHint: "Pick the country code. Defaults to +502.",

    rulesTitle: "House rules",
    rulesSub: "Our wish is for every stay to feel like deep rest. Take your time reading them.",
    finesTitle: "Penalty schedule",
    finesSub: "Amounts applicable per case. We want everyone to enjoy the same calm.",
    finesTopSub: "These are the most frequent ones. You can view the full schedule if you'd like.",
    finesExpand: "See all penalties", finesCollapse: "See less",
    downloadFull: "Download full version",
    downloadNote: "Optional. You don't need to download it to accept.",
    acceptUnified: "By continuing, you confirm you have read and accept Spacio AM's house rules and penalty schedule.",
    acceptAndFinish: "Accept & finish check-in", sending: "Sending…",
    reparacion: "+ repair", upToWord: "up to", perGuestNight: "per guest / night",
    lateCheckoutFine: "1 night + lost bookings",

    regFallaTitle: "Your registration wasn't sent",
    regFallaBody: "We couldn't confirm your reservation. Message us in your reservation chat and we'll help you finish.",
    regDudaTitle: "We couldn't confirm your registration",
    regDudaBody: "Send it again; if we already got it, it won't be duplicated. If it still doesn't go through, message us in your reservation chat.",
    regReenviar: "Send again", regReenviando: "Sending…",
    doneTitle: "All set",
    doneSub: "Your check-in has been sent. The heart already feels this journey is about to begin.",
    doneQuote: "We're filled with joy at the chance to share this space with you.",
    enterSpace: "Enter your space",
    doneNextLabel: "One more step",
    doneNextTitle: "Everything you need to know is already waiting for you.",
    doneNextBody: "Inside your space you'll find, all in one place:",
    doneNextItems: [
      ["checkin", "Check-in & check-out", "Step-by-step entry, codes and times"],
      ["parqueo", "Parking", "Where to park and how to get in"],
      ["wifi", "WiFi", "Network and password"],
      ["amenities", "Amenities & manual", "Everything you can enjoy"],
    ],
    doneNextFoot: "We recommend having a look before you arrive.",
    ckPulse: "Start here",
    acctNudge: "Save your access",
    acctNudgeSub: "Get in next time without typing your code",
    acctNudgeCta: "Create",
    alertHide: "Hide for now",
    alertKill: "Delete permanently",
    alertKillHint: "Archived in the sheet — it won't come back.",

    acctTitle: "Want to save your access?",
    acctSub: "Create a login to get in easily in the future, without needing to remember your reservation number. You'll also be able to invite your companions to have their own account.",
    acctYes: "Yes, create login", acctNo: "Not now",
    acctChooseEmail: "Choose your username", acctChooseEmailSub: "We'll use one of the emails you gave us.",
    acctPassword: "Create a password", acctPasswordPh: "At least 6 characters",
    acctCreate: "Create login", acctCreated: "Login created",
    shareTitle: "Share access?",
    shareSub: "You can invite others to view this section too. We'll email them to set their password.",
    shareYes: "Yes, share", shareNo: "No, thanks",
    shareEmailsTitle: "Guests' emails",
    shareEmailsSub: "Up to {n} people based on the property's capacity.",
    shareSend: "Send invitations", shareSent: "Invitations sent",
    shareSentDesc: "We asked them to create a password to access all the information.",
    close: "Close", finishAcct: "Done",

    switchStay: "Switch stay", yourStays: "Your stays",

    /* ADMIN panel */
    adminTitle: "Registration control",
    adminSub: "Check-in forms for your properties, synced with Hospitable.",
    adminToday: "Today", adminTomorrow: "Tomorrow", adminDayAfter: "Day after", adminUpcoming: "Upcoming",
    adminYesterday: "Yesterday", adminNext3: "Next 3 days", adminLast3: "Last 3 days",
    adminAll: "All", adminRange: "Date range", adminFrom: "From", adminTo: "To", adminApply: "Apply", adminClear: "Clear",
    adminQuick: "Quick view", adminStatusFilter: "Status", adminPropertyFilter: "Property", adminAllProps: "All properties",
    adminOnlyPending: "Pending only", adminOnlyDone: "Complete only", adminBoth: "All statuses",
    /* admin login */
    adminLoginTitle: "Administration access", adminLoginSub: "Sign in with your email and password.",
    adminLoginEmail: "Email", adminLoginPass: "Password", adminLoginBtn: "Sign in",
    adminLoginErr: "Incorrect email or password.", adminLoginHint: "Restricted to Spacio AM staff.",
    /* backend / hospitable connection */
    hospTitle: "Backend connection", hospConnected: "Backend connected · live data", hospDisconnected: "No backend · showing demo data",
    hospConnect: "Connect", hospDisconnect: "Disconnect", hospManage: "Manage connection",
    hospEndpoint: "Web App URL (Google Apps Script)", hospEndpointPh: "https://script.google.com/macros/s/…/exec",
    hospTest: "Test connection", hospTesting: "Testing…", hospOk: "Connection successful", hospFail: "Could not connect. Check the URL.",
    hospSave: "Save & connect",
    hospNote: "Reservations come from Hospitable through the backend (REST API). The token lives on the server, never in the browser.",
    hospSyncing: "Syncing reservations…",
    adminFilterNote: "Filtered by check-in date.",
    adminStatusDone: "Complete", adminStatusPending: "Pending",
    adminComplete: "complete", adminPending: "pending",
    adminGuest: "Reservation guest", adminCheckinCol: "Check-in", adminStatusCol: "Status",
    adminView: "View summary", adminDownload: "Download", adminResend: "Resend email",
    adminResent: "Sent to", adminResending: "Sending…", adminResendFail: "Couldn't send. Check the backend.", adminNoDocs: "Documents not collected yet.", adminEmpty: "No reservations in this range.",
    adminDoneElsewhere: "This registration was completed from another device. The data and documents are saved in the database (‘Formularios’/‘Huespedes’ sheet and the Drive folder).",
    sumViewDoc: "View document", sumOpenFolder: "Open documents folder",
    adminSyncNote: "Reservations pulled from Hospitable", adminSeeded: "Demo", adminRefreshNow: "Refresh",
    adminSyncAll: "Sync everything", adminSyncAllHint: "Syncs the next 6 months. Takes several minutes; use only if a distant reservation is missing.",
    hospSyncingQuick: "Updating next 5 days…",
    adminAssignedTo: "Assigned reception",
    /* stations */
    tabRegistros: "Registrations", tabEstaciones: "Contacts",
    tabPropiedades: "Properties", tabSeguimiento: "Tracking", tabAccesos: "Access",
    accSub: "As the primary administrator, you can create access for other administrators.",
    accNew: "New administrator access", accEmail: "Email", accPass: "Password (min. 6)", accCreate: "Create access",
    accCurrent: "Current access", accPrimary: "Primary administrator", accRemove: "Remove",
    accAdded: "Access created", accRemoved: "Access removed", accDup: "That email already has access.",
    accEmailErr: "Enter a valid email.", accPassErr: "Password must be at least 6 characters.",
    piTitle: "Property information", piSub: "Set parking, WiFi, lock type and property type for each stay.",
    piParking: "Parking", piHasParking: "Has parking?", piYes: "Yes", piNo: "No", piParkNumber: "Parking number",
    piParkOption: "Is there a parking option?", piParkOwn: "Own", piParkThird: "Third-party", piParkLink: "Payment link", piParkExtInfo: "External parking info",
    piWifi: "WiFi", piWifiNet: "Network", piWifiPass: "Password", piWifiBackup: "Backup network & password", piWifiBackupNote: "Only shown if the guest starts troubleshooting.",
    piLock: "Lock type", piLockSmart: "Smart lock", piLockBox: "Lockbox", piLockKey: "Key", piLockOther: "Other", piSmartBrand: "Brand",
    piType: "Property type", piTypeApt: "Apartment in building", piTypeCondo: "House in condominium", piTypeOff: "Property outside condominium",
    piContact: "Contact (front desk)", piContactNote: "The completed form for this property is sent to these emails.",
    piInstructions: "General instructions", piInstructionsNote: "Apply to the whole building, condo or region. Editing here updates what the guest sees at check-in.",
    piCheckinNote: "Additional note (e.g. leave keys and card in the mailbox)",
    piPhotoUrl: "Property photo (URL)",
    piPhotoNote: "Paste the listing link (Airbnb, Booking) or a direct image URL. We use the full-resolution image.",
    piSave: "Save", piSaved: "Saved",
    segTitle: "Tracking", segPending: "Today's pending registrations", segInvoices: "Requested invoices", segDayReq: "Additional-day requests", segEarly: "Early check-in / luggage permits",
    segDeadline: "Due", segNone: "Nothing pending", segMarkDone: "Mark done", segUpload: "Upload invoice", segEmpty: "Nothing here for now.",
    segReqEarly: "Early check-in", segReqLate: "Late check-out", segReqDay: "Extra night", segReqLuggage: "Luggage permit",
    segSuggestions: "Guest suggestions",
    segApprove: "Approve", segReject: "Reject", segDelete: "Delete", segApproved: "Approved", segRejected: "Rejected",
    segResolveSent: "Guest notified by email", segResolveNoEmail: "No guest email", segDeleteConfirm: "Delete this request? The guest is not notified.", segResolving: "Sending…",
    storTitle: "Stored documents", storStored: "Documents stored", storOldest: "Oldest document",
    storAge: "Age", storDays: "days", storRetention: "Retention", storMonths: "months", storNextPurge: "Next automatic purge", storNone: "No documents stored yet.",
    segInvoiceReady: "Mark ready & notify", segInvoiceSending: "Sending…", segInvoiceSent: "Guest notified",
    stTitle: "Contacts", stSub: "Assign to each property the emails and phones that will receive the completed form.",
    stEmail1: "Email 1", stEmail2: "Email 2", stPhone1: "Phone 1", stPhone2: "Phone 2",
    stSave: "Save", stSaved: "Saved", stEmpty: "No properties to show.", stLoading: "Loading properties…",

    /* SUMMARY document */
    sumTitle: "Registration summary", sumBooking: "Reservation", sumProperty: "Property", sumBookedBy: "Who booked",
    sumBookerSelf: "The primary guest made the booking",
    sumBookerThird: "Booking managed by a third party (not staying)",
    sumManager: "Person in charge", sumGuests: "Registered guests", sumGuest: "Guest",
    sumContact: "Contact", sumEmergency: "Emergency", sumRules: "House rules",
    sumRulesAccepted: "Accepted upon completing check-in", sumDocs: "Identity documents",
    sumWatermark: "Registration documentation", sumGenerated: "Generated",
    sumSendTo: "Send to", sumPrint: "Download PDF", sumClose: "Close", sumNoImage: "No image (manual entry)",

    requiredFields: "Please complete the required fields before continuing.", bookerPick: "Choose an option to continue.",
    editManual: "Enter data manually",
    back: "Back", next: "Next", continue: "Continue", understand: "Got it, continue",
    hello: "Hi", yourStay: "Your stay", logout: "Log out",
    bentoSub: "Everything you need to feel at home, in one place.",
    copy: "Copy password", copied: "Copied",

    fineNames: {
      noise:      "Excessive noise, party or after-party",
      extraGuest: "Undeclared additional guest",
      lateCheckout:"Late check-out",
      alcohol:    "Drinking alcohol in common areas",
      smoking:    "Smoking in unauthorized area / discarded butt (each)",
      trash:      "Mishandled trash (no bag, unsorted or in hallways)",
      doors:      "Not closing pedestrian doors or gates",
      strangers:  "Letting unknown people in",
      delivery:   "Delivery people entering the building",
      damage:     "Damage or misuse of facilities or furniture",
      amenityUse: "Unauthorized use of amenities or social area",
      toilet:     "Objects thrown in the toilet (pipe damage)",
      throwing:   "Throwing objects or trash from balcony or window",
      speeding:   "Speeding in the parking area",
      pets:       "Unauthorized pet",
      lights:     "Leaving lights on in common areas",
      content:    "Unauthorized commercial content/production (incl. adult)",
      grave:      "Weapons, illegal substances or repeat offenses",
      other:      "Any other uncorrected offense after notice",
    },
    fineGroupNames: {
      convivencia: "Community, noise & occupancy",
      humo:        "Smoke & trash",
      seguridad:   "Security & access",
      danos:       "Damage to property & common areas",
      contenido:   "Content production",
      graves:      "Serious offenses",
      general:     "General",
    },

    ckInstructions: "Arrival instructions", ckAddress: "Address", ckFloor: "Floor", ckUnit: "Unit", ckHowToArrive: "How to get there", ckMaps: "Google Maps", ckWaze: "Waze", ckArrival: "On arrival", ckContactName: "Welcomed by", ckCodeNote: "Access is via a digital code. You'll find it on the same platform where you booked (Airbnb, Booking, etc.).", ckCheckoutTitle: "Your check-out", ckCheckoutSteps: ["Let us know the moment you leave.", "Leave the card or key in the same place where you found them on arrival.", "Our housekeeping team arrives at 11:00 a.m. to prepare the space."], ckCheckoutFee: "A card or key that isn't returned carries a $50 replacement fee.",
    ckEarlyLate: "Need to adjust your times?", ckEarly: "Request early check-in", ckLate: "Request late check-out", ckFlexNote: "These options don't guarantee early entry or late departure; we coordinate them based on availability.",
    ckEarlyIntro: "Our standard check-in is 3:00 p.m. We can't guarantee early entry, but here are your options:",
    ckLateIntro: "Our standard checkout is 11:00 a.m. We can't guarantee a late departure, but here are your options:",
    ckSelectOpt: "Choose the option you prefer", ckBack: "Back",
    ckEO1t: "Early check-in (subject to availability)", ckEO1d: "If the apartment isn't occupied the night before, we may offer it at no cost. We confirm by 10:00 p.m. the previous day and email you.",
    ckEO2t: "Luggage storage", ckEO2d: "From 12:00 p.m. we store your belongings at no cost so you can start enjoying. Let us know when you reach the building.",
    ckEO3t: "Extra night", ckEO3d: "Book the night before to enter whenever you like, with no restrictions.",
    ckLO1t: "Luggage storage", ckLO1d: "We keep your belongings in the apartment until 2:00 p.m. at no cost. Everything must be packed and out of the way for our cleaning team.",
    ckLO2t: "Extra night", ckLO2d: "Book an extra night to leave at your convenience.",
    ckSentEarly: "We've scheduled the availability check. You'll get an email the night before (around 10:00 p.m.) confirming whether it's possible.",
    ckSentLuggage: "Great. We've notified our team. Remember to message us as soon as you reach the building.",
    ckSentNight: "We've sent your extra-night request to our team for follow-up.",
    ckSentTitle: "Request received",
    parkOwn: "Parking included", parkPayUs: "Additional parking (with us)", parkPayBuilding: "Paid parking in the building", parkExternal: "Nearby parking", parkPayLink: "Book & pay", parkNoteTitle: "Instructions",
    wifiPending: "We'll message you this space's network and password before you arrive. If you're already here, message us and we'll send them right away.", wifiQuick: "Quick connect", wifiConnected: "Connecting…", wifiTrouble: "Trouble with the internet?", wifiTroubleOpen: "Troubleshoot",
    wifiStep1: "Check that the network appears in your device's WiFi options.",
    wifiStep2: "If it does NOT appear, the router may have restarted. Find the router: on the back there's a sticker with the default network and password.",
    wifiBackupTitle: "Backup networks", wifiByLevelNote: "Connect to the network matching your apartment's level.",
    facturaTitle: "Request invoice", facturaNit: "Tax ID (NIT)", facturaName: "Business name", facturaComment: "Comment", facturaSend: "Send request",
    facturaNote: "Invoicing is generated within 5 business days after the check-in date. Please make sure your details are correct.",
    facturaSent: "Request sent", facturaSentDesc: "We received your details. The invoice will be generated within the next 5 business days.",
    guestReqTitle: "Guest access", guestReqSub: "Register anyone coming to see you. Visits are allowed 6:00 a.m. to 6:00 p.m.",
    guestName: "Full name", guestDoc: "Document", guestId: "ID number", guestDate: "Entry date", guestTime: "Approx. time",
    guestAdd: "Add another guest", guestReqSend: "Send request", guestReqOne: "Guest",
    guestReqAutoSent: "Request sent", guestReqAutoDesc: "We sent the authorization to the property's front desk. We'll confirm the entry.",
    guestReqManualTitle: "Requires host approval", guestReqManualDesc: "Because of the number of guests, the host must review and approve entry manually. Submitting this form is not enough — we'll contact you to confirm.",
    guestTimeWarn: "Reminder: guest entry is 6:00 a.m. to 6:00 p.m.",
    tiles: {
      checkin:   { t: "Check-in & Check-out", d: "Times and arrival details" },
      visits:    { t: "Guest access", d: "Register anyone coming to see you" },
      wifi:      { t: "WiFi", d: "Connect in seconds" },
      parqueo:   { t: "Parking", d: "Where and how to park" },
      factura:   { t: "Request invoice", d: "Tax details for your stay" },
      manual:    { t: "House manual", d: "How everything works" },
      chat:      { t: "Chat with us", d: "Here for you 24/7" },
      review:    { t: "Suggestions", d: "Tell us how we're doing" },
      emergency: { t: "Emergencies", d: "Important numbers" },
      activities:{ t: "Activities", d: "What to do nearby" },
      amenities: { t: "Amenities", d: "What the building offers" },
      upsells:   { t: "Experiences", d: "Elevate your stay" },
      selflove:  { t: "Self Love Club", d: "A moment for you" },
    },
  },
};

/* ---------- DEMO DATA — each reservation = ONE accommodation ---------- */
const RESERVATIONS = {
  "SPA-7K2D": {
    id: "r1", code: "SPA-7K2D",
    propertyName: "Spacio AM · Zona 10", propertyShort: "Loft Alabaster",
    apartment: "Z10-302", bedrooms: 1, maxCapacity: 2, reservedGuests: 1,
    checkin: "2026-06-20", checkout: "2026-06-24",
    wifi: { network: "SpacioAM_Z10_302", pass: "descansa2026" },
    photo: IMG.living,
  },
  "SPA-4M9X": {
    id: "r2", code: "SPA-4M9X",
    propertyName: "Spacio AM · Cayalá", propertyShort: "Suite Tierra",
    apartment: "CAY-1104", bedrooms: 2, maxCapacity: 4, reservedGuests: 4,
    checkin: "2026-06-28", checkout: "2026-07-02",
    wifi: { network: "SpacioAM_CAY_1104", pass: "calma1104" },
    photo: IMG.bedroom,
  },
  "SPA-2030": {
    id: "r3", code: "SPA-2030",
    propertyName: "Spacio AM · Zona 14", propertyShort: "Estudio Lino",
    apartment: "Z14-505", bedrooms: 1, maxCapacity: 2, reservedGuests: 2,
    checkin: "2026-07-10", checkout: "2026-07-13",
    wifi: { network: "SpacioAM_Z14_505", pass: "lino0701" },
    photo: IMG.nook,
  },

  /* ---- ADMIN TEST — pre-completed. Goes straight to "Mi espacio".
     Belongs to a demo account with THREE reservations to show the
     stay-switcher (one user managing several bookings). ---- */
  "SPA-DEMO": {
    id: "d1", code: "SPA-DEMO", group: "acct-demo", preCompleted: true,
    propertyName: "Spacio AM · Zona 10", propertyShort: "Loft Alabaster",
    apartment: "Z10-302", bedrooms: 1, maxCapacity: 2, reservedGuests: 2,
    checkin: "2026-08-04", checkout: "2026-08-08",
    wifi: { network: "SpacioAM_Z10_302", pass: "descansa2026" },
    photo: IMG.living,
  },
};

/* additional reservations of the same demo account (not directly enterable) */
const GROUP_RESERVATIONS = {
  "acct-demo": [
    RESERVATIONS["SPA-DEMO"],
    {
      id: "d2", code: "SPA-DEMO", group: "acct-demo", preCompleted: true,
      propertyName: "Spacio AM · Cayalá", propertyShort: "Suite Tierra",
      apartment: "CAY-1104", bedrooms: 2, maxCapacity: 4, reservedGuests: 3,
      checkin: "2026-09-12", checkout: "2026-09-16",
      wifi: { network: "SpacioAM_CAY_1104", pass: "calma1104" },
      photo: IMG.bedroom,
    },
    {
      id: "d3", code: "SPA-DEMO", group: "acct-demo", preCompleted: true,
      propertyName: "Spacio AM · Antigua", propertyShort: "Casa Ratán",
      apartment: "ANT-02", bedrooms: 3, maxCapacity: 6, reservedGuests: 5,
      checkin: "2026-10-02", checkout: "2026-10-06",
      wifi: { network: "SpacioAM_ANT_02", pass: "ratan1002" },
      photo: IMG.antigua,
    },
  ],
};
const groupReservations = (groupId) => GROUP_RESERVATIONS[groupId] || null;

const nightsBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

/* ---------- DATE HELPERS (admin date math, TZ-safe on YYYY-MM-DD) ---------- */
const toDay = (d) => { const x = new Date(d); return new Date(x.getFullYear(), x.getMonth(), x.getDate()); };
const todayDay = () => toDay(new Date());
const addDays = (d, n) => { const x = toDay(d); x.setDate(x.getDate() + n); return x; };
const isoDay = (d) => { const x = toDay(d); const m = String(x.getMonth() + 1).padStart(2, "0"); const day = String(x.getDate()).padStart(2, "0"); return `${x.getFullYear()}-${m}-${day}`; };
const fmtDay = (iso, lang) => new Date(iso + "T12:00:00").toLocaleDateString(lang === "en" ? "en-US" : "es-GT", { day: "2-digit", month: "short" });
/* Fecha de la estancia que se lee de un vistazo, en el idioma del huésped: «mié, 25 nov» / «Wed, Nov 25».
   Una sola función para el resumen de la reserva, el bloque de check-in de Mi espacio y su detalle (antes: 2026-11-25). */
const fechaDia = (iso, lang) => {
  const d = new Date(String(iso || "").slice(0, 10) + "T12:00:00");
  if (isNaN(d)) return iso || "—";
  return d.toLocaleDateString(lang === "en" ? "en-US" : "es-GT", { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
};
/* checkin bucket relative to today: today / tomorrow / day-after / other */
function checkinBucket(iso) {
  const t = todayDay(), c = toDay(iso + "T12:00:00");
  const diff = Math.round((c - t) / 86400000);
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff === 2) return "dayAfter";
  if (diff === -1) return "yesterday";
  return diff < 0 ? "past" : "future";
}
/* signed day offset from today (TZ-safe) */
function checkinDiff(iso) {
  return Math.round((toDay(iso + "T12:00:00") - todayDay()) / 86400000);
}

/* ============================================================
   HOSPITABLE FEED (simulated) — the PMS roster of reservations.
   Admin combines this with locally-collected form records to show
   completed vs pending forms. Dates anchored around "today" so the
   default (check-in hoy/mañana/pasado) always has content.
   `assignedEmail` = building admin / reception that receives the summary.
   ============================================================ */
const _t = todayDay();
const HOSPITABLE = [
  { id: "h1", code: "SPA-7K2D", guestName: "Ana Lucía Morales", propertyName: "Spacio AM · Zona 10", propertyShort: "Loft Alabaster",
    apartment: "Z10-302", maxCapacity: 2, reservedGuests: 2, checkin: isoDay(_t), checkout: isoDay(addDays(_t, 4)),
    assignedEmail: "recepcion.zona10@spacioam.com", photo: IMG.living, wifi: { network: "SpacioAM_Z10_302", pass: "descansa2026" } },
  { id: "h2", code: "SPA-9F3P", guestName: "Diego Herrera", propertyName: "Spacio AM · Cayalá", propertyShort: "Suite Tierra",
    apartment: "CAY-1104", maxCapacity: 4, reservedGuests: 3, checkin: isoDay(_t), checkout: isoDay(addDays(_t, 3)),
    assignedEmail: "recepcion.cayala@spacioam.com", photo: IMG.bedroom, wifi: { network: "SpacioAM_CAY_1104", pass: "calma1104" } },
  { id: "h3", code: "SPA-2R8K", guestName: "Sofía Ramírez", propertyName: "Spacio AM · Zona 14", propertyShort: "Estudio Lino",
    apartment: "Z14-505", maxCapacity: 2, reservedGuests: 1, checkin: isoDay(addDays(_t, 1)), checkout: isoDay(addDays(_t, 5)),
    assignedEmail: "recepcion.zona14@spacioam.com", photo: IMG.nook, wifi: { network: "SpacioAM_Z14_505", pass: "lino0701" } },
  { id: "h4", code: "SPA-5T1M", guestName: "Carlos Búcaro", propertyName: "Spacio AM · Antigua", propertyShort: "Casa Ratán",
    apartment: "ANT-02", maxCapacity: 6, reservedGuests: 4, checkin: isoDay(addDays(_t, 1)), checkout: isoDay(addDays(_t, 4)),
    assignedEmail: "recepcion.antigua@spacioam.com", photo: IMG.antigua, wifi: { network: "SpacioAM_ANT_02", pass: "ratan1002" } },
  { id: "h5", code: "SPA-8W6Z", guestName: "Valentina Cruz", propertyName: "Spacio AM · Zona 10", propertyShort: "Loft Alabaster",
    apartment: "Z10-410", maxCapacity: 2, reservedGuests: 2, checkin: isoDay(addDays(_t, 2)), checkout: isoDay(addDays(_t, 6)),
    assignedEmail: "recepcion.zona10@spacioam.com", photo: IMG.living, wifi: { network: "SpacioAM_Z10_410", pass: "manana410" } },
  { id: "h6", code: "SPA-3Q7L", guestName: "Mateo Solís", propertyName: "Spacio AM · Cayalá", propertyShort: "Suite Tierra",
    apartment: "CAY-0902", maxCapacity: 4, reservedGuests: 2, checkin: isoDay(addDays(_t, 2)), checkout: isoDay(addDays(_t, 5)),
    assignedEmail: "recepcion.cayala@spacioam.com", photo: IMG.bedroom, wifi: { network: "SpacioAM_CAY_0902", pass: "suite0902" } },
  { id: "h7", code: "SPA-6Y2N", guestName: "Isabella Fuentes", propertyName: "Spacio AM · Zona 14", propertyShort: "Estudio Lino",
    apartment: "Z14-208", maxCapacity: 2, reservedGuests: 2, checkin: isoDay(addDays(_t, 5)), checkout: isoDay(addDays(_t, 8)),
    assignedEmail: "recepcion.zona14@spacioam.com", photo: IMG.nook, wifi: { network: "SpacioAM_Z14_208", pass: "estudio208" } },
  { id: "h8", code: "SPA-1X4V", guestName: "Andrés Del Cid", propertyName: "Spacio AM · Antigua", propertyShort: "Casa Ratán",
    apartment: "ANT-07", maxCapacity: 6, reservedGuests: 5, checkin: isoDay(addDays(_t, 9)), checkout: isoDay(addDays(_t, 13)),
    assignedEmail: "recepcion.antigua@spacioam.com", photo: IMG.antigua, wifi: { network: "SpacioAM_ANT_07", pass: "casa07ant" } },
];

/* seed one COMPLETED form so the admin summary + watermark are explorable.
   Merges into the store only if that record doesn't already exist. */
function adminSeedRecord() {
  return {
    resId: "h2",
    record: {
      completedAt: Date.now() - 3600000, count: 3, firstName: "Diego",
      booker: { type: "self" },
      guests: [
        { name: "Diego Herrera", id: "2451 88190 0301", docImage: "assets/docs/sample-id.png", main: true },
        { name: "Lucía Herrera", id: "1990 33421 0108", docImage: "assets/docs/sample-id.png" },
        { name: "Tomás Herrera", id: "3012 77650 0114", docImage: "assets/docs/sample-id.png" },
      ],
      contact: { email: "diego.herrera@correo.com", phone: { code: "+502", number: "5590 8842" }, emergency: { code: "+502", number: "4412 7788" } },
      emails: ["diego.herrera@correo.com"],
      acceptedRulesAt: Date.now() - 3600000,
      docsPurged: false, docs: true,
    },
  };
}
const isAdminCode = (code) => ["ADMIN", "SPAADMIN", "SPAADMINISTRACION"].includes(normCode(code));

/* ---------- ADMIN AUTH ---------- */
/* Solo el correo del admin principal (no es secreto). La contraseña nunca va en el código: se entra con la cuenta
   de Spacio AM (SAAuth) o, de respaldo, con un admin guardado en el servidor (hoja Admins, con hash). */
const ADMIN_CREDENTIALS = { email: "jovalle@spacioam.com" };
const ADMINS_KEY = "spacioam_admins";
/* Antes los admins extra se guardaban en el teléfono con su contraseña: se borra esa copia y ya no se guarda nada. */
try { localStorage.removeItem(ADMINS_KEY); } catch (e) {}
function loadAdmins() { return []; }
function saveAdmins() {}
const checkAdminLogin = () => false;   // ya no hay contraseñas en el navegador
const isPrimaryAdmin = (email) => (email || "").trim().toLowerCase() === ADMIN_CREDENTIALS.email;

/* ============================================================
   HOSPITABLE INTEGRATION ADAPTER
   Front-end scaffold ready for a real connection. Two transports:
   · REST API  — https://public.api.hospitable.com/v2 (Bearer token)
   · MCP server — a Model-Context-Protocol endpoint URL
   Settings persist in localStorage. When no live credentials are
   present (prototype default) it resolves the simulated roster so the
   panel is fully explorable. Swap `_liveFetch` for the real call.
   ============================================================ */
/* ============================================================
   BACKEND ADAPTER — Google Apps Script Web App
   Single secure backend for Sheets + Drive + Hospitable.
   The browser only knows the endpoint URL (from config.js or,
   for admins, an override in localStorage). All secrets — the
   Hospitable token, Sheet/Drive permissions — live server-side.

   Recommendation delivered to the client: use Hospitable's REST
   API (not MCP) for this — we only need to LIST reservations, a
   simple query the API covers directly; MCP adds an LLM-oriented
   layer with no benefit here. The token is read server-side.

   Requests use POST with text/plain to avoid the CORS preflight
   that Apps Script Web Apps don't answer. Falls back to the demo
   roster / local persistence when no endpoint is configured.
   ============================================================ */
const BACKEND_CFG_KEY = "spacioam_backend_cfg";
/* ---------- FOTO: la copia en el teléfono para pintar rápido (ds/velocidad.md, regla 8) ----------
   Solo para mostrar al instante lo último que viste; el servidor la reemplaza en cada apertura y ningún botón
   decide con ella. Reglas: por persona (la clave lleva el correo de la sesión), sin documentos (fuera DPI,
   pasaporte, fotos y enlaces de documentos), vence a las 24 h y se borra al cerrar sesión o si la página abre
   sin sesión. Las copias viejas (claves sin correo) se borran al abrir. */
const FOTO_VER = "1";
const FOTO_TTL = 24 * 3600000;
const FOTO_VIEJAS = ["spacioam_roster_cache", "spacioam_doc_cache", "spacioam_cache_reqs", "spacioam_cache_gacc",
  "spacioam_cache_strm", "spacioam_cache_invoices", "spacioam_cache_lt", "spacioam_avail"];
// campos de documentos de identidad (y sus fotos/enlaces) que nunca se guardan en la copia
const FOTO_SIN = { doc: 1, docs: 1, docTipo: 1, docNumero: 1, docNum: 1, docType: 1, docFileId: 1, docFileName: 1, docUrl: 1,
  docImage: 1, docImg: 1, docPhoto: 1, idNumber: 1, id_number: 1, dpi: 1, passport: 1, pasaporte: 1, files: 1, fileId: 1, image: 1, img: 1 };
const FotoLocal = {
  quien() { try { return String(localStorage.getItem("spacioam_admin_session") || "").trim().toLowerCase(); } catch (e) { return ""; } },
  _pre() { return "sa_foto:hola:" + FOTO_VER + ":"; },
  _clave(k, quien) { return this._pre() + quien + ":" + k; },
  sinDocs(v, padre) {
    if (Array.isArray(v)) return v.map((x) => this.sinDocs(x, padre));
    if (!v || typeof v !== "object") return v;
    const o = {};
    Object.keys(v).forEach((k) => {
      if (FOTO_SIN[k]) return;
      if (padre === "guests" && k === "id") return;   // en Invitados, «id» es el número de documento del invitado
      o[k] = this.sinDocs(v[k], k);
    });
    return o;
  },
  leer(k) {
    const q = this.quien(); if (!q) return null;
    try {
      const o = JSON.parse(localStorage.getItem(this._clave(k, q)));
      if (!o || !o.at || Date.now() - o.at > FOTO_TTL) { localStorage.removeItem(this._clave(k, q)); return null; }
      return o.v;
    } catch (e) { return null; }
  },
  guardar(k, v) {
    const q = this.quien(); if (!q || v == null) return;
    try { localStorage.setItem(this._clave(k, q), JSON.stringify({ at: Date.now(), v: this.sinDocs(v) })); }
    catch (e) { try { localStorage.removeItem(this._clave(k, q)); } catch (e2) {} }
  },
  /* todo: al cerrar sesión. Con «soloAjenas»: al abrir, deja solo las copias vigentes de quien tiene la sesión. */
  borrar(soloAjenas) {
    try {
      FOTO_VIEJAS.forEach((k) => localStorage.removeItem(k));
      const q = soloAjenas ? this.quien() : "", mia = q ? this._pre() + q + ":" : null, fuera = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (k.indexOf("sa_foto:hola:") !== 0) continue;
        if (mia && k.indexOf(mia) === 0) {
          try { const o = JSON.parse(localStorage.getItem(k)); if (o && o.at && Date.now() - o.at <= FOTO_TTL) continue; } catch (e) {}
        }
        fuera.push(k);
      }
      fuera.forEach((k) => localStorage.removeItem(k));
    } catch (e) {}
  },
};
// al abrir: fuera las copias viejas y las de otras personas; sin sesión de admin no queda ninguna.
FotoLocal.borrar(true);

const Backend = {
  loadConfig() { try { return JSON.parse(localStorage.getItem(BACKEND_CFG_KEY)) || {}; } catch (e) { return {}; } },
  saveConfig(cfg) { try { localStorage.setItem(BACKEND_CFG_KEY, JSON.stringify(cfg)); } catch (e) {} return cfg; },
  endpoint() {
    let override = (this.loadConfig().endpoint || "").trim();
    const fromConfig = (window.SPACIO_CONFIG && window.SPACIO_CONFIG.backendUrl || "").trim();
    if (override && override === (window.SPACIO_CONFIG && window.SPACIO_CONFIG.backendViejo)) override = "";   // traslado: la dirección vieja guardada a mano no manda
    return override || fromConfig;
  },
  isConnected() { return !!this.endpoint(); },
  disconnect() { return this.saveConfig({ endpoint: "" }); },
  // Cada llamada tiene fecha límite. Sin esto, un backend lento deja la
  // promesa colgada para siempre y el huésped se queda con el spinner puesto.
  _timeoutFor(action, payload) {
    const p = payload || {};
    if (action === "getRegistration") return 30000;
    if (action === "formCompleted") return 20000;
    if (action === "saveDraft") return 90000;
    if (action === "getDraft" || action === "listDrafts") return 30000;
    if (action === "getDocImage") return 25000;
    if (action === "ltUpload" || action === "ltSave") return 120000;
    if (action === "ltList" || action === "ltGuest") return 60000;
    if (action === "findReservation") {
      if (p.sync === "deep") return 210000;   // 60 días
      if (p.sync === "quick") return 90000;   // 5 días
      return 12000;                            // solo caché
    }
    if (action === "listReservations") return p.days === 0 || p.fast === false ? 600000 : 180000;
    if (action === "listCached") return 300000;
    return 45000;
  },
  async call(action, payload) {
    const url = this.endpoint();
    if (!url) throw new Error("no-endpoint");
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), this._timeoutFor(action, payload));
    let json;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // avoids CORS preflight
        body: JSON.stringify({ action, ...(payload || {}) }),
        signal: ctl.signal,
      });
      json = await res.json();
    } catch (e) {
      throw new Error(e && e.name === "AbortError" ? "timeout" : "network-error");
    } finally { clearTimeout(timer); }
    if (action === "findReservation") return { ok: true, raw: true, json: json };
    if (!json.ok) throw new Error(json.error || "backend-error");
    return json;
  },
  async ping() { return this.call("ping"); },
  _lastMeta: null,
  // opts.days → sync window (default 5 days counting today = fast path used by
  // the "Actualizar" button). opts.days = 0 → full 6-month sync (slow).
  async listReservations(opts) {
    const o = opts || { days: 5, fast: true };
    if (this.isConnected()) {
      // connected → always show real backend data (even if empty); never demo
      try {
        const json = await this.call("listReservations", { days: o.days || 0, fast: o.fast !== false });
        this._lastMeta = json.meta || null;
        return json.reservations || [];
      } catch (e) {
        this._lastMeta = { error: String(e && e.message || e) };
        return [];
      }
    }
    this._lastMeta = null;
    return new Promise((resolve) => setTimeout(() => resolve(HOSPITABLE), 260));
  },
  // instant cache read (Reservas sheet) — no Hospitable call
  cachedRoster() {
    const list = FotoLocal.leer("roster"); return Array.isArray(list) && list.length ? { list } : null;
  },
  saveRoster(list) { if (list && list.length) FotoLocal.guardar("roster", list); },
  /* Actualizar en dos pasos para que el panel nunca se quede esperando:
     1) sync con Hospitable (~10-20 s) → se fusiona con la lista que ya está en pantalla y se muestra YA.
     2) lectura de la hoja en segundo plano (puede tardar minutos si la hoja está pesada) → onSheet(lista, meta). */
  _mergeRoster(base, incoming, incomingWins) {
    const nc = (x) => String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const by = {}; (base || []).forEach((r) => { const k = nc(r.code); if (k) by[k] = r; });
    let added = 0;
    (incoming || []).forEach((r) => {
      const k = nc(r.code); if (!k) return;
      const cur = by[k];
      if (!cur) { by[k] = { ...r, statusForm: r.statusForm || "" }; added++; return; }
      // el estado del formulario solo lo cambia la hoja; Hospitable actualiza fechas, nombre, huéspedes
      by[k] = incomingWins ? { ...cur, ...r, statusForm: r.statusForm || cur.statusForm || "", photo: r.photo || cur.photo || "" }
                           : { ...cur, ...r, statusForm: cur.statusForm || r.statusForm || "", photo: cur.photo || r.photo || "" };
    });
    return { list: Object.values(by), added };
  },
  async refreshRoster(opts, onSheet) {
    const o = opts || { days: 90, fast: true };
    if (!this.isConnected()) { this._lastMeta = null; return new Promise((r) => setTimeout(() => r(HOSPITABLE), 260)); }
    const prev = (this.cachedRoster() || {}).list || [];
    let meta = {}, hosp = [];
    try {
      const json = await this.call("listReservations", { days: o.days || 0, fast: o.fast !== false, withCached: true });
      meta = { ...(json.meta || {}) }; hosp = json.reservations || [];
      if (Array.isArray(json.cached) && json.cached.length) {
        // la instantánea del servidor es la verdad para TODOS los dispositivos (nunca la memoria local de este);
        // lo recién leído de Hospitable solo refresca fechas/nombres y añade lo que aún no esté guardado
        const m = this._mergeRoster(json.cached, hosp, false);
        meta.hospRows = hosp.length; meta.sheetRows = json.cached.length; meta.notInSheet = m.added; meta.sheetPending = false;
        this._lastMeta = meta; this.saveRoster(m.list); return m.list;
      }
    } catch (e) { meta = { error: "Hospitable no respondió (" + String(e && e.message || e) + "). Se conserva la lista anterior." }; }
    const m1 = this._mergeRoster(prev, hosp, false);
    meta.hospRows = hosp.length; meta.notInSheet = m1.added; meta.sheetPending = true;
    this._lastMeta = meta;
    if (m1.list.length) this.saveRoster(m1.list);
    // paso 2 · la hoja, sin bloquear
    this.call("listCached").then((j2) => {
      const sheet = j2.reservations || [];
      const base = (this.cachedRoster() || {}).list || m1.list;
      const m2 = this._mergeRoster(base, sheet, true);
      const meta2 = { ...meta, sheetPending: false, sheetRows: sheet.length, notInSheet: Math.max(0, m2.list.length - sheet.length) };
      this._lastMeta = meta2;
      if (m2.list.length) this.saveRoster(m2.list);
      if (onSheet) onSheet(m2.list.length ? m2.list : null, meta2);
    }).catch((e2) => {
      const meta2 = { ...meta, sheetPending: false, sheetError: String(e2 && e2.message || e2) };
      this._lastMeta = meta2; if (onSheet) onSheet(null, meta2);
    });
    return m1.list.length ? m1.list : null;
  },
  async listCached() {
    if (this.isConnected()) {
      try { const json = await this.call("listCached"); this._lastMeta = json.meta || null; const l = json.reservations || []; this.saveRoster(l); return l; }
      catch (e) { this._lastMeta = { error: String(e && e.message || e) }; return null; }
    }
    this._lastMeta = null;
    return new Promise((resolve) => setTimeout(() => resolve(HOSPITABLE), 120));
  },
  // sync: "" (solo caché, instantáneo) | "quick" (5 días) | "deep" (60 días).
  // Devuelve { reservation, canSync } para que el huésped pueda escalar él mismo.
  // Incidencias — "Notificar problema al host". Si no hay backend, deja la
  // incidencia en localStorage para que el panel la muestre igual.
  async reportProblem({ code, stage, note }) {
    if (this.isConnected()) {
      try { await this.call("reportProblem", { code, stage: stage || "", note: note || "", device: (typeof navigator !== "undefined" && navigator.userAgent) || "" }); return { ok: true }; }
      catch (e) { /* guarda local abajo */ }
    }
    try {
      if (typeof loadStore !== "function") return { ok: true, local: true };
      const s = loadStore();
      const list = s.incidents || [];
      if (!list.some((i) => normCode(i.code) === normCode(code) && i.status === "pendiente")) {
        list.push({ at: Date.now(), code, stage: stage || "", status: "pendiente", note: note || "" });
      }
      saveStore({ ...s, incidents: list });
    } catch (e) {}
    return { ok: true, local: true };
  },
  async listIncidents() {
    if (this.isConnected()) {
      try { const j = await this.call("listIncidents"); return { pending: j.pending || [], frequent: j.frequent || [] }; } catch (e) { return { pending: [], frequent: [] }; }
    }
    if (typeof loadStore !== "function") return { pending: [], frequent: [] };
    const list = (loadStore().incidents || []).map((i) => ({ ...i, id: i.at + "|" + i.code }));
    return { pending: list.filter((i) => i.status === "pendiente"), frequent: list.filter((i) => i.status === "vinculado") };
  },
  async resolveIncident(payload) {
    if (this.isConnected()) {
      try { await this.call("resolveIncident", payload); return { ok: true }; } catch (e) {}
    }
    if (typeof loadStore !== "function") return { ok: true, local: true };
    const s = loadStore();
    const list = (s.incidents || []).map((i) =>
      (i.at + "|" + i.code) === payload.id
        ? { ...i, status: payload.action === "link" ? "vinculado" : payload.action === "reopen" ? "pendiente" : "descartado", linkedCode: payload.linkedCode || "", errorType: payload.errorType || "" }
        : i);
    saveStore({ ...s, incidents: list });
    return { ok: true, local: true };
  },
  // Una sola fuente de verdad: si hay backend, los contadores salen SIEMPRE de
  // la hoja. localStorage solo se usa cuando no hay conexión — antes un fallo
  // silencioso mezclaba ambos y el contador no coincidía con la lista.
  async adminAlerts() {
    if (this.isConnected()) {
      try { return await this.call("adminAlerts"); } catch (e) {}
      try {
        const [inv, inc] = await Promise.all([this.listInvoices(), this.listIncidents()]);
        return { ok: true, invoices: (inv || []).length, incidents: ((inc && inc.pending) || []).length, staleSync: false, lastSync: "", requests: 0 };
      } catch (e) {}
      return { ok: true, invoices: 0, incidents: 0, staleSync: false, lastSync: "", requests: 0 };
    }
    const s = typeof loadStore === "function" ? loadStore() : {};
    return {
      ok: true,
      invoices: (s.invoices || []).filter((i) => i.status !== "done").length,
      incidents: (s.incidents || []).filter((i) => i.status === "pendiente").length,
      staleSync: false, lastSync: "", requests: 0,
    };
  },

  // el admin elimina una notificación de forma permanente: archiva en la hoja
  async purgeAlerts({ kind }) {
    if (!this.isConnected()) {
      // sin backend: al menos limpia lo local para que el contador cuadre
      try {
        const s = loadStore();
        if (kind === "invoices") saveStore({ ...s, invoices: (s.invoices || []).map((i) => ({ ...i, status: "done" })) });
        if (kind === "incidents") saveStore({ ...s, incidents: (s.incidents || []).map((i) => ({ ...i, status: "descartado" })) });
      } catch (e) {}
      return { ok: true, offline: true };
    }
    try { return await this.call("purgeAlerts", { kind }); } catch (e) { return { ok: false }; }
  },

  async listInvoices() {    if (this.isConnected()) {
      try { const j = await this.call("listInvoices"); const l = j.invoices || []; this._cacheList("invoices", l); return l; } catch (e) { return []; }
    }
    const s = typeof loadStore === "function" ? loadStore() : {};
    return (s.invoices || []).filter((i) => i.status !== "done").map((i, n) => ({ ...i, id: (i.at || n) + "|" + (i.code || "") }));
  },
  async resolveInvoice(payload) {
    if (this.isConnected()) {
      try { await this.call("resolveInvoice", payload); return { ok: true }; } catch (e) { return { ok: false, error: (e && e.message) || "backend-error" }; }
    }
    if (typeof loadStore !== "function") return { ok: true };
    const s = loadStore();
    const list = (s.invoices || []).map((i, n) => ((i.at || n) + "|" + (i.code || "")) === payload.id ? { ...i, status: payload.action === "reopen" ? "pendiente" : "done" } : i);
    saveStore({ ...s, invoices: list });
    return { ok: true, local: true };
  },

  // Enlaces firmados por reserva: entran directo a la estancia (y opcionalmente
  // a una sección) sin pedir el código.
  async guestLink({ code, tile, base }) {
    if (!this.isConnected()) return { ok: false, error: "no-endpoint" };
    try { return await this.call("guestLink", { code, tile: tile || "", base: base || "" }); }
    catch (e) { return { ok: false, error: (e && e.message) || "backend-error" }; }
  },
  // la firma del enlace con que entró el huésped: con ella un pedido suyo (la factura) llega comprobado
  _firmas: {},
  _guardarFirma(code, sig) { this._firmas[normCode(code)] = sig; try { localStorage.setItem("spacioam_firma_" + normCode(code), sig); } catch (e) {} },
  firmaDe(code) { const k = normCode(code); try { return this._firmas[k] || localStorage.getItem("spacioam_firma_" + k) || ""; } catch (e) { return this._firmas[k] || ""; } },
  async openLink({ code, sig }) {
    if (this.isConnected()) {
      try { const j = await this.call("openLink", { code, sig }); if (j.reservation) this._guardarFirma(code, sig); return { reservation: j.reservation || null }; } catch (e) { return { reservation: null, error: (e && e.message) || "bad-link" }; }
    }
    return { reservation: findReservation(code) };
  },

  async findReservation(code, sync) {
    if (this.isConnected()) {
      try {
        const r = await this.call("findReservation", { code, sync: sync || "" });
        const json = r.raw ? r.json : r;
        // not-found no es un error: el backend dice hasta dónde se puede escalar
        if (json.reservation) this.saveReservation(json.reservation);
        return { reservation: json.reservation || null, canSync: json.canSync || "", fresh: true, tope: json.error === "tope" };   // «tope»: no se buscó, se ofrece intentar otra vez o avisar
      } catch (e) {
        // timeout / red caída → deja reintentar el MISMO nivel, pero informa
        // qué pasó para que el pop-up ofrezca también notificar al host.
        const local = findReservation(code) || this.cachedReservation(code);
        if (local) return { reservation: local, canSync: "" };
        return { reservation: null, canSync: sync || "quick", timedOut: true, offline: e && e.message === "network-error" };
      }
    }
    const local = findReservation(code) || this.cachedReservation(code);
    return { reservation: local, canSync: local ? "" : (sync === "quick" ? "deep" : sync === "deep" ? "" : "quick") };
  },

  /* ---- reservas ya validadas en este dispositivo: entrada instantánea ----
     Guardamos la última versión conocida de cada reserva. Al volver a entrar,
     el huésped pasa sin esperar al backend; la reserva se refresca detrás. */
  RES_KEY: "spacioam_res_cache",
  _resCache() { try { return JSON.parse(localStorage.getItem(this.RES_KEY)) || {}; } catch (e) { return {}; } },
  cachedReservation(code) {
    const n = normCode(code); if (!n) return null;
    const c = this._resCache()[n];
    return c && c.r ? c.r : null;
  },
  saveReservation(r) {
    if (!(r && r.code)) return;
    try {
      const all = this._resCache();
      all[normCode(r.code)] = { at: Date.now(), r };
      localStorage.setItem(this.RES_KEY, JSON.stringify(all));
    } catch (e) {}
  },

  /* caché genérica de listas de seguimiento: pinta al instante, refresca detrás */
  cachedList(key) { const l = FotoLocal.leer("lista_" + key); return Array.isArray(l) ? l : null; },
  _cacheList(key, list) { if (Array.isArray(list)) FotoLocal.guardar("lista_" + key, list); },

  /* ---- solicitudes de nuevos invitados ---- */
  async listGuestAccess() {
    if (this.isConnected()) {
      try { const j = await this.call("listGuestAccess"); const l = j.groups || []; this._cacheList("gacc", l); return l; } catch (e) { return null; }
    }
    if (typeof loadStore !== "function") return [];
    return (loadStore().guestAccess || []).map((g, i) => ({
      id: (g.at || i) + "|" + (g.code || ""), at: g.at, code: g.code, apartment: g.apartment,
      guests: g.guests || [], needsApproval: g.status === "needs-approval", status: g.decision || (g.status === "needs-approval" ? "requiere-aprobación" : "auto-autorizado"),
    })).reverse();
  },
  async resolveGuestAccess(payload) {
    if (this.isConnected()) { try { return await this.call("resolveGuestAccess", payload); } catch (e) { return { ok: false }; } }
    if (typeof loadStore !== "function") return { ok: true };
    const s = loadStore();
    const st = payload.decision === "approved" ? "aprobado" : payload.decision === "rejected" ? "rechazado" : "eliminado";
    const list = (s.guestAccess || []).map((g, i) => ((g.at || i) + "|" + (g.code || "")) === payload.id ? { ...g, decision: st } : g)
      .filter((g) => g.decision !== "eliminado");
    saveStore({ ...s, guestAccess: list });
    return { ok: true, local: true };
  },

  /* ---- fotos de QR para acceso a streaming ---- */
  async streamingRequest({ code, apartment, image, note }) {
    if (this.isConnected()) {
      try { return await this.call("streamingRequest", { code, apartment, image, note: note || "" }); } catch (e) { /* guarda local */ }
    }
    try {
      const s = loadStore();
      const list = s.streaming || [];
      list.push({ at: Date.now(), code, apartment, image, note: note || "", status: "pendiente" });
      saveStore({ ...s, streaming: list });
    } catch (e) {}
    return { ok: true, local: true };
  },
  async listStreaming() {
    if (this.isConnected()) {
      try { const j = await this.call("listStreaming"); const l = j.items || []; this._cacheList("strm", l); return l; } catch (e) { return null; }
    }
    if (typeof loadStore !== "function") return [];
    return (loadStore().streaming || []).map((x, i) => ({ ...x, id: (x.at || i) + "|" + (x.code || ""), url: x.image || "" })).reverse();
  },
  async resolveStreaming(payload) {
    if (this.isConnected()) { try { return await this.call("resolveStreaming", payload); } catch (e) { return { ok: false }; } }
    if (typeof loadStore !== "function") return { ok: true };
    const s = loadStore();
    const list = (s.streaming || []).map((x, i) => ((x.at || i) + "|" + (x.code || "")) === payload.id
      ? { ...x, status: payload.action === "delete" ? "eliminado" : payload.action === "reopen" ? "pendiente" : "resuelto" } : x)
      .filter((x) => x.status !== "eliminado");
    saveStore({ ...s, streaming: list });
    return { ok: true, local: true };
  },

  /* ---- reiniciar un formulario mal enviado ---- */
  async resetForm({ code, by }) {
    if (this.isConnected()) { try { return await this.call("resetForm", { code, by: by || "" }); } catch (e) { return { ok: false }; } }
    return { ok: true, offline: true };
  },
  /* el huésped validó su código → marca la reserva "en proceso" (no pisa completo) */
  async formStarted(code, start) {
    if (!this.isConnected()) return { ok: true, offline: true };
    try { return await this.call("formStarted", { code, start: !!start }); } catch (e) { return { ok: false }; }
  },
  /* borrador del formulario: se guarda al pasar cada paso (fotos solo la 1.ª vez) */
  async saveDraft(payload) {
    if (!this.isConnected()) return { ok: false, offline: true };
    for (let i = 0; i < 2; i++) {
      try { const r = await this.call("saveDraft", payload); if (r && r.ok) return r; } catch (e) { if (e && e.message === "sin-reserva") return { ok: false }; }   // aún no está en la hoja: se queda en el teléfono
      await new Promise((r) => setTimeout(r, 1500));
    }
    return { ok: false };
  },
  async getDraft(code) {
    if (!this.isConnected()) return null;
    try { const r = await this.call("getDraft", { code }); return r && r.ok ? r.draft : null; } catch (e) { return null; }
  },
  async listDrafts() {
    if (!this.isConnected()) return null;
    try { const r = await this.call("listDrafts", {}); return r && r.ok ? r.drafts || {} : null; } catch (e) { return null; }
  },
  /* el huésped terminó: marca 'completo' de inmediato (llamada mínima), antes
     del envío grande. Reintenta: es lo que hace que el panel lo detecte ya. */
  async formCompleted(code) {
    if (!this.isConnected()) return { ok: true, offline: true };
    for (let i = 0; i < 3; i++) {
      try { const r = await this.call("formCompleted", { code }); if (r && r.ok) return r; } catch (e) {}
      await new Promise((r) => setTimeout(r, 1200 * (i + 1)));
    }
    return { ok: false };
  },
  async getRegistration(code) {
    // full registration data (Formularios + Huespedes) for a completed booking,
    // so the admin summary works even if it was filled on another device.
    // Las imágenes NO vienen aquí: se piden una por una con getDocImage.
    // Reintenta solo: el admin no debería tener que presionar "reintentar".
    if (!this.isConnected()) return null;
    this._lastRegError = "";
    for (let i = 0; i < 3; i++) {
      try {
        const json = await this.call("getRegistration", { code });
        if (json && json.record) return json.record;
        this._lastRegError = (json && json.error) || "not-found";
        if (this._lastRegError === "not-found") return null;
      } catch (e) { this._lastRegError = String((e && e.message) || e); }
      if (i < 2) await new Promise((r) => setTimeout(r, 900 * (i + 1)));
    }
    return null;
  },
  /* Documentos: las imágenes NO se guardan en el teléfono. Solo quedan en la memoria de esta pestaña (las 8 más
     recientes) para que volver a abrir un resumen sea instantáneo; al cerrar o recargar la página desaparecen. */
  _docMem: {},
  cachedDocImage(fileId) { const c = this._docMem[fileId]; return (c && c.img) || ""; },
  _saveDocImage(fileId, img) {
    if (!img) return;
    const all = this._docMem; all[fileId] = { at: Date.now(), img };
    Object.keys(all).sort((a, b) => all[b].at - all[a].at).slice(8).forEach((k) => { delete all[k]; });
  },
  async getDocImage(fileId, code) {   // code: el huésped sin sesión solo ve las fotos de su borrador
    if (!fileId) return "";
    const hit = this.cachedDocImage(fileId);
    if (hit) return hit;
    if (!this.isConnected()) return "";
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const json = await this.call("getDocImage", code ? { fileId, code } : { fileId });
        const img = json.image || "";
        if (img) { this._saveDocImage(fileId, img); return img; }
        return "";
      } catch (e) { if (attempt) return ""; }
    }
    return "";
  },
  async sendTestEmail(to) {
    if (!this.isConnected()) return { ok: false, offline: true };
    return this.call("testEmail", { to });
  },
  async sendTestWhatsApp(to) {
    if (!this.isConnected()) return { ok: false, offline: true };
    return this.call("testWhatsApp", { to });
  },
  async listContacts() {
    if (!this.isConnected()) return null;
    try { return await this.call("listContacts"); } catch (e) { return null; }
  },
  async storageStats(opts) {
    if (!this.isConnected()) return null;
    try { return await this.call("storageStats", opts || {}); } catch (e) { return null; }
  },
  /* Seguimiento completo en UNA sola llamada: solicitudes + invitados +
     streaming + facturas + almacenamiento. Cinco viajes a Apps Script eran la
     razón por la que la pestaña tardaba tanto en pintar. */
  async seguimientoAll() {
    if (!this.isConnected()) return null;
    try {
      const j = await this.call("seguimientoAll");
      if (!j || !j.ok) return null;
      this._cacheList("reqs", j.requests || []);
      this._cacheList("gacc", j.gacc || []);
      this._cacheList("strm", j.streaming || []);
      this._cacheList("invoices", j.invoices || []);
      return j;
    } catch (e) { return null; }
  },
  async hostRequestResolve(payload) {
    if (!this.isConnected()) return { ok: false, offline: true };
    return this.call("hostRequestResolve", payload);
  },
  async listRequests() {
    if (!this.isConnected()) return null;
    try { const j = await this.call("listRequests"); const l = j.requests || []; this._cacheList("reqs", l); return l; } catch (e) { return null; }
  },
  /* Con sesión (panel) el servidor devuelve todas las fichas. Sin sesión (huésped) solo la de SU reserva: hay que
     mandar el código, y dentro de la ventana de su estancia trae WiFi e instrucciones (Código.js, propInfoHuesped_). */
  async listPropertyInfo(code) {
    if (!this.isConnected()) return null;
    try { const j = await this.call("listPropertyInfo", code ? { code } : {}); return j.info || {}; } catch (e) { return null; }
  },
  /* Código de la reserva abierta en la app del huésped: lo manda readDocument (sin sesión solo lee con un código válido). */
  reservaActual: "",
  async listSendLog(arg) {
    if (!this.isConnected()) return null;
    const body = typeof arg === "object" && arg !== null ? arg : { limit: arg || 80 };
    try { const j = await this.call("listSendLog", body); return j.log || []; } catch (e) { return null; }
  },
  async contactsAvailability(names) {
    if (!this.isConnected()) return null;
    try {
      const j = await this.call("contactsAvailability", { names: names || [] });
      const a = j.availability || {};
      FotoLocal.guardar("avail", a);
      return a;
    } catch (e) { return null; }
  },
  async listAdmins() {
    if (!this.isConnected()) return null;
    try { const json = await this.call("listAdmins"); return json.admins || []; } catch (e) { return null; }
  },
  async saveAdmin(email, password, createdBy) {
    if (!this.isConnected()) return { ok: false, offline: true };
    return this.call("saveAdmin", { email, password, createdBy });
  },
  async removeAdmin(email) {
    if (!this.isConnected()) return { ok: false, offline: true };
    return this.call("removeAdmin", { email });
  },
  async adminLogin(email, password) {
    if (!this.isConnected()) return { ok: false };
    try { return await this.call("adminLogin", { email, password }); } catch (e) { return { ok: false }; }
  },
  async submitForm(reservation, form) {
    if (!this.isConnected()) return { ok: false, offline: true };
    // Reintenta: si el envío se corta (red del huésped, Drive lento), el
    // registro se perdía y la reserva quedaba marcada sin datos que leer.
    let last = null, esperas = 0;
    for (let i = 0; i < 3; i++) {
      try {
        const r = await this.call("submitForm", { reservation, form, sig: this.firmaDe(reservation && reservation.code) });
        if (r && r.ok !== false) return r;
        last = r;
      } catch (e) { last = { ok: false, error: String((e && e.message) || e) }; }
      const err = last && last.error;
      if (err === "code-invalid") return last;   // la reserva no existe: repetir no cambia nada
      // el primer envío sigue buscando la reserva en el servidor: se le da tiempo sin gastar un intento
      if (err === "buscando" && esperas++ < 5) { i--; await new Promise((res) => setTimeout(res, 30000)); continue; }
      if (i < 2) await new Promise((res) => setTimeout(res, 2500 * (i + 1)));
    }
    // se cortó la conexión, pero a veces el servidor sí lo guardó: se le pregunta antes de decir que no
    try {
      const c = await this.call("findReservation", { code: reservation && reservation.code, sync: "" });
      const x = ((c.raw ? c.json : c) || {}).reservation;
      if (x && x.statusForm === "completo" && !/^(no-guardado|ocupado)$/.test((last && last.error) || "")) return { ok: true, confirmado: true };
    } catch (e) {}
    return last || { ok: false };
  },
  async createAccount(payload) {
    if (!this.isConnected()) return { ok: false, offline: true };
    return this.call("createAccount", payload);
  },
  async listStations() {
    if (this.isConnected()) {
      try { const json = await this.call("listStations"); return json.stations || []; } catch (e) { return null; }
    }
    // demo: derive from the sample roster so the screen is explorable
    return HOSPITABLE_PROPERTIES.map((nm) => ({ propertyName: nm, email1: "", email2: "", phone1: "", phone2: "" }));
  },
  async saveStation(station) {
    if (!this.isConnected()) return { ok: false, offline: true };
    return this.call("saveStation", station);
  },
  async login(email, password) {
    if (!this.isConnected()) return { ok: false, offline: true };
    return this.call("login", { email, password });
  },
};
/* backwards-compat alias for existing admin references */

/* ── Long Term: textos, backend y datos demo ── */
const LT_T_ES = {
  tab: "Long Term", eyebrow: "Estancias largas", title: "Long Term", sub: "Reservas por periodo, sus pagos y la conversación con cada huésped.",
  newRes: "Nueva reserva", search: "Buscar huésped, propiedad o código", all: "Todas", active: "Activas", ended: "Terminadas",
  kActive: "Activas", kReview: "Por revisar", kOverdue: "Vencidos", kUnread: "Mensajes",
  thNext: "Próximo pago", empty: "Sin reservas Long Term todavía.",
  st: { pendiente: "Pendiente", revision: "En revisión", verificado: "Verificado", rechazado: "Rechazado", vencido: "Vencido", activa: "Activa", terminada: "Terminada", porDefinir: "Por definir" },
  guest: "Huésped", name: "Nombre completo", phone: "Teléfono", email: "Correo", docType: "Tipo de documento", docNum: "Número de documento", docImg: "Foto del documento",
  stay: "Estancia", prop: "Propiedad", entry: "Entrada", endType: "Fin", endDate: "Con fecha", endOpen: "Indefinido", exit: "Salida",
  amount: "Monto por periodo", currency: "Moneda", payDay: "Día de cobro", notes: "Notas internas", save: "Guardar", cancel: "Cancelar", saving: "Guardando…",
  freq: "Periodo de cobro", fMensual: "Mensual", fQuincenal: "Quincenal", fSemanal: "Semanal", fCustom: "Personalizado", everyDays: "Cada cuántos días",
  luz: "Luz", luzToggle: "El huésped paga la luz", luzHint: "Cada periodo tendrá un cobro de luz sin monto fijo: el huésped sube su recibo pagado, aparte de la renta.",
  luzSet: "Poner monto de luz", luzPending: "Luz sin monto", luzVar: "Según recibo",
  payDayHint: (d) => "Se cobra el " + d + " de cada mes. Si el mes no tiene ese día (p. ej. febrero), se cobra el último día del mes.",
  quickEdit: "Edición rápida", swipeHint: "Desliza a la izquierda para eliminar · a la derecha para editar rápido", undo: "Deshacer",
  linkReady: "Enlace del huésped", copyAgain: "Copiar", copyFail: "Mantén presionado el enlace para copiarlo.",
  rent: "Renta", adjust: "Ajustar", adjustTitle: "Ajustar periodo", apply: "Aplicar", adjusted: "Ajustado",
  periods: "Periodos", messages: "Mensajes", log: "Envíos", noLog: "Sin envíos registrados.", noMsgs: "Sin mensajes.",
  verify: "Verificar", reject: "Rechazar", reason: "Motivo del rechazo", viewProof: "Ver comprobante", reply: "Escribe una respuesta", send: "Enviar",
  copyLink: "Copiar enlace", sendLink: "Enviar enlace", regen: "Regenerar enlace", regenWarn: "El enlace anterior dejará de funcionar.",
  copied: "Enlace copiado", end: "Terminar estancia", reopen: "Reactivar", edit: "Editar",
  del: "Eliminar", delConfirm: "Eliminar definitivamente", deleting: "Eliminando…", deleted: "Reserva eliminada",
  delWarn: "Se borran la reserva, sus periodos, comprobantes, mensajes y envíos. El enlace del huésped deja de funcionar. No se puede deshacer.",
  created: "Reserva creada", savedOk: "Cambios guardados", savingLong: "Guardando la reserva…",
  savingHint: "Estamos creando los periodos de cobro. Puede tardar unos segundos; no cierres esta ventana.",
  retrySafe: "Puedes volver a presionar Guardar: no se creará una reserva duplicada.",
  sendTitle: "Enviar enlace", channel: "Canal", msgLabel: "Mensaje", sent: "Enviado",
  linkMsg: (n, p, url) => (n ? "Hola " + n + ", este" : "Hola, este") + " es tu perfil de estancia en " + p + ". Ahí ves tus periodos pendientes, subes tus comprobantes y nos escribes: " + url,
  missingData: "Datos por completar", due: "Vence", paidWith: "Comprobante", ref: "Referencia", payDate: "Fecha de pago", paid: "Monto pagado", comment: "Comentario",
  /* huésped */
  gEyebrow: "Tu estancia", gHello: (n) => n ? "Hola, " + n + "." : "Hola.", gSub: "Tus pagos, tus comprobantes y una línea directa con nosotros.",
  gPending: "Pendientes", gAllClear: "Estás al día. Gracias.", gUpload: "Enviar comprobante", gSelect: "¿Qué periodos cubre este pago?",
  gOverdue: "Vencidos", gNow: "Por pagar", gNext: "Próximos",
  bOne: "Un comprobante", bMany: "Varios a la vez", bPick: "Elegir comprobantes", bPeriod: "Periodo", bAuto: "Automático",
  bHint: "Sube todos tus comprobantes juntos. Los ordenamos por fecha de depósito y cubren primero el periodo pendiente más antiguo. Revisa la fecha y el monto de cada uno; si algo no cuadra, elige el periodo a mano.",
  bNone: "Sin periodo pendiente para este comprobante", bSummary: (n, p) => n + (n === 1 ? " comprobante" : " comprobantes") + " · " + p + (p === 1 ? " periodo cubierto" : " periodos cubiertos"),
  bSend: (n) => n === 1 ? "Enviar 1 comprobante" : "Enviar " + n + " comprobantes", bSending: (i, n) => "Enviando " + i + " de " + n + "…",
  bFailed: (n) => (n === 1 ? "Un comprobante no se pudo enviar" : n + " comprobantes no se pudieron enviar") + ". Siguen en la lista: intenta de nuevo.",
  gFiles: "Comprobante (foto o PDF, hasta 5 archivos)", gAddFile: "Agregar archivo", gSending: "Enviando…", gDone: "Recibimos tu comprobante. Te avisamos al verificarlo.",
  gLuzWait: "Monto por confirmar", gLuzNote: "La luz va en un comprobante aparte. Sube tu recibo pagado y escribe cuánto pagaste.",
  gHistory: "Historial", gMessages: "Mensajes", gWrite: "Escríbenos", gInvalid: "Este enlace ya no es válido. Pídenos uno nuevo.", gSince: "Desde", gUntil: "Hasta", gOpenEnd: "Sin fecha de salida",
  gMissing: "Selecciona al menos un periodo y agrega tu comprobante.", perMonth: "mes", perPeriod: "periodo",
  gAsk: {
    intro: "Y de paso, para tenerte bien registrado:",
    nombre: ["¿Cómo te llamas?", "Tu nombre completo"],
    email: ["¿A qué correo te avisamos cuando verifiquemos tus pagos?", "tu@correo.com"],
    telefono: ["¿Un número para escribirte si hace falta?", "+502 5555 5555"],
    doc: ["Tu documento de identidad, para tu expediente.", "Número de DPI o pasaporte"],
    docPhoto: "Foto del documento", optional: "Opcional",
  },
  rc: {
    title: "Sube tu comprobante", sub: "Foto o PDF. Puedes subir varios a la vez: leemos cada uno y lo asignamos al periodo que corresponde según la fecha del depósito.",
    pick: "Elegir archivos", drop: "Suelta aquí tus comprobantes", addMore: "Agregar otro", reading: "Leyendo comprobante…",
    next: (l, m, d) => "Te toca " + l + " · " + m + " · vence " + d, overdue: (n, m) => (n === 1 ? "Tienes 1 periodo vencido" : "Tienes " + n + " periodos vencidos") + " · " + m, clear: "Estás al día. Si adelantas un pago, súbelo aquí.",
    covers: "Cubre", partialTo: (l, f) => "Abono a " + l + " · faltan " + f, noAssign: "Sin periodo asignado", edit: "Corregir", done: "Listo", manualHint: "No pudimos leerlo bien. Escribe la fecha, el monto y la referencia tal como aparecen.",
    concept: "Concepto", bank: "Banco", summary: (n, m) => (n === 1 ? "1 comprobante" : n + " comprobantes") + " · " + m, skipped: (n) => n === 1 ? "1 no se enviará: revisa el aviso." : n + " no se enviarán: revisa los avisos.",
    send: (n) => n === 1 ? "Enviar comprobante" : "Enviar " + n + " comprobantes", sending: (i, n) => "Enviando " + i + " de " + n + "…",
    sent: "Recibimos tus comprobantes. Te avisamos al verificarlos.", failed: (n) => (n === 1 ? "Uno no se pudo enviar" : n + " no se pudieron enviar") + ". Siguen en la lista: intenta de nuevo.",
    statement: "Tu estado de cuenta", paidPart: (a, f) => "Abonado " + a + " · faltan " + f, max: "Máximo 12 comprobantes por envío.", tooBig: "Un archivo pesa más de 8 MB.",
    flag: {
      notReceipt: "No pudimos confirmar que sea un comprobante. Puedes enviarlo igual: el equipo lo revisa.", dupBatch: "Este archivo ya está en la lista.", dupSent: "Ya recibimos este comprobante antes.",
      future: "La fecha es posterior a hoy. Revísala.", pendingTx: "La transferencia aparece como pendiente o rechazada. Súbela cuando se acredite.",
      missing: "Falta la fecha o el monto.", noPeriod: "No hay un periodo pendiente para esta fecha. Elige uno a mano o quítalo.",
      partial: (f) => "El monto es menor al pactado: faltan " + f + ". Puedes subir otro comprobante para completarlo.", excess: (f) => "Sobran " + f + ". Lo revisamos como saldo a favor.",
      currency: (c) => "El comprobante está en " + c + " y tu renta en otra moneda. Lo revisamos con el tipo de cambio.", old: "Es un depósito antiguo para tus periodos pendientes. ¿Es el comprobante correcto?",
      edited: "Corregiste datos que leímos del comprobante. Lo revisamos con cuidado.", manual: "Datos escritos a mano.", refSeen: "Ya enviaste un comprobante con esta referencia.",
      dateFixed: (x) => "Interpretamos la fecha como " + x + " (día/mes/año). Revísala.",
      hintDiff: (x, y) => "El comprobante menciona " + x + "; lo aplicamos a " + y + ", el pendiente más antiguo. Si no es así, cámbialo en Corregir.",
      resend: "Este comprobante fue rechazado antes. Lo revisamos de nuevo.", noLuz: "Parece un recibo de luz y tu estancia no incluye ese cobro.", tampered: "Algo en la imagen se ve alterado. Lo revisamos con cuidado.",
    },
    srvErr: { duplicado: "Ya recibimos este comprobante.", "ya-enviado": "Ese periodo ya tiene un comprobante en revisión.", "fecha-futura": "La fecha es posterior a hoy.", "sin-monto": "Falta el monto.", "faltan-datos": "Elige el periodo que paga este comprobante.", conexion: "Se cortó la conexión al enviarlo. Revisa tu internet y toca Enviar de nuevo.", invalid: "Tu enlace venció. Ábrelo de nuevo desde tu correo." },
    aFlag: { "monto-ajustado": "Monto ajustado al del comprobante (diferencia de hasta 10 %)", parcial: "Monto menor al pactado", excedente: "Monto mayor al pactado", moneda: "Moneda distinta", editado: "Datos editados por el huésped", "sin-lectura": "Sin lectura IA", manual: "Escrito a mano",
      "no-acreditado": "Transferencia pendiente o rechazada", manipulacion: "Posible alteración", "fecha-antigua": "Fecha antigua", "ref-repetida": "Referencia repetida", reenvio: "Reenvío tras rechazo", cuenta: "Cuenta destino no coincide", "no-comprobante": "No parece comprobante", "fecha-interpretada": "Fecha interpretada (día/mes/año)", "periodo-lejano": "Periodo lejano a la fecha", reasignado: "Reasignado por el equipo" },
    applied: "Aplicado", read: "Lectura IA",
    why: { due: (d, v) => "Depósito del " + d + " · cubre el pendiente más antiguo a esa fecha (vencía el " + v + ")", next: (d) => "Depósito del " + d + " · sin pendientes a esa fecha: cubre el siguiente periodo", manual: "Periodo elegido a mano", range: (r) => "periodo " + r },
    reassign: "Reasignar", reassignTo: "Asignar a", delComp: "Eliminar comprobante", delCompWarn: "Se borra el comprobante y sus archivos. Los periodos que cubría vuelven a pendiente. No se puede deshacer.", delConfirm: "Eliminar", lockedVerified: "Verificado: para moverlo o borrarlo, primero recházalo.",
    upcoming: (l, m, d) => "Próximo: " + l + " · " + m + " · vence " + d, noDue: "Aún no vence ningún periodo.",
  },
  ex: {
    stay: "Tu estancia", entry: "Entrada", exit: "Salida", openEnd: "Sin fecha", rent: "Renta", payDay: "Día de cobro", payDayV: (d) => "El " + d + " de cada mes",
    daysLeft: (n) => n === 1 ? "Falta 1 día para tu salida" : "Faltan " + n + " días para tu salida",
    allClear: "Estás al día. Gracias.", overdue: (n, m) => (n === 1 ? "1 pago vencido" : n + " pagos vencidos") + " · " + m, next: (l, m, d) => "Próximo pago: " + l + " · " + m + " · vence " + d, inReview: (n) => n === 1 ? "1 pago en revisión" : n + " pagos en revisión",
    pending: "Pendientes", noticeBtn: "Notificar mi salida", noticeTitle: "Notificar tu salida",
    noticeHint: (n, d) => "Avísanos con al menos " + n + " días de anticipación. La fecha más próxima que puedes elegir es el " + d + ".",
    date: "Fecha de salida", reason: "¿Algo que debamos saber? · Opcional", send: "Enviar aviso", sending: "Enviando…", cancel: "Cancelar",
    earlier: (n) => "¿Necesitas salir en menos de " + n + " días? Escríbenos y lo vemos contigo.", earlierBtn: "Escribirnos",
    earlierMsg: "Hola, necesito terminar mi estancia antes del plazo de aviso. Mi fecha de salida sería el ",
    noticed: (d) => "Aviso de salida · " + d, noticedSub: "Lo recibimos. Te escribimos para coordinar la entrega y el cierre de cuenta.", cancelNotice: "Cancelar aviso",
    err: { "aviso-corto": (n) => "La fecha debe ser al menos " + n + " días a partir de hoy.", "despues-salida": "La fecha es posterior al fin de tu contrato." },
    history: "Historial de pagos", paidTotal: "Pagado en tu estancia", showAll: (n) => "Ver todo · " + n, showLess: "Ver menos",
    admNotice: "Aviso de salida del huésped", admApply: "Aplicar como fecha de salida", admApplied: "Fecha aplicada", admSent: "Avisó",
  },
};
const LT_T_EN = {
  tab: "Long Term", eyebrow: "Long stays", title: "Long Term", sub: "Bookings by period, their payments and each guest's conversation.",
  newRes: "New booking", search: "Search guest, property or code", all: "All", active: "Active", ended: "Ended",
  kActive: "Active", kReview: "To review", kOverdue: "Overdue", kUnread: "Messages",
  thNext: "Next payment", empty: "No Long Term bookings yet.",
  st: { pendiente: "Pending", revision: "In review", verificado: "Verified", rechazado: "Rejected", vencido: "Overdue", activa: "Active", terminada: "Ended", porDefinir: "To be set" },
  guest: "Guest", name: "Full name", phone: "Phone", email: "Email", docType: "Document type", docNum: "Document number", docImg: "Document photo",
  stay: "Stay", prop: "Property", entry: "Check-in", endType: "End", endDate: "Fixed date", endOpen: "Open-ended", exit: "Check-out",
  amount: "Amount per period", currency: "Currency", payDay: "Billing day", notes: "Internal notes", save: "Save", cancel: "Cancel", saving: "Saving…",
  freq: "Billing period", fMensual: "Monthly", fQuincenal: "Every 15 days", fSemanal: "Weekly", fCustom: "Custom", everyDays: "Every how many days",
  luz: "Electricity", luzToggle: "Guest pays electricity", luzHint: "Each period gets an electricity charge with no fixed amount: the guest uploads the paid bill, separate from rent.",
  luzSet: "Set electricity amount", luzPending: "Electricity without amount", luzVar: "Per bill",
  payDayHint: (d) => "Charged on day " + d + " of every month. If a month doesn't have that day (e.g. February), it's charged on the month's last day.",
  quickEdit: "Quick edit", swipeHint: "Swipe left to delete · right to quick edit", undo: "Undo",
  linkReady: "Guest link", copyAgain: "Copy", copyFail: "Long-press the link to copy it.",
  rent: "Rent", adjust: "Adjust", adjustTitle: "Adjust period", apply: "Apply", adjusted: "Adjusted",
  periods: "Periods", messages: "Messages", log: "Sends", noLog: "No sends yet.", noMsgs: "No messages.",
  verify: "Verify", reject: "Reject", reason: "Rejection reason", viewProof: "View receipt", reply: "Write a reply", send: "Send",
  copyLink: "Copy link", sendLink: "Send link", regen: "Regenerate link", regenWarn: "The previous link will stop working.",
  copied: "Link copied", end: "End stay", reopen: "Reactivate", edit: "Edit",
  del: "Delete", delConfirm: "Delete permanently", deleting: "Deleting…", deleted: "Reservation deleted",
  delWarn: "This removes the reservation, its periods, receipts, messages and sends. The guest link stops working. It can't be undone.",
  created: "Reservation created", savedOk: "Changes saved", savingLong: "Saving the reservation…",
  savingHint: "We're creating the billing periods. It can take a few seconds; don't close this window.",
  retrySafe: "You can press Save again: no duplicate reservation will be created.",
  sendTitle: "Send link", channel: "Channel", msgLabel: "Message", sent: "Sent",
  linkMsg: (n, p, url) => (n ? "Hi " + n + ", this" : "Hi, this") + " is your stay profile at " + p + ". See your pending periods, upload receipts and message us: " + url,
  missingData: "Missing details", due: "Due", paidWith: "Receipt", ref: "Reference", payDate: "Payment date", paid: "Amount paid", comment: "Comment",
  gEyebrow: "Your stay", gHello: (n) => n ? "Hi, " + n + "." : "Hi.", gSub: "Your payments, your receipts and a direct line to us.",
  gPending: "Pending", gAllClear: "You're all caught up. Thank you.", gUpload: "Send receipt", gSelect: "Which periods does this payment cover?",
  gOverdue: "Overdue", gNow: "Due now", gNext: "Upcoming",
  bOne: "One receipt", bMany: "Several at once", bPick: "Choose receipts", bPeriod: "Period", bAuto: "Automatic",
  bHint: "Upload all your receipts together. We sort them by deposit date and each one covers the oldest pending period first. Check each date and amount; if something's off, pick the period by hand.",
  bNone: "No pending period for this receipt", bSummary: (n, p) => n + (n === 1 ? " receipt" : " receipts") + " · " + p + (p === 1 ? " period covered" : " periods covered"),
  bSend: (n) => n === 1 ? "Send 1 receipt" : "Send " + n + " receipts", bSending: (i, n) => "Sending " + i + " of " + n + "…",
  bFailed: (n) => (n === 1 ? "One receipt couldn't be sent" : n + " receipts couldn't be sent") + ". They're still listed: try again.",
  gFiles: "Receipt (photo or PDF, up to 5 files)", gAddFile: "Add file", gSending: "Sending…", gDone: "We got your receipt. We'll let you know once verified.",
  gLuzWait: "Amount to be confirmed", gLuzNote: "Electricity goes in a separate receipt. Upload your paid bill and enter how much you paid.",
  gHistory: "History", gMessages: "Messages", gWrite: "Write to us", gInvalid: "This link is no longer valid. Ask us for a new one.", gSince: "From", gUntil: "Until", gOpenEnd: "No check-out date",
  gMissing: "Pick at least one period and add your receipt.", perMonth: "month", perPeriod: "period",
  gAsk: {
    intro: "And while you're here, so we have you properly on file:",
    nombre: ["What's your name?", "Your full name"],
    email: ["Which email should we use to confirm your payments?", "you@email.com"],
    telefono: ["A number to reach you if needed?", "+1 555 555 5555"],
    doc: ["Your ID, for your file.", "ID or passport number"],
    docPhoto: "Photo of your ID", optional: "Optional",
  },
  rc: {
    title: "Upload your receipt", sub: "Photo or PDF. You can upload several at once: we read each one and match it to the right period by its deposit date.",
    pick: "Choose files", drop: "Drop your receipts here", addMore: "Add another", reading: "Reading receipt…",
    next: (l, m, d) => "Next up: " + l + " · " + m + " · due " + d, overdue: (n, m) => (n === 1 ? "You have 1 overdue period" : "You have " + n + " overdue periods") + " · " + m, clear: "You're all caught up. If you pay ahead, upload it here.",
    covers: "Covers", partialTo: (l, f) => "Partial payment to " + l + " · " + f + " left", noAssign: "No period assigned", edit: "Fix", done: "Done", manualHint: "We couldn't read it clearly. Type the date, amount and reference as they appear.",
    concept: "Concept", bank: "Bank", summary: (n, m) => (n === 1 ? "1 receipt" : n + " receipts") + " · " + m, skipped: (n) => n === 1 ? "1 won't be sent: check the note." : n + " won't be sent: check the notes.",
    send: (n) => n === 1 ? "Send receipt" : "Send " + n + " receipts", sending: (i, n) => "Sending " + i + " of " + n + "…",
    sent: "We got your receipts. We'll let you know once verified.", failed: (n) => (n === 1 ? "One couldn't be sent" : n + " couldn't be sent") + ". They're still listed: try again.",
    statement: "Your statement", paidPart: (a, f) => "Paid " + a + " · " + f + " left", max: "Up to 12 receipts per send.", tooBig: "A file is over 8 MB.",
    flag: {
      notReceipt: "We couldn't confirm this is a receipt. You can still send it: the team will review it.", dupBatch: "This file is already on the list.", dupSent: "We already received this receipt.",
      future: "The date is after today. Please check it.", pendingTx: "The transfer shows as pending or rejected. Upload it once it clears.",
      missing: "The date or amount is missing.", noPeriod: "There's no pending period for this date. Pick one by hand or remove it.",
      partial: (f) => "The amount is below the agreed rent: " + f + " left. You can upload another receipt to complete it.", excess: (f) => f + " over. We'll review it as credit.",
      currency: (c) => "The receipt is in " + c + " and your rent in another currency. We'll review it with the exchange rate.", old: "It's an old deposit for your pending periods. Is it the right receipt?",
      edited: "You corrected details we read from the receipt. We'll review it carefully.", manual: "Details typed by hand.", refSeen: "You already sent a receipt with this reference.",
      dateFixed: (x) => "We read the date as " + x + " (day/month/year). Please check it.",
      hintDiff: (x, y) => "The receipt mentions " + x + "; we applied it to " + y + ", the oldest pending. If that's wrong, change it under Fix.",
      resend: "This receipt was rejected before. We'll review it again.", noLuz: "This looks like an electricity bill and your stay doesn't include that charge.", tampered: "Something in the image looks altered. We'll review it carefully.",
    },
    srvErr: { duplicado: "We already received this receipt.", "ya-enviado": "That period already has a receipt in review.", "fecha-futura": "The date is after today.", "sin-monto": "The amount is missing.", "faltan-datos": "Choose the period this receipt pays.", conexion: "The connection dropped while sending. Check your internet and tap Send again.", invalid: "Your link expired. Open it again from your email." },
    aFlag: { "monto-ajustado": "Amount set to the receipt (difference up to 10%)", parcial: "Below agreed amount", excedente: "Above agreed amount", moneda: "Different currency", editado: "Edited by guest", "sin-lectura": "No AI read", manual: "Typed by hand",
      "no-acreditado": "Transfer pending or rejected", manipulacion: "Possible tampering", "fecha-antigua": "Old date", "ref-repetida": "Repeated reference", reenvio: "Resent after rejection", cuenta: "Destination account mismatch", "no-comprobante": "Not a receipt", "fecha-interpretada": "Date interpreted (d/m/y)", "periodo-lejano": "Period far from date", reasignado: "Reassigned by team" },
    applied: "Applied", read: "AI read",
    why: { due: (d, v) => "Deposit of " + d + " · covers the oldest pending as of that date (due " + v + ")", next: (d) => "Deposit of " + d + " · nothing pending as of that date: covers the next period", manual: "Period picked by hand", range: (r) => "period " + r },
    reassign: "Reassign", reassignTo: "Assign to", delComp: "Delete receipt", delCompWarn: "The receipt and its files are deleted. Periods it covered go back to pending. It can't be undone.", delConfirm: "Delete", lockedVerified: "Verified: reject it first to move or delete it.",
    upcoming: (l, m, d) => "Next: " + l + " · " + m + " · due " + d, noDue: "No period is due yet.",
  },
  ex: {
    stay: "Your stay", entry: "Check-in", exit: "Check-out", openEnd: "Open-ended", rent: "Rent", payDay: "Billing day", payDayV: (d) => "Day " + d + " of each month",
    daysLeft: (n) => n === 1 ? "1 day until check-out" : n + " days until check-out",
    allClear: "You're all caught up. Thank you.", overdue: (n, m) => (n === 1 ? "1 overdue payment" : n + " overdue payments") + " · " + m, next: (l, m, d) => "Next payment: " + l + " · " + m + " · due " + d, inReview: (n) => n === 1 ? "1 payment in review" : n + " payments in review",
    pending: "Pending", noticeBtn: "Give notice", noticeTitle: "Give notice of check-out",
    noticeHint: (n, d) => "Let us know at least " + n + " days ahead. The earliest date you can pick is " + d + ".",
    date: "Check-out date", reason: "Anything we should know? · Optional", send: "Send notice", sending: "Sending…", cancel: "Cancel",
    earlier: (n) => "Need to leave in less than " + n + " days? Write to us and we'll sort it out with you.", earlierBtn: "Write to us",
    earlierMsg: "Hi, I need to end my stay before the notice period. My check-out date would be ",
    noticed: (d) => "Check-out notice · " + d, noticedSub: "We got it. We'll write to coordinate the hand-over and final statement.", cancelNotice: "Cancel notice",
    err: { "aviso-corto": (n) => "The date must be at least " + n + " days from today.", "despues-salida": "The date is after your contract ends." },
    history: "Payment history", paidTotal: "Paid during your stay", showAll: (n) => "See all · " + n, showLess: "See less",
    admNotice: "Guest check-out notice", admApply: "Apply as check-out date", admApplied: "Date applied", admSent: "Sent",
  },
};
T.es.lt = LT_T_ES; T.en.lt = LT_T_EN;

const LT_DEMO_KEY = "spacioam_lt_demo2";
const LT_MES3 = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const ltIsoAdd = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return isoDay(d); };
function ltPerLabelEs(p) {
  if (/^\d{4}-\d{2}$/.test(p.periodo)) { const [y, m] = p.periodo.split("-"); return ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"][+m - 1] + " " + y; }
  const a = new Date(p.inicio + "T12:00:00"), b = new Date(p.fin + "T12:00:00"), same = a.getMonth() === b.getMonth();
  return a.getDate() + (same ? "" : " " + LT_MES3[a.getMonth()]) + " – " + b.getDate() + " " + LT_MES3[b.getMonth()] + " " + b.getFullYear();
}
const ltDemo = {
  load() { try { const d = JSON.parse(localStorage.getItem(LT_DEMO_KEY)); if (d && d.list) return d; } catch (e) {} return this.seed(); },
  save(d) { try { localStorage.setItem(LT_DEMO_KEY, JSON.stringify(d)); } catch (e) {} return d; },
  id(p) { return p + Math.random().toString(36).slice(2, 10).toUpperCase(); },
  now() { const d = new Date(); return isoDay(d) + "T" + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":00"; },
  step(r) { return r.frecuencia === "mensual" || !r.frecuencia ? 0 : r.frecuencia === "quincenal" ? 15 : r.frecuencia === "semanal" ? 7 : Math.max(1, +r.cadaDias || 30); },
  periods(r) {
    if (r.estado === "terminada") return;
    const have = {}; r.pagos.forEach((p) => { have[p.concepto + "|" + p.periodo] = 1; });
    const salida = r.tipoFin === "fecha" ? r.salida : "", horizon = salida || ltIsoAdd(isoDay(todayDay()), 62), step = this.step(r), list = [];
    if (!step) {
      let [y, m, d0] = r.entrada.split("-").map(Number); m -= 1; const day = +r.diaCobro || d0;
      for (let g = 0; g < 240; g++) {
        const first = isoDay(new Date(y, m, 1)); if (first > horizon || (salida && first >= salida)) break;
        const last = new Date(y, m + 1, 0).getDate(), lastIso = isoDay(new Date(y, m, last));
        list.push({ periodo: y + "-" + String(m + 1).padStart(2, "0"), inicio: first < r.entrada ? r.entrada : first, fin: salida && salida <= lastIso ? ltIsoAdd(salida, -1) : lastIso, vence: (() => { const v = isoDay(new Date(y, m, Math.min(day, last))); return v < r.entrada ? r.entrada : v; })() });
        m++; if (m > 11) { m = 0; y++; }
      }
    } else {
      for (let ini = r.entrada, k = 0; ini <= horizon && k < 400; k++) {
        if (salida && ini >= salida) break;
        let fin = ltIsoAdd(ini, step - 1); if (salida && fin >= salida) fin = ltIsoAdd(salida, -1);
        list.push({ periodo: ini, inicio: ini, fin, vence: ini }); ini = ltIsoAdd(ini, step);
      }
    }
    list.forEach((x) => {
      if (!have["renta|" + x.periodo]) r.pagos.push({ id: this.id("P"), concepto: "renta", ...x, monto: +r.monto, moneda: r.moneda, estado: "pendiente" });
      if (r.cobraLuz && !have["luz|" + x.periodo]) r.pagos.push({ id: this.id("P"), concepto: "luz", ...x, vence: ltIsoAdd(x.fin, 10), monto: 0, moneda: r.moneda, estado: "pendiente" });
    });
    r.pagos.forEach((p) => { p.label = ltPerLabelEs(p); });
    r.pagos.sort((a, b) => (a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : a.concepto === "renta" ? -1 : 1));
  },
  reset(r) { r.pagos = r.pagos.filter((p) => !((p.estado === "pendiente" || p.estado === "vencido") && !p.compId && !p.ajustado)); },
  overdue(d) { const t = isoDay(todayDay()); d.list.forEach((r) => r.pagos.forEach((p) => { if (p.concepto === "luz") { if (p.estado === "vencido") p.estado = "pendiente"; } else if (p.estado === "pendiente" && p.vence < t) p.estado = "vencido"; })); },
  summary(r) {
    const live = r.pagos, c = (s) => live.filter((p) => p.estado === s && (s === "revision" || s === "verificado" || p.concepto === "renta")).length;
    const next = live.filter((p) => p.concepto === "renta" && ["pendiente", "vencido", "rechazado"].includes(p.estado)).sort((a, b) => (a.vence < b.vence ? -1 : 1))[0] || null;
    const g = r.guest || {}, faltan = [];
    if (!g.nombre) faltan.push("nombre"); if (!g.email) faltan.push("email"); if (!g.telefono) faltan.push("telefono"); if (!g.docNumero) faltan.push("doc");
    const t = isoDay(todayDay());
    return { ...r, tokenActivo: r.estado !== "terminada", faltan, avisoDias: 15,
      counts: { pendiente: c("pendiente"), revision: c("revision"), verificado: c("verificado"), rechazado: c("rechazado"), vencido: c("vencido"),
        luzSinMonto: 0, luzPend: r.pagos.filter((p) => p.concepto === "luz" && ["pendiente", "vencido", "rechazado"].includes(p.estado) && p.inicio <= t).length },
      next: next && { id: next.id, periodo: next.periodo, label: next.label, vence: next.vence, estado: next.estado, monto: next.monto },
      unread: r.mensajes.filter((m) => m.autor === "huesped" && !m.leido).length };
  },
  seed() {
    const t = todayDay(), iso = (y, m, dd) => isoDay(new Date(y, m, dd));
    const mk = (code, prop, guest, entrada, tipoFin, salida, monto, moneda, dia, extra) => ({ code, propertyCode: "", propertyName: prop, entrada, tipoFin, salida, monto, moneda, diaCobro: dia,
      frecuencia: "mensual", cadaDias: 30, cobraLuz: false, notas: "", estado: "activa", token: "demo" + code.toLowerCase(), guest, pagos: [], comprobantes: [], mensajes: [], envios: [], actualizado: "", ...extra });
    const a = mk("LT2609A1", "Casa Amberes 3", { nombre: "Lucía Herrera", telefono: "50255550101", email: "lucia@correo.com", docTipo: "DPI", docNumero: "2987 44120 0101", docFileId: "" },
      iso(t.getFullYear(), t.getMonth() - 2, 5), "indefinido", "", 7800, "GTQ", 5, { cobraLuz: true });
    const b = mk("LT2609B2", "Loft Zona 4 · 1402", { nombre: "", telefono: "15551230000", email: "", docTipo: "", docNumero: "", docFileId: "" },
      iso(t.getFullYear(), t.getMonth() - 1, 15), "fecha", iso(t.getFullYear(), t.getMonth() + 3, 14), 1250, "USD", 15);
    const d = { list: [a, b] }; d.list.forEach((r) => this.periods(r));
    const ar = a.pagos.filter((p) => p.concepto === "renta"), al = a.pagos.filter((p) => p.concepto === "luz");
    ar[0].estado = "verificado"; ar[0].verificadoAt = this.now(); al[0].monto = 412.5; al[0].estado = "verificado";
    const c = { id: this.id("C"), concepto: "renta", periodos: [ar[1].id], files: [], referencia: "BI-448120", fecha: ar[1].vence, monto: 7800, comentario: "Transferencia Banco Industrial", creado: this.now() };
    a.comprobantes.push(c); ar[1].estado = "revision"; ar[1].compId = c.id; al[1].monto = 386; al[1].ajustado = true;
    a.mensajes.push({ id: this.id("M"), autor: "huesped", texto: "Hola, ¿el mantenimiento del aire acondicionado lo agendan ustedes?", creado: this.now(), leido: false });
    this.overdue(d); return this.save(d);
  },
  find(d, code) { return d.list.find((r) => normCode(r.code) === normCode(code)); },
  detail(r, forGuest) { const o = JSON.parse(JSON.stringify(this.summary(r))); if (!forGuest && r.token && r.estado !== "terminada") o.url = Backend._ltUrl(r.token); delete o.token; if (forGuest) { delete o.notas; delete o.envios; (o.comprobantes || []).forEach((c) => { c.alertas = []; c.lectura = null; }); } return JSON.parse(JSON.stringify(o)); },
  log(r, tipo, canal, periodo) { r.envios.unshift({ id: this.id("E"), periodo: periodo || "", tipo, canal, destino: canal === "email" ? r.guest.email : r.guest.telefono, estado: canal === "email" ? (r.guest.email ? "enviado" : "fallido") : "abierto", creado: this.now() }); },
};

Object.assign(Backend, {
  async _lt(action, payload) {
    let j;
    // lecturas: un reintento automático si hubo timeout o red caída
    const read = /^(ltList|ltGet|ltGuest|ltLink)$/.test(action);
    for (let i = 0; i < (read ? 2 : 1); i++) {
      try { j = await this.call(action, payload); break; }
      catch (e) { const m = (e && e.message) || "backend-error"; if (i === 0 && read && /timeout|network/.test(m)) { await new Promise((r) => setTimeout(r, 800)); continue; }
        return { ok: false, error: m === "timeout" ? "La conexión tardó demasiado. Intenta de nuevo." : m }; }
    }
    // un backend sin el bloque Long Term responde ok:true sin datos ("skip: action …")
    const need = { ltList: "list", ltGet: "lt", ltSave: "lt", ltSetPeriod: "lt", ltVerify: "lt", ltAdminMsg: "lt", ltEnd: "lt", ltDelete: "deleted", ltGuest: "lt", ltUpload: "lt", ltGuestMsg: "lt", ltToken: "url", ltLink: "url", ltReadReceipt: "text", ltGuestNotice: "lt", ltCompReassign: "lt", ltCompDelete: "lt" }[action];
    /* ltUpload en lote: los envíos intermedios responden { ok, alertas } sin «lt» (lite) y son válidos */
    const liteOk = action === "ltUpload" && j && j.ok && (Array.isArray(j.alertas) || j.repeat);
    if ((j && typeof j.result === "string" && /^skip/i.test(j.result)) || (need && !liteOk && !(j && j[need]))) {
      return { ok: false, error: "El backend publicado no tiene Long Term. Publica una versión nueva del Apps Script." };
    }
    // el enlace del huésped siempre apunta a ESTA app (no depende de APP_URL en el backend)
    if (j && j.url) j.url = this._ltFix(j.url);
    if (j && j.lt && j.lt.url) j.lt.url = this._ltFix(j.lt.url);
    if (j && Array.isArray(j.list)) j.list.forEach((x) => { if (x.url) x.url = this._ltFix(x.url); });
    return j;
  },
  _ltUrl(tok) { return location.origin + location.pathname + "?lt=" + tok; },   // query (no #): sobrevive a WhatsApp, correo y Safari
  _ltFix(u) { const m = /[#&?]lt=([A-Za-z0-9_-]+)/.exec(String(u || "")); return m ? this._ltUrl(m[1]) : u; },
  async ltList() {
    if (this.isConnected()) { const j = await this._lt("ltList"); if (j.ok) this._cacheList("lt", j.list); return j; }
    const d = ltDemo.load(); ltDemo.overdue(d); ltDemo.save(d); return { ok: true, list: d.list.map((r) => ltDemo.detail(r)) };
  },
  async ltGet(code) {
    if (this.isConnected()) return this._lt("ltGet", { code });
    const r = ltDemo.find(ltDemo.load(), code); return r ? { ok: true, lt: ltDemo.detail(r) } : { ok: false, error: "not-found" };
  },
  async ltSave(lt) {
    if (this.isConnected()) return this._lt("ltSave", { lt });
    const d = ltDemo.load(); let r = lt.code && ltDemo.find(d, lt.code), url = "";
    const g = { ...lt.guest }; delete g.docImage;
    const shape = (o) => [o.entrada, o.tipoFin, o.tipoFin === "indefinido" ? "" : o.salida, +o.diaCobro, o.frecuencia, +o.cadaDias].join("|");
    if (r) {
      const reshaped = shape(r) !== shape(lt), luzOff = r.cobraLuz && !lt.cobraLuz;
      Object.assign(r, { ...lt, pagos: r.pagos, comprobantes: r.comprobantes, mensajes: r.mensajes, envios: r.envios, token: r.token, estado: r.estado, guest: { ...r.guest, ...g }, salida: lt.tipoFin === "indefinido" ? "" : lt.salida });
      if (reshaped) ltDemo.reset(r);
      if (luzOff) r.pagos = r.pagos.filter((p) => !(p.concepto === "luz" && !p.compId));
    } else {
      r = { ...lt, code: "LT" + String(new Date().getFullYear()).slice(2) + String(new Date().getMonth() + 1).padStart(2, "0") + ltDemo.id("").slice(0, 4), estado: "activa",
        token: ltDemo.id("t").toLowerCase(), guest: g, pagos: [], comprobantes: [], mensajes: [], envios: [] };
      d.list.push(r); url = this._ltUrl(r.token);
    }
    r.pagos.forEach((p) => { if (p.concepto === "renta" && (p.estado === "pendiente" || p.estado === "vencido") && !p.ajustado) { p.monto = +r.monto; p.moneda = r.moneda; } });
    r.actualizado = ltDemo.now(); ltDemo.periods(r); ltDemo.overdue(d); ltDemo.save(d);
    return { ok: true, lt: ltDemo.detail(r), url };
  },
  async ltSetPeriod(code, periodoId, monto, vence) {
    if (this.isConnected()) return this._lt("ltSetPeriod", { periodoId, monto, vence });
    const d = ltDemo.load(), r = ltDemo.find(d, code), p = r.pagos.find((x) => x.id === periodoId);
    const wasZero = !(p.monto > 0);
    if (monto !== "" && monto != null) p.monto = +monto || 0; if (vence) p.vence = vence; p.ajustado = true;
    if (p.estado === "vencido" && p.vence >= isoDay(todayDay())) p.estado = "pendiente";
    if (p.concepto === "luz" && wasZero && p.monto > 0) ltDemo.log(r, "luz", "email", p.id);
    ltDemo.overdue(d); ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r) };
  },
  async ltToken(code) {
    if (this.isConnected()) return this._lt("ltToken", { code });
    const d = ltDemo.load(), r = ltDemo.find(d, code); r.token = ltDemo.id("t").toLowerCase(); ltDemo.save(d);
    return { ok: true, url: this._ltUrl(r.token) };
  },
  async ltLink(code) {
    if (this.isConnected()) return this._lt("ltLink", { code });
    const r = ltDemo.find(ltDemo.load(), code); return { ok: true, url: this._ltUrl(r.token) };
  },
  async ltVerify(code, periodoId, estado, motivo) {
    if (this.isConnected()) return this._lt("ltVerify", { periodoId, estado, motivo });
    const d = ltDemo.load(), r = ltDemo.find(d, code), p = r.pagos.find((x) => x.id === periodoId);
    p.estado = estado === "verificado" ? "verificado" : "rechazado"; p.motivo = p.estado === "rechazado" ? motivo : ""; p.verificadoAt = p.estado === "verificado" ? ltDemo.now() : "";
    ltDemo.log(r, p.estado, "email", periodoId); ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r) };
  },
  _ltRelease(r, p, compId) {
    if (!p || p.estado === "verificado" || (p.compId && p.compId !== compId)) return;
    const other = r.comprobantes.find((x) => x.id !== compId && x.periodos.includes(p.id));
    if (other && p.estado === "revision") p.compId = other.id; else { p.estado = "pendiente"; p.compId = ""; p.motivo = ""; }
  },
  _ltCompCtx(code, compId) {
    const d = ltDemo.load(), r = ltDemo.find(d, code), c = r && r.comprobantes.find((x) => x.id === compId);
    if (!c) return { error: "not-found" };
    if (c.periodos.some((id) => { const p = r.pagos.find((x) => x.id === id); return p && p.estado === "verificado" && p.compId === c.id; })) return { error: "verificado" };
    return { d, r, c };
  },
  async ltCompReassign(code, compId, periodoId) {
    if (this.isConnected()) return this._lt("ltCompReassign", { code, compId, periodoId });
    const x = this._ltCompCtx(code, compId); if (x.error) return { ok: false, error: x.error };
    const { d, r, c } = x, t = r.pagos.find((p) => p.id === periodoId); if (!t || t.estado === "verificado") return { ok: false, error: "destino-verificado" };
    c.periodos.forEach((id) => { if (id !== t.id) this._ltRelease(r, r.pagos.find((p) => p.id === id), c.id); });
    c.periodos = [t.id]; c.asignacion = { [t.id]: +c.monto || 0 }; c.concepto = t.concepto;
    const al = (c.alertas || []).filter((k) => !["parcial", "excedente", "periodo-lejano"].includes(k));
    if (t.concepto === "renta" && t.monto > 0) { if (c.monto < t.monto - 1) al.push("parcial"); else if (c.monto > t.monto + 1) al.push("excedente"); }
    c.alertas = [...new Set(al.concat("reasignado"))];
    t.estado = "revision"; t.compId = c.id; t.motivo = "";
    ltDemo.overdue(d); ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r) };
  },
  async ltCompDelete(code, compId) {
    if (this.isConnected()) return this._lt("ltCompDelete", { code, compId });
    const x = this._ltCompCtx(code, compId); if (x.error) return { ok: false, error: x.error };
    const { d, r, c } = x;
    c.periodos.forEach((id) => this._ltRelease(r, r.pagos.find((p) => p.id === id), c.id));
    r.comprobantes = r.comprobantes.filter((y) => y.id !== c.id);
    ltDemo.overdue(d); ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r) };
  },
  async ltAdminMsg(code, texto) {
    if (this.isConnected()) return this._lt("ltAdminMsg", { code, texto });
    const d = ltDemo.load(), r = ltDemo.find(d, code);
    r.mensajes.forEach((m) => { m.leido = true; }); r.mensajes.push({ id: ltDemo.id("M"), autor: "admin", texto, creado: ltDemo.now() });
    ltDemo.log(r, "mensaje", "email"); ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r) };
  },
  async ltRead(code) {
    if (this.isConnected()) return this._lt("ltRead", { code });
    const d = ltDemo.load(), r = ltDemo.find(d, code); if (r) { r.mensajes.forEach((m) => { m.leido = true; }); ltDemo.save(d); } return { ok: true };
  },
  async ltSend(code, canal, texto) {
    if (this.isConnected()) return this._lt("ltSend", { code, canal, texto });
    const d = ltDemo.load(), r = ltDemo.find(d, code); ltDemo.log(r, "enlace", canal); ltDemo.save(d);
    return { ok: true, to: canal === "email" ? r.guest.email : r.guest.telefono };
  },
  async ltEnd(code, reopen) {
    if (this.isConnected()) return this._lt("ltEnd", { code, reopen: !!reopen });
    const d = ltDemo.load(), r = ltDemo.find(d, code); r.estado = reopen ? "activa" : "terminada"; if (reopen) ltDemo.periods(r);
    ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r) };
  },
  async ltDelete(code) {
    if (this.isConnected()) return this._lt("ltDelete", { code });
    const d = ltDemo.load(); d.list = d.list.filter((x) => x.code !== code); ltDemo.save(d); return { ok: true, deleted: code };
  },
  async ltFile(fileId, token) {
    if (!fileId) return "";
    if (this.isConnected()) { const j = await this._lt(token ? "ltGuestFile" : "ltAdminFile", token ? { token, fileId } : { fileId }); return (j && j.image) || ""; }
    return (ltDemo._files && ltDemo._files[fileId]) || "";
  },
  /* huésped */
  ltGuestCached(token) { try { const o = JSON.parse(localStorage.getItem("spacioam_ltg_" + token)); return o && o.code ? o : null; } catch (e) { return null; } },
  async ltGuest(token) {
    if (this.isConnected()) { const j = await this._lt("ltGuest", { token }); if (j && j.ok && j.lt) { try { localStorage.setItem("spacioam_ltg_" + token, JSON.stringify(FotoLocal.sinDocs(j.lt))); } catch (e) {} } return j; }
    const d = ltDemo.load(), r = d.list.find((x) => x.token === token && x.estado !== "terminada");
    if (!r) return { ok: false, error: "invalid" };
    ltDemo.periods(r); ltDemo.overdue(d); ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r, true) };
  },
  async ltReadReceipt(token, media_type, data) {
    if (this.isConnected()) return this._lt("ltReadReceipt", { token, media_type, data });
    return { ok: false, error: "demo" };
  },
  async ltUpload(token, data) {
    if (this.isConnected()) {
      /* Si se corta la conexión, se reintenta una vez: el servidor reconoce el mismo archivo (15 min) y no lo duplica.
         El corte queda anotado en LT_Errores (tiempo, tamaño, teléfono) para encontrar la causa. */
      const t0 = Date.now(); let j = await this._lt("ltUpload", { token, ...data });
      if (j && !j.ok && /network|tardó/i.test(String(j.error || ""))) {
        const kb = Math.round(JSON.stringify(data).length / 1024), seg = Math.round((Date.now() - t0) / 1000);
        this.call("ltClientError", { token, error: String(j.error), seg, kb, device: (typeof navigator !== "undefined" && navigator.userAgent) || "" }).catch(() => {});
        await new Promise((r) => setTimeout(r, 1500));
        j = await this._lt("ltUpload", { token, ...data });
        if (j && !j.ok && /network/i.test(String(j.error || ""))) j.error = "conexion";
      }
      return j;
    }
    const d = ltDemo.load(), r = d.list.find((x) => x.token === token); if (!r) return { ok: false, error: "invalid" };
    const monto = Math.round((+data.monto || 0) * 100) / 100, ref = String(data.referencia || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), alertas = [];
    if (data.fecha && data.fecha > isoDay(todayDay())) return { ok: false, error: "fecha-futura" };
    if (!(monto > 0)) return { ok: false, error: "sin-monto" };
    const pagoById = {}; d.list.forEach((x) => x.pagos.forEach((p) => { pagoById[p.id] = p; }));
    for (const x of d.list) for (const c of x.comprobantes) {
      const sameHash = data.hash && c.hash === data.hash, sameRef = ref.length >= 4 && String(c.referencia || "").toUpperCase().replace(/[^A-Z0-9]/g, "") === ref;
      if (!sameHash && !sameRef) continue;
      if (c.periodos.length && c.periodos.every((id) => pagoById[id] && pagoById[id].estado === "rechazado")) { alertas.push("reenvio"); continue; }
      if (sameHash || Math.abs((+c.monto || 0) - monto) < 0.01) return { ok: false, error: "duplicado" };
      alertas.push("ref-repetida");
    }
    const paidOn = (id) => r.comprobantes.reduce((n, c) => n + (+((c.asignacion || {})[id]) || 0), 0);
    const ids = data.periodoIds.filter((id) => { const p = r.pagos.find((x) => x.id === id); if (!p || p.estado === "verificado") return false;
      return p.estado !== "revision" || (paidOn(id) > 0 && paidOn(id) < (+p.monto || 0) - 1); });
    if (!ids.length) return { ok: false, error: "ya-enviado" };
    const asig = {}; let rest = monto;
    ids.forEach((id) => { const p = r.pagos.find((x) => x.id === id);
      if (data.concepto === "luz") { asig[id] = monto; rest = 0; return; }
      const need = (+p.monto || 0) - (p.estado === "revision" ? paidOn(id) : 0), a = Math.max(0, Math.min(rest, need)); asig[id] = Math.round(a * 100) / 100; rest -= a; if (a < need - 1) alertas.push("parcial"); });
    if (data.concepto !== "luz" && rest > 1) alertas.push("excedente");
    const lec = data.lectura;
    if (lec) {
      if ((lec.fecha && lec.fecha !== data.fecha) || (+lec.monto > 0 && Math.abs(+lec.monto - monto) > 0.01)) alertas.push("editado");
      if (lec.estado === "pendiente" || lec.estado === "rechazada") alertas.push("no-acreditado");
      if (lec.senales_edicion === true) alertas.push("manipulacion");
      if (lec.moneda && lec.moneda !== r.moneda) alertas.push("moneda");
    } else alertas.push(data.manual ? "manual" : "sin-lectura");
    ltDemo._files = ltDemo._files || {};
    const files = data.files.map((f) => { const id = ltDemo.id("F"); ltDemo._files[id] = f.dataUrl; return id; });
    const c = { id: ltDemo.id("C"), concepto: data.concepto || "renta", periodos: ids, files, referencia: data.referencia, fecha: data.fecha, monto, comentario: data.comentario || "", creado: ltDemo.now(),
      hash: data.hash || "", banco: data.banco || "", asignacion: asig, alertas: [...new Set(alertas)], lectura: lec || null };
    r.comprobantes.push(c); r.pagos.forEach((p) => { if (ids.includes(p.id)) { if (p.estado !== "revision" || !p.compId) p.compId = c.id; p.estado = "revision"; p.motivo = ""; } });
    const pf = data.perfil || {}, g = r.guest;
    if (pf.nombre && !g.nombre) g.nombre = pf.nombre.trim(); if (pf.email && !g.email) g.email = pf.email.trim().toLowerCase();
    if (pf.telefono && !g.telefono) g.telefono = pf.telefono; if (pf.docNumero && !g.docNumero) { g.docNumero = pf.docNumero; g.docTipo = pf.docTipo || g.docTipo; }
    if (data.notify !== false) ltDemo.log(r, "recibido", "email");
    ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r, true), alertas: c.alertas };
  },
  async ltNotice(token, fecha, motivo, cancel) {
    if (this.isConnected()) return this._lt("ltGuestNotice", { token, fecha, motivo, cancel: !!cancel });
    const d = ltDemo.load(), r = d.list.find((x) => x.token === token); if (!r) return { ok: false, error: "invalid" };
    const min = ltIsoAdd(isoDay(todayDay()), 15);
    if (!cancel && (!fecha || fecha < min)) return { ok: false, error: "aviso-corto", min };
    if (!cancel && r.tipoFin === "fecha" && r.salida && fecha > r.salida) return { ok: false, error: "despues-salida" };
    Object.assign(r, cancel ? { avisoSalida: "", avisoCreado: "", avisoMotivo: "" } : { avisoSalida: fecha, avisoCreado: ltDemo.now(), avisoMotivo: motivo || "" });
    r.mensajes.push({ id: ltDemo.id("M"), autor: "huesped", texto: cancel ? "Cancelé mi aviso de salida." : "Aviso de salida: " + fecha + (motivo ? "\n" + motivo : ""), creado: ltDemo.now(), leido: false });
    ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r, true) };
  },
  async ltGuestMsg(token, texto) {
    if (this.isConnected()) return this._lt("ltGuestMsg", { token, texto });
    const d = ltDemo.load(), r = d.list.find((x) => x.token === token); if (!r) return { ok: false, error: "invalid" };
    r.mensajes.push({ id: ltDemo.id("M"), autor: "huesped", texto, creado: ltDemo.now(), leido: false }); ltDemo.save(d); return { ok: true, lt: ltDemo.detail(r, true) };
  },
});

const HospitableAPI = {
  loadConfig: () => Backend.loadConfig(),
  saveConfig: (c) => Backend.saveConfig(c),
  isConnected: () => Backend.isConnected(),
  disconnect: () => Backend.disconnect(),
  listReservations: () => Backend.listReservations(),
};
const HOSPITABLE_PROPERTIES = [...new Set(HOSPITABLE.map((h) => h.propertyName))];

/* ---------- RESERVATION LOOKUP (tolerant of hyphens / spaces / case) ---------- */
const normCode = (s) => String(s == null ? "" : s).toUpperCase().replace(/[^A-Z0-9]/g, "");
function findReservation(code) {
  const n = normCode(code);
  if (n.length < 3) return null;
  for (const k in RESERVATIONS) {
    if (normCode(k) === n) return RESERVATIONS[k];
  }
  return null;
}

/* ---------- PHONE PARSING (auto-detect country code from pasted number) ---------- */
function parsePhone(raw, currentCode) {
  const trimmed = (raw || "").trim();
  if (trimmed.startsWith("+")) {
    const digits = "+" + trimmed.slice(1).replace(/[^\d]/g, "");
    for (const c of DIAL_CODES_SORTED) {
      if (digits.startsWith(c.code)) {
        return { code: c.code, number: trimmed.slice(trimmed.indexOf(c.code.slice(1)) + c.code.length - 1).replace(/^[\s-]+/, "") };
      }
    }
  }
  return { code: currentCode || "+502", number: raw };
}

/* ============================================================
   HOUSE RULES — summarized on screen, full text downloadable.
   ============================================================ */
const RULES = {
  es: [
    { n: "01", title: "Ingreso, identificación y huéspedes", items: [
      "Respeta los horarios de check-in y check-out; cualquier cambio se autoriza antes por la plataforma.",
      "Quien hace check-in debe presentar un documento que coincida con la reserva.",
      "Todos los huéspedes deben estar registrados. Personas no declaradas tienen un costo adicional por huésped, por noche.",
      "Respeta la ocupación máxima del anuncio.",
      "Visitas solo de 6:00 a.m. a 6:00 p.m., autorizadas antes y sin exceder la capacidad.",
      "Cada huésped es responsable de sus acompañantes; nunca dejes entrar a desconocidos.",
    ]},
    { n: "02", title: "Seguridad y accesos", items: [
      "Cierra siempre la puerta peatonal y el portón vehicular; nunca los dejes abiertos ni forzados.",
      "Los portones son solo para vehículos, no para paso peatonal.",
      "Por seguridad, los repartidores no ingresan: recíbelos en el lobby o la puerta peatonal.",
      "Prohibido portar armas dentro del apartamento y áreas comunes.",
    ]},
    { n: "03", title: "Espacios comunes y convivencia", items: [
      "Edificio libre de humo: no fumar dentro ni en balcones; no dejes colillas en ningún lado.",
      "Horario de silencio de 10:00 p.m. a 8:00 a.m.; mantén volumen moderado.",
      "No se permiten fiestas, after parties ni reuniones que excedan la capacidad.",
      "No consumas alcohol en áreas comunes del edificio.",
      "Prohibidas las sustancias ilícitas y toda conducta contra el orden y la tranquilidad.",
      "Basura en bolsas selladas y clasificada (A.G. 164-21), solo en el área designada.",
    ]},
    { n: "04", title: "Cuidado del edificio y del apartamento", items: [
      "No lances objetos al exterior ni tiendas ropa visible desde afuera.",
      "No arrojes objetos al inodoro (wipes, algodón, etc.); protege las tuberías.",
      "Usa solo el parqueo asignado; en reversa en espacios estrechos. Eres responsable de daños a terceros.",
      "Por ahora no se permiten mascotas.",
      "Cualquier daño en el apartamento o áreas comunes es responsabilidad del huésped.",
    ]},
    { n: "05", title: "Producciones, fotografía y contenido", items: [
      "Toda sesión o producción con fines comerciales (incluidas marcas personales) debe autorizarse antes.",
      "Prohibido crear contenido para adultos (OnlyFans o similares) en el apartamento o áreas comunes.",
    ]},
    { n: "06", title: "Amenidades y áreas comunes", items: [
      "El uso de amenidades (piscina, gimnasio, salón, terraza) requiere autorización previa.",
      "No puedes reservarlas para uso exclusivo ni recibir visitas en ellas.",
      "No permanezcas en pasillos, ductos de gradas ni cerca de otras puertas.",
      "Eres responsable de los daños que ocasiones durante su uso.",
    ]},
    { n: "07", title: "Cambios, cancelaciones y objetos olvidados", items: [
      "Cambios pedidos con 15 días o menos antes del check-in se consideran cancelación (las extensiones no aplican).",
      "Los objetos olvidados son responsabilidad del huésped; ayudamos a gestionarlos sin asumir pérdidas.",
    ]},
    { n: "08", title: "Problemas o reparaciones inesperadas", items: [
      "Soporte 24/7: contáctanos de inmediato si surge un problema.",
      "Si no se resuelve en un máximo de 3 horas, evaluamos reembolso proporcional; resuelto antes, no aplica compensación.",
    ]},
    { n: "09", title: "Check-out y penalizaciones", items: [
      "El check-out tardío afecta a limpieza y a las reservas posteriores.",
      "La penalidad equivale a una noche más el monto de cualquier reserva perdida por el retraso.",
    ]},
    { n: "10", title: "Disposiciones legales", items: [
      "El incumplimiento puede derivar en desahucio (art. 538, Código Civil, Decreto Ley 106) y en responsabilidad por daños y perjuicios.",
    ]},
  ],
  en: [
    { n: "01", title: "Check-in, identification & guests", items: [
      "Respect check-in and check-out times; any change must be approved beforehand via the platform.",
      "The person checking in must present ID matching the reservation.",
      "All guests must be registered. Undeclared people carry an extra cost per guest, per night.",
      "Respect the listing's maximum occupancy.",
      "Visitors only 6:00 a.m.–6:00 p.m., approved in advance and within capacity.",
      "Each guest is responsible for their companions; never let strangers in.",
    ]},
    { n: "02", title: "Security & access", items: [
      "Always close the pedestrian door and vehicle gate; never leave them open or forced.",
      "Gates are for vehicles only, not pedestrian passage.",
      "For safety, delivery people don't enter: receive them at the lobby or pedestrian door.",
      "Weapons are prohibited inside the apartment and common areas.",
    ]},
    { n: "03", title: "Common areas & community living", items: [
      "Smoke-free building: no smoking inside or on balconies; never discard butts anywhere.",
      "Quiet hours 10:00 p.m.–8:00 a.m.; keep a moderate volume.",
      "No parties, after-parties or gatherings exceeding capacity.",
      "No alcohol in the building's common areas.",
      "Illegal substances and any conduct against order and calm are prohibited.",
      "Trash in sealed, sorted bags (Decree 164-21), only in the designated area.",
    ]},
    { n: "04", title: "Care of the building & apartment", items: [
      "Don't throw objects outside or hang laundry visible from outside.",
      "Don't throw objects in the toilet (wipes, cotton, etc.); protect the pipes.",
      "Use only assigned parking; reverse in tight spaces. You're liable for third-party damage.",
      "Pets are not allowed at this time.",
      "Any damage to the apartment or common areas is the guest's responsibility.",
    ]},
    { n: "05", title: "Productions, photography & content", items: [
      "Any commercial shoot or production (incl. personal brands) must be approved beforehand.",
      "Creating adult content (OnlyFans or similar) in the apartment or common areas is prohibited.",
    ]},
    { n: "06", title: "Amenities & common areas", items: [
      "Using amenities (pool, gym, lounge, terrace) requires prior authorization.",
      "You can't reserve them for exclusive use or receive visitors there.",
      "Don't linger in hallways, stairwells or near other doors.",
      "You're responsible for any damage caused during use.",
    ]},
    { n: "07", title: "Changes, cancellations & lost items", items: [
      "Changes requested 15 days or less before check-in count as a cancellation (extensions excluded).",
      "Forgotten items are the guest's responsibility; we help coordinate without assuming loss.",
    ]},
    { n: "08", title: "Unexpected problems or repairs", items: [
      "24/7 support: contact us immediately if a problem arises.",
      "If unresolved within 3 hours, we assess a proportional refund; resolved sooner, no compensation applies.",
    ]},
    { n: "09", title: "Check-out & penalties", items: [
      "Late check-out affects cleaning and later reservations.",
      "The penalty equals one night plus the value of any booking lost due to the delay.",
    ]},
    { n: "10", title: "Legal provisions", items: [
      "Non-compliance may lead to eviction (art. 538, Civil Code, Decree-Law 106) and liability for damages.",
    ]},
  ],
};

/* ---------- FINES — grouped penalty schedule (USD) ---------- */
const FINES = [
  { group: "convivencia", items: [
    { id: "noise", amount: 160 },
    { id: "extraGuest", amount: 50, note: "perGuestNight" },
    { id: "lateCheckout", amount: null, custom: "lateCheckoutFine" },
    { id: "alcohol", amount: 40 },
  ]},
  { group: "humo", items: [
    { id: "smoking", amount: 10 },
    { id: "trash", amount: 30 },
  ]},
  { group: "seguridad", items: [
    { id: "doors", amount: 40 },
    { id: "strangers", amount: 40 },
    { id: "delivery", amount: 40 },
  ]},
  { group: "danos", items: [
    { id: "damage", amount: 160, note: "reparacion" },
    { id: "amenityUse", amount: 160 },
    { id: "toilet", amount: 80, note: "reparacion" },
    { id: "throwing", amount: 80 },
    { id: "speeding", amount: 80 },
    { id: "pets", amount: 40 },
    { id: "lights", amount: 30 },
  ]},
  { group: "contenido", items: [
    { id: "content", amount: 1000, prefix: "upToWord" },
  ]},
  { group: "graves", items: [
    { id: "grave", amount: 200, note: "graveNote" },
  ]},
  { group: "general", items: [
    { id: "other", amount: 40 },
  ]},
];

/* ---------- FULL RULES TEXT (downloadable) ---------- */
const RULES_FULL_TEXT = `────────────────────────
NORMAS DE CONVIVENCIA · SPACIO AM
────────────────────────

Nuestro deseo es que cada estadía se sienta como un descanso profundo.
Para lograrlo, necesitamos que todas las personas que nos visitan
compartan el mismo compromiso de respeto, calma y armonía.

1. INGRESO, IDENTIFICACIÓN Y HUÉSPEDES
• Respeta los horarios de check-in y check-out; cualquier cambio se autoriza antes por la plataforma.
• La persona que realiza el check-in debe presentar un documento que coincida con la reserva.
• Todas las personas que se hospedarán deben estar registradas. Personas no declaradas tienen un costo adicional por huésped, por noche.
• La ocupación máxima del anuncio debe respetarse.
• Las visitas se permiten solo de 6:00 a.m. a 6:00 p.m., deben autorizarse antes y no exceder la capacidad.
• Cada huésped es responsable de sus acompañantes y visitas. Nunca permitas el ingreso de desconocidos.

2. SEGURIDAD Y ACCESOS
• Al entrar o salir, cierra siempre la puerta peatonal y el portón vehicular. Nunca los dejes abiertos ni forzados.
• Los portones son únicamente para vehículos, no para paso peatonal.
• Por seguridad, los repartidores no ingresan al edificio; recíbelos en el lobby o la puerta peatonal.
• Queda prohibido portar armas de cualquier tipo dentro del apartamento y en las áreas comunes.

3. ESPACIOS COMUNES Y CONVIVENCIA
• Edificio libre de humo: prohibido fumar dentro del apartamento y en balcones. No deseches colillas en balcones, ventanas ni áreas comunes.
• Horario de silencio de 10:00 p.m. a 8:00 a.m. Televisores, música y conversaciones a volumen moderado.
• No se permiten fiestas, after parties ni reuniones que excedan la capacidad máxima.
• No está permitido ingerir bebidas alcohólicas en las áreas comunes.
• No se permiten actos contra la moral, el orden, las buenas costumbres o la tranquilidad del edificio.
• El consumo, venta o distribución de sustancias ilícitas está prohibido por el reglamento y por la ley.
• Toda basura debe colocarse en bolsas selladas (A.G. 164-21), clasificarse cuando aplique y depositarse solo en el área designada.

4. CUIDADO DEL EDIFICIO Y DEL APARTAMENTO
• No lances objetos hacia la calle o áreas vecinas, ni tiendas ropa visible desde el exterior.
• No arrojes objetos al inodoro (toallas húmedas, wipes, algodón, etc.). Protege las tuberías y la planta de tratamiento.
• Usa únicamente el parqueo asignado; en espacios estrechos estaciónate de reversa. Serás responsable de daños a vehículos, portones o estructuras.
• Por el momento, no se permiten mascotas.
• Cualquier daño en el apartamento o áreas comunes será responsabilidad del huésped.

5. PRODUCCIONES, FOTOGRAFÍA Y CONTENIDO
• Cualquier sesión fotográfica o producción con fines comerciales (incluidas marcas personales) debe autorizarse previamente.
• Queda prohibido crear contenido para adultos (OnlyFans o similares) en el apartamento o áreas comunes.

6. USO DE AMENIDADES Y ÁREAS COMUNES
• El uso de amenidades del edificio está sujeto a autorización previa y a las reglas de cada edificio.
• Los huéspedes no pueden reservar una amenidad para uso exclusivo ni recibir visitas en ellas.
• No permanezcas en pasillos, ductos de gradas ni cerca de las puertas de otros apartamentos.
• El huésped es responsable de los daños ocasionados durante el uso de cualquier área.

7. CAMBIOS, CANCELACIONES Y OBJETOS OLVIDADOS
• Los cambios solicitados con 15 días o menos antes del check-in se consideran cancelación (las extensiones no aplican).
• Los objetos olvidados tras el check-out son responsabilidad del huésped; ayudamos a gestionarlos sin asumir pérdidas.

8. PROBLEMAS O REPARACIONES INESPERADAS
• Soporte 24/7: si surge un problema, contáctanos de inmediato.
• Si el inconveniente no se resuelve en un máximo de 3 horas, evaluaremos un reembolso proporcional; si se resuelve antes, no aplica compensación.

9. CHECK-OUT Y PENALIZACIONES
• Un check-out tardío afecta al equipo de limpieza y a las reservas posteriores. La penalidad equivale a una noche más el monto de cualquier reserva perdida por el retraso.

10. DISPOSICIONES LEGALES
• El huésped que incumpla estas normas, el reglamento del edificio o la ley, puede ser sujeto a desahucio según el artículo 538 del Código Civil (Decreto Ley 106), además de responder por daños y perjuicios.

11. CUADRO DE SANCIONES
CONVIVENCIA, RUIDO Y OCUPACIÓN
• Ruido excesivo, fiesta o after party — $160
• Huésped adicional no declarado (por huésped, por noche) — $50
• Check-out tardío — 1 noche + reservas perdidas por la cancelación forzada
• Consumo de alcohol en áreas comunes — $40
HUMO Y BASURA
• Fumar en espacios no autorizados / colilla desechada (cada una) — $10
• Basura mal manejada — $30
SEGURIDAD Y ACCESOS
• No cerrar puertas peatonales o portones — $40
• Permitir el ingreso de personas desconocidas — $40
• Ingreso de repartidores al edificio — $40
DAÑOS A LA PROPIEDAD Y ÁREAS COMUNES
• Daño o mal uso de instalaciones o mobiliario — $160 + reparación
• Uso no autorizado de amenidades o área social — $160
• Objetos arrojados al inodoro — $80 + reparación
• Arrojar objetos o basura por balcón o ventana — $80
• Exceso de velocidad en el parqueo — $80
• Mascota no autorizada — $40
• Dejar luces encendidas en áreas comunes — $30
PRODUCCIÓN DE CONTENIDO
• Producción o contenido comercial no autorizado (incluye adultos) — hasta $1,000
FALTAS GRAVES
• Armas, sustancias ilícitas o reincidencia — $200 + posible cancelación de la estadía
GENERAL
• Cualquier otra falta no corregida tras aviso — $40

────────────────────────
Gracias por elegir Spacio AM, donde cada detalle tiene intención.
────────────────────────`;

Object.assign(window, { ltDemo,
  C, IMG, fotoPrevia, fotoRapida, ADMIN_SETTINGS, money, DIAL_CODES, DIAL_CODES_SORTED, parsePhone,
  resPhoto, resName, resListingPhoto, titleCaseName,
  T, RESERVATIONS, groupReservations, findReservation, normCode, nightsBetween,
  RULES, FINES, RULES_FULL_TEXT,
  HOSPITABLE, adminSeedRecord, isAdminCode,
  ADMIN_CREDENTIALS, checkAdminLogin, loadAdmins, saveAdmins, isPrimaryAdmin, Backend, FotoLocal, HospitableAPI, HOSPITABLE_PROPERTIES,
  toDay, todayDay, addDays, isoDay, fmtDay, fechaDia, checkinBucket, checkinDiff,
});
