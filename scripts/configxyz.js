/**
 * Controlador del panel de administración oculto (/configxyz).
 * Autenticación y almacenamiento en Netlify Functions + Netlify Blobs.
 */

(function () {
  'use strict';

  const THEME_KEY = 'yoel-portfolio-theme-v2';
  const STORAGE_KEY = window.PORTFOLIO_STORAGE_KEY || 'yoel-portfolio-data-v1';

  const authGate = document.getElementById('auth-gate');
  const authLoading = document.getElementById('auth-loading');
  const authError = document.getElementById('auth-error');
  const loginForm = document.getElementById('login-form');
  const loginUsername = document.getElementById('login-username');
  const loginPassword = document.getElementById('login-password');
  const loginSubmitBtn = document.getElementById('login-submit-btn');
  const togglePasswordBtn = document.getElementById('toggle-password-btn');
  const localModeBox = document.getElementById('local-mode-box');
  const enterLocalModeBtn = document.getElementById('enter-local-mode-btn');

  const adminApp = document.getElementById('admin-app');
  const adminPanel = document.getElementById('admin-panel');
  const modeBanner = document.getElementById('mode-banner');
  const statusPill = document.getElementById('status-pill');
  const savePublishBtn = document.getElementById('save-publish-btn');
  const backupMenuBtn = document.getElementById('backup-menu-btn');
  const backupDropdown = document.getElementById('backup-dropdown');
  const exportJsonBtn = document.getElementById('export-json-btn');
  const importJsonBtn = document.getElementById('import-json-btn');
  const downloadJsBtn = document.getElementById('download-js-btn');
  const resetDefaultsBtn = document.getElementById('reset-defaults-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const jsonImportInput = document.getElementById('json-import-input');
  const toastEl = document.getElementById('admin-toast');

  const reauthModal = document.getElementById('reauth-modal');
  const reauthForm = document.getElementById('reauth-form');
  const reauthUsername = document.getElementById('reauth-username');
  const reauthPassword = document.getElementById('reauth-password');
  const reauthError = document.getElementById('reauth-error');
  const reauthSubmitBtn = document.getElementById('reauth-submit-btn');
  const reauthCancelBtn = document.getElementById('reauth-cancel-btn');

  let state = window.mergePortfolioData(null);
  let activeTab = 'profile';
  let selectedProjectIndex = 0;
  let isDirty = false;
  let isSaving = false;
  let isLocalDraftMode = false;
  let currentUsername = '';
  let lastUpdatedAt = null;
  let toastTimer = null;
  let pendingRetryCallback = null;

  // Helpers
  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url, allowDataImage = false) {
    const trimmed = String(url ?? '').trim();
    if (!trimmed) return '';
    if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
      return trimmed;
    }
    if (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|\.\/)/i.test(trimmed)) {
      return trimmed;
    }
    if (
      allowDataImage &&
      !trimmed.includes('..') &&
      !trimmed.startsWith('//') &&
      !/^[a-z][a-z0-9+.-]*:/i.test(trimmed) &&
      /^[^\s\\<>][^<>\\]*\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(trimmed)
    ) {
      return trimmed;
    }
    return '';
  }

  function resolvePreviewUrl(rawUrl) {
    const safe = sanitizeUrl(rawUrl, true);
    if (!safe) return '';
    if (/^(https?:\/\/|data:|\/|\.\.\/)/i.test(safe)) {
      return safe;
    }
    if (safe.startsWith('./')) {
      return `../${safe.slice(2)}`;
    }
    return `../${safe}`;
  }

  function slugify(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
  }

  function parseCsvList(value) {
    return String(value || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function isLocalHost() {
    const host = window.location.hostname;
    return (
      window.location.protocol === 'file:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1'
    );
  }

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }

  function formatTimestamp(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('es-MX', {
        dateStyle: 'short',
        timeStyle: 'short'
      });
    } catch {
      return iso;
    }
  }

  function setStatus(mode, text) {
    if (!statusPill) return;
    statusPill.dataset.state = mode;
    statusPill.textContent = text;
  }

  function setDirty(dirty) {
    isDirty = Boolean(dirty);
    if (isSaving) return;
    if (isDirty) {
      setStatus('dirty', 'Cambios sin guardar');
    } else if (isLocalDraftMode) {
      setStatus('saved', 'Borrador local al día');
    } else if (lastUpdatedAt) {
      setStatus('saved', `Publicado · ${formatTimestamp(lastUpdatedAt)}`);
    } else {
      setStatus('saved', 'Al día (defaults)');
    }
  }

  function showAuthError(message) {
    if (!authError) return;
    if (!message) {
      authError.hidden = true;
      authError.textContent = '';
      return;
    }
    authError.textContent = message;
    authError.hidden = false;
  }

  function moveItem(arr, fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= arr.length || fromIdx === toIdx) return;
    const [item] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, item);
  }

  // Theme sync (shared with main site)
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', saved);
    }
    const toggle = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(THEME_KEY, next);
    };
    document.getElementById('auth-theme-toggle')?.addEventListener('click', toggle);
    document.getElementById('admin-theme-toggle')?.addEventListener('click', toggle);
  }

  // Re-auth modal when session expires (preserves unsaved in-memory edits)
  function openReauthModal(retryFn) {
    pendingRetryCallback = retryFn || null;
    if (reauthError) {
      reauthError.hidden = true;
      reauthError.textContent = '';
    }
    if (reauthUsername) reauthUsername.value = currentUsername || '';
    if (reauthPassword) reauthPassword.value = '';
    if (reauthModal) {
      reauthModal.hidden = false;
      requestAnimationFrame(() => reauthModal.classList.add('is-open'));
      (currentUsername ? reauthPassword : reauthUsername)?.focus();
    }
  }

  function closeReauthModal() {
    if (!reauthModal) return;
    reauthModal.classList.remove('is-open');
    setTimeout(() => {
      reauthModal.hidden = true;
    }, 180);
  }

  // Client-side Canvas WebP Compression
  function loadImageElement(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('No se pudo leer el archivo de imagen.'));
      };
      img.src = objectUrl;
    });
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), mime, quality);
    });
  }

  async function compressImageForUpload(file, options = {}) {
    const maxWidth = options.maxWidth || 1400;
    const quality = typeof options.quality === 'number' ? options.quality : 0.84;
    const preserveAlpha = Boolean(options.preserveAlpha);

    if (file.type === 'image/gif') {
      return file;
    }

    const img = await loadImageElement(file);
    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    if (!preserveAlpha) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    let ext = 'webp';

    if (!blob || blob.type !== 'image/webp') {
      const fallbackMime = preserveAlpha ? 'image/png' : 'image/jpeg';
      blob = await canvasToBlob(canvas, fallbackMime, quality);
      ext = preserveAlpha ? 'png' : 'jpg';
    }

    if (!blob) return file;

    const baseName = String(file.name || 'imagen').replace(/\.[^.]+$/, '');
    return new File([blob], `${slugify(baseName)}.${ext}`, { type: blob.type });
  }

  async function uploadMediaFile(file, folder) {
    if (isLocalDraftMode) {
      throw new Error('En modo borrador local no está activo /api/media. Usa Netlify Dev o pega una URL / ruta relativa.');
    }

    const allowed = new Set(['image/webp', 'image/png', 'image/jpeg', 'image/gif']);
    if (!allowed.has(file.type)) {
      throw new Error('Formato no permitido. Usa WebP, PNG, JPG o GIF (SVG no permitido).');
    }

    const compressOpts =
      folder === 'brand'
        ? { maxWidth: 256, quality: 0.9, preserveAlpha: true }
        : folder === 'profile'
          ? { maxWidth: 1000, quality: 0.85, preserveAlpha: false }
          : folder === 'recognitions'
            ? { maxWidth: 1600, quality: 0.88, preserveAlpha: false }
            : { maxWidth: 1400, quality: 0.84, preserveAlpha: false };

    const processed = await compressImageForUpload(file, compressOpts);
    if (processed.size > 4 * 1024 * 1024) {
      throw new Error('Incluso comprimida, la imagen supera los 4 MB.');
    }

    const formData = new FormData();
    formData.append('folder', folder);
    formData.append('file', processed);

    const res = await fetch('/api/media', {
      method: 'POST',
      headers: { 'X-Requested-With': 'fetch' },
      body: formData
    });

    if (res.status === 401) {
      throw Object.assign(new Error('Sesión expirada.'), { status: 401 });
    }

    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload.error || 'Error al subir la imagen.');
    }

    return payload.url;
  }

  // Cloud / Local Data Persistence
  async function loadInitialPortfolioData() {
    if (isLocalDraftMode) {
      state = window.loadPortfolioData();
      lastUpdatedAt = null;
      if (modeBanner) {
        modeBanner.hidden = false;
        modeBanner.textContent =
          'Modo borrador local: los cambios se guardan solo en este navegador (localStorage). Para publicar en vivo con subida real de imágenes, despliega en Netlify o ejecuta netlify dev.';
      }
      setDirty(false);
      return;
    }

    if (modeBanner) {
      modeBanner.hidden = true;
      modeBanner.textContent = '';
    }

    try {
      const res = await fetch('/api/portfolio', { cache: 'no-store' });
      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload.exists && payload.data) {
        state = window.mergePortfolioData(payload.data);
        lastUpdatedAt = payload.updatedAt || null;
      } else {
        state = window.mergePortfolioData(null);
        lastUpdatedAt = null;
      }
    } catch {
      state = window.mergePortfolioData(null);
      lastUpdatedAt = null;
      showToast('No se pudo leer /api/portfolio; se cargaron los datos por defecto.');
    }
    setDirty(false);
  }

  async function saveAndPublish() {
    if (isSaving) return;
    isSaving = true;
    savePublishBtn.disabled = true;
    setStatus('saving', 'Guardando...');

    try {
      if (isLocalDraftMode) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        isSaving = false;
        savePublishBtn.disabled = false;
        setDirty(false);
        showToast('Borrador guardado en localStorage.');
        return;
      }

      const res = await fetch('/api/portfolio', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch'
        },
        body: JSON.stringify(state)
      });

      if (res.status === 401) {
        isSaving = false;
        savePublishBtn.disabled = false;
        setDirty(true);
        openReauthModal(() => saveAndPublish());
        return;
      }

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || 'No se pudo publicar el portafolio.');
      }

      lastUpdatedAt = payload.updatedAt || new Date().toISOString();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignora errores de cuota local
      }
      isSaving = false;
      savePublishBtn.disabled = false;
      setDirty(false);
      showToast('Cambios guardados y publicados en vivo.');
    } catch (err) {
      isSaving = false;
      savePublishBtn.disabled = false;
      setDirty(true);
      showToast(err.message || 'Error al guardar.');
    }
  }

  async function resetToDefaults() {
    const ok = window.confirm(
      '¿Seguro que deseas restaurar todo el portafolio a los valores por defecto de scripts/portfolio-data.js?'
    );
    if (!ok) return;

    try {
      if (isLocalDraftMode) {
        localStorage.removeItem(STORAGE_KEY);
        state = window.mergePortfolioData(null);
        selectedProjectIndex = 0;
        setDirty(false);
        renderActiveTab();
        showToast('Borrador local restaurado a valores por defecto.');
        return;
      }

      const res = await fetch('/api/portfolio', {
        method: 'DELETE',
        headers: { 'X-Requested-With': 'fetch' }
      });

      if (res.status === 401) {
        openReauthModal(() => resetToDefaults());
        return;
      }

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || 'No se pudo restaurar el portafolio.');
      }

      localStorage.removeItem(STORAGE_KEY);
      state = window.mergePortfolioData(null);
      lastUpdatedAt = null;
      selectedProjectIndex = 0;
      setDirty(false);
      renderActiveTab();
      showToast('Portafolio restaurado a los valores por defecto.');
    } catch (err) {
      showToast(err.message || 'Error al restaurar.');
    }
  }

  function downloadBlobFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function buildPortfolioDataJsFile() {
    const formatted = JSON.stringify(state, null, 2);
    return `/**
 * Fuente única de datos para el portafolio de ${state.profile?.fullName || 'Yoel Hernández de Jesús'}.
 * Exportado desde el panel de configuración el ${new Date().toISOString()}.
 */

window.PORTFOLIO_STORAGE_KEY = '${STORAGE_KEY}';

window.PORTFOLIO_DEFAULT_DATA = ${formatted};

window.clonePortfolioData = function clonePortfolioData(obj) {
  return JSON.parse(JSON.stringify(obj));
};

window.normalizeProjectCarousel = function normalizeProjectCarousel(project) {
  const safeProject = project && typeof project === 'object' ? project : {};
  const rawImages = Array.isArray(safeProject.carouselImages) ? safeProject.carouselImages : [];
  const normalizedImages = rawImages
    .map((item) => {
      if (typeof item === 'string') {
        const url = item.trim();
        return url ? { url, caption: '' } : null;
      }
      if (!item || typeof item !== 'object') return null;
      const url = String(item.url ?? '').trim();
      if (!url) return null;
      return {
        url,
        caption: String(item.caption ?? '').trim()
      };
    })
    .filter(Boolean);

  return {
    ...safeProject,
    carouselEnabled: Boolean(safeProject.carouselEnabled),
    carouselImages: normalizedImages
  };
};

window.normalizeRecognitions = function normalizeRecognitions(raw, defaults) {
  const base = defaults && typeof defaults === 'object' ? defaults : {
    enabled: false,
    sectionTitle: 'Reconocimientos, Becas y Cartas',
    items: []
  };

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return window.clonePortfolioData(base);
  }

  const allowedModes = ['auto', 'embed', 'external'];
  const rawItems = Array.isArray(raw.items) ? raw.items : base.items;
  const normalizedItems = rawItems
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({
      id: String(item.id || \`reconocimiento-\${idx + 1}\`).trim(),
      enabled: Boolean(item.enabled),
      kind: String(item.kind ?? '').trim() || 'Reconocimiento',
      year: String(item.year ?? '').trim(),
      title: String(item.title ?? '').trim(),
      issuer: String(item.issuer ?? '').trim(),
      description: String(item.description ?? '').trim(),
      documentUrl: String(item.documentUrl ?? '').trim(),
      previewImage: String(item.previewImage ?? '').trim(),
      displayMode: allowedModes.includes(item.displayMode) ? item.displayMode : 'auto'
    }));

  return {
    enabled: Boolean(raw.enabled),
    sectionTitle: String(raw.sectionTitle ?? '').trim() || base.sectionTitle || 'Reconocimientos, Becas y Cartas',
    items: normalizedItems
  };
};

window.mergePortfolioData = function mergePortfolioData(saved) {
  const defaults = window.clonePortfolioData(window.PORTFOLIO_DEFAULT_DATA);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    defaults.projects = defaults.projects.map(window.normalizeProjectCarousel);
    defaults.recognitions = window.normalizeRecognitions(null, defaults.recognitions);
    return defaults;
  }

  const projectsSource = Array.isArray(saved.projects) ? saved.projects : defaults.projects;

  return {
    profile: {
      ...defaults.profile,
      ...(saved.profile && typeof saved.profile === 'object' ? saved.profile : {}),
      yamlConfig: {
        ...defaults.profile.yamlConfig,
        ...((saved.profile && saved.profile.yamlConfig && typeof saved.profile.yamlConfig === 'object')
          ? saved.profile.yamlConfig
          : {})
      }
    },
    projects: projectsSource.map(window.normalizeProjectCarousel),
    skills: {
      groups:
        saved.skills && Array.isArray(saved.skills.groups)
          ? saved.skills.groups
          : defaults.skills.groups,
      softSkills:
        saved.skills && Array.isArray(saved.skills.softSkills)
          ? saved.skills.softSkills
          : defaults.skills.softSkills
    },
    experience: Array.isArray(saved.experience) ? saved.experience : defaults.experience,
    education: Array.isArray(saved.education) ? saved.education : defaults.education,
    languages: Array.isArray(saved.languages) ? saved.languages : defaults.languages,
    courses: Array.isArray(saved.courses) ? saved.courses : defaults.courses,
    recognitions: window.normalizeRecognitions(saved.recognitions, defaults.recognitions)
  };
};

window.loadPortfolioData = function loadPortfolioData() {
  try {
    const raw = localStorage.getItem(window.PORTFOLIO_STORAGE_KEY);
    if (!raw) return window.mergePortfolioData(null);
    const saved = JSON.parse(raw);
    return window.mergePortfolioData(saved);
  } catch {
    return window.mergePortfolioData(null);
  }
};
`;
  }

  // Auth Bootstrap & Handlers
  function enterAdminApp() {
    if (authGate) authGate.hidden = true;
    if (adminApp) adminApp.hidden = false;
    loadInitialPortfolioData().then(() => {
      renderActiveTab();
    });
  }

  function showAuthGate(showLocalOption = false) {
    if (adminApp) adminApp.hidden = true;
    if (authGate) authGate.hidden = false;
    if (authLoading) authLoading.hidden = true;
    if (loginForm) loginForm.hidden = false;
    if (localModeBox) localModeBox.hidden = !showLocalOption;
  }

  async function bootstrapAuth() {
    if (window.location.protocol === 'file:') {
      showAuthGate(true);
      showAuthError('Archivo abierto vía file://. Para autenticación real usa Netlify o netlify dev.');
      return;
    }

    try {
      const res = await fetch('/api/auth', { cache: 'no-store' });
      if (res.status === 404) {
        showAuthGate(isLocalHost());
        if (!isLocalHost()) {
          showAuthError('No se encontró el endpoint /api/auth. Verifica netlify.toml y el despliegue.');
        }
        return;
      }

      const payload = await res.json().catch(() => ({}));
      if (res.ok && payload.authenticated) {
        isLocalDraftMode = false;
        currentUsername = payload.username || '';
        enterAdminApp();
        return;
      }

      showAuthGate(false);
      if (res.ok && payload.configured === false) {
        showAuthError(
          'Variables de entorno faltantes en Netlify: configura ADMIN_USER, ADMIN_PASSWORD y AUTH_SECRET.'
        );
      }
    } catch {
      showAuthGate(isLocalHost());
      if (!isLocalHost()) {
        showAuthError('No se pudo contactar con el servidor de autenticación.');
      }
    }
  }

  // Rendering helpers for tabs
  function renderProfileTab() {
    const p = state.profile;
    const y = p.yamlConfig || (p.yamlConfig = {});
    const photoPreview = resolvePreviewUrl(p.photoUrl);
    const brandPreview = resolvePreviewUrl(p.brandIcon);

    adminPanel.innerHTML = `
      <div class="panel-section-head">
        <div>
          <h2 class="panel-title">Perfil &amp; Hero</h2>
          <p class="panel-subtitle">Edita tu presentación, foto de perfil, icono de marca, YAML técnico y datos de contacto.</p>
        </div>
      </div>

      <section class="editor-card">
        <div class="editor-card-head"><h3>Identidad y Hero</h3></div>
        <div class="form-grid">
          <div class="field-group">
            <label class="field-label" for="pf-brandText">Texto de marca (antes de .dev)</label>
            <input id="pf-brandText" class="field-input" type="text" value="${escapeHtml(p.brandText)}" data-profile="brandText" />
          </div>
          <div class="field-group">
            <label class="field-label" for="pf-brandMark">Iniciales de respaldo (brandMark)</label>
            <input id="pf-brandMark" class="field-input" type="text" value="${escapeHtml(p.brandMark)}" data-profile="brandMark" />
          </div>
          <div class="field-group">
            <label class="field-label" for="pf-name">Nombre (línea 1 del Hero)</label>
            <input id="pf-name" class="field-input" type="text" value="${escapeHtml(p.name)}" data-profile="name" />
          </div>
          <div class="field-group">
            <label class="field-label" for="pf-nameSecondLine">Apellidos (línea 2 del Hero)</label>
            <input id="pf-nameSecondLine" class="field-input" type="text" value="${escapeHtml(p.nameSecondLine)}" data-profile="nameSecondLine" />
          </div>
          <div class="field-group">
            <label class="field-label" for="pf-fullName">Nombre completo</label>
            <input id="pf-fullName" class="field-input" type="text" value="${escapeHtml(p.fullName)}" data-profile="fullName" />
          </div>
          <div class="field-group">
            <label class="field-label" for="pf-role">Rol profesional</label>
            <input id="pf-role" class="field-input" type="text" value="${escapeHtml(p.role)}" data-profile="role" />
          </div>
          <div class="field-group span-2">
            <label class="field-label" for="pf-availability">Etiqueta de disponibilidad</label>
            <input id="pf-availability" class="field-input" type="text" value="${escapeHtml(p.availability)}" data-profile="availability" />
          </div>
          <div class="field-group span-2">
            <label class="field-label" for="pf-heroLeadHtml">Descripción del Hero (admite etiquetas &lt;strong&gt;)</label>
            <textarea id="pf-heroLeadHtml" class="field-textarea" rows="3" data-profile="heroLeadHtml">${escapeHtml(p.heroLeadHtml)}</textarea>
          </div>
        </div>
      </section>

      <section class="editor-card">
        <div class="editor-card-head"><h3>Fotografía de perfil e icono de marca</h3></div>

        <div class="field-group">
          <span class="field-label">Fotografía de perfil</span>
          <div class="media-field-row">
            <div class="media-thumb-box" id="pf-photo-preview">
              ${photoPreview ? `<img src="${escapeHtml(photoPreview)}" alt="Vista previa de retrato" />` : 'Sin foto'}
            </div>
            <div class="media-controls">
              <input class="field-input" type="text" placeholder="URL (https://...) o /api/media?key=..." value="${escapeHtml(p.photoUrl)}" data-profile="photoUrl" id="pf-photoUrl" />
              <div class="upload-inline-actions">
                <label class="btn btn-secondary btn-sm">
                  Subir foto (WebP)
                  <input type="file" accept="image/webp,image/png,image/jpeg,image/gif" id="upload-profile-photo" hidden />
                </label>
                <button type="button" class="mini-btn is-danger" id="clear-profile-photo">Quitar foto</button>
              </div>
              <div class="form-grid">
                <div class="field-group">
                  <label class="field-label" for="pf-photoCaption">Pie de foto</label>
                  <input id="pf-photoCaption" class="field-input" type="text" value="${escapeHtml(p.photoCaption)}" data-profile="photoCaption" />
                </div>
                <div class="field-group">
                  <label class="field-label" for="pf-photoPosition">Encuadre</label>
                  <select id="pf-photoPosition" class="field-select" data-profile="photoPosition">
                    <option value="center top" ${p.photoPosition === 'center top' ? 'selected' : ''}>Arriba (center top)</option>
                    <option value="center center" ${p.photoPosition === 'center center' ? 'selected' : ''}>Centro (center center)</option>
                    <option value="center bottom" ${p.photoPosition === 'center bottom' ? 'selected' : ''}>Abajo (center bottom)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="field-group">
          <span class="field-label">Icono de marca (brandIcon)</span>
          <div class="media-field-row">
            <div class="media-thumb-box is-contain" id="pf-brand-preview">
              ${brandPreview ? `<img src="${escapeHtml(brandPreview)}" alt="Vista previa de icono" />` : 'Sin icono'}
            </div>
            <div class="media-controls">
              <input class="field-input" type="text" placeholder="img/brand-icon.png o /api/media?key=..." value="${escapeHtml(p.brandIcon)}" data-profile="brandIcon" id="pf-brandIcon" />
              <div class="upload-inline-actions">
                <label class="btn btn-secondary btn-sm">
                  Subir icono (transparente)
                  <input type="file" accept="image/webp,image/png,image/jpeg,image/gif" id="upload-brand-icon" hidden />
                </label>
                <button type="button" class="mini-btn" id="reset-brand-icon">Usar img/brand-icon.png</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="editor-card">
        <div class="editor-card-head">
          <h3>Sobre mí (párrafos)</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="add-about-btn">+ Agregar párrafo</button>
        </div>
        <div class="subitem-list" id="about-list">
          ${(p.aboutParagraphs || [])
            .map(
              (text, idx) => `
              <div class="subitem-row">
                <textarea class="field-textarea" rows="3" data-about-idx="${idx}">${escapeHtml(text)}</textarea>
                <div class="card-actions-inline">
                  <button type="button" class="mini-btn" data-about-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="mini-btn" data-about-move="${idx}:1" ${idx === p.aboutParagraphs.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="mini-btn is-danger" data-about-del="${idx}">Eliminar</button>
                </div>
              </div>
            `
            )
            .join('') || '<div class="empty-state">Sin párrafos aún.</div>'}
        </div>
      </section>

      <section class="editor-card">
        <div class="editor-card-head">
          <h3>Tarjetas destacadas (Highlights)</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="add-highlight-btn">+ Agregar tarjeta</button>
        </div>
        <div class="subitem-list">
          ${(p.highlights || [])
            .map(
              (hl, idx) => `
              <div class="subitem-row">
                <div class="form-grid">
                  <div class="field-group">
                    <label class="field-label">Índice / Icono</label>
                    <input class="field-input" type="text" value="${escapeHtml(hl.icon)}" data-hl-idx="${idx}" data-hl-field="icon" />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Título</label>
                    <input class="field-input" type="text" value="${escapeHtml(hl.title)}" data-hl-idx="${idx}" data-hl-field="title" />
                  </div>
                  <div class="field-group span-2">
                    <label class="field-label">Descripción</label>
                    <textarea class="field-textarea" rows="2" data-hl-idx="${idx}" data-hl-field="description">${escapeHtml(hl.description)}</textarea>
                  </div>
                </div>
                <div class="card-actions-inline">
                  <button type="button" class="mini-btn" data-hl-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="mini-btn" data-hl-move="${idx}:1" ${idx === p.highlights.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="mini-btn is-danger" data-hl-del="${idx}">Eliminar</button>
                </div>
              </div>
            `
            )
            .join('') || '<div class="empty-state">Sin tarjetas destacadas.</div>'}
        </div>
      </section>

      <section class="editor-card">
        <div class="editor-card-head"><h3>Configuración YAML técnica (tarjeta del Hero)</h3></div>
        <div class="form-grid">
          <div class="field-group">
            <label class="field-label">Backend (separado por comas)</label>
            <input class="field-input" type="text" value="${escapeHtml((y.backend || []).join(', '))}" data-yaml-list="backend" />
          </div>
          <div class="field-group">
            <label class="field-label">Frontend (separado por comas)</label>
            <input class="field-input" type="text" value="${escapeHtml((y.frontend || []).join(', '))}" data-yaml-list="frontend" />
          </div>
          <div class="field-group">
            <label class="field-label">Datos y Cloud (separado por comas)</label>
            <input class="field-input" type="text" value="${escapeHtml((y.dataCloud || []).join(', '))}" data-yaml-list="dataCloud" />
          </div>
          <div class="field-group">
            <label class="field-label">IA y Automatización (separado por comas)</label>
            <input class="field-input" type="text" value="${escapeHtml((y.automationAi || []).join(', '))}" data-yaml-list="automationAi" />
          </div>
          <div class="field-group">
            <label class="field-label">Deploy principal</label>
            <input class="field-input" type="text" value="${escapeHtml(y.deployPrimary)}" data-yaml-str="deployPrimary" />
          </div>
          <div class="field-group">
            <label class="field-label">Deploy Yoyo Hub</label>
            <input class="field-input" type="text" value="${escapeHtml(y.deployYoyoHub)}" data-yaml-str="deployYoyoHub" />
          </div>
        </div>
      </section>

      <section class="editor-card">
        <div class="editor-card-head"><h3>Contacto y Enlaces</h3></div>
        <div class="form-grid">
          <div class="field-group">
            <label class="field-label">Ubicación</label>
            <input class="field-input" type="text" value="${escapeHtml(p.location)}" data-profile="location" />
          </div>
          <div class="field-group">
            <label class="field-label">Nivel de inglés</label>
            <input class="field-input" type="text" value="${escapeHtml(p.englishLevel)}" data-profile="englishLevel" />
          </div>
          <div class="field-group">
            <label class="field-label">Correo electrónico</label>
            <input class="field-input" type="email" value="${escapeHtml(p.email)}" data-profile="email" />
          </div>
          <div class="field-group">
            <label class="field-label">Teléfono / WhatsApp</label>
            <input class="field-input" type="text" value="${escapeHtml(p.phone)}" data-profile="phone" />
          </div>
          <div class="field-group">
            <label class="field-label">LinkedIn URL</label>
            <input class="field-input" type="url" value="${escapeHtml(p.linkedin)}" data-profile="linkedin" />
          </div>
          <div class="field-group">
            <label class="field-label">GitHub URL</label>
            <input class="field-input" type="url" value="${escapeHtml(p.github)}" data-profile="github" />
          </div>
          <div class="field-group span-2">
            <label class="checkbox-row">
              <input type="checkbox" ${p.relocation ? 'checked' : ''} data-profile-bool="relocation" />
              <span>Dispuesto a reubicación</span>
            </label>
          </div>
          <div class="field-group span-2">
            <label class="field-label">Título de la sección Contacto</label>
            <input class="field-input" type="text" value="${escapeHtml(p.contactHeadline)}" data-profile="contactHeadline" />
          </div>
          <div class="field-group span-2">
            <label class="field-label">Descripción de la sección Contacto</label>
            <textarea class="field-textarea" rows="2" data-profile="contactDescription">${escapeHtml(p.contactDescription)}</textarea>
          </div>
        </div>
      </section>
    `;

    // Bind profile inputs without full re-render
    adminPanel.querySelectorAll('[data-profile]').forEach((el) => {
      el.addEventListener('input', () => {
        const key = el.getAttribute('data-profile');
        state.profile[key] = el.value;
        setDirty(true);
        if (key === 'photoUrl') {
          const box = document.getElementById('pf-photo-preview');
          const preview = resolvePreviewUrl(el.value);
          if (box) box.innerHTML = preview ? `<img src="${escapeHtml(preview)}" alt="Vista previa" />` : 'Sin foto';
        }
        if (key === 'brandIcon') {
          const box = document.getElementById('pf-brand-preview');
          const preview = resolvePreviewUrl(el.value);
          if (box) box.innerHTML = preview ? `<img src="${escapeHtml(preview)}" alt="Vista previa" />` : 'Sin icono';
        }
      });
    });

    adminPanel.querySelectorAll('[data-profile-bool]').forEach((el) => {
      el.addEventListener('change', () => {
        state.profile[el.getAttribute('data-profile-bool')] = el.checked;
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-yaml-list]').forEach((el) => {
      el.addEventListener('input', () => {
        state.profile.yamlConfig[el.getAttribute('data-yaml-list')] = parseCsvList(el.value);
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-yaml-str]').forEach((el) => {
      el.addEventListener('input', () => {
        state.profile.yamlConfig[el.getAttribute('data-yaml-str')] = el.value;
        setDirty(true);
      });
    });

    // Uploads
    document.getElementById('upload-profile-photo')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        showToast('Comprimiendo y subiendo fotografía...');
        const url = await uploadMediaFile(file, 'profile');
        state.profile.photoUrl = url;
        setDirty(true);
        renderProfileTab();
        showToast('Fotografía subida. Recuerda "Guardar y publicar".');
      } catch (err) {
        if (err.status === 401) openReauthModal();
        showToast(err.message || 'Error al subir fotografía.');
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('clear-profile-photo')?.addEventListener('click', () => {
      state.profile.photoUrl = '';
      setDirty(true);
      renderProfileTab();
    });

    document.getElementById('upload-brand-icon')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        showToast('Optimizando y subiendo icono...');
        const url = await uploadMediaFile(file, 'brand');
        state.profile.brandIcon = url;
        setDirty(true);
        renderProfileTab();
        showToast('Icono subido. Recuerda "Guardar y publicar".');
      } catch (err) {
        if (err.status === 401) openReauthModal();
        showToast(err.message || 'Error al subir icono.');
      } finally {
        e.target.value = '';
      }
    });

    document.getElementById('reset-brand-icon')?.addEventListener('click', () => {
      state.profile.brandIcon = 'img/brand-icon.png';
      setDirty(true);
      renderProfileTab();
    });

    // About paragraphs
    document.getElementById('add-about-btn')?.addEventListener('click', () => {
      if (!Array.isArray(state.profile.aboutParagraphs)) state.profile.aboutParagraphs = [];
      state.profile.aboutParagraphs.push('');
      setDirty(true);
      renderProfileTab();
    });
    adminPanel.querySelectorAll('[data-about-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        state.profile.aboutParagraphs[Number(el.getAttribute('data-about-idx'))] = el.value;
        setDirty(true);
      });
    });
    adminPanel.querySelectorAll('[data-about-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-about-move').split(':').map(Number);
        moveItem(state.profile.aboutParagraphs, idx, idx + dir);
        setDirty(true);
        renderProfileTab();
      });
    });
    adminPanel.querySelectorAll('[data-about-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.profile.aboutParagraphs.splice(Number(btn.getAttribute('data-about-del')), 1);
        setDirty(true);
        renderProfileTab();
      });
    });

    // Highlights
    document.getElementById('add-highlight-btn')?.addEventListener('click', () => {
      if (!Array.isArray(state.profile.highlights)) state.profile.highlights = [];
      const nextNum = String(state.profile.highlights.length + 1).padStart(2, '0');
      state.profile.highlights.push({ icon: nextNum, title: 'Nuevo destacado', description: '' });
      setDirty(true);
      renderProfileTab();
    });
    adminPanel.querySelectorAll('[data-hl-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-hl-idx'));
        const field = el.getAttribute('data-hl-field');
        state.profile.highlights[idx][field] = el.value;
        setDirty(true);
      });
    });
    adminPanel.querySelectorAll('[data-hl-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-hl-move').split(':').map(Number);
        moveItem(state.profile.highlights, idx, idx + dir);
        setDirty(true);
        renderProfileTab();
      });
    });
    adminPanel.querySelectorAll('[data-hl-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.profile.highlights.splice(Number(btn.getAttribute('data-hl-del')), 1);
        setDirty(true);
        renderProfileTab();
      });
    });
  }

  function renderProjectsTab() {
    if (!Array.isArray(state.projects)) state.projects = [];
    if (selectedProjectIndex >= state.projects.length) {
      selectedProjectIndex = Math.max(0, state.projects.length - 1);
    }

    const project = state.projects[selectedProjectIndex]
      ? window.normalizeProjectCarousel(state.projects[selectedProjectIndex])
      : null;
    if (project) {
      state.projects[selectedProjectIndex] = project;
    }

    const pickerHtml = state.projects
      .map((proj, idx) => {
        const norm = window.normalizeProjectCarousel(proj);
        const count = norm.carouselImages.length;
        return `
          <button type="button" class="project-picker-item ${idx === selectedProjectIndex ? 'is-active' : ''}" data-pick-proj="${idx}">
            <span class="project-picker-title">${escapeHtml(norm.title || 'Proyecto sin título')}</span>
            <span class="project-picker-meta">
              <span>${escapeHtml(norm.category || 'web')}</span>
              <span class="carousel-pill ${norm.carouselEnabled ? 'is-on' : ''}">${norm.carouselEnabled ? `Carrusel ON (${count})` : 'Carrusel OFF'}</span>
            </span>
          </button>
        `;
      })
      .join('');

    const editorHtml = project
      ? `
        <section class="editor-card">
          <div class="editor-card-head">
            <h3>Editando proyecto #${selectedProjectIndex + 1}</h3>
            <div class="card-actions-inline">
              <button type="button" class="mini-btn" id="proj-up-btn" ${selectedProjectIndex === 0 ? 'disabled' : ''}>↑ Subir</button>
              <button type="button" class="mini-btn" id="proj-down-btn" ${selectedProjectIndex === state.projects.length - 1 ? 'disabled' : ''}>↓ Bajar</button>
              <button type="button" class="mini-btn" id="proj-dup-btn">Duplicar</button>
              <button type="button" class="mini-btn is-danger" id="proj-del-btn">Eliminar</button>
            </div>
          </div>

          <div class="form-grid">
            <div class="field-group">
              <label class="field-label" for="prj-title">Título</label>
              <input id="prj-title" class="field-input" type="text" value="${escapeHtml(project.title)}" data-proj="title" />
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-id">ID único (slug)</label>
              <input id="prj-id" class="field-input" type="text" value="${escapeHtml(project.id)}" data-proj="id" />
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-category">Categoría</label>
              <select id="prj-category" class="field-select" data-proj="category">
                <option value="web" ${project.category === 'web' ? 'selected' : ''}>Full Stack &amp; Web</option>
                <option value="ai-data" ${project.category === 'ai-data' ? 'selected' : ''}>IA &amp; Datos KPI</option>
                <option value="minecraft" ${project.category === 'minecraft' ? 'selected' : ''}>Minecraft &amp; APIs</option>
                <option value="hackathons" ${project.category === 'hackathons' ? 'selected' : ''}>Hackathons</option>
              </select>
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-period">Periodo / Etiqueta temporal</label>
              <input id="prj-period" class="field-input" type="text" value="${escapeHtml(project.period)}" data-proj="period" />
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-deployLabel">Etiqueta de deploy</label>
              <input id="prj-deployLabel" class="field-input" type="text" value="${escapeHtml(project.deployLabel)}" data-proj="deployLabel" />
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-deployType">Estilo de badge</label>
              <select id="prj-deployType" class="field-select" data-proj="deployType">
                <option value="netlify" ${project.deployType === 'netlify' ? 'selected' : ''}>Netlify (estándar)</option>
                <option value="supabase" ${project.deployType === 'supabase' ? 'selected' : ''}>Supabase</option>
                <option value="tebex" ${project.deployType === 'tebex' ? 'selected' : ''}>Tebex API</option>
                <option value="private" ${project.deployType === 'private' ? 'selected' : ''}>Privado</option>
              </select>
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-url">URL en vivo</label>
              <input id="prj-url" class="field-input" type="url" placeholder="https://..." value="${escapeHtml(project.url)}" data-proj="url" />
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-github">URL de GitHub (opcional)</label>
              <input id="prj-github" class="field-input" type="url" placeholder="https://github.com/..." value="${escapeHtml(project.githubProfileUrl)}" data-proj="githubProfileUrl" />
            </div>
            <div class="field-group span-2">
              <label class="field-label" for="prj-deployNote">Nota técnica de despliegue (visible en el modal)</label>
              <textarea id="prj-deployNote" class="field-textarea" rows="2" data-proj="deployNote">${escapeHtml(project.deployNote)}</textarea>
            </div>
            <div class="field-group span-2">
              <label class="field-label" for="prj-summary">Resumen del proyecto</label>
              <textarea id="prj-summary" class="field-textarea" rows="3" data-proj="summary">${escapeHtml(project.summary)}</textarea>
            </div>
            <div class="field-group span-2">
              <label class="field-label" for="prj-highlights">Puntos clave / logros (uno por línea)</label>
              <textarea id="prj-highlights" class="field-textarea" rows="4" data-proj-lines="highlights">${escapeHtml((project.highlights || []).join('\n'))}</textarea>
            </div>
            <div class="field-group span-2">
              <label class="field-label" for="prj-tech">Tecnologías (separadas por comas)</label>
              <input id="prj-tech" class="field-input" type="text" value="${escapeHtml((project.tech || []).join(', '))}" data-proj-csv="tech" />
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-previewStyle">Estilo de vista previa en tarjeta</label>
              <select id="prj-previewStyle" class="field-select" data-proj="previewStyle">
                <option value="browser" ${project.previewStyle === 'browser' ? 'selected' : ''}>Ventana navegador</option>
                <option value="bars" ${project.previewStyle === 'bars' ? 'selected' : ''}>Barras de audio / ML</option>
                <option value="unicode" ${project.previewStyle === 'unicode' ? 'selected' : ''}>Texto Unicode</option>
              </select>
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-previewTitle">Título de vista previa</label>
              <input id="prj-previewTitle" class="field-input" type="text" value="${escapeHtml(project.previewTitle)}" data-proj="previewTitle" />
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-previewBadge">Badge de vista previa</label>
              <input id="prj-previewBadge" class="field-input" type="text" value="${escapeHtml(project.previewBadge)}" data-proj="previewBadge" />
            </div>
            <div class="field-group">
              <label class="field-label" for="prj-previewSubtitle">Subtítulo de vista previa</label>
              <input id="prj-previewSubtitle" class="field-input" type="text" value="${escapeHtml(project.previewSubtitle)}" data-proj="previewSubtitle" />
            </div>
            <div class="field-group span-2">
              <label class="checkbox-row">
                <input type="checkbox" ${project.hasUnicodeDemo ? 'checked' : ''} data-proj-bool="hasUnicodeDemo" />
                <span>Incluir demo interactiva de conversión Unicode (TextosMC)</span>
              </label>
            </div>
          </div>
        </section>

        <section class="editor-card">
          <div class="editor-card-head">
            <h3>Carrusel de resultados (modal "Ver detalles")</h3>
          </div>

          <div class="switch-row">
            <div class="switch-row-text">
              <strong>Habilitar carrusel en este proyecto</strong>
              <span>Solo se muestra en el modal "Ver detalles" cuando está activo y tiene al menos 1 imagen válida.</span>
            </div>
            <label class="switch-control" aria-label="Habilitar carrusel en este proyecto">
              <input type="checkbox" id="carousel-enabled-toggle" ${project.carouselEnabled ? 'checked' : ''} />
              <span class="switch-track"></span>
            </label>
          </div>

          <div class="upload-dropzone" id="carousel-dropzone">
            <p><strong>Arrastra y suelta capturas aquí</strong> o selecciona varias imágenes</p>
            <label class="btn btn-secondary btn-sm">
              Subir imágenes (auto WebP)
              <input type="file" id="carousel-file-input" accept="image/webp,image/png,image/jpeg,image/gif" multiple hidden />
            </label>
            <p class="field-hint">WebP, PNG, JPG o GIF · Se optimizan automáticamente hasta 1400 px y se guardan en Netlify Blobs.</p>
          </div>

          <div class="add-url-bar">
            <input class="field-input" type="text" id="carousel-url-input" placeholder="Agregar por URL (https://...) o ruta (img/...)" />
            <input class="field-input" type="text" id="carousel-cap-input" placeholder="Pie de foto opcional" />
            <button type="button" class="btn btn-secondary btn-sm" id="carousel-add-url-btn">+ Agregar URL</button>
          </div>

          ${project.carouselImages.length > 0
            ? `
              <div class="gallery-editor-grid">
                ${project.carouselImages
                  .map((img, i) => {
                    const preview = resolvePreviewUrl(img.url);
                    return `
                      <div class="gallery-editor-card">
                        <div class="gallery-editor-preview">
                          <span class="gallery-index-badge">${i + 1}</span>
                          ${preview ? `<img src="${escapeHtml(preview)}" alt="${escapeHtml(img.caption || `Imagen ${i + 1}`)}" />` : '<span class="field-hint">URL inválida</span>'}
                        </div>
                        <div class="gallery-editor-body">
                          <input class="field-input" type="text" placeholder="URL de la imagen" value="${escapeHtml(img.url)}" data-slide-url="${i}" />
                          <input class="field-input" type="text" placeholder="Pie de foto (opcional)" value="${escapeHtml(img.caption)}" data-slide-cap="${i}" />
                          <div class="gallery-editor-actions">
                            <div class="card-actions-inline">
                              <button type="button" class="mini-btn" data-slide-move="${i}:-1" ${i === 0 ? 'disabled' : ''}>←</button>
                              <button type="button" class="mini-btn" data-slide-move="${i}:1" ${i === project.carouselImages.length - 1 ? 'disabled' : ''}>→</button>
                            </div>
                            <button type="button" class="mini-btn is-danger" data-slide-del="${i}">Quitar</button>
                          </div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            `
            : '<div class="empty-state">Este proyecto aún no tiene imágenes en su carrusel.</div>'}
        </section>
      `
      : '<div class="empty-state">Agrega tu primer proyecto para comenzar.</div>';

    adminPanel.innerHTML = `
      <div class="panel-section-head">
        <div>
          <h2 class="panel-title">Proyectos y Carruseles</h2>
          <p class="panel-subtitle">Administra cada tarjeta, los enlaces, el texto técnico y las capturas de resultados.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="add-project-btn">+ Nuevo proyecto</button>
      </div>

      <div class="projects-editor-layout">
        <div class="projects-picker">${pickerHtml}</div>
        <div class="admin-main">${editorHtml}</div>
      </div>
    `;

    document.getElementById('add-project-btn')?.addEventListener('click', () => {
      const newProj = {
        id: `proyecto-${Date.now().toString(36)}`,
        title: 'Nuevo proyecto',
        category: 'web',
        period: '2026',
        deployLabel: 'Netlify',
        deployType: 'netlify',
        deployNote: '',
        url: '',
        githubProfileUrl: '',
        summary: '',
        highlights: [],
        tech: [],
        previewStyle: 'browser',
        previewTitle: 'nuevo-proyecto',
        previewBadge: 'En desarrollo',
        previewSubtitle: '',
        hasUnicodeDemo: false,
        carouselEnabled: false,
        carouselImages: []
      };
      state.projects.push(newProj);
      selectedProjectIndex = state.projects.length - 1;
      setDirty(true);
      renderProjectsTab();
    });

    adminPanel.querySelectorAll('[data-pick-proj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedProjectIndex = Number(btn.getAttribute('data-pick-proj'));
        renderProjectsTab();
      });
    });

    if (!project) return;

    document.getElementById('proj-up-btn')?.addEventListener('click', () => {
      moveItem(state.projects, selectedProjectIndex, selectedProjectIndex - 1);
      selectedProjectIndex = Math.max(0, selectedProjectIndex - 1);
      setDirty(true);
      renderProjectsTab();
    });

    document.getElementById('proj-down-btn')?.addEventListener('click', () => {
      moveItem(state.projects, selectedProjectIndex, selectedProjectIndex + 1);
      selectedProjectIndex = Math.min(state.projects.length - 1, selectedProjectIndex + 1);
      setDirty(true);
      renderProjectsTab();
    });

    document.getElementById('proj-dup-btn')?.addEventListener('click', () => {
      const copy = window.clonePortfolioData(project);
      copy.id = `${slugify(copy.id)}-copia-${Date.now().toString(36).slice(-4)}`;
      copy.title = `${copy.title} (copia)`;
      state.projects.splice(selectedProjectIndex + 1, 0, copy);
      selectedProjectIndex += 1;
      setDirty(true);
      renderProjectsTab();
    });

    document.getElementById('proj-del-btn')?.addEventListener('click', () => {
      if (!window.confirm(`¿Eliminar "${project.title}"?`)) return;
      state.projects.splice(selectedProjectIndex, 1);
      selectedProjectIndex = Math.max(0, selectedProjectIndex - 1);
      setDirty(true);
      renderProjectsTab();
    });

    adminPanel.querySelectorAll('[data-proj]').forEach((el) => {
      el.addEventListener('input', () => {
        const key = el.getAttribute('data-proj');
        project[key] = el.value;
        setDirty(true);
        if (key === 'title') {
          const activeTitle = adminPanel.querySelector('.project-picker-item.is-active .project-picker-title');
          if (activeTitle) activeTitle.textContent = el.value || 'Proyecto sin título';
        }
        if (key === 'category') {
          const activeMeta = adminPanel.querySelector('.project-picker-item.is-active .project-picker-meta span:first-child');
          if (activeMeta) activeMeta.textContent = el.value;
        }
      });
    });

    adminPanel.querySelectorAll('[data-proj-lines]').forEach((el) => {
      el.addEventListener('input', () => {
        project[el.getAttribute('data-proj-lines')] = el.value
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-proj-csv]').forEach((el) => {
      el.addEventListener('input', () => {
        project[el.getAttribute('data-proj-csv')] = parseCsvList(el.value);
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-proj-bool]').forEach((el) => {
      el.addEventListener('change', () => {
        project[el.getAttribute('data-proj-bool')] = el.checked;
        setDirty(true);
      });
    });

    // Carousel toggle switch
    document.getElementById('carousel-enabled-toggle')?.addEventListener('change', (e) => {
      project.carouselEnabled = e.target.checked;
      setDirty(true);
      const pill = adminPanel.querySelector('.project-picker-item.is-active .carousel-pill');
      if (pill) {
        pill.classList.toggle('is-on', project.carouselEnabled);
        pill.textContent = project.carouselEnabled
          ? `Carrusel ON (${project.carouselImages.length})`
          : 'Carrusel OFF';
      }
    });

    // Multi-file upload handler (file input & drag-and-drop)
    async function handleCarouselFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith('image/'));
      if (!files.length) return;

      let uploadedCount = 0;
      for (const file of files) {
        try {
          showToast(`Subiendo ${uploadedCount + 1}/${files.length}: ${file.name}...`);
          const url = await uploadMediaFile(file, 'projects');
          project.carouselImages.push({ url, caption: '' });
          uploadedCount++;
        } catch (err) {
          if (err.status === 401) {
            openReauthModal();
            break;
          }
          showToast(err.message || `No se pudo subir ${file.name}`);
        }
      }

      if (uploadedCount > 0) {
        setDirty(true);
        renderProjectsTab();
        showToast(`${uploadedCount} imagen(es) agregadas. Recuerda "Guardar y publicar".`);
      }
    }

    document.getElementById('carousel-file-input')?.addEventListener('change', (e) => {
      handleCarouselFiles(e.target.files).finally(() => {
        e.target.value = '';
      });
    });

    const dropzone = document.getElementById('carousel-dropzone');
    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('is-dragover');
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
        handleCarouselFiles(e.dataTransfer?.files);
      });
    }

    document.getElementById('carousel-add-url-btn')?.addEventListener('click', () => {
      const urlInput = document.getElementById('carousel-url-input');
      const capInput = document.getElementById('carousel-cap-input');
      const rawUrl = String(urlInput?.value || '').trim();
      const safe = sanitizeUrl(rawUrl, true);
      if (!safe) {
        showToast('Ingresa una URL o ruta de imagen válida (https://..., /api/media?key=... o img/...).');
        return;
      }
      project.carouselImages.push({
        url: safe,
        caption: String(capInput?.value || '').trim()
      });
      setDirty(true);
      renderProjectsTab();
    });

    adminPanel.querySelectorAll('[data-slide-url]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-slide-url'));
        project.carouselImages[idx].url = el.value.trim();
        setDirty(true);
      });
    });
    adminPanel.querySelectorAll('[data-slide-cap]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-slide-cap'));
        project.carouselImages[idx].caption = el.value;
        setDirty(true);
      });
    });
    adminPanel.querySelectorAll('[data-slide-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-slide-move').split(':').map(Number);
        moveItem(project.carouselImages, idx, idx + dir);
        setDirty(true);
        renderProjectsTab();
      });
    });
    adminPanel.querySelectorAll('[data-slide-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        project.carouselImages.splice(Number(btn.getAttribute('data-slide-del')), 1);
        setDirty(true);
        renderProjectsTab();
      });
    });
  }

  function renderSkillsTab() {
    const groups = state.skills.groups || (state.skills.groups = []);
    const softSkills = state.skills.softSkills || (state.skills.softSkills = []);

    adminPanel.innerHTML = `
      <div class="panel-section-head">
        <div>
          <h2 class="panel-title">Habilidades</h2>
          <p class="panel-subtitle">Gestiona los grupos técnicos (usados también para filtrado cruzado) y las habilidades blandas.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="add-skill-group-btn">+ Nuevo grupo</button>
      </div>

      ${groups
        .map(
          (g, idx) => `
          <section class="editor-card">
            <div class="editor-card-head">
              <h3>${escapeHtml(g.title || `Grupo ${idx + 1}`)}</h3>
              <div class="card-actions-inline">
                <button type="button" class="mini-btn" data-sg-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="mini-btn" data-sg-move="${idx}:1" ${idx === groups.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="mini-btn is-danger" data-sg-del="${idx}">Eliminar</button>
              </div>
            </div>
            <div class="form-grid">
              <div class="field-group">
                <label class="field-label">Título del grupo</label>
                <input class="field-input" type="text" value="${escapeHtml(g.title)}" data-sg-idx="${idx}" data-sg-field="title" />
              </div>
              <div class="field-group">
                <label class="field-label">Color del indicador</label>
                <select class="field-select" data-sg-idx="${idx}" data-sg-field="color">
                  <option value="emerald" ${g.color === 'emerald' ? 'selected' : ''}>Grafito (emerald)</option>
                  <option value="sky" ${g.color === 'sky' ? 'selected' : ''}>Pizarra (sky)</option>
                  <option value="amber" ${g.color === 'amber' ? 'selected' : ''}>Piedra (amber)</option>
                  <option value="violet" ${g.color === 'violet' ? 'selected' : ''}>Acero (violet)</option>
                </select>
              </div>
              <div class="field-group span-2">
                <label class="field-label">Habilidades (separadas por comas)</label>
                <textarea class="field-textarea" rows="2" data-sg-csv="${idx}">${escapeHtml((g.items || []).join(', '))}</textarea>
              </div>
            </div>
          </section>
        `
        )
        .join('') || '<div class="empty-state">Sin grupos de habilidades.</div>'}

      <section class="editor-card">
        <div class="editor-card-head">
          <h3>Habilidades blandas</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="add-soft-skill-btn">+ Agregar</button>
        </div>
        <div class="subitem-list">
          ${softSkills
            .map(
              (skill, idx) => `
              <div class="subitem-row inline">
                <input class="field-input" type="text" value="${escapeHtml(skill)}" data-soft-idx="${idx}" />
                <div class="card-actions-inline">
                  <button type="button" class="mini-btn" data-soft-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="mini-btn" data-soft-move="${idx}:1" ${idx === softSkills.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="mini-btn is-danger" data-soft-del="${idx}">Eliminar</button>
                </div>
              </div>
            `
            )
            .join('') || '<div class="empty-state">Sin habilidades blandas.</div>'}
        </div>
      </section>
    `;

    document.getElementById('add-skill-group-btn')?.addEventListener('click', () => {
      groups.push({ id: `grupo-${Date.now().toString(36)}`, title: 'Nuevo grupo', color: 'emerald', items: [] });
      setDirty(true);
      renderSkillsTab();
    });

    adminPanel.querySelectorAll('[data-sg-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-sg-idx'));
        const field = el.getAttribute('data-sg-field');
        groups[idx][field] = el.value;
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-sg-csv]').forEach((el) => {
      el.addEventListener('input', () => {
        groups[Number(el.getAttribute('data-sg-csv'))].items = parseCsvList(el.value);
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-sg-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-sg-move').split(':').map(Number);
        moveItem(groups, idx, idx + dir);
        setDirty(true);
        renderSkillsTab();
      });
    });

    adminPanel.querySelectorAll('[data-sg-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        groups.splice(Number(btn.getAttribute('data-sg-del')), 1);
        setDirty(true);
        renderSkillsTab();
      });
    });

    document.getElementById('add-soft-skill-btn')?.addEventListener('click', () => {
      softSkills.push('');
      setDirty(true);
      renderSkillsTab();
    });

    adminPanel.querySelectorAll('[data-soft-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        softSkills[Number(el.getAttribute('data-soft-idx'))] = el.value;
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-soft-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-soft-move').split(':').map(Number);
        moveItem(softSkills, idx, idx + dir);
        setDirty(true);
        renderSkillsTab();
      });
    });

    adminPanel.querySelectorAll('[data-soft-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        softSkills.splice(Number(btn.getAttribute('data-soft-del')), 1);
        setDirty(true);
        renderSkillsTab();
      });
    });
  }

  function renderExperienceTab() {
    const items = state.experience || (state.experience = []);

    adminPanel.innerHTML = `
      <div class="panel-section-head">
        <div>
          <h2 class="panel-title">Experiencia Laboral</h2>
          <p class="panel-subtitle">Edita puestos, empresas, periodos y logros mostrados en la línea de tiempo.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="add-exp-btn">+ Nueva experiencia</button>
      </div>

      ${items
        .map(
          (exp, idx) => `
          <section class="editor-card">
            <div class="editor-card-head">
              <h3>${escapeHtml(exp.role || 'Puesto')} · ${escapeHtml(exp.organization || '')}</h3>
              <div class="card-actions-inline">
                <button type="button" class="mini-btn" data-exp-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="mini-btn" data-exp-move="${idx}:1" ${idx === items.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="mini-btn is-danger" data-exp-del="${idx}">Eliminar</button>
              </div>
            </div>
            <div class="form-grid">
              <div class="field-group">
                <label class="field-label">Puesto / Rol</label>
                <input class="field-input" type="text" value="${escapeHtml(exp.role)}" data-exp-idx="${idx}" data-exp-field="role" />
              </div>
              <div class="field-group">
                <label class="field-label">Empresa / Organización</label>
                <input class="field-input" type="text" value="${escapeHtml(exp.organization)}" data-exp-idx="${idx}" data-exp-field="organization" />
              </div>
              <div class="field-group span-2">
                <label class="field-label">Periodo</label>
                <input class="field-input" type="text" value="${escapeHtml(exp.period)}" data-exp-idx="${idx}" data-exp-field="period" />
              </div>
              <div class="field-group span-2">
                <label class="field-label">Responsabilidades y logros (uno por línea)</label>
                <textarea class="field-textarea" rows="4" data-exp-lines="${idx}">${escapeHtml((exp.bullets || []).join('\n'))}</textarea>
              </div>
            </div>
          </section>
        `
        )
        .join('') || '<div class="empty-state">Sin experiencia registrada.</div>'}
    `;

    document.getElementById('add-exp-btn')?.addEventListener('click', () => {
      items.unshift({
        id: `exp-${Date.now().toString(36)}`,
        role: 'Nuevo puesto',
        organization: '',
        period: '',
        bullets: []
      });
      setDirty(true);
      renderExperienceTab();
    });

    adminPanel.querySelectorAll('[data-exp-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        items[Number(el.getAttribute('data-exp-idx'))][el.getAttribute('data-exp-field')] = el.value;
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-exp-lines]').forEach((el) => {
      el.addEventListener('input', () => {
        items[Number(el.getAttribute('data-exp-lines'))].bullets = el.value
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-exp-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-exp-move').split(':').map(Number);
        moveItem(items, idx, idx + dir);
        setDirty(true);
        renderExperienceTab();
      });
    });

    adminPanel.querySelectorAll('[data-exp-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        items.splice(Number(btn.getAttribute('data-exp-del')), 1);
        setDirty(true);
        renderExperienceTab();
      });
    });
  }

  function renderEducationTab() {
    const eduItems = state.education || (state.education = []);
    const langItems = state.languages || (state.languages = []);

    adminPanel.innerHTML = `
      <div class="panel-section-head">
        <div>
          <h2 class="panel-title">Formación e Idiomas</h2>
          <p class="panel-subtitle">Actualiza tu educación académica y los idiomas dominados.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="add-edu-btn">+ Agregar formación</button>
      </div>

      ${eduItems
        .map(
          (ed, idx) => `
          <section class="editor-card">
            <div class="editor-card-head">
              <h3>${escapeHtml(ed.title || 'Formación')}</h3>
              <div class="card-actions-inline">
                <button type="button" class="mini-btn" data-edu-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="mini-btn" data-edu-move="${idx}:1" ${idx === eduItems.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="mini-btn is-danger" data-edu-del="${idx}">Eliminar</button>
              </div>
            </div>
            <div class="form-grid">
              <div class="field-group">
                <label class="field-label">Título / Programa</label>
                <input class="field-input" type="text" value="${escapeHtml(ed.title)}" data-edu-idx="${idx}" data-edu-field="title" />
              </div>
              <div class="field-group">
                <label class="field-label">Institución</label>
                <input class="field-input" type="text" value="${escapeHtml(ed.institution)}" data-edu-idx="${idx}" data-edu-field="institution" />
              </div>
              <div class="field-group span-2">
                <label class="field-label">Periodo</label>
                <input class="field-input" type="text" value="${escapeHtml(ed.period)}" data-edu-idx="${idx}" data-edu-field="period" />
              </div>
              <div class="field-group span-2">
                <label class="field-label">Descripción</label>
                <textarea class="field-textarea" rows="2" data-edu-idx="${idx}" data-edu-field="description">${escapeHtml(ed.description)}</textarea>
              </div>
            </div>
          </section>
        `
        )
        .join('') || '<div class="empty-state">Sin formación registrada.</div>'}

      <section class="editor-card">
        <div class="editor-card-head">
          <h3>Idiomas</h3>
          <button type="button" class="btn btn-secondary btn-sm" id="add-lang-btn">+ Agregar idioma</button>
        </div>
        <div class="subitem-list">
          ${langItems
            .map(
              (lang, idx) => `
              <div class="subitem-row">
                <div class="form-grid">
                  <div class="field-group">
                    <label class="field-label">Idioma</label>
                    <input class="field-input" type="text" value="${escapeHtml(lang.name)}" data-lang-idx="${idx}" data-lang-field="name" />
                  </div>
                  <div class="field-group">
                    <label class="field-label">Nivel</label>
                    <input class="field-input" type="text" value="${escapeHtml(lang.level)}" data-lang-idx="${idx}" data-lang-field="level" />
                  </div>
                  <div class="field-group span-2">
                    <label class="field-label">Descripción</label>
                    <input class="field-input" type="text" value="${escapeHtml(lang.description)}" data-lang-idx="${idx}" data-lang-field="description" />
                  </div>
                </div>
                <div class="card-actions-inline">
                  <button type="button" class="mini-btn" data-lang-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="mini-btn" data-lang-move="${idx}:1" ${idx === langItems.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="mini-btn is-danger" data-lang-del="${idx}">Eliminar</button>
                </div>
              </div>
            `
            )
            .join('') || '<div class="empty-state">Sin idiomas registrados.</div>'}
        </div>
      </section>
    `;

    document.getElementById('add-edu-btn')?.addEventListener('click', () => {
      eduItems.unshift({
        id: `edu-${Date.now().toString(36)}`,
        period: '',
        title: 'Nueva formación',
        institution: '',
        description: ''
      });
      setDirty(true);
      renderEducationTab();
    });

    adminPanel.querySelectorAll('[data-edu-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        eduItems[Number(el.getAttribute('data-edu-idx'))][el.getAttribute('data-edu-field')] = el.value;
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-edu-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-edu-move').split(':').map(Number);
        moveItem(eduItems, idx, idx + dir);
        setDirty(true);
        renderEducationTab();
      });
    });

    adminPanel.querySelectorAll('[data-edu-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        eduItems.splice(Number(btn.getAttribute('data-edu-del')), 1);
        setDirty(true);
        renderEducationTab();
      });
    });

    document.getElementById('add-lang-btn')?.addEventListener('click', () => {
      langItems.push({ id: `lang-${Date.now().toString(36)}`, name: '', level: '', description: '' });
      setDirty(true);
      renderEducationTab();
    });

    adminPanel.querySelectorAll('[data-lang-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        langItems[Number(el.getAttribute('data-lang-idx'))][el.getAttribute('data-lang-field')] = el.value;
        setDirty(true);
      });
    });

    adminPanel.querySelectorAll('[data-lang-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-lang-move').split(':').map(Number);
        moveItem(langItems, idx, idx + dir);
        setDirty(true);
        renderEducationTab();
      });
    });

    adminPanel.querySelectorAll('[data-lang-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        langItems.splice(Number(btn.getAttribute('data-lang-del')), 1);
        setDirty(true);
        renderEducationTab();
      });
    });
  }

  function renderCoursesTab() {
    const items = state.courses || (state.courses = []);

    adminPanel.innerHTML = `
      <div class="panel-section-head">
        <div>
          <h2 class="panel-title">Cursos y Certificados</h2>
          <p class="panel-subtitle">Sube vistas previas de tus certificados (auto WebP) o enlaza credenciales oficiales.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="add-course-btn">+ Agregar curso</button>
      </div>

      ${items
        .map((c, idx) => {
          const preview = resolvePreviewUrl(c.previewImage);
          return `
            <section class="editor-card">
              <div class="editor-card-head">
                <h3>${escapeHtml(c.title || 'Curso')} · ${escapeHtml(c.year || '')}</h3>
                <div class="card-actions-inline">
                  <button type="button" class="mini-btn" data-crs-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="mini-btn" data-crs-move="${idx}:1" ${idx === items.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="mini-btn is-danger" data-crs-del="${idx}">Eliminar</button>
                </div>
              </div>
              <div class="form-grid">
                <div class="field-group">
                  <label class="field-label">Título del curso</label>
                  <input class="field-input" type="text" value="${escapeHtml(c.title)}" data-crs-idx="${idx}" data-crs-field="title" />
                </div>
                <div class="field-group">
                  <label class="field-label">Proveedor</label>
                  <input class="field-input" type="text" value="${escapeHtml(c.provider)}" data-crs-idx="${idx}" data-crs-field="provider" />
                </div>
                <div class="field-group">
                  <label class="field-label">Año</label>
                  <input class="field-input" type="text" value="${escapeHtml(c.year)}" data-crs-idx="${idx}" data-crs-field="year" />
                </div>
                <div class="field-group">
                  <label class="field-label">Modo de visualización</label>
                  <select class="field-select" data-crs-idx="${idx}" data-crs-field="displayMode">
                    <option value="auto" ${c.displayMode === 'auto' ? 'selected' : ''}>Automático</option>
                    <option value="embed" ${c.displayMode === 'embed' ? 'selected' : ''}>Incrustar iframe</option>
                    <option value="external" ${c.displayMode === 'external' ? 'selected' : ''}>Enlace externo</option>
                  </select>
                </div>
                <div class="field-group span-2">
                  <label class="field-label">URL oficial del certificado</label>
                  <input class="field-input" type="url" placeholder="https://..." value="${escapeHtml(c.certificateUrl)}" data-crs-idx="${idx}" data-crs-field="certificateUrl" />
                </div>
                <div class="field-group span-2">
                  <span class="field-label">Imagen de vista previa</span>
                  <div class="media-field-row">
                    <div class="media-thumb-box" id="crs-prev-${idx}">
                      ${preview ? `<img src="${escapeHtml(preview)}" alt="Vista previa certificado" />` : 'Sin imagen'}
                    </div>
                    <div class="media-controls">
                      <input class="field-input" type="text" placeholder="URL (https://...) o /api/media?key=..." value="${escapeHtml(c.previewImage)}" data-crs-idx="${idx}" data-crs-field="previewImage" />
                      <div class="upload-inline-actions">
                        <label class="btn btn-secondary btn-sm">
                          Subir certificado (WebP)
                          <input type="file" accept="image/webp,image/png,image/jpeg,image/gif" data-crs-upload="${idx}" hidden />
                        </label>
                        <button type="button" class="mini-btn is-danger" data-crs-clear="${idx}">Quitar</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          `;
        })
        .join('') || '<div class="empty-state">Sin cursos registrados.</div>'}
    `;

    document.getElementById('add-course-btn')?.addEventListener('click', () => {
      items.unshift({
        id: `curso-${Date.now().toString(36)}`,
        year: String(new Date().getFullYear()),
        title: 'Nuevo curso',
        provider: '',
        certificateUrl: '',
        previewImage: '',
        displayMode: 'auto'
      });
      setDirty(true);
      renderCoursesTab();
    });

    adminPanel.querySelectorAll('[data-crs-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-crs-idx'));
        const field = el.getAttribute('data-crs-field');
        items[idx][field] = el.value;
        setDirty(true);
        if (field === 'previewImage') {
          const box = document.getElementById(`crs-prev-${idx}`);
          const preview = resolvePreviewUrl(el.value);
          if (box) box.innerHTML = preview ? `<img src="${escapeHtml(preview)}" alt="Vista previa" />` : 'Sin imagen';
        }
      });
    });

    adminPanel.querySelectorAll('[data-crs-upload]').forEach((input) => {
      input.addEventListener('change', async (e) => {
        const idx = Number(input.getAttribute('data-crs-upload'));
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          showToast('Comprimiendo y subiendo certificado...');
          const url = await uploadMediaFile(file, 'certificates');
          items[idx].previewImage = url;
          setDirty(true);
          renderCoursesTab();
          showToast('Certificado subido. Recuerda "Guardar y publicar".');
        } catch (err) {
          if (err.status === 401) openReauthModal();
          showToast(err.message || 'Error al subir certificado.');
        } finally {
          e.target.value = '';
        }
      });
    });

    adminPanel.querySelectorAll('[data-crs-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        items[Number(btn.getAttribute('data-crs-clear'))].previewImage = '';
        setDirty(true);
        renderCoursesTab();
      });
    });

    adminPanel.querySelectorAll('[data-crs-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-crs-move').split(':').map(Number);
        moveItem(items, idx, idx + dir);
        setDirty(true);
        renderCoursesTab();
      });
    });

    adminPanel.querySelectorAll('[data-crs-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        items.splice(Number(btn.getAttribute('data-crs-del')), 1);
        setDirty(true);
        renderCoursesTab();
      });
    });
  }

  function renderRecognitionsTab() {
    if (!state.recognitions || typeof state.recognitions !== 'object') {
      state.recognitions = {
        enabled: false,
        sectionTitle: 'Reconocimientos, Becas y Cartas',
        items: []
      };
    }
    if (!Array.isArray(state.recognitions.items)) {
      state.recognitions.items = [];
    }

    const rec = state.recognitions;
    const items = rec.items;

    adminPanel.innerHTML = `
      <div class="panel-section-head">
        <div>
          <h2 class="panel-title">Reconocimientos y Becas</h2>
          <p class="panel-subtitle">Activa o desactiva este apartado y cada carta, reconocimiento o beca (ej. Generation México, Beca Santander).</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="add-rec-btn">+ Agregar elemento</button>
      </div>

      <section class="editor-card">
        <div class="switch-row">
          <div class="switch-row-text">
            <strong>Mostrar apartado de Reconocimientos, Becas y Cartas en el portafolio</strong>
            <span>Aparece debajo de Formación y Cursos únicamente cuando está activo y hay al menos 1 elemento habilitado.</span>
          </div>
          <label class="switch-control" aria-label="Mostrar apartado de Reconocimientos, Becas y Cartas">
            <input type="checkbox" id="rec-section-enabled" ${rec.enabled ? 'checked' : ''} />
            <span class="switch-track"></span>
          </label>
        </div>

        <div class="field-group">
          <label class="field-label" for="rec-section-title">Título del apartado</label>
          <input id="rec-section-title" class="field-input" type="text" value="${escapeHtml(rec.sectionTitle)}" placeholder="Reconocimientos, Becas y Cartas" />
        </div>
      </section>

      <datalist id="recognition-kind-presets">
        <option value="Carta de presentación"></option>
        <option value="Reconocimiento"></option>
        <option value="Beca"></option>
        <option value="Distinción"></option>
      </datalist>

      ${items
        .map((item, idx) => {
          const preview = resolvePreviewUrl(item.previewImage);
          return `
            <section class="editor-card">
              <div class="editor-card-head">
                <div style="display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;">
                  <h3>${escapeHtml(item.title || `Elemento ${idx + 1}`)}</h3>
                  <span class="carousel-pill ${item.enabled ? 'is-on' : ''}" id="rec-status-${idx}">${item.enabled ? 'Visible' : 'Oculto'}</span>
                </div>
                <div class="card-actions-inline">
                  <button type="button" class="mini-btn" data-rec-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="mini-btn" data-rec-move="${idx}:1" ${idx === items.length - 1 ? 'disabled' : ''}>↓</button>
                  <button type="button" class="mini-btn is-danger" data-rec-del="${idx}">Eliminar</button>
                </div>
              </div>

              <div class="switch-row">
                <div class="switch-row-text">
                  <strong>Mostrar este elemento en el portafolio</strong>
                  <span>Desactívalo mientras subes la imagen o el enlace oficial.</span>
                </div>
                <label class="switch-control" aria-label="Mostrar ${escapeHtml(item.title || `elemento ${idx + 1}`)}">
                  <input type="checkbox" data-rec-enabled="${idx}" ${item.enabled ? 'checked' : ''} />
                  <span class="switch-track"></span>
                </label>
              </div>

              <div class="form-grid">
                <div class="field-group">
                  <label class="field-label">Tipo</label>
                  <input class="field-input" type="text" list="recognition-kind-presets" value="${escapeHtml(item.kind)}" placeholder="Beca / Carta de presentación" data-rec-idx="${idx}" data-rec-field="kind" />
                </div>
                <div class="field-group">
                  <label class="field-label">Año</label>
                  <input class="field-input" type="text" value="${escapeHtml(item.year)}" placeholder="2026" data-rec-idx="${idx}" data-rec-field="year" />
                </div>
                <div class="field-group">
                  <label class="field-label">Título</label>
                  <input class="field-input" type="text" value="${escapeHtml(item.title)}" data-rec-idx="${idx}" data-rec-field="title" />
                </div>
                <div class="field-group">
                  <label class="field-label">Institución / Emisor</label>
                  <input class="field-input" type="text" value="${escapeHtml(item.issuer)}" placeholder="Generation México / Santander Open Academy" data-rec-idx="${idx}" data-rec-field="issuer" />
                </div>
                <div class="field-group span-2">
                  <label class="field-label">Descripción breve</label>
                  <textarea class="field-textarea" rows="2" data-rec-idx="${idx}" data-rec-field="description">${escapeHtml(item.description)}</textarea>
                </div>
                <div class="field-group">
                  <label class="field-label">URL del documento o enlace oficial</label>
                  <input class="field-input" type="url" placeholder="https://..." value="${escapeHtml(item.documentUrl)}" data-rec-idx="${idx}" data-rec-field="documentUrl" />
                </div>
                <div class="field-group">
                  <label class="field-label">Modo de visualización</label>
                  <select class="field-select" data-rec-idx="${idx}" data-rec-field="displayMode">
                    <option value="auto" ${item.displayMode === 'auto' ? 'selected' : ''}>Automático</option>
                    <option value="embed" ${item.displayMode === 'embed' ? 'selected' : ''}>Incrustar iframe</option>
                    <option value="external" ${item.displayMode === 'external' ? 'selected' : ''}>Enlace externo</option>
                  </select>
                </div>
                <div class="field-group span-2">
                  <span class="field-label">Imagen del reconocimiento / carta / certificado</span>
                  <div class="media-field-row">
                    <div class="media-thumb-box" id="rec-prev-${idx}">
                      ${preview ? `<img src="${escapeHtml(preview)}" alt="Vista previa documento" />` : 'Sin imagen'}
                    </div>
                    <div class="media-controls">
                      <input class="field-input" type="text" placeholder="URL (https://...) o /api/media?key=..." value="${escapeHtml(item.previewImage)}" data-rec-idx="${idx}" data-rec-field="previewImage" />
                      <div class="upload-inline-actions">
                        <label class="btn btn-secondary btn-sm">
                          Subir imagen (WebP)
                          <input type="file" accept="image/webp,image/png,image/jpeg,image/gif" data-rec-upload="${idx}" hidden />
                        </label>
                        <button type="button" class="mini-btn is-danger" data-rec-clear="${idx}">Quitar</button>
                      </div>
                      <span class="field-hint">Optimizada hasta 1600 px para mantener legible el texto del documento.</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          `;
        })
        .join('') || '<div class="empty-state">Sin reconocimientos, becas ni cartas todavía.</div>'}
    `;

    document.getElementById('rec-section-enabled')?.addEventListener('change', (e) => {
      rec.enabled = e.target.checked;
      setDirty(true);
    });

    document.getElementById('rec-section-title')?.addEventListener('input', (e) => {
      rec.sectionTitle = e.target.value;
      setDirty(true);
    });

    document.getElementById('add-rec-btn')?.addEventListener('click', () => {
      items.push({
        id: `reconocimiento-${Date.now().toString(36)}`,
        enabled: false,
        kind: 'Reconocimiento',
        year: String(new Date().getFullYear()),
        title: 'Nuevo reconocimiento o beca',
        issuer: '',
        description: '',
        documentUrl: '',
        previewImage: '',
        displayMode: 'auto'
      });
      setDirty(true);
      renderRecognitionsTab();
    });

    adminPanel.querySelectorAll('[data-rec-enabled]').forEach((el) => {
      el.addEventListener('change', () => {
        const idx = Number(el.getAttribute('data-rec-enabled'));
        items[idx].enabled = el.checked;
        setDirty(true);
        const pill = document.getElementById(`rec-status-${idx}`);
        if (pill) {
          pill.classList.toggle('is-on', el.checked);
          pill.textContent = el.checked ? 'Visible' : 'Oculto';
        }
      });
    });

    adminPanel.querySelectorAll('[data-rec-idx]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-rec-idx'));
        const field = el.getAttribute('data-rec-field');
        items[idx][field] = el.value;
        setDirty(true);
        if (field === 'previewImage') {
          const box = document.getElementById(`rec-prev-${idx}`);
          const preview = resolvePreviewUrl(el.value);
          if (box) box.innerHTML = preview ? `<img src="${escapeHtml(preview)}" alt="Vista previa" />` : 'Sin imagen';
        }
      });
    });

    adminPanel.querySelectorAll('[data-rec-upload]').forEach((input) => {
      input.addEventListener('change', async (e) => {
        const idx = Number(input.getAttribute('data-rec-upload'));
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          showToast('Optimizando y subiendo documento...');
          const url = await uploadMediaFile(file, 'recognitions');
          items[idx].previewImage = url;
          setDirty(true);
          renderRecognitionsTab();
          showToast('Imagen subida. Recuerda "Guardar y publicar".');
        } catch (err) {
          if (err.status === 401) openReauthModal();
          showToast(err.message || 'Error al subir imagen.');
        } finally {
          e.target.value = '';
        }
      });
    });

    adminPanel.querySelectorAll('[data-rec-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        items[Number(btn.getAttribute('data-rec-clear'))].previewImage = '';
        setDirty(true);
        renderRecognitionsTab();
      });
    });

    adminPanel.querySelectorAll('[data-rec-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [idx, dir] = btn.getAttribute('data-rec-move').split(':').map(Number);
        moveItem(items, idx, idx + dir);
        setDirty(true);
        renderRecognitionsTab();
      });
    });

    adminPanel.querySelectorAll('[data-rec-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-rec-del'));
        if (!window.confirm(`¿Eliminar "${items[idx]?.title || 'este elemento'}"?`)) return;
        items.splice(idx, 1);
        setDirty(true);
        renderRecognitionsTab();
      });
    });
  }

  function renderActiveTab() {
    document.querySelectorAll('.admin-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tab') === activeTab);
    });

    if (activeTab === 'profile') renderProfileTab();
    else if (activeTab === 'projects') renderProjectsTab();
    else if (activeTab === 'skills') renderSkillsTab();
    else if (activeTab === 'experience') renderExperienceTab();
    else if (activeTab === 'education') renderEducationTab();
    else if (activeTab === 'courses') renderCoursesTab();
    else if (activeTab === 'recognitions') renderRecognitionsTab();
  }

  // Event Listeners
  initTheme();

  togglePasswordBtn?.addEventListener('click', () => {
    if (!loginPassword) return;
    const isHidden = loginPassword.type === 'password';
    loginPassword.type = isHidden ? 'text' : 'password';
    togglePasswordBtn.textContent = isHidden ? 'Ocultar' : 'Ver';
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    showAuthError('');
    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = 'Verificando...';

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch'
        },
        body: JSON.stringify({
          action: 'login',
          username: loginUsername.value,
          password: loginPassword.value
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        showAuthError(payload.error || 'No se pudo iniciar sesión.');
        return;
      }

      isLocalDraftMode = false;
      currentUsername = payload.username || loginUsername.value.trim();
      loginPassword.value = '';
      enterAdminApp();
    } catch {
      showAuthError('Error de red al intentar iniciar sesión.');
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.textContent = 'Iniciar sesión';
    }
  });

  enterLocalModeBtn?.addEventListener('click', () => {
    isLocalDraftMode = true;
    currentUsername = 'local';
    enterAdminApp();
  });

  reauthForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (reauthError) reauthError.hidden = true;
    reauthSubmitBtn.disabled = true;

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch'
        },
        body: JSON.stringify({
          action: 'login',
          username: reauthUsername.value,
          password: reauthPassword.value
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (reauthError) {
          reauthError.textContent = payload.error || 'Credenciales incorrectas.';
          reauthError.hidden = false;
        }
        return;
      }

      currentUsername = payload.username || reauthUsername.value.trim();
      reauthPassword.value = '';
      closeReauthModal();
      showToast('Sesión reanudada.');
      const retry = pendingRetryCallback;
      pendingRetryCallback = null;
      if (typeof retry === 'function') retry();
    } catch {
      if (reauthError) {
        reauthError.textContent = 'Error de conexión al reanudar sesión.';
        reauthError.hidden = false;
      }
    } finally {
      reauthSubmitBtn.disabled = false;
    }
  });

  reauthCancelBtn?.addEventListener('click', () => {
    pendingRetryCallback = null;
    closeReauthModal();
  });

  document.querySelectorAll('.admin-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-tab') || 'profile';
      renderActiveTab();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  savePublishBtn?.addEventListener('click', saveAndPublish);

  backupMenuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = backupDropdown.hidden;
    backupDropdown.hidden = !isHidden;
    backupMenuBtn.setAttribute('aria-expanded', String(isHidden));
  });

  document.addEventListener('click', (e) => {
    if (!backupDropdown || backupDropdown.hidden) return;
    if (!backupDropdown.contains(e.target) && e.target !== backupMenuBtn) {
      backupDropdown.hidden = true;
      backupMenuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  exportJsonBtn?.addEventListener('click', () => {
    backupDropdown.hidden = true;
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBlobFile(`portfolio-backup-${stamp}.json`, JSON.stringify(state, null, 2), 'application/json');
    showToast('Respaldo JSON descargado.');
  });

  importJsonBtn?.addEventListener('click', () => {
    backupDropdown.hidden = true;
    jsonImportInput?.click();
  });

  jsonImportInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      state = window.mergePortfolioData(parsed);
      selectedProjectIndex = 0;
      setDirty(true);
      renderActiveTab();
      showToast('JSON importado. Revisa y pulsa "Guardar y publicar".');
    } catch {
      showToast('El archivo JSON no es válido.');
    } finally {
      e.target.value = '';
    }
  });

  downloadJsBtn?.addEventListener('click', () => {
    backupDropdown.hidden = true;
    downloadBlobFile('portfolio-data.js', buildPortfolioDataJsFile(), 'application/javascript');
    showToast('portfolio-data.js descargado.');
  });

  resetDefaultsBtn?.addEventListener('click', () => {
    backupDropdown.hidden = true;
    resetToDefaults();
  });

  logoutBtn?.addEventListener('click', async () => {
    if (isDirty && !window.confirm('Tienes cambios sin guardar. ¿Deseas cerrar sesión?')) {
      return;
    }

    if (!isLocalDraftMode) {
      try {
        await fetch('/api/auth', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'fetch'
          },
          body: JSON.stringify({ action: 'logout' })
        });
      } catch {
        // Ignora error de red al cerrar sesión
      }
    }

    isLocalDraftMode = false;
    isDirty = false;
    currentUsername = '';
    showAuthGate(isLocalHost());
    showAuthError('');
  });

  window.addEventListener('beforeunload', (e) => {
    if (isDirty && adminApp && !adminApp.hidden) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && adminApp && !adminApp.hidden) {
      e.preventDefault();
      saveAndPublish();
    }
  });

  bootstrapAuth();
})();
