// ==========================================================================
// js/classifier.js — Motor Heurístico Inteligente de Clasificación
// ==========================================================================

export const BUILTIN_CATEGORIES = {
    'Todas': {
        icon: 'layers',
        color: '#4f46e5',
        builtIn: true
    },
    'Desarrollo y Tecnología': {
        icon: 'code-2',
        color: '#06b6d4',
        builtIn: true,
        domains: [
            'github.com', 'gitlab.com', 'bitbucket.org', 'stackoverflow.com', 'stackexchange.com',
            'developer.mozilla.org', 'mdn', 'npmjs.com', 'pypi.org', 'docker.com', 'vercel.com',
            'netlify.com', 'cloudflare.com', 'aws.amazon.com', 'openai.com', 'huggingface.co',
            'kaggle.com', 'leetcode.com', 'codepen.io', 'replit.com', 'dev.to', 'hashnode.com'
        ],
        keywords: [
            'github', 'gitlab', 'javascript', 'typescript', 'python', 'rust', 'golang', 'react',
            'vue', 'angular', 'tailwind', 'css', 'html', 'api', 'sdk', 'linux', 'ubuntu', 'git',
            'docker', 'kubernetes', 'sql', 'database', 'algorithm', 'algoritmo', 'programacion',
            'software', 'frontend', 'backend', 'machine learning', 'deep learning', 'llm', 'chatgpt'
        ]
    },
    'YouTube / Videos': {
        icon: 'play-circle',
        color: '#ef4444',
        builtIn: true,
        domains: ['youtube.com', 'youtu.be', 'vimeo.com', 'twitch.tv', 'tiktok.com', 'dailymotion.com'],
        keywords: ['youtube', 'youtu.be', 'video', 'playlist', 'livestream', 'stream', 'podcast', 'channel']
    },
    'Estudio y Ciencia': {
        icon: 'graduation-cap',
        color: '#10b981',
        builtIn: true,
        domains: [
            'brainly.lat', 'brainly.com', 'coursera.org', 'udemy.com', 'edx.org', 'khanacademy.org',
            'duolingo.com', 'scholar.google', 'springer.com', 'tandfonline.com', 'sciencedirect.com',
            'ieee.org', 'acm.org', 'researchgate.net', 'overleaf.com', 'wolframalpha.com', 'desmos.com'
        ],
        keywords: [
            'brainly', 'tarea', 'estudio', 'curso', 'universidad', 'facultad', 'matematica',
            'calculo', 'algebra', 'geometria', 'estadistica', 'fisica', 'quimica', 'topologia',
            'ecuacion', 'teorema', 'tesis', 'investigacion', 'academia', 'campus', 'aula', 'examen'
        ]
    },
    'Películas y Series': {
        icon: 'film',
        color: '#8b5cf6',
        builtIn: true,
        domains: [
            'netflix.com', 'disneyplus.com', 'max.com', 'hbomax.com', 'primevideo.com',
            'imdb.com', 'rottentomatoes.com', 'themoviedb.org', 'crunchyroll.com', 'myanimelist.net',
            'anilist.co', 'subdivx.com', 'opensubtitles.org'
        ],
        keywords: [
            'netflix', 'pelicula', 'peliculas', 'serie', 'series', 'cine', 'estreno', 'trailer',
            'anime', 'manga', 'crunchyroll', 'subtitulos', 'temporada', 'episodio', 'cuevana', 'pelis'
        ]
    },
    'Compras y Tiendas': {
        icon: 'shopping-bag',
        color: '#f59e0b',
        builtIn: true,
        domains: [
            'mercadolibre.com', 'mercadolibre.com.ve', 'amazon.com', 'amazon.es', 'ebay.com',
            'aliexpress.com', 'alibaba.com', 'temu.com', 'shein.com', 'epaenlinea.com',
            'walmart.com', 'bestbuy.com', 'newegg.com'
        ],
        keywords: [
            'mercadolibre', 'amazon', 'ebay', 'aliexpress', 'tienda', 'compra', 'comprar',
            'precio', 'oferta', 'descuento', 'carrito', 'envio', 'ferreteria', 'producto', 'shop', 'store'
        ]
    },
    'Lectura y Libros': {
        icon: 'book-open',
        color: '#0ea5e9',
        builtIn: true,
        domains: [
            'wikipedia.org', 'wikibooks.org', 'gutenberg.org', 'goodreads.com', 'wattpad.com',
            'medium.com', 'substack.com', 'archive.org', 'openlibrary.org', 'libgen', 'z-lib'
        ],
        keywords: [
            'wikipedia', 'wikibooks', 'gutenberg', 'libro', 'libros', 'ebook', 'lectura', 'novela',
            'ensayo', 'biografia', 'enciclopedia', 'revista', 'articulo', 'editorial', 'biblioteca'
        ]
    },
    'Documentos y PDFs': {
        icon: 'file-text',
        color: '#f43f5e',
        builtIn: true,
        domains: [
            'arxiv.org', 'drive.google.com', 'docs.google.com', 'dropbox.com', 'onedrive.live.com',
            'scribd.com', 'slideshare.net', 'issuu.com', 'notion.so', 'notion.site'
        ],
        keywords: [
            '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', 'arxiv', 'documento',
            'guia', 'manual', 'apuntes', 'diapositivas', 'paper', 'preprint', 'informe', 'report'
        ]
    },
    'Redes y Herramientas': {
        icon: 'compass',
        color: '#14b8a6',
        builtIn: true,
        domains: [
            'x.com', 'twitter.com', 'instagram.com', 'facebook.com', 'reddit.com', 'linkedin.com',
            'discord.com', 'telegram.org', 't.me', 'whatsapp.com', 'pinterest.com', 'canva.com',
            'figma.com', 'trello.com', 'translate.google.com', 'deepl.com', 'speedtest.net'
        ],
        keywords: [
            'linkedin', 'reddit', 'discord', 'telegram', 'canva', 'figma', 'traductor', 'converter',
            'herramienta', 'tool', 'dashboard', 'portal', 'correo', 'gmail', 'outlook'
        ]
    },
    '+18 / Adulto': {
        icon: 'flame',
        color: '#e11d48',
        builtIn: true,
        domains: [
            'xvideos.com', 'xnxx.com', 'beeg.com', 'pornhub.com', 'redtube.com', 'youporn.com',
            'xhamster.com', 'spankbang.com', 'nhentai.net', 'sukebei.nyaa.si', 'evilangel.com'
        ],
        keywords: [
            'xvideos', 'xnxx', 'pornhub', 'redtube', 'youporn', 'xhamster', 'nhentai', 'hentai',
            'porn', 'porno', 'xxx', 'nsfw', 'doujin', 'doujinshi', 'hardcore', 'creampie', 'erotic'
        ]
    },
    'Otros': {
        icon: 'globe',
        color: '#64748b',
        builtIn: true,
        domains: [],
        keywords: []
    }
};

/**
 * Normaliza texto eliminando tildes/diacríticos para coincidencias robustas
 */
function normalizeText(str) {
    return String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '');
}

/**
 * Extrae hostname limpio y extensión de archivo si existe
 */
function extractUrlSignals(url) {
    try {
        const parsed = new URL(url);
        const hostname = parsed.hostname.replace(/^www\./, '').toLowerCase();
        const pathname = parsed.pathname.toLowerCase();
        const extMatch = pathname.match(/\.([a-z0-9]{2,5})$/);
        const extension = extMatch ? `.${extMatch[1]}` : '';
        return { hostname, pathname, extension };
    } catch (e) {
        return { hostname: '', pathname: url.toLowerCase(), extension: '' };
    }
}

/**
 * Clasificador Inteligente Multi-Señal con Sistema de Puntuación Ponderada:
 * 1. Prioridad máxima a +18/Adulto por seguridad/privacidad.
 * 2. Evaluación de Clasificaciones Personalizadas del usuario (alta prioridad).
 * 3. Puntuación ponderada por:
 *    - Coincidencia exacta de dominio (+12 pts)
 *    - Extensión de archivo como .pdf / .epub (+10 pts)
 *    - Palabra clave en URL (+6 pts)
 *    - Palabra clave en Título (+5 pts)
 *    - Pista de la carpeta original en el archivo HTML importado (+4 pts)
 */
export function classifyBookmark({ title = '', url = '', folderPath = '' }, customCategories = {}) {
    const normTitle = normalizeText(title);
    const normUrl = normalizeText(url);
    const normFolder = normalizeText(folderPath);
    const combined = `${normTitle} ${normUrl} ${normFolder}`;
    const { hostname, extension } = extractUrlSignals(url);

    // 1. Filtro estricto +18 / Adulto primero para evitar falsos positivos
    const adultCfg = BUILTIN_CATEGORIES['+18 / Adulto'];
    if (
        adultCfg.domains.some(d => hostname === d || hostname.endsWith(`.${d}`)) ||
        adultCfg.keywords.some(kw => combined.includes(normalizeText(kw)))
    ) {
        return '+18 / Adulto';
    }

    let bestCategory = 'Otros';
    let bestScore = 0;

    // 2. Evaluar primero clasificaciones personalizadas del usuario (bono de prioridad +8)
    for (const [catName, cfg] of Object.entries(customCategories)) {
        let score = 0;
        const kws = Array.isArray(cfg.keywords) ? cfg.keywords : [];
        for (const rawKw of kws) {
            const kw = normalizeText(rawKw).trim();
            if (!kw) continue;
            if (hostname.includes(kw)) score += 12;
            else if (normUrl.includes(kw)) score += 9;
            else if (normTitle.includes(kw)) score += 8;
            else if (normFolder.includes(kw)) score += 6;
        }
        if (score > bestScore) {
            bestScore = score;
            bestCategory = catName;
        }
    }

    // 3. Evaluar categorías integradas del sistema
    for (const [catName, cfg] of Object.entries(BUILTIN_CATEGORIES)) {
        if (catName === 'Todas' || catName === 'Otros' || catName === '+18 / Adulto') continue;

        let score = 0;

        // Dominios conocidos
        if (cfg.domains && cfg.domains.some(d => hostname === d || hostname.endsWith(`.${d}`))) {
            score += 12;
        }

        // Extensiones directas (ej. .pdf)
        if (extension && cfg.keywords && cfg.keywords.includes(extension)) {
            score += 11;
        }

        // Palabras clave en URL, Título y Carpeta de origen
        if (cfg.keywords) {
            for (const rawKw of cfg.keywords) {
                const kw = normalizeText(rawKw);
                if (!kw) continue;
                if (normUrl.includes(kw)) score += 5;
                if (normTitle.includes(kw)) score += 4;
                if (normFolder.includes(kw)) score += 3;
            }
        }

        if (score > bestScore) {
            bestScore = score;
            bestCategory = catName;
        }
    }

    return bestScore >= 4 ? bestCategory : 'Otros';
}
