// ==========================================================================
// js/storage.js — Parser Netscape HTML con jerarquía de carpetas, LocalStorage y Exportación
// ==========================================================================

import { classifyBookmark } from './classifier.js';

const STORAGE_KEYS = {
    BOOKMARKS: 'smartmark_v2_bookmarks',
    CUSTOM_CATS: 'smartmark_v2_custom_categories',
    THEME: 'smartmark_theme',
    LANG: 'smartmark_lang'
};

export const DEFAULT_SAMPLE_HTML = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 ADD_DATE="1700000000">Desarrollo Web & IA</H3>
    <DL><p>
        <DT><A HREF="https://github.com/trending" ADD_DATE="1732550000">Trending Repositories on GitHub</A>
        <DT><A HREF="https://developer.mozilla.org/es/docs/Web/JavaScript" ADD_DATE="1732400000">Documentación de JavaScript | MDN Web Docs</A>
        <DT><A HREF="https://huggingface.co/models" ADD_DATE="1732100000">Hugging Face — Open Source AI Models & Datasets</A>
    </DL><p>
    <DT><H3 ADD_DATE="1700000000">Universidad y Papers</H3>
    <DL><p>
        <DT><A HREF="https://arxiv.org/pdf/1706.03762.pdf" ADD_DATE="1731800000">Attention Is All You Need — Transformer Architecture (PDF)</A>
        <DT><A HREF="https://brainly.lat/tarea/48291042" ADD_DATE="1731500000">Resolución de ecuaciones diferenciales paso a paso - Brainly.lat</A>
        <DT><A HREF="https://es.wikipedia.org/wiki/An%C3%A1lisis_num%C3%A9rico" ADD_DATE="1731200000">Análisis numérico - Wikipedia, la enciclopedia libre</A>
    </DL><p>
    <DT><H3 ADD_DATE="1700000000">Multimedia y Compras</H3>
    <DL><p>
        <DT><A HREF="https://www.youtube.com/playlist?list=PLillGF-RfqbYeckubW1z6" ADD_DATE="1730900000">Curso Completo de Arquitectura JavaScript - YouTube</A>
        <DT><A HREF="https://www.imdb.com/chart/top/" ADD_DATE="1730500000">Top 250 Mejores Películas de la Historia - IMDb</A>
        <DT><A HREF="https://listado.mercadolibre.com.ve/laptops-gamer" ADD_DATE="1730100000">Laptops Gamer y Estaciones de Trabajo | MercadoLibre</A>
        <DT><A HREF="https://www.figma.com/" ADD_DATE="1729800000">Figma: Collaborative Interface Design Tool</A>
    </DL><p>
</DL><p>`;

/**
 * Recorre recursivamente el árbol <DL>/<DT>/<H3>/<A> de Netscape Bookmarks
 * conservando el nombre de la carpeta original para mejorar la clasificación.
 */
export function parseBookmarksHTML(htmlString, customCategories = {}) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');
    const extracted = [];

    function walkList(dlElement, currentFolder = '') {
        if (!dlElement) return;
        const children = Array.from(dlElement.children);

        for (let i = 0; i < children.length; i++) {
            const node = children[i];
            if (node.tagName === 'DT') {
                const h3 = node.querySelector(':scope > h3');
                const anchor = node.querySelector(':scope > a');
                const nestedDl = node.querySelector(':scope > dl');

                if (h3) {
                    const folderName = h3.textContent.trim();
                    const nextPath = currentFolder ? `${currentFolder} / ${folderName}` : folderName;
                    if (nestedDl) {
                        walkList(nestedDl, nextPath);
                    } else if (children[i + 1] && children[i + 1].tagName === 'DL') {
                        walkList(children[i + 1], nextPath);
                    }
                } else if (anchor) {
                    const url = anchor.getAttribute('href') || anchor.getAttribute('HREF');
                    if (!url || url.startsWith('javascript:') || url.startsWith('place:')) continue;

                    const title = (anchor.textContent || url).trim();
                    const addDateRaw = anchor.getAttribute('add_date') || anchor.getAttribute('ADD_DATE');
                    const icon = anchor.getAttribute('icon') || anchor.getAttribute('ICON') || null;

                    let timestamp = Date.now() - (extracted.length * 45000);
                    if (addDateRaw && !isNaN(Number(addDateRaw))) {
                        const num = Number(addDateRaw);
                        timestamp = num < 10000000000 ? num * 1000 : num;
                    }

                    const category = classifyBookmark(
                        { title, url, folderPath: currentFolder },
                        customCategories
                    );

                    extracted.push({
                        id: `bm-${Date.now()}-${extracted.length}-${Math.random().toString(36).substring(2, 7)}`,
                        title,
                        url,
                        timestamp,
                        icon,
                        folderPath: currentFolder,
                        category
                    });
                }
            } else if (node.tagName === 'DL') {
                walkList(node, currentFolder);
            }
        }
    }

    const rootDl = doc.querySelector('dl');
    if (rootDl) {
        walkList(rootDl, '');
    } else {
        // Fallback si el HTML no usa estructura <DL>
        doc.querySelectorAll('a').forEach((a, idx) => {
            const url = a.getAttribute('href');
            if (!url || url.startsWith('javascript:')) return;
            const title = (a.textContent || url).trim();
            extracted.push({
                id: `bm-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`,
                title,
                url,
                timestamp: Date.now() - idx * 45000,
                icon: a.getAttribute('icon') || null,
                folderPath: '',
                category: classifyBookmark({ title, url }, customCategories)
            });
        });
    }

    return extracted;
}

export function loadBookmarks() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return { items: parsed, isCustomData: true };
        }
    } catch (e) {
        console.warn('Error loading bookmarks:', e);
    }
    const customCats = loadCustomCategories();
    return { items: parseBookmarksHTML(DEFAULT_SAMPLE_HTML, customCats), isCustomData: false };
}

export function saveBookmarks(bookmarks) {
    try {
        localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
    } catch (e) {
        console.warn('Error saving bookmarks:', e);
    }
}

export function clearStoredBookmarks() {
    localStorage.removeItem(STORAGE_KEYS.BOOKMARKS);
}

export function loadCustomCategories() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.CUSTOM_CATS);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') return parsed;
        }
    } catch (e) {
        console.warn('Error loading custom categories:', e);
    }
    return {};
}

export function saveCustomCategories(customCategories) {
    try {
        localStorage.setItem(STORAGE_KEYS.CUSTOM_CATS, JSON.stringify(customCategories));
    } catch (e) {
        console.warn('Error saving custom categories:', e);
    }
}

export function getSavedTheme() {
    return localStorage.getItem(STORAGE_KEYS.THEME);
}

export function setSavedTheme(theme) {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
}

export function getSavedLang() {
    return localStorage.getItem(STORAGE_KEYS.LANG) || 'es';
}

export function setSavedLang(lang) {
    localStorage.setItem(STORAGE_KEYS.LANG, lang);
}

function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

export function buildNetscapeHTML(bookmarks) {
    let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- Automatically generated by SmartMark -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
`;
    const grouped = {};
    bookmarks.forEach(b => {
        if (!grouped[b.category]) grouped[b.category] = [];
        grouped[b.category].push(b);
    });

    for (const [cat, items] of Object.entries(grouped)) {
        html += `    <DT><H3 ADD_DATE="${Math.floor(Date.now() / 1000)}">${escapeHTML(cat)}</H3>
    <DL><p>
`;
        items.forEach(item => {
            const unixSec = Math.floor(item.timestamp / 1000);
            const iconAttr = item.icon ? ` ICON="${item.icon}"` : '';
            html += `        <DT><A HREF="${escapeHTML(item.url)}" ADD_DATE="${unixSec}"${iconAttr}>${escapeHTML(item.title)}</A>
`;
        });
        html += `    </DL><p>
`;
    }
    html += `</DL><p>`;
    return html;
}
