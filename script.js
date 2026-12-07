(() => {
  'use strict';

  const root = document.documentElement;
  const stickyShell = document.getElementById('sticky-nav-shell');
  const categoryScroller = document.getElementById('category-scroller');
  const catPills = Array.from(document.querySelectorAll('.cat-pill'));
  const menuSections = Array.from(document.querySelectorAll('.menu-section'));
  const currentGroupName = document.getElementById('current-group-name');
  const currentGroupStep = document.getElementById('current-group-step');

  const searchInput = document.getElementById('menu-search-input');
  const filterChips = Array.from(document.querySelectorAll('.filter-chip'));
  const menuCards = Array.from(document.querySelectorAll('.menu-card'));
  const emptyState = document.getElementById('empty-search-state');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');

  const scaleReadout = document.getElementById('scale-readout');
  const scalePill = scaleReadout?.closest('.scale-live-pill');

  const storyDialog = document.getElementById('story-dialog');
  const openStoryBtns = [
    document.getElementById('open-story-header'),
    document.getElementById('open-story-footer'),
    document.getElementById('floating-story-btn'),
  ].filter(Boolean);
  const closeStoryBtn = document.getElementById('close-story-btn');
  const storyScrollArea = document.getElementById('story-scroll-area');
  const storyReadingBar = document.getElementById('story-reading-bar');
  const jumpCatBtns = Array.from(document.querySelectorAll('.btn-jump-cat'));
  const choiceChips = Array.from(document.querySelectorAll('.choice-chip'));
  const choiceFeedback = document.getElementById('choice-feedback');

  let activeFilter = 'all';
  let activeSectionId = 'cat-1';
  let isProgrammaticScroll = false;
  let programmaticScrollTimer = 0;

  /* -------------------------------------------------------------------------- */
  /* 1. Sync sticky navigation height for accurate anchor & scroll-spy offsets  */
  /* -------------------------------------------------------------------------- */
  function syncStickyOffset() {
    if (!stickyShell) return;
    const height = Math.ceil(stickyShell.getBoundingClientRect().height);
    root.style.setProperty('--sticky-offset', `${height}px`);
  }

  if (stickyShell && 'ResizeObserver' in window) {
    new ResizeObserver(syncStickyOffset).observe(stickyShell);
  }
  syncStickyOffset();

  /* -------------------------------------------------------------------------- */
  /* 2. Horizontal category bar scrollability edge-fade fallback                */
  /* -------------------------------------------------------------------------- */
  if (categoryScroller && !CSS.supports('animation-timeline', 'scroll()')) {
    const startSentinel = document.createElement('div');
    const endSentinel = document.createElement('div');
    for (const s of [startSentinel, endSentinel]) {
      s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'min-inline-size: 1px; min-block-size: 1px; flex: none;';
    }
    categoryScroller.prepend(startSentinel);
    categoryScroller.append(endSentinel);

    const fadeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const cls = entry.target === startSentinel ? 'more-start' : 'more-end';
          categoryScroller.classList.toggle(cls, !entry.isIntersecting);
        }
      },
      { root: categoryScroller, threshold: 0.9 }
    );
    fadeObserver.observe(startSentinel);
    fadeObserver.observe(endSentinel);
  }

  /* -------------------------------------------------------------------------- */
  /* 3. Active category state + Smooth Scroll-Spy                               */
  /* -------------------------------------------------------------------------- */
  function endProgrammaticScroll() {
    isProgrammaticScroll = false;
    if (programmaticScrollTimer) {
      clearTimeout(programmaticScrollTimer);
      programmaticScrollTimer = 0;
    }
  }

  function startProgrammaticScroll() {
    isProgrammaticScroll = true;
    if (programmaticScrollTimer) clearTimeout(programmaticScrollTimer);
    programmaticScrollTimer = setTimeout(endProgrammaticScroll, 750);
  }

  window.addEventListener('scrollend', endProgrammaticScroll, { passive: true });
  window.addEventListener('wheel', endProgrammaticScroll, { passive: true });
  window.addEventListener('touchstart', endProgrammaticScroll, { passive: true });

  function setActiveCategory(sectionId, scrollPill = true) {
    const targetSection = menuSections.find((s) => s.id === sectionId && !s.hidden);
    if (!targetSection) return;

    activeSectionId = sectionId;
    const label = targetSection.dataset.label || '';
    const step = targetSection.dataset.step || '';

    if (currentGroupName) currentGroupName.textContent = label;
    if (currentGroupStep) currentGroupStep.textContent = step;

    for (const pill of catPills) {
      const isMatch = pill.dataset.target === sectionId;
      pill.classList.toggle('is-active', isMatch);
      if (isMatch) {
        pill.setAttribute('aria-current', 'location');
        if (scrollPill && categoryScroller) {
          const scrollerRect = categoryScroller.getBoundingClientRect();
          const pillRect = pill.getBoundingClientRect();
          const isFullyVisible =
            pillRect.left >= scrollerRect.left + 12 &&
            pillRect.right <= scrollerRect.right - 12;
          if (!isFullyVisible) {
            try {
              pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest', container: 'nearest' });
            } catch {
              pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
            }
          }
        }
      } else {
        pill.removeAttribute('aria-current');
      }
    }
  }

  function scrollToCategory(sectionId) {
    const targetSection = document.getElementById(sectionId);
    if (!targetSection) return;
    if (targetSection.hidden) {
      resetMenuFilters();
    }
    startProgrammaticScroll();
    setActiveCategory(sectionId, true);
    targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  let scrollSpyRaf = 0;
  function updateActiveSectionFromScroll() {
    scrollSpyRaf = 0;
    if (isProgrammaticScroll) return;

    const visibleSections = menuSections.filter((s) => !s.hidden);
    if (visibleSections.length === 0) return;

    const stickyHeight = stickyShell ? stickyShell.getBoundingClientRect().height : 140;
    const threshold = stickyHeight + 60;

    let current = visibleSections[0];
    for (const section of visibleSections) {
      if (section.getBoundingClientRect().top <= threshold) {
        current = section;
      } else {
        break;
      }
    }

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
      current = visibleSections[visibleSections.length - 1];
    }

    if (current && current.id !== activeSectionId) {
      setActiveCategory(current.id, true);
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (isProgrammaticScroll) return;
      if (!scrollSpyRaf) {
        scrollSpyRaf = requestAnimationFrame(updateActiveSectionFromScroll);
      }
    },
    { passive: true }
  );

  for (const pill of catPills) {
    pill.addEventListener('click', (e) => {
      const targetId = pill.dataset.target;
      if (!targetId) return;
      e.preventDefault();
      scrollToCategory(targetId);
    });
  }

  /* -------------------------------------------------------------------------- */
  /* 4. Live Menu Search & Temperature Filter                                   */
  /* -------------------------------------------------------------------------- */
  function normalizeFa(str) {
    return (str || '')
      .trim()
      .toLowerCase()
      .replaceAll('ي', 'ی')
      .replaceAll('ك', 'ک')
      .replaceAll('\u200c', ' ');
  }

  function applyMenuFilters() {
    const query = normalizeFa(searchInput ? searchInput.value : '');
    let totalVisible = 0;

    for (const card of menuCards) {
      const temp = card.dataset.temp || '';
      const matchesTemp = activeFilter === 'all' || temp === activeFilter;

      const text = normalizeFa(`${card.textContent} ${card.dataset.keywords || ''}`);
      const matchesQuery = !query || text.includes(query);

      const show = matchesTemp && matchesQuery;
      card.hidden = !show;
      if (show) totalVisible += 1;
    }

    for (const section of menuSections) {
      const hasVisibleCards = section.querySelector('.menu-card:not([hidden])') !== null;
      section.hidden = !hasVisibleCards;
    }

    for (const pill of catPills) {
      const sec = document.getElementById(pill.dataset.target || '');
      pill.hidden = sec ? sec.hidden : false;
    }

    if (emptyState) {
      emptyState.hidden = totalVisible > 0;
    }

    // Ensure filtered-in visible items reveal smoothly without staying hidden
    if (root.classList.contains('has-reveal-js')) {
      for (const el of document.querySelectorAll('.menu-card:not([hidden]), .section-banner')) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
          el.classList.add('is-revealed');
        }
      }
    }

    const firstVisible = menuSections.find((s) => !s.hidden);
    if (firstVisible) {
      updateActiveSectionFromScroll();
      if (document.getElementById(activeSectionId)?.hidden) {
        setActiveCategory(firstVisible.id, false);
      }
    } else {
      if (currentGroupName) currentGroupName.textContent = 'نتیجه‌ای یافت نشد';
      if (currentGroupStep) currentGroupStep.textContent = '۰ از ۵';
    }
  }

  function resetMenuFilters() {
    activeFilter = 'all';
    if (searchInput) searchInput.value = '';
    for (const chip of filterChips) {
      const isAll = chip.dataset.filter === 'all';
      chip.classList.toggle('is-selected', isAll);
      chip.setAttribute('aria-pressed', String(isAll));
    }
    applyMenuFilters();
  }

  searchInput?.addEventListener('input', applyMenuFilters);

  for (const chip of filterChips) {
    chip.addEventListener('click', () => {
      activeFilter = chip.dataset.filter || 'all';
      for (const c of filterChips) {
        const selected = c === chip;
        c.classList.toggle('is-selected', selected);
        c.setAttribute('aria-pressed', String(selected));
      }
      applyMenuFilters();
    });
  }

  resetFiltersBtn?.addEventListener('click', resetMenuFilters);

  /* -------------------------------------------------------------------------- */
  /* 5. Staggered Scroll Reveal + 0.1g Scale Readout                            */
  /* -------------------------------------------------------------------------- */
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  if (!prefersReduced.matches && 'IntersectionObserver' in window) {
    root.classList.add('has-reveal-js');
    const revealTargets = Array.from(
      document.querySelectorAll('.menu-card, .section-banner, .craft-callout')
    );

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { rootMargin: '0px 0px -36px 0px', threshold: 0.08 }
    );

    for (const el of revealTargets) {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
        el.classList.add('is-revealed');
      } else {
        revealObserver.observe(el);
      }
    }
  }

  let scaleRaf = 0;
  let scaleStartTime = 0;
  let lastScaleText = '';

  function setStaticScale() {
    if (scaleRaf) {
      cancelAnimationFrame(scaleRaf);
      scaleRaf = 0;
    }
    if (scaleReadout && lastScaleText !== '18.0g') {
      scaleReadout.textContent = '18.0g';
      lastScaleText = '18.0g';
    }
    scalePill?.classList.add('is-calibrated');
  }

  function tickScale(now) {
    if (!scaleReadout || prefersReduced.matches) {
      setStaticScale();
      return;
    }
    if (!scaleStartTime) scaleStartTime = now;
    const cycleMs = 6200;
    const rampMs = 2600;
    const elapsed = (now - scaleStartTime) % cycleMs;

    let grams = 18.0;
    const calibrated = elapsed >= rampMs;
    if (!calibrated) {
      const t = elapsed / rampMs;
      const eased = 1 - Math.pow(1 - t, 3);
      grams = Math.min(18.0, Math.round(eased * 180) / 10);
    }

    const nextText = `${grams.toFixed(1)}g`;
    if (nextText !== lastScaleText) {
      scaleReadout.textContent = nextText;
      lastScaleText = nextText;
    }
    scalePill?.classList.toggle('is-calibrated', calibrated);
    scaleRaf = requestAnimationFrame(tickScale);
  }

  if (scaleReadout && !prefersReduced.matches) {
    scaleRaf = requestAnimationFrame(tickScale);
  } else {
    setStaticScale();
  }

  /* -------------------------------------------------------------------------- */
  /* 6. Native <dialog> Story Modal with Top-Layer Exit & Light-Dismiss Fallback*/
  /* -------------------------------------------------------------------------- */
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => setTimeout(resolve, 600)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  if (storyDialog) {
    for (const btn of openStoryBtns) {
      btn.addEventListener('click', () => {
        storyDialog.removeAttribute('data-closing');
        storyDialog.showModal();
        updateReadingProgress();
      });
    }

    closeStoryBtn?.addEventListener('click', () => closeTopLayer(storyDialog));

    storyDialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeTopLayer(storyDialog);
    });

    storyDialog.addEventListener('close', () => {
      storyDialog.returnValue = '';
    });

    // Light-dismiss fallback for browsers without closedby="any"
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (event) => {
        const r = storyDialog.getBoundingClientRect();
        return (
          event.clientX < r.left ||
          event.clientX > r.right ||
          event.clientY < r.top ||
          event.clientY > r.bottom
        );
      };
      let pressedOutside = false;
      storyDialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      storyDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) {
          closeTopLayer(storyDialog);
        }
      });
    }
  }

  function updateReadingProgress() {
    if (!storyScrollArea || !storyReadingBar) return;
    const maxScroll = storyScrollArea.scrollHeight - storyScrollArea.clientHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, storyScrollArea.scrollTop / maxScroll)) : 0;
    storyReadingBar.style.inlineSize = `${Math.round(ratio * 100)}%`;
  }

  storyScrollArea?.addEventListener('scroll', updateReadingProgress, { passive: true });

  // Jump from a Need card inside the Story modal straight to its Menu section
  for (const btn of jumpCatBtns) {
    btn.addEventListener('click', async () => {
      const targetId = btn.dataset.jump;
      await closeTopLayer(storyDialog);
      if (targetId) {
        scrollToCategory(targetId);
      }
    });
  }

  // Interactive closing question in Story modal
  for (const chip of choiceChips) {
    chip.addEventListener('click', () => {
      for (const c of choiceChips) c.classList.remove('is-picked');
      chip.classList.add('is-picked');
      if (choiceFeedback) {
        choiceFeedback.textContent = `انتخاب امروز شما: «${chip.dataset.choice}» — باریستای تا کافه با اشتیاق میزبان فنجان شماست.`;
      }
    });
  }

  // Option 5: Tap a menu card to highlight & animate only that item's illustration
  for (const card of menuCards) {
    card.addEventListener('click', () => {
      if (window.getSelection?.()?.toString()) return;
      const wasActive = card.classList.contains('is-active-card');
      for (const c of menuCards) c.classList.remove('is-active-card');
      if (!wasActive) {
        card.classList.add('is-active-card');
      }
    });
  }
})();
