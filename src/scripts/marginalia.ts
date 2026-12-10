/**
 * Marginalia Engine (Edizione Critica)
 * - Desktop (>= 1200px): Elevates Markdown GFM footnotes into the right margin rail,
 *   vertically aligned with their reference marker and avoiding overlaps.
 * - Mobile / Tablet (< 1200px): Clicking a footnote reference opens an inline drawer
 *   directly beneath its paragraph so the reader never loses their place.
 */
export function initMarginalia() {
  const container = document.querySelector<HTMLElement>('[data-article-body]');
  const rail = document.querySelector<HTMLElement>('[data-marginalia-rail]');
  if (!container || !rail) return;

  const footnoteSection = container.querySelector<HTMLElement>('section.footnotes');
  if (!footnoteSection) return;

  const refs = Array.from(container.querySelectorAll<HTMLAnchorElement>('a[data-footnote-ref]'));
  if (refs.length === 0) return;

  const noteLabel = rail.getAttribute('data-note-label') || 'Note';

  interface NotePair {
    id: string;
    num: string;
    refLink: HTMLAnchorElement;
    htmlContent: string;
  }

  const pairs: NotePair[] = [];

  refs.forEach((refLink, idx) => {
    const href = refLink.getAttribute('href') || '';
    const targetId = href.replace(/^#/, '');
    if (!targetId) return;

    const li = document.getElementById(targetId);
    if (!li) return;

    const clone = li.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('a[data-footnote-backref]').forEach((a) => a.remove());
    const htmlContent = clone.innerHTML.trim();
    const num = refLink.textContent?.trim() || String(idx + 1);

    pairs.push({ id: targetId, num, refLink, htmlContent });
  });

  if (pairs.length === 0) return;

  container.classList.add('has-marginalia-rail');

  const layoutDesktopRail = () => {
    const isDesktop = window.matchMedia('(min-width: 1200px)').matches;
    rail.innerHTML = '';

    if (!isDesktop) {
      rail.style.minHeight = '';
      return;
    }

    const railRect = rail.getBoundingClientRect();
    let lastBottom = 0;

    pairs.forEach((pair) => {
      const refRect = pair.refLink.getBoundingClientRect();
      let top = Math.max(0, refRect.top - railRect.top - 4);
      if (top < lastBottom + 14) {
        top = lastBottom + 14;
      }

      const noteEl = document.createElement('div');
      noteEl.className = 'marginalia-note';
      noteEl.dataset.marginaliaFor = pair.id;
      noteEl.style.top = `${Math.round(top)}px`;
      noteEl.innerHTML = `<span class="marginalia-note-num">[${pair.num}]</span><div class="inline">${pair.htmlContent}</div>`;

      const activate = () => {
        noteEl.classList.add('is-active');
        pair.refLink.classList.add('is-active');
      };
      const deactivate = () => {
        noteEl.classList.remove('is-active');
        pair.refLink.classList.remove('is-active');
      };

      noteEl.addEventListener('mouseenter', activate);
      noteEl.addEventListener('mouseleave', deactivate);
      pair.refLink.addEventListener('mouseenter', activate);
      pair.refLink.addEventListener('mouseleave', deactivate);

      rail.appendChild(noteEl);
      lastBottom = top + noteEl.offsetHeight;
    });

    rail.style.minHeight = `${Math.ceil(lastBottom + 24)}px`;
  };

  // Mobile / tablet inline toggle on footnote reference click
  pairs.forEach((pair) => {
    pair.refLink.addEventListener('click', (e) => {
      const isDesktop = window.matchMedia('(min-width: 1200px)').matches;
      if (isDesktop) {
        e.preventDefault();
        const noteEl = rail.querySelector<HTMLElement>(`[data-marginalia-for="${CSS.escape(pair.id)}"]`);
        if (noteEl) {
          noteEl.classList.add('is-active');
          pair.refLink.classList.add('is-active');
          setTimeout(() => {
            noteEl.classList.remove('is-active');
            pair.refLink.classList.remove('is-active');
          }, 1800);
        }
        return;
      }

      e.preventDefault();
      const parentBlock = pair.refLink.closest('p, li, blockquote');
      if (!parentBlock) return;

      const existing = parentBlock.nextElementSibling;
      if (
        existing &&
        existing.classList.contains('marginalia-inline-drawer') &&
        existing.getAttribute('data-note-id') === pair.id
      ) {
        existing.remove();
        pair.refLink.classList.remove('is-active');
        return;
      }

      // Close any other open drawer next to this paragraph
      if (existing && existing.classList.contains('marginalia-inline-drawer')) {
        existing.remove();
      }

      const drawer = document.createElement('div');
      drawer.className = 'marginalia-inline-drawer';
      drawer.setAttribute('data-note-id', pair.id);
      drawer.innerHTML = `<div class="font-mono-meta text-[10px] uppercase tracking-[0.14em] mb-1.5" style="color: var(--accent-gold);">${noteLabel} [${pair.num}]</div><div>${pair.htmlContent}</div>`;
      parentBlock.insertAdjacentElement('afterend', drawer);
      pair.refLink.classList.add('is-active');
    });
  });

  // Initial layout & responsive reflow after fonts/images settle
  layoutDesktopRail();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(layoutDesktopRail);
  }
  window.addEventListener('resize', layoutDesktopRail);
  window.addEventListener('load', layoutDesktopRail);
}
