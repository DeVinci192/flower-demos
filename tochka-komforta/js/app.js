/* ==========================================================================
   Контроллер интерфейса сайта «Точка комфорта» (Ставрополь)
   ========================================================================== */

import {
  STUDIO_INFO,
  ZONES,
  PROGRAMS,
  CERTIFICATE_PRESETS,
  FAQ_ITEMS,
  buildUpcomingDays,
  formatPrice
} from './data.js';
import { getProgramPricing, composeCertificateMessage, buildContactLinks } from './booking.js';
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

/* --- Шапка и мобильное меню ---------------------------------------------- */

function initNavigation() {
  const header = document.getElementById('site-header');
  const toggleBtn = document.getElementById('menu-toggle');
  const panel = document.getElementById('mobile-nav-panel');

  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const setOpen = (open) => {
    panel.classList.toggle('is-open', open);
    panel.setAttribute('aria-hidden', String(!open));
    toggleBtn.setAttribute('aria-expanded', String(open));
    toggleBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.body.classList.toggle('is-locked', open);
  };

  toggleBtn.addEventListener('click', () => setOpen(!panel.classList.contains('is-open')));
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-menu]')) setOpen(false);
  });

  return { closeMenu: () => setOpen(false) };
}

/* --- Диалоги (Drawer и Modals) ------------------------------------------- */

function initDialogManager() {
  const backdrop = document.getElementById('overlay-backdrop');
  const dialogs = [
    document.getElementById('program-modal'),
    document.getElementById('booking-drawer'),
    document.getElementById('dikidi-modal')
  ];

  let active = null;
  let trigger = null;

  function closeAll() {
    if (!active) return;
    active.classList.remove('is-open');
    active.setAttribute('aria-hidden', 'true');
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    active = null;
    if (trigger && typeof trigger.focus === 'function') trigger.focus();
    trigger = null;
  }

  function openDialog(el, triggerEl) {
    if (active && active !== el) {
      active.classList.remove('is-open');
      active.setAttribute('aria-hidden', 'true');
    }
    trigger = triggerEl || document.activeElement;
    active = el;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');

    const closeBtn = el.querySelector('[data-close-dialog]');
    if (closeBtn) closeBtn.focus();
  }

  backdrop.addEventListener('click', closeAll);
  dialogs.forEach((d) => {
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-close-dialog]')) closeAll();
    });
  });

  const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function trapFocus(event) {
    if (!active || event.key !== 'Tab') return;
    const focusables = Array.from(active.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (el) => el.offsetParent !== null
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && active) closeAll();
    else trapFocus(e);
  });

  return { openDialog, closeAll };
}

/* --- Каталог программ с переключателем 1 сеанс / Курс −10% и зонами ------ */

function initProgramsCatalog({ onOpenDetails, onSelectBooking }) {
  const modeBtns = document.querySelectorAll('[data-price-mode]');
  const tabsEl = document.getElementById('zone-tabs');
  const listEl = document.getElementById('programs-list');
  const countEl = document.getElementById('programs-count');
  const moreWrap = document.getElementById('programs-more-wrap');
  const moreBtn = document.getElementById('programs-more-btn');

  const MOBILE_LIMIT = 5;
  const mobileQuery = window.matchMedia('(max-width: 768px)');
  const state = { zone: 'all', mode: 'single', expanded: false };

  function renderTabs() {
    tabsEl.innerHTML = ZONES.map((z) => {
      const active = z.id === state.zone;
      return `
        <button
          class="zone-btn${active ? ' is-active' : ''}"
          type="button"
          role="tab"
          aria-selected="${active}"
          data-zone="${z.id}"
        >${z.label}</button>
      `;
    }).join('');
  }

  function renderPrograms() {
    const items = PROGRAMS.filter((p) => state.zone === 'all' || p.zone === state.zone);
    const n = items.length;
    const noun = n === 1 ? 'программа' : n >= 2 && n <= 4 ? 'программы' : 'программ';
    const shouldCollapse = mobileQuery.matches && state.zone === 'all' && !state.expanded && n > MOBILE_LIMIT;
    const hiddenCount = shouldCollapse ? n - MOBILE_LIMIT : 0;

    countEl.textContent = shouldCollapse
      ? `Показано ${MOBILE_LIMIT} из ${n} ${noun}`
      : `Найдено: ${n} ${noun}`;

    listEl.innerHTML = items
      .map((item, idx) => {
        const { isCourse, price, savings } = getProgramPricing(item, state.mode);
        let subPriceHtml = '';

        if (state.mode === 'course' && item.coursePrice !== null) {
          subPriceHtml = `<span class="program-price-sub num">10 сессий, экономия ${formatPrice(savings)}</span>`;
        } else if (state.mode === 'course' && item.coursePrice === null) {
          subPriceHtml = `<span class="program-price-sub is-muted">Только разовый сеанс</span>`;
        } else if (item.coursePrice !== null) {
          subPriceHtml = `<span class="program-price-sub is-muted num">Курс 10 шт. — ${formatPrice(item.coursePrice)}</span>`;
        } else {
          subPriceHtml = `<span class="program-price-sub is-muted">Индивидуальная практика</span>`;
        }

        const effectiveMode = isCourse ? 'course' : 'single';
        const collapsedClass = shouldCollapse && idx >= MOBILE_LIMIT ? ' is-collapsed-item' : '';

        return `
          <article class="program-row${collapsedClass}">
            <div class="program-main">
              <div class="program-top-meta">
                <span class="program-zone-tag">${item.zoneLabel}</span>
                <span class="num">${item.durationLabel}</span>
              </div>
              <h3>${item.title}</h3>
              <p class="program-desc">${item.shortDesc}</p>
            </div>
            <div class="program-price-col">
              <span class="program-price-main num">${formatPrice(price)}</span>
              ${subPriceHtml}
            </div>
            <div class="program-actions">
              <button class="text-action-link" type="button" data-details="${item.id}">Подробнее</button>
              <button class="btn btn-secondary btn-compact" type="button" data-book="${item.id}" data-book-mode="${effectiveMode}">
                Записаться
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    if (moreWrap && moreBtn) {
      const showToggle = mobileQuery.matches && state.zone === 'all' && n > MOBILE_LIMIT;
      moreWrap.hidden = !showToggle;
      if (showToggle) {
        moreBtn.setAttribute('aria-expanded', String(state.expanded));
        const remNoun = hiddenCount === 1 ? 'программу' : hiddenCount >= 2 && hiddenCount <= 4 ? 'программы' : 'программ';
        moreBtn.textContent = state.expanded
          ? 'Свернуть до 5 программ'
          : `Показать ещё ${hiddenCount} ${remNoun}`;
      }
    }
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.priceMode;
      modeBtns.forEach((b) => {
        const active = b.dataset.priceMode === state.mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderPrograms();
    });
  });

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-zone]');
    if (!btn) return;
    state.zone = btn.dataset.zone;
    state.expanded = false;
    renderTabs();
    renderPrograms();
  });

  if (moreBtn) {
    moreBtn.addEventListener('click', () => {
      state.expanded = !state.expanded;
      renderPrograms();
    });
  }

  if (typeof mobileQuery.addEventListener === 'function') {
    mobileQuery.addEventListener('change', renderPrograms);
  }

  listEl.addEventListener('click', (e) => {
    const det = e.target.closest('[data-details]');
    if (det) {
      onOpenDetails(det.dataset.details, state.mode, det);
      return;
    }
    const book = e.target.closest('[data-book]');
    if (book) {
      onSelectBooking(book.dataset.book, book.dataset.bookMode, book);
    }
  });

  renderTabs();
  renderPrograms();
}

/* --- Интерактивная бонусная карта (−5% и −10%) --------------------------- */

function initLoyaltyCard() {
  const stampsEl = document.getElementById('loyalty-stamps');
  const statusEl = document.getElementById('loyalty-status');

  const steps = [
    { num: 1, label: '1' },
    { num: 2, label: '2' },
    { num: 3, label: '−5%', bonus: true },
    { num: 4, label: '4' },
    { num: 5, label: '5' },
    { num: 6, label: '−10%', bonus: true }
  ];

  let visitedCount = 3;

  function render() {
    stampsEl.innerHTML = steps
      .map((s) => {
        const stamped = s.num <= visitedCount;
        return `
          <button
            class="stamp-btn${stamped ? ' is-stamped' : ''}${s.bonus ? ' is-bonus' : ''}"
            type="button"
            data-visit-num="${s.num}"
            aria-pressed="${stamped}"
            aria-label="Визит ${s.num}${s.bonus ? `, скидка ${s.label}` : ''}"
          >${s.label}</button>
        `;
      })
      .join('');

    if (visitedCount >= 6) {
      statusEl.textContent = 'На 6-м визите открывается максимальная скидка −10% по карте постоянного гостя.';
    } else if (visitedCount >= 3) {
      statusEl.textContent = `Отмечено визитов: ${visitedCount}. Уже действует скидка −5%, до −10% осталось ${6 - visitedCount}.`;
    } else {
      statusEl.textContent = `Отмечено визитов: ${visitedCount}. До первой скидки −5% осталось ${3 - visitedCount}.`;
    }
  }

  stampsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-visit-num]');
    if (!btn) return;
    visitedCount = Number(btn.dataset.visitNum);
    render();
  });

  render();
}

/* --- Конструктор подарочного сертификата --------------------------------- */

function initCertificates() {
  const presetsEl = document.getElementById('cert-presets');
  const recipientInput = document.getElementById('cert-recipient');
  const previewEl = document.getElementById('cert-preview');
  const waLink = document.getElementById('cert-wa-link');
  const maxBtn = document.getElementById('cert-max-btn');
  const copyBtn = document.getElementById('cert-copy-btn');
  const statusEl = document.getElementById('cert-status');

  const state = { presetId: CERTIFICATE_PRESETS[1].id, recipientName: '' };
  const getPreset = () => CERTIFICATE_PRESETS.find((p) => p.id === state.presetId) || CERTIFICATE_PRESETS[0];

  function renderPresets() {
    presetsEl.innerHTML = CERTIFICATE_PRESETS.map((p) => {
      const selected = p.id === state.presetId;
      return `
        <button
          class="cert-preset-btn${selected ? ' is-selected' : ''}"
          type="button"
          data-preset="${p.id}"
          aria-pressed="${selected}"
        >
          <span class="cert-preset-title">${p.label}</span>
          <span class="cert-preset-meta num">${formatPrice(p.price)}</span>
        </button>
      `;
    }).join('');
  }

  function syncPreview() {
    const preset = getPreset();
    const forWhom = state.recipientName.trim() ? `Получатель: ${state.recipientName.trim()}` : 'Вручение в зелёном конверте или электронно';
    previewEl.innerHTML = `
      <strong>Подарочный сертификат «Точка комфорта»</strong>
      <span>${preset.label} — <span class="num">${formatPrice(preset.price)}</span></span>
      <span class="field-hint">${forWhom}</span>
    `;
    const msg = composeCertificateMessage({ preset, recipientName: state.recipientName });
    waLink.href = buildContactLinks(msg).whatsapp;
  }

  presetsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-preset]');
    if (!btn) return;
    state.presetId = btn.dataset.preset;
    renderPresets();
    syncPreview();
  });

  recipientInput.addEventListener('input', () => {
    state.recipientName = recipientInput.value;
    syncPreview();
  });

  maxBtn.addEventListener('click', async () => {
    const msg = composeCertificateMessage({ preset: getPreset(), recipientName: state.recipientName });
    const ok = await copyToClipboard(msg);
    window.open(STUDIO_INFO.maxUrl, '_blank', 'noopener,noreferrer');
    statusEl.className = 'inline-status is-ok';
    statusEl.textContent = ok
      ? `Текст заказа скопирован и открыт MAX — вставьте сообщение в чат с ${STUDIO_INFO.phoneDisplay}.`
      : `Открыт MAX — напишите на номер ${STUDIO_INFO.phoneDisplay}, чтобы оформить сертификат.`;
  });

  copyBtn.addEventListener('click', async () => {
    const msg = composeCertificateMessage({ preset: getPreset(), recipientName: state.recipientName });
    const ok = await copyToClipboard(msg);
    statusEl.className = `inline-status ${ok ? 'is-ok' : 'is-error'}`;
    statusEl.textContent = ok
      ? 'Текст заказа сертификата скопирован — отправьте его в Telegram.'
      : 'Не удалось скопировать текст. Используйте кнопку WhatsApp.';
  });

  renderPresets();
  syncPreview();
}

/* --- FAQ аккордеон и загрузка карты -------------------------------------- */

function initFaq() {
  const listEl = document.getElementById('faq-list');
  if (!listEl || listEl.children.length > 0) return;
  listEl.innerHTML = FAQ_ITEMS.map(
    (item, idx) => `
      <details class="faq-item"${idx === 0 ? ' open' : ''}>
        <summary>${item.q}</summary>
        <p class="faq-answer">${item.a}</p>
      </details>
    `
  ).join('');
}

function initMapLoader() {
  const btn = document.getElementById('load-yandex-map');
  const box = document.getElementById('map-visual');
  if (!btn || !box) return;

  btn.addEventListener('click', () => {
    const iframe = document.createElement('iframe');
    iframe.className = 'map-iframe';
    iframe.title = 'Точка комфорта на Яндекс Картах — Ставрополь, ул. Бруснева, 2В';
    iframe.src = 'https://yandex.ru/map-widget/v1/?ll=41.925923%2C45.064290&z=16&pt=41.925923%2C45.064290,pm2gnm';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    box.appendChild(iframe);
    btn.remove();
  });
}

function initScrollReveal() {
  const nodes = document.querySelectorAll('.reveal');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('is-visible'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
  );
  nodes.forEach((n) => io.observe(n));
}

/* --- Инициализация ------------------------------------------------------- */

function bootstrap() {
  const upcomingDays = buildUpcomingDays(new Date());
  const nav = initNavigation();
  const dialogs = initDialogManager();

  const programModal = document.getElementById('program-modal');
  const programModalTitle = document.getElementById('program-modal-title');
  const programModalBody = document.getElementById('program-modal-body');
  const bookingDrawer = document.getElementById('booking-drawer');
  const dikidiModal = document.getElementById('dikidi-modal');
  const dikidiModalBody = document.getElementById('dikidi-modal-body');

  function openDikidiModal(prefill = null, triggerEl = null) {
    const prefillHtml = prefill
      ? `
        <div class="booking-summary-box">
          <strong>Передаваемый выбор клиента:</strong>
          <span>${prefill.programTitle} — ${prefill.formatLabel}</span>
          <span>Желаемое окно: ${prefill.dayLabel}, ${prefill.slot}</span>
        </div>
      `
      : '';

    dikidiModalBody.innerHTML = `
      <p class="section-subtitle">
        Сейчас ссылка DIKIDI в карточке Яндекс Карт выдаёт ошибку, и клиенты не могут завершить запись.
        Менять сервис не нужно: мы восстановим рабочую ссылку DIKIDI и встроим виджет прямо поверх этого сайта,
        а резервные заявки будут дублироваться вам в Telegram.
      </p>
      ${prefillHtml}
      <div class="booking-submit-row">
        <a class="btn btn-primary" href="${STUDIO_INFO.phoneHref}">Позвонить ${STUDIO_INFO.phoneDisplay}</a>
        <button class="btn btn-secondary" type="button" data-close-dialog>Вернуться на сайт</button>
      </div>
    `;
    dialogs.openDialog(dikidiModal, triggerEl);
  }

  const inlineBooking = mountBookingWidget(document.getElementById('inline-booking-mount'), {
    prefix: 'inline',
    upcomingDays,
    onOpenDikidiModal: (prefill) => openDikidiModal(prefill),
    onCopyText: copyToClipboard
  });

  const drawerBooking = mountBookingWidget(document.getElementById('booking-drawer-mount'), {
    prefix: 'drawer',
    upcomingDays,
    onOpenDikidiModal: (prefill) => openDikidiModal(prefill),
    onCopyText: copyToClipboard
  });

  function openBooking(programId = null, mode = 'single', triggerEl = null) {
    nav.closeMenu();
    if (programId) {
      drawerBooking.setSelection(programId, mode);
      inlineBooking.setSelection(programId, mode);
    }
    dialogs.openDialog(bookingDrawer, triggerEl);
  }

  function openProgramDetails(programId, activeMode, triggerEl) {
    const item = PROGRAMS.find((p) => p.id === programId);
    if (!item) return;

    programModalTitle.textContent = item.title;
    const courseCell = item.coursePrice
      ? `
        <div class="modal-price-cell">
          <span>Курс ${item.courseSessions} сессий (−10%)</span>
          <strong class="num">${formatPrice(item.coursePrice)}</strong>
        </div>
      `
      : `
        <div class="modal-price-cell">
          <span>Формат</span>
          <strong>Разовый сеанс</strong>
        </div>
      `;

    programModalBody.innerHTML = `
      <img class="modal-photo" src="${item.image}" width="700" height="500" alt="${item.imageAlt}">
      <div class="program-top-meta">
        <span class="program-zone-tag">${item.zoneLabel}</span>
        <span class="num">${item.durationLabel}</span>
      </div>
      <p>${item.details}</p>
      <div class="modal-prices-box">
        <div class="modal-price-cell">
          <span>Разовый сеанс</span>
          <strong class="num">${formatPrice(item.singlePrice)}</strong>
        </div>
        ${courseCell}
      </div>
      <div class="booking-submit-row">
        <button class="btn btn-primary" type="button" data-modal-book="${item.id}" data-modal-mode="${activeMode}">
          Записаться на эту программу
        </button>
        <button class="btn btn-secondary" type="button" data-close-dialog>Закрыть</button>
      </div>
    `;

    dialogs.openDialog(programModal, triggerEl);
  }

  programModalBody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-modal-book]');
    if (!btn) return;
    openBooking(btn.dataset.modalBook, btn.dataset.modalMode, btn);
  });

  document.addEventListener('click', (e) => {
    const bookTrigger = e.target.closest('[data-open-booking]');
    if (bookTrigger) {
      openBooking(null, 'single', bookTrigger);
      return;
    }
    const dikidiTrigger = e.target.closest('[data-open-dikidi]');
    if (dikidiTrigger) {
      openDikidiModal(null, dikidiTrigger);
    }
  });

  initProgramsCatalog({
    onOpenDetails: openProgramDetails,
    onSelectBooking: openBooking
  });
  initLoyaltyCard();
  initCertificates();
  initFaq();
  initMapLoader();
  initScrollReveal();
}

bootstrap();
