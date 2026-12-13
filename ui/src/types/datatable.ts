// Shared types for the DataTable component family (components/table/).
// Extend-only: never rename existing keys (API/contract stability).

export type ColumnAs =
  | "title"
  | "status"
  | "tags"
  | "date"
  | "badge"
  | "boolean"
  | "text";

/**
 * Column config schema:
 *   title   → bold name + optional muted subtitle line (subtitleKey/subtitleFormat)
 *   status  → semantic colored pill (statusTone)
 *   tags    → comma-split gray chips
 *   date    → locale-formatted date (dateFormat: "date" | "relative")
 *   badge   → single gray chip
 *   boolean → check icon when truthy (implicit fallback kept for unflagged columns)
 *   text    → raw value (default)
 */
export interface ColumnConfig {
  key: string;
  label: string;
  /** false → kept in data/export context but no <th>/<td>. */
  visible?: boolean;
  as?: ColumnAs;
  /** ONLY for as:"title" — field used for the muted second line. */
  subtitleKey?: string;
  subtitleFormat?: "relative" | "text" | "date";
  /** ONLY for as:"title" — field rendered inline after the bold title in a
   * lighter/normal weight (e.g. a person's team/role next to their name). */
  titleSecondaryKey?: string;
  /** Field holding an icon slug (src/images/icons/<slug>.svg). For as:"title"
   * it is drawn in a tile before the title; for a plain text column, as a
   * 20 px icon before the value. Rows without a known icon get no icon. */
  iconKey?: string;
  /** ONLY for as:"date" — defaults to "date". */
  dateFormat?: "date" | "relative";
  /**
   * List-backed column: row field holding the value's labels in every
   * language (`{en, es}`, see lib/listLang.ts). The cell then follows the
   * header language switcher. Works with the default text and `status`.
   */
  labelsKey?: string;
}

/** Option shape accepted by the toolbar filter <select>s. */
/** Optional per-row navigation action (DataTable `rowLink`). The row field
 * named by `hrefKey` holds the target URL; a row where it is empty renders the
 * button disabled, with `disabledTitle` explaining why. */
export interface RowLinkConfig {
  hrefKey: string;
  /** Icon slug in src/images/icons/. */
  icon: string;
  /** i18n key for the tooltip of an enabled link. */
  title: string;
  /** i18n key for the tooltip of a disabled one. */
  disabledTitle: string;
}

export interface FilterOption {
  value?: string;
  code?: string;
  label?: string;
  name?: string;
  /** Runtime i18n key for the option label (used by the 3rd filter). */
  i18n?: string;
  /** Every language's label (list-backed options) — relabeled on language switch. */
  labels?: Record<string, string>;
}

/** A configured column filter (one <select> or toggle). */
export interface FilterConfig {
  id: string;
  key: string | null;
  options: FilterOption[];
  defaultValue: string;
  /** Omit the empty "all" option: the select always holds one value (a
   * master-detail page filtered by its master). */
  noAllOption?: boolean;
  /** i18n key for the empty "all" option; falls back to `${key}_modal.filter_title`. */
  allLabel?: string | null;
  /**
   * When set, this filter renders as a funnel dropdown inside the header cell of
   * the named (display) column instead of in the toolbar. The bound <select>
   * keeps the same `id`/`data-column-key`, so advancedTable.ts wiring is identical.
   */
  headerColumn?: string | null;
  /** When true, render the toolbar control as a toggle switch (checkbox) whose
   * "on" value is the first option's value. */
  asToggle?: boolean;
}
