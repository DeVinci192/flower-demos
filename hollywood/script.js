(() => {
  'use strict';

  const SERVICE_LABELS = {
    all: 'услуг',
    one: 'услуга',
    few: 'услуги',
  };

  function pluralizeServices(count) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return SERVICE_LABELS.one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return SERVICE_LABELS.few;
    return SERVICE_LABELS.all;
  }

  function formatPhoneDigits(raw) {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    const normalized = digits.startsWith('8') ? '7' + digits.slice(1) : digits.startsWith('7') ? digits : '7' + digits;
    const parts = normalized.slice(0, 11);
    let formatted = '+7';
    if (parts.length > 1) formatted += ' (' + parts.slice(1, 4);
    if (parts.length >= 4) formatted += ') ' + parts.slice(4, 7);
    if (parts.length >= 7) formatted += '-' + parts.slice(7, 9);
    if (parts.length >= 9) formatted += '-' + parts.slice(9, 11);
    return formatted;
  }

  function validateBookingData(data) {
    const errors = {};
    if (data.name.length < 2) {
      errors.name = 'Укажите ваше имя (минимум 2 символа).';
    }
    const phoneDigits = data.phone.replace(/\D/g, '');
    if (phoneDigits.length < 11) {
      errors.phone = 'Введите корректный номер телефона из 11 цифр.';
    }
    if (!data.consent) {
      errors.consent = 'Подтвердите согласие на обработку персональных данных (152-ФЗ).';
    }
    return errors;
  }

  function buildMaxMessage(data) {
    const lines = [
      'Здравствуйте! Хочу записаться в стоматологию «Hollywood» (ул. Тухачевского, 26/3).',
      `Имя: ${data.name}`,
      `Телефон: ${data.phone}`,
      `Услуга: ${data.service}`,
      `Удобный способ связи: ${data.channel}`,
    ];
    if (data.comment) {
      lines.push(`Комментарий: ${data.comment}`);
    }
    return lines.join('\n');
  }

  function buildCrmPayload(data) {
    return {
      source: 'hollywood-stavropol-site',
      clinic: 'Hollywood',
      address: 'Ставрополь, ул. Тухачевского, 26/3',
      preferredChannel: data.channel,
      lead: {
        name: data.name,
        phone: data.phone,
        service: data.service,
        comment: data.comment || null,
      },
      consent152FZ: true,
      createdAt: new Date().toISOString(),
    };
  }

  function initHeaderScroll() {
    const header = document.querySelector('.site-header');
    const thumbBar = document.getElementById('mobile-thumb-bar');
    const bookingEl = document.getElementById('booking');
    if (!header && !thumbBar) return;

    const onScroll = () => {
      const y = window.scrollY;
      if (header) header.classList.toggle('is-scrolled', y > 12);
      if (thumbBar) {
        const bookingRect = bookingEl ? bookingEl.getBoundingClientRect() : null;
        const nearBooking = bookingRect ? bookingRect.top < window.innerHeight * 0.7 : false;
        thumbBar.classList.toggle('is-visible', y > 420 && !nearBooking);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initMobileMenu() {
    const toggle = document.querySelector('.menu-toggle');
    const drawer = document.getElementById('mobile-nav');
    if (!toggle || !drawer) return;

    const setOpen = (isOpen) => {
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
      drawer.hidden = !isOpen;
    };

    toggle.addEventListener('click', () => {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !drawer.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  function initPriceFilterAndSelection() {
    const tabs = Array.from(document.querySelectorAll('.filter-tab'));
    const rows = Array.from(document.querySelectorAll('.price-row'));
    const counter = document.getElementById('price-counter');
    const moreWrap = document.getElementById('price-more-wrap');
    const toggleBtn = document.getElementById('price-toggle-btn');
    const serviceSelect = document.getElementById('patient-service');
    const bookingSection = document.getElementById('booking');
    if (!tabs.length || !rows.length) return;

    let activeCategory = 'all';
    let isExpandedAll = false;

    const renderRows = () => {
      let visibleCount = 0;
      let matchingCount = 0;
      rows.forEach((row) => {
        const matchesCat = activeCategory === 'all' || row.dataset.category === activeCategory;
        if (matchesCat) matchingCount += 1;
        const showRow = matchesCat && (activeCategory !== 'all' || isExpandedAll || row.dataset.core === 'true');
        row.hidden = !showRow;
        if (showRow) visibleCount += 1;
      });

      if (counter) {
        counter.textContent =
          activeCategory === 'all' && !isExpandedAll
            ? `Основные ${visibleCount} из ${matchingCount} услуг`
            : `Показано ${visibleCount} ${pluralizeServices(visibleCount)}`;
      }
      if (moreWrap && toggleBtn) {
        moreWrap.hidden = activeCategory !== 'all';
        toggleBtn.setAttribute('aria-expanded', String(isExpandedAll));
        toggleBtn.textContent = isExpandedAll ? 'Свернуть до основных (6)' : `Показать все ${matchingCount} услуг`;
      }
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeCategory = tab.dataset.category || 'all';
        tabs.forEach((btn) => {
          const active = btn === tab;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', String(active));
        });
        renderRows();
      });
    });

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        isExpandedAll = !isExpandedAll;
        renderRows();
      });
    }

    renderRows();

    document.querySelectorAll('[data-jump-category]').forEach((pillar) => {
      pillar.addEventListener('click', () => {
        const targetCat = pillar.dataset.jumpCategory || 'all';
        const matchingTab = tabs.find((t) => t.dataset.category === targetCat);
        if (matchingTab) matchingTab.click();
        const pricesSection = document.getElementById('prices');
        if (pricesSection) {
          pricesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    rows.forEach((row) => {
      const btn = row.querySelector('.price-select');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const selectedService = row.dataset.service || '';
        rows.forEach((item) => {
          const isCurrent = item === row;
          item.classList.toggle('is-selected', isCurrent);
          const itemBtn = item.querySelector('.price-select');
          if (itemBtn) itemBtn.textContent = isCurrent ? 'Выбрано' : 'Выбрать';
        });
        if (serviceSelect && selectedService) {
          serviceSelect.value = selectedService;
        }
        if (bookingSection) {
          bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  function clearFieldErrors(fields) {
    Object.values(fields).forEach(({ input, errorEl }) => {
      if (input) input.classList.remove('is-invalid');
      if (errorEl) errorEl.textContent = '';
    });
  }

  function showFieldErrors(fields, errors) {
    Object.entries(errors).forEach(([key, message]) => {
      const field = fields[key];
      if (!field) return;
      if (field.input) field.input.classList.add('is-invalid');
      if (field.errorEl) field.errorEl.textContent = message;
    });
  }

  function initBookingForm() {
    const form = document.getElementById('booking-form');
    if (!form) return;

    const nameInput = document.getElementById('patient-name');
    const phoneInput = document.getElementById('patient-phone');
    const serviceInput = document.getElementById('patient-service');
    const commentInput = document.getElementById('patient-comment');
    const consentInput = document.getElementById('patient-consent');
    const resultBox = document.getElementById('form-result');
    const resultSummary = document.getElementById('form-result-summary');
    const crmJsonEl = document.getElementById('crm-json');
    const copyBtn = document.getElementById('copy-max-btn');
    const resetBtn = document.getElementById('form-reset-btn');

    const fields = {
      name: { input: nameInput, errorEl: document.getElementById('error-name') },
      phone: { input: phoneInput, errorEl: document.getElementById('error-phone') },
      consent: { input: consentInput, errorEl: document.getElementById('error-consent') },
    };

    let lastMaxText = '';

    phoneInput.addEventListener('input', () => {
      phoneInput.value = formatPhoneDigits(phoneInput.value);
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      clearFieldErrors(fields);

      const channelChecked = form.querySelector('input[name="channel"]:checked');
      const data = {
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        service: serviceInput.value,
        comment: commentInput.value.trim(),
        channel: channelChecked ? channelChecked.value : 'MAX',
        consent: consentInput.checked,
      };

      const errors = validateBookingData(data);
      if (Object.keys(errors).length > 0) {
        showFieldErrors(fields, errors);
        const firstErrorKey = Object.keys(errors)[0];
        if (fields[firstErrorKey] && fields[firstErrorKey].input) {
          fields[firstErrorKey].input.focus();
        }
        return;
      }

      lastMaxText = buildMaxMessage(data);
      resultSummary.textContent = lastMaxText;
      crmJsonEl.textContent = JSON.stringify(buildCrmPayload(data), null, 2);
      resultBox.hidden = false;
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        if (!lastMaxText) return;
        try {
          await navigator.clipboard.writeText(lastMaxText);
          copyBtn.textContent = 'Текст скопирован';
          window.setTimeout(() => {
            copyBtn.textContent = 'Скопировать текст для MAX';
          }, 2200);
        } catch {
          copyBtn.textContent = 'Скопируйте текст выше вручную';
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        resultBox.hidden = true;
        nameInput.focus();
      });
    }
  }

  function initScrollReveal() {
    const targets = document.querySelectorAll('[data-reveal]');
    if (!targets.length) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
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

    targets.forEach((el) => observer.observe(el));
  }

  initHeaderScroll();
  initMobileMenu();
  initPriceFilterAndSelection();
  initBookingForm();
  initScrollReveal();
})();
