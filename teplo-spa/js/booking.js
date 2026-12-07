/* ==========================================================================
   Чистая бизнес-логика записи, сертификатов и валидации (без DOM-зависимостей)
   ========================================================================== */

import { SALON_INFO, formatPrice } from './data.js';

/**
 * Проверяет имя и телефон перед созданием заявки.
 * Возвращает объект ошибок по полям (пустой объект = всё валидно).
 */
export function validateBookingInput({ clientName, clientPhone, procedureId, dayIso, slot, waitlist }) {
  const errors = {};
  const trimmedName = (clientName || '').trim();
  const digits = (clientPhone || '').replace(/\D/g, '');

  if (!procedureId) {
    errors.procedureId = 'Выберите процедуру из списка.';
  }
  if (!dayIso) {
    errors.dayIso = 'Выберите подходящий день.';
  }
  if (!slot && !waitlist) {
    errors.slot = 'Выберите свободное время или отметьте запись в лист ожидания.';
  }
  if (trimmedName.length < 2) {
    errors.clientName = 'Укажите имя (минимум 2 буквы), чтобы мастер знал, как к вам обратиться.';
  }
  if (digits.length < 10) {
    errors.clientPhone = 'Введите номер телефона из 10–11 цифр, например +7 962 000-00-00.';
  }

  return errors;
}

/**
 * Собирает читаемый текст заявки на процедуру для Telegram, WhatsApp или буфера обмена.
 */
export function composeBookingMessage({ procedure, dayLabel, slot, waitlist, clientName, clientPhone, comment }) {
  const lines = [
    `Здравствуйте! Хочу записаться в «${SALON_INFO.brand}» (${SALON_INFO.city}, демо-заявка).`,
    `Процедура: ${procedure.title} (${procedure.durationMin} мин, ${formatPrice(procedure.price)})`,
    waitlist
      ? `Дата: ${dayLabel} — в лист ожидания (если освободится окно)`
      : `Дата и время: ${dayLabel}, ${slot}`,
    `Имя: ${clientName.trim()}`,
    `Телефон: ${clientPhone.trim()}`
  ];

  const cleanComment = (comment || '').trim();
  if (cleanComment) {
    lines.push(`Пожелания: ${cleanComment}`);
  }

  return lines.join('\n');
}

/**
 * Собирает читаемый текст заказа подарочного сертификата.
 */
export function composeCertificateMessage({ option, format, recipientName, note }) {
  const formatText = format === 'paper'
    ? 'Бумажный сертификат в льняном конверте (забрать в салоне)'
    : 'Электронный сертификат (прислать в мессенджер)';

  const lines = [
    `Здравствуйте! Хочу оформить подарочный сертификат «${SALON_INFO.brand}» (${SALON_INFO.city}, демо).`,
    `Вариант: ${option.label} — ${formatPrice(option.price)}`,
    `Формат: ${formatText}`
  ];

  if (recipientName && recipientName.trim()) {
    lines.push(`Для кого: ${recipientName.trim()}`);
  }
  if (note && note.trim()) {
    lines.push(`Подпись на открытке: «${note.trim()}»`);
  }

  return lines.join('\n');
}

/**
 * Формирует реальные ссылки для мессенджеров с предзаполненным текстом.
 */
export function buildMessengerLinks(messageText) {
  const encoded = encodeURIComponent(messageText);
  return {
    telegram: `https://t.me/${SALON_INFO.telegramUsername}?text=${encoded}`,
    whatsapp: `https://wa.me/${SALON_INFO.whatsappPhone}?text=${encoded}`,
    vk: SALON_INFO.vkUrl
  };
}

/**
 * Форматирует телефон при вводе (мягко, не ломая Backspace).
 */
export function formatRuPhone(rawValue) {
  const digits = (rawValue || '').replace(/\D/g, '');
  if (!digits) return '';

  let normalized = digits;
  if (normalized.startsWith('8')) {
    normalized = `7${normalized.slice(1)}`;
  } else if (!normalized.startsWith('7')) {
    normalized = `7${normalized}`;
  }
  normalized = normalized.slice(0, 11);

  const p1 = normalized.slice(1, 4);
  const p2 = normalized.slice(4, 7);
  const p3 = normalized.slice(7, 9);
  const p4 = normalized.slice(9, 11);

  let out = '+7';
  if (p1) out += ` (${p1}`;
  if (p1.length === 3) out += ')';
  if (p2) out += ` ${p2}`;
  if (p3) out += `-${p3}`;
  if (p4) out += `-${p4}`;
  return out;
}
