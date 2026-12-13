import { ui } from "@/i18n";
import { downloadFile, toCSV } from "@/lib/tableExport";

export function initAdvancedTable(
    tableId: string,
    data: Record<string, any>[],
    allColumns: { key: string; label: string; visible?: boolean }[],
    visibleColumns: { key: string; label: string; visible?: boolean }[] = [],
    columnFilter: string | null = null,
    columnFilter2: string | null = null,
    filterDefaultValue: string = "",
    filterDefaultValue2: string = "",
    columnFilter3: string | null = null,
    filterDefaultValue3: string = "",
    columnFilter4: string | null = null,
    filterDefaultValue4: string = "",
    // Optional slots 5+ (exact-match, AND-combined), for tables that need more
    // than four filters (e.g. Initiative Management). Element ids continue the
    // `${tableId}-filterN` sequence. Empty by default → no behaviour change.
    extraFilters: { param: string | null; defaultValue?: string }[] = []
) {
    // Normalize a value for filter comparison: strip a leading `N-` ordinal
    // prefix so a bare seeded code (e.g. `IN_USE`) matches the prefixed
    // list_items.value the dropdown carries (e.g. `6-IN_USE`). No-op for
    // codes without a prefix (categories, favorite "yes"/"no").
    const normFilter = (v: unknown): string => String(v ?? "").replace(/^\d+-/, "");

    // Remove any open master-detail expansion rows. Called before every
    // re-render (filter/search/paginate) so injected `[data-detail-row]`
    // siblings never throw off the data[rowIndex] alignment or pagination
    // counts (which assume one <tr> per data row).
    const purgeDetailRows = () => {
        document
            .querySelectorAll(`#${tableId} tbody tr[data-detail-row]`)
            .forEach((r) => r.remove());
    };
    // Si visibleColumns no se pasa o está vacío, usar allColumns como fallback
    const columns = visibleColumns.length > 0 ? visibleColumns : allColumns;

    let currentPage = 1;
    let perPage = 10;

    // Get current locale from localStorage or default to 'en'
    const getCurrentLocale = (): 'en' | 'es' => {
        const stored = localStorage.getItem("lang");
        return (stored === 'es' || stored === 'en') ? stored : 'en';
    };

    // Helper to get nested translation value
    const t = (key: string): string => {
        const locale = getCurrentLocale();
        const keys = key.split('.');
        let value: any = ui[locale];
        for (const k of keys) {
            value = value?.[k];
            if (value === undefined) return key;
        }
        return value ?? key;
    };

    const table = document.getElementById(tableId) as HTMLTableElement | null;
    if (!table) return;

    const tbody = table.querySelector("tbody");
    if (!tbody) return;

    /* ======================
       TREE MODE (DataTable `treeParentKey`)
       Rows arrive depth-first with data-tree-id / data-tree-parent. A row shows
       only when every ancestor is expanded; roots start expanded (the server
       renders their toggles aria-expanded="true"), so two levels show by default.
       While a search or filter is active, matches show with their ancestors so
       each hit keeps its place in the hierarchy.
    ====================== */
    const isTree = table.hasAttribute("data-tree");
    const treeParent = new Map<string, string | null>();
    const expanded = new Set<string>();
    if (isTree) {
        tbody.querySelectorAll<HTMLTableRowElement>("tr[data-tree-id]").forEach((r) => {
            treeParent.set(r.dataset.treeId!, r.dataset.treeParent || null);
        });
        tbody
            .querySelectorAll<HTMLElement>('[data-tree-toggle][aria-expanded="true"]')
            .forEach((b) => expanded.add(b.dataset.treeToggle!));
    }
    const ancestorsExpanded = (id: string): boolean => {
        for (let p = treeParent.get(id) ?? null; p; p = treeParent.get(p) ?? null) {
            if (!expanded.has(p)) return false;
        }
        return true;
    };
    if (isTree) {
        // A hierarchy reads best on one page: expanding a node shouldn't push its
        // children onto the next one. Start at the largest page size offered.
        perPage = 50;
        const sizeSelect = document.getElementById(`${tableId}-per-page`) as HTMLSelectElement | null;
        if (sizeSelect) sizeSelect.value = "50";

        tbody.addEventListener("click", (e) => {
            const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-tree-toggle]");
            if (!btn) return;
            e.stopPropagation();
            const id = btn.dataset.treeToggle!;
            const open = !expanded.has(id);
            if (open) expanded.add(id);
            else expanded.delete(id);
            btn.setAttribute("aria-expanded", String(open));
            const glyph = btn.querySelector("span");
            if (glyph) glyph.textContent = open ? "−" : "+";
            applyFilters({ keepPage: true });
        });
    }

    /* ======================
       SEARCH
    ====================== */
    const searchInput = document.getElementById(
        `${tableId}-search`
    ) as HTMLInputElement | null;

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            applyFilters();
        });
    }

    /* ======================
       COLUMN FILTER (up to two filters, AND-combined)
    ====================== */
    // A filter slot may be a <select> (toolbar or in a column header), an
    // <input type="checkbox"> rendered as a toggle, OR an aria-pressed <button>
    // (the shared FavoritesPill). Bound by id, so it works wherever it lives.
    type FilterEl = HTMLSelectElement | HTMLInputElement | HTMLButtonElement | null;
    const filterSelect = document.getElementById(`${tableId}-filter`) as FilterEl;
    const filterSelect2 = document.getElementById(`${tableId}-filter2`) as FilterEl;
    const filterSelect3 = document.getElementById(`${tableId}-filter3`) as FilterEl;
    const filterSelect4 = document.getElementById(`${tableId}-filter4`) as FilterEl;

    let filterKey: string | null = null;
    let filterKey2: string | null = null;
    let filterKey3: string | null = null;
    let filterKey4: string | null = null;

    const extraSlots = extraFilters.map((f, i) => ({
        el: document.getElementById(`${tableId}-filter${i + 5}`) as FilterEl,
        param: f.param,
        defaultValue: f.defaultValue ?? "",
        key: null as string | null,
    }));

    const isCheckbox = (el: FilterEl): el is HTMLInputElement =>
        el instanceof HTMLInputElement && el.type === "checkbox";
    // An aria-pressed <button> toggle (the shared FavoritesPill).
    const isToggleButton = (el: FilterEl): el is HTMLButtonElement =>
        el instanceof HTMLButtonElement;

    // Read/write a slot's value uniformly across <select>, toggle <input>, and
    // aria-pressed <button>. A toggle's "on" value comes from data-on-value
    // (defaults to "yes").
    const slotValue = (el: FilterEl): string => {
        if (!el) return "";
        if (isCheckbox(el)) return el.checked ? (el.dataset.onValue || "yes") : "";
        if (isToggleButton(el))
            return el.getAttribute("aria-pressed") === "true" ? (el.dataset.onValue || "yes") : "";
        return el.value ?? "";
    };
    const setSlotValue = (el: FilterEl, value: string): void => {
        if (!el) return;
        if (isCheckbox(el)) el.checked = value !== "" && value === (el.dataset.onValue || "yes");
        else if (isToggleButton(el)) el.setAttribute("aria-pressed", String(value !== ""));
        else el.value = value;
    };

    // Toggle the "active" highlight on a header funnel when its filter has a value.
    const markHeaderFilterActive = (el: FilterEl, active: boolean): void => {
        const host = el?.closest<HTMLElement>("[data-dt-head-filter]");
        if (host) host.classList.toggle("dt-head-filter--active", active);
    };

    /* ======================
       RESET FILTERS
       Clears every filter slot; shown only when one of them is active. The
       search is NOT part of it: the search box has its own clear (×), so a
       reset that also reacted to the search would be the same control twice.
       Tables without filters render no reset button at all (DataTableToolbar).
       Declared before the filter-init blocks because those call applyFilters()
       on load, and applyFilters() calls updateResetVisibility().
    ====================== */
    const resetBtn = document.getElementById(`${tableId}-reset`);

    const isColumnFilterActive = (): boolean =>
        Boolean(
            slotValue(filterSelect) ||
            slotValue(filterSelect2) ||
            slotValue(filterSelect3) ||
            slotValue(filterSelect4) ||
            extraSlots.some((s) => slotValue(s.el))
        );

    const isFilterActive = (): boolean =>
        Boolean((searchInput?.value ?? "") || isColumnFilterActive());

    const updateResetVisibility = () => {
        if (!resetBtn) return;
        resetBtn.classList.toggle("hidden", !isColumnFilterActive());
    };

    // Write a filter's current value back to the URL (replaceState, no reload) so
    // that a later reload — e.g. the one after a create/edit/delete save — restores
    // the same filter selection instead of snapping back to the original URL. The
    // init blocks below read these same params via urlParams.get(columnFilterN).
    const syncFilterParam = (param: string | null, value: string) => {
        if (!param) return;
        const url = new URL(window.location.href);
        if (value) url.searchParams.set(param, value);
        else url.searchParams.delete(param);
        window.history.replaceState({}, "", url.toString());
    };

    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            setSlotValue(filterSelect, "");
            setSlotValue(filterSelect2, "");
            setSlotValue(filterSelect3, "");
            setSlotValue(filterSelect4, "");
            syncFilterParam(columnFilter, "");
            syncFilterParam(columnFilter2, "");
            syncFilterParam(columnFilter3, "");
            syncFilterParam(columnFilter4, "");
            extraSlots.forEach((s) => {
                setSlotValue(s.el, "");
                syncFilterParam(s.param, "");
            });
            applyFilters();
        });
    }

    // Bind a filter slot's change → (sync URL + re-filter). <select>/<input> use
    // "change"; an aria-pressed <button> (FavoritesPill) has no change event, so
    // it toggles on "click". After a header-funnel <select> changes, close its
    // <details> so the list doesn't linger over the filtered table.
    const bindFilterControl = (el: FilterEl, param: string | null): void => {
        if (!el) return;
        if (isToggleButton(el)) {
            el.addEventListener("click", () => {
                const on = el.getAttribute("aria-pressed") === "true";
                el.setAttribute("aria-pressed", String(!on));
                syncFilterParam(param, slotValue(el));
                applyFilters();
            });
        } else {
            el.addEventListener("change", () => {
                syncFilterParam(param, slotValue(el));
                applyFilters();
                el.closest<HTMLElement>("[data-dt-head-filter]")?.removeAttribute("open");
            });
        }
    };

    if (filterSelect) {
        filterKey = filterSelect.dataset.columnKey ?? null;

        // 🔹 Obtener valor inicial desde URL; si no, usar el valor por defecto
        const urlParams = new URLSearchParams(window.location.search);
        const filterParam = columnFilter ? urlParams.get(columnFilter) : null;
        let initialValue = filterParam ?? filterDefaultValue;
        setSlotValue(filterSelect, initialValue);

        // A select without the "all" option (DataTable `filterNoAll`, master-detail
        // pages) must always hold a master: with no or an unknown value, take the
        // first one and write it to the URL so the create form and reloads see it.
        if (
            filterSelect instanceof HTMLSelectElement &&
            filterSelect.selectedIndex < 0 &&
            filterSelect.options.length > 0
        ) {
            filterSelect.selectedIndex = 0;
            initialValue = filterSelect.value;
            syncFilterParam(columnFilter, initialValue);
        }

        bindFilterControl(filterSelect, columnFilter);

        if (initialValue) {
            applyFilters();
        }
    }

    if (filterSelect2) {
        filterKey2 = filterSelect2.dataset.columnKey ?? null;

        const urlParams = new URLSearchParams(window.location.search);
        const filterParam2 = columnFilter2 ? urlParams.get(columnFilter2) : null;
        const initialValue2 = filterParam2 ?? filterDefaultValue2;
        setSlotValue(filterSelect2, initialValue2);

        bindFilterControl(filterSelect2, columnFilter2);

        if (initialValue2) {
            applyFilters();
        }
    }

    if (filterSelect3) {
        filterKey3 = filterSelect3.dataset.columnKey ?? null;

        const urlParams = new URLSearchParams(window.location.search);
        const filterParam3 = columnFilter3 ? urlParams.get(columnFilter3) : null;
        const initialValue3 = filterParam3 ?? filterDefaultValue3;
        setSlotValue(filterSelect3, initialValue3);

        bindFilterControl(filterSelect3, columnFilter3);

        if (initialValue3) {
            applyFilters();
        }
    }

    if (filterSelect4) {
        filterKey4 = filterSelect4.dataset.columnKey ?? null;

        const urlParams = new URLSearchParams(window.location.search);
        const filterParam4 = columnFilter4 ? urlParams.get(columnFilter4) : null;
        const initialValue4 = filterParam4 ?? filterDefaultValue4;
        setSlotValue(filterSelect4, initialValue4);

        bindFilterControl(filterSelect4, columnFilter4);

        if (initialValue4) {
            applyFilters();
        }
    }

    extraSlots.forEach((s) => {
        if (!s.el) return;
        s.key = s.el.dataset.columnKey ?? null;
        const urlParams = new URLSearchParams(window.location.search);
        const initial = (s.param ? urlParams.get(s.param) : null) ?? s.defaultValue;
        setSlotValue(s.el, initial);
        bindFilterControl(s.el, s.param);
        if (initial) applyFilters();
    });

    // Reflect initial state (e.g. a filterDefaultValue applied above, or none).
    updateResetVisibility();

    // Close any open header-filter funnel when clicking outside it (the native
    // <details> has no auto-dismiss). The in-funnel <select> change handler
    // closes its own funnel; this covers clicks elsewhere on the page.
    document.addEventListener("click", (e) => {
        const target = e.target as HTMLElement;
        document
            .querySelectorAll<HTMLDetailsElement>("details[data-dt-head-filter][open]")
            .forEach((d) => {
                if (!d.contains(target)) d.removeAttribute("open");
            });
    });

    // Header funnels live inside the table's `overflow-x-auto` wrapper. CSS forces
    // `overflow-y` to `auto` when `overflow-x` is `auto`, so the wrapper clips on
    // BOTH axes — and the downward dropdown gets cut off when the table is short
    // (e.g. a filter matched few/zero rows: "the filter list is hidden when the
    // table is empty"). On open, pin the panel with `position: fixed` anchored
    // under its summary so it escapes the clip; reset the inline styles on close.
    document
        .querySelectorAll<HTMLDetailsElement>(`#${tableId} details[data-dt-head-filter]`)
        .forEach((details) => {
            const panel = details.querySelector<HTMLElement>(".dt-head-filter-panel");
            const summary = details.querySelector<HTMLElement>("summary");
            if (!panel || !summary) return;
            details.addEventListener("toggle", () => {
                if (!details.open) {
                    panel.style.cssText = "";
                    return;
                }
                const r = summary.getBoundingClientRect();
                const width = panel.offsetWidth || 192; // min-w-[12rem]
                const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
                panel.style.position = "fixed";
                panel.style.top = `${Math.round(r.bottom + 4)}px`;
                panel.style.left = `${Math.round(left)}px`;
                panel.style.marginTop = "0";
            });
        });

    /* ======================
       FILTRO COMBINADO
    ====================== */
    function applyFilters(opts: { keepPage?: boolean } = {}) {
        // Collapse any open detail-expansion rows first so the index/data
        // alignment below stays 1:1 with `data`.
        purgeDetailRows();

        const searchTerm = searchInput?.value.toLowerCase() ?? "";
        const filterValue = slotValue(filterSelect);
        const filterValue2 = slotValue(filterSelect2);
        const filterValue3 = slotValue(filterSelect3);
        const filterValue4 = slotValue(filterSelect4);

        // Keep any column-header funnel highlighted while its filter is set.
        markHeaderFilterActive(filterSelect, !!filterValue);
        markHeaderFilterActive(filterSelect2, !!filterValue2);
        markHeaderFilterActive(filterSelect3, !!filterValue3);
        markHeaderFilterActive(filterSelect4, !!filterValue4);
        const extraValues = extraSlots.map((s) => slotValue(s.el));
        extraSlots.forEach((s, i) => markHeaderFilterActive(s.el, !!extraValues[i]));

        const rows = Array.from(tbody.querySelectorAll("tr")) as HTMLTableRowElement[];
        const matched: boolean[] = [];

        rows.forEach((row, rowIndex) => {
            let visible = true;
            const rowData = data[rowIndex];

            // 🔍 Search global
            if (searchTerm) {
                const text = row.textContent?.toLowerCase() ?? "";
                visible = visible && text.includes(searchTerm);
            }

            // 🏷️ Filtro por columna (búsqueda en los datos, no en el DOM).
            // Prefix-normalized so e.g. status "IN_USE" matches "6-IN_USE".
            if (filterValue && filterKey && rowData) {
                const cellValue = String(rowData[filterKey] ?? "");
                visible = visible && normFilter(cellValue) === normFilter(filterValue);
            }

            // 🏷️ Segundo filtro (AND con el primero)
            if (filterValue2 && filterKey2 && rowData) {
                const cellValue2 = String(rowData[filterKey2] ?? "");
                visible = visible && normFilter(cellValue2) === normFilter(filterValue2);
            }

            // 🏷️ Tercer filtro (AND) — e.g. favorites ("yes"/"no").
            if (filterValue3 && filterKey3 && rowData) {
                const cellValue3 = String(rowData[filterKey3] ?? "");
                visible = visible && normFilter(cellValue3) === normFilter(filterValue3);
            }

            // 🏷️ Cuarto filtro (AND) — membership match: the cell may hold a
            // comma-separated multi-value field (e.g. access "VIEW,MANAGE,PUBLIC").
            // A single-token field still matches (superset of exact equality).
            if (filterValue4 && filterKey4 && rowData) {
                const tokens = String(rowData[filterKey4] ?? "")
                    .split(",")
                    .map((s) => normFilter(s.trim()))
                    .filter(Boolean);
                visible = visible && tokens.includes(normFilter(filterValue4));
            }

            // 🏷️ Slots 5+ (AND, exact match)
            extraSlots.forEach((s, i) => {
                const v = extraValues[i];
                if (v && s.key && rowData) {
                    visible = visible && normFilter(String(rowData[s.key] ?? "")) === normFilter(v);
                }
            });

            matched[rowIndex] = visible;
        });

        if (isTree) {
            if (isFilterActive()) {
                const keep = new Set<string>();
                rows.forEach((row, i) => {
                    if (!matched[i]) return;
                    for (let id = row.dataset.treeId ?? null; id && !keep.has(id); id = treeParent.get(id) ?? null) {
                        keep.add(id);
                    }
                });
                rows.forEach((row, i) => (matched[i] = keep.has(row.dataset.treeId ?? "")));
            } else {
                rows.forEach((row, i) => (matched[i] = ancestorsExpanded(row.dataset.treeId ?? "")));
            }
        }
        rows.forEach((row, i) => row.classList.toggle("hidden-by-filter", !matched[i]));
        if (!opts.keepPage) currentPage = 1;
        renderPagination();
        updateResetVisibility();
    }

    /* ======================
       UTIL
    ====================== */
    function getColumnIndex(key: string): number {
        // First try to match by data-column-key attribute
        const headers = table.querySelectorAll("thead th");
        for (let i = 0; i < headers.length; i++) {
            if (headers[i].getAttribute("data-column-key") === key) {
                return i;
            }
        }
        // Fallback: match by column position in the columns array
        const columnIndex = columns.findIndex(col => col.key === key);
        return columnIndex !== -1 ? columnIndex : -1;
    }

    /* ======================
     EXPORT DROPDOWN
    ====================== */
    const exportBtn = document.getElementById(`${tableId}-export-btn`);
    const exportMenu = document.getElementById(`${tableId}-export-menu`);

    if (exportBtn && exportMenu) {
        exportBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            exportMenu.classList.toggle("hidden");
        });

        document.addEventListener("click", () => {
            exportMenu.classList.add("hidden");
        });
    }

    /* ======================
    EXPORT ACTIONS
    ====================== */
    //const exportMenu = document.getElementById(`${tableId}-export-menu`);

    if (exportMenu) {
        exportMenu.addEventListener("click", (e) => {
            const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(
                "[data-export]"
            );
            if (!btn) return;

            const type = btn.dataset.export;
            if (!type) return;

            switch (type) {
                case "csv":
                    downloadFile(
                        toCSV(data, columns),
                        `${tableId}.csv`,
                        "text/csv"
                    );
                    break;

                case "json":
                    downloadFile(
                        JSON.stringify(data, null, 2),
                        `${tableId}.json`,
                        "application/json"
                    );
                    break;

                case "txt":
                    downloadFile(
                        toTXT(data, columns),
                        `${tableId}.txt`,
                        "text/plain"
                    );
                    break;

                case "sql":
                    downloadFile(
                        toSQL(data, columns),
                        `${tableId}.sql`,
                        "application/sql"
                    );
                    break;
            }
        });
    }

    function getVisibleRows(): HTMLTableRowElement[] {
        const rows = Array.from(
            table.querySelectorAll<HTMLTableRowElement>("tbody tr")
        );
        return rows.filter(row => !row.classList.contains("hidden-by-filter"));
    }

    function renderPagination() {
        const allRows = Array.from(
            table.querySelectorAll<HTMLTableRowElement>("tbody tr")
        );

        // 🔹 SOLO filas que pasan el filtro
        const filteredRows = allRows.filter(
            (row) => !row.classList.contains("hidden-by-filter")
        );

        const total = filteredRows.length;
        const totalPages = Math.ceil(total / perPage) || 1;

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const start = (currentPage - 1) * perPage;
        const end = start + perPage;

        // 🔹 Primero ocultar TODAS
        allRows.forEach((row) => {
            row.classList.add("hidden");
        });

        // 🔹 Mostrar solo las filas visibles de esta página
        filteredRows.slice(start, end).forEach((row) => {
            row.classList.remove("hidden");
        });

        // Hand off from the CSS pre-pagination cap (which showed the first page
        // pre-hydration to avoid a render-all-then-collapse jump) to JS row
        // management. No-op after the first render.
        document
            .getElementById(tableId)
            ?.querySelector("tbody[data-dt-prepaginate]")
            ?.removeAttribute("data-dt-prepaginate");

        // 🔹 Info
        const info = document.getElementById(`${tableId}-pagination-info`);
        if (info) {
            if (total === 0) {
                info.textContent = t("data_table.no_results");
                info.setAttribute("data-i18n", "data_table.no_results");

            } else {
                // Build structured HTML with separate translatable elements
                info.innerHTML = `
                    <span data-i18n="data_table.showing">${t("data_table.showing")}</span>
                    <span>${start + 1}–${Math.min(end, total)}</span>
                    <span data-i18n="data_table.of">${t("data_table.of")}</span>
                    <span>${total}</span>
                `;
                info.removeAttribute("data-i18n");

            }
        }

        // 🔹 Pages
        const pages = document.getElementById(`${tableId}-pages`);
        if (pages) {
            pages.innerHTML = "";

            for (let i = 1; i <= totalPages; i++) {
                const btn = document.createElement("button");
                btn.textContent = String(i);
                btn.className =
                    "px-3 py-1 text-sm rounded " +
                    (i === currentPage
                        ? "bg-indigo-600 text-white"
                        : "border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800");

                btn.addEventListener("click", () => {
                    currentPage = i;
                    renderPagination();
                });

                pages.appendChild(btn);
            }
        }

        // 🔹 Update prev/next button states
        const prevBtn = document.getElementById(`${tableId}-prev`);
        const nextBtn = document.getElementById(`${tableId}-next`);

        if (prevBtn) {
            if (currentPage === 1) {
                prevBtn.disabled = true;
                prevBtn.classList.add("opacity-50", "cursor-not-allowed");
            } else {
                prevBtn.disabled = false;
                prevBtn.classList.remove("opacity-50", "cursor-not-allowed");
            }
        }

        if (nextBtn) {
            if (currentPage === totalPages) {
                nextBtn.disabled = true;
                nextBtn.classList.add("opacity-50", "cursor-not-allowed");
            } else {
                nextBtn.disabled = false;
                nextBtn.classList.remove("opacity-50", "cursor-not-allowed");
            }
        }
    }

    document
        .getElementById(`${tableId}-prev`)
        ?.addEventListener("click", () => {
            if (currentPage > 1) {
                currentPage--;
                renderPagination();
            }
        });

    document
        .getElementById(`${tableId}-next`)
        ?.addEventListener("click", () => {
            const totalPages = Math.ceil(
                getVisibleRows().length / perPage
            ) || 1;
            if (currentPage < totalPages) {
                currentPage++;
                renderPagination();
            }
        });

    const perPageSelect = document.getElementById(
        `${tableId}-per-page`
    ) as HTMLSelectElement | null;

    if (perPageSelect) {
        perPageSelect.addEventListener("change", () => {
            perPage = Number(perPageSelect.value);
            currentPage = 1;
            renderPagination();
        });
    }

    /* ======================
       EDIT/DELETE ACTIONS
    ====================== */
    // Event delegation for edit and delete buttons within this table
    table.addEventListener("click", (e) => {
        const button = (e.target as HTMLElement).closest("[data-action]") as HTMLElement;
        if (!button) return;

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (action && id) {
            // Dispatch custom event for CRUD operations
            document.dispatchEvent(
                new CustomEvent("datatable-action", {
                    detail: { action, id },
                })
            );
        }
    });

    // 🔹 Row updates from the page (e.g. a favorite star toggled in place):
    // patch the row's data and re-run the filters so an active filter — "My
    // favorites" — reflects the change at once, staying on the current page.
    //   document.dispatchEvent(new CustomEvent("datatable:row-update",
    //     { detail: { tableId, id, changes: { favorite: "yes" } } }));
    document.addEventListener("datatable:row-update", (e) => {
        const detail = (e as CustomEvent).detail || {};
        if (detail.tableId !== tableId) return;
        const row = data.find((r) => String(r.id) === String(detail.id));
        if (!row) return;
        Object.assign(row, detail.changes || {});
        applyFilters({ keepPage: true });
    });

    // 🔹 Aplicar filtros iniciales después de renderizar
    applyFilters();

}


function toTXT(
    data: Record<string, any>[],
    columns: { key: string; label: string }[]
): string {
    return data
        .map(row =>
            columns
                .map(c => `${c.label}: ${row[c.key] ?? ""}`)
                .join(" | ")
        )
        .join("\n");
}

function toSQL(
    data: Record<string, any>[],
    columns: { key: string; label: string }[]
): string {
    const cols = columns.map(c => c.key).join(", ");

    return data
        .map(row =>
            `INSERT INTO ${tableName()} (${cols}) VALUES (${columns
                .map(c => `'${String(row[c.key] ?? "").replace(/'/g, "''")}'`)
                .join(", ")});`
        )
        .join("\n");
}

function tableName() {
    return "table_name";
}


