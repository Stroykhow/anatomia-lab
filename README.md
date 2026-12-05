# AnatomíaLab: laboratorio virtual de anatomía humana

Plataforma web interactiva para explorar los sistemas del cuerpo humano en 3D, simular el funcionamiento de algunos órganos, presentar evaluaciones y verlos en realidad aumentada desde el celular.

**Tecnologías:** Three.js · WebXR · AR Quick Look · Node.js · SQLite · Ngrok · GitHub

## Funcionalidades

| Módulo | Qué hace |
|---|---|
| **Explorar** | Modelo 3D con 8 sistemas (óseo, muscular, circulatorio, respiratorio, digestivo, urinario, nervioso y endocrino) y 87 estructuras. Cada sistema se puede activar o desactivar, hay buscador y control de opacidad de la piel. Al tocar un órgano se muestran su función y un dato curioso. También permite aislarlo y escuchar la descripción. |
| **Simular** | Ciclo cardíaco (FC y VS → gasto cardíaco, sístole/diástole y flujo de sangre en arterias y venas), ventilación (FR y VC → volumen minuto, pulmones y diafragma en movimiento) y recorrido del alimento por el tubo digestivo. Incluye los modos sueño, reposo y ejercicio. |
| **Evaluar** | 🎯 *Localiza la estructura*: el usuario toca el órgano en el modelo 3D. 📝 *Selección múltiple*: preguntas generadas a partir de los datos y un banco adicional. Se puede filtrar por sistema y se registran puntaje, tiempo y detalle. |
| **Mi progreso** | Historial de intentos, porcentaje de acierto y ranking del curso. |
| **Usuarios** | Registro e inicio de sesión. Las contraseñas se guardan con hash `scrypt` y sal, y las sesiones usan token. |
| **Realidad aumentada** | **Android con ARCore** (Chrome, WebXR): el modelo aparece solo sobre la primera superficie detectada frente a la cámara y queda **anclado en el mundo**, así que se puede caminar a su alrededor. Si no encuentra superficie, queda flotando 1,2 m al frente. Tocar la pantalla lo mueve. **iPhone**: AR Quick Look (`.usdz`). **Otros celulares**: modo cámara con giroscopio, en el que el modelo se mantiene al frente al girar el celular. Funciona con el cuerpo completo o con un solo órgano, a tamaño mesa o tamaño real. |
| **Exportar** | Descarga del modelo visible en formato `.glb`. |

## Abrirlo desde el celular (enlace)

**https://stroykhow.github.io/anatomia-lab/**

Se publica sola con GitHub Pages cada vez que se hace push a `main`. Como tiene HTTPS, la realidad aumentada funciona. Pages no ejecuta el servidor, así que en ese enlace la app usa el modo demo: el usuario y los resultados se guardan en el navegador de cada celular. Para la base de datos compartida hay que usar el servidor con Ngrok.

## Requisitos

- **Node.js 22.5 o superior** (usa `node:sqlite`, así que no hay que instalar dependencias).
- Conexión a internet en el navegador: Three.js se carga desde el CDN jsDelivr.
- [ngrok](https://ngrok.com/) para abrir la plataforma en el celular con HTTPS.

## Cómo ejecutarlo

```bash
npm start            # http://localhost:3000
```

La base de datos se crea sola en `data/anatomia.db`.

### Probar en el celular con Ngrok

La cámara y la RA **solo funcionan con HTTPS**, y por eso se usa Ngrok:

```bash
ngrok http 3000
```

Abre en el celular la URL `https://xxxx.ngrok-free.app` y presiona **📱 Ver en RA**.

> Si se abre `index.html` directamente, sin servidor, la página entra en **modo demo**: todo funciona, pero el usuario y los resultados se guardan solo en el navegador.

## Estructura

```
├── server.js            # Servidor HTTP + API REST + SQLite (sin dependencias)
├── package.json
├── data/                # Base de datos (ignorada por git)
└── public/
    ├── index.html       # Interfaz
    ├── css/estilos.css
    └── js/
        ├── app.js       # Escena, interacción, simulaciones, evaluaciones, RA
        ├── modelo.js    # Construcción del modelo anatómico 3D
        ├── datos.js     # Contenido: sistemas, estructuras y preguntas
        └── api.js       # Cliente de la API (con modo demo sin servidor)
```

## API

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/registro` | `{usuario, nombre, password}` → `{token, usuario}` |
| POST | `/api/login` | `{usuario, password}` → `{token, usuario}` |
| GET | `/api/yo` | Usuario actual *(token)* |
| POST | `/api/logout` | Cierra la sesión *(token)* |
| POST | `/api/resultados` | `{modo, sistema, puntaje, total, duracion_s, detalle}` *(token)* |
| GET | `/api/resultados` | Últimos 50 intentos del usuario *(token)* |
| GET | `/api/ranking` | Top 10 por porcentaje de acierto |

Las rutas marcadas con *(token)* requieren el encabezado `Authorization: Bearer <token>`.

**Tablas:** `usuarios`, `sesiones`, `resultados`.

## Cómo mejorar el modelo 3D

El modelo actual se genera por código con Three.js (`modelo.js`): formas anatómicas deformadas, materiales físicos (`MeshPhysicalMaterial`) con texturas procedimentales de hueso, músculo y tejido (`texturas.js`), iluminación de estudio con reflejos de entorno y sombras suaves. Es liviano y no depende de archivos externos, pero sigue siendo una representación didáctica. Para usar modelos anatómicos reales:

1. Descargar modelos libres, por ejemplo de [Z-Anatomy](https://www.z-anatomy.com/) o BodyParts3D (revisar la licencia y dar crédito).
2. En Blender, exportar cada sistema como `.glb` y comprimirlo con Draco, porque los modelos completos son muy pesados para el celular.
3. Cargarlos con `GLTFLoader` y asignar a cada malla `mesh.userData.id = 'higado'` (o la clave que corresponda en `datos.js`). El resto de la plataforma (selección, quiz, RA) funciona igual.

Para agregar un órgano nuevo basta con crear su entrada en `datos.js` y su malla en `modelo.js` con el mismo `id`.

## Subir a GitHub

```bash
git init
git add .
git commit -m "Laboratorio virtual de anatomía: versión inicial"
git branch -M main
git remote add origin https://github.com/<usuario>/anatomia-lab.git
git push -u origin main
```

Flujo sugerido para el equipo: una rama por módulo (`feature/visor`, `feature/api`, `feature/ra`, `feature/evaluaciones`) y *pull requests* hacia `main`.

## Limitaciones conocidas

- El modelo es esquemático; las proporciones y ubicaciones son aproximadas y sirven para fines didácticos.
- Safari en iPhone no soporta WebXR para RA; por eso en iOS se usa AR Quick Look, que no muestra las animaciones.
- Las simulaciones son representaciones didácticas, no modelos fisiológicos.


## Mejoras versión 2.0 (para revisión antes de publicar)

- Vistas de cámara **Frente / Perfil / Espalda**, botón de restablecimiento y atajos (`1`, `2`, `3`, `R`; `/` enfoca la búsqueda).
- Buscador tolerante a tildes y capaz de encontrar estructuras también por función.
- Menús móviles refinados, mensajes de estado accesibles, progreso de evaluación y exportación del historial a CSV.
- Evaluaciones de localización limitadas a estructuras que realmente tienen geometría en el visor.
- Más información sobre la naturaleza didáctica de las simulaciones.
- Backend: sesiones con caducidad a los 7 días, límite simple de intentos de acceso, contraseña de al menos 8 caracteres y comprobación segura de hashes.
- Se mantiene la **diferencia entre modo demo de GitHub Pages y modo servidor**: en modo demo no hay autenticación real ni ranking compartido.

**Importante:** no publicar sin probar la web en escritorio y móvil. La RA depende del dispositivo, permisos de cámara, navegador y HTTPS. El servidor básico no está diseñado para exposición pública de alta demanda; las notas de un quiz se envían desde el cliente y no son certificación académica a prueba de manipulación.

## Idiomas: español / inglés

La plataforma es bilingüe. El botón **EN / ES** de la barra superior cambia todo el idioma, y la elección queda guardada en el navegador.

| Qué se traduce | Dónde está |
|---|---|
| Interfaz: botones, menús, mensajes, quiz, progreso y RA (162 textos) | `public/js/idioma.js` → objeto `TEXTOS` |
| Contenido: 8 sistemas, 87 estructuras, preguntas y etapas de la digestión | `public/js/datos_en.js` |
| Voz del botón **Escuchar / Listen** | `app.js` usa `es-ES` o `en-US` según el idioma |
| Errores que envía el servidor | `idioma.js` → `ERRORES_SERVIDOR_EN` (el servidor no cambia) |

**Cómo funciona:**

- En el HTML, cada texto lleva un atributo como `data-i18n="top.explorar"`. Al cargar la página, `aplicarTraducciones()` lo reemplaza por el texto del idioma activo. También existen `data-i18n-html`, `data-i18n-title`, `data-i18n-aria` y `data-i18n-placeholder`.
- En JavaScript se usa `t('clave')`, que admite variables: `t('quiz.num', { i: 1, n: 10 })` → "Question 1 of 10".
- En inglés, `aplicarContenidoIngles()` reemplaza los textos de `datos.js` por los de `datos_en.js` sin tocar colores, ids ni el modelo 3D.
- Al cambiar de idioma, la página se recarga para reconstruir listas, preguntas y paneles en el idioma nuevo.

**Agregar un texto nuevo:** crear la clave en `TEXTOS.es` y en `TEXTOS.en`, y usarla con `data-i18n` o `t()`. **Agregar un órgano nuevo:** además de `datos.js` y `modelo.js`, agregar su traducción en `ESTRUCTURAS_EN`.

`npm test` incluye pruebas (`tests/idioma.test.js`) que verifican que ningún texto, órgano, pregunta o error del servidor quede sin traducción.
