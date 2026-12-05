
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/addons/exporters/USDZExporter.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildModel } from './modelo.js';
import { SISTEMAS, ESTRUCTURAS, PREGUNTAS_EXTRA } from './datos.js';
import { api } from './api.js';
import { t, idioma, aplicarTraducciones, cambiarIdioma } from './idioma.js';
import { aplicarContenidoIngles } from './datos_en.js';

aplicarTraducciones();

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const fmt = (n, d = 1) => n.toLocaleString(idioma() === 'en' ? 'en-US' : 'es-CO', { minimumFractionDigits: d, maximumFractionDigits: d });
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// =====================================================================
// Escena
// =====================================================================
const container = $('#viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const esCelular = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
renderer.shadowMap.enabled = !esCelular;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.01, 50);
camera.position.set(0, 1.15, 2.6);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.98, 0);
controls.enableDamping = true;
controls.minDistance = 0.2;
controls.maxDistance = 5;

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.75;
scene.add(new THREE.HemisphereLight(0xf2f6ff, 0x20283a, 0.55));
const key = new THREE.DirectionalLight(0xfff4e8, 2.4);
key.position.set(1.2, 3.2, 2.2);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -0.8, right: 0.8, top: 2, bottom: -0.1, near: 0.5, far: 8 });
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.01;
key.shadow.radius = 4;
scene.add(key);
const rim = new THREE.DirectionalLight(0x9fc2ff, 1.3); rim.position.set(-2, 1.8, -2.2); scene.add(rim);
const fill = new THREE.DirectionalLight(0xffe2d0, 0.5); fill.position.set(-1.5, 0.8, 2); scene.add(fill);

const floor = new THREE.Group();
floor.add(new THREE.Mesh(new THREE.CircleGeometry(0.6, 64).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x0e7c86, transparent: true, opacity: 0.04 })));
floor.add(new THREE.Mesh(new THREE.RingGeometry(0.58, 0.6, 64).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x0e7c86, transparent: true, opacity: 0.25 })));
const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.18 }));
sombra.receiveShadow = true;
sombra.position.y = 0.001;
floor.add(sombra);
scene.add(floor);

const M = buildModel();
if (idioma() === 'en') aplicarContenidoIngles(SISTEMAS, ESTRUCTURAS, PREGUNTAS_EXTRA, M.anim?.digest?.stages);
scene.add(M.root);
const { registry } = M;

// =====================================================================
// Estado
// =====================================================================
const state = {
  modo: 'explorar',
  visibles: { piel: true, oseo: true, muscular: false, circulatorio: true, respiratorio: true, digestivo: true, urinario: true, nervioso: true, endocrino: true },
  seleccion: null,
  aislado: false,
  tween: null,
  sim: { bpm: 72, vs: 70, fr: 14, vt: 0.5, beat: 0, resp: 0, digest: false, digestT: 0, etapa: -1 },
  quiz: null
};

// =====================================================================
// Visibilidad de sistemas
// =====================================================================
function applyVisibility() {
  for (const [k, g] of Object.entries(M.systems)) g.visible = !!state.visibles[k];
  const op = state.visibles.nervioso ? 0.45 : 1;
  for (const m of mats('craneo')) m.userData.orig = { opacity: op, transparent: op < 1, depthWrite: op >= 1 };
  if (typeof applyIsolation === 'function') applyIsolation();
  $$('.sys').forEach((el) => { const visible = !!state.visibles[el.dataset.sys]; el.classList.toggle('off', !visible); el.setAttribute('aria-pressed', String(visible)); });
}

function buildSystemList() {
  const list = $('#system-list');
  for (const [k, s] of Object.entries(SISTEMAS)) {
    const n = Object.values(ESTRUCTURAS).filter((e) => e.sistema === k).length;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'sys';
    el.dataset.sys = k;
    el.innerHTML = `<span class="dot" style="background:${s.color}"></span><span class="name">${s.nombre}</span><span class="count">${n}</span>`;
    el.title = s.desc;
    el.setAttribute('aria-pressed', String(!!state.visibles[k]));
    el.onclick = () => { state.visibles[k] = !state.visibles[k]; applyVisibility(); };
    list.appendChild(el);
    const opt = document.createElement('option');
    opt.value = k; opt.textContent = s.nombre;
    $('#q-sistema').appendChild(opt);
  }
  $('#skin-opacity').oninput = (e) => {
    const v = Number(e.target.value);
    const m = registry.piel.material;
    m.opacity = v; m.userData.orig.opacity = v;
    state.visibles.piel = v > 0;
    applyVisibility();
  };
}

function buildOrganList(filter = '') {
  const ul = $('#organ-list');
  ul.innerHTML = '';
  const f = norm(filter.trim());
  let count = 0;
  for (const [k, s] of Object.entries(SISTEMAS)) {
    const items = Object.entries(ESTRUCTURAS).filter(([, e]) => e.sistema === k && (!f || norm([e.nombre, e.corta, e.funcion].join(' ')).includes(f)));
    if (!items.length) continue;
    const g = document.createElement('li');
    g.className = 'group'; g.textContent = s.nombre;
    ul.appendChild(g);
    count += items.length;
    for (const [id, e] of items) {
      const li = document.createElement('li');
      li.dataset.id = id;
      li.innerHTML = `<button type="button" class="organ-choice"><span class="dot" style="background:${s.color}"></span><span></span></button>`;
      li.querySelector('button span:last-child').textContent = e.nombre;
      li.querySelector('button').onclick = () => {
        if (state.quiz?.modo === 'localizar') return toast(t('quiz.terminar'));
        state.visibles[e.sistema] = true;
        applyVisibility();
        select(id, { focus: true });
        closeSystemPanel();
      };
      ul.appendChild(li);
    }
  }
  $('#search-count').textContent = f ? t(count === 1 ? 'buscar.res1' : 'buscar.resN', { n: count }) : t('buscar.disp', { n: count });
  if (!count) { const message = document.createElement('li'); message.className = 'empty-results'; message.textContent = t('buscar.sinres'); ul.appendChild(message); }
}

// =====================================================================
// Selección, resaltado, aislamiento y cámara
// =====================================================================
const mats = (id) => (registry[id] ? [registry[id].material, ...(registry[id].extras || [])] : []);
function setEmissive(id, hex, intensity = 0.6) {
  for (const m of mats(id)) {
    if (m.userData.origEm === undefined) { m.userData.origEm = m.emissive.getHex(); m.userData.origEmI = m.emissiveIntensity; }
    if (hex == null) { m.emissive.setHex(m.userData.origEm); m.emissiveIntensity = m.userData.origEmI; }
    else { m.emissive.setHex(hex); m.emissiveIntensity = intensity; }
  }
}

function applyIsolation() {
  for (const id of Object.keys(registry)) {
    if (id === 'piel') continue;
    const fade = state.aislado && state.seleccion && id !== state.seleccion;
    for (const m of mats(id)) {
      const want = fade ? { opacity: 0.07, transparent: true, depthWrite: false } : m.userData.orig;
      if (m.opacity !== want.opacity || m.transparent !== want.transparent || m.depthWrite !== want.depthWrite) {
        m.opacity = want.opacity; m.transparent = want.transparent; m.depthWrite = want.depthWrite;
        m.needsUpdate = true;
      }
    }
  }
  M.anim.flow.object.visible = !state.aislado;
  $('#btn-aislar').classList.toggle('on', state.aislado);
  $('#btn-aislar').textContent = state.aislado ? t('explorar.mostrar') : t('explorar.aislar');
  $('#btn-aislar').setAttribute('aria-pressed', String(state.aislado));
}

function select(id, { focus = false } = {}) {
  if (state.seleccion) setEmissive(state.seleccion, null);
  state.seleccion = id;
  $$('#organ-list li').forEach((li) => li.classList.toggle('sel', li.dataset.id === id));
  if (!id) {
    state.aislado = false; applyIsolation();
    $('#info').hidden = true; $('#info-empty').hidden = false;
    return;
  }
  setEmissive(id, 0x2a7fff, 0.55);
  applyIsolation();
  const e = ESTRUCTURAS[id], s = SISTEMAS[e.sistema];
  $('#info-empty').hidden = true; $('#info').hidden = false;
  const badge = $('#info-sistema');
  badge.innerHTML = `<span class="dot" style="width:8px;height:8px;border-radius:50%;background:${s.color}"></span>${t('explorar.sistema', { s: s.nombre.toLowerCase() })}`;
  badge.style.background = `${s.color}2b`;
  $('#info-nombre').textContent = e.nombre;
  $('#info-funcion').textContent = e.funcion;
  $('#info-dato').textContent = e.dato;
  if (state.modo !== 'explorar') setModo('explorar');
  if (focus) focusOn(id);
}

function boxOf(id) {
  M.root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  registry[id].meshes.forEach((m) => box.expandByObject(m));
  return box;
}

function focusOn(id) {
  const box = boxOf(id);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  flyTo(center, THREE.MathUtils.clamp(size * 1.8 + 0.25, 0.4, 2.6));
}

function flyTo(center, dist) {
  const dir = camera.position.clone().sub(controls.target).normalize();
  state.tween = {
    t: 0, fromT: controls.target.clone(), toT: center.clone(),
    fromP: camera.position.clone(), toP: center.clone().add(dir.multiplyScalar(dist))
  };
}

// =====================================================================
// Interacción con el puntero
// =====================================================================
const raycaster = new THREE.Raycaster();
raycaster.params.Points.threshold = 0.001;
const visibleDeep = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

function pick(x, y) {
  const r = renderer.domElement.getBoundingClientRect();
  raycaster.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
  const hits = raycaster.intersectObject(M.root, true).filter((h) =>
    h.object.isMesh && h.object.userData.id && !h.object.userData.noPick && h.object.material.opacity > 0.05 && visibleDeep(h.object));
  if (!hits.length) return null;
  const solid = hits.find((h) => h.object.material.opacity >= 0.6);
  return (solid || hits[0]).object.userData.id;
}

let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || renderer.xr.isPresenting || cam) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  if (moved < 6 && performance.now() - down.t < 600) onTap(pick(e.clientX, e.clientY));
  down = null;
});

const tooltip = $('#tooltip');
let hoverQueued = null;
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  hoverQueued = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener('pointerleave', () => { tooltip.hidden = true; hoverQueued = null; });

function updateHover() {
  if (!hoverQueued) return;
  const { x, y } = hoverQueued; hoverQueued = null;
  const id = state.quiz?.modo === 'localizar' ? null : pick(x, y);
  renderer.domElement.style.cursor = id || state.quiz?.modo === 'localizar' ? 'pointer' : 'grab';
  if (!id) { tooltip.hidden = true; return; }
  tooltip.textContent = ESTRUCTURAS[id]?.nombre || id;
  tooltip.style.left = x + 'px'; tooltip.style.top = y + 'px';
  tooltip.hidden = false;
}

function onTap(id) {
  if (state.quiz?.modo === 'localizar' && !state.quiz.respondida) return quizLocate(id);
  if (state.quiz) return;
  if (state.modo === 'simular') { if (id) toast(ESTRUCTURAS[id]?.nombre || id); return; }
  select(id);
}

// =====================================================================
// Modos (pestañas)
// =====================================================================
function setModo(modo) {
  if (state.quiz && modo !== 'evaluar') endQuiz(true);
  state.modo = modo;
  $$('#tabs button').forEach((b) => { const active = b.dataset.modo === modo; b.classList.toggle('active', active); if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  closeSystemPanel();
  $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== modo; });
  if (modo === 'simular') {
    Object.assign(state.visibles, { circulatorio: true, respiratorio: true, digestivo: true, muscular: false });
    applyVisibility();
    if (state.aislado) { state.aislado = false; applyIsolation(); }
    flyTo(new THREE.Vector3(0, 1.17, 0), 1.25);
  }
  if (modo === 'evaluar') showQuizSetup();
  if (modo === 'progreso') renderProgreso();
}
$$('#tabs button').forEach((b) => { b.onclick = () => setModo(b.dataset.modo); });

// =====================================================================
// Simulaciones
// =====================================================================
const sliders = { bpm: '#s-bpm', vs: '#s-vs', fr: '#s-fr', vt: '#s-vt' };
function updateSimLabels() {
  const s = state.sim;
  $('#v-bpm').textContent = s.bpm;
  $('#v-vs').textContent = s.vs;
  $('#v-fr').textContent = s.fr;
  $('#v-vt').textContent = fmt(s.vt, 2);
  $('#r-gc').textContent = `${fmt((s.bpm * s.vs) / 1000)} L/min`;
  $('#r-vm').textContent = `${fmt(s.fr * s.vt)} L/min`;
}
for (const [k, sel] of Object.entries(sliders)) {
  $(sel).oninput = (e) => { state.sim[k] = Number(e.target.value); updateSimLabels(); };
}
const PRESETS = { sueno: { bpm: 55, vs: 65, fr: 10, vt: 0.45 }, reposo: { bpm: 72, vs: 70, fr: 14, vt: 0.5 }, ejercicio: { bpm: 160, vs: 110, fr: 32, vt: 1.6 } };
$$('[data-preset]').forEach((b) => {
  b.onclick = () => {
    Object.assign(state.sim, PRESETS[b.dataset.preset]);
    for (const [k, sel] of Object.entries(sliders)) $(sel).value = state.sim[k];
    updateSimLabels();
  };
});
$('#btn-digest').onclick = () => {
  const s = state.sim;
  s.digest = !s.digest;
  if (s.digest && s.digestT >= 1) s.digestT = 0;
  state.visibles.digestivo = true; applyVisibility();
  $('#btn-digest').textContent = s.digest ? t('sim.pausar') : t('sim.continuar');
};

let lastFase = '', lastResp = '';
function stepSimulations(dt) {
  const s = state.sim, A = M.anim;
  s.beat = (s.beat + dt * s.bpm / 60) % 1;
  const sist = s.beat < 0.35 ? Math.sin((s.beat / 0.35) * Math.PI) : 0;
  const auric = s.beat > 0.85 ? Math.sin(((s.beat - 0.85) / 0.15) * Math.PI) : 0;
  A.heartGroup.scale.setScalar(1 - 0.09 * sist - 0.025 * auric);
  if (M.systems.circulatorio.visible && A.flow.object.visible) {
    A.flow.update(dt, 0.12 * (s.bpm / 72) * (s.vs / 70) * (0.55 + 0.9 * sist));
  }
  s.resp = (s.resp + dt * s.fr / 60) % 1;
  const q = s.resp;
  const vol = q < 0.4 ? 0.5 - 0.5 * Math.cos(Math.PI * q / 0.4) : 0.5 + 0.5 * Math.cos(Math.PI * (q - 0.4) / 0.6);
  const amp = Math.min(1.8, s.vt / 0.5);
  A.lungs.forEach((l) => l.scale.set(1 + 0.08 * amp * vol, 1 + 0.11 * amp * vol, 1 + 0.08 * amp * vol));
  A.diaphragm.position.y = 1.12 - 0.02 * amp * vol;
  A.diaphragm.scale.y = 1 - 0.3 * Math.min(1, amp) * vol;
  const d = A.digest;
  if (s.digest) {
    s.digestT = Math.min(1, s.digestT + dt / 24);
    d.bolus.visible = true;
    d.curve.getPointAt(s.digestT, d.bolus.position);
    const etapa = d.stageEnds.findIndex((e) => s.digestT <= e + 1e-6);
    if (etapa !== s.etapa) {
      if (s.etapa >= 0) setEmissive(d.stages[s.etapa].id, null);
      s.etapa = etapa;
      if (etapa >= 0) {
        setEmissive(d.stages[etapa].id, 0xff8c1a, 0.5);
        $('#r-etapa').textContent = d.stages[etapa].nombre;
        $('#r-tiempo').textContent = d.stages[etapa].tiempo;
      }
    }
    $('#p-digest').style.width = `${s.digestT * 100}%`;
    if (s.digestT >= 1) {
      s.digest = false;
      if (s.etapa >= 0) setEmissive(d.stages[s.etapa].id, null);
      s.etapa = -1;
      d.bolus.visible = false;
      $('#r-etapa').textContent = t('sim.eliminacion');
      $('#r-tiempo').textContent = t('sim.total');
      $('#btn-digest').textContent = t('sim.repetir');
    }
  }
  if (state.modo === 'simular') {
    const fase = sist > 0 ? t('sim.sistole') : t('sim.diastole');
    if (fase !== lastFase) { $('#r-fase').textContent = fase; lastFase = fase; }
    const resp = q < 0.4 ? t('sim.inspiracion') : t('sim.espiracion');
    if (resp !== lastResp) { $('#r-resp').textContent = resp; lastResp = resp; }
  }
}

// =====================================================================
// Evaluaciones
// =====================================================================
function showQuizSetup() {
  if (state.quiz) return;
  $('#quiz-setup').hidden = false; $('#quiz-run').hidden = true; $('#quiz-end').hidden = true;
  $('#quiz-login-hint').textContent = api.usuario ? t('quiz.guardaComo', { n: api.usuario.nombre })
    : api.online ? t('quiz.inicia') : t('quiz.demo');
}

function buildQuestions(modo, sistema) {
  const all = Object.entries(ESTRUCTURAS);
  if (modo === 'localizar') {
    const pool = all.filter(([id, e]) => registry[id]?.meshes?.length && (sistema === 'todos' ? e.sistema !== 'muscular' && id !== 'hipofisis' : e.sistema === sistema)).map(([id]) => id);
    return shuffle(pool).slice(0, 10).map((id) => ({ tipo: 'localizar', id, texto: t('quiz.toca', { n: ESTRUCTURAS[id].nombre }) }));
  }
  const pool = all.filter(([, e]) => sistema === 'todos' || e.sistema === sistema);
  const gen = pool.map(([id, e]) => {
    let otros = pool.filter(([o]) => o !== id);
    if (otros.length < 3) otros = all.filter(([o]) => o !== id);
    const opciones = shuffle([e.nombre, ...shuffle(otros.map(([, x]) => x.nombre)).slice(0, 3)]);
    return { tipo: 'opcion', id, texto: t('quiz.funcion', { f: e.corta }), opciones, correcta: opciones.indexOf(e.nombre) };
  });
  const extra = PREGUNTAS_EXTRA.filter((p) => sistema === 'todos' || p.sistema === sistema).map((p) => {
    const opciones = shuffle([...p.o]);
    return { tipo: 'opcion', texto: p.p, opciones, correcta: opciones.indexOf(p.o[p.r]) };
  });
  return shuffle([...shuffle(gen).slice(0, 7), ...extra]).slice(0, 10);
}

function startQuiz() {
  const modo = $('#q-modo').value, sistema = $('#q-sistema').value;
  const preguntas = buildQuestions(modo, sistema);
  if (!preguntas.length) return toast(t('quiz.nohay'));
  select(null);
  toast(t('quiz.inicio', { n: preguntas.length }));
  if (modo === 'localizar') {
    for (const k of Object.keys(state.visibles)) {
      state.visibles[k] = k === 'piel' ? state.visibles.piel : sistema === 'todos' ? k !== 'muscular' : k === sistema;
    }
    applyVisibility();
    flyTo(new THREE.Vector3(0, 0.9, 0), state.fitDist || 2.6);
  }
  state.quiz = { modo, sistema, preguntas, i: 0, puntaje: 0, inicio: performance.now(), detalle: [], respondida: false };
  $('#quiz-setup').hidden = true; $('#quiz-end').hidden = true; $('#quiz-run').hidden = false;
  tooltip.hidden = true;
  showQuestion();
}

function showQuestion() {
  const Q = state.quiz, p = Q.preguntas[Q.i];
  Q.respondida = false;
  $('#q-num').textContent = t('quiz.num', { i: Q.i + 1, n: Q.preguntas.length });
  $('#q-score').textContent = t('quiz.correctas', { n: Q.puntaje });
  $('#q-prog').style.width = `${(Q.i / Q.preguntas.length) * 100}%`;
  $('#q-prog').parentElement.setAttribute('role', 'progressbar');
  $('#q-prog').parentElement.setAttribute('aria-valuemin', '0');
  $('#q-prog').parentElement.setAttribute('aria-valuemax', String(Q.preguntas.length));
  $('#q-prog').parentElement.setAttribute('aria-valuenow', String(Q.i));
  $('#q-text').textContent = p.texto;
  $('#q-feedback').textContent = ''; $('#q-feedback').className = 'feedback';
  $('#btn-q-next').hidden = true; $('#btn-q-skip').hidden = false;
  const box = $('#q-options');
  box.innerHTML = '';
  if (p.tipo === 'opcion') {
    p.opciones.forEach((o, idx) => {
      const b = document.createElement('button');
      b.textContent = o;
      b.onclick = () => answerOption(idx);
      box.appendChild(b);
    });
  }
}

function registrar(correcta, extra = {}) {
  const Q = state.quiz, p = Q.preguntas[Q.i];
  Q.respondida = true;
  if (correcta) Q.puntaje++;
  Q.detalle.push({ pregunta: p.texto, correcta, ...extra });
  $('#q-score').textContent = t('quiz.correctas', { n: Q.puntaje });
  $('#q-prog').parentElement.setAttribute('aria-valuenow', String(Q.i + 1));
  $('#btn-q-next').hidden = false; $('#btn-q-skip').hidden = true;
  $('#btn-q-next').textContent = Q.i + 1 < Q.preguntas.length ? t('quiz.siguiente') : t('quiz.ver');
}

function answerOption(idx) {
  const Q = state.quiz, p = Q.preguntas[Q.i];
  if (Q.respondida) return;
  const ok = idx === p.correcta;
  $$('#q-options button').forEach((b, i) => {
    b.disabled = true;
    if (i === p.correcta) b.classList.add('ok');
    else if (i === idx) b.classList.add('bad');
  });
  feedback(ok, ok ? t('quiz.correcto') : t('quiz.incorrecto', { r: p.opciones[p.correcta] }));
  registrar(ok);
  if (p.id) { state.visibles[ESTRUCTURAS[p.id].sistema] = true; applyVisibility(); flash(p.id, 0x06d6a0); }
}

function quizLocate(id) {
  const Q = state.quiz, p = Q.preguntas[Q.i];
  if (!id) return;
  const ok = id === p.id;
  flash(p.id, 0x06d6a0);
  if (!ok) flash(id, 0xef476f);
  feedback(ok, ok ? t('quiz.correcto') : t('quiz.tocaste', { n: ESTRUCTURAS[id]?.nombre }));
  registrar(ok, { tocado: id });
}

const flashes = new Set();
function flash(id, color) {
  setEmissive(id, color, 0.8);
  flashes.add(id);
}
function clearFlashes() { flashes.forEach((id) => setEmissive(id, null)); flashes.clear(); }

function feedback(ok, txt) {
  const f = $('#q-feedback');
  f.textContent = txt; f.className = `feedback ${ok ? 'ok' : 'bad'}`;
}

function nextQuestion() {
  clearFlashes();
  const Q = state.quiz;
  if (!Q.respondida) Q.detalle.push({ pregunta: Q.preguntas[Q.i].texto, correcta: false, saltada: true });
  Q.i++;
  if (Q.i >= Q.preguntas.length) return finishQuiz();
  showQuestion();
}

async function finishQuiz() {
  const Q = state.quiz;
  const total = Q.preguntas.length, pct = Math.round((Q.puntaje / total) * 100);
  const duracion_s = Math.round((performance.now() - Q.inicio) / 1000);
  state.quiz = null;
  $('#quiz-run').hidden = true; $('#quiz-end').hidden = false;
  $('#q-final').textContent = `${Q.puntaje}/${total}`;
  $('#q-final-msg').textContent = t(pct >= 90 ? 'quiz.r90' : pct >= 70 ? 'quiz.r70' : pct >= 50 ? 'quiz.r50' : 'quiz.r0');
  $('#q-prog').style.width = '100%';
  const saved = $('#q-saved');
  if (api.online && !api.usuario) { saved.textContent = t('quiz.guardar.login'); return; }
  try {
    await api.guardarResultado({ modo: Q.modo, sistema: Q.sistema, puntaje: Q.puntaje, total, duracion_s, detalle: Q.detalle });
    saved.textContent = api.online ? t('quiz.guardado.srv') : t('quiz.guardado.local');
  } catch (e) { saved.textContent = t('quiz.noguardo', { e: e.message }); }
}

function endQuiz(silent) {
  clearFlashes();
  state.quiz = null;
  if (!silent) showQuizSetup();
}

$('#btn-quiz').onclick = startQuiz;
$('#btn-q-next').onclick = nextQuestion;
$('#btn-q-skip').onclick = nextQuestion;
$('#btn-q-again').onclick = () => { $('#quiz-end').hidden = true; showQuizSetup(); };

// =====================================================================
// Progreso y usuarios
// =====================================================================
async function renderProgreso() {
  const u = api.usuario;
  $('#prog-user').innerHTML = u
    ? `<p><b>${escapeHtml(u.nombre)}</b> <span class="muted">(${escapeHtml(u.usuario)})</span></p><button class="btn" id="btn-logout">${t('prog.logout')}</button>`
    : `<p class="muted">${api.online ? t('prog.nologin') : t('prog.demo')}</p><button class="btn btn-accent" id="btn-login2">${t('top.login')}</button>`;
  $('#btn-logout')?.addEventListener('click', async () => { await api.logout(); updateUserButton(); renderProgreso(); });
  $('#btn-login2')?.addEventListener('click', () => openUserDialog());
  let rows = [];
  try { rows = await api.resultados(); } catch { /* sin sesión */ }
  const tb = $('#prog-table');
  tb.innerHTML = rows.length ? '' : `<tr><td colspan="4" class="muted">${t('prog.vacio')}</td></tr>`;
  rows.forEach((r) => {
    const tr = document.createElement('tr');
    const values = [String(r.fecha || '').slice(5, 16), r.modo === 'localizar' ? t('prog.localizar') : t('prog.preguntas'), SISTEMAS[r.sistema]?.nombre || t('quiz.todos'), `${r.puntaje}/${r.total}`];
    values.forEach((value) => { const td = document.createElement('td'); td.textContent = value; tr.appendChild(td); });
    tb.appendChild(tr);
  });
  const tot = rows.reduce((a, r) => a + r.total, 0), ok = rows.reduce((a, r) => a + r.puntaje, 0);
  window.anatomiaUltimosResultados = rows;
  $('#btn-export-progress').disabled = !rows.length;
  $('#prog-stats').innerHTML = `<div><small>${t('prog.nintentos')}</small><b>${rows.length}</b></div>
    <div><small>${t('prog.promedio')}</small><b>${tot ? Math.round((ok / tot) * 100) : 0} %</b></div>`;
  const rk = $('#ranking');
  if (!api.online) { rk.innerHTML = `<li class="muted">${t('prog.sinservidor')}</li>`; return; }
  try {
    const rank = await api.ranking();
    rk.innerHTML = rank.length ? rank.map((r) => `<li><b>${escapeHtml(r.nombre)}</b> — ${r.promedio} % <span class="muted">(${t('prog.rk.intentos', { n: r.intentos })})</span></li>`).join('')
      : `<li class="muted">${t('prog.rk.vacio')}</li>`;
  } catch { rk.innerHTML = ''; }
}

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let registroMode = false;
function openUserDialog() {
  registroMode = false;
  syncUserDialog();
  $('#dlg-error').textContent = '';
  $('#dlg-offline').hidden = api.online;
  $('#lbl-password').hidden = !api.online;
  $('#form-user').elements.password.required = api.online;
  $('#dlg-user').showModal();
}
function syncUserDialog() {
  $('#dlg-user-title').textContent = registroMode ? t('user.crear') : t('top.login');
  $('#lbl-nombre').hidden = !registroMode;
  $('#btn-submit-user').textContent = registroMode ? t('user.registrarme') : t('user.entrar');
  $('#form-user').elements.password.minLength = registroMode ? 8 : 6;
  $('#btn-switch-user').textContent = registroMode ? t('user.tengo') : t('user.crear');
}
function updateUserButton() {
  $('#btn-user').textContent = api.usuario ? api.usuario.nombre.split(' ')[0] : t('top.login');
}
$('#btn-export-progress').onclick = () => {
  const rows = window.anatomiaUltimosResultados || [];
  if (!rows.length) return toast(t('prog.exportar.vacio'));
  const cols = ['fecha', 'modo', 'sistema', 'puntaje', 'total', 'duracion_s'];
  const csv = [cols.join(';'), ...rows.map((r) => cols.map((col) => `"${String(r[col] ?? '').replaceAll('\"', '\"\"')}"`).join(';'))].join('\r\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'anatomialab_mi_progreso.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
$('#btn-user').onclick = () => (api.usuario ? setModo('progreso') : openUserDialog());
$('#btn-switch-user').onclick = () => { registroMode = !registroMode; syncUserDialog(); };
$('#btn-close-user').onclick = () => $('#dlg-user').close();
$('#form-user').addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(e.target));
  try {
    const u = registroMode ? await api.registro(datos) : await api.login(datos);
    $('#dlg-user').close();
    e.target.reset();
    updateUserButton();
    toast(t('user.bienvenido', { n: u.nombre }));
    if (state.modo === 'progreso') renderProgreso();
    if (state.modo === 'evaluar') showQuizSetup();
  } catch (err) { $('#dlg-error').textContent = err.message; }
});

// =====================================================================
// Panel de información
// =====================================================================
$('#btn-aislar').onclick = () => { state.aislado = !state.aislado; applyIsolation(); if (state.aislado) focusOn(state.seleccion); };
$('#btn-leer').onclick = () => {
  const e = ESTRUCTURAS[state.seleccion];
  if (!e || !('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(`${e.nombre}. ${e.funcion} ${t('explorar.sabias')} ${e.dato}`);
  u.lang = idioma() === 'en' ? 'en-US' : 'es-ES';
  const voz = speechSynthesis.getVoices().find((v) => v.lang.startsWith(idioma()));
  if (voz) u.voice = voz;
  speechSynthesis.speak(u);
};
$('#btn-ar-organo').onclick = () => startAR(state.seleccion);
$('#search').oninput = (e) => buildOrganList(e.target.value);
function closeSystemPanel() {
  $('#panel-left').classList.remove('open');
  $('#panel-scrim').hidden = true;
  $('#btn-toggle-left').setAttribute('aria-expanded', 'false');
}
function toggleSystemPanel() {
  const open = $('#panel-left').classList.toggle('open');
  $('#panel-scrim').hidden = !open;
  $('#btn-toggle-left').setAttribute('aria-expanded', String(open));
  if (open) $('#search').focus();
}
$('#btn-toggle-left').onclick = toggleSystemPanel;
$('#btn-close-left').onclick = closeSystemPanel;
$('#panel-scrim').onclick = closeSystemPanel;
$('#btn-reset-view').onclick = () => { if (state.quiz) return; select(null); encuadreInicial(); onResize(); toast(t('vista.restaurada')); };
function presetCamara(preset) {
  if (state.quiz?.modo === 'localizar' || renderer.xr.isPresenting) return toast(t('quiz.terminar'));
  state.tween = null;
  const centro = controls.target.clone();
  const d = THREE.MathUtils.clamp(camera.position.distanceTo(centro), 0.55, 5);
  const orientacion = { frente: [0, 0, 1], perfil: [1, 0, 0], espalda: [0, 0, -1] }[preset];
  if (!orientacion) return;
  const posicion = centro.clone().add(new THREE.Vector3(...orientacion).multiplyScalar(d));
  state.tween = { t: 0, fromT: controls.target.clone(), toT: centro, fromP: camera.position.clone(), toP: posicion };
  $$('.camera-preset').forEach((b) => { const active = b.dataset.camera === preset; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); });
}
$$('.camera-preset').forEach((b) => b.onclick = () => presetCamara(b.dataset.camera));
window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
  if (event.key === '/' && !event.repeat) { event.preventDefault(); if (esPantallaAngosta()) toggleSystemPanel(); $('#search').focus(); }
  const vistas = { '1': 'frente', '2': 'perfil', '3': 'espalda' };
  if (vistas[event.key]) presetCamara(vistas[event.key]);
  if (event.key.toLowerCase() === 'r' && !state.quiz) $('#btn-reset-view').click();
});
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSystemPanel(); if (!state.quiz) select(null); } });
window.addEventListener('resize', () => { if (!esPantallaAngosta()) closeSystemPanel(); });

let toastTimer;
function toast(msg) {
  const caja = $('#toast');
  caja.textContent = msg; caja.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { caja.hidden = true; }, 2600);
}

// =====================================================================
// Realidad aumentada
// =====================================================================
const arSupport = { webxr: false, quicklook: false };
const dispositivoMovil = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
  || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(navigator.userAgent));
const puedeCamara = () => window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
arSupport.quicklook = /iPhone|iPad|iPod/i.test(navigator.userAgent)
  && !!document.createElement('a').relList?.supports?.('ar');
if (navigator.xr?.isSessionSupported) {
  navigator.xr.isSessionSupported('immersive-ar')
    .then((ok) => { arSupport.webxr = !!ok; }).catch(() => { arSupport.webxr = false; });
}

function buildARModel(soloId) {
  M.root.updateMatrixWorld(true);
  const g = new THREE.Group();
  const matCache = new Map();
  const cloneMat = (m) => {
    if (!matCache.has(m)) {
      const c = new THREE.MeshStandardMaterial({ color: m.color, roughness: m.roughness, metalness: m.metalness, side: m.side,
        map: m.map, bumpMap: m.bumpMap, bumpScale: m.bumpScale });
      const o = m.userData.orig;
      if (o.transparent) { c.transparent = true; c.opacity = Math.max(0.45, o.opacity); }
      matCache.set(m, c);
    }
    return matCache.get(m);
  };
  M.root.traverse((o) => {
    if (!o.isMesh || !o.userData.id || o.userData.id === 'piel') return;
    if (soloId ? o.userData.id !== soloId : !visibleDeep(o)) return;
    const c = new THREE.Mesh(o.geometry, cloneMat(o.material));
    c.applyMatrix4(o.matrixWorld);
    c.name = o.userData.id;
    g.add(c);
  });
  const box = new THREE.Box3().setFromObject(g);
  const center = box.getCenter(new THREE.Vector3());
  g.children.forEach((c) => { c.position.x -= center.x; c.position.z -= center.z; c.position.y -= box.min.y; });
  const wrap = new THREE.Group();
  wrap.add(g);
  const h = box.getSize(new THREE.Vector3()).length();
  wrap.userData.baseScale = soloId ? 0.3 / h : 0.35;
  wrap.scale.setScalar(wrap.userData.baseScale);
  return wrap;
}

async function startAR(soloId = null) {
  if (soloId && !registry[soloId]) { toast(t('ra.error.modelo', { e: 'estructura no disponible' })); return; }
  if (ar || cam) { toast(t('ra.hint.listo')); return; }
  const btn = $('#btn-ar');
  btn.disabled = true;
  try {
    if (arSupport.webxr) {
      try { await startWebXR(soloId); return; }
      catch (e) {
        console.warn('WebXR no disponible; intentando modo cámara:', e);
        if (ar?.session) { try { await ar.session.end(); } catch {} }
        $('#ar-overlay').hidden = true;
      }
    }
    if (dispositivoMovil && puedeCamara()) {
      try { await startCameraAR(soloId); return; }
      catch (e) {
        console.warn('Cámara no disponible:', e);
        stopCameraAR();
        showARDialog(soloId, t('ra.error.camara', { e: e.message }));
        return;
      }
    }
    showARDialog(soloId, !window.isSecureContext
      ? (idioma() === 'es' ? 'Abre esta página mediante HTTPS para usar la cámara.' : 'Open this page over HTTPS to use the camera.')
      : (idioma() === 'es' ? 'La vista RA con cámara requiere un teléfono compatible.' : 'Camera AR requires a compatible phone.'));
  } finally { btn.disabled = false; }
}
function showARDialog(soloId, aviso) {
  $('#ar-url').textContent = location.href;
  $('#ar-aviso').textContent = aviso || '';
  $('#dlg-ar').dataset.solo = soloId || '';
  $('#dlg-ar').showModal();
}
$('#btn-ar').onclick = () => startAR(null);
$('#btn-lang').onclick = () => cambiarIdioma(idioma() === 'es' ? 'en' : 'es');
$('#btn-close-ar').onclick = () => $('#dlg-ar').close();
$('#btn-usdz').onclick = async () => {
  const solo = $('#dlg-ar').dataset.solo || null;
  try { await openQuickLook(solo); }
  catch (e) { toast(t('ra.error.modelo', { e: e.message })); }
};
$('#btn-glb').onclick = async () => {
  const model = buildARModel($('#dlg-ar').dataset.solo || null);
  model.scale.setScalar(1);
  const ex = new GLTFExporter();
  const glb = ex.parseAsync ? await ex.parseAsync(model, { binary: true })
    : await new Promise((res, rej) => ex.parse(model, res, rej, { binary: true }));
  download(new Blob([glb], { type: 'model/gltf-binary' }), 'anatomia.glb');
};
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

async function openQuickLook(soloId) {
  toast(t('ra.quicklook'));
  const model = buildARModel(soloId);
  const ex = new USDZExporter();
  const data = ex.parseAsync ? await ex.parseAsync(model) : await ex.parse(model);
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([data], { type: 'model/vnd.usdz+zip' }));
  a.rel = 'ar';
  a.href = url + '#allowsContentScaling=1';
  const preview = document.createElement('img');
  preview.alt = 'Anatomía Lab';
  a.appendChild(preview);
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 60000);
}

const reticle = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2ec4b6 }));
reticle.matrixAutoUpdate = false;
reticle.visible = false;
scene.add(reticle);

const faceOrigin = (model, from) => { model.rotation.y = Math.atan2(from.x - model.position.x, from.z - model.position.z); };

let ar = null;
async function startWebXR(soloId) {
  const overlay = $('#ar-overlay');
  overlay.hidden = false;
  const session = await navigator.xr.requestSession('immersive-ar', {
    requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'anchors'], domOverlay: { root: overlay }
  });
  renderer.xr.setReferenceSpaceType('local');
  await renderer.xr.setSession(session);
  const model = buildARModel(soloId);
  model.visible = false;
  scene.add(model);
  M.root.visible = false; floor.visible = false;
  ar = { session, model, solo: !!soloId, hitSource: null, anchor: null, placed: false, wantPlace: true, t0: performance.now(), real: false };
  const viewer = await session.requestReferenceSpace('viewer');
  ar.hitSource = await session.requestHitTestSource({ space: viewer });
  $('#ar-hint').textContent = t('ra.hint.piso');
  $('#ar-scale').textContent = t('ra.real');
  session.addEventListener('select', () => { ar.wantPlace = true; });
  session.addEventListener('end', () => {
    ar.hitSource?.cancel?.();
    try { ar.anchor?.delete(); } catch { /* nada */ }
    scene.remove(model);
    reticle.visible = false;
    M.root.visible = true; floor.visible = true;
    $('#ar-overlay').hidden = true;
    ar = null;
    onResize();
  });
}

function stepWebXR(frame) {
  if (!frame || !ar?.hitSource) return;
  const ref = renderer.xr.getReferenceSpace();
  const hits = frame.getHitTestResults(ar.hitSource);
  if (hits.length) {
    reticle.visible = !ar.placed || ar.wantPlace;
    reticle.matrix.fromArray(hits[0].getPose(ref).transform.matrix);
  } else reticle.visible = false;

  const camPos = new THREE.Vector3().setFromMatrixPosition(renderer.xr.getCamera().matrixWorld);
  if (ar.wantPlace && hits.length) {
    try { ar.anchor?.delete(); } catch { /* nada */ }
    ar.anchor = null;
    ar.model.position.setFromMatrixPosition(reticle.matrix);
    faceOrigin(ar.model, camPos);
    ar.model.visible = true;
    hits[0].createAnchor?.().then((a) => { if (ar) ar.anchor = a; }).catch(() => {});
    ar.placed = true; ar.wantPlace = false;
    $('#ar-hint').textContent = t('ra.hint.listo');
  } else if (!ar.placed && performance.now() - ar.t0 > 5000) {
    const cam = renderer.xr.getCamera();
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); dir.y = 0; dir.normalize();
    ar.model.position.copy(camPos).addScaledVector(dir, 1.2);
    ar.model.position.y -= ar.solo ? 0.15 : 0.45;
    faceOrigin(ar.model, camPos);
    ar.model.visible = true;
    ar.placed = true; ar.wantPlace = false;
    $('#ar-hint').textContent = t('ra.hint.flota');
  }
  if (ar.anchor && frame.trackedAnchors?.has(ar.anchor)) {
    const pose = frame.getPose(ar.anchor.anchorSpace, ref);
    if (pose) ar.model.position.set(pose.transform.position.x, pose.transform.position.y, pose.transform.position.z);
  }
}

let cam = null;
const zee = new THREE.Vector3(0, 0, 1), q0 = new THREE.Quaternion(), qX = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
const deg = THREE.MathUtils.DEG2RAD;
function orientToQuaternion(q, e) {
  const orient = (screen.orientation?.angle ?? window.orientation ?? 0) * deg;
  q.setFromEuler(new THREE.Euler(e.beta * deg, e.alpha * deg, -e.gamma * deg, 'YXZ'));
  q.multiply(qX);
  q.multiply(q0.setFromAxisAngle(zee, -orient));
}
function onOrient(e) { if (cam && e.alpha != null) cam.orient = { alpha: e.alpha, beta: e.beta, gamma: e.gamma }; }

async function startCameraAR(soloId) {
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    try { await DeviceOrientationEvent.requestPermission(); } catch (e) { console.info('Giroscopio no disponible:', e); }
  }
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
  const video = document.createElement('video');
  video.id = 'ar-video'; video.playsInline = true; video.muted = true; video.srcObject = stream;
  document.body.appendChild(video);
  try { await video.play(); } catch (e) { stream.getTracks().forEach(track => track.stop()); video.remove(); throw e; }
  document.documentElement.classList.add('modo-camara');
  let model;
  try { model = buildARModel(soloId); }
  catch (e) { stream.getTracks().forEach(track => track.stop()); video.remove(); document.documentElement.classList.remove('modo-camara'); throw e; }
  model.visible = false;
  scene.add(model);
  cam = { stream, video, model, solo: !!soloId, real: !soloId, orient: null, placed: false, t0: performance.now(),
          pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov };
  M.root.visible = false; floor.visible = false;
  controls.enabled = false;
  camera.position.set(0, 0, 0);
  camera.fov = 60;
  camera.clearViewOffset();
  window.addEventListener('deviceorientation', onOrient);
  $('#ar-overlay').hidden = false;
  $('#ar-scale').textContent = cam.real ? t('ra.mesa') : t('ra.real');
  $('#ar-hint').textContent = t('ra.hint.donde');
  onResize(true);
}

function placeCameraModel() {
  const m = cam.model;
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); dir.y = 0;
  if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1);
  dir.normalize();
  const full = !cam.solo && cam.real;
  m.scale.setScalar(cam.real ? 1 : m.userData.baseScale);
  m.position.copy(dir.multiplyScalar(full ? 2.3 : cam.solo ? 0.8 : 1.3));
  m.position.y = full ? -1.45 : cam.solo ? -0.2 : -0.45;
  faceOrigin(m, new THREE.Vector3());
  m.visible = true;
  cam.placed = true;
  $('#ar-hint').textContent = cam.orient ? t('ra.hint.gira') : t('ra.hint.sinGiro');
}

function stepCameraAR() {
  if (cam.orient) orientToQuaternion(camera.quaternion, cam.orient);
  if (!cam.placed && (cam.orient ? performance.now() - cam.t0 > 500 : performance.now() - cam.t0 > 1500)) placeCameraModel();
}

function stopCameraAR() {
  if (!cam) return;
  cam.stream.getTracks().forEach((t) => t.stop());
  cam.video.remove();
  document.documentElement.classList.remove('modo-camara');
  window.removeEventListener('deviceorientation', onOrient);
  scene.remove(cam.model);
  camera.position.copy(cam.pos); camera.quaternion.copy(cam.quat); camera.fov = cam.fov;
  controls.enabled = true;
  M.root.visible = true; floor.visible = true;
  $('#ar-overlay').hidden = true;
  cam = null;
  onResize();
}

$('.ar-buttons').addEventListener('beforexrselect', (e) => e.preventDefault());
$('#ar-exit').onclick = () => { if (ar) ar.session.end(); else stopCameraAR(); };
$('#ar-recenter').onclick = () => {
  if (ar) { ar.wantPlace = true; ar.placed = false; ar.t0 = performance.now(); $('#ar-hint').textContent = t('ra.hint.apunta'); }
  else if (cam) placeCameraModel();
};
$('#ar-scale').onclick = () => {
  const s = ar || cam;
  if (!s) return;
  s.real = !s.real;
  if (ar) ar.model.scale.setScalar(ar.real ? 1 : ar.model.userData.baseScale);
  else placeCameraModel();
  $('#ar-scale').textContent = s.real ? t('ra.mesa') : t('ra.real');
};

// =====================================================================
// Bucle principal
// =====================================================================
const panelDerecho = $('#panel-right');
const esPantallaAngosta = () => window.matchMedia('(max-width: 860px)').matches;
function updateViewOffset() {
  const w = container.clientWidth, h = container.clientHeight;
  if (cam || renderer.xr.isPresenting || !esPantallaAngosta()) { camera.clearViewOffset(); return; }
  const tapado = Math.min(h * 0.5, panelDerecho.offsetHeight + 8);
  camera.setViewOffset(w, h, 0, tapado / 2, w, h);
}
function onResize(force) {
  if (renderer.xr.isPresenting) return;
  const w = container.clientWidth, h = container.clientHeight;
  camera.aspect = w / h;
  renderer.setSize(w, h);
  updateViewOffset();
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', () => onResize());
new ResizeObserver(() => { updateViewOffset(); camera.updateProjectionMatrix(); }).observe(panelDerecho);

function encuadreInicial() {
  const h = container.clientHeight;
  const libre = esPantallaAngosta() ? Math.max(0.45, 1 - (panelDerecho.offsetHeight + 8) / h) : 1;
  const altoV = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const porAlto = 1.95 / (altoV * libre);
  const porAncho = 0.75 / (altoV * camera.aspect);
  const d = Math.max(porAlto, porAncho, 2.2);
  state.fitDist = d;
  camera.position.set(0, 1.0, d);
  controls.target.set(0, 0.9, 0);
  controls.maxDistance = Math.max(5, d * 1.5);
}

const clock = new THREE.Clock();
renderer.setAnimationLoop((t, frame) => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (document.hidden && !renderer.xr.isPresenting) return;
  stepSimulations(dt);
  if (renderer.xr.isPresenting) {
    stepWebXR(frame);
  } else if (cam) {
    stepCameraAR();
  } else {
    if (state.tween) {
      const tw = state.tween;
      tw.t = Math.min(1, tw.t + dt / 0.7);
      const k = 1 - Math.pow(1 - tw.t, 3);
      controls.target.lerpVectors(tw.fromT, tw.toT, k);
      camera.position.lerpVectors(tw.fromP, tw.toP, k);
      if (tw.t >= 1) state.tween = null;
    }
    controls.update();
    updateHover();
  }
  renderer.render(scene, camera);
});

// =====================================================================
// Inicio
// =====================================================================
buildSystemList();
buildOrganList();
onResize();
encuadreInicial();
applyVisibility();
updateSimLabels();
$('#loading').remove();
api.init().then(() => { updateUserButton(); });


// =====================================================
// ANATOMÍA LAB — RA SIN BOTONES
// Gestos para WebXR y vista interior
// =====================================================

// Permitir manipular el modelo WebXR con los dedos.
const xrTouchPoints = new Map();
let xrPinchDistance = null;
let ultimoToqueRA = 0;

const zonaRA = document.getElementById('ar-gesture-zone');

// Evitar que los gestos activen otra colocación.
zonaRA.addEventListener('beforexrselect', (event) => {
  event.preventDefault();
});

zonaRA.addEventListener('pointerdown', (event) => {
  if (!ar) return;

  event.preventDefault();

  zonaRA.setPointerCapture(event.pointerId);

  xrTouchPoints.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY,
    inicioX: event.clientX,
    inicioY: event.clientY
  });

  xrPinchDistance = null;
});

zonaRA.addEventListener('pointermove', (event) => {
  if (!ar || !xrTouchPoints.has(event.pointerId)) return;

  event.preventDefault();

  const anterior = xrTouchPoints.get(event.pointerId);

  const dx = event.clientX - anterior.x;
  const dy = event.clientY - anterior.y;

  xrTouchPoints.set(event.pointerId, {
    ...anterior,
    x: event.clientX,
    y: event.clientY
  });

  // Un dedo: rotar e inclinar libremente.
  if (xrTouchPoints.size === 1) {
    rotateAR(dx * 0.009, dy * 0.007);
  }

  // Dos dedos: acercar y alejar.
  if (xrTouchPoints.size === 2) {
    const puntos = [...xrTouchPoints.values()];

    const distancia = Math.hypot(
      puntos[0].x - puntos[1].x,
      puntos[0].y - puntos[1].y
    );

    if (xrPinchDistance && distancia > 0) {
      zoomAR(distancia / xrPinchDistance);
    }

    xrPinchDistance = distancia;
  }
});

function terminarToqueRA(event) {
  const punto = xrTouchPoints.get(event.pointerId);

  if (ar && punto && xrTouchPoints.size === 1) {
    const movimiento = Math.hypot(
      event.clientX - punto.inicioX,
      event.clientY - punto.inicioY
    );

    if (movimiento < 12) {
      const ahora = performance.now();

      // Dos toques: mostrar u ocultar estructuras externas.
      if (ahora - ultimoToqueRA < 350) {
        interiorAR();
        ultimoToqueRA = 0;
      } else {
        ultimoToqueRA = ahora;
      }
    }
  }

  xrTouchPoints.delete(event.pointerId);
  xrPinchDistance = null;
}

zonaRA.addEventListener('pointerup', terminarToqueRA);
zonaRA.addEventListener('pointercancel', terminarToqueRA);
