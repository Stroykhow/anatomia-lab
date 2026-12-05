// Sistema de idiomas (i18n) de AnatomíaLab.
// - TEXTOS guarda cada texto de la interfaz en español (es) e inglés (en).
// - t('clave') devuelve el texto en el idioma activo.
// - En el HTML, los elementos con data-i18n="clave" se traducen solos.
//   También: data-i18n-title, data-i18n-aria (aria-label) y data-i18n-placeholder.
// - El idioma elegido se guarda en el navegador (localStorage).

export const IDIOMAS = ['es', 'en'];
const CLAVE_GUARDADA = 'anat_idioma';

export const TEXTOS = {
  es: {
    'idioma.boton': 'EN',
    'idioma.titulo': 'Switch to English',
    'top.subtitulo': 'Laboratorio virtual de anatomía humana',
    'top.explorar': 'Explorar',
    'top.simular': 'Simular',
    'top.evaluar': 'Evaluar',
    'top.progreso': 'Mi progreso',
    'top.ra': 'Ver en RA',
    'top.ra.titulo': 'Ver en realidad aumentada',
    'top.login': 'Iniciar sesión'
  },
  en: {
    'idioma.boton': 'ES',
    'idioma.titulo': 'Cambiar a español',
    'top.subtitulo': 'Virtual human anatomy lab',
    'top.explorar': 'Explore',
    'top.simular': 'Simulate',
    'top.evaluar': 'Quiz',
    'top.progreso': 'My progress',
    'top.ra': 'View in AR',
    'top.ra.titulo': 'View in augmented reality',
    'top.login': 'Sign in'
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
