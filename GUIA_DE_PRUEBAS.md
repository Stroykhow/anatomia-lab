# AnatomíaLab 2.0 — Guía de pruebas antes de publicar

Esta es una **copia de trabajo**, no una actualización de GitHub. No reemplaza la versión publicada hasta que apruebes el resultado.

## 1. Probar en computador

1. Descomprime el ZIP.
2. Abre una terminal dentro de `anatomia-lab-main`.
3. Comprueba Node.js 22.5+ con `node -v`.
4. Ejecuta `npm test` (5 pruebas automatizadas).
5. Ejecuta `npm start` y abre `http://localhost:3000`.
6. Comprueba que se vea el cuerpo humano y no se quede el mensaje de carga.

> Para ver el modelo se necesita conexión a Internet: Three.js se importa desde jsDelivr. Si se bloquea el CDN, el visor no inicia. Para realidad aumentada se requiere HTTPS y dispositivo compatible.

## 2. Lista de comprobación manual

- [ ] Abrir y rotar cuerpo 3D, zoom con ratón o pellizco.
- [ ] Pestañas Explorar, Simular, Evaluar y Mi progreso.
- [ ] Activar/desactivar los 8 sistemas, cambiar opacidad de piel.
- [ ] Buscar órganos por nombre y por función (con y sin tildes).
- [ ] Seleccionar órgano, enfocar, aislar, escuchar y restablecer vista.
- [ ] Botones Frente, Perfil, Espalda, vista general. Atajos 1/2/3, R y / en PC.
- [ ] Simulaciones sueño, reposo, ejercicio, latidos, respiración y digestión.
- [ ] Realizar quiz de selección múltiple y localizar estructuras 3D; comprobar nota y mensajes.
- [ ] Abrir Mi progreso, comprobar historial y descargar CSV.
- [ ] Login/registro en servidor; logout e historial persistente con mismo usuario.
- [ ] Probar en pantalla pequeña: abrir/cerrar Sistemas, seleccionar órgano, revisar panel inferior.
- [ ] Probar RA **en móvil con HTTPS**, conceder permisos y comprobar anclaje/descarga si el equipo lo admite.

## 3. Antes de subir a GitHub

- No subir `data/anatomia.db` ni contraseñas; `.gitignore` ya excluye la base de datos.
- GitHub Pages solo permite **modo demo local**; no habrá cuentas compartidas ni ranking real entre dispositivos.
- Validar en **Chrome de computador, Safari iPhone y Android** si hay acceso a esos dispositivos.
- Revisar consola del navegador (F12) por posibles errores de WebGL, importaciones de Three.js y cámara.
- Publicar tras la aprobación, primero en una rama de prueba y luego en `main`.

## 4. Limitaciones actuales honestas

- El modelo anatómico sigue siendo **esquemático** y generado con Three.js; no ha sido sustituido por un atlas anatómico clínico de alta fidelidad.
- Las simulaciones son didácticas, no procedimientos médicos.
- La RA no puede garantizarse en todos los teléfonos y requiere permisos y HTTPS.
- Se verificaron automáticamente rutas del servidor, API y consistencia de datos, pero **no se pudo ejecutar una sesión completa de navegador gráfico en este entorno**; esa prueba queda para ti antes de publicar.
- El backend acepta resultados enviados por el navegador, por lo que el ranking no es invulnerable a puntajes manipulados; no usar como sistema de calificación oficial sin validación adicional.
