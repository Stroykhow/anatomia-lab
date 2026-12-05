// Sistema de idiomas (i18n) de AnatomíaLab.
// - TEXTOS guarda cada texto de la interfaz en español (es) e inglés (en).
// - t('clave') devuelve el texto en el idioma activo.
// - En el HTML, los elementos con data-i18n="clave" se traducen solos.
//   También: data-i18n-html (texto con negritas), data-i18n-title, data-i18n-aria (aria-label) y data-i18n-placeholder.
// - El idioma elegido se guarda en el navegador (localStorage).

export const IDIOMAS = ['es', 'en'];
const CLAVE_GUARDADA = 'anat_idioma';

export const TEXTOS = {
  es: {
    "idioma.boton": "EN",
    "idioma.titulo": "Switch to English",

    "top.subtitulo": "Laboratorio virtual de anatomía humana",
    "top.explorar": "Explorar",
    "top.simular": "Simular",
    "top.evaluar": "Evaluar",
    "top.progreso": "Mi progreso",
    "top.ra": "Ver en RA",
    "top.ra.titulo": "Ver en realidad aumentada",
    "top.login": "Iniciar sesión",

    "pagina.titulo": "Laboratorio Virtual de Anatomía",

    "visor.aria": "Visor anatómico tridimensional",
    "visor.guia": "Modelo interactivo 3D",
    "visor.girar": "Arrastra para girar",
    "visor.acercar": "Pellizca para acercar",

    "camara.aria": "Orientación de cámara",
    "camara.frente": "Frente",
    "camara.perfil": "Perfil",
    "camara.espalda": "Espalda",

    "vista.titulo": "Volver a la vista general del cuerpo",
    "vista.aria": "Restablecer vista del modelo",
    "vista.general": "Vista general",

    "visor.cargando": "Cargando modelo 3D…",

    "izq.aria": "Selector de sistemas y estructuras",
    "izq.titulo": "Explorar sistemas",
    "izq.cerrar": "Cerrar panel de sistemas",
    "izq.sistemas": "Sistemas",
    "izq.piel": "Piel",
    "izq.estructuras": "Estructuras",
    "izq.buscar": "Buscar estructuras",
    "izq.buscar.ej": "Ej. corazón, hígado, fémur",
    "izq.sistemas.boton": "☰ Sistemas",

    "explorar.vacio": "<b>Toca un órgano</b> para ver su nombre, su función y un dato curioso.",
    "explorar.ayuda": "Arrastra para rotar · rueda o pellizco para acercar · clic derecho para desplazar.",
    "explorar.sabias": "¿Sabías que…?",
    "explorar.aislar": "Aislar",
    "explorar.mostrar": "Mostrar todo",
    "explorar.escuchar": "Escuchar",

    "sim.sueno": "Sueño",
    "sim.reposo": "Reposo",
    "sim.ejercicio": "Ejercicio",
    "sim.cardiaco": "Ciclo cardíaco",
    "sim.fc": "Frecuencia cardíaca:",
    "sim.lpm": "lpm",
    "sim.vs": "Volumen sistólico:",
    "sim.fase": "Fase",
    "sim.diastole": "Diástole",
    "sim.sistole": "Sístole",
    "sim.gc": "Gasto cardíaco",
    "sim.nota.corazon": "Simulación educativa orientativa; no sirve para diagnóstico. GC = FC × VS. Las partículas rojas (arterias) y azules (venas) aceleran con el pulso.",
    "sim.ventilacion": "Ventilación",
    "sim.fr": "Frecuencia respiratoria:",
    "sim.rpm": "rpm",
    "sim.vc": "Volumen corriente:",
    "sim.espiracion": "Espiración",
    "sim.inspiracion": "Inspiración",
    "sim.vm": "Volumen minuto",
    "sim.nota.resp": "Simulación educativa orientativa. VM = FR × VC. Observa cómo baja el diafragma en la inspiración.",
    "sim.digestion": "Recorrido del alimento",
    "sim.iniciar": "Iniciar",
    "sim.pausar": "Pausar",
    "sim.continuar": "Continuar",
    "sim.repetir": "Repetir",
    "sim.etapa": "Etapa",
    "sim.tiempo": "Tiempo real aprox.",
    "sim.eliminacion": "Eliminación (recto)",
    "sim.total": "Total: 1 a 3 días",

    "quiz.titulo": "Evaluación",
    "quiz.modo": "Modo",
    "quiz.localizar": "Localiza la estructura en 3D",
    "quiz.preguntas": "Preguntas de selección múltiple",
    "quiz.sistema": "Sistema",
    "quiz.todos": "Todos",
    "quiz.comenzar": "Comenzar evaluación",
    "quiz.progreso.aria": "Progreso del cuestionario",
    "quiz.siguiente": "Siguiente →",
    "quiz.ver": "Ver resultado",
    "quiz.saltar": "Saltar",
    "quiz.otra": "Intentar de nuevo",

    "prog.intentos": "Mis intentos",
    "prog.exportar": "Exportar CSV",
    "prog.fecha": "Fecha",
    "prog.modo": "Modo",
    "prog.sistema": "Sistema",
    "prog.nota": "Nota",
    "prog.ranking": "Ranking del curso",

    "user.demo": "Modo demostración: aquí no se crean cuentas reales ni se verifican contraseñas. El perfil y los resultados permanecen únicamente en este navegador.",
    "user.usuario": "Usuario",
    "user.nombre": "Nombre completo",
    "user.password": "Contraseña",
    "user.entrar": "Entrar",
    "user.registrarme": "Registrarme",
    "user.crear": "Crear cuenta",
    "user.tengo": "Ya tengo cuenta",

    "comun.cancelar": "Cancelar",

    "ra.titulo": "Realidad aumentada",
    "ra.intro": "Para ver el modelo en realidad aumentada ábrelo desde el celular:",
    "ra.paso1": "Entra a <b>https://stroykhow.github.io/anatomia-lab/</b> (o a la URL <b>https://…ngrok…</b> si usan el servidor).",
    "ra.paso2": "<b>Android con ARCore</b> (Chrome): el modelo aparece solo sobre el piso o la mesa y queda fijo; puedes caminar a su alrededor.",
    "ra.paso3": "<b>iPhone</b> (Safari): se abre en AR Quick Look, también anclado a la superficie.",
    "ra.paso4": "<b>Otros celulares</b>: modo cámara con giroscopio; el modelo se mantiene al frente al girar el celular.",
    "ra.direccion": "Dirección actual:",
    "ra.glb": "Descargar modelo .glb",

    "comun.cerrar": "Cerrar",

    "ra.hint.inicial": "Mueve el celular lentamente y toca la superficie para colocar el modelo",
    "ra.recolocar": "Recolocar",
    "ra.real": "Tamaño real",
    "ra.mesa": "Tamaño mesa",
    "ra.salir": "Salir de RA",

    "buscar.sinres": "No encontramos esa estructura. Prueba con otro nombre.",
    "buscar.res1": "{n} resultado",
    "buscar.resN": "{n} resultados",
    "buscar.disp": "{n} estructuras disponibles",

    "quiz.terminar": "Termina la evaluación primero",

    "explorar.sistema": "Sistema {s}",

    "quiz.guardaComo": "Los resultados se guardarán como {n}.",
    "quiz.inicia": "Inicia sesión para que tus resultados queden registrados.",
    "quiz.demo": "Modo demo: los resultados se guardan en este navegador.",
    "quiz.toca": "Toca en el modelo: {n}",
    "quiz.funcion": "¿Qué estructura cumple esta función? «{f}»",
    "quiz.nohay": "No hay preguntas para ese sistema",
    "quiz.inicio": "Evaluación de {n} preguntas",
    "quiz.num": "Pregunta {i} de {n}",
    "quiz.correctas": "{n} correctas",
    "quiz.correcto": "¡Correcto!",
    "quiz.incorrecto": "Incorrecto. Era: {r}",
    "quiz.tocaste": "Tocaste: {n}. La respuesta está en verde.",
    "quiz.r90": "¡Excelente! Dominas este sistema.",
    "quiz.r70": "Muy bien, vas por buen camino.",
    "quiz.r50": "Aprobado, pero repasa en el modo Explorar.",
    "quiz.r0": "A repasar: explora las estructuras y vuelve a intentarlo.",
    "quiz.guardar.login": "Inicia sesión para guardar tus resultados.",
    "quiz.guardado.srv": "Resultado guardado en el servidor.",
    "quiz.guardado.local": "Resultado guardado en este navegador (modo demo).",
    "quiz.noguardo": "No se pudo guardar: {e}",

    "prog.logout": "Cerrar sesión",
    "prog.nologin": "No has iniciado sesión.",
    "prog.demo": "Modo demo sin servidor.",
    "prog.vacio": "Aún no hay intentos. Ve a «Evaluar».",
    "prog.localizar": "Localizar",
    "prog.preguntas": "Preguntas",
    "prog.nintentos": "Intentos",
    "prog.promedio": "Acierto promedio",
    "prog.sinservidor": "Disponible con el servidor en funcionamiento.",
    "prog.rk.intentos": "{n} intentos",
    "prog.rk.vacio": "Todavía no hay resultados.",
    "prog.exportar.vacio": "Todavía no hay resultados para exportar",

    "user.bienvenido": "Bienvenido, {n}",

    "vista.restaurada": "Vista general restaurada",

    "ra.error.modelo": "No se pudo generar el modelo: {e}",
    "ra.error.camara": "No se pudo abrir la cámara ({e}).",
    "ra.error.iniciar": "No se pudo iniciar RA: {e}",
    "ra.quicklook": "Generando modelo para AR Quick Look…",
    "ra.hint.piso": "Apunta la cámara hacia el piso o una mesa…",
    "ra.hint.listo": "Listo: el modelo queda fijo ahí. Camina a su alrededor · toca la pantalla para moverlo",
    "ra.hint.flota": "No se detectó superficie: el modelo quedó flotando al frente. Toca la pantalla apuntando al piso para apoyarlo",
    "ra.hint.donde": "Apunta la cámara hacia donde quieres ver el modelo…",
    "ra.hint.gira": "Gira el celular: el modelo se queda en su lugar",
    "ra.hint.sinGiro": "Este dispositivo no tiene giroscopio: el modelo queda fijo en pantalla",
    "ra.hint.apunta": "Apunta al piso o a una mesa…",
    "ra.permiso": "permiso de movimiento denegado",

    "user.error.usuario": "Usuario: de 3 a 30 caracteres, sin espacios"
  },
  en: {
    "idioma.boton": "ES",
    "idioma.titulo": "Cambiar a español",

    "top.subtitulo": "Virtual human anatomy lab",
    "top.explorar": "Explore",
    "top.simular": "Simulate",
    "top.evaluar": "Quiz",
    "top.progreso": "My progress",
    "top.ra": "View in AR",
    "top.ra.titulo": "View in augmented reality",
    "top.login": "Sign in",

    "pagina.titulo": "Virtual Anatomy Lab",

    "visor.aria": "3D anatomy viewer",
    "visor.guia": "Interactive 3D model",
    "visor.girar": "Drag to rotate",
    "visor.acercar": "Pinch to zoom",

    "camara.aria": "Camera orientation",
    "camara.frente": "Front",
    "camara.perfil": "Side",
    "camara.espalda": "Back",

    "vista.titulo": "Back to the full-body view",
    "vista.aria": "Reset model view",
    "vista.general": "Full view",

    "visor.cargando": "Loading 3D model…",

    "izq.aria": "Systems and structures selector",
    "izq.titulo": "Explore systems",
    "izq.cerrar": "Close systems panel",
    "izq.sistemas": "Systems",
    "izq.piel": "Skin",
    "izq.estructuras": "Structures",
    "izq.buscar": "Search structures",
    "izq.buscar.ej": "e.g. heart, liver, femur",
    "izq.sistemas.boton": "☰ Systems",

    "explorar.vacio": "<b>Tap an organ</b> to see its name, its function and a fun fact.",
    "explorar.ayuda": "Drag to rotate · scroll or pinch to zoom · right-click to pan.",
    "explorar.sabias": "Did you know…?",
    "explorar.aislar": "Isolate",
    "explorar.mostrar": "Show all",
    "explorar.escuchar": "Listen",

    "sim.sueno": "Sleep",
    "sim.reposo": "Rest",
    "sim.ejercicio": "Exercise",
    "sim.cardiaco": "Cardiac cycle",
    "sim.fc": "Heart rate:",
    "sim.lpm": "bpm",
    "sim.vs": "Stroke volume:",
    "sim.fase": "Phase",
    "sim.diastole": "Diastole",
    "sim.sistole": "Systole",
    "sim.gc": "Cardiac output",
    "sim.nota.corazon": "Educational simulation only; not for diagnosis. CO = HR × SV. Red (arteries) and blue (veins) particles speed up with the pulse.",
    "sim.ventilacion": "Ventilation",
    "sim.fr": "Respiratory rate:",
    "sim.rpm": "breaths/min",
    "sim.vc": "Tidal volume:",
    "sim.espiracion": "Expiration",
    "sim.inspiracion": "Inspiration",
    "sim.vm": "Minute volume",
    "sim.nota.resp": "Educational simulation only. MV = RR × TV. Watch the diaphragm move down during inspiration.",
    "sim.digestion": "Journey of food",
    "sim.iniciar": "Start",
    "sim.pausar": "Pause",
    "sim.continuar": "Resume",
    "sim.repetir": "Replay",
    "sim.etapa": "Stage",
    "sim.tiempo": "Approx. real time",
    "sim.eliminacion": "Elimination (rectum)",
    "sim.total": "Total: 1 to 3 days",

    "quiz.titulo": "Quiz",
    "quiz.modo": "Mode",
    "quiz.localizar": "Find the structure in 3D",
    "quiz.preguntas": "Multiple-choice questions",
    "quiz.sistema": "System",
    "quiz.todos": "All",
    "quiz.comenzar": "Start quiz",
    "quiz.progreso.aria": "Quiz progress",
    "quiz.siguiente": "Next →",
    "quiz.ver": "See result",
    "quiz.saltar": "Skip",
    "quiz.otra": "Try again",

    "prog.intentos": "My attempts",
    "prog.exportar": "Export CSV",
    "prog.fecha": "Date",
    "prog.modo": "Mode",
    "prog.sistema": "System",
    "prog.nota": "Score",
    "prog.ranking": "Class ranking",

    "user.demo": "Demo mode: no real accounts are created and passwords are not checked. Your profile and results stay only in this browser.",
    "user.usuario": "Username",
    "user.nombre": "Full name",
    "user.password": "Password",
    "user.entrar": "Sign in",
    "user.registrarme": "Sign up",
    "user.crear": "Create account",
    "user.tengo": "I already have an account",

    "comun.cancelar": "Cancel",

    "ra.titulo": "Augmented reality",
    "ra.intro": "To see the model in augmented reality, open it on your phone:",
    "ra.paso1": "Go to <b>https://stroykhow.github.io/anatomia-lab/</b> (or the <b>https://…ngrok…</b> URL if you use the server).",
    "ra.paso2": "<b>Android with ARCore</b> (Chrome): the model appears on the floor or table and stays in place; you can walk around it.",
    "ra.paso3": "<b>iPhone</b> (Safari): it opens in AR Quick Look, also anchored to the surface.",
    "ra.paso4": "<b>Other phones</b>: camera mode with gyroscope; the model stays in front as you turn the phone.",
    "ra.direccion": "Current address:",
    "ra.glb": "Download .glb model",

    "comun.cerrar": "Close",

    "ra.hint.inicial": "Move your phone slowly and tap the surface to place the model",
    "ra.recolocar": "Reposition",
    "ra.real": "Real size",
    "ra.mesa": "Table size",
    "ra.salir": "Exit AR",

    "buscar.sinres": "We could not find that structure. Try another name.",
    "buscar.res1": "{n} result",
    "buscar.resN": "{n} results",
    "buscar.disp": "{n} structures available",

    "quiz.terminar": "Finish the quiz first",

    "explorar.sistema": "{s} system",

    "quiz.guardaComo": "Results will be saved as {n}.",
    "quiz.inicia": "Sign in so your results are recorded.",
    "quiz.demo": "Demo mode: results are saved in this browser.",
    "quiz.toca": "Tap on the model: {n}",
    "quiz.funcion": "Which structure has this function? “{f}”",
    "quiz.nohay": "There are no questions for that system",
    "quiz.inicio": "{n}-question quiz",
    "quiz.num": "Question {i} of {n}",
    "quiz.correctas": "{n} correct",
    "quiz.correcto": "Correct!",
    "quiz.incorrecto": "Incorrect. It was: {r}",
    "quiz.tocaste": "You tapped: {n}. The answer is shown in green.",
    "quiz.r90": "Excellent! You have mastered this system.",
    "quiz.r70": "Very good, you are on the right track.",
    "quiz.r50": "Passed, but review in Explore mode.",
    "quiz.r0": "Time to review: explore the structures and try again.",
    "quiz.guardar.login": "Sign in to save your results.",
    "quiz.guardado.srv": "Result saved on the server.",
    "quiz.guardado.local": "Result saved in this browser (demo mode).",
    "quiz.noguardo": "Could not save: {e}",

    "prog.logout": "Sign out",
    "prog.nologin": "You are not signed in.",
    "prog.demo": "Demo mode without server.",
    "prog.vacio": "No attempts yet. Go to “Quiz”.",
    "prog.localizar": "Find",
    "prog.preguntas": "Questions",
    "prog.nintentos": "Attempts",
    "prog.promedio": "Average score",
    "prog.sinservidor": "Available when the server is running.",
    "prog.rk.intentos": "{n} attempts",
    "prog.rk.vacio": "No results yet.",
    "prog.exportar.vacio": "There are no results to export yet",

    "user.bienvenido": "Welcome, {n}",

    "vista.restaurada": "Full view restored",

    "ra.error.modelo": "Could not generate the model: {e}",
    "ra.error.camara": "Could not open the camera ({e}).",
    "ra.error.iniciar": "Could not start AR: {e}",
    "ra.quicklook": "Generating model for AR Quick Look…",
    "ra.hint.piso": "Point the camera at the floor or a table…",
    "ra.hint.listo": "Done: the model is fixed there. Walk around it · tap the screen to move it",
    "ra.hint.flota": "No surface detected: the model is floating in front of you. Tap the screen while pointing at the floor to place it",
    "ra.hint.donde": "Point the camera where you want to see the model…",
    "ra.hint.gira": "Turn your phone: the model stays in place",
    "ra.hint.sinGiro": "This device has no gyroscope: the model stays fixed on screen",
    "ra.hint.apunta": "Point at the floor or a table…",
    "ra.permiso": "motion permission denied",

    "user.error.usuario": "Username: 3 to 30 characters, no spaces"
  }
};

function idiomaInicial() {
  try {
    const guardado = localStorage.getItem(CLAVE_GUARDADA);
    if (IDIOMAS.includes(guardado)) return guardado;
  } catch { /* almacenamiento no disponible */ }
  return 'es'; // el proyecto es en español por defecto
}

let actual = idiomaInicial();

export const idioma = () => actual;

// Devuelve el texto de una clave. Admite variables: t('quiz.puntaje', { n: 3 }) con "{n}" en el texto.
export function t(clave, vars = {}) {
  const texto = TEXTOS[actual][clave] ?? TEXTOS.es[clave] ?? clave;
  return texto.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
}

// Traduce todos los elementos marcados dentro de "raiz" (por defecto, toda la página).
export function aplicarTraducciones(raiz = document) {
  document.documentElement.lang = actual;
  raiz.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  if (raiz === document) document.title = t('pagina.titulo');
  // data-i18n-html solo se usa con textos propios de TEXTOS (nunca con datos del usuario).
  raiz.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  raiz.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  raiz.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  raiz.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
}

// Cambia el idioma, lo guarda y recarga la página para que todo
// (listas, modelo, preguntas) se vuelva a construir en el idioma nuevo.
export function cambiarIdioma(nuevo) {
  if (!IDIOMAS.includes(nuevo) || nuevo === actual) return;
  try { localStorage.setItem(CLAVE_GUARDADA, nuevo); } catch { /* nada */ }
  location.reload();
}

// Mensajes de error que envía el servidor (server.js responde en español).
// Si la página está en inglés, se muestran traducidos; si no se reconoce el mensaje, se deja igual.
export const ERRORES_SERVIDOR_EN = {
  'Cuerpo demasiado grande': 'Request too large',
  'JSON inválido': 'Invalid JSON',
  'Usuario: 3–30 caracteres (letras, números, . _ -)': 'Username: 3–30 characters (letters, numbers, . _ -)',
  'La contraseña debe tener entre 8 y 128 caracteres': 'The password must be between 8 and 128 characters long',
  'Ese usuario ya existe': 'That username already exists',
  'Nombre inválido': 'Invalid name',
  'Demasiados intentos. Prueba de nuevo en 15 minutos.': 'Too many attempts. Try again in 15 minutes.',
  'Usuario o contraseña incorrectos': 'Incorrect username or password',
  'Debes iniciar sesión': 'You must sign in',
  'Puntaje inválido': 'Invalid score',
  'Ruta no encontrada': 'Route not found'
};

export function traducirError(mensaje) {
  return actual === 'en' ? (ERRORES_SERVIDOR_EN[mensaje] ?? mensaje) : mensaje;
}
