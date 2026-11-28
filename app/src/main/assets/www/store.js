// ===============================================================
//  Capa de datos: modo demo (en el teléfono) o modo nube (Supabase)
// ===============================================================
window.Store = (function () {
  'use strict';
  const cfg = window.APP_CONFIG || {};
  const CLOUD = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

  const uid = () =>
    (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  const byDateDesc = (a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''));

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function writeJSON(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // ---------------------------------------------------------------
  //  MODO DEMO (IndexedDB en el teléfono)
  // ---------------------------------------------------------------
  let dbp;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open('rocknink', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        ['users', 'artists', 'media', 'bookings', 'files'].forEach(s => {
          if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
        });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function req(store, mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction(store, mode);
      const r = fn(t.objectStore(store));
      t.oncomplete = () => res(r ? r.result : undefined);
      t.onerror = t.onabort = () => rej(t.error || new Error('Error al guardar'));
    }));
  }
  const L = {
    get: (s, id) => req(s, 'readonly', o => o.get(id)),
    all: (s) => req(s, 'readonly', o => o.getAll()),
    put: (s, v) => req(s, 'readwrite', o => o.put(v)),
    del: (s, id) => req(s, 'readwrite', o => o.delete(id))
  };
  async function hash(text) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('rocknink:' + text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (const c of text) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h;
  }
  const urlCache = {};

  const local = {
    user: () => readJSON('rn_session'),
    async register(email, password) {
      email = email.trim().toLowerCase();
      const users = await L.all('users');
      if (users.some(u => u.email === email)) throw new Error('Ese correo ya está registrado. Usa "Ingresar".');
      const u = { id: uid(), email, pass: await hash(password) };
      await L.put('users', u);
      writeJSON('rn_session', { id: u.id, email });
      return { id: u.id, email };
    },
    async login(email, password) {
      email = email.trim().toLowerCase();
      const users = await L.all('users');
      const u = users.find(x => x.email === email);
      if (!u || u.pass !== await hash(password)) throw new Error('Correo o contraseña incorrectos.');
      writeJSON('rn_session', { id: u.id, email });
      return { id: u.id, email };
    },
    logout() { writeJSON('rn_session', null); },
    async resetPassword() {
      throw new Error('Recuperar la contraseña funciona solo con el modo nube activo.');
    },
    async listArtists() {
      return (await L.all('artists')).filter(a => a.name).sort((a, b) => a.name.localeCompare(b.name));
    },
    getArtist: (id) => L.get('artists', id).then(a => a || null),
    async saveArtist(data) {
      const u = local.user(); if (!u) throw new Error('Sesión vencida. Ingresa de nuevo.');
      const old = (await L.get('artists', u.id)) || {};
      const a = Object.assign({}, old, data, { id: u.id, updated_at: new Date().toISOString() });
      await L.put('artists', a);
      return a;
    },
    async uploadFile(file) {
      const id = uid();
      await L.put('files', { id, blob: file, type: file.type });
      return 'idb:' + id;
    },
    async resolve(url) {
      if (!url || !url.startsWith('idb:')) return url;
      if (urlCache[url]) return urlCache[url];
      const f = await L.get('files', url.slice(4));
      if (!f) return '';
      return (urlCache[url] = URL.createObjectURL(f.blob));
    },
    async listMedia(artistId) {
      return (await L.all('media')).filter(m => m.artist_id === artistId).sort(byDateDesc);
    },
    async addMedia(file) {
      const u = local.user(); if (!u) throw new Error('Sesión vencida. Ingresa de nuevo.');
      const m = {
        id: uid(), artist_id: u.id, url: await local.uploadFile(file),
        type: file.type.startsWith('video') ? 'video' : 'image', created_at: new Date().toISOString()
      };
      await L.put('media', m);
      return m;
    },
    async deleteMedia(m) {
      await L.del('media', m.id);
      if (m.url && m.url.startsWith('idb:')) await L.del('files', m.url.slice(4));
    },
    async createBooking(artistId, data) {
      await L.put('bookings', Object.assign({}, data, {
        id: uid(), artist_id: artistId, status: 'pendiente', created_at: new Date().toISOString()
      }));
    },
    async myBookings() {
      const u = local.user(); if (!u) return [];
      return (await L.all('bookings')).filter(b => b.artist_id === u.id).sort(byDateDesc);
    },
    async setBookingStatus(id, status) {
      const b = await L.get('bookings', id); if (!b) return;
      b.status = status; await L.put('bookings', b);
    }
  };

  // ---------------------------------------------------------------
  //  MODO NUBE (Supabase vía REST, sin librerías externas)
  // ---------------------------------------------------------------
  const base = String(cfg.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = cfg.SUPABASE_ANON_KEY;

  function translate(msg) {
    const m = String(msg || '');
    if (/Invalid login/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/already registered|already been registered/i.test(m)) return 'Ese correo ya está registrado. Usa "Ingresar".';
    if (/Email not confirmed/i.test(m)) return 'Debes confirmar tu correo. Revisa tu bandeja de entrada.';
    if (/Password should be/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Sin conexión a internet. Intenta de nuevo.';
    return m || 'Ocurrió un error.';
  }
  async function authCall(path, body) {
    let r;
    try {
      r = await fetch(base + '/auth/v1/' + path, {
        method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
    } catch (e) { throw new Error(translate(e.message)); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(translate(j.error_description || j.msg || j.message || j.error));
      err.auth = r.status >= 400 && r.status < 500; // el servidor rechazó la sesión (no es falta de internet)
      throw err;
    }
    return j;
  }
  function saveSession(j) {
    if (!j || !j.access_token || !j.user) return null;
    const s = {
      access_token: j.access_token, refresh_token: j.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (j.expires_in || 3600),
      id: j.user.id, email: j.user.email
    };
    writeJSON('sb_session', s);
    return s;
  }
  // Renueva la sesión una sola vez aunque varias pantallas la pidan a la vez,
  // y solo la cierra si el servidor la rechaza (no por falta de internet).
  let refreshing = null;
  async function token() {
    const s = readJSON('sb_session');
    if (!s) return null;
    if (s.expires_at - 60 >= Date.now() / 1000) return s.access_token;
    if (!refreshing) {
      refreshing = authCall('token?grant_type=refresh_token', { refresh_token: s.refresh_token })
        .then(saveSession)
        .catch(e => {
          const now = readJSON('sb_session');
          if (e.auth && now && now.refresh_token === s.refresh_token) writeJSON('sb_session', null);
          return null;
        })
        .finally(() => { refreshing = null; });
    }
    const ns = await refreshing;
    return ns ? ns.access_token : null;
  }
  async function api(path, opts) {
    opts = opts || {};
    const t = await token();
    const isBlob = opts.body instanceof Blob;
    const headers = Object.assign({ apikey: key }, (t || !/^sb_/.test(key)) ? { Authorization: 'Bearer ' + (t || key) } : {},
      opts.body && !isBlob ? { 'Content-Type': 'application/json' } : {}, opts.headers || {});
    let r;
    try {
      r = await fetch(base + path, {
        method: opts.method || 'GET', headers,
        body: isBlob ? opts.body : (opts.body ? JSON.stringify(opts.body) : undefined)
      });
    } catch (e) { throw new Error(translate(e.message)); }
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(translate(j.message || j.error || ('Error ' + r.status)));
    }
    const txt = await r.text();
    return txt ? JSON.parse(txt) : null;
  }
  const enc = encodeURIComponent;

  const cloud = {
    user: () => { const s = readJSON('sb_session'); return s ? { id: s.id, email: s.email } : null; },
    async register(email, password) {
      const j = await authCall('signup', { email: email.trim(), password });
      const s = saveSession(j);
      if (!s) throw new Error('Te enviamos un correo para confirmar tu cuenta. Confírmalo y luego toca "Ingresar".');
      return { id: s.id, email: s.email };
    },
    async login(email, password) {
      const s = saveSession(await authCall('token?grant_type=password', { email: email.trim(), password }));
      return { id: s.id, email: s.email };
    },
    logout() { writeJSON('sb_session', null); },
    // Envía el correo de "restablecer contraseña" con enlace a la página web
    async resetPassword(email, redirectTo) {
      await authCall('recover?redirect_to=' + encodeURIComponent(redirectTo), { email: email.trim() });
    },
    listArtists: () => api('/rest/v1/artists?select=*&name=not.is.null&order=name.asc'),
    getArtist: (id) => api('/rest/v1/artists?select=*&id=eq.' + enc(id)).then(r => (r && r[0]) || null),
    async saveArtist(data) {
      const u = cloud.user(); if (!u) throw new Error('Sesión vencida. Ingresa de nuevo.');
      const body = Object.assign({}, data, { id: u.id, updated_at: new Date().toISOString() });
      const r = await api('/rest/v1/artists', {
        method: 'POST', body, headers: { Prefer: 'resolution=merge-duplicates,return=representation' }
      });
      return r && r[0];
    },
    async uploadFile(file, folder) {
      const u = cloud.user();
      const dir = folder === 'reservas' ? 'reservas' : (u ? u.id : 'reservas');
      const name = String(file.name || 'archivo').toLowerCase().replace(/[^a-z0-9.]+/g, '-').slice(-40);
      const path = dir + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '-' + name;
      await api('/storage/v1/object/media/' + path, {
        method: 'POST', body: file,
        headers: { 'Content-Type': file.type || 'application/octet-stream' }
      });
      return base + '/storage/v1/object/public/media/' + path;
    },
    resolve: async (url) => url,
    listMedia: (artistId) => api('/rest/v1/media?select=*&artist_id=eq.' + enc(artistId) + '&order=created_at.desc'),
    async addMedia(file) {
      const u = cloud.user(); if (!u) throw new Error('Sesión vencida. Ingresa de nuevo.');
      const url = await cloud.uploadFile(file);
      const r = await api('/rest/v1/media', {
        method: 'POST', headers: { Prefer: 'return=representation' },
        body: { artist_id: u.id, url, type: file.type.startsWith('video') ? 'video' : 'image' }
      });
      return r && r[0];
    },
    async deleteMedia(m) {
      await api('/rest/v1/media?id=eq.' + enc(m.id), { method: 'DELETE' });
      const marker = '/storage/v1/object/public/media/';
      const i = String(m.url).indexOf(marker);
      if (i >= 0) {
        try { await api('/storage/v1/object/media/' + m.url.slice(i + marker.length), { method: 'DELETE' }); } catch (e) {}
      }
    },
    createBooking: (artistId, data) => api('/rest/v1/bookings', {
      method: 'POST', headers: { Prefer: 'return=minimal' },
      body: Object.assign({}, data, { artist_id: artistId, status: 'pendiente' })
    }),
    async myBookings() {
      const u = cloud.user(); if (!u) return [];
      return api('/rest/v1/bookings?select=*&artist_id=eq.' + enc(u.id) + '&order=created_at.desc');
    },
    setBookingStatus: (id, status) => api('/rest/v1/bookings?id=eq.' + enc(id), {
      method: 'PATCH', body: { status }, headers: { Prefer: 'return=minimal' }
    })
  };

  const impl = CLOUD ? cloud : local;
  return Object.assign({ isCloud: CLOUD, isLocal: !CLOUD }, impl);
})();
