document.documentElement.classList.add('is-loading');
const pageLoader = document.querySelector('.page-loader');
const dismissPageLoader = () => {
  document.documentElement.classList.remove('is-loading');
  document.documentElement.classList.add('is-loaded');
  window.setTimeout(() => pageLoader?.setAttribute('hidden', ''), 520);
};
window.addEventListener('load', dismissPageLoader, { once: true });
window.setTimeout(dismissPageLoader, 1800);
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-navigation');

if (menuButton && navigation) {
  const closeMenu = () => {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
    navigation.classList.remove('is-open');
  };

  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
    navigation.classList.toggle('is-open', !isOpen);
  });

  navigation.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      menuButton.focus();
    }
  });
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const year = document.querySelector('[data-year]');
if (year) year.textContent = new Date().getFullYear();


const progressBar = document.querySelector('.scroll-progress > span');
const sectionLinks = [...document.querySelectorAll('.site-nav .nav-link[href^="#"]')];
const homeSection = document.querySelector('.intro');
const sectionTargets = [homeSection, ...sectionLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter((section) => section && section !== document.querySelector('main'))];
let scrollFrame = 0;

const updateScrollUI = () => {
  scrollFrame = 0;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
  progressBar?.style.setProperty('transform', `scaleX(${Math.min(1, Math.max(0, progress))})`);
  const marker = Math.min(window.innerHeight * 0.38, 260);
  let current = sectionTargets[0];
  sectionTargets.forEach((section) => {
    if (section && section.getBoundingClientRect().top <= marker) current = section;
  });
  const currentId = current?.id || 'home';
  sectionLinks.forEach((link) => {
    const active = link.getAttribute('href') === `#${currentId}` || (currentId === 'home' && link.getAttribute('href') === '#home');
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
};
const requestScrollUI = () => {
  if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateScrollUI);
};
window.addEventListener('scroll', requestScrollUI, { passive: true });
window.addEventListener('resize', requestScrollUI, { passive: true });
updateScrollUI();

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const cursor = document.querySelector('.custom-cursor');
const cursorGlow = document.querySelector('.cursor-glow');
if (finePointer.matches && !reduceMotion && cursor && cursorGlow) {
  document.documentElement.classList.add('has-custom-cursor');
  document.addEventListener('pointermove', (event) => {
    cursor.style.setProperty('--cursor-x', `${event.clientX}px`);
    cursor.style.setProperty('--cursor-y', `${event.clientY}px`);
    cursorGlow.style.setProperty('--cursor-x', `${event.clientX}px`);
    cursorGlow.style.setProperty('--cursor-y', `${event.clientY}px`);
    cursor.classList.toggle('is-hovering', Boolean(event.target.closest('a, button, [role="button"]')));
  }, { passive: true });
  document.addEventListener('pointerdown', () => cursor.classList.add('is-pressed'));
  document.addEventListener('pointerup', () => cursor.classList.remove('is-pressed'));
  document.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const bounds = card.getBoundingClientRect();
      card.style.setProperty('--pointer-x', `${event.clientX - bounds.left}px`);
      card.style.setProperty('--pointer-y', `${event.clientY - bounds.top}px`);
    }, { passive: true });
  });
  document.querySelectorAll('.button, .header-cta, .contact-submit, .certificate-view-button').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      const bounds = button.getBoundingClientRect();
      const x = (event.clientX - bounds.left - bounds.width / 2) / bounds.width;
      const y = (event.clientY - bounds.top - bounds.height / 2) / bounds.height;
      button.style.setProperty('--mag-x', `${x * 5}px`);
      button.style.setProperty('--mag-y', `${y * 4}px`);
    }, { passive: true });
    button.addEventListener('pointerleave', () => {
      button.style.removeProperty('--mag-x');
      button.style.removeProperty('--mag-y');
    });
  });
}
const revealItems = document.querySelectorAll('.reveal');

if (reduceMotion || !('IntersectionObserver' in window)) {
  revealItems.forEach((item) => item.classList.add('is-visible'));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -35px 0px' });

  revealItems.forEach((item) => revealObserver.observe(item));
}

const projectDialog = document.querySelector('#project-dialog');
const projectDialogTitle = projectDialog?.querySelector('[data-dialog-title]');
const projectDialogCategory = projectDialog?.querySelector('[data-dialog-category]');
const projectDialogDescription = projectDialog?.querySelector('[data-dialog-description]');
const projectDialogMedia = projectDialog?.querySelector('[data-dialog-media]');
const projectCloseButton = projectDialog?.querySelector('[data-close-project]');
let lastProjectTrigger = null;

const projectImageLoaders = document.querySelectorAll('.project-image[data-image-path]');
projectImageLoaders.forEach((image) => {
  const imagePath = image.dataset.imagePath;
  fetch(imagePath, { method: 'HEAD' })
    .then((response) => {
      if (!response.ok) return;
      image.addEventListener('load', () => {
        image.hidden = false;
        image.closest('.project-visual')?.classList.add('has-image');
      }, { once: true });
      image.addEventListener('error', () => {
        image.hidden = true;
        image.closest('.project-visual')?.classList.remove('has-image');
      }, { once: true });
      image.src = imagePath;
    })
    .catch(() => {
      // Keep the designed placeholder visible when local project images are absent.
    });
});

if (projectDialog && projectDialogTitle && projectDialogCategory && projectDialogDescription && projectDialogMedia) {
  document.querySelectorAll('[data-project-details]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const card = trigger.closest('.project-card');
      if (!card) return;
      lastProjectTrigger = trigger;
      projectDialogTitle.textContent = card.querySelector('h3')?.textContent ?? '';
      projectDialogCategory.textContent = card.querySelector('.project-category')?.textContent ?? '';
      projectDialogDescription.textContent = card.querySelector('.project-content > p')?.textContent ?? '';
      const preview = card.querySelector('.project-visual')?.cloneNode(true);
      projectDialogMedia.replaceChildren();
      if (preview) projectDialogMedia.append(preview);
      projectDialog.showModal();
      projectCloseButton?.focus();
    });
  });

  projectCloseButton?.addEventListener('click', () => projectDialog.close());
  projectDialog.addEventListener('click', (event) => {
    if (event.target === projectDialog) projectDialog.close();
  });
  projectDialog.addEventListener('close', () => lastProjectTrigger?.focus());
}

const certificateViewer = document.querySelector('#certificate-viewer');
const certificateThumb = document.querySelector('[data-certificate-thumbnail]');
const certificatePreview = document.querySelector('[data-certificate-preview]');
const certificateFullImage = certificateViewer?.querySelector('[data-certificate-full-image]');
const certificateViewerPlaceholder = certificateViewer?.querySelector('.certificate-viewer-placeholder');
const certificateStage = certificateViewer?.querySelector('[data-certificate-stage]');
const certificateZoomButton = certificateViewer?.querySelector('[data-zoom-certificate]');
const certificateOpenImage = certificateViewer?.querySelector('[data-open-certificate-image]');
const certificateCloseButton = certificateViewer?.querySelector('[data-close-certificate]');
const certificateOpenButton = document.querySelector('[data-view-certificate]');
const certificateImagePath = certificateThumb?.dataset.imagePath;
let certificateImageAvailable = false;
let lastCertificateTrigger = null;
let certificateCloseTimer = null;

const hideCertificateImage = () => {
  certificateImageAvailable = false;
  if (certificateThumb) certificateThumb.hidden = true;
  certificatePreview?.classList.remove('has-image');
  if (certificateOpenImage) {
    certificateOpenImage.hidden = true;
    certificateOpenImage.removeAttribute('href');
  }
  if (certificateZoomButton) certificateZoomButton.hidden = true;
  if (certificateFullImage) certificateFullImage.hidden = true;
  if (certificateViewerPlaceholder) certificateViewerPlaceholder.hidden = false;
};

const showCertificateInViewer = () => {
  if (!certificateImageAvailable || !certificateFullImage || !certificateImagePath) return;
  certificateFullImage.onload = () => {
    certificateFullImage.hidden = false;
    if (certificateViewerPlaceholder) certificateViewerPlaceholder.hidden = true;
  };
  certificateFullImage.onerror = hideCertificateImage;
  certificateFullImage.src = certificateImagePath;
  if (certificateFullImage.complete && certificateFullImage.naturalWidth > 0) {
    certificateFullImage.hidden = false;
    if (certificateViewerPlaceholder) certificateViewerPlaceholder.hidden = true;
  }
};

if (certificateThumb && certificateImagePath && window.location.protocol !== 'file:') {
  fetch(certificateImagePath, { method: 'HEAD' })
    .then((response) => {
      if (!response.ok) return;
      certificateThumb.addEventListener('load', () => {
        certificateThumb.hidden = false;
        certificatePreview?.classList.add('has-image');
        certificateImageAvailable = true;
        if (certificateOpenImage) {
          certificateOpenImage.href = certificateImagePath;
          certificateOpenImage.hidden = false;
        }
        if (certificateZoomButton) certificateZoomButton.hidden = false;
        if (certificateViewer?.open) showCertificateInViewer();
      }, { once: true });
      certificateThumb.addEventListener('error', hideCertificateImage, { once: true });
      certificateThumb.src = certificateImagePath;
    })
    .catch(() => {
      // Keep the designed placeholder visible when the original certificate is unavailable.
    });
}

if (certificateViewer && certificateOpenButton) {
  certificateOpenButton.addEventListener('click', () => {
    lastCertificateTrigger = certificateOpenButton;
    if (certificateStage) certificateStage.classList.remove('is-zoomed');
    if (certificateZoomButton) {
      certificateZoomButton.setAttribute('aria-pressed', 'false');
      certificateZoomButton.textContent = 'Zoom image';
    }
    if (certificateFullImage) certificateFullImage.hidden = true;
    if (certificateViewerPlaceholder) certificateViewerPlaceholder.hidden = false;
    if (certificateImageAvailable) showCertificateInViewer();
    certificateViewer.showModal();
    certificateCloseButton?.focus();
  });

  certificateZoomButton?.addEventListener('click', () => {
    const zoomed = certificateStage?.classList.toggle('is-zoomed') ?? false;
    certificateZoomButton.setAttribute('aria-pressed', String(zoomed));
    certificateZoomButton.textContent = zoomed ? 'Reset zoom' : 'Zoom image';
  });

  const closeCertificateViewer = () => {
    if (!certificateViewer.open) return;
    window.clearTimeout(certificateCloseTimer);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      certificateViewer.close();
      return;
    }
    certificateViewer.classList.add('is-closing');
    certificateCloseTimer = window.setTimeout(() => {
      if (certificateViewer.open) certificateViewer.close();
      certificateViewer.classList.remove('is-closing');
    }, 160);
  };

  certificateCloseButton?.addEventListener('click', closeCertificateViewer);
  certificateViewer.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeCertificateViewer();
  });
  certificateViewer.addEventListener('click', (event) => {
    if (event.target === certificateViewer) closeCertificateViewer();
  });
  certificateViewer.addEventListener('close', () => {
    window.clearTimeout(certificateCloseTimer);
    certificateViewer.classList.remove('is-closing');
    certificateStage?.classList.remove('is-zoomed');
    lastCertificateTrigger?.focus();
  });
}


const contactForm = document.querySelector('#contact-form');
const contactFormResult = document.querySelector('#contact-form-result');
if (contactForm && contactFormResult) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    contactFormResult.hidden = false;
  });
}

const copyContactButtons = document.querySelectorAll('[data-copy-value]');
copyContactButtons.forEach((button) => {
  let resetCopyTimer = null;
  button.addEventListener('click', async () => {
    const value = button.dataset.copyValue;
    const feedback = button.querySelector('[data-copy-feedback]');
    if (!value || !feedback) return;
    let copied = false;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      const temporaryInput = document.createElement('textarea');
      temporaryInput.value = value;
      temporaryInput.setAttribute('readonly', '');
      temporaryInput.style.position = 'fixed';
      temporaryInput.style.opacity = '0';
      document.body.append(temporaryInput);
      temporaryInput.select();
      try { copied = document.execCommand('copy'); } catch { copied = false; }
      temporaryInput.remove();
    }
    window.clearTimeout(resetCopyTimer);
    feedback.textContent = copied ? 'Copied' : 'Copy unavailable';
    resetCopyTimer = window.setTimeout(() => { feedback.textContent = 'Copy'; }, 1800);
  });
});

const backToTopButton = document.querySelector('[data-back-to-top]');
if (backToTopButton) {
  backToTopButton.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  });
}

window.addEventListener('error', (event) => {
  const failedScript = event.target;
  if (failedScript?.tagName !== 'SCRIPT' || failedScript.type !== 'module' || !failedScript.src.endsWith('/house-experience.js')) return;
  const fallbackNotice = document.querySelector('[data-house-fallback]');
  if (fallbackNotice) fallbackNotice.hidden = false;
}, true);