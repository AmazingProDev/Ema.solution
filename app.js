const english = document.documentElement.lang === 'en';
document.querySelectorAll('.language a').forEach(link => {
  link.addEventListener('click', event => {
    document.cookie = 'ema_lang=' + link.lang + '; Path=/; Max-Age=31536000; SameSite=Lax';
    if (link.lang === document.documentElement.lang) {
      event.preventDefault();
      return;
    }
    const target = new URL(link.getAttribute('href'), location.href);
    target.search = location.search;
    target.hash = location.hash;
    link.href = target.href;
  });
});

/**
 * EMA Solution — Optim Analyzer
 * Interactions:
 * 1. Configuration du formulaire de demande de démo
 * 2. Galerie interactive des modules (ARIA tabs + autoplay accessible)
 * 3. Visionneuse plein écran (<dialog> natif + zoom haute définition + swipe)
 * 4. Menu mobile (<dialog> natif + scroll-snap swipe-to-dismiss)
 * 5. Validation & envoi du formulaire de contact
 */

/* ==========================================================================
   1. Configuration du formulaire (prêt à configurer)
   ========================================================================== */
const FORM_CONFIG = {
  /**
   * Indiquez ici votre URL de réception (ex. Formspree, Web3Forms ou API interne)
   * pour envoyer les demandes directement en POST JSON :
   *   endpoint: 'https://formspree.io/f/VOTRE_ID',
   * Laissez vide ('') pour utiliser le mode statique (ouverture d'un email pré-rempli
   * + copie du récapitulatif en un clic).
   */
  endpoint: '',

  /** Adresse email utilisée par défaut en mode statique (mailto:) */
  recipientEmail: 'contact@ema-solution.com',
};

/* ==========================================================================
   2. Galerie des modules & Visionneuse plein écran
   ========================================================================== */
(() => {
  const modulesSection = document.getElementById('modules');
  const stage = document.getElementById('module-stage');
  const panels = Array.from(document.querySelectorAll('.stage-panel'));
  const mainTabs = Array.from(document.querySelectorAll('.tab-btn'));
  const subTabsWrap = document.getElementById('benchmark-subtabs');
  const subTabs = Array.from(document.querySelectorAll('.sub-tab-btn'));
  const toggleButtons = Array.from(document.querySelectorAll('[data-action="toggle-play"]'));
  const prevButtons = Array.from(document.querySelectorAll('[data-action="prev-slide"]'));
  const nextButtons = Array.from(document.querySelectorAll('[data-action="next-slide"]'));
  const expandButton = document.querySelector('[data-action="expand-slide"]');
  const counterEl = document.getElementById('slide-counter');
  const progressBar = document.getElementById('slide-progress');

  const lightbox = document.getElementById('lightbox');
  const lightboxStage = document.getElementById('lightbox-stage');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const zoomButton = document.getElementById('lightbox-zoom');
  const closeLightboxBtn = document.getElementById('lightbox-close');

  if (!modulesSection || !panels.length) return;

  const SLIDE_DURATION = 8000;
  const TAB_FOR_SLIDE = [0, 1, 2, 3, 3, 3];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let currentIndex = 0;
  let isPaused = prefersReducedMotion;
  let isStageVisible = false;
  let elapsed = 0;
  let lastFrameTime = 0;
  let rafId = 0;
  let idleTimer = 0;

  function isRunning() {
    return !isPaused && !document.hidden && (isStageVisible || lightbox.open);
  }

  function tick(now) {
    if (!isRunning()) return;
    elapsed += lastFrameTime ? now - lastFrameTime : 0;
    lastFrameTime = now;
    if (elapsed >= SLIDE_DURATION) {
      showSlide(currentIndex + 1);
      return;
    }
    if (progressBar) {
      progressBar.style.transform = `scaleX(${Math.min(1, elapsed / SLIDE_DURATION)})`;
    }
    rafId = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    cancelAnimationFrame(rafId);
    lastFrameTime = 0;
    toggleButtons.forEach((btn) => {
      btn.textContent = isPaused ? (english ? 'Play' : 'Lecture') : 'Pause';
      btn.setAttribute('aria-pressed', String(isPaused));
    });
    if (isRunning()) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function updateLightboxContent() {
    const activePanel = panels[currentIndex];
    const img = activePanel.querySelector('img');
    const title = activePanel.dataset.slideTitle || activePanel.querySelector('h3')?.textContent || '';
    const webpSrc = img?.currentSrc || img?.src || '';

    lightbox.scrollTop = 0;
    lightbox.scrollLeft = 0;
    lightboxImg.classList.remove('is-zoomed', 'is-revealing');
    lightboxImg.src = webpSrc;
    lightboxImg.dataset.stdSrc = webpSrc;
    lightboxImg.dataset.fullSrc = img?.dataset.fullSrc || webpSrc;
    lightboxImg.alt = img?.alt || '';
    void lightboxImg.offsetWidth;
    lightboxImg.classList.add('is-revealing');

    if (lightboxTitle) lightboxTitle.textContent = `${title} (${currentIndex + 1} / ${panels.length})`;
    if (zoomButton) {
      zoomButton.textContent = 'Zoom +';
      zoomButton.setAttribute('aria-pressed', 'false');
    }
  }

  function showSlide(targetIndex) {
    currentIndex = (targetIndex + panels.length) % panels.length;
    elapsed = 0;
    if (progressBar) progressBar.style.transform = 'scaleX(0)';

    panels.forEach((panel, i) => {
      const active = i === currentIndex;
      panel.classList.toggle('is-active', active);
      panel.hidden = !active;
    });

    const activeTabIdx = TAB_FOR_SLIDE[currentIndex];
    mainTabs.forEach((tab, i) => {
      const selected = i === activeTabIdx;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    if (subTabsWrap) {
      subTabsWrap.hidden = currentIndex < 3;
    }
    subTabs.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(currentIndex === i + 3));
    });

    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${panels.length}`;
    }

    if (lightbox.open) {
      updateLightboxContent();
    }

    syncPlayback();
  }

  // Main ARIA tabs click + Arrow/Home/End keyboard navigation
  mainTabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => showSlide(idx));
    tab.addEventListener('keydown', (event) => {
      let nextIdx = null;
      if (event.key === 'ArrowRight') nextIdx = (idx + 1) % mainTabs.length;
      else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + mainTabs.length) % mainTabs.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = mainTabs.length - 1;

      if (nextIdx !== null) {
        event.preventDefault();
        mainTabs[nextIdx].focus();
        showSlide(nextIdx);
      }
    });
  });

  // Benchmark sub-tabs
  subTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => showSlide(idx + 3));
  });

  // Playback controls
  toggleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      isPaused = !isPaused;
      if (lightbox.open) revealLightboxBar();
      syncPlayback();
    });
  });

  prevButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (lightbox.open) revealLightboxBar();
      showSlide(currentIndex - 1);
    });
  });

  nextButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (lightbox.open) revealLightboxBar();
      showSlide(currentIndex + 1);
    });
  });

  // Lightbox toolbar auto-hide
  function revealLightboxBar() {
    lightbox.classList.remove('is-quiet');
    clearTimeout(idleTimer);
    if (!isPaused) {
      idleTimer = window.setTimeout(() => {
        lightbox.classList.add('is-quiet');
      }, 2400);
    }
  }

  function openLightbox(slideIdx) {
    if (typeof slideIdx === 'number') {
      currentIndex = (slideIdx + panels.length) % panels.length;
    }
    lightbox.showModal();
    showSlide(currentIndex);
    revealLightboxBar();
  }

  panels.forEach((panel, idx) => {
    const screenBtn = panel.querySelector('.screen-frame');
    if (screenBtn) {
      screenBtn.addEventListener('click', () => openLightbox(idx));
    }
  });

  if (expandButton) {
    expandButton.addEventListener('click', () => openLightbox(currentIndex));
  }

  // Zoom toggle (loads lossless high-res original .jpg when zoomed in)
  function toggleZoom() {
    const zoomed = lightboxImg.classList.toggle('is-zoomed');
    if (zoomButton) {
      zoomButton.textContent = zoomed ? 'Zoom −' : 'Zoom +';
      zoomButton.setAttribute('aria-pressed', String(zoomed));
    }
    if (zoomed) {
      if (lightboxImg.dataset.fullSrc && lightboxImg.src !== lightboxImg.dataset.fullSrc) {
        lightboxImg.src = lightboxImg.dataset.fullSrc;
      }
      isPaused = true;
      revealLightboxBar();
      syncPlayback();
    } else {
      lightbox.scrollTop = 0;
      lightbox.scrollLeft = 0;
    }
  }

  if (zoomButton) {
    zoomButton.addEventListener('click', toggleZoom);
  }

  lightboxImg.addEventListener('click', (event) => {
    if (event.pointerType !== 'touch') {
      toggleZoom();
    }
  });

  // Swipe left/right inside lightbox (only when not zoomed)
  let touchStartX = 0;
  let touchStartY = 0;
  lightboxStage.addEventListener('touchstart', (event) => {
    revealLightboxBar();
    if (event.touches.length !== 1 || lightboxImg.classList.contains('is-zoomed')) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  lightboxStage.addEventListener('touchend', (event) => {
    if (!touchStartX || lightboxImg.classList.contains('is-zoomed')) return;
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    touchStartX = 0;
    touchStartY = 0;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      showSlide(dx < 0 ? currentIndex + 1 : currentIndex - 1);
    }
  }, { passive: true });

  lightbox.addEventListener('pointermove', revealLightboxBar);
  lightbox.addEventListener('pointerdown', revealLightboxBar);

  lightbox.addEventListener('keydown', (event) => {
    revealLightboxBar();
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      showSlide(currentIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showSlide(currentIndex - 1);
    }
  });

  if (closeLightboxBtn) {
    closeLightboxBtn.addEventListener('click', () => lightbox.close());
  }

  // Fallback light-dismiss for browsers without HTMLDialogElement.prototype.closedBy
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    let pressedOutside = false;
    lightbox.addEventListener('pointerdown', (event) => {
      pressedOutside = event.target === lightbox || event.target === lightboxStage;
    });
    lightbox.addEventListener('pointerup', (event) => {
      if (pressedOutside && (event.target === lightbox || event.target === lightboxStage)) {
        lightbox.close();
      }
      pressedOutside = false;
    });
  }

  lightbox.addEventListener('close', () => {
    clearTimeout(idleTimer);
    lightbox.returnValue = '';
    syncPlayback();
  });

  document.addEventListener('visibilitychange', syncPlayback);

  modulesSection.classList.add('js-ready');
  showSlide(0);

  if ('IntersectionObserver' in window && stage) {
    const observer = new IntersectionObserver(
      (entries) => {
        isStageVisible = entries[0].isIntersecting;
        syncPlayback();
      },
      { threshold: 0.15 }
    );
    observer.observe(stage);
  } else {
    isStageVisible = true;
    syncPlayback();
  }
})();

/* ==========================================================================
   3. Menu mobile (<dialog> natif + scroll-snap swipe-to-dismiss)
   ========================================================================== */
(() => {
  const drawer = document.getElementById('mobile-drawer');
  const openBtn = document.getElementById('drawer-open');
  const closeBtn = document.getElementById('drawer-close');
  if (!drawer || !openBtn || !closeBtn) return;

  const scroller = drawer.querySelector('.Drawer-scroller');
  const sheet = drawer.querySelector('.Drawer-sheet');
  const drawerLinks = Array.from(drawer.querySelectorAll('a[href^="#"]'));

  async function openDrawer() {
    drawer.showModal();
    if (!CSS.supports('scroll-initial-target', 'nearest')) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      );
    }
    scroller.scrollTo({ left: 0, behavior: 'auto' });
  }

  function closeDrawer() {
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  }

  function onDrawerOpened() {
    openBtn.setAttribute('aria-expanded', 'true');
  }

  function onDrawerClosed() {
    if (drawer.open) drawer.close();
    openBtn.setAttribute('aria-expanded', 'false');
  }

  if (!CSS.supports('animation-timeline: scroll()')) {
    scroller.addEventListener('scroll', () => {
      if (!sheet.offsetWidth) return;
      const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth));
      drawer.style.setProperty('--drawer-backdrop', String(ratio));
    }, { passive: true });
  }

  const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
  const observer = new IntersectionObserver(
    (entries) => {
      if (!drawer.open) return;
      const entry = entries.at(-1);
      if (entry.intersectionRatio < visibleThreshold) onDrawerClosed();
      if (entry.intersectionRatio === 1) onDrawerOpened();
    },
    { root: drawer, threshold: [visibleThreshold, 1] }
  );
  observer.observe(sheet);

  openBtn.addEventListener('click', openDrawer);
  closeBtn.addEventListener('click', closeDrawer);

  drawer.addEventListener('click', (event) => {
    if (!sheet.contains(event.target)) closeDrawer();
  });

  drawer.addEventListener('cancel', (event) => {
    if (event.cancelable) {
      event.preventDefault();
      closeDrawer();
    }
  });

  drawer.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
  });

  drawerLinks.forEach((link) => {
    link.addEventListener('click', () => {
      closeDrawer();
    });
  });
})();

/* ==========================================================================
   4. Formulaire « Demander une démo / Contact »
   ========================================================================== */
(() => {
  const form = document.getElementById('demo-form');
  const statusBox = document.getElementById('form-status');
  const submitBtn = document.getElementById('demo-submit');
  if (!form || !statusBox || !submitBtn) return;

  const trackedFields = Array.from(
    form.querySelectorAll('input[required], textarea[required], input[type="email"], input[type="tel"]')
  );

  function getErrorMessage(field) {
    const v = field.validity;
    if (v.valueMissing) {
      if (field.name === 'full_name') return (english ? 'Enter your full name.' : 'Veuillez indiquer votre nom complet.');
      if (field.name === 'email') return (english ? 'Enter your work email address.' : 'Veuillez saisir votre adresse email professionnelle.');
      if (field.name === 'company') return (english ? 'Enter the name of your company or mobile operator.' : 'Veuillez indiquer le nom de votre organisation ou opérateur.');
      return (english ? 'This field is required.' : 'Ce champ est requis.');
    }
    if (v.typeMismatch && field.type === 'email') {
      return (english ? 'Enter a valid email address, such as name@operator.com.' : 'Veuillez saisir une adresse email valide (ex. prenom.nom@operateur.com).');
    }
    if (v.tooShort) {
      return (english ? `Enter at least ${field.minLength} characters.` : `Veuillez saisir au moins ${field.minLength} caractères.`);
    }
    return field.validationMessage || (english ? 'Check this field.' : 'Veuillez vérifier ce champ.');
  }

  function validateField(field) {
    const errorEl = document.getElementById(`${field.id}-error`);
    if (field.checkValidity()) {
      field.removeAttribute('aria-invalid');
      if (errorEl) errorEl.textContent = '';
      return true;
    }
    field.setAttribute('aria-invalid', 'true');
    if (errorEl) errorEl.textContent = getErrorMessage(field);
    return false;
  }

  trackedFields.forEach((field) => {
    let touched = false;
    field.addEventListener('input', () => {
      touched = true;
      if (field.getAttribute('aria-invalid') === 'true' && field.checkValidity()) {
        validateField(field);
      }
    });
    field.addEventListener('blur', () => {
      if (touched || field.value.trim() !== '') {
        validateField(field);
      }
    });
  });

  function buildSummaryText(data) {
    const selectedModules = data.getAll('modules');
    const lines = english ? [
      'Optim Analyzer demo request (EMA Solution)',
      'Name: ' + data.get('full_name'),
      'Email: ' + data.get('email'),
      'Operator / Company: ' + data.get('company'),
      'Phone: ' + (data.get('phone') || 'Not provided'),
      'Modules: ' + (selectedModules.join(', ') || 'General overview'),
      '',
      'Questions or requirements',
      String(data.get('message') || 'None specified').trim(),
    ] : [
      'Demande de démonstration — Optim Analyzer (EMA Solution)',
      '-------------------------------------------------------',
      `Nom : ${data.get('full_name') || ''}`,
      `Email : ${data.get('email') || ''}`,
      `Organisation / Opérateur : ${data.get('company') || ''}`,
      `Téléphone : ${data.get('phone') || 'Non renseigné'}`,
      `Modules d'intérêt : ${selectedModules.length ? selectedModules.join(', ') : 'Présentation globale'}`,
      '',
      'Contexte / besoin :',
      String(data.get('message') || 'Non précisé').trim(),
    ];
    return lines.join('\n');
  }

  function renderStatus(type, heading, message, extraNode = null) {
    statusBox.className = `form-status form-status--${type}`;
    statusBox.textContent = '';

    const strong = document.createElement('strong');
    strong.textContent = heading;
    const p = document.createElement('p');
    p.textContent = message;

    statusBox.append(strong, p);
    if (extraNode) statusBox.append(extraNode);
    statusBox.hidden = false;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    // Honeypot check
    const hp = form.querySelector('input[name="website"]');
    if (hp && hp.value.trim() !== '') return;

    // Validate all tracked fields and route focus to first error
    let firstInvalid = null;
    trackedFields.forEach((field) => {
      const ok = validateField(field);
      if (!ok && !firstInvalid) firstInvalid = field;
    });

    if (firstInvalid) {
      firstInvalid.focus();
      renderStatus(
        'error',
        (english ? 'Some fields need your attention.' : 'Certains champs doivent être complétés.'),
        (english ? 'Check the highlighted fields before submitting your request.' : 'Veuillez corriger les informations indiquées ci-dessus avant d’envoyer votre demande.')
      );
      return;
    }

    const formData = new FormData(form);
    const summaryText = buildSummaryText(formData);

    // Mode 1 : Endpoint API configuré (Formspree, Web3Forms, backend)
    if (FORM_CONFIG.endpoint) {
      submitBtn.disabled = true;
      const prevLabel = submitBtn.textContent;
      submitBtn.textContent = (english ? 'Sending…' : 'Envoi en cours…');

      try {
        const payload = {
          full_name: formData.get('full_name'),
          email: formData.get('email'),
          company: formData.get('company'),
          phone: formData.get('phone'),
          modules: formData.getAll('modules'),
          message: formData.get('message'),
        };
        const res = await fetch(FORM_CONFIG.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        form.reset();
        renderStatus(
          'success',
          (english ? 'Your demo request has been sent.' : 'Votre demande de démo a bien été transmise.'),
          (english ? 'Our team will contact you to schedule a demo that covers your use cases.' : 'Notre équipe reviendra vers vous rapidement pour planifier une session adaptée à vos cas d’usage radio.')
        );
      } catch {
        renderStatus(
          'error',
          (english ? 'We could not send your request.' : 'Impossible d’envoyer la demande pour le moment.'),
          (english ? `Check your connection or email ${FORM_CONFIG.recipientEmail}.` : `Vérifiez votre connexion ou contactez-nous directement à ${FORM_CONFIG.recipientEmail}.`)
        );
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = prevLabel;
      }
      return;
    }

    // Mode 2 : Mode statique prêt à l'emploi (mailto pré-rempli + copie en 1 clic)
    const subject = encodeURIComponent(
      (english ? `Optim Analyzer demo request — ${formData.get('company') || formData.get('full_name')}` : `Demande de démo Optim Analyzer — ${formData.get('company') || formData.get('full_name')}`)
    );
    const body = encodeURIComponent(summaryText);
    const mailtoHref = `mailto:${FORM_CONFIG.recipientEmail}?subject=${subject}&body=${body}`;

    const actions = document.createElement('div');
    actions.className = 'form-status__actions';

    const mailLink = document.createElement('a');
    mailLink.className = 'btn btn--dark btn--sm';
    mailLink.href = mailtoHref;
    mailLink.textContent = (english ? 'Open email app' : 'Ouvrir dans ma messagerie');

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn--outline-light btn--sm';
    copyBtn.textContent = (english ? 'Copy summary' : 'Copier le récapitulatif');
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(summaryText);
        copyBtn.textContent = (english ? 'Summary copied ✓' : 'Récapitulatif copié ✓');
      } catch {
        copyBtn.textContent = (english ? 'Copy unavailable' : 'Copie non disponible');
      }
    });

    actions.append(mailLink, copyBtn);

    renderStatus(
      'success',
      (english ? 'Your request is ready to send.' : 'Votre demande est prête à être envoyée.'),
      english
        ? `Open your email app to review and send your request to ${FORM_CONFIG.recipientEmail}.`
        : `Ouvrez votre messagerie pour vérifier et envoyer votre demande à ${FORM_CONFIG.recipientEmail}.`,
      actions
    );
  });
})();
