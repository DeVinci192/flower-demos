/* ==========================================================================
   Переиспользуемый компонент записи (работает в секции на странице и в Drawer)
   Реальные состояния: загрузка слотов, пустое состояние, валидация, переход.
   ========================================================================== */

import { PROCEDURES, formatPrice } from './data.js';
import {
  validateBookingInput,
  composeBookingMessage,
  buildMessengerLinks,
  formatRuPhone
} from './booking.js';

function createFieldMarkup(prefix, upcomingDays) {
  const optionsHtml = PROCEDURES.map(
    (p) => `<option value="${p.id}">${p.title} — ${p.durationMin} мин, ${formatPrice(p.price)}</option>`
  ).join('');

  const daysHtml = upcomingDays
    .map(
      (day, idx) =>
        `<button class="day-btn${idx === 0 ? ' is-selected' : ''}" type="button" data-day="${day.iso}" aria-pressed="${idx === 0}">${day.shortLabel}</button>`
    )
    .join('');

  return `
    <div class="field-group">
      <label class="field-label" for="${prefix}-proc">Процедура</label>
      <select class="text-select" id="${prefix}-proc" name="procedureId">${optionsHtml}</select>
    </div>

    <div class="field-group">
      <span class="field-label">День визита (демо-расписание)</span>
      <div class="days-row" role="group" aria-label="Выбор даты">${daysHtml}</div>
    </div>

    <div class="field-group">
      <span class="field-label">Свободные окна</span>
      <div class="slots-area" data-slots aria-live="polite"></div>
      <span class="field-error" data-error="slot" aria-live="polite"></span>
    </div>

    <div class="booking-fields-grid">
      <div class="field-group">
        <label class="field-label" for="${prefix}-name">Ваше имя</label>
        <input class="text-input" id="${prefix}-name" name="clientName" type="text" placeholder="Елена" autocomplete="given-name">
        <span class="field-error" data-error="clientName" aria-live="polite"></span>
      </div>
      <div class="field-group">
        <label class="field-label" for="${prefix}-phone">Телефон</label>
        <input class="text-input" id="${prefix}-phone" name="clientPhone" type="tel" inputmode="tel" placeholder="+7 (962) 000-00-00" autocomplete="tel">
        <span class="field-error" data-error="clientPhone" aria-live="polite"></span>
      </div>
    </div>

    <div class="field-group">
      <label class="field-label" for="${prefix}-comment">Пожелания мастеру (необязательно)</label>
      <input class="text-input" id="${prefix}-comment" name="comment" type="text" placeholder="Например: проработать плечи мягче, масло без запаха">
    </div>

    <div class="booking-summary-box" data-summary></div>

    <div class="booking-submit-row">
      <button class="btn btn-primary" type="button" data-action="telegram">Отправить в Telegram</button>
      <button class="btn btn-secondary" type="button" data-action="whatsapp">Отправить в WhatsApp</button>
      <button class="btn btn-secondary" type="button" data-action="yclients">Запись в YCLIENTS</button>
      <button class="btn btn-ghost" type="button" data-action="copy">Скопировать заявку</button>
    </div>

    <p class="inline-status" data-status role="status" aria-live="polite"></p>
    <p class="booking-note">
      Кнопки открывают выбранный мессенджер с готовым текстом заявки или показывают демо-окно YCLIENTS.
      Данные никуда не передаются без вашего подтверждения.
    </p>
  `;
}

function renderSlotsContent(slotsEl, day, selectedSlot, waitlist) {
  if (day.slots.length === 0) {
    slotsEl.innerHTML = `
      <div class="slots-empty-box">
        <span>На ${day.label.toLowerCase()} свободных окон уже нет. Выберите соседний день или отметьте лист ожидания — напишем, если место освободится.</span>
        <label class="waitlist-label">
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

export function mountBookingWidget(container, { prefix, upcomingDays, onOpenOnlineWidget, onCopyText }) {
  container.innerHTML = createFieldMarkup(prefix, upcomingDays);

  const state = {
    procedureId: PROCEDURES[0].id,
    dayIso: upcomingDays[0].iso,
    slot: upcomingDays[0].slots[0] || '',
    waitlist: false,
    clientName: '',
    clientPhone: '',
    comment: ''
  };

  let slotTimer = null;

  const procSelect = container.querySelector(`#${prefix}-proc`);
  const nameInput = container.querySelector(`#${prefix}-name`);
  const phoneInput = container.querySelector(`#${prefix}-phone`);
  const commentInput = container.querySelector(`#${prefix}-comment`);
  const slotsEl = container.querySelector('[data-slots]');
  const summaryEl = container.querySelector('[data-summary]');
  const statusEl = container.querySelector('[data-status]');

  const getCurrentProcedure = () =>
    PROCEDURES.find((p) => p.id === state.procedureId) || PROCEDURES[0];

  const getCurrentDay = () =>
    upcomingDays.find((d) => d.iso === state.dayIso) || upcomingDays[0];

  function showStatus(kind, text) {
    statusEl.className = `inline-status ${kind === 'ok' ? 'is-ok' : 'is-error'}`;
    statusEl.textContent = text;
  }

  function clearStatus() {
    statusEl.className = 'inline-status';
    statusEl.textContent = '';
  }

  function renderErrors(errors) {
    ['slot', 'clientName', 'clientPhone'].forEach((field) => {
      const errEl = container.querySelector(`[data-error="${field}"]`);
      if (errEl) errEl.textContent = errors[field] || '';
    });
    nameInput.classList.toggle('is-invalid', Boolean(errors.clientName));
    phoneInput.classList.toggle('is-invalid', Boolean(errors.clientPhone));
  }

  function renderSummary() {
    const proc = getCurrentProcedure();
    const day = getCurrentDay();
    const timeLabel = state.waitlist
      ? 'лист ожидания'
      : state.slot || 'время не выбрано';

    summaryEl.innerHTML = `
      <span>Выбрано: <strong>${proc.title}</strong> (${proc.durationMin} мин)</span>
      <span>Дата: ${day.label}, ${timeLabel}</span>
      <span class="booking-summary-price">Стоимость (демо): ${formatPrice(proc.price)}</span>
    `;
  }

  function loadDaySlots(day, withDelay) {
    clearTimeout(slotTimer);
    if (!withDelay) {
      renderSlotsContent(slotsEl, day, state.slot, state.waitlist);
      renderSummary();
      return;
    }

    slotsEl.innerHTML = '<span class="slots-loading">Проверяем свободные окна...</span>';
    slotTimer = setTimeout(() => {
      renderSlotsContent(slotsEl, day, state.slot, state.waitlist);
      renderSummary();
    }, 240);
  }

  function selectDay(dayIso, withDelay = true) {
    state.dayIso = dayIso;
    const day = getCurrentDay();
    state.slot = day.slots[0] || '';
    state.waitlist = false;

    container.querySelectorAll('[data-day]').forEach((btn) => {
      const active = btn.dataset.day === dayIso;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    renderErrors({});
    clearStatus();
    loadDaySlots(day, withDelay);
  }

  async function handleAction(action) {
    clearStatus();
    const errors = validateBookingInput(state);
    renderErrors(errors);

    if (Object.keys(errors).length > 0) {
      const firstInvalid = errors.clientName ? nameInput : errors.clientPhone ? phoneInput : null;
      if (firstInvalid) firstInvalid.focus();
      showStatus('error', 'Заполните отмеченные поля, чтобы собрать корректную заявку.');
      return;
    }

    const proc = getCurrentProcedure();
    const day = getCurrentDay();
    const message = composeBookingMessage({
      procedure: proc,
      dayLabel: day.label,
      slot: state.slot,
      waitlist: state.waitlist,
      clientName: state.clientName,
      clientPhone: state.clientPhone,
      comment: state.comment
    });

    if (action === 'yclients') {
      onOpenOnlineWidget('YCLIENTS', {
        procedureTitle: proc.title,
        durationMin: proc.durationMin,
        price: proc.price,
        dayLabel: day.label,
        slot: state.waitlist ? 'Лист ожидания' : state.slot
      });
      return;
    }

    if (action === 'copy') {
      const copied = await onCopyText(message);
      showStatus(
        copied ? 'ok' : 'error',
        copied
          ? 'Текст заявки скопирован — можно вставить в любой мессенджер.'
          : 'Не удалось получить доступ к буферу обмена. Скопируйте данные вручную.'
      );
      return;
    }

    const links = buildMessengerLinks(message);
    const targetUrl = action === 'whatsapp' ? links.whatsapp : links.telegram;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    showStatus(
      'ok',
      `Заявка собрана и открыта в ${action === 'whatsapp' ? 'WhatsApp' : 'Telegram'} в новой вкладке.`
    );
  }

  procSelect.addEventListener('change', () => {
    state.procedureId = procSelect.value;
    renderSummary();
  });

  nameInput.addEventListener('input', () => {
    state.clientName = nameInput.value;
    if (state.clientName.trim().length >= 2) {
      nameInput.classList.remove('is-invalid');
      const errEl = container.querySelector('[data-error="clientName"]');
      if (errEl) errEl.textContent = '';
    }
  });

  phoneInput.addEventListener('input', () => {
    const formatted = formatRuPhone(phoneInput.value);
    phoneInput.value = formatted;
    state.clientPhone = formatted;
    if (formatted.replace(/\D/g, '').length >= 10) {
      phoneInput.classList.remove('is-invalid');
      const errEl = container.querySelector('[data-error="clientPhone"]');
      if (errEl) errEl.textContent = '';
    }
  });

  commentInput.addEventListener('input', () => {
    state.comment = commentInput.value;
  });

  container.addEventListener('click', (event) => {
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

  // Первичная отрисовка без задержки
  loadDaySlots(upcomingDays[0], false);

  return {
    setProcedure(procedureId) {
      if (!PROCEDURES.some((p) => p.id === procedureId)) return;
      state.procedureId = procedureId;
      procSelect.value = procedureId;
      renderSummary();
    },
    focusFirstField() {
      procSelect.focus();
    }
  };
}
