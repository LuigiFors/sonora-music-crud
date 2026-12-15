# Sonora — Catálogo CRUD de Productos Musicales

Aplicación web CRUD estática (HTML5 + CSS3 + JavaScript Vanilla) precargada con **220 productos musicales reales** organizados en 10 categorías.

## Características

- **220 productos musicales curados**: Guitarras eléctricas, acústicas y clásicas, bajos, teclados y sintetizadores, baterías y percusión, audio pro y micrófonos, audífonos y monitoreo, amplificadores y pedales, DJ/producción/vinilos, y vientos/cuerdas/accesorios.
- **CRUD completo**: Crear, leer, editar, duplicar, ajustar stock rápido (`-`/`+`), eliminar individualmente o en lote con opción de **Deshacer**.
- **Búsqueda y filtros en tiempo real**: Por texto libre (nombre, marca, SKU, descripción), categoría, estado de stock, condición y ordenamiento múltiple.
- **Vistas y paginación**: Vista en tabla o tarjetas con paginación configurable (`12 / 25 / 50 / 100 / Todos`).
- **Persistencia y respaldos**: Guardado automático en `localStorage`, exportación a **CSV** y **JSON**, importación de **JSON** y restauración del catálogo inicial.
- **Diseño responsivo y tema claro/oscuro**.

## Estructura

- `index.html` — Interfaz semántica y modales del CRUD.
- `styles.css` — Sistema de diseño en CSS Vanilla con tema claro y oscuro.
- `data.js` — Catálogo inicial de 220 productos musicales.
- `app.js` — Lógica del CRUD, persistencia, filtros y exportación.

## Publicación en línea

Al ser una aplicación 100% estática sin dependencias de compilación, puede publicarse directamente en **GitHub Pages**, **Netlify**, **Vercel** o **Cloudflare Pages** sirviendo la raíz del proyecto.
