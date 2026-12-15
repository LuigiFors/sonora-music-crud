// DDT Music CRUD — Lógica de estado, ventas con control de stock, persistencia localStorage, filtros, paginación y CRUD completo

(() => {
  const STORAGE_KEY = "ddt_music_crud_v1";
  const LEGACY_STORAGE_KEY = "sonora_music_crud_v1";
  const SALES_KEY = "ddt_music_sales_v1";
  const THEME_KEY = "ddt_music_theme_v1";

  const CATEGORY_PREFIX = {
    "Guitarras Eléctricas": "GTR-EL",
    "Guitarras Acústicas y Clásicas": "GTR-AC",
    "Bajos": "BJO",
    "Teclados y Sintetizadores": "TEC",
    "Baterías y Percusión": "BAT",
    "Audio Pro y Micrófonos": "AUD",
    "Audífonos y Monitoreo": "MON",
    "Amplificadores y Pedales": "AMP",
    "DJ, Producción y Vinilos": "DJP",
    "Vientos, Cuerdas y Accesorios": "VCA"
  };

  const state = {
    products: [],
    sales: { totalUnits: 0, totalRevenue: 0 },
    search: "",
    category: "all",
    stockStatus: "all",
    condition: "all",
    sort: "default",
    view: "table",
    page: 1,
    pageSize: 25,
    selectedIds: new Set(),
    activeDetailId: null,
    lastDeleted: null
  };

  const mxnFormatter = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0
  });

  const numFormatter = new Intl.NumberFormat("es-MX");

  // Referencias DOM
  const els = {
    statTotalProducts: document.getElementById("statTotalProducts"),
    statFilteredNote: document.getElementById("statFilteredNote"),
    statTotalUnits: document.getElementById("statTotalUnits"),
    statCategoriesCount: document.getElementById("statCategoriesCount"),
    statTotalValue: document.getElementById("statTotalValue"),
    statSalesRevenue: document.getElementById("statSalesRevenue"),
    statSalesUnits: document.getElementById("statSalesUnits"),
    statLowStock: document.getElementById("statLowStock"),
    footerCount: document.getElementById("footerCount"),

    searchInput: document.getElementById("searchInput"),
    categoryFilter: document.getElementById("categoryFilter"),
    stockFilter: document.getElementById("stockFilter"),
    conditionFilter: document.getElementById("conditionFilter"),
    sortSelect: document.getElementById("sortSelect"),
    clearFiltersBtn: document.getElementById("clearFiltersBtn"),
    mobileFilterToggle: document.getElementById("mobileFilterToggle"),
    filtersRow: document.getElementById("filtersRow"),

    viewTableBtn: document.getElementById("viewTableBtn"),
    viewGridBtn: document.getElementById("viewGridBtn"),
    tableView: document.getElementById("tableView"),
    gridView: document.getElementById("gridView"),
    tableBody: document.getElementById("tableBody"),
    emptyState: document.getElementById("emptyState"),
    emptyResetFiltersBtn: document.getElementById("emptyResetFiltersBtn"),
    emptyAddBtn: document.getElementById("emptyAddBtn"),

    selectAllCheckbox: document.getElementById("selectAllCheckbox"),
    bulkBar: document.getElementById("bulkBar"),
    bulkCount: document.getElementById("bulkCount"),
    bulkClearBtn: document.getElementById("bulkClearBtn"),
    bulkDeleteBtn: document.getElementById("bulkDeleteBtn"),

    paginationInfo: document.getElementById("paginationInfo"),
    pageSizeSelect: document.getElementById("pageSizeSelect"),
    paginationControls: document.getElementById("paginationControls"),

    newProductBtn: document.getElementById("newProductBtn"),
    productModal: document.getElementById("productModal"),
    modalTitle: document.getElementById("modalTitle"),
    modalSubtitle: document.getElementById("modalSubtitle"),
    productForm: document.getElementById("productForm"),
    fieldId: document.getElementById("fieldId"),
    fieldName: document.getElementById("fieldName"),
    fieldBrand: document.getElementById("fieldBrand"),
    fieldSku: document.getElementById("fieldSku"),
    fieldCategory: document.getElementById("fieldCategory"),
    fieldPrice: document.getElementById("fieldPrice"),
    fieldStock: document.getElementById("fieldStock"),
    fieldCondition: document.getElementById("fieldCondition"),
    fieldYear: document.getElementById("fieldYear"),
    fieldRating: document.getElementById("fieldRating"),
    ratingReadout: document.getElementById("ratingReadout"),
    fieldDescription: document.getElementById("fieldDescription"),
    generateSkuBtn: document.getElementById("generateSkuBtn"),
    formError: document.getElementById("formError"),

    detailModal: document.getElementById("detailModal"),
    detailSkuBadge: document.getElementById("detailSkuBadge"),
    detailTitle: document.getElementById("detailTitle"),
    detailBody: document.getElementById("detailBody"),
    detailDeleteBtn: document.getElementById("detailDeleteBtn"),
    detailSellBtn: document.getElementById("detailSellBtn"),
    detailDuplicateBtn: document.getElementById("detailDuplicateBtn"),
    detailEditBtn: document.getElementById("detailEditBtn"),

    sellModal: document.getElementById("sellModal"),
    sellForm: document.getElementById("sellForm"),
    sellProductId: document.getElementById("sellProductId"),
    sellSkuBadge: document.getElementById("sellSkuBadge"),
    sellProductSubtitle: document.getElementById("sellProductSubtitle"),
    sellUnitPrice: document.getElementById("sellUnitPrice"),
    sellAvailableStock: document.getElementById("sellAvailableStock"),
    sellQuantityInput: document.getElementById("sellQuantityInput"),
    sellQtyDecBtn: document.getElementById("sellQtyDecBtn"),
    sellQtyIncBtn: document.getElementById("sellQtyIncBtn"),
    sellQtyMaxBtn: document.getElementById("sellQtyMaxBtn"),
    sellTotalAmount: document.getElementById("sellTotalAmount"),
    sellRemainingStock: document.getElementById("sellRemainingStock"),
    sellError: document.getElementById("sellError"),
    confirmSellBtn: document.getElementById("confirmSellBtn"),

    confirmModal: document.getElementById("confirmModal"),
    confirmTitle: document.getElementById("confirmTitle"),
    confirmMessage: document.getElementById("confirmMessage"),
    confirmAcceptBtn: document.getElementById("confirmAcceptBtn"),

    dataMenuBtn: document.getElementById("dataMenuBtn"),
    dataMenu: document.getElementById("dataMenu"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    resetCatalogBtn: document.getElementById("resetCatalogBtn"),

    themeToggleBtn: document.getElementById("themeToggleBtn"),
    themeIconSun: document.getElementById("themeIconSun"),
    themeIconMoon: document.getElementById("themeIconMoon"),
    toastContainer: document.getElementById("toastContainer")
  };

  let pendingConfirmAction = null;

  // ================= PERSISTENCIA =================
  function loadProducts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          saveProducts(parsed);
          return parsed;
        }
      }
    } catch (err) {
      console.warn("No se pudo leer localStorage, cargando catálogo inicial.", err);
    }
    const seed = INITIAL_PRODUCTS.map((item) => ({ ...item }));
    saveProducts(seed);
    return seed;
  }

  function saveProducts(products) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    } catch (err) {
      console.warn("No se pudo guardar en localStorage:", err);
    }
  }

  function loadSales() {
    try {
      const raw = localStorage.getItem(SALES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          totalUnits: Math.max(0, Number(parsed?.totalUnits) || 0),
          totalRevenue: Math.max(0, Number(parsed?.totalRevenue) || 0)
        };
      }
    } catch (err) {
      console.warn("No se pudo leer historial de ventas:", err);
    }
    return { totalUnits: 0, totalRevenue: 0 };
  }

  function saveSales(sales) {
    try {
      localStorage.setItem(SALES_KEY, JSON.stringify(sales));
    } catch (err) {
      console.warn("No se pudo guardar historial de ventas:", err);
    }
  }

  // ================= UTILIDADES =================
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatPrice(value) {
    return mxnFormatter.format(Number(value) || 0);
  }

  function getStockMeta(stock) {
    const n = Number(stock) || 0;
    if (n === 0) return { cls: "stock-out", label: "Agotado" };
    if (n <= 5) return { cls: "stock-low", label: "Bajo" };
    return { cls: "stock-ok", label: "OK" };
  }

  function generateSkuForCategory(category) {
    const prefix = CATEGORY_PREFIX[category] || "MUS";
    const existing = new Set(state.products.map((p) => p.sku.toUpperCase()));
    let num = 1;
    while (num < 9999) {
      const candidate = `${prefix}-${String(num).padStart(3, "0")}`;
      if (!existing.has(candidate)) return candidate;
      num++;
    }
    return `${prefix}-${Date.now().toString().slice(-4)}`;
  }

  function generateProductId() {
    return `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function showToast(message, undoCallback = null) {
    const toast = document.createElement("div");
    toast.className = "toast";
    const span = document.createElement("span");
    span.textContent = message;
    toast.appendChild(span);

    if (typeof undoCallback === "function") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toast-undo";
      btn.textContent = "Deshacer";
      btn.addEventListener("click", () => {
        undoCallback();
        toast.remove();
      });
      toast.appendChild(btn);
    }

    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, undoCallback ? 6000 : 3200);
  }

  // ================= FILTRADO Y ORDEN =================
  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();

    const filtered = state.products.filter((p) => {
      if (state.category !== "all" && p.category !== state.category) return false;
      if (state.condition !== "all" && p.condition !== state.condition) return false;
      if (state.stockStatus === "in_stock" && p.stock <= 5) return false;
      if (state.stockStatus === "low_stock" && (p.stock === 0 || p.stock > 5)) return false;
      if (state.stockStatus === "out_of_stock" && p.stock !== 0) return false;

      if (query) {
        const haystack = `${p.name} ${p.brand} ${p.sku} ${p.category} ${p.description}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    switch (state.sort) {
      case "name_asc":
        sorted.sort((a, b) => a.name.localeCompare(b.name, "es"));
        break;
      case "name_desc":
        sorted.sort((a, b) => b.name.localeCompare(a.name, "es"));
        break;
      case "price_asc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "stock_asc":
        sorted.sort((a, b) => a.stock - b.stock);
        break;
      case "stock_desc":
        sorted.sort((a, b) => b.stock - a.stock);
        break;
      case "rating_desc":
        sorted.sort((a, b) => b.rating - a.rating || b.price - a.price);
        break;
      default:
        break;
    }

    return sorted;
  }

  function hasActiveFilters() {
    return (
      state.search.trim() !== "" ||
      state.category !== "all" ||
      state.stockStatus !== "all" ||
      state.condition !== "all" ||
      state.sort !== "default"
    );
  }

  // ================= RENDERIZADO =================
  function populateCategorySelects() {
    const currentCategories = Array.from(
      new Set([...MUSIC_CATEGORIES, ...state.products.map((p) => p.category)])
    );

    const prevFilter = state.category;
    els.categoryFilter.innerHTML = `<option value="all">Todas las categorías (${state.products.length})</option>`;
    currentCategories.forEach((cat) => {
      const count = state.products.filter((p) => p.category === cat).length;
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = `${cat} (${count})`;
      els.categoryFilter.appendChild(opt);
    });
    els.categoryFilter.value = currentCategories.includes(prevFilter) ? prevFilter : "all";

    els.fieldCategory.innerHTML = "";
    currentCategories.forEach((cat) => {
      const opt = document.createElement("option");
      opt.value = cat;
      opt.textContent = cat;
      els.fieldCategory.appendChild(opt);
    });
  }

  function renderStats(filteredList) {
    const totalProducts = state.products.length;
    const totalUnits = state.products.reduce((acc, p) => acc + (Number(p.stock) || 0), 0);
    const totalValue = state.products.reduce(
      (acc, p) => acc + (Number(p.price) || 0) * (Number(p.stock) || 0),
      0
    );
    const lowOrOut = state.products.filter((p) => p.stock <= 5).length;
    const activeCats = new Set(state.products.map((p) => p.category)).size;

    els.statTotalProducts.textContent = numFormatter.format(totalProducts);
    els.statFilteredNote.textContent =
      filteredList.length === totalProducts
        ? "Mostrando catálogo completo"
        : `${numFormatter.format(filteredList.length)} coinciden con el filtro`;

    els.statTotalUnits.textContent = numFormatter.format(totalUnits);
    els.statCategoriesCount.textContent = `${activeCats} categorías activas`;
    els.statTotalValue.textContent = formatPrice(totalValue);
    els.statSalesRevenue.textContent = formatPrice(state.sales.totalRevenue);
    els.statSalesUnits.textContent = `${numFormatter.format(state.sales.totalUnits)} ${state.sales.totalUnits === 1 ? "unidad vendida" : "unidades vendidas"}`;
    els.statLowStock.textContent = numFormatter.format(lowOrOut);
    els.footerCount.textContent = `${numFormatter.format(totalProducts)} productos`;
  }

  function renderBulkBar(pageItems) {
    const count = state.selectedIds.size;
    els.bulkCount.textContent = count;
    els.bulkBar.classList.toggle("hidden", count === 0);

    if (pageItems.length > 0) {
      const allSelected = pageItems.every((item) => state.selectedIds.has(item.id));
      const someSelected = pageItems.some((item) => state.selectedIds.has(item.id));
      els.selectAllCheckbox.checked = allSelected;
      els.selectAllCheckbox.indeterminate = !allSelected && someSelected;
    } else {
      els.selectAllCheckbox.checked = false;
      els.selectAllCheckbox.indeterminate = false;
    }
  }

  function renderTable(items) {
    els.tableBody.innerHTML = items
      .map((p) => {
        const stockMeta = getStockMeta(p.stock);
        const checked = state.selectedIds.has(p.id) ? "checked" : "";
        const rowCls = state.selectedIds.has(p.id) ? "selected-row" : "";
        const sellBtnCls = p.stock > 0 ? "btn btn-sell btn-xs" : "btn btn-sell-out btn-xs";
        const sellBtnLabel = p.stock > 0 ? "Vender" : "Agotado";
        const sellBtnTitle = p.stock > 0 ? `Vender ${p.name}` : "Sin stock disponible";
        return `
          <tr class="${rowCls}" data-id="${escapeHtml(p.id)}">
            <td class="col-check">
              <input type="checkbox" class="row-checkbox" data-id="${escapeHtml(p.id)}" ${checked} aria-label="Seleccionar ${escapeHtml(p.name)}" />
            </td>
            <td class="col-sku">
              <span class="sku-pill mono">${escapeHtml(p.sku)}</span>
            </td>
            <td class="col-name">
              <button type="button" class="product-title-btn" data-action="detail" data-id="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button>
              <div class="product-brand-line">
                <span>${escapeHtml(p.brand)}</span>
                <span>·</span>
                <span>${escapeHtml(p.year)}</span>
                <span class="condition-tag">${escapeHtml(p.condition)}</span>
              </div>
            </td>
            <td class="col-category">
              <span class="category-chip">${escapeHtml(p.category)}</span>
            </td>
            <td class="col-price text-right price-cell mono">${formatPrice(p.price)}</td>
            <td class="col-stock text-center">
              <div class="stock-control">
                <button type="button" class="stock-step" data-action="stock-dec" data-id="${escapeHtml(p.id)}" title="Reducir stock" aria-label="Reducir stock">−</button>
                <span class="stock-badge mono ${stockMeta.cls}" title="${stockMeta.label}">${p.stock}</span>
                <button type="button" class="stock-step" data-action="stock-inc" data-id="${escapeHtml(p.id)}" title="Aumentar stock" aria-label="Aumentar stock">+</button>
              </div>
            </td>
            <td class="col-rating text-center rating-cell mono">
              <span class="rating-star">★</span>${Number(p.rating).toFixed(1)}
            </td>
            <td class="col-actions text-right">
              <div class="row-actions">
                <button type="button" class="${sellBtnCls}" data-action="sell" data-id="${escapeHtml(p.id)}" title="${escapeHtml(sellBtnTitle)}">${sellBtnLabel}</button>
                <button type="button" class="icon-action" data-action="detail" data-id="${escapeHtml(p.id)}" title="Ver detalle" aria-label="Ver detalle">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
                <button type="button" class="icon-action" data-action="edit" data-id="${escapeHtml(p.id)}" title="Editar" aria-label="Editar">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                </button>
                <button type="button" class="icon-action icon-action-danger" data-action="delete" data-id="${escapeHtml(p.id)}" title="Eliminar" aria-label="Eliminar">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function renderGrid(items) {
    els.gridView.innerHTML = items
      .map((p) => {
        const stockMeta = getStockMeta(p.stock);
        const sellBtnCls = p.stock > 0 ? "btn btn-sell btn-sm" : "btn btn-sell-out btn-sm";
        const sellBtnLabel = p.stock > 0 ? "Vender" : "Agotado";
        return `
          <article class="product-card" data-id="${escapeHtml(p.id)}">
            <div class="card-top">
              <span class="sku-pill mono">${escapeHtml(p.sku)}</span>
              <span class="category-chip">${escapeHtml(p.category)}</span>
            </div>
            <div class="card-body">
              <span class="card-brand">${escapeHtml(p.brand)} · ${escapeHtml(p.year)} · ${escapeHtml(p.condition)}</span>
              <h3 class="card-title" data-action="detail" data-id="${escapeHtml(p.id)}">${escapeHtml(p.name)}</h3>
              <p class="card-desc">${escapeHtml(p.description || "Sin descripción registrada.")}</p>
            </div>
            <div class="card-meta">
              <span class="card-price mono">${formatPrice(p.price)}</span>
              <span class="rating-cell mono"><span class="rating-star">★</span>${Number(p.rating).toFixed(1)}</span>
            </div>
            <div class="card-footer">
              <div class="stock-control">
                <button type="button" class="stock-step" data-action="stock-dec" data-id="${escapeHtml(p.id)}" aria-label="Reducir stock">−</button>
                <span class="stock-badge mono ${stockMeta.cls}">${p.stock} uds.</span>
                <button type="button" class="stock-step" data-action="stock-inc" data-id="${escapeHtml(p.id)}" aria-label="Aumentar stock">+</button>
              </div>
              <div class="row-actions">
                <button type="button" class="${sellBtnCls}" data-action="sell" data-id="${escapeHtml(p.id)}">${sellBtnLabel}</button>
                <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${escapeHtml(p.id)}">Editar</button>
                <button type="button" class="icon-action icon-action-danger" data-action="delete" data-id="${escapeHtml(p.id)}" title="Eliminar" aria-label="Eliminar">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderPagination(totalItems, totalPages, startIdx, endIdx) {
    if (totalItems === 0) {
      els.paginationInfo.textContent = "Mostrando 0 de 0 productos";
      els.paginationControls.innerHTML = "";
      return;
    }

    els.paginationInfo.textContent = `Mostrando ${startIdx + 1}–${endIdx} de ${numFormatter.format(totalItems)} productos`;

    if (totalPages <= 1) {
      els.paginationControls.innerHTML = "";
      return;
    }

    const buttons = [];
    buttons.push(
      `<button type="button" class="page-btn" data-page="${state.page - 1}" ${state.page === 1 ? "disabled" : ""} aria-label="Página anterior">‹</button>`
    );

    const windowSize = 5;
    let startPage = Math.max(1, state.page - Math.floor(windowSize / 2));
    let endPage = Math.min(totalPages, startPage + windowSize - 1);
    if (endPage - startPage + 1 < windowSize) {
      startPage = Math.max(1, endPage - windowSize + 1);
    }

    if (startPage > 1) {
      buttons.push(`<button type="button" class="page-btn" data-page="1">1</button>`);
      if (startPage > 2) buttons.push(`<span class="mono" style="padding:0 4px;color:var(--ink-subtle)">…</span>`);
    }

    for (let i = startPage; i <= endPage; i++) {
      buttons.push(
        `<button type="button" class="page-btn ${i === state.page ? "active" : ""}" data-page="${i}">${i}</button>`
      );
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) buttons.push(`<span class="mono" style="padding:0 4px;color:var(--ink-subtle)">…</span>`);
      buttons.push(`<button type="button" class="page-btn" data-page="${totalPages}">${totalPages}</button>`);
    }

    buttons.push(
      `<button type="button" class="page-btn" data-page="${state.page + 1}" ${state.page === totalPages ? "disabled" : ""} aria-label="Página siguiente">›</button>`
    );

    els.paginationControls.innerHTML = buttons.join("");
  }

  function render() {
    const filtered = getFilteredProducts();
    renderStats(filtered);
    els.clearFiltersBtn.classList.toggle("hidden", !hasActiveFilters());

    const totalItems = filtered.length;
    const perPage = state.pageSize === "all" ? Math.max(totalItems, 1) : Number(state.pageSize);
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    if (state.page > totalPages) state.page = totalPages;

    const startIdx = (state.page - 1) * perPage;
    const endIdx = Math.min(totalItems, startIdx + perPage);
    const pageItems = filtered.slice(startIdx, endIdx);

    const isEmpty = totalItems === 0;
    els.emptyState.classList.toggle("hidden", !isEmpty);
    els.tableView.classList.toggle("hidden", isEmpty || state.view !== "table");
    els.gridView.classList.toggle("hidden", isEmpty || state.view !== "grid");

    if (!isEmpty) {
      if (state.view === "table") {
        renderTable(pageItems);
      } else {
        renderGrid(pageItems);
      }
    }

    renderBulkBar(pageItems);
    renderPagination(totalItems, totalPages, startIdx, endIdx);
  }

  // ================= MODALES Y CRUD =================
  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
    const anyOpen = [els.productModal, els.detailModal, els.sellModal, els.confirmModal].some(
      (m) => !m.classList.contains("hidden")
    );
    if (!anyOpen) document.body.style.overflow = "";
  }

  function openCreateModal() {
    els.productForm.reset();
    els.fieldId.value = "";
    els.modalTitle.textContent = "Nuevo producto musical";
    els.modalSubtitle.textContent = "Registra un instrumento, equipo de audio o accesorio en el catálogo.";
    els.fieldCategory.value = state.category !== "all" ? state.category : MUSIC_CATEGORIES[0];
    els.fieldSku.value = generateSkuForCategory(els.fieldCategory.value);
    els.fieldYear.value = new Date().getFullYear();
    els.fieldRating.value = "4.8";
    els.ratingReadout.textContent = "4.8";
    els.formError.classList.add("hidden");
    openModal(els.productModal);
    els.fieldName.focus();
  }

  function openEditModal(id) {
    const product = state.products.find((p) => p.id === id);
    if (!product) return;

    els.fieldId.value = product.id;
    els.fieldName.value = product.name;
    els.fieldBrand.value = product.brand;
    els.fieldSku.value = product.sku;
    els.fieldCategory.value = product.category;
    els.fieldPrice.value = product.price;
    els.fieldStock.value = product.stock;
    els.fieldCondition.value = product.condition || "Nuevo";
    els.fieldYear.value = product.year || 2024;
    els.fieldRating.value = product.rating ?? 4.5;
    els.ratingReadout.textContent = Number(product.rating ?? 4.5).toFixed(1);
    els.fieldDescription.value = product.description || "";
    els.modalTitle.textContent = "Editar producto";
    els.modalSubtitle.textContent = `Modificando ${product.sku}`;
    els.formError.classList.add("hidden");
    openModal(els.productModal);
    els.fieldName.focus();
  }

  function openDetailModal(id) {
    const product = state.products.find((p) => p.id === id);
    if (!product) return;
    state.activeDetailId = id;
    const stockMeta = getStockMeta(product.stock);

    els.detailSkuBadge.textContent = product.sku;
    els.detailTitle.textContent = product.name;
    els.detailSellBtn.textContent = product.stock > 0 ? "Vender" : "Agotado";
    els.detailSellBtn.className = product.stock > 0 ? "btn btn-sell" : "btn btn-sell-out";
    els.detailBody.innerHTML = `
      <div class="detail-specs">
        <div class="detail-spec"><span>Marca</span><strong>${escapeHtml(product.brand)}</strong></div>
        <div class="detail-spec"><span>Categoría</span><strong>${escapeHtml(product.category)}</strong></div>
        <div class="detail-spec"><span>Precio</span><strong class="mono">${formatPrice(product.price)}</strong></div>
        <div class="detail-spec"><span>Inventario</span><strong><span class="stock-badge mono ${stockMeta.cls}">${product.stock} unidades</span></strong></div>
        <div class="detail-spec"><span>Condición / Año</span><strong>${escapeHtml(product.condition)} · ${escapeHtml(product.year)}</strong></div>
        <div class="detail-spec"><span>Calificación</span><strong class="mono"><span class="rating-star">★</span>${Number(product.rating).toFixed(1)} / 5.0</strong></div>
      </div>
      <p class="detail-desc">${escapeHtml(product.description || "Sin descripción adicional.")}</p>
    `;
    openModal(els.detailModal);
  }

  function openSellModal(id) {
    const product = state.products.find((p) => p.id === id);
    if (!product) return;

    const stockMeta = getStockMeta(product.stock);
    els.sellProductId.value = product.id;
    els.sellSkuBadge.textContent = product.sku;
    els.sellProductSubtitle.textContent = `${product.name} · ${product.brand}`;
    els.sellUnitPrice.textContent = formatPrice(product.price);
    els.sellAvailableStock.innerHTML = `<span class="stock-badge mono ${stockMeta.cls}">${product.stock} ${product.stock === 1 ? "unidad" : "unidades"}</span>`;
    els.sellQuantityInput.value = "1";

    updateSellPreview();
    openModal(els.sellModal);

    if (product.stock > 0) {
      els.sellQuantityInput.focus();
      els.sellQuantityInput.select();
    }
  }

  function updateSellPreview() {
    const product = state.products.find((p) => p.id === els.sellProductId.value);
    if (!product) return false;

    const available = Math.max(0, Number(product.stock) || 0);
    const rawValue = els.sellQuantityInput.value.trim();
    const qty = Number(rawValue);
    const isInteger = rawValue !== "" && Number.isInteger(qty);

    els.sellQuantityInput.classList.remove("input-error");
    els.sellRemainingStock.className = "mono";

    if (available === 0) {
      els.sellTotalAmount.textContent = formatPrice(0);
      els.sellRemainingStock.textContent = "0 (agotado)";
      els.sellRemainingStock.classList.add("remaining-error");
      els.sellError.textContent =
        "Este producto está agotado (0 disponibles). No se puede realizar la venta.";
      els.sellError.classList.remove("hidden");
      els.sellQuantityInput.classList.add("input-error");
      els.confirmSellBtn.disabled = true;
      return false;
    }

    if (!isInteger || qty < 1) {
      els.sellTotalAmount.textContent = formatPrice(0);
      els.sellRemainingStock.textContent = `${available} ${available === 1 ? "unidad" : "unidades"}`;
      els.sellError.textContent = "Ingresa una cantidad entera válida (mínimo 1 unidad).";
      els.sellError.classList.remove("hidden");
      els.sellQuantityInput.classList.add("input-error");
      els.confirmSellBtn.disabled = true;
      return false;
    }

    const total = (Number(product.price) || 0) * qty;
    els.sellTotalAmount.textContent = formatPrice(total);

    if (qty > available) {
      const missing = qty - available;
      els.sellRemainingStock.textContent = `Insuficiente (faltan ${missing})`;
      els.sellRemainingStock.classList.add("remaining-error");
      els.sellError.textContent = `No se puede vender ${qty} ${qty === 1 ? "unidad" : "unidades"}: solo hay ${available} disponible${available === 1 ? "" : "s"} en stock.`;
      els.sellError.classList.remove("hidden");
      els.sellQuantityInput.classList.add("input-error");
      els.confirmSellBtn.disabled = true;
      return false;
    }

    const remaining = available - qty;
    els.sellRemainingStock.textContent =
      remaining === 0
        ? "0 unidades (quedará agotado)"
        : `${remaining} ${remaining === 1 ? "unidad" : "unidades"}`;

    if (remaining === 0) {
      els.sellRemainingStock.classList.add("remaining-error");
    } else if (remaining <= 5) {
      els.sellRemainingStock.classList.add("remaining-low");
    } else {
      els.sellRemainingStock.classList.add("remaining-ok");
    }

    els.sellError.classList.add("hidden");
    els.confirmSellBtn.disabled = false;
    return true;
  }

  function handleConfirmSale(event) {
    event.preventDefault();
    if (!updateSellPreview()) return;

    const product = state.products.find((p) => p.id === els.sellProductId.value);
    if (!product) return;

    const available = Math.max(0, Number(product.stock) || 0);
    const qty = Number(els.sellQuantityInput.value.trim());

    if (!Number.isInteger(qty) || qty < 1 || qty > available) {
      updateSellPreview();
      return;
    }

    const total = (Number(product.price) || 0) * qty;
    product.stock = available - qty;
    state.sales.totalUnits += qty;
    state.sales.totalRevenue += total;

    saveProducts(state.products);
    saveSales(state.sales);
    closeModal(els.sellModal);
    render();

    showToast(
      `Venta realizada: ${qty} × ${product.name} (${formatPrice(total)}) · Stock restante: ${product.stock}`,
      () => {
        const target = state.products.find((p) => p.id === product.id);
        if (target) {
          target.stock = (Number(target.stock) || 0) + qty;
        }
        state.sales.totalUnits = Math.max(0, state.sales.totalUnits - qty);
        state.sales.totalRevenue = Math.max(0, state.sales.totalRevenue - total);
        saveProducts(state.products);
        saveSales(state.sales);
        render();
        showToast("Venta cancelada y stock restaurado");
      }
    );
  }

  function openConfirm(title, message, onAccept) {
    els.confirmTitle.textContent = title;
    els.confirmMessage.textContent = message;
    pendingConfirmAction = onAccept;
    openModal(els.confirmModal);
  }

  function handleSaveProduct(event) {
    event.preventDefault();
    const id = els.fieldId.value.trim();
    const name = els.fieldName.value.trim();
    const brand = els.fieldBrand.value.trim();
    const sku = els.fieldSku.value.trim().toUpperCase();
    const category = els.fieldCategory.value;
    const price = Math.round(Number(els.fieldPrice.value));
    const stock = Math.max(0, Math.round(Number(els.fieldStock.value)));
    const condition = els.fieldCondition.value;
    const year = Number(els.fieldYear.value) || new Date().getFullYear();
    const rating = Number(els.fieldRating.value) || 4.5;
    const description = els.fieldDescription.value.trim();

    if (!name || !brand || !sku) {
      els.formError.textContent = "Nombre, marca y SKU son campos obligatorios.";
      els.formError.classList.remove("hidden");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      els.formError.textContent = "Ingresa un precio válido mayor a $0 MXN.";
      els.formError.classList.remove("hidden");
      return;
    }

    const skuDuplicate = state.products.some((p) => p.sku.toUpperCase() === sku && p.id !== id);
    if (skuDuplicate) {
      els.formError.textContent = `El SKU "${sku}" ya existe en el catálogo. Usa otro o pulsa "Auto".`;
      els.formError.classList.remove("hidden");
      return;
    }

    if (id) {
      const idx = state.products.findIndex((p) => p.id === id);
      if (idx !== -1) {
        state.products[idx] = {
          ...state.products[idx],
          name,
          brand,
          sku,
          category,
          price,
          stock,
          condition,
          year,
          rating,
          description
        };
        showToast(`Actualizado: ${name}`);
      }
    } else {
      const created = {
        id: generateProductId(),
        sku,
        name,
        brand,
        category,
        price,
        stock,
        rating,
        year,
        condition,
        description
      };
      state.products.unshift(created);
      state.page = 1;
      showToast(`Producto creado: ${name}`);
    }

    saveProducts(state.products);
    populateCategorySelects();
    closeModal(els.productModal);
    render();
  }

  function deleteSingleProduct(id) {
    const idx = state.products.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const target = state.products[idx];

    openConfirm(
      "Eliminar producto",
      `¿Seguro que deseas eliminar "${target.name}" (${target.sku}) del catálogo?`,
      () => {
        const snapshot = { item: target, index: idx };
        state.products.splice(idx, 1);
        state.selectedIds.delete(id);
        saveProducts(state.products);
        populateCategorySelects();
        closeModal(els.detailModal);
        render();

        showToast(`Eliminado: ${target.name}`, () => {
          state.products.splice(Math.min(snapshot.index, state.products.length), 0, snapshot.item);
          saveProducts(state.products);
          populateCategorySelects();
          render();
          showToast("Producto restaurado");
        });
      }
    );
  }

  function duplicateProduct(id) {
    const source = state.products.find((p) => p.id === id);
    if (!source) return;
    const copy = {
      ...source,
      id: generateProductId(),
      sku: generateSkuForCategory(source.category),
      name: `${source.name} (Copia)`
    };
    state.products.unshift(copy);
    saveProducts(state.products);
    populateCategorySelects();
    closeModal(els.detailModal);
    state.page = 1;
    render();
    showToast(`Duplicado como ${copy.sku}`);
  }

  function adjustStock(id, delta) {
    const product = state.products.find((p) => p.id === id);
    if (!product) return;
    const next = Math.max(0, (Number(product.stock) || 0) + delta);
    if (next === product.stock) return;
    product.stock = next;
    saveProducts(state.products);
    render();
  }

  // ================= IMPORTAR / EXPORTAR =================
  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    const json = JSON.stringify(state.products, null, 2);
    downloadFile(json, `ddt-catalogo-${state.products.length}.json`, "application/json;charset=utf-8");
    showToast(`Respaldo JSON exportado (${state.products.length} productos)`);
  }

  function exportCsv() {
    const headers = ["SKU", "Nombre", "Marca", "Categoría", "Precio_MXN", "Stock", "Condición", "Año", "Calificación", "Descripción"];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
    const rows = state.products.map((p) =>
      [p.sku, p.name, p.brand, p.category, p.price, p.stock, p.condition, p.year, p.rating, p.description]
        .map(escapeCsv)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    downloadFile(csv, `ddt-catalogo-${state.products.length}.csv`, "text/csv;charset=utf-8");
    showToast(`Catálogo CSV exportado (${state.products.length} productos)`);
  }

  function handleImportJson(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed) || parsed.length === 0) {
          throw new Error("El archivo debe contener un arreglo de productos.");
        }
        const sanitized = parsed
          .filter((p) => p && p.name && p.brand)
          .map((p, index) => ({
            id: p.id || generateProductId() + index,
            sku: String(p.sku || `IMP-${String(index + 1).padStart(3, "0")}`).toUpperCase(),
            name: String(p.name),
            brand: String(p.brand),
            category: String(p.category || MUSIC_CATEGORIES[0]),
            price: Math.max(1, Math.round(Number(p.price) || 100)),
            stock: Math.max(0, Math.round(Number(p.stock) || 0)),
            rating: Math.min(5, Math.max(1, Number(p.rating) || 4.5)),
            year: Number(p.year) || 2024,
            condition: String(p.condition || "Nuevo"),
            description: String(p.description || "")
          }));

        if (sanitized.length === 0) {
          throw new Error("No se encontraron productos válidos.");
        }

        state.products = sanitized;
        state.selectedIds.clear();
        state.page = 1;
        saveProducts(state.products);
        populateCategorySelects();
        render();
        showToast(`Importados ${sanitized.length} productos correctamente`);
      } catch (err) {
        showToast(`Error al importar: ${err.message}`);
      } finally {
        els.importJsonInput.value = "";
      }
    };
    reader.readAsText(file);
  }

  // ================= TEMA =================
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved || "dark");
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    const isDark = theme === "dark";
    els.themeIconSun.classList.toggle("hidden", !isDark);
    els.themeIconMoon.classList.toggle("hidden", isDark);
  }

  // ================= EVENTOS =================
  function resetAllFilters() {
    state.search = "";
    state.category = "all";
    state.stockStatus = "all";
    state.condition = "all";
    state.sort = "default";
    state.page = 1;

    els.searchInput.value = "";
    els.categoryFilter.value = "all";
    els.stockFilter.value = "all";
    els.conditionFilter.value = "all";
    els.sortSelect.value = "default";
    render();
  }

  function bindEvents() {
    els.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      state.page = 1;
      render();
    });

    els.categoryFilter.addEventListener("change", (e) => {
      state.category = e.target.value;
      state.page = 1;
      render();
    });

    els.stockFilter.addEventListener("change", (e) => {
      state.stockStatus = e.target.value;
      state.page = 1;
      render();
    });

    els.conditionFilter.addEventListener("change", (e) => {
      state.condition = e.target.value;
      state.page = 1;
      render();
    });

    els.sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      state.page = 1;
      render();
    });

    els.clearFiltersBtn.addEventListener("click", resetAllFilters);
    els.emptyResetFiltersBtn.addEventListener("click", resetAllFilters);
    els.emptyAddBtn.addEventListener("click", openCreateModal);

    els.mobileFilterToggle.addEventListener("click", () => {
      const open = els.filtersRow.classList.toggle("open");
      els.mobileFilterToggle.setAttribute("aria-expanded", String(open));
    });

    els.viewTableBtn.addEventListener("click", () => {
      state.view = "table";
      els.viewTableBtn.classList.add("active");
      els.viewGridBtn.classList.remove("active");
      els.viewTableBtn.setAttribute("aria-pressed", "true");
      els.viewGridBtn.setAttribute("aria-pressed", "false");
      render();
    });

    els.viewGridBtn.addEventListener("click", () => {
      state.view = "grid";
      els.viewGridBtn.classList.add("active");
      els.viewTableBtn.classList.remove("active");
      els.viewGridBtn.setAttribute("aria-pressed", "true");
      els.viewTableBtn.setAttribute("aria-pressed", "false");
      render();
    });

    els.pageSizeSelect.addEventListener("change", (e) => {
      state.pageSize = e.target.value === "all" ? "all" : Number(e.target.value);
      state.page = 1;
      render();
    });

    els.paginationControls.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-page]");
      if (!btn || btn.disabled) return;
      state.page = Number(btn.dataset.page);
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Acciones delegadas en tabla y tarjetas
    const handleCatalogAction = (e) => {
      const checkbox = e.target.closest(".row-checkbox");
      if (checkbox) {
        const id = checkbox.dataset.id;
        if (checkbox.checked) state.selectedIds.add(id);
        else state.selectedIds.delete(id);
        render();
        return;
      }

      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;
      const { action, id } = actionEl.dataset;

      if (action === "sell") openSellModal(id);
      else if (action === "detail") openDetailModal(id);
      else if (action === "edit") openEditModal(id);
      else if (action === "delete") deleteSingleProduct(id);
      else if (action === "stock-inc") adjustStock(id, 1);
      else if (action === "stock-dec") adjustStock(id, -1);
    };

    els.tableBody.addEventListener("click", handleCatalogAction);
    els.gridView.addEventListener("click", handleCatalogAction);

    // Selección múltiple
    els.selectAllCheckbox.addEventListener("change", (e) => {
      const checkboxes = els.tableBody.querySelectorAll(".row-checkbox");
      checkboxes.forEach((cb) => {
        if (e.target.checked) state.selectedIds.add(cb.dataset.id);
        else state.selectedIds.delete(cb.dataset.id);
      });
      render();
    });

    els.bulkClearBtn.addEventListener("click", () => {
      state.selectedIds.clear();
      render();
    });

    els.bulkDeleteBtn.addEventListener("click", () => {
      const count = state.selectedIds.size;
      if (count === 0) return;
      openConfirm(
        "Eliminar selección",
        `¿Deseas eliminar los ${count} productos seleccionados? Esta acción actualizará el inventario.`,
        () => {
          const removedIds = new Set(state.selectedIds);
          const backup = [...state.products];
          state.products = state.products.filter((p) => !removedIds.has(p.id));
          state.selectedIds.clear();
          saveProducts(state.products);
          populateCategorySelects();
          render();

          showToast(`Se eliminaron ${count} productos`, () => {
            state.products = backup;
            saveProducts(state.products);
            populateCategorySelects();
            render();
            showToast("Selección restaurada");
          });
        }
      );
    });

    // Modales
    els.newProductBtn.addEventListener("click", openCreateModal);
    els.productForm.addEventListener("submit", handleSaveProduct);

    // Modal de venta
    els.sellForm.addEventListener("submit", handleConfirmSale);
    els.sellQuantityInput.addEventListener("input", updateSellPreview);

    els.sellQtyDecBtn.addEventListener("click", () => {
      const current = Number(els.sellQuantityInput.value) || 1;
      els.sellQuantityInput.value = String(Math.max(1, Math.floor(current) - 1));
      updateSellPreview();
    });

    els.sellQtyIncBtn.addEventListener("click", () => {
      const current = Number(els.sellQuantityInput.value) || 0;
      els.sellQuantityInput.value = String(Math.max(1, Math.floor(current) + 1));
      updateSellPreview();
    });

    els.sellQtyMaxBtn.addEventListener("click", () => {
      const product = state.products.find((p) => p.id === els.sellProductId.value);
      if (!product) return;
      els.sellQuantityInput.value = String(Math.max(1, Number(product.stock) || 0));
      updateSellPreview();
    });

    els.fieldRating.addEventListener("input", (e) => {
      els.ratingReadout.textContent = Number(e.target.value).toFixed(1);
    });

    els.generateSkuBtn.addEventListener("click", () => {
      els.fieldSku.value = generateSkuForCategory(els.fieldCategory.value);
    });

    els.fieldCategory.addEventListener("change", () => {
      if (!els.fieldId.value) {
        els.fieldSku.value = generateSkuForCategory(els.fieldCategory.value);
      }
    });

    els.detailSellBtn.addEventListener("click", () => {
      const id = state.activeDetailId;
      closeModal(els.detailModal);
      if (id) openSellModal(id);
    });

    els.detailEditBtn.addEventListener("click", () => {
      const id = state.activeDetailId;
      closeModal(els.detailModal);
      if (id) openEditModal(id);
    });

    els.detailDuplicateBtn.addEventListener("click", () => {
      if (state.activeDetailId) duplicateProduct(state.activeDetailId);
    });

    els.detailDeleteBtn.addEventListener("click", () => {
      if (state.activeDetailId) deleteSingleProduct(state.activeDetailId);
    });

    els.confirmAcceptBtn.addEventListener("click", () => {
      const fn = pendingConfirmAction;
      pendingConfirmAction = null;
      closeModal(els.confirmModal);
      if (typeof fn === "function") fn();
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });

    [els.productModal, els.detailModal, els.sellModal, els.confirmModal].forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        [els.confirmModal, els.sellModal, els.detailModal, els.productModal].forEach((m) => {
          if (!m.classList.contains("hidden")) closeModal(m);
        });
        els.dataMenu.classList.add("hidden");
      }
    });

    // Menú de datos
    els.dataMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isHidden = els.dataMenu.classList.toggle("hidden");
      els.dataMenuBtn.setAttribute("aria-expanded", String(!isHidden));
    });

    document.addEventListener("click", () => {
      els.dataMenu.classList.add("hidden");
      els.dataMenuBtn.setAttribute("aria-expanded", "false");
    });

    els.exportCsvBtn.addEventListener("click", exportCsv);
    els.exportJsonBtn.addEventListener("click", exportJson);
    els.importJsonInput.addEventListener("change", handleImportJson);

    els.resetCatalogBtn.addEventListener("click", () => {
      openConfirm(
        "Restaurar catálogo inicial",
        `Se restaurarán los ${INITIAL_PRODUCTS.length} productos musicales originales, se reiniciará el contador de ventas y se reemplazarán los cambios actuales.`,
        () => {
          state.products = INITIAL_PRODUCTS.map((item) => ({ ...item }));
          state.sales = { totalUnits: 0, totalRevenue: 0 };
          state.selectedIds.clear();
          saveProducts(state.products);
          saveSales(state.sales);
          populateCategorySelects();
          resetAllFilters();
          showToast(`Catálogo restaurado (${state.products.length} productos)`);
        }
      );
    });

    // Tema
    els.themeToggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  // ================= INICIO =================
  function init() {
    initTheme();
    state.products = loadProducts();
    state.sales = loadSales();
    populateCategorySelects();
    bindEvents();
    render();
  }

  init();
})();
