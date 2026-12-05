import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const temp = mkdtempSync(path.join(os.tmpdir(), 'anat-qa-'));
const port = 32000 + Math.floor(Math.random() * 10000);
const base = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['--no-warnings', 'server.js'], {
  cwd: path.resolve(import.meta.dirname, '..'),
  env: {...process.env, PORT: String(port), ANATOMIA_DATA_DIR: temp},
  stdio: 'ignore'
});
after(async () => {
  // En Windows el servidor deja la base de datos abierta: hay que esperar a que se cierre antes de borrar.
  if (child.exitCode === null) { child.kill(); await new Promise((r) => child.once('exit', r)); }
  rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
});

async function waitServer() {
  for (let i=0;i<50;i++) {
    try { const r=await fetch(`${base}/api/ranking`); if(r.status===200)return; } catch {}
    await new Promise(r=>setTimeout(r,100));
  }
  throw new Error('Servidor no respondió');
}
await waitServer();
const post = (route, body, token) => fetch(`${base}${route}`, { method:'POST', headers:{'content-type':'application/json', ...(token?{authorization:`Bearer ${token}`}:{})}, body:JSON.stringify(body) });

test('archivos públicos y bloqueo de rutas fuera de public', async()=>{
  assert.equal((await fetch(`${base}/`)).status,200);
  assert.equal((await fetch(`${base}/js/app.js`)).status,200);
  assert.equal((await fetch(`${base}/%2e%2e%2fserver.js`)).status,403);
});

test('registro, sesión, resultados, ranking y cierre', async()=>{
  assert.equal((await post('/api/registro',{usuario:'demo1',password:'12345'})).status,400);
  let r=await post('/api/registro',{usuario:'demo1',nombre:'Estudiante prueba',password:'claveSegura123'});
  assert.equal(r.status,201);
  let data=await r.json(); assert.ok(data.token); const token=data.token;
  r=await fetch(`${base}/api/yo`,{headers:{authorization:`Bearer ${token}`}}); assert.equal(r.status,200);
  r=await post('/api/resultados',{modo:'preguntas',sistema:'todos',puntaje:8,total:10,duracion_s:90,detalle:[]},token);
  assert.equal(r.status,201);
  r=await fetch(`${base}/api/resultados`,{headers:{authorization:`Bearer ${token}`}});
  assert.equal((await r.json()).length,1);
  r=await fetch(`${base}/api/ranking`); const ranking=await r.json(); assert.equal(ranking.length,1);
  r=await post('/api/logout',{},token); assert.equal(r.status,200);
  r=await fetch(`${base}/api/yo`,{headers:{authorization:`Bearer ${token}`}}); assert.equal(r.status,401);
  r=await post('/api/login',{usuario:'demo1',password:'claveSegura123'}); assert.equal(r.status,200);
});
