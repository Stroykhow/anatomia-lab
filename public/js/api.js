import { t, traducirError } from './idioma.js';

// Cliente del servidor. Si la página se abre sin el servidor (por ejemplo,
// como demo estática), cambia a "modo local" y guarda todo en el navegador.

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* almacenamiento no disponible */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nada */ } }
};

let online = false;
let token = store.get('anat_token', null);
let usuario = store.get('anat_usuario', null);
const memoria = { resultados: store.get('anat_local_resultados', []) };

async function req(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(traducirError(data.error || `Error ${res.status}`));
  return data;
}

export const api = {
  get online() { return online; },
  get usuario() { return usuario; },

  async init() {
    try {
      const r = await fetch('/api/ranking', { headers: { Accept: 'application/json' } });
      online = r.ok && (r.headers.get('content-type') || '').includes('application/json');
    } catch { online = false; }
    if (online && token) {
      try { usuario = await req('GET', '/api/yo'); } catch { this._clear(); }
    }
    if (!online) {
      token = null;
      usuario = store.get('anat_local_usuario', null);
    }
    return online;
  },

  _save(t, u) { token = t; usuario = u; store.set('anat_token', t); store.set('anat_usuario', u); },
  _clear() { token = null; usuario = null; store.del('anat_token'); store.del('anat_usuario'); },

  async registro(datos) {
    if (!online) return this._local(datos);
    const r = await req('POST', '/api/registro', datos);
    this._save(r.token, r.usuario);
    return r.usuario;
  },

  async login(datos) {
    if (!online) return this._local(datos);
    const r = await req('POST', '/api/login', datos);
    this._save(r.token, r.usuario);
    return r.usuario;
  },

  _local({ usuario: u, nombre }) {
    if (!u || !/^[a-zA-Z0-9_.-]{3,30}$/.test(u)) throw new Error(t('user.error.usuario'));
    usuario = { id: 0, usuario: u, nombre: nombre || u };
    store.set('anat_local_usuario', usuario);
    return usuario;
  },

  async logout() {
    if (online && token) { try { await req('POST', '/api/logout'); } catch { /* ignorar */ } }
    this._clear();
    store.del('anat_local_usuario');
  },

  async guardarResultado(r) {
    if (online && usuario) return req('POST', '/api/resultados', r);
    memoria.resultados.unshift({ ...r, id: Date.now(), fecha: new Date().toISOString().slice(0, 19).replace('T', ' ') });
    memoria.resultados = memoria.resultados.slice(0, 50);
    store.set('anat_local_resultados', memoria.resultados);
    return { local: true };
  },

  async resultados() {
    if (online && usuario) return req('GET', '/api/resultados');
    return memoria.resultados;
  },

  async ranking() {
    if (online) return req('GET', '/api/ranking');
    return [];
  }
};
