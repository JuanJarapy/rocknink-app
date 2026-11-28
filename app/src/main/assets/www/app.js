// ===============================================================
//  Rock n' Ink — App para tatuadores y clientes
//  Desarrollado por Juan Jara, Rock n' Roll Tattoo Studio
// ===============================================================
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const APP = CFG.APP_NAME || "Rock n' Ink";
  const CREDIT = "Desarrollado por <b>Juan Jara</b>, Rock n' Roll Tattoo Studio";
  const MAX_VIDEO_MB = CFG.MAX_VIDEO_MB || 50;
  const STYLES = ['Realismo', 'Tradicional', 'Neo-tradicional', 'Blackwork', 'Fine line', 'Acuarela', 'Japonés',
    'Lettering', 'Geométrico', 'Minimalista', 'Old school', 'Dotwork', 'Color', 'Cover up', 'Piercing'];
  const STATUS = { pendiente: 'Pendiente', confirmada: 'Confirmada', rechazada: 'Rechazada', completada: 'Completada' };
  const LOGO_SVG = '<svg viewBox="0 0 108 108" aria-hidden="true"><path fill="#e11d2e" d="M54 12C54 12 28 44 28 64a26 26 0 0 0 52 0C80 44 54 12 54 12z"/><path fill="#fff" d="M59 48 45 67h9l-4 17 15-21h-9l5-15z"/></svg>';
  // Íconos de marca: WhatsApp (globo verde con teléfono) e Instagram (cámara con degradado)
  const WA_ICON = '<svg class="ico ico-wa" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path class="wa-b" d="M12 1.8A10.2 10.2 0 0 0 3.2 17.1L1.8 22.2l5.3-1.4A10.2 10.2 0 1 0 12 1.8z"/>' +
    '<path class="wa-p" d="M8.3 6.7c.2-.5.5-.5.8-.5h.6c.2 0 .5 0 .7.5l.9 2.1c.1.2.1.5-.1.7l-.5.7c-.2.2-.3.4-.1.7.5.9 1.2 1.7 2 2.4.9.7 1.6 1 1.9 1.1.3.1.5.1.6-.1l.8-1c.2-.3.4-.3.7-.2l2 1c.3.1.5.2.6.4.1.2.1 1-.2 1.8-.4.8-1.8 1.6-2.5 1.6-.7.1-1.4.3-4.5-.9-3.7-1.5-6.1-5.3-6.3-5.5-.2-.3-1.5-2-1.5-3.8 0-1.8.9-2.6 1.3-3z"/></svg>';
  const IG_ICON = '<svg class="ico ico-ig" viewBox="0 0 24 24" aria-hidden="true"><defs>' +
    '<radialGradient id="igGrad" cx="28%" cy="108%" r="140%"><stop offset="0" stop-color="#fdd76c"/><stop offset=".1" stop-color="#fdd76c"/>' +
    '<stop offset=".45" stop-color="#f6463c"/><stop offset=".65" stop-color="#d6249f"/><stop offset="1" stop-color="#4f5bd5"/></radialGradient></defs>' +
    '<rect x="1.5" y="1.5" width="21" height="21" rx="6" fill="url(#igGrad)"/>' +
    '<rect x="5.8" y="5.8" width="12.4" height="12.4" rx="3.8" fill="none" stroke="#fff" stroke-width="1.9"/>' +
    '<circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="16.4" cy="7.6" r="1.05" fill="#fff"/></svg>';

  // ---------- utilidades ----------
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const view = $('#view');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const digits = p => String(p || '').replace(/\D/g, '');
  const telHref = p => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
  const waLink = (phone, text) => 'https://wa.me/' + digits(phone) + (text ? '?text=' + encodeURIComponent(text) : '');
  const igLink = u => /^https?:/i.test(u) ? u : 'https://instagram.com/' + String(u).trim().replace(/^@/, '');
  const fbLink = u => /^https?:/i.test(u) ? u : 'https://facebook.com/' + String(u).trim();
  const mapsLink = a => (a.lat && a.lng)
    ? 'https://www.google.com/maps/search/?api=1&query=' + a.lat + ',' + a.lng
    : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([a.address, a.city].filter(Boolean).join(', '));
  const osmEmbed = (lat, lng) => {
    lat = +lat; lng = +lng; const d = 0.006;
    return 'https://www.openstreetmap.org/export/embed.html?bbox=' + (lng - d) + ',' + (lat - d) + ',' + (lng + d) + ',' +
      (lat + d) + '&layer=mapnik&marker=' + lat + ',' + lng;
  };
  const initials = n => esc(String(n || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase());
  const avatar = (a, cls) => (a && a.logo_url)
    ? '<img class="avatar ' + (cls || '') + '" data-src="' + esc(a.logo_url) + '" alt="Logo">'
    : '<div class="avatar ph ' + (cls || '') + '">' + initials(a && a.name) + '</div>';
  const styleList = a => String((a && a.styles) || '').split(',').map(s => s.trim()).filter(Boolean);
  const fmtDate = d => { if (!d) return ''; const p = String(d).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  const credit = () => '<p class="credit">' + CREDIT + '</p>';

  function toast(msg, type) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show ' + (type || '');
    clearTimeout(t._h);
    t._h = setTimeout(() => { t.className = 'toast'; }, 3000);
  }
  // Diálogo de confirmación propio (más amigable que el del sistema)
  function ask(msg, okText) {
    return new Promise(resolve => {
      const m = document.createElement('div');
      m.className = 'modal';
      m.innerHTML = '<div class="modal-box"><p>' + esc(msg) + '</p><div class="modal-actions">' +
        '<button class="btn" data-r="0">Cancelar</button><button class="btn primary" data-r="1">' + esc(okText || 'Sí') + '</button></div></div>';
      m.onclick = e => {
        const b = e.target.closest('[data-r]');
        if (!b && e.target !== m) return;
        m.remove(); resolve(!!(b && b.dataset.r === '1'));
      };
      document.body.appendChild(m);
    });
  }
  function setHeader(title, back) {
    $('#title').textContent = title;
    $('#back').hidden = !back;
  }
  function loading() { view.innerHTML = '<div class="loading"><div class="spinner"></div></div>'; }
  function errorBox(e) {
    return '<div class="empty"><div class="big">⚠️</div><h3>Algo salió mal</h3><p>' + esc(e && e.message || e) +
      '</p><button class="btn primary" onclick="location.reload()">Reintentar</button></div>' + credit();
  }
  function hydrate(root) {
    $$('[data-src]', root || view).forEach(el => {
      const u = el.getAttribute('data-src');
      el.removeAttribute('data-src');
      Store.resolve(u).then(x => {
        if (!x) return;
        el.src = (el.tagName === 'VIDEO' && !/^blob:/.test(x)) ? x + '#t=0.1' : x;
      }).catch(() => {});
    });
  }
  function needUser() {
    const u = Store.user();
    if (!u) { location.hash = '#/estudio'; return null; }
    return u;
  }
  function busy(btn, on, text) {
    if (!btn) return;
    if (on) { btn._t = btn.innerHTML; btn.disabled = true; btn.innerHTML = text || 'Guardando…'; }
    else { btn.disabled = false; if (btn._t) btn.innerHTML = btn._t; }
  }

  // Optimiza fotos antes de subirlas (más rápido y ocupa menos espacio)
  async function compressImage(file, max, quality, type) {
    if (!file || !/^image\//.test(file.type) || file.type === 'image/gif') return file;
    try {
      const bmp = await createImageBitmap(file);
      const s = Math.min(1, (max || 1600) / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const outType = type || 'image/jpeg';
      const blob = await new Promise(r => c.toBlob(r, outType, quality || 0.85));
      if (!blob) return file;
      const ext = outType === 'image/png' ? '.png' : '.jpg';
      return new File([blob], String(file.name || 'foto').replace(/\.\w+$/, '') + ext, { type: outType });
    } catch (e) { return file; }
  }

  // ---------- visor de fotos/videos ----------
  function lightbox(media, index) {
    const lb = $('#lightbox');
    let i = index;
    const show = () => {
      const m = media[i];
      lb.innerHTML = (m.type === 'video'
        ? '<video controls autoplay playsinline data-src="' + esc(m.url) + '"></video>'
        : '<img data-src="' + esc(m.url) + '" alt="">') +
        '<button class="lb-close" aria-label="Cerrar">✕</button>' +
        (media.length > 1 ? '<button class="lb-nav lb-prev" aria-label="Anterior">‹</button><button class="lb-nav lb-next" aria-label="Siguiente">›</button>' : '') +
        '<div class="lb-count">' + (i + 1) + ' / ' + media.length + '</div>';
      $$('[data-src]', lb).forEach(el => {
        const u = el.getAttribute('data-src'); el.removeAttribute('data-src');
        Store.resolve(u).then(x => { el.src = x; });
      });
    };
    const close = () => { lb.hidden = true; lb.innerHTML = ''; };
    lb.onclick = e => {
      if (e.target.closest('.lb-close') || e.target === lb) return close();
      if (e.target.closest('.lb-prev')) { i = (i - 1 + media.length) % media.length; show(); }
      if (e.target.closest('.lb-next')) { i = (i + 1) % media.length; show(); }
    };
    let sx = null;
    lb.ontouchstart = e => { sx = e.touches[0].clientX; };
    lb.ontouchend = e => {
      if (sx == null || media.length < 2) return;
      const dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 60) { i = (i + (dx < 0 ? 1 : -1) + media.length) % media.length; show(); }
    };
    lb.hidden = false;
    show();
  }

  function gallery(media, editable) {
    if (!media.length) {
      return '<div class="empty small">' + (editable
        ? '📸 Aún no subiste trabajos.<br>¡Sube tus mejores fotos y videos!'
        : 'Este artista aún no subió trabajos.') + '</div>';
    }
    return '<div class="grid">' + media.map((m, i) =>
      '<div class="tile" data-i="' + i + '">' +
      (m.type === 'video'
        ? '<video data-src="' + esc(m.url) + '" muted playsinline preload="metadata"></video><span class="play">▶</span>'
        : '<img data-src="' + esc(m.url) + '" loading="lazy" alt="Trabajo">') +
      (editable ? '<button class="del" data-del="' + i + '" aria-label="Eliminar">✕</button>' : '') +
      '</div>').join('') + '</div>';
  }

  // =============================================================
  //  PANTALLA: Explorar tatuadores
  // =============================================================
  async function viewExplore() {
    setHeader(APP, false);
    loading();
    const artists = await Store.listArtists();
    let q = '', style = '';
    view.innerHTML =
      (Store.isLocal ? '<div class="notice">🧪 <b>Modo demo:</b> los datos se guardan solo en este teléfono. Activa el modo nube para compartirlos con todos.</div>' : '') +
      '<div class="hero"><h2>Encuentra tu tatuador</h2><p>Mira sus trabajos, encuentra su local y reserva tu turno.</p></div>' +
      '<div class="search"><span>🔍</span><input id="q" type="search" placeholder="Nombre, ciudad o estilo" autocomplete="off"></div>' +
      '<div class="chips" id="chips"><button class="chip on" data-s="">Todos</button>' +
      STYLES.map(s => '<button class="chip" data-s="' + esc(s) + '">' + esc(s) + '</button>').join('') + '</div>' +
      '<div id="list" class="list"></div>' + credit();

    const draw = () => {
      const ql = q.trim().toLowerCase();
      const f = artists.filter(a =>
        (!style || styleList(a).includes(style)) &&
        (!ql || [a.name, a.studio, a.city, a.styles].join(' ').toLowerCase().includes(ql)));
      $('#list').innerHTML = f.length ? f.map(a =>
        '<a class="card" href="#/artista/' + encodeURIComponent(a.id) + '">' + avatar(a) +
        '<div class="info"><h3>' + esc(a.name) + '</h3><p>' + esc([a.studio, a.city].filter(Boolean).join(' · ') || 'Tatuador') + '</p>' +
        '<div class="tags">' + styleList(a).slice(0, 3).map(s => '<span class="tag">' + esc(s) + '</span>').join('') + '</div></div>' +
        '<span class="chev">›</span></a>').join('')
        : (artists.length
          ? '<div class="empty small">No hay resultados para tu búsqueda.</div>'
          : '<div class="empty"><div class="big">🖋️</div><h3>Todavía no hay tatuadores</h3><p>¿Eres tatuador? Crea tu perfil gratis y empieza a recibir reservas.</p><a class="btn primary" href="#/estudio">Registrarme como tatuador</a></div>');
      hydrate($('#list'));
    };
    $('#q').oninput = e => { q = e.target.value; draw(); };
    $('#chips').onclick = e => {
      const b = e.target.closest('.chip'); if (!b) return;
      $$('.chip', $('#chips')).forEach(c => c.classList.toggle('on', c === b));
      style = b.dataset.s; draw();
    };
    draw();
  }

  // =============================================================
  //  PANTALLA: Perfil público del tatuador
  // =============================================================
  async function viewArtist(id) {
    id = decodeURIComponent(id);
    setHeader('Perfil del artista', true);
    loading();
    const res = await Promise.all([Store.getArtist(id), Store.listMedia(id)]);
    const a = res[0], media = res[1] || [];
    if (!a) { view.innerHTML = '<div class="empty"><div class="big">🤷</div><h3>Perfil no encontrado</h3></div>' + credit(); return; }
    setHeader(a.name, true);
    const hello = 'Hola ' + a.name + '! Vi tu perfil en ' + APP + ' y quiero consultar por un tatuaje.';
    const contact = [];
    if (a.whatsapp) contact.push('<li><a target="_blank" rel="noopener" href="' + esc(waLink(a.whatsapp, hello)) + '">' + WA_ICON + ' ' + esc(a.whatsapp) + '</a></li>');
    if (a.phone) contact.push('<li><a href="' + esc(telHref(a.phone)) + '">📞 ' + esc(a.phone) + '</a></li>');
    if (a.instagram) contact.push('<li><a target="_blank" rel="noopener" href="' + esc(igLink(a.instagram)) + '">' + IG_ICON + ' ' + esc(a.instagram) + '</a></li>');
    if (a.facebook) contact.push('<li><a target="_blank" rel="noopener" href="' + esc(fbLink(a.facebook)) + '">👍 ' + esc(a.facebook) + '</a></li>');
    if (a.email) contact.push('<li><a href="mailto:' + esc(a.email) + '">✉️ ' + esc(a.email) + '</a></li>');
    const hasLoc = (a.lat && a.lng) || a.address;

    view.innerHTML =
      '<div class="profile-head">' + avatar(a, 'xl') + '<h2>' + esc(a.name) + '</h2>' +
      '<p class="muted">' + esc([a.studio, a.city].filter(Boolean).join(' · ')) + '</p>' +
      '<div class="tags center">' + styleList(a).map(s => '<span class="tag">' + esc(s) + '</span>').join('') + '</div></div>' +
      '<a class="btn primary block" href="#/reservar/' + encodeURIComponent(a.id) + '">📅 Reservar turno</a>' +
      '<div class="actions">' +
      (a.whatsapp ? '<a class="act" target="_blank" rel="noopener" href="' + esc(waLink(a.whatsapp, hello)) + '">' + WA_ICON + 'WhatsApp</a>' : '') +
      (a.phone ? '<a class="act" href="' + esc(telHref(a.phone)) + '"><span>📞</span>Llamar</a>' : '') +
      (a.instagram ? '<a class="act" target="_blank" rel="noopener" href="' + esc(igLink(a.instagram)) + '">' + IG_ICON + 'Instagram</a>' : '') +
      (hasLoc ? '<a class="act" target="_blank" rel="noopener" href="' + esc(mapsLink(a)) + '"><span>📍</span>Cómo llegar</a>' : '') +
      '</div>' +
      '<div class="tabs"><button class="tab on" data-t="works">📸 Trabajos (' + media.length + ')</button><button class="tab" data-t="info">ℹ️ Información</button></div>' +
      '<div id="tab-works">' + gallery(media, false) + '</div>' +
      '<div id="tab-info" hidden><div class="section">' +
      (a.bio ? '<h4>Sobre mí</h4><p class="pre">' + esc(a.bio) + '</p>' : '') +
      (a.hours ? '<h4>Horario de atención</h4><p class="pre">' + esc(a.hours) + '</p>' : '') +
      '<h4>Ubicación del local</h4>' +
      (a.address ? '<p>' + esc(a.address) + (a.city ? ', ' + esc(a.city) : '') + '</p>' : (hasLoc ? '' : '<p class="muted">Sin ubicación cargada.</p>')) +
      (a.lat && a.lng ? '<iframe class="map" loading="lazy" src="' + esc(osmEmbed(a.lat, a.lng)) + '" title="Mapa"></iframe>' : '') +
      (hasLoc ? '<a class="btn block" target="_blank" rel="noopener" href="' + esc(mapsLink(a)) + '">🗺️ Abrir en Google Maps</a>' : '') +
      '<h4>Contacto</h4>' + (contact.length ? '<ul class="contact">' + contact.join('') + '</ul>' : '<p class="muted">Sin datos de contacto.</p>') +
      '</div></div>' + credit();

    $('.tabs').onclick = e => {
      const b = e.target.closest('.tab'); if (!b) return;
      $$('.tab').forEach(t => t.classList.toggle('on', t === b));
      $('#tab-works').hidden = b.dataset.t !== 'works';
      $('#tab-info').hidden = b.dataset.t !== 'info';
    };
    $('#tab-works').onclick = e => {
      const t = e.target.closest('.tile'); if (t) lightbox(media, +t.dataset.i);
    };
    hydrate();
  }

  // =============================================================
  //  PANTALLA: Reservar turno (cliente)
  // =============================================================
  async function viewBooking(id) {
    id = decodeURIComponent(id);
    setHeader('Reservar turno', true);
    loading();
    const a = await Store.getArtist(id);
    if (!a) { view.innerHTML = '<div class="empty"><h3>Perfil no encontrado</h3></div>'; return; }
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    view.innerHTML =
      '<div class="mini-head">' + avatar(a, 'sm') + '<div><b>' + esc(a.name) + '</b><p class="muted small">' + esc(a.studio || 'Tatuador') + '</p></div></div>' +
      '<form id="f" class="form" novalidate>' +
      '<label>Tu nombre *<input name="client_name" required autocomplete="name"></label>' +
      '<label>Tu WhatsApp / teléfono *<input name="client_phone" type="tel" required placeholder="+595 981 123456"></label>' +
      '<label>Email (opcional)<input name="client_email" type="email" autocomplete="email"></label>' +
      '<div class="row"><label>Fecha preferida *<input name="date" type="date" min="' + today + '" required></label>' +
      '<label>Horario<select name="time"><option>Mañana</option><option>Tarde</option><option>Noche</option><option>Cualquiera</option></select></label></div>' +
      '<div class="row"><label>Zona del cuerpo<input name="body_part" placeholder="Ej: antebrazo"></label>' +
      '<label>Tamaño<select name="size"><option>Pequeño (hasta 5 cm)</option><option>Mediano (5 a 15 cm)</option><option>Grande (más de 15 cm)</option><option>Manga / espalda</option></select></label></div>' +
      '<label>Describe tu idea *<textarea name="description" rows="4" required placeholder="Estilo, colores, significado, si es cover up..."></textarea></label>' +
      '<label class="file-box">📎 Foto de referencia (opcional)<input id="ref" type="file" accept="image/*"><img id="refprev" class="ref-prev" hidden alt=""></label>' +
      '<button class="btn primary block" type="submit">📨 Enviar solicitud</button>' +
      '</form>' + credit();
    hydrate();
    let refFile = null;
    $('#ref').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      refFile = await compressImage(f, 1400, 0.8);
      const img = $('#refprev'); img.src = URL.createObjectURL(refFile); img.hidden = false;
    };
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const form = e.target;
      const d = Object.fromEntries(new FormData(form).entries());
      Object.keys(d).forEach(k => { if (typeof d[k] === 'string') d[k] = d[k].trim(); });
      if (!d.client_name || !d.client_phone || !d.date || !d.description) {
        toast('Completa los campos con *', 'err'); return;
      }
      const btn = $('button[type=submit]', form);
      busy(btn, true, 'Enviando…');
      try {
        if (refFile) d.reference_url = await Store.uploadFile(refFile, 'reservas');
        await Store.createBooking(id, d);
        const msg = 'Hola ' + a.name + '! Te envié una solicitud de reserva desde ' + APP + '.\n' +
          'Nombre: ' + d.client_name + '\nFecha: ' + fmtDate(d.date) + ' (' + d.time + ')\n' +
          (d.body_part ? 'Zona: ' + d.body_part + '\n' : '') + 'Tamaño: ' + d.size + '\nIdea: ' + d.description;
        view.innerHTML = '<div class="success"><div class="big">✅</div><h2>¡Solicitud enviada!</h2>' +
          '<p class="muted">' + esc(a.name) + ' recibirá tu pedido y te contactará para confirmar el turno.</p>' +
          (a.whatsapp ? '<a class="btn wa block" target="_blank" rel="noopener" href="' + esc(waLink(a.whatsapp, msg)) + '">' + WA_ICON + ' Avisar también por WhatsApp</a>' : '') +
          '<a class="btn block" href="#/">Volver al inicio</a></div>' + credit();
        window.scrollTo(0, 0);
      } catch (err) {
        busy(btn, false); toast(err.message, 'err');
      }
    };
  }

  // =============================================================
  //  PANTALLA: Ingresar / Registrarse (tatuador)
  // =============================================================
  // PANTALLA: Olvidé mi contraseña
  function viewForgot(prefill) {
    setHeader('Recuperar contraseña', false);
    view.innerHTML =
      '<div class="brand">' + LOGO_SVG + '<h2>¿Olvidaste tu contraseña?</h2>' +
      '<p class="muted">Escribe el correo con el que te registraste y te enviaremos un enlace para crear una contraseña nueva.</p></div>' +
      '<form id="ff" class="form">' +
      '<label>Email *<input name="email" type="email" required autocomplete="email" value="' + esc(prefill || '') + '"></label>' +
      '<button class="btn primary block" type="submit">📧 Enviarme el enlace</button></form>' +
      '<button type="button" class="link-btn" id="backLogin">‹ Volver a Ingresar</button>' + credit();
    $('#backLogin').onclick = () => viewAuth('login');
    $('#ff').onsubmit = async e => {
      e.preventDefault();
      const email = e.target.email.value.trim();
      if (!email) { toast('Escribe tu correo', 'err'); return; }
      const btn = $('button[type=submit]', e.target);
      busy(btn, true, 'Enviando…');
      try {
        await Store.resetPassword(email, CFG.RESET_URL || 'https://juanjarapy.github.io/rocknink-app/restablecer.html');
        view.innerHTML = '<div class="success"><div class="big">📧</div><h2>Revisa tu correo</h2>' +
          '<p class="muted">Si <b>' + esc(email) + '</b> está registrado, te llegará un enlace en unos minutos. Revisa también la carpeta de <b>spam</b>.</p>' +
          '<p class="muted">Abre el enlace, crea tu contraseña nueva y vuelve aquí para ingresar.</p>' +
          '<button class="btn primary block" id="goLogin">Ir a Ingresar</button></div>' + credit();
        $('#goLogin').onclick = () => viewAuth('login');
      } catch (err) { busy(btn, false); toast(err.message, 'err'); }
    };
  }

  function viewAuth(mode) {
    mode = mode || 'login';
    setHeader('Mi Estudio', false);
    const reg = mode === 'register';
    view.innerHTML =
      '<div class="brand">' + LOGO_SVG + '<h2>Zona de tatuadores</h2><p class="muted">Crea tu perfil gratis, muestra tus trabajos y recibe reservas de clientes.</p></div>' +
      '<div class="seg"><button data-m="login" class="' + (!reg ? 'on' : '') + '">Ingresar</button><button data-m="register" class="' + (reg ? 'on' : '') + '">Registrarme</button></div>' +
      '<form id="af" class="form">' +
      (reg ? '<label>Nombre artístico *<input name="name" required placeholder="Ej: Juan Ink"></label>' : '') +
      '<label>Email *<input name="email" type="email" required autocomplete="email"></label>' +
      '<label>Contraseña *<input name="password" type="password" minlength="6" required autocomplete="' + (reg ? 'new-password' : 'current-password') + '" placeholder="Mínimo 6 caracteres"></label>' +
      (reg ? '<label>Repetir contraseña *<input name="password2" type="password" minlength="6" required autocomplete="new-password"></label>' : '') +
      '<button class="btn primary block" type="submit">' + (reg ? '🤘 Crear mi cuenta gratis' : 'Ingresar') + '</button></form>' +
      (reg ? '<ul class="benefits"><li>📸 Sube fotos y videos de tus trabajos</li><li>📍 Muestra la ubicación de tu local</li><li>🎨 Agrega tu logo y tus estilos</li><li>📅 Recibe solicitudes de reserva</li><li>' + WA_ICON + ' Contacta a tus clientes por WhatsApp</li></ul>'
        : '<button type="button" class="link-btn" id="forgot">🔑 ¿Olvidaste tu contraseña?</button>' +
          '<p class="muted small center" style="margin-top:6px">¿Primera vez? Toca <b>Registrarme</b>.</p>') + credit();
    $('.seg').onclick = e => { const b = e.target.closest('button'); if (b) viewAuth(b.dataset.m); };
    if (!reg) $('#forgot').onclick = () => viewForgot($('#af').email.value);
    $('#af').onsubmit = async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target).entries());
      if (reg && d.password !== d.password2) { toast('Las contraseñas no coinciden', 'err'); return; }
      if ((d.password || '').length < 6) { toast('La contraseña debe tener al menos 6 caracteres', 'err'); return; }
      const btn = $('button[type=submit]', e.target);
      busy(btn, true, 'Un momento…');
      try {
        if (reg) {
          await Store.register(d.email, d.password);
          await Store.saveArtist({ name: d.name.trim(), email: d.email.trim() });
          toast('¡Bienvenido! Completa tu perfil', 'ok');
          location.hash = '#/estudio/datos';
        } else {
          await Store.login(d.email, d.password);
          toast('¡Hola de nuevo! 🤘', 'ok');
          router();
        }
        refreshBadge(true);
      } catch (err) { busy(btn, false); toast(err.message, 'err'); }
    };
  }

  // =============================================================
  //  PANTALLA: Panel "Mi Estudio"
  // =============================================================
  async function viewStudio() {
    const u = Store.user();
    if (!u) return viewAuth();
    setHeader('Mi Estudio', false);
    loading();
    const res = await Promise.all([Store.getArtist(u.id), Store.listMedia(u.id), Store.myBookings()]);
    const me = res[0] || { name: u.email }, media = res[1] || [], bookings = res[2] || [];
    const checks = [['logo', !!me.logo_url], ['descripción', !!me.bio], ['estilos', !!me.styles],
      ['contacto', !!(me.whatsapp || me.phone)], ['ubicación', !!((me.lat && me.lng) || me.address)], ['3 trabajos', media.length >= 3]];
    const pct = Math.round(checks.filter(c => c[1]).length / checks.length * 100);
    const pend = bookings.filter(b => b.status === 'pendiente').length;
    const tile = (href, ic, title, sub, cnt) => '<a class="tile-btn" href="' + href + '"><span class="ti">' + ic + '</span><b>' + title +
      '</b><small>' + sub + '</small>' + (cnt ? '<span class="cnt">' + cnt + '</span>' : '') + '</a>';
    view.innerHTML =
      '<div class="dash-head">' + avatar(me, 'lg') + '<div><h2>Hola, ' + esc(me.name) + ' 🤘</h2><p class="muted small">' + esc(u.email) + '</p></div></div>' +
      '<div class="progress-card"><div class="pc-top"><b>Perfil completo</b><span>' + pct + '%</span></div><div class="bar"><i style="width:' + pct + '%"></i></div>' +
      (pct < 100 ? '<p class="muted small" style="margin-top:8px">Te falta: ' + checks.filter(c => !c[1]).map(c => c[0]).join(', ') + '</p>'
        : '<p class="muted small" style="margin-top:8px">¡Tu perfil está listo para recibir clientes!</p>') + '</div>' +
      '<div class="menu">' +
      tile('#/estudio/datos', '📝', 'Mis datos', 'Logo, nombre, estilos y contacto') +
      tile('#/estudio/ubicacion', '📍', 'Ubicación', 'Dirección y mapa del local') +
      tile('#/estudio/trabajos', '📸', 'Mis trabajos', media.length + ' fotos y videos') +
      tile('#/reservas', '📅', 'Reservas', pend ? pend + ' pendiente(s)' : 'Sin pendientes', pend) +
      tile('#/artista/' + encodeURIComponent(u.id), '👁️', 'Ver mi perfil', 'Cómo te ven tus clientes') +
      '<a class="tile-btn" href="#" id="share"><span class="ti">📤</span><b>Compartir</b><small>Invita clientes por WhatsApp</small></a>' +
      '</div>' +
      '<button class="btn ghost block" id="logout">🚪 Cerrar sesión</button>' + credit();
    hydrate();
    $('#logout').onclick = async () => {
      if (!await ask('¿Cerrar sesión?', 'Cerrar sesión')) return;
      Store.logout(); refreshBadge(true); toast('Sesión cerrada'); viewAuth();
    };
    $('#share').onclick = e => {
      e.preventDefault();
      const txt = '¡Hola! Soy ' + me.name + (me.studio ? ' de ' + me.studio : '') + '. Mira mis trabajos y reserva tu turno en la app ' + APP + ' 🤘';
      window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
    };
  }

  // =============================================================
  //  PANTALLA: Mis datos (editar perfil)
  // =============================================================
  async function viewDatos() {
    const u = needUser(); if (!u) return;
    setHeader('Mis datos', true);
    loading();
    const a = (await Store.getArtist(u.id)) || {};
    const sel = new Set(styleList(a));
    let logoFile = null;
    const inp = (name, label, type, ph) => '<label>' + label + '<input name="' + name + '" type="' + (type || 'text') + '" value="' + esc(a[name]) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '></label>';
    view.innerHTML =
      '<form id="f" class="form">' +
      '<div class="logo-pick"><label><span id="logoBox">' + avatar(a, 'xl') + '</span><input type="file" accept="image/*" id="logo" hidden><span class="btn small">🎨 ' + (a.logo_url ? 'Cambiar logo' : 'Subir logo') + '</span></label></div>' +
      '<label>Nombre artístico *<input name="name" required value="' + esc(a.name) + '"></label>' +
      inp('studio', 'Nombre del estudio', 'text', 'Ej: Rock n\' Roll Tattoo Studio') +
      inp('city', 'Ciudad', 'text', 'Ej: Asunción') +
      '<label>Sobre mí<textarea name="bio" rows="4" placeholder="Cuéntales a tus clientes tu experiencia, estilo y forma de trabajo">' + esc(a.bio) + '</textarea></label>' +
      '<div class="label">Estilos que haces</div><div class="chips wrap" id="st">' +
      STYLES.map(s => '<button type="button" class="chip ' + (sel.has(s) ? 'on' : '') + '" data-s="' + esc(s) + '">' + esc(s) + '</button>').join('') + '</div>' +
      '<h4 class="sec">Contacto</h4>' +
      inp('whatsapp', 'WhatsApp (con código de país)', 'tel', '+595 981 123456') +
      inp('phone', 'Teléfono', 'tel', '+595 21 123456') +
      inp('instagram', 'Instagram', 'text', '@tuusuario') +
      inp('facebook', 'Facebook', 'text', 'Nombre de página o enlace') +
      inp('email', 'Email de contacto', 'email', 'tu@correo.com') +
      '<label>Horario de atención<textarea name="hours" rows="2" placeholder="Lun a Sáb, 10:00 a 20:00">' + esc(a.hours) + '</textarea></label>' +
      '<div class="sticky"><button class="btn primary block" type="submit">💾 Guardar cambios</button></div>' +
      '</form>' + credit();
    hydrate();
    $('#st').onclick = e => {
      const b = e.target.closest('.chip'); if (!b) return;
      const s = b.dataset.s;
      if (sel.has(s)) sel.delete(s); else sel.add(s);
      b.classList.toggle('on', sel.has(s));
    };
    $('#logo').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      logoFile = await compressImage(f, 600, 0.92, 'image/png');
      $('#logoBox').innerHTML = '<img class="avatar xl" src="' + URL.createObjectURL(logoFile) + '" alt="Logo">';
    };
    $('#f').onsubmit = async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target).entries());
      Object.keys(d).forEach(k => { d[k] = String(d[k]).trim(); });
      if (!d.name) { toast('El nombre artístico es obligatorio', 'err'); return; }
      d.styles = Array.from(sel).join(',');
      const btn = $('button[type=submit]', e.target);
      busy(btn, true);
      try {
        if (logoFile) d.logo_url = await Store.uploadFile(logoFile, 'logo');
        await Store.saveArtist(d);
        toast('¡Datos guardados!', 'ok');
        location.hash = '#/estudio';
      } catch (err) { busy(btn, false); toast(err.message, 'err'); }
    };
  }

  // =============================================================
  //  PANTALLA: Ubicación del local
  // =============================================================
  async function viewUbicacion() {
    const u = needUser(); if (!u) return;
    setHeader('Ubicación del local', true);
    loading();
    const a = (await Store.getArtist(u.id)) || {};
    let lat = a.lat || null, lng = a.lng || null;
    view.innerHTML =
      '<form id="f" class="form">' +
      '<p class="muted small">Así tus clientes podrán encontrar tu local y abrir el mapa con un toque.</p>' +
      '<button type="button" class="btn primary block" id="gps">📍 Usar mi ubicación actual</button>' +
      '<p class="muted small center">Hazlo estando dentro de tu local para mayor precisión.</p>' +
      '<label>Dirección<input name="address" value="' + esc(a.address) + '" placeholder="Calle, número, barrio"></label>' +
      '<label>Ciudad<input name="city" value="' + esc(a.city) + '" placeholder="Ej: Asunción"></label>' +
      '<button type="button" class="btn block" id="find">🔎 Buscar esta dirección en el mapa</button>' +
      '<div id="mapbox"></div>' +
      '<div class="sticky"><button class="btn primary block" type="submit">💾 Guardar ubicación</button></div>' +
      '</form>' + credit();
    const drawMap = () => {
      $('#mapbox').innerHTML = (lat && lng)
        ? '<iframe class="map" src="' + esc(osmEmbed(lat, lng)) + '" title="Mapa"></iframe><p class="muted small center">📌 ' + (+lat).toFixed(5) + ', ' + (+lng).toFixed(5) + '</p>'
        : '<div class="empty small">Todavía no marcaste el punto en el mapa.</div>';
    };
    drawMap();
    const form = $('#f');
    $('#gps').onclick = () => {
      if (!navigator.geolocation) { toast('Tu teléfono no permite obtener la ubicación', 'err'); return; }
      const btn = $('#gps'); busy(btn, true, 'Buscando señal GPS…');
      navigator.geolocation.getCurrentPosition(async pos => {
        lat = +pos.coords.latitude.toFixed(6); lng = +pos.coords.longitude.toFixed(6);
        drawMap(); busy(btn, false); toast('¡Ubicación encontrada!', 'ok');
        if (!form.address.value) {
          try {
            const r = await fetch('https://nominatim.openstreetmap.org/reverse?format=json&accept-language=es&lat=' + lat + '&lon=' + lng);
            const j = await r.json(); const ad = j.address || {};
            form.address.value = [ad.road, ad.house_number, ad.suburb || ad.neighbourhood].filter(Boolean).join(' ');
            if (!form.city.value) form.city.value = ad.city || ad.town || ad.village || '';
          } catch (e) {}
        }
      }, err => {
        busy(btn, false);
        toast(err.code === 1 ? 'Debes permitir el acceso a la ubicación' : 'No se pudo obtener la ubicación. Activa el GPS.', 'err');
      }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    };
    $('#find').onclick = async () => {
      const q = [form.address.value, form.city.value].filter(Boolean).join(', ');
      if (!q) { toast('Escribe la dirección primero', 'err'); return; }
      const btn = $('#find'); busy(btn, true, 'Buscando…');
      try {
        const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=es&q=' + encodeURIComponent(q));
        const j = await r.json();
        if (j && j[0]) { lat = +(+j[0].lat).toFixed(6); lng = +(+j[0].lon).toFixed(6); drawMap(); toast('Dirección encontrada', 'ok'); }
        else toast('No encontramos esa dirección. Prueba con el GPS.', 'err');
      } catch (e) { toast('Sin conexión a internet', 'err'); }
      busy(btn, false);
    };
    form.onsubmit = async e => {
      e.preventDefault();
      const btn = $('button[type=submit]', form); busy(btn, true);
      try {
        await Store.saveArtist({ address: form.address.value.trim(), city: form.city.value.trim(), lat: lat, lng: lng });
        toast('¡Ubicación guardada!', 'ok');
        location.hash = '#/estudio';
      } catch (err) { busy(btn, false); toast(err.message, 'err'); }
    };
  }

  // =============================================================
  //  PANTALLA: Mis trabajos (fotos y videos)
  // =============================================================
  async function viewTrabajos() {
    const u = needUser(); if (!u) return;
    setHeader('Mis trabajos', true);
    loading();
    const media = await Store.listMedia(u.id);
    view.innerHTML =
      '<label class="btn primary block">➕ Subir fotos o videos<input type="file" accept="image/*,video/*" multiple hidden id="up"></label>' +
      '<p class="muted small center" style="margin:8px 0 14px">Puedes elegir varios a la vez. Las fotos se optimizan solas · Videos hasta ' + MAX_VIDEO_MB + ' MB.</p>' +
      '<div id="prog"></div><div id="g">' + gallery(media, true) + '</div>' + credit();
    hydrate();
    $('#up').onchange = async e => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const prog = $('#prog');
      let ok = 0;
      for (let i = 0; i < files.length; i++) {
        let f = files[i];
        prog.innerHTML = '<div class="notice">⏳ Subiendo ' + (i + 1) + ' de ' + files.length + '… no cierres la app.</div>';
        if (/^video\//.test(f.type) && f.size > MAX_VIDEO_MB * 1024 * 1024) {
          toast('"' + f.name + '" supera los ' + MAX_VIDEO_MB + ' MB y no se subió', 'err'); continue;
        }
        if (!/^(image|video)\//.test(f.type)) continue;
        try { f = await compressImage(f, 1600, 0.85); await Store.addMedia(f); ok++; }
        catch (err) { toast(err.message, 'err'); }
      }
      prog.innerHTML = '';
      if (ok) toast(ok === 1 ? '¡Trabajo subido!' : '¡' + ok + ' trabajos subidos!', 'ok');
      viewTrabajos();
    };
    $('#g').onclick = async e => {
      const del = e.target.closest('[data-del]');
      if (del) {
        e.stopPropagation();
        if (!await ask('¿Eliminar este trabajo? No se puede deshacer.', 'Eliminar')) return;
        try { await Store.deleteMedia(media[+del.dataset.del]); toast('Eliminado'); viewTrabajos(); }
        catch (err) { toast(err.message, 'err'); }
        return;
      }
      const t = e.target.closest('.tile'); if (t) lightbox(media, +t.dataset.i);
    };
  }

  // =============================================================
  //  PANTALLA: Reservas recibidas (tatuador)
  // =============================================================
  let bookingFilter = 'pendiente';
  async function viewReservas() {
    setHeader('Reservas', false);
    const u = Store.user();
    if (!u) {
      view.innerHTML = '<div class="empty"><div class="big">📅</div><h3>Reservas de tu estudio</h3>' +
        '<p>Aquí verás las solicitudes de turno de tus clientes.</p><p>Ingresa o regístrate como tatuador para empezar.</p>' +
        '<a class="btn primary block" href="#/estudio">Ingresar como tatuador</a>' +
        '<p class="small" style="margin-top:18px">¿Buscas tatuarte? <a href="#/" style="color:var(--gold)">Explora tatuadores</a> y toca <b>Reservar turno</b>.</p></div>' + credit();
      return;
    }
    loading();
    const all = await Store.myBookings();
    const counts = { pendiente: 0, confirmada: 0 };
    all.forEach(b => { if (counts[b.status] != null) counts[b.status]++; });
    const list = bookingFilter === 'todas' ? all : all.filter(b => b.status === bookingFilter);
    view.innerHTML =
      '<div class="seg" id="bf">' +
      '<button data-f="pendiente" class="' + (bookingFilter === 'pendiente' ? 'on' : '') + '">Pendientes (' + counts.pendiente + ')</button>' +
      '<button data-f="confirmada" class="' + (bookingFilter === 'confirmada' ? 'on' : '') + '">Confirmadas (' + counts.confirmada + ')</button>' +
      '<button data-f="todas" class="' + (bookingFilter === 'todas' ? 'on' : '') + '">Todas</button></div>' +
      '<div class="list" id="bl">' + (list.length ? list.map(b => {
        const confirmMsg = 'Hola ' + b.client_name + '! Te escribo por tu solicitud de tatuaje para el ' + fmtDate(b.date) + ' (' + (b.time || '') + '). ';
        return '<div class="booking">' +
          '<div class="b-top"><b>' + esc(b.client_name) + '</b><span class="pill st-' + esc(b.status) + '">' + esc(STATUS[b.status] || b.status) + '</span></div>' +
          '<p>📆 ' + fmtDate(b.date) + ' · ' + esc(b.time || '') + '</p>' +
          (b.body_part || b.size ? '<p>📍 ' + esc([b.body_part, b.size].filter(Boolean).join(' · ')) + '</p>' : '') +
          '<p>📞 ' + esc(b.client_phone) + (b.client_email ? ' · ' + esc(b.client_email) : '') + '</p>' +
          '<div class="idea pre">' + esc(b.description) + '</div>' +
          (b.reference_url ? '<img class="ref-prev" data-src="' + esc(b.reference_url) + '" alt="Referencia">' : '') +
          '<div class="b-actions">' +
          (b.status === 'pendiente'
            ? '<button class="btn primary" data-act="confirmada" data-id="' + esc(b.id) + '">✅ Confirmar</button><button class="btn" data-act="rechazada" data-id="' + esc(b.id) + '">❌ Rechazar</button>' : '') +
          (b.status === 'confirmada' ? '<button class="btn" data-act="completada" data-id="' + esc(b.id) + '">🏁 Completada</button>' : '') +
          '<a class="btn wa" target="_blank" rel="noopener" href="' + esc(waLink(b.client_phone, confirmMsg)) + '">' + WA_ICON + ' WhatsApp</a>' +
          '<a class="btn" href="' + esc(telHref(b.client_phone)) + '">📞 Llamar</a>' +
          '</div><p class="muted small" style="margin-top:8px">Recibida: ' + esc(String(b.created_at || '').slice(0, 16).replace('T', ' ')) + '</p></div>';
      }).join('') : '<div class="empty small">No hay reservas en esta lista.</div>') + '</div>' + credit();
    hydrate();
    $('#bf').onclick = e => { const b = e.target.closest('button'); if (b) { bookingFilter = b.dataset.f; viewReservas(); } };
    $('#bl').onclick = async e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      busy(b, true, '…');
      try {
        await Store.setBookingStatus(b.dataset.id, b.dataset.act);
        toast('Reserva ' + STATUS[b.dataset.act].toLowerCase(), 'ok');
        refreshBadge(true); viewReservas();
      } catch (err) { busy(b, false); toast(err.message, 'err'); }
    };
  }

  // =============================================================
  //  PANTALLA: Info / Acerca de
  // =============================================================
  function viewAbout() {
    setHeader('Información', false);
    view.innerHTML =
      '<div class="about">' + LOGO_SVG + '<h2>' + esc(APP) + '</h2><p class="muted">La app gratuita que conecta tatuadores con sus clientes.</p></div>' +
      '<div class="dev-card"><div class="lbl">Desarrollado por</div><div class="nm">Juan Jara</div><div class="st">Rock n\' Roll Tattoo Studio</div></div>' +
      '<div class="section how"><h4>Para clientes</h4><ol><li>Toca <b>Explorar</b> y busca por nombre, ciudad o estilo.</li><li>Mira los trabajos del tatuador.</li><li>Toca <b>Reservar turno</b> y completa tu idea.</li></ol>' +
      '<h4>Para tatuadores</h4><ol><li>Ve a <b>Mi Estudio</b> y regístrate gratis.</li><li>Sube tu logo, datos, ubicación y trabajos.</li><li>Recibe solicitudes en <b>Reservas</b> y confírmalas.</li></ol>' +
      '<h4>Estado</h4><p>' + (Store.isCloud ? '☁️ Modo nube activo: los perfiles se comparten con todos.' : '🧪 Modo demo: los datos se guardan solo en este teléfono.') + '</p>' +
      '<p class="muted small">Versión 1.0</p></div>' + credit();
  }

  // =============================================================
  //  Navegación
  // =============================================================
  const routes = [
    [/^#?\/?$/, viewExplore, 'explore'],
    [/^#\/artista\/(.+)$/, viewArtist, 'explore'],
    [/^#\/reservar\/(.+)$/, viewBooking, 'explore'],
    [/^#\/estudio$/, viewStudio, 'studio'],
    [/^#\/estudio\/datos$/, viewDatos, 'studio'],
    [/^#\/estudio\/ubicacion$/, viewUbicacion, 'studio'],
    [/^#\/estudio\/trabajos$/, viewTrabajos, 'studio'],
    [/^#\/reservas$/, viewReservas, 'bookings'],
    [/^#\/acerca$/, viewAbout, 'about']
  ];
  function router() {
    const hash = location.hash || '#/';
    for (const r of routes) {
      const m = hash.match(r[0]);
      if (m) {
        $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.nav === r[2]));
        $('#lightbox').hidden = true;
        window.scrollTo(0, 0);
        Promise.resolve().then(() => r[1].apply(null, m.slice(1))).catch(err => { view.innerHTML = errorBox(err); });
        refreshBadge(false);
        return;
      }
    }
    location.hash = '#/';
  }
  let lastBadge = 0;
  async function refreshBadge(force) {
    if (!force && Date.now() - lastBadge < 30000) return;
    lastBadge = Date.now();
    const badge = $('#badge');
    try {
      const n = Store.user() ? (await Store.myBookings()).filter(b => b.status === 'pendiente').length : 0;
      badge.textContent = n; badge.hidden = !n;
    } catch (e) { badge.hidden = true; }
  }

  $('#back').onclick = () => { if (history.length > 1) history.back(); else location.hash = '#/'; };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#lightbox').hidden = true; });
  window.addEventListener('hashchange', router);

  document.title = APP;
  $('#splash-name').textContent = APP;
  router();
  setTimeout(() => {
    const s = $('#splash'); s.classList.add('hide');
    setTimeout(() => s.remove(), 600);
  }, 1800);
})();
