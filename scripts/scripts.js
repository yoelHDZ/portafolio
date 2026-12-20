/**
 * Portafolio de Yoel Hernández de Jesús
 * Renderizado dinámico desde portfolio-data.js, código interactivo multi-pestaña,
 * paleta de comandos (Ctrl+K), filtrado cruzado por habilidades,
 * línea de tiempo reactiva al scroll, profundidad táctil y certificados.
 */

const SMALL_CAPS_MAP = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', ñ: 'ñ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ',
  r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ'
};


const IFRAME_BLOCKED_DOMAINS = [
  'linkedin.com',
  'coursera.org',
  'udemy.com',
  'platzi.com',
  'credly.com',
  'github.com'
];

const SKILL_MATCH_ALIASES = {
  html5: ['html5', 'html'],
  css3: ['css3', 'css'],
  'rest apis': ['rest api', 'api'],
  'git & github': ['git', 'github'],
  'ia aplicada (lovable / ml)': ['lovable', 'ml', 'ia'],
  'archivos yaml': ['yaml'],
  'metodología scrum': ['scrum'],
  'servidores minecraft': ['minecraft'],
  'lógica de programación': ['lógica', 'java', 'poo'],
  'lógica de automatización': ['automatización', 'make.com', 'api']
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function allowStrongOnly(html) {
  return escapeHtml(html).replace(/&lt;(\/?strong)&gt;/gi, '<$1>');
}

function sanitizeUrl(url, allowDataImage = false) {
  const trimmed = String(url ?? '').trim();
  if (!trimmed) return '';
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(trimmed)) {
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
    /^[^\s\\<>][^<>\\]*\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}

function getHostname(url) {
  try {
    return new URL(url, window.location.href).hostname.toLowerCase();
  } catch {
    return '';
  }
}

function isDomainBlocked(hostname) {
  if (!hostname) return false;
  return IFRAME_BLOCKED_DOMAINS.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
  );
}

function getPathExtension(url) {
  try {
    const pathname = new URL(url, window.location.href).pathname.toLowerCase();
    const match = pathname.match(/\.([a-z0-9]+)$/);
    return match ? match[1] : '';
  } catch {
    return '';
  }
}

function getCertificateBehavior(course) {
  const safePreview = sanitizeUrl(course.previewImage, true);
  const safeUrl = sanitizeUrl(course.certificateUrl, false);
  const mode = course.displayMode || 'auto';

  if (safePreview) {
    const ext = getPathExtension(safePreview);
    return ext === 'pdf'
      ? { type: 'modal-pdf', previewSrc: safePreview, externalUrl: safeUrl }
      : { type: 'modal-image', previewSrc: safePreview, externalUrl: safeUrl };
  }

  if (!safeUrl) {
    return { type: 'none', previewSrc: '', externalUrl: '' };
  }

  const ext = getPathExtension(safeUrl);
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) {
    return { type: 'modal-image', previewSrc: safeUrl, externalUrl: safeUrl };
  }
  if (ext === 'pdf') {
    return { type: 'modal-pdf', previewSrc: safeUrl, externalUrl: safeUrl };
  }

  if (mode === 'embed' && !isDomainBlocked(getHostname(safeUrl))) {
    return { type: 'modal-embed', previewSrc: safeUrl, externalUrl: safeUrl };
  }

  return { type: 'external-link', previewSrc: '', externalUrl: safeUrl };
}

function toSmallCaps(text) {
  return Array.from(String(text ?? ''))
    .map((char) => {
      const lower = char.toLowerCase();
      return SMALL_CAPS_MAP[lower] || char;
    })
    .join('');
}

function getBadgeClass(type) {
  if (type === 'supabase') return 'is-supabase';
  if (type === 'private') return 'is-private';
  if (type === 'tebex') return 'is-tebex';
  return '';
}

function formatYamlArray(arr) {
  return `[${(arr || []).map((item) => `<span class="y-str">"${escapeHtml(item)}"</span>`).join(', ')}]`;
}

function renderProjectPreview(project) {
  const style = project.previewStyle || 'browser';
  if (style === 'bars') {
    return `
      <div class="art-bars" aria-hidden="true">
        <span style="height: 36%"></span>
        <span style="height: 75%"></span>
        <span style="height: 54%"></span>
        <span style="height: 92%"></span>
        <span style="height: 64%"></span>
        <span style="height: 82%"></span>
        <span style="height: 45%"></span>
      </div>
    `;
  }
  if (style === 'unicode') {
    return `<div class="art-unicode">${escapeHtml(project.previewTitle || project.title)}</div>`;
  }
  return `
    <div class="art-browser">
      <div class="art-browser-bar">
        <span>${escapeHtml(project.previewTitle || project.title)}</span>
        <span>${escapeHtml(project.previewBadge || project.deployLabel)}</span>
      </div>
      <div>${escapeHtml(project.previewSubtitle || '')}</div>
    </div>
  `;
}

function matchesSkillFilter(project, skillName) {
  const key = String(skillName ?? '').trim().toLowerCase();
  if (!key) return true;
  const terms = SKILL_MATCH_ALIASES[key] || [key];
  const haystack = [
    ...(project.tech || []),
    project.title || '',
    project.summary || '',
    project.deployLabel || ''
  ]
    .join(' ')
    .toLowerCase();
  return terms.some((term) => haystack.includes(term));
}

document.addEventListener('DOMContentLoaded', () => {
  let data = typeof window.loadPortfolioData === 'function'
    ? window.loadPortfolioData()
    : window.PORTFOLIO_DEFAULT_DATA;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const mobileMenuBtn = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const modalBackdrop = document.getElementById('project-modal');
  const modalBody = document.getElementById('modal-body');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const toastEl = document.getElementById('toast');

  let activeCategoryFilter = 'all';
  let activeTechFilter = '';
  let activeCodeTab = 'yaml';

  // Theme initialization
  const savedTheme = localStorage.getItem('yoel-portfolio-theme-v2');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    htmlEl.setAttribute('data-theme', savedTheme);
  }

  function toggleTheme() {
    const nextTheme = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    htmlEl.setAttribute('data-theme', nextTheme);
    localStorage.setItem('yoel-portfolio-theme-v2', nextTheme);
  }

  themeToggle?.addEventListener('click', toggleTheme);

  // Mobile menu toggle
  mobileMenuBtn?.addEventListener('click', () => {
    const isExpanded = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
    mobileMenuBtn.setAttribute('aria-expanded', String(!isExpanded));
    if (mobileDrawer) mobileDrawer.hidden = isExpanded;
  });

  mobileDrawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (mobileDrawer) mobileDrawer.hidden = true;
      mobileMenuBtn?.setAttribute('aria-expanded', 'false');
    });
  });

  // Toast helper
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      showToast(`Copiado: ${text}`);
    }
  }

  // Code Window Content Generators
  function getCodeTabPlainText(tabKey) {
    const p = data.profile;
    const y = p.yamlConfig || {};

    if (tabKey === 'java') {
      const stackList = [...(y.backend || []), ...(y.dataCloud || [])].slice(0, 5);
      return [
        'public record Developer(',
        '    String name,',
        '    String role,',
        '    String location,',
        '    boolean openToRelocate,',
        '    List<String> coreStack',
        ') {',
        `    public static Developer profile() {`,
        `        return new Developer(`,
        `            "${p.fullName}",`,
        `            "${p.role}",`,
        `            "${p.location}",`,
        `            ${Boolean(p.relocation)},`,
        `            List.of(${stackList.map((s) => `"${s}"`).join(', ')})`,
        `        );`,
        '    }',
        '}'
      ].join('\n');
    }

    if (tabKey === 'http') {
      const liveProjects = (data.projects || []).filter((proj) => sanitizeUrl(proj.url));
      return liveProjects
        .map((proj) => `GET ${proj.url}  # ${proj.deployLabel}`)
        .join('\n');
    }

    const langs = (data.languages || []).map((l) => `    - "${l.name} (${l.level})"`).join('\n');
    return [
      'developer:',
      `  name: "${p.fullName}"`,
      `  role: "${p.role}"`,
      `  location: "${p.location}"`,
      `  relocation: ${Boolean(p.relocation)}`,
      '  languages:',
      langs,
      '',
      'core_stack:',
      `  backend: [${(y.backend || []).map((i) => `"${i}"`).join(', ')}]`,
      `  frontend: [${(y.frontend || []).map((i) => `"${i}"`).join(', ')}]`,
      `  data_cloud: [${(y.dataCloud || []).map((i) => `"${i}"`).join(', ')}]`,
      '  deploy:',
      `    primary: "${y.deployPrimary || 'Netlify'}"`,
      `    yoyohub: "${y.deployYoyoHub || 'Supabase + Custom Deploy'}"`,
      `  automation_ai: [${(y.automationAi || []).map((i) => `"${i}"`).join(', ')}]`
    ].join('\n');
  }

  function renderCodeWindowPanel(tabKey) {
    const p = data.profile;
    const y = p.yamlConfig || {};

    if (tabKey === 'java') {
      const stackList = [...(y.backend || []), ...(y.dataCloud || [])].slice(0, 5);
      return `
        <pre class="yaml-block"><code><span class="y-key">public record</span> Developer(
    String name,
    String role,
    String location,
    <span class="y-bool">boolean</span> openToRelocate,
    List&lt;String&gt; coreStack
) {
    <span class="y-key">public static</span> Developer profile() {
        <span class="y-key">return new</span> Developer(
            <span class="y-str">"${escapeHtml(p.fullName)}"</span>,
            <span class="y-str">"${escapeHtml(p.role)}"</span>,
            <span class="y-str">"${escapeHtml(p.location)}"</span>,
            <span class="y-bool">${p.relocation ? 'true' : 'false'}</span>,
            List.of(${stackList.map((s) => `<span class="y-str">"${escapeHtml(s)}"</span>`).join(', ')})
        );
    }
}</code></pre>
      `;
    }

    if (tabKey === 'http') {
      const liveProjects = (data.projects || []).filter((proj) => sanitizeUrl(proj.url));
      return `
        <div class="endpoints-panel">
          ${liveProjects
          .map((proj) => {
            const safe = sanitizeUrl(proj.url);
            const host = safe.replace(/^https?:\/\//i, '').replace(/\/$/, '');
            return `
                <a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer" class="endpoint-row">
                  <span>
                    <span class="endpoint-method">GET</span>
                    <span class="endpoint-host">${escapeHtml(host)}</span>
                  </span>
                  <span class="endpoint-tag">${escapeHtml(proj.deployLabel)} ↗</span>
                </a>
              `;
          })
          .join('')}
        </div>
      `;
    }

    const langLines = (data.languages || [])
      .map((lang) => `    - <span class="y-str">"${escapeHtml(lang.name)} (${escapeHtml(lang.level)})"</span>`)
      .join('\n');

    return `
      <pre class="yaml-block"><code><span class="y-key">developer</span>:
  <span class="y-key">name</span>: <span class="y-str">"${escapeHtml(p.fullName)}"</span>
  <span class="y-key">role</span>: <span class="y-str">"${escapeHtml(p.role)}"</span>
  <span class="y-key">location</span>: <span class="y-str">"${escapeHtml(p.location)}"</span>
  <span class="y-key">relocation</span>: <span class="y-bool">${p.relocation ? 'true' : 'false'}</span>
  <span class="y-key">languages</span>:
${langLines}

<span class="y-key">core_stack</span>:
  <span class="y-key">backend</span>: ${formatYamlArray(y.backend)}
  <span class="y-key">frontend</span>: ${formatYamlArray(y.frontend)}
  <span class="y-key">data_cloud</span>: ${formatYamlArray(y.dataCloud)}
  <span class="y-key">deploy</span>:
    <span class="y-key">primary</span>: <span class="y-str">"${escapeHtml(y.deployPrimary || 'Netlify')}"</span>
    <span class="y-key">yoyohub</span>: <span class="y-str">"${escapeHtml(y.deployYoyoHub || 'Supabase + Custom Deploy')}"</span>
  <span class="y-key">automation_ai</span>: ${formatYamlArray(y.automationAi)}</code></pre>
    `;
  }

  function renderCodeWindow() {
    const p = data.profile;
    const yamlCard = document.getElementById('yaml-card');
    if (!yamlCard) return;

    yamlCard.innerHTML = `
      <div class="code-window" id="hero-code-window">
        <div class="code-window-bar">
          <div class="code-tabs" role="tablist" aria-label="Formato de perfil técnico">
            <button type="button" class="code-tab-btn ${activeCodeTab === 'yaml' ? 'active' : ''}" data-code-tab="yaml" role="tab" aria-selected="${activeCodeTab === 'yaml'}">yoel-profile.yaml</button>
            <button type="button" class="code-tab-btn ${activeCodeTab === 'java' ? 'active' : ''}" data-code-tab="java" role="tab" aria-selected="${activeCodeTab === 'java'}">Developer.java</button>
            <button type="button" class="code-tab-btn ${activeCodeTab === 'http' ? 'active' : ''}" data-code-tab="http" role="tab" aria-selected="${activeCodeTab === 'http'}">endpoints.http</button>
          </div>
          <button type="button" class="code-copy-btn" id="code-copy-btn" title="Copiar contenido">Copiar</button>
        </div>
        <div class="code-panel" id="code-panel-body">
          ${renderCodeWindowPanel(activeCodeTab)}
        </div>
        <div class="code-window-footer">
          <div class="mini-stat">
            <span class="mini-stat-value">${data.projects.length}+</span>
            <span class="mini-stat-label">Proyectos reales</span>
          </div>
          <div class="mini-stat">
            <span class="mini-stat-value">Full Stack</span>
            <span class="mini-stat-label">Java + JS + Cloud</span>
          </div>
          <div class="mini-stat">
            <span class="mini-stat-value">${escapeHtml(p.englishLevel || 'B2')}</span>
            <span class="mini-stat-label">Inglés</span>
          </div>
        </div>
      </div>
    `;

    yamlCard.querySelectorAll('.code-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCodeTab = btn.getAttribute('data-code-tab') || 'yaml';
        yamlCard.querySelectorAll('.code-tab-btn').forEach((b) => {
          const isCurrent = b === btn;
          b.classList.toggle('active', isCurrent);
          b.setAttribute('aria-selected', String(isCurrent));
        });
        const panelBody = document.getElementById('code-panel-body');
        if (panelBody) {
          panelBody.innerHTML = renderCodeWindowPanel(activeCodeTab);
        }
      });
    });

    document.getElementById('code-copy-btn')?.addEventListener('click', () => {
      copyText(getCodeTabPlainText(activeCodeTab), 'Snippet copiado al portapapeles');
    });
  }

  function renderHeroAndBrand() {
    const p = data.profile;
    const brandLink = document.getElementById('brand-link');
    if (brandLink) {
      const safeBrandIcon = sanitizeUrl(p.brandIcon, true);
      const brandMarkContent = safeBrandIcon
        ? `<img src="${escapeHtml(safeBrandIcon)}" alt="" class="brand-mark-img" width="28" height="28" decoding="async" />`
        : escapeHtml(p.brandMark || 'YH');
      brandLink.innerHTML = `
        <span class="brand-mark" aria-hidden="true">${brandMarkContent}</span>
        <span class="brand-text">${escapeHtml(p.brandText || 'Yoel')}<span class="brand-dot">.</span>dev</span>
      `;
    }

    const heroContent = document.getElementById('hero-content');
    if (heroContent) {
      const githubUrl = sanitizeUrl(p.github);
      const linkedinUrl = sanitizeUrl(p.linkedin);
      const githubLabel = githubUrl ? githubUrl.replace(/^https?:\/\/(www\.)?/i, '') : 'github.com/yoelHDZ';
      const linkedinLabel = linkedinUrl ? linkedinUrl.replace(/^https?:\/\/(www\.)?/i, '') : 'linkedin.com/in/yoelhdz';

      heroContent.innerHTML = `
        <div class="availability-pill hero-stagger" style="--hero-order: 0">
          <span class="pulse-dot" aria-hidden="true"></span>
          <span>${escapeHtml(p.availability)}</span>
        </div>

        <h1 class="hero-title hero-stagger" style="--hero-order: 1">
          ${escapeHtml(p.name)}<br />
          <span class="hero-surname">${escapeHtml(p.nameSecondLine)}</span>
        </h1>

        <p class="hero-role hero-stagger" style="--hero-order: 2">${escapeHtml(p.role)}</p>

        <p class="hero-lead hero-stagger" style="--hero-order: 3">${allowStrongOnly(p.heroLeadHtml)}</p>

        <div class="hero-cta-group hero-stagger" style="--hero-order: 4">
          <a href="#proyectos" class="btn btn-primary">
            <span>Ver Proyectos</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M5 12h14M12 5l7 7-7 7"></path>
            </svg>
          </a>
          <a href="#contacto" class="btn btn-secondary">Contactar</a>
          <button type="button" class="btn btn-ghost" id="print-cv-btn" title="Imprimir o guardar en PDF">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
              <rect x="6" y="14" width="12" height="8"></rect>
            </svg>
            <span>Imprimir / Guardar CV</span>
          </button>
        </div>

        <div class="hero-socials hero-stagger" style="--hero-order: 5">
          ${githubUrl ? `
            <a href="${escapeHtml(githubUrl)}" target="_blank" rel="noopener noreferrer" class="social-pill">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"></path>
              </svg>
              <span>${escapeHtml(githubLabel)}</span>
            </a>
          ` : ''}
          ${linkedinUrl ? `
            <a href="${escapeHtml(linkedinUrl)}" target="_blank" rel="noopener noreferrer" class="social-pill">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"></path>
              </svg>
              <span>${escapeHtml(linkedinLabel)}</span>
            </a>
          ` : ''}
        </div>
      `;

      document.getElementById('print-cv-btn')?.addEventListener('click', () => {
        window.print();
      });
    }

    renderCodeWindow();
  }

  function openPortraitModal(photoSrc, caption, photoPos) {
    const p = data.profile;
    showModalWithHtml(`
      <span class="modal-kicker">${escapeHtml(p.role)}</span>
      <h2 class="modal-title" id="modal-title">${escapeHtml(p.fullName)}</h2>
      <div class="cert-preview-frame">
        <img class="portrait-lightbox-img" src="${escapeHtml(photoSrc)}" alt="Fotografía de ${escapeHtml(p.fullName)}" style="object-position: ${escapeHtml(photoPos)}" />
      </div>
      ${caption ? `<p class="modal-desc">${escapeHtml(caption)}</p>` : ''}
      <div class="modal-footer">
        <button type="button" class="btn btn-ghost" id="modal-dismiss-btn">Cerrar</button>
      </div>
    `);
  }

  function renderProfile() {
    const p = data.profile;
    const portraitEl = document.getElementById('profile-portrait');
    if (portraitEl) {
      const safePhoto = sanitizeUrl(p.photoUrl, true);
      const allowedPositions = ['center top', 'center center', 'center bottom'];
      const photoPos = allowedPositions.includes(p.photoPosition) ? p.photoPosition : 'center top';
      const captionText = p.photoCaption || `${p.location} · ${p.role}`;

      const innerMedia = safePhoto
        ? `<img class="portrait-img" src="${escapeHtml(safePhoto)}" alt="Fotografía profesional de ${escapeHtml(p.fullName)}" style="--photo-pos: ${escapeHtml(photoPos)}" />`
        : `
          <div class="portrait-placeholder">
            <span class="corner-tick tl" aria-hidden="true"></span>
            <span class="corner-tick tr" aria-hidden="true"></span>
            <span class="corner-tick bl" aria-hidden="true"></span>
            <span class="corner-tick br" aria-hidden="true"></span>
            <div class="portrait-emblem" aria-hidden="true">${escapeHtml(p.brandMark || 'YH')}</div>
            <p class="portrait-placeholder-title">Fotografía</p>
            <p class="portrait-placeholder-sub">En construcción</p>
          </div>
        `;

      portraitEl.innerHTML = `
        <div class="portrait-frame-wrap" id="portrait-frame-wrap">
          <div class="portrait-backplate" aria-hidden="true"></div>
          <div
            class="portrait-card sheen-surface ${safePhoto ? 'is-interactive' : ''}"
            ${safePhoto ? 'data-open-portrait="true" role="button" tabindex="0" aria-label="Ampliar fotografía profesional"' : ''}
          >
            ${innerMedia}
            <div class="portrait-caption">
              <div class="portrait-caption-left">
                <span class="portrait-caption-dot" aria-hidden="true"></span>
                <span class="portrait-caption-text">${escapeHtml(captionText)}</span>
              </div>
              ${safePhoto ? '<span class="portrait-caption-expand">Ampliar ↗</span>' : ''}
            </div>
          </div>
        </div>
      `;

      const interactivePortrait = portraitEl.querySelector('[data-open-portrait="true"]');
      if (interactivePortrait && safePhoto) {
        const triggerLightbox = () => openPortraitModal(safePhoto, captionText, photoPos);
        interactivePortrait.addEventListener('click', triggerLightbox);
        interactivePortrait.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerLightbox();
          }
        });
      }
    }

    const profileMain = document.getElementById('profile-main');
    if (profileMain) {
      const y = p.yamlConfig || {};
      const paragraphsHtml = (p.aboutParagraphs || [])
        .map((para) => `<p class="profile-copy">${escapeHtml(para)}</p>`)
        .join('');

      profileMain.innerHTML = `
        <div class="profile-copy-group">${paragraphsHtml}</div>
        <div class="profile-facts-strip">
          <div class="profile-fact">
            <span class="profile-fact-label">Ubicación</span>
            <span class="profile-fact-value">${escapeHtml(p.location)}</span>
          </div>
          <div class="profile-fact">
            <span class="profile-fact-label">Formación</span>
            <span class="profile-fact-value">Ing. Sistemas · Java</span>
          </div>
          <div class="profile-fact">
            <span class="profile-fact-label">Idiomas</span>
            <span class="profile-fact-value">Español · Inglés ${escapeHtml(p.englishLevel || 'B2')}</span>
          </div>
          <div class="profile-fact">
            <span class="profile-fact-label">Despliegue</span>
            <span class="profile-fact-value">${escapeHtml(y.deployPrimary || 'Netlify')} · Supabase</span>
          </div>
        </div>
      `;
    }

    const highlightsEl = document.getElementById('profile-highlights');
    if (highlightsEl) {
      highlightsEl.innerHTML = (p.highlights || [])
        .map(
          (item, idx) => `
          <article class="card highlight-item sheen-surface">
            <div class="highlight-index" aria-hidden="true">${escapeHtml(item.icon || String(idx + 1).padStart(2, '0'))}</div>
            <div>
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.description)}</p>
            </div>
          </article>
        `
        )
        .join('');
    }
  }

  function updateFilterIndicator() {
    const filterBar = document.getElementById('projects-filter-bar');
    const indicator = document.getElementById('filter-indicator');
    const activeBtn = filterBar?.querySelector('.filter-btn.active');
    if (!filterBar || !indicator || !activeBtn) return;

    indicator.style.width = `${activeBtn.offsetWidth}px`;
    indicator.style.height = `${activeBtn.offsetHeight}px`;
    indicator.style.transform = `translate(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px)`;
    indicator.style.opacity = activeTechFilter ? '0.35' : '1';
  }

  function updateActiveTechBanner(matchCount) {
    const banner = document.getElementById('active-tech-filter');
    if (!banner) return;

    if (!activeTechFilter) {
      banner.hidden = true;
      banner.innerHTML = '';
      return;
    }

    banner.hidden = false;
    banner.innerHTML = `
      <span>Filtrado por tecnología: <strong>${escapeHtml(activeTechFilter)}</strong> (${matchCount})</span>
      <button type="button" class="clear-tech-btn" id="clear-tech-filter-btn">Limpiar ×</button>
    `;

    document.getElementById('clear-tech-filter-btn')?.addEventListener('click', () => {
      activeTechFilter = '';
      updateSkillTagStates();
      renderProjects();
    });
  }

  function updateSkillTagStates() {
    document.querySelectorAll('.skill-tag-btn').forEach((btn) => {
      const skill = btn.getAttribute('data-skill') || '';
      btn.classList.toggle('is-active-filter', Boolean(activeTechFilter && skill === activeTechFilter));
    });
  }

  function renderProjects() {
    const projectsGrid = document.getElementById('projects-grid');
    const filterBar = document.getElementById('projects-filter-bar');
    if (!projectsGrid) return;

    const allBtn = filterBar?.querySelector('[data-filter="all"]');
    if (allBtn) {
      allBtn.textContent = `Todos (${data.projects.length})`;
    }

    let filtered = data.projects;
    if (activeTechFilter) {
      filtered = data.projects.filter((p) => matchesSkillFilter(p, activeTechFilter));
    } else if (activeCategoryFilter !== 'all') {
      filtered = data.projects.filter((p) => p.category === activeCategoryFilter);
    }

    updateActiveTechBanner(filtered.length);

    projectsGrid.innerHTML = filtered
      .map((project, idx) => {
        const badgeClass = getBadgeClass(project.deployType);
        const safeLiveUrl = sanitizeUrl(project.url);
        const safeGithubUrl = sanitizeUrl(project.githubProfileUrl);

        const liveButton = safeLiveUrl
          ? `<a href="${escapeHtml(safeLiveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Visitar ↗</a>`
          : safeGithubUrl
            ? `<a href="${escapeHtml(safeGithubUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">GitHub ↗</a>`
            : '';

        return `
          <article class="card project-card sheen-surface" style="--stagger: ${Math.min(idx, 6)}">
            <div class="project-preview">
              <div class="preview-top">
                <span class="deploy-badge ${badgeClass}">${escapeHtml(project.deployLabel)}</span>
              </div>
              <div class="preview-art">${renderProjectPreview(project)}</div>
            </div>
            <div class="project-body">
              <span class="project-meta">${escapeHtml(project.period)}</span>
              <h3 class="project-title">${escapeHtml(project.title)}</h3>
              <p class="project-summary">${escapeHtml(project.summary)}</p>
              <ul class="project-tags">
                ${(project.tech || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
              </ul>
              <div class="project-actions">
                <button type="button" class="btn btn-secondary btn-sm open-modal-btn" data-project-id="${escapeHtml(project.id)}">
                  Ver detalles
                </button>
                ${liveButton}
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    projectsGrid.querySelectorAll('.open-modal-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-project-id');
        const project = data.projects.find((item) => item.id === id);
        if (project) openProjectModal(project);
      });
    });

    requestAnimationFrame(updateFilterIndicator);
  }

  function renderSkills() {
    const skillsGrid = document.getElementById('skills-grid');
    if (skillsGrid) {
      const colorMap = {
        emerald: 'marker-graphite',
        sky: 'marker-slate',
        amber: 'marker-stone',
        violet: 'marker-steel'
      };
      skillsGrid.innerHTML = (data.skills.groups || [])
        .map(
          (group) => `
          <article class="card skill-card sheen-surface">
            <div class="skill-card-head">
              <div class="skill-card-head-left">
                <span class="skill-marker ${colorMap[group.color] || 'marker-graphite'}" aria-hidden="true"></span>
                <h3>${escapeHtml(group.title)}</h3>
              </div>
              <span class="skill-hint">Clic para filtrar</span>
            </div>
            <ul class="tag-list">
              ${(group.items || [])
              .map(
                (item) => `
                <li>
                  <button type="button" class="skill-tag-btn" data-skill="${escapeHtml(item)}">${escapeHtml(item)}</button>
                </li>
              `
              )
              .join('')}
            </ul>
          </article>
        `
        )
        .join('');

      skillsGrid.querySelectorAll('.skill-tag-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const skill = btn.getAttribute('data-skill') || '';
          const matchingCount = data.projects.filter((p) => matchesSkillFilter(p, skill)).length;
          if (matchingCount === 0) {
            showToast(`Sin proyectos etiquetados directamente con "${skill}"`);
            return;
          }

          activeTechFilter = activeTechFilter === skill ? '' : skill;
          activeCategoryFilter = 'all';

          const filterButtons = document.querySelectorAll('.filter-btn');
          filterButtons.forEach((b) => {
            const isAll = b.getAttribute('data-filter') === 'all';
            b.classList.toggle('active', isAll);
            b.setAttribute('aria-selected', String(isAll));
          });

          updateSkillTagStates();
          renderProjects();
          document.getElementById('proyectos')?.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth'
          });
        });
      });
    }

    const softList = document.getElementById('soft-skills-list');
    if (softList) {
      softList.innerHTML = (data.skills.softSkills || [])
        .map((skill) => `<li>${escapeHtml(skill)}</li>`)
        .join('');
    }
  }

  function renderExperience() {
    const timeline = document.getElementById('experience-timeline');
    if (!timeline) return;
    timeline.innerHTML = `
      <div class="timeline-progress" id="timeline-progress" aria-hidden="true"></div>
      ${(data.experience || [])
        .map(
          (exp) => `
          <article class="timeline-item">
            <div class="timeline-marker" aria-hidden="true"></div>
            <div class="card timeline-card">
              <div class="timeline-head">
                <div>
                  <h3>${escapeHtml(exp.role)}</h3>
                  <p class="timeline-org">${escapeHtml(exp.organization)}</p>
                </div>
                <span class="timeline-date">${escapeHtml(exp.period)}</span>
              </div>
              <ul class="timeline-bullets">
                ${(exp.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
              </ul>
            </div>
          </article>
        `
        )
        .join('')}
    `;
  }

  function renderEducationAndLanguages() {
    const eduList = document.getElementById('education-list');
    if (eduList) {
      eduList.innerHTML = (data.education || [])
        .map(
          (edu) => `
          <article class="card edu-card">
            <span class="edu-date">${escapeHtml(edu.period)}</span>
            <h4>${escapeHtml(edu.title)}</h4>
            <p class="edu-inst">${escapeHtml(edu.institution)}</p>
            <p class="edu-desc">${escapeHtml(edu.description)}</p>
          </article>
        `
        )
        .join('');
    }

    const langList = document.getElementById('languages-list');
    if (langList) {
      langList.innerHTML = (data.languages || [])
        .map(
          (lang) => `
          <div class="lang-row">
            <div>
              <strong>${escapeHtml(lang.name)}</strong>
              <span>${escapeHtml(lang.description)}</span>
            </div>
            <span class="lang-badge">${escapeHtml(lang.level)}</span>
          </div>
        `
        )
        .join('');
    }
  }

  function renderCourses() {
    const coursesGrid = document.getElementById('courses-grid');
    if (!coursesGrid) return;

    coursesGrid.innerHTML = (data.courses || [])
      .map((course) => {
        const behavior = getCertificateBehavior(course);
        const topHtml = `
          <div class="course-card-top">
            <span class="course-year">${escapeHtml(course.year)}</span>
            ${behavior.type === 'external-link'
            ? '<span class="course-cert-badge">Ver certificado ↗</span>'
            : behavior.type !== 'none'
              ? '<span class="course-cert-badge">Ver vista previa</span>'
              : ''
          }
          </div>
          <h4>${escapeHtml(course.title)}</h4>
          <p>${escapeHtml(course.provider)}</p>
        `;

        if (behavior.type === 'external-link') {
          return `
            <a
              href="${escapeHtml(behavior.externalUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="card course-card course-card-interactive sheen-surface"
              title="Abrir certificado de ${escapeHtml(course.title)} en nueva pestaña"
            >
              ${topHtml}
            </a>
          `;
        }

        if (behavior.type !== 'none') {
          return `
            <button
              type="button"
              class="card course-card course-card-interactive sheen-surface open-cert-btn"
              data-course-id="${escapeHtml(course.id)}"
              title="Visualizar certificado de ${escapeHtml(course.title)}"
            >
              ${topHtml}
            </button>
          `;
        }

        return `
          <article class="card course-card">
            ${topHtml}
          </article>
        `;
      })
      .join('');

    coursesGrid.querySelectorAll('.open-cert-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-course-id');
        const course = data.courses.find((item) => item.id === id);
        if (course) openCertificateModal(course);
      });
    });
  }

  function openRecognitionModal(item) {
    const behavior = getCertificateBehavior({
      previewImage: item.previewImage,
      certificateUrl: item.documentUrl,
      displayMode: item.displayMode
    });
    let previewHtml = '';

    if (behavior.type === 'modal-image') {
      previewHtml = `
        <div class="cert-preview-frame">
          <img class="recognition-preview-img" src="${escapeHtml(behavior.previewSrc)}" alt="${escapeHtml(item.title)}" />
        </div>
      `;
    } else if (behavior.type === 'modal-pdf') {
      previewHtml = `
        <div class="cert-preview-frame">
          <iframe class="cert-preview-pdf" src="${escapeHtml(behavior.previewSrc)}" title="Documento de ${escapeHtml(item.title)}"></iframe>
        </div>
        <p class="cert-iframe-notice">Si tu navegador no muestra el PDF incrustado, usa el botón para abrirlo directamente.</p>
      `;
    } else if (behavior.type === 'modal-embed') {
      previewHtml = `
        <div class="cert-preview-frame">
          <iframe class="cert-preview-pdf" src="${escapeHtml(behavior.previewSrc)}" title="${escapeHtml(item.title)}" referrerpolicy="no-referrer"></iframe>
        </div>
        <p class="cert-iframe-notice">Si el proveedor bloquea la vista incrustada, abre el documento oficial en una nueva pestaña.</p>
      `;
    }

    const externalAction = behavior.externalUrl
      ? `<a href="${escapeHtml(behavior.externalUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Abrir documento oficial ↗</a>`
      : '';

    const kickerParts = [item.kind, item.issuer, item.year].filter(Boolean);

    showModalWithHtml(`
      <span class="modal-kicker">${escapeHtml(kickerParts.join(' · '))}</span>
      <h2 class="modal-title" id="modal-title">${escapeHtml(item.title)}</h2>
      ${item.description ? `<p class="modal-desc">${escapeHtml(item.description)}</p>` : ''}
      ${previewHtml}
      <div class="modal-footer">
        ${externalAction}
        <button type="button" class="btn btn-ghost" id="modal-dismiss-btn">Cerrar</button>
      </div>
    `);
  }

  function renderRecognitions() {
    const block = document.getElementById('recognitions-block');
    const heading = document.getElementById('recognitions-heading');
    const grid = document.getElementById('recognitions-grid');
    if (!block || !grid) return;

    const rec = data.recognitions;
    const activeItems = rec && rec.enabled && Array.isArray(rec.items)
      ? rec.items.filter((item) => item && item.enabled)
      : [];

    if (!activeItems.length) {
      block.hidden = true;
      grid.innerHTML = '';
      return;
    }

    block.hidden = false;
    if (heading) {
      heading.textContent = rec.sectionTitle || 'Reconocimientos, Becas y Cartas';
    }

    grid.innerHTML = activeItems
      .map((item) => {
        const behavior = getCertificateBehavior({
          previewImage: item.previewImage,
          certificateUrl: item.documentUrl,
          displayMode: item.displayMode
        });

        const badgeLabel = behavior.type === 'external-link'
          ? 'Ver enlace ↗'
          : behavior.type !== 'none'
            ? 'Ver documento'
            : '';

        const innerHtml = `
          <div class="recognition-card-top">
            <div class="recognition-meta-left">
              ${item.kind ? `<span class="recognition-kind-badge">${escapeHtml(item.kind)}</span>` : ''}
              ${item.year ? `<span class="course-year">${escapeHtml(item.year)}</span>` : ''}
            </div>
            ${badgeLabel ? `<span class="course-cert-badge">${badgeLabel}</span>` : ''}
          </div>
          <h4>${escapeHtml(item.title)}</h4>
          ${item.issuer ? `<p class="recognition-issuer">${escapeHtml(item.issuer)}</p>` : ''}
          ${item.description ? `<p class="recognition-desc">${escapeHtml(item.description)}</p>` : ''}
        `;

        if (behavior.type === 'external-link') {
          return `
            <a
              href="${escapeHtml(behavior.externalUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="card recognition-card recognition-card-interactive sheen-surface"
              title="Abrir ${escapeHtml(item.title)} en nueva pestaña"
            >
              ${innerHtml}
            </a>
          `;
        }

        if (behavior.type !== 'none') {
          return `
            <button
              type="button"
              class="card recognition-card recognition-card-interactive sheen-surface open-recognition-btn"
              data-recognition-id="${escapeHtml(item.id)}"
              title="Visualizar ${escapeHtml(item.title)}"
            >
              ${innerHtml}
            </button>
          `;
        }

        return `
          <article class="card recognition-card">
            ${innerHtml}
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('.open-recognition-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-recognition-id');
        const found = activeItems.find((entry) => entry.id === id);
        if (found) openRecognitionModal(found);
      });
    });
  }

  function renderContactAndFooter() {
    const p = data.profile;
    const contactEl = document.getElementById('contact-section');
    if (contactEl) {
      const safeLinkedin = sanitizeUrl(p.linkedin);
      const safeGithub = sanitizeUrl(p.github);
      const relocationText = p.relocation ? ' · Dispuesto a reubicación' : '';
      const cleanTel = String(p.phone || '').replace(/[^\d+]/g, '');

      contactEl.innerHTML = `
        <div class="contact-intro">
          <span class="section-kicker">06 — Contacto</span>
          <h2 class="section-title">${escapeHtml(p.contactHeadline || '¿Buscas un Desarrollador Java Full Stack Jr.?')}</h2>
          <p>${escapeHtml(p.contactDescription || '')}</p>
        </div>

        <div class="contact-actions-grid">
          <div class="contact-item">
            <span class="contact-label">Correo electrónico</span>
            <div class="contact-value-row">
              <a href="mailto:${escapeHtml(p.email)}" class="contact-link">${escapeHtml(p.email)}</a>
              <button type="button" class="copy-btn" data-copy="${escapeHtml(p.email)}" aria-label="Copiar correo electrónico">Copiar</button>
            </div>
          </div>

          <div class="contact-item">
            <span class="contact-label">Teléfono / WhatsApp</span>
            <div class="contact-value-row">
              <a href="tel:${escapeHtml(cleanTel)}" class="contact-link">${escapeHtml(p.phone)}</a>
              <button type="button" class="copy-btn" data-copy="${escapeHtml(p.phone)}" aria-label="Copiar número telefónico">Copiar</button>
            </div>
          </div>

          <div class="contact-item">
            <span class="contact-label">Ubicación</span>
            <p class="contact-plain">${escapeHtml(p.location)}${escapeHtml(relocationText)}</p>
          </div>

          <div class="contact-item">
            <span class="contact-label">Perfiles Profesionales</span>
            <div class="contact-socials">
              ${safeLinkedin ? `<a href="${escapeHtml(safeLinkedin)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">LinkedIn ↗</a>` : ''}
              ${safeGithub ? `<a href="${escapeHtml(safeGithub)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">GitHub ↗</a>` : ''}
            </div>
          </div>
        </div>
      `;

      contactEl.querySelectorAll('.copy-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const value = btn.getAttribute('data-copy');
          if (value) copyText(value, `Copiado al portapapeles: ${value}`);
        });
      });
    }

    const footerCopy = document.getElementById('footer-copy');
    if (footerCopy) {
      footerCopy.innerHTML = `© <span id="current-year">${new Date().getFullYear()}</span> <strong>${escapeHtml(p.fullName)}</strong> · ${escapeHtml(p.role)}`;
    }
  }

  // Smooth Animated Modal Management
  let lastFocusedEl = null;
  let modalCloseTimer = null;
  let modalCleanup = null;

  function runModalCleanup() {
    if (typeof modalCleanup === 'function') {
      const fn = modalCleanup;
      modalCleanup = null;
      fn();
    }
  }

  function showModalWithHtml(innerHtml) {
    if (!modalBackdrop || !modalBody) return;
    runModalCleanup();
    clearTimeout(modalCloseTimer);
    lastFocusedEl = document.activeElement;
    modalBody.innerHTML = innerHtml;
    modalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';

    if (prefersReducedMotion) {
      modalBackdrop.classList.add('is-open');
    } else {
      requestAnimationFrame(() => {
        modalBackdrop.classList.add('is-open');
      });
    }

    modalCloseBtn?.focus();
    document.getElementById('modal-dismiss-btn')?.addEventListener('click', closeModal);
  }

  function openProjectModal(project) {
    const safeUrl = sanitizeUrl(project.url);
    const safeGithub = sanitizeUrl(project.githubProfileUrl);

    const normalizedCarousel = typeof window.normalizeProjectCarousel === 'function'
      ? window.normalizeProjectCarousel(project)
      : { carouselEnabled: Boolean(project.carouselEnabled), carouselImages: Array.isArray(project.carouselImages) ? project.carouselImages : [] };

    const slides = normalizedCarousel.carouselEnabled
      ? normalizedCarousel.carouselImages
          .map((item) => ({
            url: sanitizeUrl(item.url, true),
            caption: String(item.caption ?? '').trim()
          }))
          .filter((item) => Boolean(item.url))
      : [];

    const hasMultiple = slides.length > 1;
    const carouselSection = slides.length > 0
      ? `
        <div class="project-carousel" id="project-carousel" role="region" aria-roledescription="carrusel" aria-label="Imágenes de resultados de ${escapeHtml(project.title)}">
          <div class="carousel-header">
            <span class="carousel-kicker">Resultados del proyecto</span>
            <div class="carousel-header-right">
              <span class="carousel-counter" id="carousel-counter">1 / ${slides.length}</span>
              <button type="button" class="carousel-zoom-btn" id="carousel-zoom-btn" aria-label="Ampliar imagen actual">Ampliar ⤢</button>
            </div>
          </div>
          <div class="carousel-stage" id="carousel-stage">
            <div class="carousel-track" id="carousel-track">
              ${slides
                .map(
                  (slide, i) => `
                  <div class="carousel-slide" data-slide-idx="${i}">
                    <img class="carousel-slide-img" src="${escapeHtml(slide.url)}" alt="${escapeHtml(slide.caption || `Resultado ${i + 1} de ${project.title}`)}" loading="${i === 0 ? 'eager' : 'lazy'}" />
                  </div>
                `
                )
                .join('')}
            </div>
            ${hasMultiple ? `
              <button type="button" class="carousel-nav-btn prev" id="carousel-prev-btn" aria-label="Imagen anterior">‹</button>
              <button type="button" class="carousel-nav-btn next" id="carousel-next-btn" aria-label="Imagen siguiente">›</button>
            ` : ''}
          </div>
          <p class="carousel-caption" id="carousel-caption" ${slides[0].caption ? '' : 'hidden'}>${escapeHtml(slides[0].caption)}</p>
          ${hasMultiple ? `
            <div class="carousel-dots" role="tablist" aria-label="Seleccionar imagen">
              ${slides
                .map(
                  (_, i) => `<button type="button" class="carousel-dot ${i === 0 ? 'is-active' : ''}" data-dot-idx="${i}" role="tab" aria-selected="${i === 0}" aria-label="Ir a imagen ${i + 1}"></button>`
                )
                .join('')}
            </div>
          ` : ''}
        </div>
      `
      : '';

    const unicodeSection = project.hasUnicodeDemo
      ? `
        <div class="unicode-sandbox">
          <label for="unicode-demo-input">Prueba en vivo — Conversor a Versalitas Unicode</label>
          <input id="unicode-demo-input" class="unicode-input" type="text" value="Yoel Hernandez Dev" placeholder="Escribe texto aquí..." />
          <div class="unicode-output-row">
            <span class="unicode-output" id="unicode-demo-output">${escapeHtml(toSmallCaps('Yoel Hernandez Dev'))}</span>
            <button type="button" class="copy-btn" id="copy-unicode-btn">Copiar</button>
          </div>
        </div>
      `
      : '';

    const primaryAction = safeUrl
      ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Abrir sitio en vivo ↗</a>`
      : safeGithub
        ? `<a href="${escapeHtml(safeGithub)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Ver perfil en GitHub ↗</a>`
        : '';

    showModalWithHtml(`
      <span class="modal-kicker">${escapeHtml(project.deployLabel)} · ${escapeHtml(project.period)}</span>
      <h2 class="modal-title" id="modal-title">${escapeHtml(project.title)}</h2>
      <div class="modal-deploy-note">${escapeHtml(project.deployNote)}</div>
      ${carouselSection}
      <p class="modal-desc">${escapeHtml(project.summary)}</p>
      <ul class="modal-highlights">
        ${(project.highlights || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>
      ${unicodeSection}
      <ul class="project-tags">
        ${(project.tech || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}
      </ul>
      <div class="modal-footer">
        ${primaryAction}
        <button type="button" class="btn btn-ghost" id="modal-dismiss-btn">Cerrar</button>
      </div>
    `);

    if (slides.length > 0) {
      let currentSlide = 0;
      const track = document.getElementById('carousel-track');
      const counter = document.getElementById('carousel-counter');
      const captionEl = document.getElementById('carousel-caption');
      const stage = document.getElementById('carousel-stage');
      const dots = Array.from(document.querySelectorAll('#project-carousel .carousel-dot'));
      let lightboxEl = null;

      function updateCarousel(nextIdx) {
        currentSlide = (nextIdx + slides.length) % slides.length;
        if (track) {
          track.style.transform = `translate3d(-${currentSlide * 100}%, 0, 0)`;
        }
        if (counter) {
          counter.textContent = `${currentSlide + 1} / ${slides.length}`;
        }
        if (captionEl) {
          const cap = slides[currentSlide].caption;
          captionEl.textContent = cap;
          captionEl.hidden = !cap;
        }
        dots.forEach((dot, i) => {
          const active = i === currentSlide;
          dot.classList.toggle('is-active', active);
          dot.setAttribute('aria-selected', String(active));
        });

        if (lightboxEl) {
          const lbImg = lightboxEl.querySelector('.carousel-lightbox-img');
          const lbText = lightboxEl.querySelector('.carousel-lightbox-caption');
          const lbCount = lightboxEl.querySelector('.carousel-lightbox-count');
          if (lbImg) {
            lbImg.setAttribute('src', slides[currentSlide].url);
            lbImg.setAttribute('alt', slides[currentSlide].caption || `Resultado ${currentSlide + 1} de ${project.title}`);
          }
          if (lbText) {
            lbText.textContent = slides[currentSlide].caption || '';
          }
          if (lbCount) {
            lbCount.textContent = `${currentSlide + 1} / ${slides.length}`;
          }
        }
      }

      function closeLightbox() {
        if (lightboxEl) {
          lightboxEl.remove();
          lightboxEl = null;
        }
      }

      function openLightbox() {
        closeLightbox();
        const lb = document.createElement('div');
        lb.id = 'carousel-lightbox';
        lb.className = 'carousel-lightbox';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        lb.setAttribute('aria-label', 'Vista ampliada de imagen');
        lb.innerHTML = `
          <button type="button" class="carousel-lightbox-close" aria-label="Cerrar vista ampliada">×</button>
          ${hasMultiple ? '<button type="button" class="carousel-nav-btn prev" aria-label="Imagen anterior">‹</button>' : ''}
          <img class="carousel-lightbox-img" src="${escapeHtml(slides[currentSlide].url)}" alt="${escapeHtml(slides[currentSlide].caption || `Resultado ${currentSlide + 1} de ${project.title}`)}" />
          ${hasMultiple ? '<button type="button" class="carousel-nav-btn next" aria-label="Imagen siguiente">›</button>' : ''}
          <div class="carousel-lightbox-bar">
            <span class="carousel-lightbox-count">${currentSlide + 1} / ${slides.length}</span>
            <span class="carousel-lightbox-caption">${escapeHtml(slides[currentSlide].caption || '')}</span>
          </div>
        `;
        lb.addEventListener('click', (e) => {
          if (e.target === lb) closeLightbox();
        });
        lb.querySelector('.carousel-lightbox-close')?.addEventListener('click', closeLightbox);
        lb.querySelector('.carousel-nav-btn.prev')?.addEventListener('click', () => updateCarousel(currentSlide - 1));
        lb.querySelector('.carousel-nav-btn.next')?.addEventListener('click', () => updateCarousel(currentSlide + 1));
        document.body.appendChild(lb);
        lightboxEl = lb;
      }

      // Graceful image error fallback
      document.querySelectorAll('#project-carousel .carousel-slide-img').forEach((img) => {
        img.addEventListener('error', () => {
          const parent = img.parentElement;
          if (!parent) return;
          img.style.display = 'none';
          if (!parent.querySelector('.carousel-slide-error')) {
            const err = document.createElement('div');
            err.className = 'carousel-slide-error';
            err.textContent = 'No se pudo cargar la imagen.';
            parent.appendChild(err);
          }
        });
      });

      document.getElementById('carousel-prev-btn')?.addEventListener('click', () => updateCarousel(currentSlide - 1));
      document.getElementById('carousel-next-btn')?.addEventListener('click', () => updateCarousel(currentSlide + 1));
      document.getElementById('carousel-zoom-btn')?.addEventListener('click', openLightbox);
      dots.forEach((dot) => {
        dot.addEventListener('click', () => {
          const idx = Number(dot.getAttribute('data-dot-idx'));
          if (!Number.isNaN(idx)) updateCarousel(idx);
        });
      });

      document.querySelectorAll('#project-carousel .carousel-slide').forEach((slideEl) => {
        slideEl.addEventListener('click', () => openLightbox());
      });

      let touchStartX = null;
      stage?.addEventListener(
        'touchstart',
        (e) => {
          touchStartX = e.touches && e.touches[0] ? e.touches[0].clientX : null;
        },
        { passive: true }
      );
      stage?.addEventListener(
        'touchend',
        (e) => {
          if (touchStartX === null || !hasMultiple) return;
          const endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : touchStartX;
          const delta = endX - touchStartX;
          touchStartX = null;
          if (Math.abs(delta) >= 40) {
            updateCarousel(delta < 0 ? currentSlide + 1 : currentSlide - 1);
          }
        },
        { passive: true }
      );

      const handleKeydown = (e) => {
        if (!modalBackdrop || modalBackdrop.hidden) return;
        const activeTag = document.activeElement?.tagName?.toLowerCase() || '';
        const isTyping = activeTag === 'input' || activeTag === 'textarea';
        if (e.key === 'Escape' && lightboxEl) {
          e.preventDefault();
          e.stopPropagation();
          closeLightbox();
          return;
        }
        if (isTyping || !hasMultiple) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          updateCarousel(currentSlide - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          updateCarousel(currentSlide + 1);
        }
      };

      document.addEventListener('keydown', handleKeydown);
      modalCleanup = () => {
        document.removeEventListener('keydown', handleKeydown);
        closeLightbox();
      };
    }

    const unicodeInput = document.getElementById('unicode-demo-input');
    const unicodeOutput = document.getElementById('unicode-demo-output');
    const copyUnicodeBtn = document.getElementById('copy-unicode-btn');

    unicodeInput?.addEventListener('input', (e) => {
      if (unicodeOutput) {
        unicodeOutput.textContent = toSmallCaps(e.target.value || '');
      }
    });

    copyUnicodeBtn?.addEventListener('click', () => {
      if (unicodeOutput?.textContent) {
        copyText(unicodeOutput.textContent, 'Texto en versalitas copiado');
      }
    });
  }

  function openCertificateModal(course) {
    const behavior = getCertificateBehavior(course);
    let previewHtml = '';

    if (behavior.type === 'modal-image') {
      previewHtml = `
        <div class="cert-preview-frame">
          <img class="cert-preview-img" src="${escapeHtml(behavior.previewSrc)}" alt="Certificado de ${escapeHtml(course.title)}" />
        </div>
      `;
    } else if (behavior.type === 'modal-pdf') {
      previewHtml = `
        <div class="cert-preview-frame">
          <iframe class="cert-preview-pdf" src="${escapeHtml(behavior.previewSrc)}" title="Certificado PDF de ${escapeHtml(course.title)}"></iframe>
        </div>
        <p class="cert-iframe-notice">Si tu navegador no muestra el PDF incrustado, usa el botón para abrirlo directamente.</p>
      `;
    } else if (behavior.type === 'modal-embed') {
      previewHtml = `
        <div class="cert-preview-frame">
          <iframe class="cert-preview-pdf" src="${escapeHtml(behavior.previewSrc)}" title="Certificado de ${escapeHtml(course.title)}" referrerpolicy="no-referrer"></iframe>
        </div>
        <p class="cert-iframe-notice">Si el proveedor bloquea la vista incrustada, abre el enlace oficial en una nueva pestaña.</p>
      `;
    }

    const externalAction = behavior.externalUrl
      ? `<a href="${escapeHtml(behavior.externalUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Abrir certificado oficial ↗</a>`
      : '';

    showModalWithHtml(`
      <span class="modal-kicker">${escapeHtml(course.provider)} · ${escapeHtml(course.year)}</span>
      <h2 class="modal-title" id="modal-title">${escapeHtml(course.title)}</h2>
      ${previewHtml}
      <div class="modal-footer">
        ${externalAction}
        <button type="button" class="btn btn-ghost" id="modal-dismiss-btn">Cerrar</button>
      </div>
    `);
  }

  function closeModal() {
    if (!modalBackdrop || modalBackdrop.hidden) return;
    runModalCleanup();
    modalBackdrop.classList.remove('is-open');
    document.body.style.overflow = '';

    const finishClose = () => {
      modalBackdrop.hidden = true;
      if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
        lastFocusedEl.focus();
      }
    };

    if (prefersReducedMotion) {
      finishClose();
    } else {
      clearTimeout(modalCloseTimer);
      modalCloseTimer = setTimeout(finishClose, 220);
    }
  }

  modalCloseBtn?.addEventListener('click', closeModal);
  modalBackdrop?.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) {
      closeModal();
    }
  });

  // Command Palette (Ctrl+K)
  function initCommandPalette() {
    const cmdTrigger = document.getElementById('cmd-trigger');
    const cmdBackdrop = document.getElementById('command-palette');
    const cmdInput = document.getElementById('cmd-input');
    const cmdResults = document.getElementById('cmd-results');
    const cmdCloseBtn = document.getElementById('cmd-close-btn');
    if (!cmdBackdrop || !cmdInput || !cmdResults) return;

    let cmdCloseTimer = null;
    let cmdLastFocus = null;
    let selectedIndex = 0;

    function buildCommandItems() {
      const items = [];

      (data.projects || []).forEach((proj) => {
        items.push({
          title: proj.title,
          meta: `Proyecto · ${proj.deployLabel}`,
          keywords: `${proj.title} ${(proj.tech || []).join(' ')} ${proj.deployLabel} ${proj.category}`,
          run: () => openProjectModal(proj)
        });
      });

      (data.courses || []).forEach((course) => {
        const behavior = getCertificateBehavior(course);
        items.push({
          title: course.title,
          meta: `${course.provider} · ${course.year}`,
          keywords: `${course.title} ${course.provider} certificado curso`,
          run: () => {
            if (behavior.type === 'external-link') {
              window.open(behavior.externalUrl, '_blank', 'noopener,noreferrer');
            } else if (behavior.type !== 'none') {
              openCertificateModal(course);
            } else {
              document.getElementById('educacion')?.scrollIntoView({
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
              });
            }
          }
        });
      });

      if (data.recognitions?.enabled && Array.isArray(data.recognitions.items)) {
        data.recognitions.items
          .filter((item) => item && item.enabled)
          .forEach((item) => {
            const behavior = getCertificateBehavior({
              previewImage: item.previewImage,
              certificateUrl: item.documentUrl,
              displayMode: item.displayMode
            });
            items.push({
              title: item.title,
              meta: `${item.kind || 'Reconocimiento'} · ${item.issuer || item.year || ''}`,
              keywords: `${item.title} ${item.kind} ${item.issuer} ${item.description} reconocimiento beca carta`,
              run: () => {
                if (behavior.type === 'external-link') {
                  window.open(behavior.externalUrl, '_blank', 'noopener,noreferrer');
                } else if (behavior.type !== 'none') {
                  openRecognitionModal(item);
                } else {
                  document.getElementById('recognitions-block')?.scrollIntoView({
                    behavior: prefersReducedMotion ? 'auto' : 'smooth'
                  });
                }
              }
            });
          });
      }

      const sections = [
        ['Perfil profesional', '#perfil'],
        ['Proyectos realizados', '#proyectos'],
        ['Habilidades técnicas', '#habilidades'],
        ['Experiencia laboral', '#experiencia'],
        ['Educación y cursos', '#educacion'],
        ['Contacto directo', '#contacto']
      ];
      sections.forEach(([label, hash]) => {
        items.push({
          title: `Ir a ${label}`,
          meta: 'Sección',
          keywords: `ir seccion ${label}`,
          run: () => {
            document.querySelector(hash)?.scrollIntoView({
              behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
          }
        });
      });

      items.push(
        {
          title: `Copiar correo (${data.profile.email})`,
          meta: 'Acción',
          keywords: 'copiar correo email contacto',
          run: () => copyText(data.profile.email, `Copiado: ${data.profile.email}`)
        },
        {
          title: `Copiar teléfono (${data.profile.phone})`,
          meta: 'Acción',
          keywords: 'copiar telefono whatsapp contacto',
          run: () => copyText(data.profile.phone, `Copiado: ${data.profile.phone}`)
        },
        {
          title: 'Cambiar tema Claro / Oscuro',
          meta: 'Tema',
          keywords: 'tema claro oscuro dark light',
          run: toggleTheme
        },
        {
          title: 'Imprimir o guardar CV en PDF',
          meta: 'Acción',
          keywords: 'imprimir pdf cv curriculum',
          run: () => window.print()
        }
      );

      return items;
    }

    let currentMatches = [];

    function renderCmdList() {
      const q = cmdInput.value.trim().toLowerCase();
      const all = buildCommandItems();
      currentMatches = q
        ? all.filter((item) => item.keywords.toLowerCase().includes(q) || item.title.toLowerCase().includes(q))
        : all.slice(0, 10);

      if (selectedIndex >= currentMatches.length) {
        selectedIndex = 0;
      }

      if (!currentMatches.length) {
        cmdResults.innerHTML = '<li class="cmd-empty">Sin resultados para esa búsqueda.</li>';
        return;
      }

      cmdResults.innerHTML = currentMatches
        .map(
          (item, idx) => `
          <li class="cmd-item ${idx === selectedIndex ? 'is-selected' : ''}" role="option" aria-selected="${idx === selectedIndex}" data-cmd-idx="${idx}">
            <span class="cmd-item-title">${escapeHtml(item.title)}</span>
            <span class="cmd-item-meta">${escapeHtml(item.meta)}</span>
          </li>
        `
        )
        .join('');

      cmdResults.querySelectorAll('.cmd-item').forEach((li) => {
        li.addEventListener('click', () => {
          const idx = Number(li.getAttribute('data-cmd-idx'));
          const chosen = currentMatches[idx];
          if (chosen) {
            closeCmdPalette();
            chosen.run();
          }
        });
      });
    }

    function openCmdPalette() {
      clearTimeout(cmdCloseTimer);
      cmdLastFocus = document.activeElement;
      cmdInput.value = '';
      selectedIndex = 0;
      renderCmdList();
      cmdBackdrop.hidden = false;
      if (prefersReducedMotion) {
        cmdBackdrop.classList.add('is-open');
      } else {
        requestAnimationFrame(() => cmdBackdrop.classList.add('is-open'));
      }
      cmdInput.focus();
    }

    function closeCmdPalette() {
      if (cmdBackdrop.hidden) return;
      cmdBackdrop.classList.remove('is-open');
      const finish = () => {
        cmdBackdrop.hidden = true;
        if (cmdLastFocus && typeof cmdLastFocus.focus === 'function') {
          cmdLastFocus.focus();
        }
      };
      if (prefersReducedMotion) {
        finish();
      } else {
        clearTimeout(cmdCloseTimer);
        cmdCloseTimer = setTimeout(finish, 180);
      }
    }

    cmdTrigger?.addEventListener('click', openCmdPalette);
    cmdCloseBtn?.addEventListener('click', closeCmdPalette);
    cmdBackdrop.addEventListener('click', (e) => {
      if (e.target === cmdBackdrop) closeCmdPalette();
    });

    cmdInput.addEventListener('input', () => {
      selectedIndex = 0;
      renderCmdList();
    });

    cmdInput.addEventListener('keydown', (e) => {
      if (!currentMatches.length) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = (selectedIndex + 1) % currentMatches.length;
        renderCmdList();
        cmdResults.querySelector('.cmd-item.is-selected')?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = (selectedIndex - 1 + currentMatches.length) % currentMatches.length;
        renderCmdList();
        cmdResults.querySelector('.cmd-item.is-selected')?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = currentMatches[selectedIndex];
        if (chosen) {
          closeCmdPalette();
          chosen.run();
        }
      }
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdBackdrop.hidden) {
          openCmdPalette();
        } else {
          closeCmdPalette();
        }
      } else if (e.key === 'Escape') {
        if (!cmdBackdrop.hidden) {
          closeCmdPalette();
        } else if (document.getElementById('carousel-lightbox')) {
          return;
        } else if (modalBackdrop && !modalBackdrop.hidden) {
          closeModal();
        }
      }
    });
  }

  // Choreographed Scroll, Depth & Tactile Pointer Effects
  function initMotionAndDepth() {
    const header = document.getElementById('site-header');
    const scrollProgress = document.getElementById('scroll-progress');
    const backToTop = document.getElementById('back-to-top');
    const heroCard = document.getElementById('yaml-card');

    let scrollScheduled = false;

    function updateScrollEffects() {
      scrollScheduled = false;
      const scrollY = window.scrollY || window.pageYOffset;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;

      if (scrollProgress) {
        scrollProgress.style.transform = `scaleX(${ratio})`;
      }
      if (header) {
        header.classList.toggle('is-scrolled', scrollY > 12);
      }
      if (backToTop) {
        backToTop.classList.toggle('is-visible', scrollY > 420);
      }

      // Clamped subtle Hero parallax on desktop once scrolled past initial load
      if (heroCard && !prefersReducedMotion && window.innerWidth > 1024 && scrollY > 20 && scrollY < 900) {
        const shift = Math.max(-10, Math.min(10, (scrollY / 600 - 0.15) * 16));
        heroCard.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
      } else if (heroCard) {
        heroCard.style.transform = '';
      }

      // Scroll-driven Experience Timeline rail
      const timeline = document.getElementById('experience-timeline');
      const timelineProgress = document.getElementById('timeline-progress');
      if (timeline && timelineProgress) {
        const rect = timeline.getBoundingClientRect();
        const triggerY = window.innerHeight * 0.68;
        const maxHeight = Math.max(0, rect.height - 28);
        const filled = Math.max(0, Math.min(maxHeight, triggerY - rect.top - 14));
        timelineProgress.style.height = `${filled}px`;

        timeline.querySelectorAll('.timeline-item').forEach((item) => {
          const itemRect = item.getBoundingClientRect();
          item.classList.toggle('is-passed', itemRect.top <= triggerY);
        });
      }

      // Clamped subtle vertical parallax on Portrait frame
      const portraitStage = document.getElementById('profile-portrait');
      if (portraitStage && !prefersReducedMotion && window.innerWidth > 900) {
        const rect = portraitStage.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          const centerDelta = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
          const shift = Math.max(-6, Math.min(6, centerDelta * 12));
          portraitStage.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
        }
      } else if (portraitStage) {
        portraitStage.style.transform = '';
      }
    }

    function scheduleScrollUpdate() {
      if (!scrollScheduled) {
        scrollScheduled = true;
        requestAnimationFrame(updateScrollEffects);
      }
    }

    window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
    window.addEventListener('resize', () => {
      scheduleScrollUpdate();
      updateFilterIndicator();
    });

    backToTop?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });

    updateScrollEffects();

    // Pointer Studio-Light Sheen & Damped 3D Micro-Tilt (Fine pointer & motion allowed)
    if (supportsFinePointer && !prefersReducedMotion) {
      document.addEventListener('pointermove', (e) => {
        const sheenTarget = e.target instanceof Element ? e.target.closest('.sheen-surface') : null;
        if (sheenTarget) {
          const rect = sheenTarget.getBoundingClientRect();
          sheenTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
          sheenTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
        }
      });

      if (heroCard) {
        let tiltRaf = null;
        let targetRx = 0;
        let targetRy = 0;

        heroCard.addEventListener('pointermove', (e) => {
          const codeWindow = document.getElementById('hero-code-window');
          if (!codeWindow) return;
          const rect = codeWindow.getBoundingClientRect();
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          targetRy = px * 5;
          targetRx = -py * 4.5;
          if (!tiltRaf) {
            tiltRaf = requestAnimationFrame(() => {
              tiltRaf = null;
              const cw = document.getElementById('hero-code-window');
              if (cw) {
                cw.style.transform = `rotateX(${targetRx.toFixed(2)}deg) rotateY(${targetRy.toFixed(2)}deg)`;
              }
            });
          }
        });

        heroCard.addEventListener('pointerleave', () => {
          const codeWindow = document.getElementById('hero-code-window');
          if (codeWindow) codeWindow.style.transform = '';
        });
      }

      // Multi-plane 3D micro-tilt & counter-parallax on Portrait Showcase (delegated for re-renders)
      const portraitStageEl = document.getElementById('profile-portrait');
      if (portraitStageEl) {
        let pTiltRaf = null;
        let pRx = 0;
        let pRy = 0;
        let pPx = 0;
        let pPy = 0;

        portraitStageEl.addEventListener('pointermove', (e) => {
          const portraitWrap = document.getElementById('portrait-frame-wrap');
          const portraitCard = portraitWrap?.querySelector('.portrait-card');
          if (!portraitWrap || !portraitCard) return;
          const rect = portraitWrap.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          pRy = nx * 8.5;
          pRx = -ny * 7.5;
          pPx = -nx * 18;
          pPy = -ny * 16;

          if (!pTiltRaf) {
            pTiltRaf = requestAnimationFrame(() => {
              pTiltRaf = null;
              const cw = document.getElementById('portrait-frame-wrap');
              const card = cw?.querySelector('.portrait-card');
              const backplate = cw?.querySelector('.portrait-backplate');
              if (card) {
                card.style.transform = `rotateX(${pRx.toFixed(2)}deg) rotateY(${pRy.toFixed(2)}deg)`;
              }
              if (backplate) {
                backplate.style.setProperty('--px', `${pPx.toFixed(1)}px`);
                backplate.style.setProperty('--py', `${pPy.toFixed(1)}px`);
              }
            });
          }
        });

        portraitStageEl.addEventListener('pointerleave', () => {
          const cw = document.getElementById('portrait-frame-wrap');
          const card = cw?.querySelector('.portrait-card');
          const backplate = cw?.querySelector('.portrait-backplate');
          if (card) card.style.transform = '';
          if (backplate) {
            backplate.style.setProperty('--px', '0px');
            backplate.style.setProperty('--py', '0px');
          }
        });
      }

      // Subtle magnetic response on primary buttons & icon buttons
      document.querySelectorAll('.btn-primary, .icon-btn').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
          const rect = el.getBoundingClientRect();
          const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 5;
          const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 4;
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        });
        el.addEventListener('pointerleave', () => {
          el.style.transform = '';
        });
      });
    }
  }

  let revealObserver = null;

  function observeReveals() {
    const revealEls = document.querySelectorAll('.reveal');
    revealEls.forEach((el, idx) => {
      el.style.setProperty('--stagger', String(idx % 5));
    });

    if ('IntersectionObserver' in window && !prefersReducedMotion) {
      if (!revealObserver) {
        revealObserver = new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.08 }
        );
      }
      revealEls.forEach((el) => {
        if (!el.classList.contains('is-visible')) {
          revealObserver.observe(el);
        }
      });
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  function renderAllSections() {
    renderHeroAndBrand();
    renderProfile();
    renderProjects();
    renderSkills();
    renderExperience();
    renderEducationAndLanguages();
    renderCourses();
    renderRecognitions();
    renderContactAndFooter();
    if (data.profile?.fullName && data.profile?.role) {
      document.title = `${data.profile.fullName} | ${data.profile.role}`;
    }
    observeReveals();
    requestAnimationFrame(updateFilterIndicator);
  }

  async function hydrateFromCloud() {
    try {
      const res = await fetch('/api/portfolio', { cache: 'no-store' });
      if (!res.ok) return;
      const payload = await res.json();
      if (!payload || typeof payload !== 'object') return;

      const currentJson = JSON.stringify(data);

      if (payload.exists && payload.data) {
        const merged = typeof window.mergePortfolioData === 'function'
          ? window.mergePortfolioData(payload.data)
          : payload.data;
        if (JSON.stringify(merged) !== currentJson) {
          data = merged;
          try {
            if (window.PORTFOLIO_STORAGE_KEY) {
              localStorage.setItem(window.PORTFOLIO_STORAGE_KEY, JSON.stringify(merged));
            }
          } catch {
            // Ignora errores de cuota en localStorage
          }
          renderAllSections();
        }
      } else if (!payload.exists) {
        const defaults = typeof window.mergePortfolioData === 'function'
          ? window.mergePortfolioData(null)
          : window.clonePortfolioData(window.PORTFOLIO_DEFAULT_DATA);
        try {
          if (window.PORTFOLIO_STORAGE_KEY) {
            localStorage.removeItem(window.PORTFOLIO_STORAGE_KEY);
          }
        } catch {
          // Ignora errores de almacenamiento
        }
        if (JSON.stringify(defaults) !== currentJson) {
          data = defaults;
          renderAllSections();
        }
      }
    } catch {
      // Sin conexión o en file:// local: conserva el render inicial
    }
  }

  // Render all dynamic sections
  renderAllSections();

  // Filter click handlers with sliding indicator
  const filterButtons = document.querySelectorAll('.filter-btn');
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategoryFilter = btn.getAttribute('data-filter') || 'all';
      activeTechFilter = '';
      updateSkillTagStates();

      filterButtons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      renderProjects();
    });
  });

  // Active Nav Link Observer
  const navLinks = document.querySelectorAll('.nav-desktop .nav-link');
  const sections = document.querySelectorAll('main section[id]');
  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }

  initCommandPalette();
  initMotionAndDepth();
  hydrateFromCloud();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      updateFilterIndicator();
    });
  }
});
