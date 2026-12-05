# AnatomíaLab — primera mejora de interfaz (versión 1.1)

Esta versión parte del proyecto original proporcionado por la usuaria. No modifica la base de datos, el servidor ni la geometría del modelo 3D.

## Cambios realizados

- Interfaz más consistente: tarjetas y paneles con mejor jerarquía visual, contraste y separación.
- Ajustes móviles, zonas seguras para iPhone y panel de sistemas con cierre accesible y fondo de bloqueo.
- Botón **Vista general** para regresar a la cámara original, respetando la evaluación activa.
- Indicador de uso del visor: rotar y hacer zoom.
- Buscador mejorado: contador de resultados y mensaje cuando no hay coincidencias.
- Botones para seleccionar sistemas y órganos accesibles mediante teclado, además de indicadores ARIA.
- Mejora de textos de ayuda, descripción de página y mensajes de estado.
- Respeto por la preferencia de movimiento reducido.

## Archivos cambiados

- `public/index.html`
- `public/css/estilos.css`
- `public/js/app.js`

## Qué no se cambió

- Datos anatómicos, modelos 3D, simulaciones, cuestionarios, realidad aumentada, backend y base de datos.
- No se publicó ni se modificó el repositorio remoto de GitHub.

## Verificación realizada

- Validación sintáctica con `node --check` para todos los JavaScript.
- Verificación de IDs de la interfaz referenciados en `app.js`: no faltan controles estáticos requeridos. Los IDs de inicio/cierre de sesión se generan dinámicamente.
- La prueba visual en navegador no se pudo ejecutar en este entorno por una restricción de navegación; es necesario probarlo en el teléfono o computador antes de publicar.

## Prueba local

En la carpeta del proyecto:

```bash
npm start
```

Abrir la dirección que indique el servidor. Para GitHub Pages, conservar el contenido de `public` según el workflow existente (`.github/workflows/pages.yml`).
