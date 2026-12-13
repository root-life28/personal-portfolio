/**
 * Lightweight vanilla TypeScript progressive enhancement for /projects/.
 * Handles dynamic multi-category filtering, deterministic sorting (Featured,
 * Newest, Oldest, Title), live counts, and reset without external dependencies.
 * All projects render statically in HTML and remain fully readable without JS.
 */
function initProjectsControls(): void {
  const root = document.querySelector<HTMLElement>('[data-projects-root]');
  if (!root) return;

  const categoryButtons = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-project-category]'),
  );
  const sortSelect = root.querySelector<HTMLSelectElement>(
    '[data-projects-sort]',
  );
  const resetButtons = Array.from(
    root.querySelectorAll<HTMLButtonElement>('[data-projects-reset]'),
  );
  const countEl = root.querySelector<HTMLElement>('[data-projects-count]');
  const emptyEl = root.querySelector<HTMLElement>('[data-projects-empty]');
  const featuredSection = root.querySelector<HTMLElement>(
    '[data-featured-projects-section]',
  );
  const gridSection = root.querySelector<HTMLElement>(
    '[data-projects-grid-section]',
  );
  const gridList = root.querySelector<HTMLOListElement>('[data-projects-grid]');

  const allItems = Array.from(
    root.querySelectorAll<HTMLElement>('[data-project-item]'),
  );
  const featuredItems = allItems.filter(
    (el) => el.dataset.projectFeatured === 'true',
  );
  const gridItems = gridList
    ? Array.from(
        gridList.querySelectorAll<HTMLLIElement>('[data-project-item]'),
      )
    : [];

  const totalCount = allItems.length;
  let activeCategory = 'all';

  const compareByMode = (
    a: HTMLElement,
    b: HTMLElement,
    mode: string,
  ): number => {
    if (mode === 'title') {
      const cmp = (a.dataset.title ?? '').localeCompare(
        b.dataset.title ?? '',
        'en',
        { sensitivity: 'base' },
      );
      if (cmp !== 0) return cmp;
    } else if (mode === 'newest' || mode === 'oldest') {
      const aDate = a.dataset.date ?? '';
      const bDate = b.dataset.date ?? '';
      if (aDate && bDate && aDate !== bDate) {
        return mode === 'newest'
          ? bDate.localeCompare(aDate, 'en')
          : aDate.localeCompare(bDate, 'en');
      }
      if (Boolean(aDate) !== Boolean(bDate)) {
        return aDate ? -1 : 1;
      }
    }

    const aOrder = Number(a.dataset.order ?? '9999');
    const bOrder = Number(b.dataset.order ?? '9999');
    if (aOrder !== bOrder) return aOrder - bOrder;

    const aDate = a.dataset.date ?? '';
    const bDate = b.dataset.date ?? '';
    if (aDate && bDate && aDate !== bDate) {
      return bDate.localeCompare(aDate, 'en');
    }
    return (a.dataset.title ?? '').localeCompare(b.dataset.title ?? '', 'en');
  };

  const applyFilterAndSort = (): void => {
    const sortMode = sortSelect?.value ?? 'featured';

    // Update category button aria-pressed and active pill classes
    for (const btn of categoryButtons) {
      const isActive = btn.dataset.projectCategory === activeCategory;
      btn.setAttribute('aria-pressed', String(isActive));
      btn.classList.toggle('project-filter-pill-active', isActive);
    }

    let visibleCount = 0;
    let visibleFeatured = 0;
    let visibleGrid = 0;

    for (const item of allItems) {
      const cats = (item.dataset.categories ?? '').split('|').filter(Boolean);
      const matches = activeCategory === 'all' || cats.includes(activeCategory);
      item.hidden = !matches;
      if (matches) {
        visibleCount++;
        if (item.dataset.projectFeatured === 'true') visibleFeatured++;
        else visibleGrid++;
      }
    }

    // Reorder featured items and grid items deterministically
    if (featuredSection && featuredItems.length > 1) {
      const sortedFeatured = [...featuredItems].sort((a, b) =>
        compareByMode(a, b, sortMode),
      );
      for (const el of sortedFeatured) {
        featuredSection.appendChild(el);
      }
    }

    if (gridList && gridItems.length > 1) {
      const sortedGrid = [...gridItems].sort((a, b) =>
        compareByMode(a, b, sortMode),
      );
      for (const el of sortedGrid) {
        gridList.appendChild(el);
      }
    }

    if (featuredSection) featuredSection.hidden = visibleFeatured === 0;
    if (gridSection) gridSection.hidden = visibleGrid === 0;
    if (emptyEl) emptyEl.hidden = visibleCount > 0;

    if (countEl) {
      if (visibleCount === totalCount) {
        countEl.textContent =
          totalCount === 1
            ? 'Showing 1 project'
            : `Showing all ${totalCount} projects`;
      } else {
        countEl.textContent = `Showing ${visibleCount} of ${totalCount} projects`;
      }
    }

    const hasActiveControls =
      activeCategory !== 'all' || sortMode !== 'featured';
    for (const btn of resetButtons) {
      if (btn.dataset.resetAlwaysVisible === 'true') continue;
      btn.hidden = !hasActiveControls;
    }
  };

  const resetAll = (): void => {
    activeCategory = 'all';
    if (sortSelect) sortSelect.value = 'featured';
    applyFilterAndSort();
    categoryButtons[0]?.focus();
  };

  for (const btn of categoryButtons) {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.projectCategory ?? 'all';
      applyFilterAndSort();
    });
  }

  sortSelect?.addEventListener('change', applyFilterAndSort);

  for (const btn of resetButtons) {
    btn.addEventListener('click', resetAll);
  }

  applyFilterAndSort();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initProjectsControls);
} else {
  initProjectsControls();
}
