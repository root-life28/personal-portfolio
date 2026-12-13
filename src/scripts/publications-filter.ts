/**
 * Lightweight vanilla TypeScript progressive enhancement for /publications/.
 * Handles instant search, type/topic/year filtering, deterministic sorting,
 * reset controls, accessible live counts, and BibTeX clipboard copy.
 * All publications render statically in HTML and remain fully readable without JS.
 */
function initPublicationsControls(): void {
  const root = document.querySelector<HTMLElement>('[data-publications-root]');
  if (!root) return;

  const list = root.querySelector<HTMLOListElement>('[data-publications-list]');
  const emptyState = root.querySelector<HTMLElement>(
    '[data-publications-empty]',
  );
  const countEl = root.querySelector<HTMLElement>('[data-publications-count]');
  const searchInput = root.querySelector<HTMLInputElement>(
    '[data-filter-search]',
  );
  const typeSelect =
    root.querySelector<HTMLSelectElement>('[data-filter-type]');
  const topicSelect = root.querySelector<HTMLSelectElement>(
    '[data-filter-topic]',
  );
  const yearSelect =
    root.querySelector<HTMLSelectElement>('[data-filter-year]');
  const sortSelect =
    root.querySelector<HTMLSelectElement>('[data-filter-sort]');
  const resetButtons = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-filter-reset]'),
  );

  if (!list) return;
  const items = Array.from(
    list.querySelectorAll<HTMLLIElement>('[data-publication-item]'),
  );
  const totalCount = items.length;

  const parseCitations = (el: HTMLLIElement): number => {
    const raw = el.dataset.citations;
    if (raw === undefined || raw === '') return -1;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : -1;
  };

  const parseRelevance = (el: HTMLLIElement): number => {
    const parsed = Number(el.dataset.relevance ?? '9999');
    return Number.isFinite(parsed) ? parsed : 9999;
  };

  const parseDateKey = (el: HTMLLIElement): string => el.dataset.date ?? '';

  const applyFiltersAndSort = (): void => {
    const query = (searchInput?.value ?? '').trim().toLowerCase();
    const selectedType = typeSelect?.value ?? 'all';
    const selectedTopic = topicSelect?.value ?? 'all';
    const selectedYear = yearSelect?.value ?? 'all';
    const selectedSort = sortSelect?.value ?? 'relevance';

    const visibleItems: HTMLLIElement[] = [];

    for (const item of items) {
      const searchHaystack = (item.dataset.search ?? '').toLowerCase();
      const itemType = item.dataset.type ?? '';
      const itemTopics = (item.dataset.topics ?? '').split('|').filter(Boolean);
      const itemYear = item.dataset.year ?? '';

      const matchesQuery = query.length === 0 || searchHaystack.includes(query);
      const matchesType = selectedType === 'all' || itemType === selectedType;
      const matchesTopic =
        selectedTopic === 'all' || itemTopics.includes(selectedTopic);
      const matchesYear = selectedYear === 'all' || itemYear === selectedYear;

      const isVisible =
        matchesQuery && matchesType && matchesTopic && matchesYear;
      item.hidden = !isVisible;
      if (isVisible) visibleItems.push(item);
    }

    const sorted = [...items].sort((a, b) => {
      if (selectedSort === 'newest') {
        const cmp = parseDateKey(b).localeCompare(parseDateKey(a), 'en');
        if (cmp !== 0) return cmp;
        return parseRelevance(a) - parseRelevance(b);
      }
      if (selectedSort === 'oldest') {
        const cmp = parseDateKey(a).localeCompare(parseDateKey(b), 'en');
        if (cmp !== 0) return cmp;
        return parseRelevance(a) - parseRelevance(b);
      }
      if (selectedSort === 'most-cited') {
        const citDiff = parseCitations(b) - parseCitations(a);
        if (citDiff !== 0) return citDiff;
        return parseRelevance(a) - parseRelevance(b);
      }
      return parseRelevance(a) - parseRelevance(b);
    });

    for (const el of sorted) {
      list.appendChild(el);
    }

    const visibleCount = visibleItems.length;
    if (countEl) {
      countEl.textContent =
        visibleCount === totalCount
          ? `Showing all ${totalCount} publications`
          : `Showing ${visibleCount} of ${totalCount} publications`;
    }

    if (emptyState) {
      emptyState.hidden = visibleCount > 0;
    }
    list.hidden = visibleCount === 0;

    const hasActiveControls =
      query.length > 0 ||
      selectedType !== 'all' ||
      selectedTopic !== 'all' ||
      selectedYear !== 'all' ||
      selectedSort !== 'relevance';

    for (const btn of resetButtons) {
      if (btn.dataset.resetAlwaysVisible === 'true') continue;
      btn.hidden = !hasActiveControls;
    }
  };

  const resetAll = (): void => {
    if (searchInput) searchInput.value = '';
    if (typeSelect) typeSelect.value = 'all';
    if (topicSelect) topicSelect.value = 'all';
    if (yearSelect) yearSelect.value = 'all';
    if (sortSelect) sortSelect.value = 'relevance';
    applyFiltersAndSort();
    searchInput?.focus();
  };

  searchInput?.addEventListener('input', applyFiltersAndSort);
  typeSelect?.addEventListener('change', applyFiltersAndSort);
  topicSelect?.addEventListener('change', applyFiltersAndSort);
  yearSelect?.addEventListener('change', applyFiltersAndSort);
  sortSelect?.addEventListener('change', applyFiltersAndSort);
  for (const btn of resetButtons) {
    btn.addEventListener('click', resetAll);
  }

  // BibTeX clipboard copy action
  const copyButtons = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-copy-bibtex]'),
  );
  for (const button of copyButtons) {
    button.addEventListener('click', async () => {
      const bibtex = button.dataset.copyBibtex;
      if (!bibtex) return;
      const defaultLabel = button.dataset.defaultLabel ?? 'Copy BibTeX';
      const labelTarget =
        button.querySelector<HTMLElement>('[data-copy-label]') ?? button;
      try {
        await navigator.clipboard.writeText(bibtex);
        labelTarget.textContent = 'Copied BibTeX';
        button.setAttribute('data-copied', 'true');
        window.setTimeout(() => {
          labelTarget.textContent = defaultLabel;
          button.removeAttribute('data-copied');
        }, 2000);
      } catch {
        labelTarget.textContent = 'Copy unavailable';
        window.setTimeout(() => {
          labelTarget.textContent = defaultLabel;
        }, 2000);
      }
    });
  }

  applyFiltersAndSort();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPublicationsControls);
} else {
  initPublicationsControls();
}
