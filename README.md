# DDT — Catálogo Punk & CRUD de Productos Musicales

Aplicación web CRUD estática (HTML5 + CSS3 + JavaScript Vanilla) con estética **Punk** precargada con **220 productos musicales reales** organizados en 10 categorías y control de ventas con validación de stock.

## Características

- **Estética Punk (modo oscuro por defecto + modo claro tipo fanzine)**: Paleta de alto contraste en negro carbón, magenta punk, amarillo ácido y rojo anarquía.
- **220 productos musicales curados**: Guitarras eléctricas, acústicas y clásicas, bajos, teclados y sintetizadores, baterías y percusión, audio pro y micrófonos, audífonos y monitoreo, amplificadores y pedales, DJ/producción/vinilos, y vientos/cuerdas/accesorios.
- **Ventas con validación estricta de stock**: Botón **Vender** en tabla, tarjetas y detalle de producto; descuenta el stock automáticamente, registra el total vendido, permite **Deshacer** la venta y **bloquea la venta** si el producto está agotado o si se intentan vender más unidades de las disponibles.
- **CRUD completo**: Crear, leer, editar, duplicar, ajustar stock rápido (`-`/`+`), eliminar individualmente o en lote con opción de **Deshacer**.
- **Búsqueda y filtros en tiempo real**: Por texto libre (nombre, marca, SKU, descripción), categoría, estado de stock, condición y ordenamiento múltiple.
- **Vistas y paginación**: Vista en tabla o tarjetas con paginación configurable (`12 / 25 / 50 / 100 / Todos`).
- **Persistencia y respaldos**: Guardado automático en `localStorage`, exportación a **CSV** y **JSON**, importación de **JSON** y restauración del catálogo inicial.

## Estructura

- `index.html` — Interfaz semántica y modales de CRUD y venta.
- `styles.css` — Sistema de diseño Punk en CSS Vanilla con tema oscuro y claro.
- `data.js` — Catálogo inicial de 220 productos musicales.
- `app.js` — Lógica de CRUD, ventas con control de stock, persistencia, filtros y exportación.

## Publicación en línea

Publicada en GitHub Pages: https://luigifors.github.io/sonora-music-crud/
