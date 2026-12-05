import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { TEXTOS, ERRORES_SERVIDOR_EN } from '../public/js/idioma.js';
import { SISTEMAS, ESTRUCTURAS, PREGUNTAS_EXTRA } from '../public/js/datos.js';
import { SISTEMAS_EN, ESTRUCTURAS_EN, PREGUNTAS_EXTRA_EN, ETAPAS_EN } from '../public/js/datos_en.js';
const root = path.resolve(import.meta.dirname, '..');

test('los textos de la interfaz existen en español e inglés', () => {
  const es = Object.keys(TEXTOS.es).sort(), en = Object.keys(TEXTOS.en).sort();
  assert.deepEqual(en, es, 'Las claves en inglés deben ser las mismas que en español');
  for (const lang of ['es', 'en']) {
    for (const [clave, texto] of Object.entries(TEXTOS[lang])) assert.ok(texto.trim(), `${lang}.${clave} está vacío`);
  }
});

test('todas las claves usadas en el HTML y en app.js están en el diccionario', () => {
  const html = readFileSync(path.join(root, 'public/index.html'), 'utf8');
  const app = readFileSync(path.join(root, 'public/js/app.js'), 'utf8');
  const usadas = [
    ...[...html.matchAll(/data-i18n(?:-html|-title|-aria|-placeholder)?="([^"]+)"/g)].map((m) => m[1]),
    ...[...app.matchAll(/\bt\('([^']+)'/g)].map((m) => m[1])
  ];
  assert.ok(usadas.length > 100);
  for (const clave of usadas) assert.ok(clave in TEXTOS.es, `Falta la clave: ${clave}`);
});

test('el contenido anatómico está completo en inglés', () => {
  assert.deepEqual(Object.keys(SISTEMAS_EN).sort(), Object.keys(SISTEMAS).sort());
  assert.deepEqual(Object.keys(ESTRUCTURAS_EN).sort(), Object.keys(ESTRUCTURAS).sort());
  for (const [id, e] of Object.entries(ESTRUCTURAS_EN)) {
    for (const campo of ['nombre', 'corta', 'funcion', 'dato']) assert.ok(e[campo]?.trim(), `${id}.${campo}`);
  }
  assert.equal(PREGUNTAS_EXTRA_EN.length, PREGUNTAS_EXTRA.length);
  PREGUNTAS_EXTRA_EN.forEach((p, i) => {
    assert.equal(p.o.length, PREGUNTAS_EXTRA[i].o.length, `Pregunta ${i}: mismo número de opciones`);
    assert.equal(new Set(p.o).size, p.o.length, `Pregunta ${i}: opciones repetidas`);
  });
  assert.equal(Object.keys(ETAPAS_EN).length, 4);
});

test('los errores del servidor tienen traducción al inglés', () => {
  const server = readFileSync(path.join(root, 'server.js'), 'utf8');
  const mensajes = [...server.matchAll(/error: '([^']+)'|Error\('([^']+)'\)/g)].map((m) => m[1] || m[2]);
  for (const m of mensajes) assert.ok(m in ERRORES_SERVIDOR_EN, `Sin traducción: ${m}`);
});
