/**
 * Fuente única de datos para el portafolio de Yoel Hernández de Jesús.
 * Este archivo sirve como respaldo/estado inicial y puede actualizarse
 * mediante Netlify Blobs o reemplazarse directamente en el repositorio.
 */

window.PORTFOLIO_STORAGE_KEY = 'yoel-portfolio-data-v1';

window.PORTFOLIO_DEFAULT_DATA = {
  profile: {
    brandText: 'Yoel',
    brandMark: 'YH',
    brandIcon: 'img/brand-icon.png',
    name: 'Yoel',
    nameSecondLine: 'Hernández de Jesús',
    fullName: 'Yoel Hernández de Jesús',
    role: 'Desarrollador Java Full Stack Jr.',
    availability: 'Disponible · Dispuesto a reubicación · Estado de México',
    heroLeadHtml:
      'Construyo aplicaciones web escalables, e-Commerce, integraciones con APIs reales y soluciones impulsadas por IA y automatización. Sólida base en <strong>Java, Spring Boot, JavaScript</strong> y despliegues productivos en <strong>Netlify</strong> y <strong>Supabase</strong>.',
    aboutParagraphs: [
      'Desarrollador Java con sólida base en lógica de programación, POO y administración de servidores. Formado en Ingeniería en Sistemas Computacionales y potenciado mediante Bootcamp Java Full Stack, profundizando en arquitectura de software, bases de datos y herramientas de IA aplicada al desarrollo.',
      'Manejo de Java, Spring Boot, Git, JavaScript, MySQL, archivos YAML y automatización de procesos (Make.com), con experiencia desplegando proyectos web en Netlify e integrando plataformas como Supabase y la API de Tebex. Busco incorporarme a un equipo técnico como programador Java Jr., aportando mi capacidad para resolver errores lógicos, diseñar código limpio y colaborar en el ciclo de vida de aplicaciones escalables.'
    ],
    highlights: [
      {
        icon: '01',
        title: 'Despliegue Ágil & Cloud',
        description:
          'Ecosistema de aplicaciones web desplegadas principalmente en Netlify, con excepción de Yoyo Hub usando backend en Supabase.'
      },
      {
        icon: '02',
        title: 'IA Aplicada & Automatización',
        description:
          'Creación de productos con asistencia de IA/ML (SongYo, Lovable) y automatización de flujos con Make.com y APIs.'
      },
      {
        icon: '03',
        title: 'Rigor Operativo & Scrum',
        description:
          'Experiencia real optimizando líneas de producción industrial (KPIs y control de calidad) combinada con entregas iterativas bajo Scrum.'
      }
    ],
    location: 'Estado de México, México',
    relocation: true,
    email: 'yoel.hdz05@gmail.com',
    phone: '+52 5574542107',
    linkedin: 'https://www.linkedin.com/in/yoelhdz',
    github: 'https://github.com/yoelHDZ',
    englishLevel: 'B2',
    photoUrl: '',
    photoCaption: 'Estado de México · Java Full Stack Jr.',
    photoPosition: 'center top',
    yamlConfig: {
      backend: ['Java', 'Spring Boot', 'REST API'],
      frontend: ['HTML5', 'CSS3', 'JavaScript', 'Bootstrap'],
      dataCloud: ['MySQL', 'Supabase', 'Firebase'],
      deployPrimary: 'Netlify',
      deployYoyoHub: 'Supabase + Custom Deploy',
      automationAi: ['Make.com', 'Lovable', 'ML/AI', 'YAML']
    },
    contactHeadline: '¿Buscas un Desarrollador Java Full Stack Jr.?',
    contactDescription:
      'Disponible para integrarme a equipos técnicos, colaborar en proyectos web o backends Java/Spring Boot, y dispuesto a reubicación. Contáctame directamente por correo, teléfono o LinkedIn.'
  },

  projects: [
    {
      id: 'green-nova',
      title: 'Green-Nova — E-Commerce Full Stack',
      category: 'web',
      period: 'Abril 2026 - Julio 2026',
      deployLabel: 'Netlify',
      deployType: 'netlify',
      deployNote:
        'Desplegado en Netlify (frontend responsivo) conectado con lógica backend en Java y Spring Boot.',
      url: 'https://greennova.space/',
      githubProfileUrl: '',
      summary:
        'Aplicación integral de comercio electrónico desarrollada bajo Scrum (Generation México). Frontend responsivo con HTML, CSS, JavaScript y Bootstrap; backend con Java y Spring Boot.',
      highlights: [
        'Maquetación de interfaz responsiva y funcional con JavaScript, HTML, CSS y Bootstrap.',
        'Desarrollo backend con Java y Spring Boot aplicando lógica de negocio e integración de APIs.',
        'Gestión colaborativa bajo metodología Scrum con entregas continuas y control de versiones en Git.'
      ],
      tech: ['Java', 'Spring Boot', 'JavaScript', 'Bootstrap', 'REST API', 'Scrum', 'Netlify'],
      previewStyle: 'browser',
      previewTitle: 'greennova.space',
      previewBadge: 'En producción',
      previewSubtitle: 'Catálogo · Carrito · API Spring Boot',
      hasUnicodeDemo: false,
      carouselEnabled: false,
      carouselImages: []
    },
    {
      id: 'yoyohub',
      title: 'Yoyo Hub — Suscripciones Compartidas',
      category: 'web',
      period: 'Proyecto Web en Producción',
      deployLabel: 'Supabase · Deploy Propio',
      deployType: 'supabase',
      deployNote:
        'Excepción fuera de Netlify: plataforma construida con apoyo de Lovable (IA) y respaldada con Supabase para base de datos, autenticación y gestión de suscripciones.',
      url: 'https://yoyohub.shop/',
      githubProfileUrl: '',
      summary:
        'Página web de ventas y gestión de suscripciones compartidas sin complicaciones, creada con ayuda de Lovable e impulsada por Supabase.',
      highlights: [
        'Flujo claro de venta y adquisición de suscripciones compartidas orientado a conversión.',
        'Integración con Supabase como backend principal (base de datos y servicios cloud).',
        'Prototipado y desarrollo acelerado mediante IA aplicada (Lovable) con despliegue propio.'
      ],
      tech: ['Lovable (IA)', 'Supabase', 'Web App', 'Suscripciones'],
      previewStyle: 'browser',
      previewTitle: 'yoyohub.shop',
      previewBadge: 'Supabase DB',
      previewSubtitle: 'Planes compartidos · Gestión sin complicaciones',
      hasUnicodeDemo: false,
      carouselEnabled: false,
      carouselImages: []
    },
    {
      id: 'songyo',
      title: 'SongYo — App de Música con ML / IA',
      category: 'ai-data',
      period: 'Proyecto Privado',
      deployLabel: 'GitHub · Privado',
      deployType: 'private',
      deployNote:
        'Repositorio privado en GitHub (desarrollo de aplicación musical asistida por Machine Learning e Inteligencia Artificial).',
      url: '',
      githubProfileUrl: 'https://github.com/yoelHDZ',
      summary:
        'Aplicación de música creada con ayuda de Machine Learning e Inteligencia Artificial para recomendación inteligente y experiencia de reproducción.',
      highlights: [
        'Integración de capacidades de Machine Learning / IA para asistencia en la experiencia musical.',
        'Arquitectura modular mantenida en repositorio privado dentro de GitHub.',
        'Enfoque en lógica de recomendación, organización de pistas e interfaz centrada en el usuario.'
      ],
      tech: ['ML / IA', 'App de Música', 'GitHub Privado'],
      previewStyle: 'bars',
      previewTitle: 'SongYo ML',
      previewBadge: 'Audio IA',
      previewSubtitle: 'Recomendación inteligente',
      hasUnicodeDemo: false,
      carouselEnabled: false,
      carouselImages: []
    },
    {
      id: 'kpi-produccion',
      title: 'Dashboard KPI — Registro de Producción de Líneas',
      category: 'ai-data',
      period: 'Proyecto Web Operativo',
      deployLabel: 'Netlify',
      deployType: 'netlify',
      deployNote:
        'Desplegado en Netlify como herramienta ligera de registro, visualización y control de indicadores de líneas de producción.',
      url: '',
      githubProfileUrl: '',
      summary:
        'Página web tipo tablero KPI para el registro y seguimiento de producción de líneas industriales, facilitando el control de rendimiento y tiempos muertos.',
      highlights: [
        'Registro estructurado de ciclos, métricas por línea y cumplimiento de objetivos de manufactura.',
        'Visualización rápida de indicadores clave (KPIs) para detección temprana de desviaciones.',
        'Inspirado en experiencia real de planta industrial para optimizar eficiencia operativa.'
      ],
      tech: ['KPI & Métricas', 'JavaScript', 'HTML/CSS', 'Control de Producción', 'Netlify'],
      previewStyle: 'browser',
      previewTitle: 'KPI Producción',
      previewBadge: 'OEE · Líneas',
      previewSubtitle: 'Registro por turno · Eficiencia & Meta',
      hasUnicodeDemo: false,
      carouselEnabled: false,
      carouselImages: []
    },
    {
      id: 'pueblito-mayico',
      title: 'Pueblito Mayico — Tienda Minecraft (Tebex API)',
      category: 'minecraft',
      period: 'Proyecto en Producción',
      deployLabel: 'Netlify · Tebex API',
      deployType: 'tebex',
      deployNote:
        'Desplegado en Netlify e integrado en tiempo real con la API oficial de Tebex para automatizar ventas y entregas dentro del servidor Minecraft.',
      url: 'https://pueblitomayico.com/',
      githubProfileUrl: '',
      summary:
        'Despliegue de página web de ventas para servidor de Minecraft conectada con la API de Tebex, automatizando la compra y entrega de paquetes en el juego.',
      highlights: [
        'Integración directa con la API de Tebex para consultar paquetes, categorías y procesar compras.',
        'Diseño adaptado a la identidad visual de la comunidad Pueblito Mayico.',
        'Despliegue continuo y de alta disponibilidad mediante Netlify.'
      ],
      tech: ['Tebex API', 'JavaScript', 'HTML/CSS', 'Netlify', 'Minecraft Store'],
      previewStyle: 'browser',
      previewTitle: 'pueblitomayico.com',
      previewBadge: 'Tebex API',
      previewSubtitle: 'Rangos · Paquetes · Entrega automática',
      hasUnicodeDemo: false,
      carouselEnabled: false,
      carouselImages: []
    },
    {
      id: 'minecraft-servers',
      title: 'Desarrollo y Administración de Servidores Minecraft',
      category: 'minecraft',
      period: 'Infraestructura & Sistemas',
      deployLabel: 'Servidores · YAML',
      deployType: 'netlify',
      deployNote:
        'Administración integral de servidores Java/Minecraft: configuración en archivos YAML, optimización de rendimiento, permisos y balanceo de plugins.',
      url: '',
      githubProfileUrl: '',
      summary:
        'Diseño, montaje, configuración en YAML y optimización de servidores de Minecraft orientados a estabilidad, escalabilidad y experiencia de comunidad.',
      highlights: [
        'Configuración avanzada de plugins, permisos, economías y mecánicas mediante archivos YAML.',
        'Ajuste de rendimiento del servidor (TPS, memoria, prevención de cuellos de botella).',
        'Integración con tienda web (Tebex) y automatización de comandos operativos.'
      ],
      tech: ['Java', 'YAML', 'Servidores Minecraft', 'Optimización', 'Administración'],
      previewStyle: 'browser',
      previewTitle: 'server-config.yml',
      previewBadge: '20.0 TPS',
      previewSubtitle: 'plugins: [Tebex, LuckPerms, Core]',
      hasUnicodeDemo: false,
      carouselEnabled: false,
      carouselImages: []
    },
    {
      id: 'mapeo-unicode',
      title: 'Plataforma Web de Mapeo Unicode (TextosMC)',
      category: 'web',
      period: 'Octubre 2023 - Marzo 2024',
      deployLabel: 'Netlify',
      deployType: 'netlify',
      deployNote:
        'Desplegada en Netlify con infraestructura estática de alto rendimiento y costo de alojamiento cero.',
      url: 'https://rgbunicodemc.netlify.app/',
      githubProfileUrl: '',
      summary:
        'Herramienta web fluida para procesamiento, mapeo Unicode y conversión instantánea de texto a versalitas (small caps) lista para copiar.',
      highlights: [
        'Conversión instantánea de caracteres latinos a glifos Unicode en versalitas.',
        'Interfaz limpia y ligera en HTML, CSS y JavaScript sin dependencias pesadas.',
        'Infraestructura eficiente en Netlify con costo cero de mantenimiento y alojamiento.'
      ],
      tech: ['HTML5', 'CSS3', 'JavaScript', 'Unicode', 'Netlify'],
      previewStyle: 'unicode',
      previewTitle: 'ʏᴏᴇʟ · ᴛᴇxᴛᴏs ᴍᴄ',
      previewBadge: 'Unicode',
      previewSubtitle: 'Conversión a versalitas',
      hasUnicodeDemo: true,
      carouselEnabled: false,
      carouselImages: []
    },
    {
      id: 'sportshub',
      title: 'Hackathon: SPORTSHUB — Landing Page',
      category: 'hackathons',
      period: 'Mayo 2026 - Junio 2026',
      deployLabel: 'Hackathon · Scrum',
      deployType: 'netlify',
      deployNote:
        'Proyecto colaborativo de Hackathon desarrollado bajo marco Scrum (Sprint Plannings y Daily Stand-ups) con Git.',
      url: '',
      githubProfileUrl: '',
      summary:
        'Desarrollo de estructura semántica, interfaz visual responsiva y funcionalidades dinámicas en JavaScript para mejorar la experiencia de usuario.',
      highlights: [
        'Maquetación semántica y diseño responsivo adaptado a múltiples dispositivos.',
        'Funcionalidades dinámicas en JavaScript enfocadas en UX.',
        'Control de versiones en Git resolviendo conflictos y asegurando entregas por Sprint.'
      ],
      tech: ['HTML5', 'CSS3', 'JavaScript', 'Git', 'Scrum'],
      previewStyle: 'browser',
      previewTitle: 'SPORTSHUB',
      previewBadge: 'Sprint UX',
      previewSubtitle: 'Landing Page Semántica & Responsiva',
      hasUnicodeDemo: false,
      carouselEnabled: false,
      carouselImages: []
    },
    {
      id: 'agenda-java',
      title: 'Hackathon: Agenda Telefónica en Java',
      category: 'hackathons',
      period: 'Mayo 2026 - Junio 2026',
      deployLabel: 'Hackathon · Java',
      deployType: 'netlify',
      deployNote:
        'Aplicación modular en Java desarrollada en Generation México con pruebas unitarias/funcionales e integración en GitHub.',
      url: '',
      githubProfileUrl: '',
      summary:
        'Aplicación modular en Java para gestión de contactos con lógica central de control de capacidad, memoria y validación de espacios disponibles.',
      highlights: [
        'Programación Orientada a Objetos (POO) para gestión de contactos y validaciones de capacidad.',
        'Pruebas del sistema e integración continua de código en GitHub.',
        'Iteración ágil bajo Scrum para cumplir requerimientos técnicos del hackathon.'
      ],
      tech: ['Java', 'POO', 'GitHub', 'Scrum'],
      previewStyle: 'browser',
      previewTitle: 'AgendaService.java',
      previewBadge: 'POO',
      previewSubtitle: 'validarEspacio() · agregarContacto()',
      hasUnicodeDemo: false,
      carouselEnabled: false,
      carouselImages: []
    }
  ],

  skills: {
    groups: [
      {
        id: 'backend',
        title: 'Backend & Core',
        color: 'emerald',
        items: [
          'Java',
          'POO',
          'Spring Boot',
          'REST APIs',
          'Lógica de Programación',
          'Lógica de Automatización'
        ]
      },
      {
        id: 'frontend',
        title: 'Frontend & UI',
        color: 'sky',
        items: ['HTML5', 'CSS3', 'JavaScript', 'Bootstrap', 'Diseño Responsivo', 'Figma']
      },
      {
        id: 'data-cloud',
        title: 'Bases de Datos & Cloud',
        color: 'amber',
        items: ['MySQL', 'Supabase', 'Firebase', 'Netlify', 'Tebex API']
      },
      {
        id: 'ai-systems',
        title: 'IA, Automatización & Sistemas',
        color: 'violet',
        items: [
          'Make.com',
          'IA Aplicada (Lovable / ML)',
          'Git & GitHub',
          'Archivos YAML',
          'Servidores Minecraft',
          'Metodología SCRUM'
        ]
      }
    ],
    softSkills: [
      'Atención al detalle',
      'Adaptabilidad',
      'Liderazgo',
      'Resolución de problemas lógicos',
      'Comunicación efectiva'
    ]
  },

  experience: [
    {
      id: 'truper',
      role: 'Ajustador Herramentales',
      organization: 'Truper',
      period: 'Marzo 2024 – Marzo 2026',
      bullets: [
        'Maximicé la eficiencia de la línea de producción mediante el montaje y alineación precisa de herramentales de alta tolerancia.',
        'Calibré prensas de producción a través de ajustes finos parametrizados, logrando un incremento en el rendimiento operativo de los equipos.',
        'Supervisé los ciclos de manufactura asegurando el alineamiento total con los planos del área de diseño y las métricas de control de calidad.',
        'Mitigué tiempos muertos en la planta mediante la detección oportuna y corrección inmediata de anomalías mecánicas o técnicas.'
      ]
    },
    {
      id: 'unicode-exp',
      role: 'Desarrollador Web',
      organization: 'Plataforma Web de Mapeo Unicode',
      period: 'Octubre 2023 – Marzo 2024',
      bullets: [
        'Desarrollé una herramienta web fluida para el procesamiento y conversión de texto a versalitas, utilizando HTML y CSS.',
        'Desplegué la aplicación en Netlify, estableciendo una infraestructura de alta eficiencia que redujo los costos de mantenimiento y alojamiento a cero.'
      ]
    },
    {
      id: 'telesecundaria',
      role: 'Auxiliar de TI y Administrativo',
      organization: 'Telesecundaria Isidro Fabela',
      period: 'Febrero 2022 – Agosto 2022',
      bullets: [
        'Proporcioné soporte técnico y asesoría a la comunidad escolar (profesores y alumnos), resolviendo incidencias tecnológicas y facilitando la adopción de herramientas digitales.',
        'Ejecuté el mantenimiento preventivo y correctivo de equipos de cómputo (hardware y software), asegurando la continuidad y eficiencia de las operaciones tecnológicas de la institución.'
      ]
    },
    {
      id: 'cecytem',
      role: 'Técnico de soporte y Despliegue de sistemas',
      organization: 'CECYTEM Plantel Jilotepec',
      period: 'Junio 2017 – Diciembre 2017',
      bullets: [
        'Desplegué la arquitectura de red local para un salón de cómputo, realizando el cableado estructurado completo hacia el servidor principal.',
        'Instalé y aprovisioné software, controladores y sistemas operativos en las estaciones de trabajo bajo especificaciones técnicas.',
        'Configuré el enlace servidor-cliente para asegurar la distribución correcta de red y recursos en el laboratorio.',
        'Garanticé la continuidad operativa del aula mediante auditorías de rendimiento en hardware y conectividad.'
      ]
    }
  ],

  education: [
    {
      id: 'generation',
      period: 'Abril 2026 – Julio 2026',
      title: 'Bootcamp Desarrollador Java Full Stack Jr.',
      institution: 'Generation México',
      description:
        'Arquitectura de software, Java, Spring Boot, bases de datos, metodologías ágiles (Scrum) e IA aplicada al desarrollo.'
    },
    {
      id: 'tesji',
      period: 'Abril 2018 – Enero 2023',
      title: 'Ingeniería en Sistemas Computacionales',
      institution: 'Tecnológico de Estudios Superiores de Jilotepec (TESJI)',
      description:
        'Fundamentos de ingeniería de software, redes, sistemas operativos, bases de datos y programación orientada a objetos.'
    }
  ],

  languages: [
    {
      id: 'es',
      name: 'Español',
      description: 'Nativo',
      level: 'Nativo'
    },
    {
      id: 'en',
      name: 'Inglés',
      description: 'Lectura técnica, documentación y comunicación profesional',
      level: 'Nivel B2'
    }
  ],

  courses: [
    {
      id: 'intro-java',
      year: '2026',
      title: 'Introducción a Java',
      provider: 'Accenture',
      certificateUrl: '',
      previewImage: '',
      displayMode: 'auto'
    },
    {
      id: 'js-avanzado',
      year: '2026',
      title: 'JavaScript Avanzado',
      provider: 'LinkedIn Learning',
      certificateUrl:
        'https://www.linkedin.com/learning/certificates/30f1dba9f390a070d735870711679dd037df2785f03b2ae1df31772584118851?trk=share_certificate',
      previewImage: '',
      displayMode: 'auto'
    },
    {
      id: 'rest-api',
      year: '2026',
      title: 'Aprende REST API',
      provider: 'LinkedIn Learning',
      certificateUrl: '',
      previewImage: '',
      displayMode: 'auto'
    },
    {
      id: 'figma-avanzado',
      year: '2026',
      title: 'Figma Avanzado',
      provider: 'LinkedIn Learning',
      certificateUrl: '',
      previewImage: '',
      displayMode: 'auto'
    },
    {
      id: 'domina-js',
      year: '2026',
      title: 'Domina JavaScript',
      provider: 'LinkedIn Learning',
      certificateUrl: '',
      previewImage: '',
      displayMode: 'auto'
    },
    {
      id: 'nube-capacitate',
      year: '2022',
      title: 'Asesor de servicios de infraestructura en la nube',
      provider: 'Capacítate para el empleo',
      certificateUrl: '',
      previewImage: '',
      displayMode: 'auto'
    }
  ],

  recognitions: {
    enabled: false,
    sectionTitle: 'Reconocimientos, Becas y Cartas',
    items: [
      {
        id: 'bootcamp-carta',
        enabled: false,
        kind: 'Carta de presentación',
        year: '2026',
        title: 'Carta de presentación / Reconocimiento Bootcamp',
        issuer: 'Generation México',
        description:
          'Reconocimiento y carta de recomendación del Bootcamp Desarrollador Java Full Stack Jr.',
        documentUrl: '',
        previewImage: '',
        displayMode: 'auto'
      },
      {
        id: 'beca-santander',
        enabled: false,
        kind: 'Beca',
        year: '2026',
        title: 'Certificado de Beca Santander',
        issuer: 'Santander Open Academy',
        description:
          'Certificado de beca otorgada por mérito y formación técnica continua.',
        documentUrl: '',
        previewImage: '',
        displayMode: 'auto'
      }
    ]
  }
};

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
      id: String(item.id || `reconocimiento-${idx + 1}`).trim(),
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
