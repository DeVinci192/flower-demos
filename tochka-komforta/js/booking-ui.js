/* ==========================================================================
   Переиспользуемый виджет записи «Точки комфорта» (страница + Drawer)
   Поддерживает выбор режима «1 сеанс / Курс −10%», состояния слотов и 152-ФЗ.
   ========================================================================== */

import { PROGRAMS, STUDIO_INFO, formatPrice } from './data.js';
import {
  getProgramPricing,
  validateBookingInput,
  composeBookingMessage,
  buildContactLinks,
  formatRuPhone
} from './booking.js';

function buildWidgetMarkup(prefix, upcomingDays) {
  const optionsHtml = PROGRAMS.map(
    (p) => `<option value="${p.id}">${p.title} (${p.durationLabel}) — ${formatPrice(p.singlePrice)}</option>`
  ).join('');

  const daysHtml = upcomingDays
    .map(
      (day, idx) =>
        `<button class="day-btn${idx === 0 ? ' is-selected' : ''}" type="button" data-day="${day.iso}" aria-pressed="${idx === 0}">${day.shortLabel}</button>`
    )
    .join('');

  return `
    <div class="field-group">
      <label class="field-label" for="${prefix}-prog">Программа</label>
      <select class="text-select" id="${prefix}-prog" name="programId">${optionsHtml}</select>
    </div>

    <div class="field-group">
      <span class="field-label">Формат посещения</span>
      <div class="segmented-row" role="group" aria-label="Формат посещения">
        <button class="choice-btn is-selected" type="button" data-mode="single" aria-pressed="true">
          Разовый сеанс
        </button>
        <button class="choice-btn" type="button" data-mode="course" aria-pressed="false">
          Курс 10 сессий (−10%)
        </button>
      </div>
      <span class="field-hint" data-mode-hint></span>
    </div>

    <div class="field-group">
      <span class="field-label">День визита (пример свободных окон)</span>
      <div class="days-row" role="group" aria-label="Выбор даты">${daysHtml}</div>
    </div>

    <div class="field-group">
      <span class="field-label">Ориентировочное время</span>
      <div class="slots-area" data-slots aria-live="polite"></div>
      <span class="field-error" data-error="slot" aria-live="polite"></span>
    </div>

    <div class="booking-fields-grid">
      <div class="field-group">
        <label class="field-label" for="${prefix}-name">Ваше имя</label>
        <input class="text-input" id="${prefix}-name" name="clientName" type="text" placeholder="Анна" autocomplete="given-name">
        <span class="field-error" data-error="clientName" aria-live="polite"></span>
      </div>
      <div class="field-group">
        <label class="field-label" for="${prefix}-phone">Телефон</label>
        <input class="text-input" id="${prefix}-phone" name="clientPhone" type="tel" inputmode="tel" placeholder="+7 (928) 000-00-00" autocomplete="tel">
        <span class="field-error" data-error="clientPhone" aria-live="polite"></span>
      </div>
    </div>

    <div class="field-group">
      <label class="field-label" for="${prefix}-comment">Что беспокоит сейчас (необязательно)</label>
      <input class="text-input" id="${prefix}-comment" name="comment" type="text" placeholder="Например: зажата шея справа, устают руки после работы">
    </div>

    <div class="field-group">
      <label class="consent-label">
        <input type="checkbox" data-consent checked>
        <span>Соглашаюсь на обработку персональных данных для связи по записи (152-ФЗ)</span>
      </label>
      <span class="field-error" data-error="consent" aria-live="polite"></span>
    </div>

    <div class="booking-summary-box" data-summary></div>

    <div class="booking-submit-row">
      <button class="btn btn-primary" type="button" data-action="max">Записаться через MAX</button>
      <button class="btn btn-secondary" type="button" data-action="whatsapp">Отправить в WhatsApp</button>
      <button class="btn btn-secondary" type="button" data-action="copy">Скопировать для Telegram</button>
      <button class="btn btn-secondary" type="button" data-action="dikidi">Онлайн-окно DIKIDI</button>
      <a class="btn btn-ghost" href="${STUDIO_INFO.phoneHref}">Позвонить ${STUDIO_INFO.phoneDisplay}</a>
    </div>

    <p class="inline-status" data-status role="status" aria-live="polite"></p>
    <p class="booking-note">
      Кнопка сразу собирает готовый текст заявки для MAX, WhatsApp или Telegram.
      На рабочем сайте подключим прямую ссылку на профиль MAX, уведомления в Telegram и виджет DIKIDI.
    </p>
  `;
}

function renderSlotsMarkup(slotsEl, day, selectedSlot, waitlist) {
  if (day.slots.length === 0) {
    slotsEl.innerHTML = `
      <div class="slots-empty-box">
        <span>На ${day.label.toLowerCase()} свободных окон нет. Выберите соседний день или отметьте лист ожидания — мастер напишет, если освободится время.</span>
        <label class="consent-label">
          <input type="checkbox" data-waitlist ${waitlist ? 'checked' : ''}>
          <span>Записать меня в лист ожидания на этот день</span>
        </label>
      </div>
    `;
    return;
  }

  slotsEl.innerHTML = day.slots
    .map((slot) => {
      const active = slot === selectedSlot;
      return `<button class="slot-btn${active ? ' is-selected' : ''}" type="button" data-slot="${slot}" aria-pressed="${active}">${slot}</button>`;
    })
    .join('');
}

export function mountBookingWidget(container, { prefix, upcomingDays, onOpenDikidiModal, onCopyText }) {
  container.innerHTML = buildWidgetMarkup(prefix, upcomingDays);

  const state = {
    programId: PROGRAMS[0].id,
    mode: 'single',
    dayIso: upcomingDays[0].iso,
    slot: upcomingDays[0].slots[0] || '',
    waitlist: false,
    clientName: '',
    clientPhone: '',
    comment: '',
    consentAccepted: true
  };

  let slotTimer = null;

  const progSelect = container.querySelector(`#${prefix}-prog`);
  const nameInput = container.querySelector(`#${prefix}-name`);
  const phoneInput = container.querySelector(`#${prefix}-phone`);
  const commentInput = container.querySelector(`#${prefix}-comment`);
  const consentInput = container.querySelector('[data-consent]');
  const modeBtns = container.querySelectorAll('[data-mode]');
  const modeHintEl = container.querySelector('[data-mode-hint]');
  const slotsEl = container.querySelector('[data-slots]');
  const summaryEl = container.querySelector('[data-summary]');
  const statusEl = container.querySelector('[data-status]');

  const getProgram = () => PROGRAMS.find((p) => p.id === state.programId) || PROGRAMS[0];
  const getDay = () => upcomingDays.find((d) => d.iso === state.dayIso) || upcomingDays[0];

  function showStatus(kind, text) {
    statusEl.className = `inline-status ${kind === 'ok' ? 'is-ok' : 'is-error'}`;
    statusEl.textContent = text;
  }

  function clearStatus() {
    statusEl.className = 'inline-status';
    statusEl.textContent = '';
  }

  function renderErrors(errors) {
    ['slot', 'clientName', 'clientPhone', 'consent'].forEach((key) => {
      const el = container.querySelector(`[data-error="${key}"]`);
      if (el) el.textContent = errors[key] || '';
    });
    nameInput.classList.toggle('is-invalid', Boolean(errors.clientName));
    phoneInput.classList.toggle('is-invalid', Boolean(errors.clientPhone));
  }

  function syncModeButtons() {
    const program = getProgram();
    const hasCourse = program.coursePrice !== null;
    if (!hasCourse && state.mode === 'course') {
      state.mode = 'single';
    }

    modeBtns.forEach((btn) => {
      const isCourseBtn = btn.dataset.mode === 'course';
      btn.disabled = isCourseBtn && !hasCourse;
      const selected = btn.dataset.mode === state.mode;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });

    modeHintEl.textContent = hasCourse
      ? ''
      : 'Для этой практики предусмотрен только разовый формат без абонемента на 10 встреч.';
  }

  function renderSummary() {
    const program = getProgram();
    const day = getDay();
    const { isCourse, price, savings } = getProgramPricing(program, state.mode);
    const timeText = state.waitlist ? 'лист ожидания' : state.slot || 'время не выбрано';

    summaryEl.innerHTML = `
      <span>Программа: <strong>${program.title}</strong> (${program.durationLabel})</span>
      <span>Дата: ${day.label}, ${timeText}</span>
      <span class="booking-summary-price num">
        ${isCourse ? `Курс 10 сессий: ${formatPrice(price)} (выгода ${formatPrice(savings)})` : `Разовый сеанс: ${formatPrice(price)}`}
      </span>
    `;
  }

  function loadSlots(day, delayed) {
    clearTimeout(slotTimer);
    if (!delayed) {
      renderSlotsMarkup(slotsEl, day, state.slot, state.waitlist);
      renderSummary();
      return;
    }
    slotsEl.innerHTML = '<span class="slots-loading">Проверяем свободные окна...</span>';
    slotTimer = setTimeout(() => {
      renderSlotsMarkup(slotsEl, day, state.slot, state.waitlist);
      renderSummary();
    }, 220);
  }

  function selectDay(dayIso, delayed = true) {
    state.dayIso = dayIso;
    const day = getDay();
    state.slot = day.slots[0] || '';
    state.waitlist = false;

    container.querySelectorAll('[data-day]').forEach((btn) => {
      const active = btn.dataset.day === dayIso;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    renderErrors({});
    clearStatus();
    loadSlots(day, delayed);
  }

  async function handleAction(action) {
    clearStatus();
    const errors = validateBookingInput(state);
    renderErrors(errors);

    if (Object.keys(errors).length > 0) {
      if (errors.clientName) nameInput.focus();
      else if (errors.clientPhone) phoneInput.focus();
      else if (errors.consent) consentInput.focus();
      showStatus('error', 'Проверьте отмеченные поля, чтобы сформировать заявку.');
      return;
    }

    const program = getProgram();
    const day = getDay();
    const { isCourse, price } = getProgramPricing(program, state.mode);
    const message = composeBookingMessage({
      program,
      mode: state.mode,
      dayLabel: day.label,
      slot: state.slot,
      waitlist: state.waitlist,
      clientName: state.clientName,
      clientPhone: state.clientPhone,
      comment: state.comment
    });

    if (action === 'dikidi') {
      onOpenDikidiModal({
        programTitle: program.title,
        formatLabel: isCourse ? `Курс 10 сессий (${formatPrice(price)})` : `Разовый сеанс (${formatPrice(price)})`,
        dayLabel: day.label,
        slot: state.waitlist ? 'Лист ожидания' : state.slot
      });
      return;
    }

    if (action === 'max') {
      const ok = await onCopyText(message);
      window.open(STUDIO_INFO.maxUrl, '_blank', 'noopener,noreferrer');
      showStatus(
        'ok',
        ok
          ? `Текст заявки скопирован и открыт MAX. Найдите контакт ${STUDIO_INFO.phoneDisplay} и вставьте сообщение (на рабочем сайте подключим прямую ссылку профиля MAX).`
          : `Открыт MAX — напишите на номер ${STUDIO_INFO.phoneDisplay} с выбранной программой и временем.`
      );
      return;
    }

    if (action === 'copy') {
      const ok = await onCopyText(message);
      showStatus(
        ok ? 'ok' : 'error',
        ok
          ? 'Готовый текст заявки скопирован — вставьте его в Telegram или любой мессенджер.'
          : 'Не удалось скопировать автоматически. Воспользуйтесь кнопкой WhatsApp или звонком.'
      );
      return;
    }

    const links = buildContactLinks(message);
    window.open(links.whatsapp, '_blank', 'noopener,noreferrer');
    showStatus('ok', 'Заявка сформирована и открыта в WhatsApp в новой вкладке.');
  }

  progSelect.addEventListener('change', () => {
    state.programId = progSelect.value;
    syncModeButtons();
    renderSummary();
  });

  nameInput.addEventListener('input', () => {
    state.clientName = nameInput.value;
    if (state.clientName.trim().length >= 2) {
      nameInput.classList.remove('is-invalid');
      const err = container.querySelector('[data-error="clientName"]');
      if (err) err.textContent = '';
    }
  });

  phoneInput.addEventListener('input', () => {
    const formatted = formatRuPhone(phoneInput.value);
    phoneInput.value = formatted;
    state.clientPhone = formatted;
    if (formatted.replace(/\D/g, '').length >= 10) {
      phoneInput.classList.remove('is-invalid');
      const err = container.querySelector('[data-error="clientPhone"]');
      if (err) err.textContent = '';
    }
  });

  commentInput.addEventListener('input', () => {
    state.comment = commentInput.value;
  });

  consentInput.addEventListener('change', () => {
    state.consentAccepted = consentInput.checked;
    if (state.consentAccepted) {
      const err = container.querySelector('[data-error="consent"]');
      if (err) err.textContent = '';
    }
  });

  container.addEventListener('click', (event) => {
    const modeBtn = event.target.closest('[data-mode]');
    if (modeBtn && !modeBtn.disabled) {
      state.mode = modeBtn.dataset.mode;
      syncModeButtons();
      renderSummary();
      return;
    }

    const dayBtn = event.target.closest('[data-day]');
    if (dayBtn) {
      selectDay(dayBtn.dataset.day, true);
      return;
    }

    const slotBtn = event.target.closest('[data-slot]');
    if (slotBtn) {
      state.slot = slotBtn.dataset.slot;
      state.waitlist = false;
      slotsEl.querySelectorAll('[data-slot]').forEach((b) => {
        const active = b.dataset.slot === state.slot;
        b.classList.toggle('is-selected', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderErrors({});
      renderSummary();
      return;
    }

    const actionBtn = event.target.closest('[data-action]');
    if (actionBtn) {
      handleAction(actionBtn.dataset.action);
    }
  });

  container.addEventListener('change', (event) => {
    if (event.target.matches('[data-waitlist]')) {
      state.waitlist = event.target.checked;
      renderErrors({});
      renderSummary();
    }
  });

  syncModeButtons();
  loadSlots(upcomingDays[0], false);

  return {
    setSelection(programId, mode = 'single') {
      if (programId && PROGRAMS.some((p) => p.id === programId)) {
        state.programId = programId;
        progSelect.value = programId;
      }
      state.mode = mode === 'course' ? 'course' : 'single';
      syncModeButtons();
      renderSummary();
    }
  };
}
