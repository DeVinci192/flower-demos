/* ==========================================================================
   Контроллер интерфейса сайта «Тепло» (Ставрополь, демо)
   ========================================================================== */

import {
  SALON_INFO,
  CATEGORIES,
  PROCEDURES,
  CERTIFICATE_OPTIONS,
  buildUpcomingDays,
  formatPrice
} from './data.js';
import { composeCertificateMessage, buildMessengerLinks } from './booking.js';
import { mountBookingWidget } from './booking-ui.js';

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/* --- Управление шапкой и мобильным меню ---------------------------------- */

function initNavigation() {
  const header = document.getElementById('site-header');
  const toggleBtn = document.getElementById('menu-toggle');
  const panel = document.getElementById('mobile-nav-panel');

  const syncHeaderBorder = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  syncHeaderBorder();
  window.addEventListener('scroll', syncHeaderBorder, { passive: true });

  const setMenuOpen = (open) => {
    panel.classList.toggle('is-open', open);
    panel.setAttribute('aria-hidden', String(!open));
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('is-locked', open);
  };

  toggleBtn.addEventListener('click', () => {
    const isOpen = panel.classList.contains('is-open');
    setMenuOpen(!isOpen);
  });

  panel.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-menu]')) {
      setMenuOpen(false);
    }
  });

  return { closeMenu: () => setMenuOpen(false) };
}

/* --- Управление диалогами (Drawer и Modals) ------------------------------ */

function initDialogManager() {
  const backdrop = document.getElementById('overlay-backdrop');
  const dialogs = [
    document.getElementById('procedure-modal'),
    document.getElementById('booking-drawer'),
    document.getElementById('widget-modal')
  ];

  let activeDialog = null;
  let lastTrigger = null;

  function closeAll() {
    if (!activeDialog) return;
    activeDialog.classList.remove('is-open');
    activeDialog.setAttribute('aria-hidden', 'true');
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    activeDialog = null;
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
    lastTrigger = null;
  }

  function openDialog(dialogEl, triggerEl) {
    if (activeDialog && activeDialog !== dialogEl) {
      activeDialog.classList.remove('is-open');
      activeDialog.setAttribute('aria-hidden', 'true');
    }
    lastTrigger = triggerEl || document.activeElement;
    activeDialog = dialogEl;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    dialogEl.classList.add('is-open');
    dialogEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');

    const closeBtn = dialogEl.querySelector('[data-close-dialog]');
    if (closeBtn) closeBtn.focus();
  }

  backdrop.addEventListener('click', closeAll);
  dialogs.forEach((d) => {
    d.addEventListener('click', (event) => {
      if (event.target.closest('[data-close-dialog]')) {
        closeAll();
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeDialog) {
      closeAll();
    }
  });

  return { openDialog, closeAll };
}

/* --- Каталог процедур ---------------------------------------------------- */

function initCatalog({ onOpenDetails, onSelectForBooking }) {
  const tabsEl = document.getElementById('category-tabs');
  const durationSelect = document.getElementById('duration-filter');
  const gridEl = document.getElementById('procedures-grid');
  const emptyEl = document.getElementById('catalog-empty');
  const countEl = document.getElementById('catalog-count');
  const resetBtn = document.getElementById('reset-catalog-filters');

  const filterState = { category: 'all', duration: 'all' };

  function renderTabs() {
    tabsEl.innerHTML = CATEGORIES.map((cat) => {
      const active = cat.id === filterState.category;
      return `
        <button
          class="tab-btn${active ? ' is-active' : ''}"
          type="button"
          role="tab"
          aria-selected="${active}"
          data-category="${cat.id}"
        >${cat.label}</button>
      `;
    }).join('');
  }

  function renderCards() {
    const filtered = PROCEDURES.filter((item) => {
      const matchCat = filterState.category === 'all' || item.category === filterState.category;
      const matchDur = filterState.duration === 'all' || item.durationGroup === filterState.duration;
      return matchCat && matchDur;
    });

    const total = filtered.length;
    const word = total === 1 ? 'программа' : total >= 2 && total <= 4 ? 'программы' : 'программ';
    countEl.textContent = `Показано: ${total} ${word}`;

    if (total === 0) {
      gridEl.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    gridEl.innerHTML = filtered
      .map(
        (item) => `
        <article class="procedure-card">
          <div class="procedure-media">
            <img
              src="${item.image}"
              width="640"
              height="480"
              alt="${item.imageAlt}"
              loading="lazy"
              decoding="async"
            >
          </div>
          <div class="procedure-body">
            <div class="procedure-meta-row">
              <span>${item.categoryLabel}</span>
              <span>${item.durationMin} мин</span>
            </div>
            <h3>${item.title}</h3>
            <p class="procedure-desc">${item.shortDesc}</p>
            <div class="procedure-foot">
              <span class="procedure-price">${formatPrice(item.price)}</span>
              <div class="procedure-card-actions">
                <button class="procedure-link" type="button" data-details="${item.id}">Подробнее</button>
                <button class="procedure-book-btn" type="button" data-book="${item.id}">Записаться</button>
              </div>
            </div>
          </div>
        </article>
      `
      )
      .join('');
  }

  tabsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    filterState.category = btn.dataset.category;
    renderTabs();
    renderCards();
  });

  durationSelect.addEventListener('change', () => {
    filterState.duration = durationSelect.value;
    renderCards();
  });

  resetBtn.addEventListener('click', () => {
    filterState.category = 'all';
    filterState.duration = 'all';
    durationSelect.value = 'all';
    renderTabs();
    renderCards();
  });

  gridEl.addEventListener('click', (event) => {
    const detailsBtn = event.target.closest('[data-details]');
    if (detailsBtn) {
      onOpenDetails(detailsBtn.dataset.details, detailsBtn);
      return;
    }
    const bookBtn = event.target.closest('[data-book]');
    if (bookBtn) {
      onSelectForBooking(bookBtn.dataset.book, bookBtn);
    }
  });

  renderTabs();
  renderCards();
}

/* --- Конструктор подарочного сертификата --------------------------------- */

function initCertificateBuilder() {
  const optionsEl = document.getElementById('cert-options');
  const formatBtns = document.querySelectorAll('[data-cert-format]');
  const recipientInput = document.getElementById('cert-recipient');
  const noteInput = document.getElementById('cert-note');
  const tgLink = document.getElementById('cert-tg-link');
  const waLink = document.getElementById('cert-wa-link');
  const copyBtn = document.getElementById('cert-copy-btn');
  const statusEl = document.getElementById('cert-status');

  const previewFormat = document.getElementById('cert-preview-format');
  const previewValue = document.getElementById('cert-preview-value');
  const previewRecipient = document.getElementById('cert-preview-recipient');
  const previewNote = document.getElementById('cert-preview-note');

  const certState = {
    format: 'electronic',
    optionId: CERTIFICATE_OPTIONS[0].id,
    recipientName: '',
    note: ''
  };

  const getOption = () =>
    CERTIFICATE_OPTIONS.find((o) => o.id === certState.optionId) || CERTIFICATE_OPTIONS[0];

  function renderOptions() {
    optionsEl.innerHTML = CERTIFICATE_OPTIONS.map((opt) => {
      const selected = opt.id === certState.optionId;
      return `
        <button
          class="cert-option-btn${selected ? ' is-selected' : ''}"
          type="button"
          data-cert-option="${opt.id}"
          aria-pressed="${selected}"
        >
          <span class="cert-option-title">${opt.label}</span>
          <span class="cert-option-sub">${opt.subtitle}</span>
        </button>
      `;
    }).join('');
  }

  function syncPreviewAndLinks() {
    const option = getOption();
    previewFormat.textContent =
      certState.format === 'paper' ? 'Бумажный в льняном конверте' : 'Электронный сертификат';
    previewValue.textContent = option.label;
    previewRecipient.textContent = certState.recipientName.trim()
      ? `Для ${certState.recipientName.trim()} — ${option.subtitle.toLowerCase()}`
      : option.subtitle;
    const noteText = certState.note.trim() || 'Время для отдыха и тишины';
    previewNote.textContent = `«${noteText}»`;

    const message = composeCertificateMessage({
      option,
      format: certState.format,
      recipientName: certState.recipientName,
      note: certState.note
    });
    const links = buildMessengerLinks(message);
    tgLink.href = links.telegram;
    waLink.href = links.whatsapp;
  }

  formatBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      certState.format = btn.dataset.certFormat;
      formatBtns.forEach((b) => {
        const active = b.dataset.certFormat === certState.format;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      syncPreviewAndLinks();
    });
  });

  optionsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-cert-option]');
    if (!btn) return;
    certState.optionId = btn.dataset.certOption;
    renderOptions();
    syncPreviewAndLinks();
  });

  recipientInput.addEventListener('input', () => {
    certState.recipientName = recipientInput.value;
    syncPreviewAndLinks();
  });

  noteInput.addEventListener('input', () => {
    certState.note = noteInput.value;
    syncPreviewAndLinks();
  });

  copyBtn.addEventListener('click', async () => {
    const message = composeCertificateMessage({
      option: getOption(),
      format: certState.format,
      recipientName: certState.recipientName,
      note: certState.note
    });
    const copied = await copyToClipboard(message);
    statusEl.className = `inline-status ${copied ? 'is-ok' : 'is-error'}`;
    statusEl.textContent = copied
      ? 'Текст заказа сертификата скопирован в буфер обмена.'
      : 'Не удалось скопировать текст. Используйте кнопки Telegram или WhatsApp.';
  });

  renderOptions();
  syncPreviewAndLinks();
}

/* --- Плавное появление секций (с учётом prefers-reduced-motion) ---------- */

function initScrollReveal() {
  const nodes = document.querySelectorAll('.reveal');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    nodes.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
  );

  nodes.forEach((el) => observer.observe(el));
}

function initMapLoader() {
  const btn = document.getElementById('load-yandex-map');
  const container = document.getElementById('map-visual');
  if (!btn || !container) return;

  btn.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.className = 'map-iframe';
    iframe.title = 'Интерактивная карта Ставрополя — демонстрационное расположение СПА-салона';
    iframe.src = 'https://yandex.ru/map-widget/v1/?ll=41.969083%2C45.044521&z=15&pt=41.969083%2C45.044521,pm2rdm';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    container.appendChild(iframe);
    btn.remove();
  });
}

/* --- Инициализация приложения -------------------------------------------- */

function bootstrap() {
  const upcomingDays = buildUpcomingDays(new Date());
  const nav = initNavigation();
  const dialogs = initDialogManager();

  const procedureModal = document.getElementById('procedure-modal');
  const procedureModalTitle = document.getElementById('procedure-modal-title');
  const procedureModalBody = document.getElementById('procedure-modal-body');

  const bookingDrawer = document.getElementById('booking-drawer');
  const widgetModal = document.getElementById('widget-modal');
  const widgetModalTitle = document.getElementById('widget-modal-title');
  const widgetModalBody = document.getElementById('widget-modal-body');

  function openOnlineWidget(providerName, prefill = null, triggerEl = null) {
    const externalUrl = providerName === 'DIKIDI' ? SALON_INFO.dikidiUrl : SALON_INFO.yclientsUrl;
    widgetModalTitle.textContent = `Онлайн-запись через ${providerName}`;

    const summaryHtml = prefill
      ? `
        <div class="widget-preview-card">
          <strong>Передаваемые параметры визита:</strong>
          <span>Процедура: ${prefill.procedureTitle} (${prefill.durationMin} мин, ${formatPrice(prefill.price)})</span>
          <span>Желаемое время: ${prefill.dayLabel}, ${prefill.slot}</span>
        </div>
      `
      : '';

    widgetModalBody.innerHTML = `
      <p class="section-subtitle">
        Это демонстрационная версия сайта. После подключения вашего филиала здесь открывается встроенный виджет
        <strong>${providerName}</strong> с живым расписанием мастеров и мгновенным бронированием.
      </p>
      ${summaryHtml}
      <div class="booking-submit-row">
        <a class="btn btn-primary" href="${externalUrl}" target="_blank" rel="noopener noreferrer">
          Перейти на сайт ${providerName}
        </a>
        <button class="btn btn-secondary" type="button" data-close-dialog>
          Вернуться к сайту
        </button>
      </div>
    `;

    dialogs.openDialog(widgetModal, triggerEl);
  }

  const inlineBooking = mountBookingWidget(document.getElementById('inline-booking-mount'), {
    prefix: 'inline',
    upcomingDays,
    onOpenOnlineWidget: (provider, prefill) => openOnlineWidget(provider, prefill),
    onCopyText: copyToClipboard
  });

  const drawerBooking = mountBookingWidget(document.getElementById('booking-drawer-mount'), {
    prefix: 'drawer',
    upcomingDays,
    onOpenOnlineWidget: (provider, prefill) => openOnlineWidget(provider, prefill),
    onCopyText: copyToClipboard
  });

  function openBookingDrawer(procedureId = null, triggerEl = null) {
    nav.closeMenu();
    if (procedureId) {
      drawerBooking.setProcedure(procedureId);
      inlineBooking.setProcedure(procedureId);
    }
    dialogs.openDialog(bookingDrawer, triggerEl);
  }

  function openProcedureDetails(procedureId, triggerEl) {
    const proc = PROCEDURES.find((p) => p.id === procedureId);
    if (!proc) return;

    procedureModalTitle.textContent = proc.title;
    const bulletsHtml = proc.includes.map((line) => `<li>${line}</li>`).join('');

    procedureModalBody.innerHTML = `
      <img class="modal-photo" src="${proc.image}" width="640" height="400" alt="${proc.imageAlt}">
      <div class="procedure-meta-row">
        <span>${proc.categoryLabel}</span>
        <span>${proc.durationMin} минут — ${formatPrice(proc.price)}</span>
      </div>
      <p>${proc.shortDesc}</p>
      <div>
        <h4 style="font-size: 1.25rem; margin-bottom: 10px;">Что входит в сеанс</h4>
        <ul class="modal-bullets">${bulletsHtml}</ul>
      </div>
      <p class="section-subtitle">${proc.forWhom}</p>
      <div class="booking-submit-row">
        <button class="btn btn-primary" type="button" data-modal-book="${proc.id}">
          Выбрать время для этой процедуры
        </button>
        <button class="btn btn-secondary" type="button" data-close-dialog>
          Закрыть
        </button>
      </div>
    `;

    dialogs.openDialog(procedureModal, triggerEl);
  }

  procedureModalBody.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-modal-book]');
    if (!btn) return;
    openBookingDrawer(btn.dataset.modalBook, btn);
  });

  document.addEventListener('click', (event) => {
    const openBookingBtn = event.target.closest('[data-open-booking]');
    if (openBookingBtn) {
      openBookingDrawer(null, openBookingBtn);
      return;
    }

    const openWidgetBtn = event.target.closest('[data-open-widget]');
    if (openWidgetBtn) {
      openOnlineWidget(openWidgetBtn.dataset.openWidget, null, openWidgetBtn);
    }
  });

  initCatalog({
    onOpenDetails: openProcedureDetails,
    onSelectForBooking: openBookingDrawer
  });

  initCertificateBuilder();
  initMapLoader();
  initScrollReveal();
}

bootstrap();
