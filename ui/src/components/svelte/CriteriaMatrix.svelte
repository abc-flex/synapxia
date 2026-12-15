<script lang="ts">
  /**
   * CriteriaMatrix — `/inits/criterias` (specs/011-config-translations). Same
   * layout as ListValueMatrix: a summary card on top, one table below, a sticky
   * save bar.
   *
   * One block per criterion, one row per language: code and scale list on the
   * block's first row, then the name and the description in that language. The
   * language filter shows one language or all of them. The default language
   * (English) is required; a blank text in another language removes that
   * translation; the trash button removes the criterion. Nothing is written
   * until Save, which sends the whole set in one call (`PUT /api/criterias/matrix`).
   *
   * Leaving with unsaved changes asks through the same "Discard changes?" dialog
   * the other matrices use.
   */
  import { onMount } from "svelte";
  import { getCriteriaMatrix, saveCriteriaMatrix } from "@/lib/criterias";
  import { apiErrorDetail } from "@/lib/api";
  import { translate } from "@/utils/i18nClient";
  import { showToast } from "@/lib/toast";
  import languagesData from "@/data/languages.json";
  import type { CriteriaMatrix } from "@/types/api";

  type Row = {
    id: number;
    code: string;
    list: string;
    names: Record<string, string>;
    descriptions: Record<string, string>;
    isNew: boolean;
  };
  type Saved = { list: string; names: Record<string, string>; descriptions: Record<string, string> };

  let langTick = $state(0);
  const t = (key: string, fallback: string): string => {
    void langTick;
    try {
      const v = translate(key);
      if (v && v !== key) return v;
    } catch {
      /* non-fatal */
    }
    return fallback;
  };
  const fmt = (s: string, vars: Record<string, string | number>) =>
    s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

  const languageNames: Record<string, string> = Object.fromEntries(languagesData.map((l) => [l.code, l.label]));

  let defaultLang = $state("en");
  let languages = $state<string[]>([]);
  let scaleLists = $state<{ value: string; label: string }[]>([]);
  let rows = $state<Row[]>([]);
  let initial = $state<Record<string, Saved>>({});
  let query = $state("");
  // "" = every language.
  let langFilter = $state("");
  let loading = $state(true);
  let loadError = $state(false);
  let saving = $state(false);

  let leaveDialog = $state<HTMLDialogElement | null>(null);
  let pendingHref: string | null = null;
  let nextId = 0;

  function seed(data: CriteriaMatrix) {
    defaultLang = data.default_lang || "en";
    // Every configured language gets a row, the default one first.
    languages = [...new Set([defaultLang, ...data.languages, ...languagesData.map((l) => l.code)])]
      .filter((l) => data.languages.includes(l));
    scaleLists = data.lists;
    rows = data.criteria.map((c) => ({
      id: nextId++, code: c.code, list: c.list ?? "",
      names: { ...c.names }, descriptions: { ...c.descriptions }, isNew: false,
    }));
    initial = Object.fromEntries(data.criteria.map((c) => [
      c.code, { list: c.list ?? "", names: { ...c.names }, descriptions: { ...c.descriptions } },
    ]));
  }

  async function load() {
    loading = true;
    loadError = false;
    try {
      seed(await getCriteriaMatrix());
    } catch (e) {
      loadError = true;
      showToast(apiErrorDetail(e, t("criteria_matrix.load_error", "Could not load the criteria")), "error");
    } finally {
      loading = false;
    }
  }

  // --- derived views ---------------------------------------------------------

  const text = (d: Record<string, string>, lang: string) => (d[lang] ?? "").trim();
  const missing = (r: Row) => languages.some((l) => !text(r.names, l));

  /** One language row of a criterion: new, or its texts changed in that language. */
  function langChanged(r: Row, lang: string): boolean {
    if (r.isNew) return true;
    const s = initial[r.code];
    if (!s) return true;
    return text(r.names, lang) !== (s.names[lang] ?? "")
      || text(r.descriptions, lang) !== (s.descriptions[lang] ?? "");
  }

  function listChanged(r: Row): boolean {
    return !r.isNew && (initial[r.code]?.list ?? "") !== r.list;
  }

  function changed(r: Row): boolean {
    return r.isNew || listChanged(r) || languages.some((l) => langChanged(r, l));
  }

  let nameError = $derived(fmt(t("criteria_matrix.error_name", "Enter the name in {language}"),
    { language: languageNames[defaultLang] ?? defaultLang }));

  /** Why a criterion cannot be saved, or "" when it can. */
  function problem(r: Row): string {
    const c = r.code.trim();
    if (!c) return t("criteria_matrix.error_code", "Enter the criterion's code");
    if (rows.some((o) => o !== r && o.code.trim() === c)) return t("criteria_matrix.error_duplicate", "This code is already used");
    if (!text(r.names, defaultLang)) return nameError;
    return "";
  }

  let removed = $derived(Object.keys(initial).filter((c) => !rows.some((r) => !r.isNew && r.code === c)).length);
  let changes = $derived(rows.filter(changed).length + removed);
  let invalid = $derived(rows.some((r) => problem(r) !== ""));
  let totals = $derived({ criteria: rows.length, missing: rows.filter(missing).length });

  let shownLangs = $derived(langFilter ? [langFilter] : languages);

  /** Each criterion with the language rows to show; a search matches the code or that row's texts. */
  let visible = $derived.by(() => {
    const q = query.trim().toLowerCase();
    return rows
      .map((r) => ({
        row: r,
        langs: shownLangs.filter((l) =>
          r.isNew || !q || r.code.toLowerCase().includes(q)
          || text(r.names, l).toLowerCase().includes(q) || text(r.descriptions, l).toLowerCase().includes(q)),
      }))
      .filter((g) => g.langs.length > 0);
  });

  const listName = (code: string) => scaleLists.find((l) => l.value === code)?.label ?? code;

  // --- mutations -------------------------------------------------------------

  function addCriterion() {
    rows.push({ id: nextId++, code: "", list: "", names: {}, descriptions: {}, isNew: true });
    requestAnimationFrame(() => document.querySelector<HTMLInputElement>(`[data-new-code="${rows[rows.length - 1].id}"]`)?.focus());
  }

  function removeCriterion(r: Row) {
    rows = rows.filter((o) => o !== r);
  }

  function discard() {
    rows = Object.entries(initial).map(([code, s]) => ({
      id: nextId++, code, list: s.list, names: { ...s.names }, descriptions: { ...s.descriptions }, isNew: false,
    }));
  }

  const clean = (d: Record<string, string>) =>
    Object.fromEntries(languages.map((l) => [l, text(d, l)]).filter(([, v]) => v));

  async function save() {
    if (saving || changes === 0 || invalid) return;
    saving = true;
    const body = rows.map((r) => ({
      code: r.code.trim(),
      list: r.list || null,
      names: clean(r.names),
      descriptions: clean(r.descriptions),
    }));
    try {
      seed(await saveCriteriaMatrix(body));
      showToast(t("criteria_matrix.saved", "Criteria saved"), "success");
    } catch (e) {
      showToast(apiErrorDetail(e, t("criteria_matrix.save_error", "Could not save the criteria")), "error");
    } finally {
      saving = false;
    }
  }

  // --- leaving with unsaved changes -----------------------------------------

  function leave(href: string) {
    if (changes === 0) {
      window.location.href = href;
      return;
    }
    pendingHref = href;
    leaveDialog?.showModal();
  }

  function keepEditing() {
    pendingHref = null;
    leaveDialog?.close();
  }

  function confirmLeave() {
    const href = pendingHref;
    leaveDialog?.close();
    if (!href) return;
    // Drop the dirty state so the beforeunload guard does not ask again.
    discard();
    window.location.href = href;
  }

  onMount(() => {
    const onLang = () => (langTick += 1);
    const onUnload = (e: BeforeUnloadEvent) => {
      if (changes > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    // In-app links (sidebar, breadcrumb, header) go through the dialog.
    const onLinkClick = (e: MouseEvent) => {
      if (changes === 0 || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      leave(url.href);
    };
    window.addEventListener("languageChanged", onLang);
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onLinkClick, true);
    load();
    return () => {
      window.removeEventListener("languageChanged", onLang);
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onLinkClick, true);
    };
  });

  // Toolbar controls share one height and text size, so search, filter and button line up.
  const control = "h-9 rounded-md border border-gray-300 bg-white text-sm text-gray-700 focus:border-indigo-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200";
  // In-row input: borderless until hovered or focused, so the table reads as a list.
  const cell = "w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm text-gray-900 placeholder:text-gray-400 hover:border-gray-200 focus:border-indigo-500 focus:bg-white focus:outline-none dark:text-gray-100 dark:hover:border-gray-700 dark:focus:bg-gray-900";
  const bad = "!border-red-400 dark:!border-red-500";
  const ghost = "rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200";
  const head = "text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400";
</script>

<div class="space-y-4">
  <!-- Summary and filters: two columns on wide screens. -->
  <div class="grid gap-x-6 gap-y-3 rounded-xl border border-gray-200 bg-white p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center dark:border-gray-800 dark:bg-white/[0.03]">
    <p class="flex flex-wrap items-center text-sm text-gray-500 lg:col-start-1 lg:row-start-1 dark:text-gray-400">
      {#if !loading && !loadError}
        <span class="mr-1 font-semibold text-gray-900 dark:text-white">{totals.criteria}</span>
        {t("criteria_matrix.summary_criteria", "criteria")}
        <span class="mx-1.5 text-gray-300 dark:text-gray-600">·</span>
        <span class="mr-1 font-semibold text-gray-900 dark:text-white">{totals.missing}</span>
        {t("criteria_matrix.summary_missing", "missing a translation")}
      {/if}
    </p>
    {#if !loading && !loadError}
      <div class="flex flex-wrap items-center gap-2 lg:col-start-2 lg:row-start-1 lg:justify-end">
        <input
          type="search"
          bind:value={query}
          placeholder={t("criteria_matrix.search", "Search criteria…")}
          aria-label={t("criteria_matrix.search", "Search criteria…")}
          class="{control} w-full px-3 text-gray-900 placeholder:text-gray-400 sm:w-64 dark:text-gray-100"
        />
        <select
          bind:value={langFilter}
          aria-label={t("criteria_matrix.language", "Language")}
          class="{control} py-0 pl-3 pr-8"
        >
          <option value="">{t("criteria_matrix.all_languages", "All languages")}</option>
          {#each languages as lang (lang)}
            <option value={lang}>{languageNames[lang] ?? lang}</option>
          {/each}
        </select>
        <span class="hidden h-6 w-px bg-gray-200 sm:block dark:bg-gray-700" aria-hidden="true"></span>
        <button
          type="button"
          class="inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
          onclick={addCriterion}
        >
          <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
          </svg>
          {t("criteria_matrix.add", "New criterion")}
        </button>
      </div>
    {/if}
  </div>

  {#if loading}
    <p class="py-10 text-center text-sm text-gray-500 dark:text-gray-400">{t("criteria_matrix.loading", "Loading…")}</p>
  {:else if loadError}
    <div class="py-10 text-center">
      <button type="button" class="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400" onclick={load}>
        {t("criteria_matrix.retry", "Try again")}
      </button>
    </div>
  {:else if visible.length === 0}
    <p class="rounded-xl border border-dashed border-gray-300 py-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
      {rows.length === 0 ? t("criteria_matrix.empty_list", "There are no criteria yet") : t("criteria_matrix.empty", "No criteria match")}
    </p>
  {:else}
    <section class="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <div class="min-w-[56rem]">
        <header class="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-4 py-2.5 dark:border-gray-800 dark:bg-white/[0.02]">
          <span class="w-3 shrink-0" aria-hidden="true"></span>
          <span class="{head} w-36 shrink-0 px-2">{t("criteria_matrix.code", "Code")}</span>
          <span class="{head} w-48 shrink-0 px-2">{t("criteria_matrix.list", "Scale")}</span>
          <span class="{head} min-w-0 flex-[1_1_2.25rem] px-2">{t("criteria_matrix.name", "Name")}</span>
          <span class="{head} min-w-0 flex-1 px-2">{t("criteria_matrix.description", "Description")}</span>
          <span class="w-8 shrink-0" aria-hidden="true"></span>
        </header>

        <!-- One block per criterion (dividers between criteria), one row per language inside. -->
        <ul class="divide-y divide-gray-100 dark:divide-gray-800">
          {#each visible as g (g.row.id)}
            {@const r = g.row}
            {@const err = problem(r)}
            <li class="py-1">
              {#each g.langs as lang, li (lang)}
                {@const dirty = langChanged(r, lang) || (li === 0 && listChanged(r))}
                {@const first = li === 0}
                <div class="flex items-center gap-2 px-4 py-0.5 {dirty ? 'bg-amber-50 dark:bg-amber-500/10' : ''}">
                  <span class="flex w-3 shrink-0 justify-center">
                    {#if err && first}
                      <span class="h-1.5 w-1.5 rounded-full bg-red-500" title={err}></span>
                    {:else if dirty}
                      <span class="h-1.5 w-1.5 rounded-full bg-amber-500" title={t("criteria_matrix.unsaved", "Unsaved change")}></span>
                    {/if}
                  </span>
                  <div class="w-36 shrink-0">
                    {#if first}
                      {#if r.isNew}
                        <input
                          data-new-code={r.id}
                          bind:value={r.code}
                          maxlength="50"
                          placeholder={t("criteria_matrix.code_placeholder", "e.g. SECURITY")}
                          aria-label={t("criteria_matrix.code", "Code")}
                          title={err}
                          class="{cell} font-mono {err && err !== nameError ? bad : '!border-gray-300 dark:!border-gray-600'}"
                        />
                      {:else}
                        <p class="truncate px-2 font-mono text-xs text-gray-600 dark:text-gray-300" title={r.code}>{r.code}</p>
                      {/if}
                    {/if}
                  </div>
                  <div class="w-48 shrink-0">
                    {#if first}
                      <select
                        bind:value={r.list}
                        aria-label={fmt(t("criteria_matrix.list_of", "Scale of {code}"), { code: r.code })}
                        title={r.list ? listName(r.list) : ""}
                        class="{cell} truncate"
                      >
                        <option value="">{t("criteria_matrix.no_list", "— No scale —")}</option>
                        {#each scaleLists as l (l.value)}
                          <option value={l.value}>{l.label}</option>
                        {/each}
                      </select>
                    {/if}
                  </div>
                  <div class="flex min-w-0 flex-[1_1_2.25rem] items-center gap-2">
                    {#if !langFilter}
                      <span class="w-7 shrink-0 rounded bg-gray-100 py-0.5 text-center font-mono text-[11px] uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400" title={languageNames[lang] ?? lang}>{lang}</span>
                    {/if}
                    <input
                      value={r.names[lang] ?? ""}
                      oninput={(e) => (r.names[lang] = (e.currentTarget as HTMLInputElement).value)}
                      maxlength="100"
                      placeholder={lang === defaultLang ? t("criteria_matrix.required", "Required") : t("criteria_matrix.missing", "Missing")}
                      aria-label={fmt(t("criteria_matrix.name_of", "{language} name of {code}"), { language: languageNames[lang] ?? lang, code: r.code })}
                      class="{cell} placeholder:italic {lang === defaultLang && err === nameError ? bad : ''}"
                    />
                  </div>
                  <div class="min-w-0 flex-1">
                    <input
                      value={r.descriptions[lang] ?? ""}
                      oninput={(e) => (r.descriptions[lang] = (e.currentTarget as HTMLInputElement).value)}
                      maxlength="500"
                      placeholder={t("criteria_matrix.missing", "Missing")}
                      title={r.descriptions[lang] ?? ""}
                      aria-label={fmt(t("criteria_matrix.description_of", "{language} description of {code}"), { language: languageNames[lang] ?? lang, code: r.code })}
                      class="{cell} placeholder:italic"
                    />
                  </div>
                  <div class="flex w-8 shrink-0 justify-center">
                    {#if first}
                      <button
                        type="button"
                        class="{ghost} hover:!text-red-600 dark:hover:!text-red-400"
                        onclick={() => removeCriterion(r)}
                        title={t("criteria_matrix.remove", "Remove criterion")}
                        aria-label={fmt(t("criteria_matrix.remove_one", "Remove {code}"), { code: r.code })}
                      >
                        <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                          <path fill-rule="evenodd" d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z" clip-rule="evenodd" />
                        </svg>
                      </button>
                    {/if}
                  </div>
                </div>
              {/each}
            </li>
          {/each}
        </ul>
      </div>
    </section>
  {/if}

  <!-- Save bar: sticks to the bottom of the content column while there are changes. -->
  {#if changes > 0}
    <div class="sticky bottom-4 z-30 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between dark:border-gray-800 dark:bg-gray-900/95">
      <p class="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        <span class="h-2 w-2 shrink-0 rounded-full {invalid ? 'bg-red-500' : 'bg-amber-500'}" aria-hidden="true"></span>
        {invalid
          ? t("criteria_matrix.fix_errors", "Fix the rows marked in red before saving")
          : fmt(t("criteria_matrix.pending", "{count} unsaved change(s)"), { count: changes })}
      </p>
      <div class="flex justify-end gap-3">
        <button type="button" class="rounded-lg px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-800" onclick={discard} disabled={saving}>
          {t("criteria_matrix.discard", "Discard")}
        </button>
        <button type="button" class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50" onclick={save} disabled={saving || invalid}>
          {saving ? t("criteria_matrix.saving", "Saving…") : t("criteria_matrix.save", "Save criteria")}
        </button>
      </div>
    </div>
  {/if}
</div>

<!-- Same "Discard changes?" dialog as ListValueMatrix / PrivilegeMatrix. -->
<dialog
  bind:this={leaveDialog}
  oncancel={(e) => { e.preventDefault(); keepEditing(); }}
  class="rounded-2xl p-6 w-[420px] max-w-full bg-white text-gray-900 dark:bg-gray-900 dark:text-gray-100 backdrop:bg-black/60 backdrop:backdrop-blur-sm"
>
  <h3 class="text-base font-bold text-gray-900 dark:text-white">
    {t("criteria_matrix.discard_title", "Discard changes?")}
  </h3>
  <p class="mt-2 text-sm text-gray-600 dark:text-gray-400">
    {t("criteria_matrix.discard_message", "You have unsaved changes. If you leave now, they will be lost.")}
  </p>
  <div class="mt-5 flex justify-end gap-3">
    <button
      type="button"
      class="rounded-lg px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
      onclick={keepEditing}
    >
      {t("criteria_matrix.discard_keep_editing", "Keep editing")}
    </button>
    <button
      type="button"
      class="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
      onclick={confirmLeave}
    >
      {t("criteria_matrix.discard_confirm", "Discard changes")}
    </button>
  </div>
</dialog>
