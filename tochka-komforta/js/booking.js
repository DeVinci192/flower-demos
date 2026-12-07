/* ==========================================================================
   Чистая логика записи, валидации (включая 152-ФЗ) и сборки заявок
   ========================================================================== */

import { STUDIO_INFO, formatPrice } from './data.js';

export function getProgramPricing(program, mode) {
  const isCourse = mode === 'course' && program.coursePrice !== null;
  const price = isCourse ? program.coursePrice : program.singlePrice;
  const savings = isCourse ? program.singlePrice * program.courseSessions - program.coursePrice : 0;
  return { isCourse, price, savings };
}

export function validateBookingInput({
  programId,
  dayIso,
  slot,
  waitlist,
  clientName,
  clientPhone,
  consentAccepted
}) {
  const errors = {};
  const trimmedName = (clientName || '').trim();
  const digits = (clientPhone || '').replace(/\D/g, '');

  if (!programId) {
    errors.programId = 'Выберите программу из списка.';
  }
  if (!dayIso) {
    errors.dayIso = 'Выберите удобный день.';
  }
  if (!slot && !waitlist) {
    errors.slot = 'Выберите свободное время или отметьте лист ожидания.';
  }
  if (trimmedName.length < 2) {
    errors.clientName = 'Укажите ваше имя (от 2 букв).';
  }
  if (digits.length < 10) {
    errors.clientPhone = 'Введите номер телефона из 10–11 цифр, например +7 (928) 000-00-00.';
  }
  if (!consentAccepted) {
    errors.consent = 'Подтвердите согласие на обработку данных (152-ФЗ), чтобы сформировать заявку.';
  }

  return errors;
}

export function composeBookingMessage({
  program,
  mode,
  dayLabel,
  slot,
  waitlist,
  clientName,
  clientPhone,
  comment
}) {
  const { isCourse, price } = getProgramPricing(program, mode);
  const formatText = isCourse
    ? `Курс ${program.courseSessions} сессий (−10%), ${formatPrice(price)}`
    : `Разовый сеанс (${program.durationLabel}), ${formatPrice(price)}`;

  const lines = [
    `Здравствуйте, Татьяна! Хочу записаться в «${STUDIO_INFO.brand}» (${STUDIO_INFO.addressShort}).`,
    `Программа: ${program.title}`,
    `Формат: ${formatText}`,
    waitlist
      ? `Дата: ${dayLabel} — в лист ожидания`
      : `Желаемое время: ${dayLabel}, ${slot}`,
    `Имя: ${clientName.trim()}`,
    `Телефон: ${clientPhone.trim()}`
  ];

  const cleanComment = (comment || '').trim();
  if (cleanComment) {
    lines.push(`Запрос / зона дискомфорта: ${cleanComment}`);
  }

  return lines.join('\n');
}

export function composeCertificateMessage({ preset, recipientName }) {
  const lines = [
    `Здравствуйте, Татьяна! Хочу оформить подарочный сертификат в зелёном конверте «${STUDIO_INFO.brand}».`,
    `Программа: ${preset.label} — ${formatPrice(preset.price)}`
  ];
  if (recipientName && recipientName.trim()) {
    lines.push(`Для кого: ${recipientName.trim()}`);
  }
  return lines.join('\n');
}

export function buildContactLinks(messageText) {
  const encoded = encodeURIComponent(messageText);
  return {
    whatsapp: `https://wa.me/${STUDIO_INFO.whatsappPhone}?text=${encoded}`,
    telegramShare: `https://t.me/share/url?url=${encodeURIComponent(STUDIO_INFO.yandexOrgUrl)}&text=${encoded}`
  };
}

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
