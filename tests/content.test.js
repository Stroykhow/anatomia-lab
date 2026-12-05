import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SISTEMAS, ESTRUCTURAS, PREGUNTAS_EXTRA } from '../public/js/datos.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');

test('cada estructura tiene un sistema y contenido educativo', () => {
  assert.equal(Object.keys(SISTEMAS).length, 8);
  assert.ok(Object.keys(ESTRUCTURAS).length >= 80);
  for (const [id, e] of Object.entries(ESTRUCTURAS)) {
    assert.ok(SISTEMAS[e.sistema], `Sistema desconocido: ${id}`);
    for(const field of ['nombre','corta','funcion','dato']) assert.ok(typeof e[field] === 'string' && e[field].trim().length >= 3, `${id}.${field}`);
  }
});

test('preguntas adicionales incluyen respuestas correctas y alternativas únicas', () => {
  for (const [i, p] of PREGUNTAS_EXTRA.entries()) {
    assert.ok(SISTEMAS[p.sistema], `Sistema pregunta ${i}`);
    assert.equal(p.o.length, 4);
    assert.equal(new Set(p.o).size, 4);
    assert.ok(Number.isInteger(p.r) && p.r >= 0 && p.r < 4);
  }
});

test('la interfaz contiene los controles nuevos y mantiene los módulos principales', () => {
  const html = readFileSync(path.join(root,'public/index.html'), 'utf8');
  for (const id of ['viewport','system-list','organ-list','panel-left','panel-right','btn-reset-view','btn-export-progress','btn-ar','q-prog','btn-quiz']) {
    assert.ok(html.includes(`id="${id}"`), `Falta ${id}`);
  }
  for (const camera of ['frente','perfil','espalda']) assert.ok(html.includes(`data-camera="${camera}"`));
});
