# SmartMark — Intelligent Browser Bookmark Manager | Gestor Inteligente de Marcadores

[![GitHub Pages](https://img.shields.io/badge/Demo-GitHub%20Pages-4f46e5?style=flat-square&logo=github)](https://diegol117.github.io/smartmark/)
[![Architecture](https://img.shields.io/badge/Architecture-Modular%20ES%20Modules-06b6d4?style=flat-square)](#)
[![Language: ES/EN](https://img.shields.io/badge/Language-ES%20%7C%20EN-10b981?style=flat-square)](#)

[English](#-english) | [Español](#-español)

---

## 🇺🇸 English

**SmartMark** is a modular, privacy-first static web application built to import, intelligently classify, organize, batch-edit, deduplicate, and export browser bookmark files (`Netscape-Bookmark-file-1` HTML standard) directly in your browser.

🔗 **Live Demo:** [https://diegol117.github.io/smartmark/](https://diegol117.github.io/smartmark/)

### 📂 Modular Project Structure

```text
smartmark/
├── index.html          # Semantic HTML5 shell, SEO metadata & JSON-LD
├── css/
│   └── styles.css      # Glassmorphism UI, CSS variables, themes & animations
├── js/
│   ├── app.js          # Main UI/UX controller, batch actions & modals
│   ├── classifier.js   # Weighted multi-signal heuristic classification engine
│   ├── storage.js      # Recursive Netscape HTML parser, LocalStorage & exporters
│   └── i18n.js         # Dynamic ES/EN localization dictionary
├── robots.txt          # Search engine crawling rules
├── sitemap.xml         # Bilingual XML sitemap
└── README.md           # Documentation
```

### ✨ Key Features

- **Multi-Signal Smart Classifier (`js/classifier.js`):** Evaluates domain matching, URL paths, file extensions (`.pdf`, etc.), page titles, and original browser folder hierarchies (`<H3>`) to accurately classify imported bookmarks.
- **Custom Classifications & Keyword Rules:** Create your own classifications with custom colors, icons, and comma-separated auto-detection keywords.
- **Quick Reclassification & Batch Actions:** Change a bookmark's classification directly from its card dropdown, or select multiple bookmarks to move or delete them in bulk.
- **Universal HTML Import & Merge:** Supports drag-and-drop and file selection from Chrome, Firefox, Edge, Brave, or Opera with **Merge** or **Replace** modes.
- **100% Client-Side Privacy:** Zero backend servers; everything runs locally via ES Modules and `LocalStorage`.

---

## 🇪🇸 Español

**SmartMark** es una aplicación web estática y modular diseñada para importar, clasificar inteligentemente, organizar, editar en lote, eliminar duplicados y exportar archivos de favoritos de navegador (`Netscape-Bookmark-file-1` HTML) directamente en tu navegador sin enviar datos a servidores externos.

🔗 **Demo en vivo:** [https://diegol117.github.io/smartmark/](https://diegol117.github.io/smartmark/)

### 📂 Estructura Modular del Proyecto

```text
smartmark/
├── index.html          # Estructura semántica HTML5, SEO y JSON-LD
├── css/
│   └── styles.css      # Diseño glassmorphism, variables CSS, temas y animaciones
├── js/
│   ├── app.js          # Controlador principal UI/UX, acciones en lote y modales
│   ├── classifier.js   # Motor heurístico ponderado de clasificación inteligente
│   ├── storage.js      # Parser recursivo Netscape HTML, LocalStorage y exportadores
│   └── i18n.js         # Diccionario dinámico bilingüe (ES/EN)
├── robots.txt          # Directivas para motores de búsqueda
├── sitemap.xml         # Mapa del sitio XML con etiquetas hreflang
└── README.md           # Documentación
```

### ✨ Características Principales

- **Clasificador Inteligente Multi-Señal (`js/classifier.js`):** Analiza dominios exactos, rutas URL, extensiones de archivo (`.pdf`, etc.), títulos y la carpeta original del navegador (`<H3>`) mediante puntuación ponderada.
- **Clasificaciones Personalizadas con Reglas:** Crea tus propias categorías eligiendo color, icono y palabras clave separadas por comas para auto-clasificar enlaces existentes y futuros.
- **Reclasificación Rápida y Edición en Lote:** Cambia la clasificación de cualquier favorito directamente desde el selector integrado en su tarjeta, o marca varios enlaces para moverlos o eliminarlos en grupo.
- **Importación HTML y Fusión:** Arrastra y suelta archivos `.html` de Chrome, Firefox, Edge, Brave u Opera eligiendo entre **Fusionar** o **Reemplazar**.
- **Privacidad Total:** Procesamiento 100% local mediante módulos nativos de JavaScript (`ES Modules`) y `LocalStorage`.

---

### 👤 Autor / Author

- **GitHub:** [github.com/diegol117/smartmark](https://github.com/diegol117/smartmark)
- **LinkedIn:** [linkedin.com/in/diegolinares117](https://www.linkedin.com/in/diegolinares117/)
- **Portafolio / Website:** [diegol117.github.io](https://diegol117.github.io/)
