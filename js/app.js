// ==========================================================================
// js/app.js — Controlador Principal de UI/UX, CRUD, Lotes y Clasificaciones
// ==========================================================================

import { I18N } from './i18n.js';
import { BUILTIN_CATEGORIES, classifyBookmark } from './classifier.js';
import {
    DEFAULT_SAMPLE_HTML,
    parseBookmarksHTML,
    loadBookmarks,
    saveBookmarks,
    clearStoredBookmarks,
    loadCustomCategories,
    saveCustomCategories,
    getSavedTheme,
    setSavedTheme,
    getSavedLang,
    setSavedLang,
    buildNetscapeHTML
} from './storage.js';

const state = {
    lang: getSavedLang(),
    bookmarks: [],
    customCategories: loadCustomCategories(),
    activeCategory: 'Todas',
    searchQuery: '',
    sortBy: 'newest',
    viewMode: 'grid',
    hideAdultInAll: true,
    blurAdultCards: true,
    selectedIds: new Set(),
    pendingImport: null
};

/* ============================================================================
   HELPERS DE TRADUCCIÓN Y CATEGORÍAS
   ============================================================================ */
function t(key, ...args) {
    const dict = I18N[state.lang] || I18N.es;
    const val = dict[key];
    return typeof val === 'function' ? val(...args) : (val !== undefined ? val : key);
}

function getAllCategories() {
    const merged = {};
    // Insertar todas las built-in excepto 'Otros'
    for (const [k, v] of Object.entries(BUILTIN_CATEGORIES)) {
        if (k !== 'Otros') merged[k] = v;
    }
    // Insertar las personalizadas del usuario antes de 'Otros'
    for (const [k, v] of Object.entries(state.customCategories)) {
        merged[k] = { ...v, builtIn: false };
    }
    merged['Otros'] = BUILTIN_CATEGORIES['Otros'];
    return merged;
}

function getCategoryLabel(catKey) {
    const dict = I18N[state.lang] || I18N.es;
    if (dict.categories && dict.categories[catKey]) {
        return dict.categories[catKey];
    }
    return catKey;
}

function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function getDomain(url) {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch {
        return 'web-link';
    }
}

function formatDate(ts) {
    try {
        const d = new Date(ts);
        if (isNaN(d.getTime())) return t('unknownDate');
        return new Intl.DateTimeFormat(state.lang === 'en' ? 'en-US' : 'es-ES', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        }).format(d);
    } catch {
        return t('unknownDate');
    }
}

function normalizeUrlForDedup(url) {
    try {
        const u = new URL(url.trim());
        return (u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + u.search).toLowerCase();
    } catch {
        return url.trim().toLowerCase().replace(/\/+$/, '');
    }
}

/* ============================================================================
   RENDERIZADO DE INTERFAZ
   ============================================================================ */
function applyLanguageUI() {
    document.documentElement.lang = state.lang;

    const btnEs = document.getElementById('btn-lang-es');
    const btnEn = document.getElementById('btn-lang-en');
    if (state.lang === 'es') {
        btnEs.className = 'px-2 py-1 rounded-lg text-xs font-bold transition-all bg-indigo-600 text-white';
        btnEn.className = 'px-2 py-1 rounded-lg text-xs font-bold transition-all';
        btnEn.style.color = 'var(--text-secondary)';
    } else {
        btnEn.className = 'px-2 py-1 rounded-lg text-xs font-bold transition-all bg-indigo-600 text-white';
        btnEs.className = 'px-2 py-1 rounded-lg text-xs font-bold transition-all';
        btnEs.style.color = 'var(--text-secondary)';
    }

    document.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = t(el.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    });

    populateCategorySelects();
}

function populateCategorySelects() {
    const allCats = getAllCategories();
    const assignableKeys = Object.keys(allCats).filter(k => k !== 'Todas');

    // Select del Modal Agregar/Editar
    const modalSelect = document.getElementById('new-category');
    const prevModalVal = modalSelect.value || 'auto';
    modalSelect.innerHTML = `<option value="auto">${t('catAutoOption')}</option>` +
        assignableKeys.map(k => `<option value="${escapeHTML(k)}">${escapeHTML(getCategoryLabel(k))}</option>`).join('');
    modalSelect.value = prevModalVal;

    // Select de la barra de edición en lote
    const bulkSelect = document.getElementById('bulk-category-select');
    const prevBulkVal = bulkSelect.value;
    bulkSelect.innerHTML = assignableKeys
        .map(k => `<option value="${escapeHTML(k)}">${escapeHTML(getCategoryLabel(k))}</option>`)
        .join('');
    if (prevBulkVal && assignableKeys.includes(prevBulkVal)) {
        bulkSelect.value = prevBulkVal;
    }
}

function renderSidebarNav() {
    const container = document.getElementById('category-nav-container');
    const allCats = getAllCategories();

    container.innerHTML = Object.entries(allCats).map(([catKey, cfg]) => {
        const count = catKey === 'Todas'
            ? state.bookmarks.length
            : state.bookmarks.filter(b => b.category === catKey).length;

        const isActive = state.activeCategory === catKey;
        const isAdult = catKey === '+18 / Adulto';
        let activeClass = '';
        if (isActive) {
            activeClass = isAdult ? 'active-adult' : 'active';
        }

        const iconColor = isActive ? '#ffffff' : cfg.color;

        return `
            <button 
                data-cat-nav="${escapeHTML(catKey)}"
                class="nav-cat-item ${activeClass} flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer lg:w-full text-left"
            >
                <span class="flex items-center gap-2.5 min-w-0">
                    <span class="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0" style="background-color: ${isActive ? 'rgba(255,255,255,0.2)' : cfg.color + '1a'}; color: ${iconColor};">
                        <i data-lucide="${cfg.icon || 'folder'}" class="w-3.5 h-3.5"></i>
                    </span>
                    <span class="truncate">${escapeHTML(getCategoryLabel(catKey))}</span>
                </span>
                <span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200/70 dark:bg-slate-800'}">
                    ${count}
                </span>
            </button>
        `;
    }).join('');

    container.querySelectorAll('[data-cat-nav]').forEach(btn => {
        btn.addEventListener('click', () => {
            state.activeCategory = btn.getAttribute('data-cat-nav');
            renderAll();
        });
    });
}

function getFilteredBookmarks() {
    const query = state.searchQuery.toLowerCase().trim();
    let hiddenAdultCount = 0;

    const filtered = state.bookmarks.filter(b => {
        const isAdult = b.category === '+18 / Adulto';
        if (state.activeCategory === 'Todas' && state.hideAdultInAll && isAdult && !query) {
            hiddenAdultCount++;
            return false;
        }

        const matchesCat = state.activeCategory === 'Todas' || b.category === state.activeCategory;
        const translatedCat = getCategoryLabel(b.category).toLowerCase();
        const matchesQuery = !query ||
            b.title.toLowerCase().includes(query) ||
            b.url.toLowerCase().includes(query) ||
            b.category.toLowerCase().includes(query) ||
            translatedCat.includes(query) ||
            (b.folderPath && b.folderPath.toLowerCase().includes(query));

        return matchesCat && matchesQuery;
    });

    filtered.sort((a, b) => {
        if (state.sortBy === 'newest') return b.timestamp - a.timestamp;
        if (state.sortBy === 'oldest') return a.timestamp - b.timestamp;
        if (state.sortBy === 'az') return a.title.localeCompare(b.title, state.lang, { sensitivity: 'base' });
        if (state.sortBy === 'za') return b.title.localeCompare(a.title, state.lang, { sensitivity: 'base' });
        if (state.sortBy === 'domain') return getDomain(a.url).localeCompare(getDomain(b.url));
        return 0;
    });

    return { filtered, hiddenAdultCount };
}

function getFaviconHTML(bookmark) {
    const domain = getDomain(bookmark.url);
    const fallback = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
    const src = bookmark.icon && bookmark.icon.startsWith('data:image') ? bookmark.icon : fallback;

    return `
        <div class="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden border" style="background-color: var(--bg-main); border-color: var(--border-color);">
            <img src="${src}" alt="" class="w-5 h-5 object-contain" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
            <div class="hidden w-full h-full items-center justify-center text-indigo-500 font-bold text-sm">
                ${domain.charAt(0).toUpperCase()}
            </div>
        </div>
    `;
}

function buildInlineCategoryDropdown(bookmark, catColor) {
    const allCats = getAllCategories();
    const keys = Object.keys(allCats).filter(k => k !== 'Todas');
    const options = keys.map(k => {
        const selected = k === bookmark.category ? 'selected' : '';
        return `<option value="${escapeHTML(k)}" ${selected}>${escapeHTML(getCategoryLabel(k))}</option>`;
    }).join('');

    return `
        <select 
            data-quick-cat-id="${bookmark.id}"
            title="${t('changeCatTitle')}"
            class="inline-cat-select px-2.5 py-1 rounded-lg text-[11px] font-semibold border outline-none max-w-[145px] truncate"
            style="background-color: ${catColor}15; color: ${catColor}; border-color: ${catColor}35;"
        >
            ${options}
        </select>
    `;
}

function renderBookmarks() {
    const container = document.getElementById('bookmarks-container');
    const emptyState = document.getElementById('empty-state');
    const counterLabel = document.getElementById('results-counter');
    const activeBadge = document.getElementById('active-category-badge');

    activeBadge.textContent = getCategoryLabel(state.activeCategory);

    const { filtered, hiddenAdultCount } = getFilteredBookmarks();
    let statusText = t('resultsCounter', filtered.length, state.bookmarks.length);
    if (hiddenAdultCount > 0) statusText += t('resultsHiddenAdult', hiddenAdultCount);
    counterLabel.textContent = statusText;

    if (filtered.length === 0) {
        container.innerHTML = '';
        container.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    container.classList.remove('hidden');
    container.className = state.viewMode === 'grid'
        ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'
        : 'flex flex-col gap-3';

    const allCats = getAllCategories();

    container.innerHTML = filtered.map((b, idx) => {
        const domain = getDomain(b.url);
        const dateStr = formatDate(b.timestamp);
        const catCfg = allCats[b.category] || BUILTIN_CATEGORIES['Otros'];
        const safeTitle = escapeHTML(b.title);
        const safeUrl = escapeHTML(b.url);
        const isAdult = b.category === '+18 / Adulto';
        const blurClass = (isAdult && state.blurAdultCards) ? 'adult-blur' : '';
        const isSelected = state.selectedIds.has(b.id);
        const folderBadge = b.folderPath
            ? `<span class="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-slate-500/10 truncate max-w-[160px]" style="color: var(--text-muted);" title="${escapeHTML(b.folderPath)}"><i data-lucide="folder" class="w-2.5 h-2.5 flex-shrink-0"></i>${escapeHTML(b.folderPath.split('/').pop().trim())}</span>`
            : '';

        if (state.viewMode === 'grid') {
            return `
                <article class="bookmark-card ${isSelected ? 'selected-card' : ''} rounded-2xl p-4 flex flex-col justify-between gap-3.5 animate-card" style="animation-delay: ${Math.min(idx * 12, 220)}ms">
                    <div class="space-y-3">
                        <div class="flex items-start justify-between gap-2">
                            <div class="flex items-center gap-2.5">
                                <input type="checkbox" data-select-id="${b.id}" ${isSelected ? 'checked' : ''} class="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer">
                                ${getFaviconHTML(b)}
                            </div>
                            ${buildInlineCategoryDropdown(b, catCfg.color)}
                        </div>

                        <div class="${blurClass} space-y-1">
                            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="font-semibold text-sm leading-snug line-clamp-2 hover:text-indigo-500 transition-colors block" title="${safeTitle}">
                                ${safeTitle}
                            </a>
                            <div class="flex items-center gap-2 flex-wrap">
                                <p class="text-xs truncate max-w-[165px]" style="color: var(--text-muted);" title="${safeUrl}">${domain}</p>
                                ${folderBadge}
                            </div>
                        </div>
                    </div>

                    <div class="pt-3 border-t flex items-center justify-between gap-2" style="border-color: var(--border-color);">
                        <span class="inline-flex items-center gap-1 text-[11px]" style="color: var(--text-muted);">
                            <i data-lucide="calendar" class="w-3 h-3"></i>
                            ${dateStr}
                        </span>

                        <div class="flex items-center gap-0.5">
                            <button data-edit-id="${b.id}" class="p-1.5 rounded-lg hover:bg-amber-500/10 text-slate-400 hover:text-amber-500 transition-colors" title="${t('editTitle')}">
                                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                            </button>
                            <button data-copy-url="${safeUrl}" class="p-1.5 rounded-lg hover:bg-slate-500/10 transition-colors" style="color: var(--text-secondary);" title="${t('copyTitle')}">
                                <i data-lucide="copy" class="w-3.5 h-3.5"></i>
                            </button>
                            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="p-1.5 rounded-lg hover:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 transition-colors" title="${t('openTitle')}">
                                <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                            </a>
                            <button data-delete-id="${b.id}" class="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition-colors" title="${t('deleteTitle')}">
                                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                            </button>
                        </div>
                    </div>
                </article>
            `;
        } else {
            return `
                <article class="bookmark-card ${isSelected ? 'selected-card' : ''} rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-card">
                    <div class="flex items-center gap-3 min-w-0 flex-1">
                        <input type="checkbox" data-select-id="${b.id}" ${isSelected ? 'checked' : ''} class="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer flex-shrink-0">
                        ${getFaviconHTML(b)}
                        <div class="min-w-0 flex-1 ${blurClass}">
                            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="font-semibold text-sm hover:text-indigo-500 transition-colors truncate block" title="${safeTitle}">
                                ${safeTitle}
                            </a>
                            <div class="flex items-center gap-2 text-xs mt-0.5 flex-wrap" style="color: var(--text-muted);">
                                <span class="truncate max-w-[200px]">${domain}</span>
                                <span>•</span>
                                <span>${dateStr}</span>
                                ${folderBadge}
                            </div>
                        </div>
                    </div>

                    <div class="flex items-center justify-between sm:justify-end gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0" style="border-color: var(--border-color);">
                        ${buildInlineCategoryDropdown(b, catCfg.color)}
                        <div class="flex items-center gap-1">
                            <button data-edit-id="${b.id}" class="p-1.5 rounded-lg hover:bg-amber-500/10 text-slate-400 hover:text-amber-500 transition-colors" title="${t('editTitle')}">
                                <i data-lucide="pencil" class="w-4 h-4"></i>
                            </button>
                            <button data-copy-url="${safeUrl}" class="p-1.5 rounded-lg hover:bg-slate-500/10 transition-colors" style="color: var(--text-secondary);" title="${t('copyTitle')}">
                                <i data-lucide="copy" class="w-4 h-4"></i>
                            </button>
                            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="p-1.5 rounded-lg hover:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 transition-colors" title="${t('openTitle')}">
                                <i data-lucide="external-link" class="w-4 h-4"></i>
                            </a>
                            <button data-delete-id="${b.id}" class="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-500 transition-colors" title="${t('deleteTitle')}">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }
    }).join('');

    bindCardEvents();
}

function bindCardEvents() {
    const container = document.getElementById('bookmarks-container');

    // Cambio rápido de categoría directamente en la tarjeta
    container.querySelectorAll('[data-quick-cat-id]').forEach(sel => {
        sel.addEventListener('change', (e) => {
            const id = sel.getAttribute('data-quick-cat-id');
            const newCat = e.target.value;
            const bm = state.bookmarks.find(item => item.id === id);
            if (bm) {
                bm.category = newCat;
                saveBookmarks(state.bookmarks);
                renderAll();
                showToast(t('toastMovedSingle', getCategoryLabel(newCat)), 'success');
            }
        });
    });

    // Selección checkbox para edición en lote
    container.querySelectorAll('[data-select-id]').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const id = cb.getAttribute('data-select-id');
            if (e.target.checked) state.selectedIds.add(id);
            else state.selectedIds.delete(id);
            updateBulkActionBar();
            cb.closest('.bookmark-card')?.classList.toggle('selected-card', e.target.checked);
        });
    });

    // Editar
    container.querySelectorAll('[data-edit-id]').forEach(btn => {
        btn.addEventListener('click', () => openEditModal(btn.getAttribute('data-edit-id')));
    });

    // Copiar URL
    container.querySelectorAll('[data-copy-url]').forEach(btn => {
        btn.addEventListener('click', () => copyToClipboard(btn.getAttribute('data-copy-url')));
    });

    // Eliminar
    container.querySelectorAll('[data-delete-id]').forEach(btn => {
        btn.addEventListener('click', () => deleteBookmark(btn.getAttribute('data-delete-id')));
    });
}

function updateBulkActionBar() {
    const bar = document.getElementById('bulk-action-bar');
    const countEl = document.getElementById('bulk-count');
    if (state.selectedIds.size > 0) {
        countEl.textContent = state.selectedIds.size;
        bar.classList.remove('hidden');
        bar.classList.add('flex');
    } else {
        bar.classList.add('hidden');
        bar.classList.remove('flex');
    }
}

function updatePrivacyUI() {
    const toggleBtn = document.getElementById('btn-toggle-adult');
    const icon = document.getElementById('adult-toggle-icon');
    const label = document.getElementById('adult-toggle-label');
    const banner = document.getElementById('adult-section-banner');

    if (state.hideAdultInAll) {
        icon.setAttribute('data-lucide', 'eye-off');
        label.textContent = t('adultHiddenAll');
        toggleBtn.classList.remove('border-rose-500', 'text-rose-600');
    } else {
        icon.setAttribute('data-lucide', 'eye');
        label.textContent = t('adultVisibleAll');
        toggleBtn.classList.add('border-rose-500', 'text-rose-600');
    }

    banner.classList.toggle('hidden', state.activeCategory !== '+18 / Adulto');
}

function countDuplicates() {
    const seen = new Set();
    let count = 0;
    state.bookmarks.forEach(b => {
        const norm = normalizeUrlForDedup(b.url);
        if (seen.has(norm)) count++;
        else seen.add(norm);
    });
    return count;
}

function renderAll() {
    applyLanguageUI();
    updatePrivacyUI();
    updateBulkActionBar();
    document.getElementById('dedup-label').textContent = t('dedupBtn', countDuplicates());
    renderSidebarNav();
    renderBookmarks();
    lucide.createIcons();
}

/* ============================================================================
   GESTIÓN DE CLASIFICACIONES PERSONALIZADAS
   ============================================================================ */
function renderCustomCategoriesModalList() {
    const listContainer = document.getElementById('custom-categories-list');
    const allCats = getAllCategories();

    listContainer.innerHTML = Object.entries(allCats)
        .filter(([k]) => k !== 'Todas')
        .map(([catKey, cfg]) => {
            const count = state.bookmarks.filter(b => b.category === catKey).length;
            const isCustom = !cfg.builtIn;
            const kwPreview = (cfg.keywords || []).slice(0, 6).join(', ');

            return `
                <div class="flex items-center justify-between gap-3 p-3 rounded-xl border" style="background-color: var(--bg-main); border-color: var(--border-color);">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style="background-color: ${cfg.color}20; color: ${cfg.color};">
                            <i data-lucide="${cfg.icon || 'folder'}" class="w-4 h-4"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-2">
                                <p class="text-xs sm:text-sm font-semibold truncate">${escapeHTML(getCategoryLabel(catKey))}</p>
                                <span class="px-1.5 py-0.5 rounded text-[10px] font-medium ${isCustom ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400' : 'bg-slate-500/10 text-slate-500'}">
                                    ${isCustom ? t('customTag') : t('builtInTag')}
                                </span>
                            </div>
                            ${kwPreview ? `<p class="text-[11px] truncate mt-0.5" style="color: var(--text-muted);">${escapeHTML(kwPreview)}</p>` : ''}
                        </div>
                    </div>

                    <div class="flex items-center gap-2 flex-shrink-0">
                        <span class="text-xs font-bold px-2 py-0.5 rounded-md bg-slate-500/10">${count}</span>
                        ${isCustom ? `
                            <button data-del-custom-cat="${escapeHTML(catKey)}" class="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 transition-colors" title="${t('deleteCatTooltip')}">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');

    listContainer.querySelectorAll('[data-del-custom-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
            const catName = btn.getAttribute('data-del-custom-cat');
            delete state.customCategories[catName];
            saveCustomCategories(state.customCategories);

            // Reasignar marcadores que pertenecían a esa categoría a 'Otros'
            state.bookmarks.forEach(b => {
                if (b.category === catName) b.category = 'Otros';
            });
            saveBookmarks(state.bookmarks);

            if (state.activeCategory === catName) state.activeCategory = 'Todas';
            renderCustomCategoriesModalList();
            renderAll();
            showToast(t('toastCatDeleted', catName), 'info');
        });
    });

    lucide.createIcons();
}

/* ============================================================================
   ACCIONES CRUD, IMPORTACIÓN Y EXPORTACIÓN
   ============================================================================ */
function deleteBookmark(id) {
    const idx = state.bookmarks.findIndex(b => b.id === id);
    if (idx !== -1) {
        const removed = state.bookmarks.splice(idx, 1)[0];
        state.selectedIds.delete(id);
        saveBookmarks(state.bookmarks);
        renderAll();
        showToast(t('toastDeleted', removed.title.substring(0, 30)), 'info');
    }
}

function openAddModal() {
    document.getElementById('edit-bookmark-id').value = '';
    document.getElementById('modal-title').textContent = t('modalAddTitle');
    document.getElementById('btn-submit-modal').textContent = t('btnSave');
    document.getElementById('bookmark-form').reset();
    document.getElementById('new-category').value = 'auto';

    const modal = document.getElementById('bookmark-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('new-title').focus();
}

function openEditModal(id) {
    const bm = state.bookmarks.find(b => b.id === id);
    if (!bm) return;

    document.getElementById('edit-bookmark-id').value = bm.id;
    document.getElementById('modal-title').textContent = t('modalEditTitle');
    document.getElementById('btn-submit-modal').textContent = t('btnUpdate');
    document.getElementById('new-title').value = bm.title;
    document.getElementById('new-url').value = bm.url;
    document.getElementById('new-category').value = bm.category;

    const modal = document.getElementById('bookmark-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.getElementById('new-title').focus();
}

function closeBookmarkModal() {
    const modal = document.getElementById('bookmark-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.getElementById('bookmark-form').reset();
    document.getElementById('edit-bookmark-id').value = '';
}

function handleIncomingFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const items = parseBookmarksHTML(e.target.result, state.customCategories);
        if (items.length === 0) {
            showToast(t('toastInvalidFile'), 'error');
            return;
        }
        state.pendingImport = { fileName: file.name, items };
        document.getElementById('import-modal-filename').textContent = file.name;
        document.getElementById('import-modal-summary').textContent = t('importModalSummary', items.length);

        // Previsualización de conteo por clasificación detectada
        const breakdown = {};
        items.forEach(item => {
            breakdown[item.category] = (breakdown[item.category] || 0) + 1;
        });
        const previewEl = document.getElementById('import-preview-badges');
        previewEl.innerHTML = Object.entries(breakdown)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([cat, cnt]) => `
                <span class="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                    ${escapeHTML(getCategoryLabel(cat))}: <strong>${cnt}</strong>
                </span>
            `).join('');

        const modal = document.getElementById('import-mode-modal');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    };
    reader.readAsText(file, 'UTF-8');
}

function finalizeImport(mode) {
    if (!state.pendingImport) return;
    const { fileName, items } = state.pendingImport;
    state.selectedIds.clear();

    if (mode === 'replace') {
        state.bookmarks = items;
        state.activeCategory = 'Todas';
        state.searchQuery = '';
        document.getElementById('search-input').value = '';
        document.getElementById('source-file-label').textContent = fileName;
        showToast(t('toastImportedReplace', items.length), 'success');
    } else {
        state.bookmarks = [...items, ...state.bookmarks];
        document.getElementById('source-file-label').textContent = `${fileName} (+)`;
        showToast(t('toastImportedMerge', items.length), 'success');
    }

    document.getElementById('btn-reset-sample').classList.remove('hidden');
    saveBookmarks(state.bookmarks);
    closeImportModal();
    renderAll();
}

function closeImportModal() {
    state.pendingImport = null;
    const modal = document.getElementById('import-mode-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function copyToClipboard(url) {
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url)
            .then(() => showToast(t('toastCopied'), 'success'))
            .catch(() => fallbackCopy(url));
    } else {
        fallbackCopy(url);
    }
}

function fallbackCopy(url) {
    const input = document.createElement('textarea');
    input.value = url;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    try {
        document.execCommand('copy');
        showToast(t('toastCopied'), 'success');
    } catch {
        showToast(t('toastCopyError'), 'error');
    }
    document.body.removeChild(input);
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    const colors = {
        success: 'bg-emerald-600 text-white',
        error: 'bg-rose-600 text-white',
        info: 'bg-slate-800 text-white dark:bg-slate-700'
    };
    const icons = {
        success: 'check-circle-2',
        error: 'alert-circle',
        info: 'info'
    };

    toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-xs sm:text-sm font-medium animate-card ${colors[type] || colors.info}`;
    toast.innerHTML = `<i data-lucide="${icons[type] || 'info'}" class="w-4 h-4 flex-shrink-0"></i><span>${escapeHTML(message)}</span>`;
    container.appendChild(toast);
    lucide.createIcons();

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 250);
    }, 3000);
}

/* ============================================================================
   INICIALIZACIÓN DE EVENTOS
   ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
    // Tema oscuro / claro
    const htmlEl = document.documentElement;
    const darkIcon = document.getElementById('theme-icon-dark');
    const lightIcon = document.getElementById('theme-icon-light');

    const applyTheme = (isDark) => {
        htmlEl.classList.toggle('dark', isDark);
        htmlEl.classList.toggle('light', !isDark);
        darkIcon.classList.toggle('hidden', isDark);
        lightIcon.classList.toggle('hidden', !isDark);
    };

    const savedTheme = getSavedTheme();
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(savedTheme ? savedTheme === 'dark' : prefersDark);

    document.getElementById('btn-theme-toggle').addEventListener('click', () => {
        const nextDark = !htmlEl.classList.contains('dark');
        applyTheme(nextDark);
        setSavedTheme(nextDark ? 'dark' : 'light');
    });

    // Idioma
    document.getElementById('btn-lang-es').addEventListener('click', () => {
        state.lang = 'es';
        setSavedLang('es');
        renderAll();
    });
    document.getElementById('btn-lang-en').addEventListener('click', () => {
        state.lang = 'en';
        setSavedLang('en');
        renderAll();
    });

    // Carga inicial de marcadores
    const initial = loadBookmarks();
    state.bookmarks = initial.items;
    if (initial.isCustomData) {
        document.getElementById('btn-reset-sample').classList.remove('hidden');
    }
    renderAll();

    // Privacidad +18
    document.getElementById('btn-toggle-adult').addEventListener('click', () => {
        state.hideAdultInAll = !state.hideAdultInAll;
        renderAll();
        showToast(state.hideAdultInAll ? t('toastAdultHidden') : t('toastAdultVisible'), 'info');
    });

    document.getElementById('btn-toggle-blur-in-banner').addEventListener('click', () => {
        state.blurAdultCards = !state.blurAdultCards;
        renderBookmarks();
        lucide.createIcons();
    });

    // Re-clasificar todo con el motor heurístico y reglas personalizadas
    document.getElementById('btn-reclassify-all').addEventListener('click', () => {
        state.bookmarks = state.bookmarks.map(b => ({
            ...b,
            category: classifyBookmark(
                { title: b.title, url: b.url, folderPath: b.folderPath || '' },
                state.customCategories
            )
        }));
        saveBookmarks(state.bookmarks);
        renderAll();
        showToast(t('toastReclassified', state.bookmarks.length), 'success');
    });

    // Selección en lote
    document.getElementById('btn-select-all').addEventListener('click', () => {
        const { filtered } = getFilteredBookmarks();
        const allSelected = filtered.length > 0 && filtered.every(b => state.selectedIds.has(b.id));
        if (allSelected) {
            filtered.forEach(b => state.selectedIds.delete(b.id));
        } else {
            filtered.forEach(b => state.selectedIds.add(b.id));
        }
        updateBulkActionBar();
        renderBookmarks();
        lucide.createIcons();
    });

    document.getElementById('btn-bulk-move').addEventListener('click', () => {
        const targetCat = document.getElementById('bulk-category-select').value;
        const count = state.selectedIds.size;
        if (!targetCat || count === 0) return;

        state.bookmarks.forEach(b => {
            if (state.selectedIds.has(b.id)) b.category = targetCat;
        });
        state.selectedIds.clear();
        saveBookmarks(state.bookmarks);
        renderAll();
        showToast(t('toastBulkMoved', count, getCategoryLabel(targetCat)), 'success');
    });

    document.getElementById('btn-bulk-delete').addEventListener('click', () => {
        const count = state.selectedIds.size;
        if (count === 0) return;
        state.bookmarks = state.bookmarks.filter(b => !state.selectedIds.has(b.id));
        state.selectedIds.clear();
        saveBookmarks(state.bookmarks);
        renderAll();
        showToast(t('toastBulkDeleted', count), 'info');
    });

    document.getElementById('btn-bulk-cancel').addEventListener('click', () => {
        state.selectedIds.clear();
        updateBulkActionBar();
        renderBookmarks();
        lucide.createIcons();
    });

    // Limpiar duplicados
    document.getElementById('btn-deduplicate').addEventListener('click', () => {
        const seen = new Set();
        const unique = [];
        let removed = 0;

        state.bookmarks.forEach(b => {
            const norm = normalizeUrlForDedup(b.url);
            if (!seen.has(norm)) {
                seen.add(norm);
                unique.push(b);
            } else {
                removed++;
                state.selectedIds.delete(b.id);
            }
        });

        if (removed === 0) {
            showToast(t('toastNoDuplicates'), 'info');
            return;
        }
        state.bookmarks = unique;
        saveBookmarks(state.bookmarks);
        renderAll();
        showToast(t('toastRemovedDuplicates', removed), 'success');
    });

    // Búsqueda, orden y vista
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('btn-clear-search');

    searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
        renderBookmarks();
        lucide.createIcons();
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        state.searchQuery = '';
        clearSearchBtn.classList.add('hidden');
        renderBookmarks();
        lucide.createIcons();
        searchInput.focus();
    });

    document.getElementById('sort-select').addEventListener('change', (e) => {
        state.sortBy = e.target.value;
        renderBookmarks();
        lucide.createIcons();
    });

    const btnGrid = document.getElementById('btn-view-grid');
    const btnList = document.getElementById('btn-view-list');

    btnGrid.addEventListener('click', () => {
        state.viewMode = 'grid';
        btnGrid.className = 'p-1.5 rounded-lg bg-indigo-600 text-white transition-all';
        btnList.className = 'p-1.5 rounded-lg transition-all';
        btnList.style.color = 'var(--text-secondary)';
        renderBookmarks();
        lucide.createIcons();
    });

    btnList.addEventListener('click', () => {
        state.viewMode = 'list';
        btnList.className = 'p-1.5 rounded-lg bg-indigo-600 text-white transition-all';
        btnGrid.className = 'p-1.5 rounded-lg transition-all';
        btnGrid.style.color = 'var(--text-secondary)';
        renderBookmarks();
        lucide.createIcons();
    });

    // Importación y Drag & Drop
    document.getElementById('file-import-input').addEventListener('change', (e) => {
        handleIncomingFile(e.target.files[0]);
        e.target.value = '';
    });

    const dropOverlay = document.getElementById('drop-zone-overlay');
    let dragCounter = 0;

    window.addEventListener('dragenter', (e) => {
        e.preventDefault();
        dragCounter++;
        dropOverlay.classList.remove('hidden');
        dropOverlay.classList.add('flex');
    });
    window.addEventListener('dragleave', (e) => {
        e.preventDefault();
        dragCounter--;
        if (dragCounter <= 0) {
            dragCounter = 0;
            dropOverlay.classList.add('hidden');
            dropOverlay.classList.remove('flex');
        }
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => {
        e.preventDefault();
        dragCounter = 0;
        dropOverlay.classList.add('hidden');
        dropOverlay.classList.remove('flex');
        if (e.dataTransfer.files?.length > 0) handleIncomingFile(e.dataTransfer.files[0]);
    });

    document.getElementById('btn-import-cancel').addEventListener('click', closeImportModal);
    document.getElementById('btn-import-merge').addEventListener('click', () => finalizeImport('merge'));
    document.getElementById('btn-import-replace').addEventListener('click', () => finalizeImport('replace'));

    // Restaurar ejemplo y limpiar filtros
    document.getElementById('btn-reset-sample').addEventListener('click', () => {
        clearStoredBookmarks();
        state.bookmarks = parseBookmarksHTML(DEFAULT_SAMPLE_HTML, state.customCategories);
        state.activeCategory = 'Todas';
        state.selectedIds.clear();
        document.getElementById('source-file-label').textContent = 'favoritos_ejemplo.html';
        document.getElementById('btn-reset-sample').classList.add('hidden');
        renderAll();
        showToast(t('toastReset'), 'info');
    });

    document.getElementById('btn-clear-filters').addEventListener('click', () => {
        state.activeCategory = 'Todas';
        state.searchQuery = '';
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        renderAll();
    });

    // Menú desplegable de Exportación
    const exportMenuBtn = document.getElementById('btn-export-menu');
    const exportDropdown = document.getElementById('export-dropdown');

    exportMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        exportDropdown.classList.toggle('hidden');
    });
    document.addEventListener('click', () => exportDropdown.classList.add('hidden'));

    document.getElementById('btn-export-html').addEventListener('click', () => {
        if (state.bookmarks.length === 0) return showToast(t('toastNoExport'), 'error');
        const html = buildNetscapeHTML(state.bookmarks);
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `smartmark_bookmarks_${new Date().toISOString().slice(0, 10)}.html`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(t('toastExportedHtml'), 'success');
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
        if (state.bookmarks.length === 0) return showToast(t('toastNoExport'), 'error');
        const payload = {
            exportedAt: new Date().toISOString(),
            customCategories: state.customCategories,
            bookmarks: state.bookmarks
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `smartmark_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast(t('toastExportedJson'), 'success');
    });

    // Modal Agregar / Editar Marcador
    document.getElementById('btn-open-add-modal').addEventListener('click', openAddModal);
    document.getElementById('btn-close-modal').addEventListener('click', closeBookmarkModal);
    document.getElementById('btn-cancel-modal').addEventListener('click', closeBookmarkModal);
    document.getElementById('bookmark-modal').addEventListener('click', (e) => {
        if (e.target.id === 'bookmark-modal') closeBookmarkModal();
    });

    document.getElementById('bookmark-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('edit-bookmark-id').value;
        const title = document.getElementById('new-title').value.trim();
        let url = document.getElementById('new-url').value.trim();
        const selectedCat = document.getElementById('new-category').value;

        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

        const category = selectedCat === 'auto'
            ? classifyBookmark({ title, url }, state.customCategories)
            : selectedCat;

        if (editId) {
            const idx = state.bookmarks.findIndex(b => b.id === editId);
            if (idx !== -1) {
                state.bookmarks[idx] = { ...state.bookmarks[idx], title, url, category };
                saveBookmarks(state.bookmarks);
                closeBookmarkModal();
                renderAll();
                showToast(t('toastUpdated'), 'success');
            }
        } else {
            state.bookmarks.unshift({
                id: `bm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                title,
                url,
                timestamp: Date.now(),
                icon: null,
                folderPath: '',
                category
            });
            saveBookmarks(state.bookmarks);
            closeBookmarkModal();
            renderAll();
            showToast(t('toastSaved', getCategoryLabel(category)), 'success');
        }
    });

    // Modal Clasificaciones Personalizadas
    const catModal = document.getElementById('categories-modal');
    const openCatModal = () => {
        renderCustomCategoriesModalList();
        catModal.classList.remove('hidden');
        catModal.classList.add('flex');
        document.getElementById('custom-cat-name').focus();
    };
    const closeCatModal = () => {
        catModal.classList.add('hidden');
        catModal.classList.remove('flex');
    };

    document.getElementById('btn-open-categories-modal').addEventListener('click', openCatModal);
    document.getElementById('btn-quick-add-cat').addEventListener('click', openCatModal);
    document.getElementById('btn-close-cat-modal').addEventListener('click', closeCatModal);
    catModal.addEventListener('click', (e) => {
        if (e.target.id === 'categories-modal') closeCatModal();
    });

    document.getElementById('create-category-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('custom-cat-name').value.trim();
        const color = document.getElementById('custom-cat-color').value || '#6366f1';
        const icon = document.getElementById('custom-cat-icon').value || 'folder';
        const keywordsRaw = document.getElementById('custom-cat-keywords').value;

        if (!name) return;
        const allCats = getAllCategories();
        if (Object.keys(allCats).some(k => k.toLowerCase() === name.toLowerCase())) {
            showToast(t('toastCatExists'), 'error');
            return;
        }

        const keywords = keywordsRaw
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);

        state.customCategories[name] = {
            icon,
            color,
            keywords,
            builtIn: false
        };
        saveCustomCategories(state.customCategories);

        // Si el usuario añadió palabras clave, auto-clasificar los enlaces de 'Otros' que coincidan
        if (keywords.length > 0) {
            state.bookmarks.forEach(b => {
                if (b.category === 'Otros') {
                    const detected = classifyBookmark(
                        { title: b.title, url: b.url, folderPath: b.folderPath || '' },
                        state.customCategories
                    );
                    if (detected === name) b.category = name;
                }
            });
            saveBookmarks(state.bookmarks);
        }

        document.getElementById('create-category-form').reset();
        document.getElementById('custom-cat-color').value = '#6366f1';
        renderCustomCategoriesModalList();
        renderAll();
        showToast(t('toastCatCreated', name), 'success');
    });
});
