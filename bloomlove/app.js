const state = {
  filter: 'all',
  mood: 'Нежный пудровый',
  flowers: ['Пионы', 'Розы'],
  budget: 4500,
  botImage: './images/bouquet-1.jpg',
  bouquets: [
    {
      id: 'bl-1',
      title: 'Кремовые розы',
      composition: '15 кремовых роз · 45 см',
      status: 'Готов сейчас',
      price: 4400,
      cat: 'rose',
      image: './images/bouquet-1.jpg',
    },
    {
      id: 'bl-2',
      title: 'Нежный пион',
      composition: '7 пудровых пионов · 40 см',
      status: 'Готов сейчас',
      price: 3900,
      cat: 'peony',
      image: './images/bouquet-2.jpg',
    },
    {
      id: 'bl-3',
      title: 'Персиковый микс',
      composition: 'Кустовые розы и зелень · 45 см',
      status: 'Соберём за 20 мин',
      price: 4200,
      cat: 'rose',
      image: './images/bouquet-3.jpg',
    },
    {
      id: 'bl-4',
      title: 'Голубая гортензия',
      composition: '3 пышные гортензии · 45 см',
      status: 'Готов сейчас',
      price: 4800,
      cat: 'hydrangea',
      image: './images/bouquet-4.jpg',
    },
  ],
  orders: [
    {
      id: 'BL-108',
      source: 'Галерея',
      title: 'Кремовые розы',
      delivery: 'Доставка курьером · сегодня к 18:00',
      amount: 4400,
      client: 'Кристина · +7 (918) 442-10-18',
      status: 'Новый',
    },
    {
      id: 'BL-107',
      source: 'Конструктор',
      title: 'Нежный пудровый · Пионы, Розы',
      delivery: 'Самовывоз из студии',
      amount: 5000,
      client: 'Алексей · @alex_stv',
      status: 'В сборке',
    },
  ],
};

const MOODS = ['Нежный пудровый', 'Романтичный розовый', 'Белый воздушный', 'Яркий акцент'];
const FLOWERS = ['Пионы', 'Розы', 'Гортензии', 'Кустовые розы', 'Гипсофила', 'На вкус флориста'];
const PRESETS = [
  './images/bouquet-1.jpg',
  './images/bouquet-2.jpg',
  './images/bouquet-3.jpg',
  './images/bouquet-4.jpg',
];
const STATUSES = ['Новый', 'В сборке', 'У курьера', 'Доставлен'];

function fmt(n) {
  return `${Number(n).toLocaleString('ru-RU')} ₽`;
}

function showToast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(window.__blToast);
  window.__blToast = setTimeout(() => {
    el.hidden = true;
  }, 3400);
}

function syncFilterUI() {
  document.querySelectorAll('[data-filter]').forEach((el) => {
    el.classList.toggle('is-active', el.dataset.filter === state.filter);
  });
}

function renderBouquets() {
  const grid = document.getElementById('bouquets-grid');
  const items =
    state.filter === 'all'
      ? state.bouquets
      : state.bouquets.filter((b) => b.cat === state.filter);

  grid.innerHTML = (items.length ? items : state.bouquets)
    .map(
      (b) => `
      <article class="bouquet-card" data-bouquet-id="${b.id}">
        <div class="bouquet-frame">
          <img src="${b.image}" alt="${b.title}" loading="lazy" decoding="async" />
          <span class="bouquet-tag ${b.fromBot ? 'bouquet-tag-bot' : ''}">
            ${b.fromBot ? 'Из ТГ-бота' : b.status || 'Готов сейчас'}
          </span>
        </div>
        <div class="bouquet-meta">
          <span class="bouquet-name">${b.title}</span>
          <span class="bouquet-price">${fmt(b.price)}</span>
        </div>
        <p class="bouquet-composition">${b.composition || 'Свежие цветы сегодняшней поставки'}</p>
        <button type="button" class="bouquet-btn" data-order-bouquet="${b.id}">
          <span>Выбрать</span>
          <span aria-hidden="true">→</span>
        </button>
      </article>`
    )
    .join('');
}

function renderBuilder() {
  document.getElementById('mood-chips').innerHTML = MOODS.map(
    (m) =>
      `<button type="button" class="b-chip ${state.mood === m ? 'is-active' : ''}" data-mood="${m}">${m}</button>`
  ).join('');

  document.getElementById('flower-chips').innerHTML = FLOWERS.map(
    (f) =>
      `<button type="button" class="b-chip ${state.flowers.includes(f) ? 'is-active' : ''}" data-flower="${f}">${f}</button>`
  ).join('');

  document.getElementById('budget-val').textContent = fmt(state.budget);
  document.getElementById('s-mood').textContent = state.mood;
  document.getElementById('s-flowers').textContent = state.flowers.length
    ? state.flowers.join(', ')
    : 'На вкус флориста';
  document.getElementById('s-budget').textContent = fmt(state.budget);
}

function renderCrm() {
  const newCount = state.orders.filter((o) => o.status === 'Новый').length;
  document.getElementById('owner-count').textContent = newCount;
  document.getElementById('crm-count').textContent = state.orders.length;

  document.getElementById('crm-orders').innerHTML = state.orders
    .map(
      (o) => `
      <div class="crm-card">
        <div class="crm-top"><span>#${o.id} · ${o.source}</span><strong>${fmt(o.amount)}</strong></div>
        <div><strong>${o.title}</strong></div>
        ${o.delivery ? `<div style="color:#675E60;">${o.delivery}</div>` : ''}
        <div style="color:#675E60;">${o.client}</div>
        <button type="button" class="crm-status" data-order-id="${o.id}">Статус: ${o.status} ↻</button>
      </div>`
    )
    .join('');
}

function renderPresets() {
  document.getElementById('bot-presets').innerHTML = PRESETS.map(
    (src) => `
      <button type="button" class="preset-btn ${state.botImage === src ? 'is-active' : ''}" data-preset="${src}">
        <img src="${src}" alt="Фото букета" />
      </button>`
  ).join('');
}

let modalBouquet = null;

function openModal(bouquet) {
  modalBouquet = bouquet;
  document.getElementById('modal-img').src = bouquet.image;
  document.getElementById('modal-img').alt = bouquet.title;
  document.getElementById('modal-title').textContent = bouquet.title;
  document.getElementById('modal-composition').textContent = bouquet.composition || '';
  document.getElementById('modal-price').textContent = fmt(bouquet.price);
  document.getElementById('m-feedback').textContent = '';
  document.getElementById('order-modal').hidden = false;
}

function buildDeliveryLine(delivery, when) {
  return when ? `${delivery} · ${when}` : delivery;
}

document.addEventListener('click', (e) => {
  const filterBtn = e.target.closest('[data-filter]');
  if (filterBtn) {
    state.filter = filterBtn.dataset.filter;
    syncFilterUI();
    renderBouquets();
    if (filterBtn.classList.contains('cat-tile')) {
      document.getElementById('bouquets-row').scrollIntoView({ behavior: 'smooth' });
    }
    return;
  }

  const card = e.target.closest('.bouquet-card');
  if (card) {
    const b = state.bouquets.find((x) => x.id === card.dataset.bouquetId);
    if (b) openModal(b);
    return;
  }

  const moodBtn = e.target.closest('[data-mood]');
  if (moodBtn) {
    state.mood = moodBtn.dataset.mood;
    renderBuilder();
    return;
  }

  const flowerBtn = e.target.closest('[data-flower]');
  if (flowerBtn) {
    const f = flowerBtn.dataset.flower;
    if (f === 'На вкус флориста') {
      state.flowers = [f];
    } else {
      const clean = state.flowers.filter((x) => x !== 'На вкус флориста');
      state.flowers = clean.includes(f)
        ? clean.filter((x) => x !== f)
        : clean.length < 3
          ? [...clean, f]
          : clean;
    }
    renderBuilder();
    return;
  }

  const presetBtn = e.target.closest('[data-preset]');
  if (presetBtn) {
    state.botImage = presetBtn.dataset.preset;
    renderPresets();
    return;
  }

  const statusBtn = e.target.closest('[data-order-id]');
  if (statusBtn) {
    const o = state.orders.find((x) => x.id === statusBtn.dataset.orderId);
    if (o) {
      o.status = STATUSES[(STATUSES.indexOf(o.status) + 1) % STATUSES.length];
      renderCrm();
    }
    return;
  }

  const dtab = e.target.closest('[data-dtab]');
  if (dtab) {
    document.querySelectorAll('.d-tab').forEach((t) => t.classList.remove('is-active'));
    dtab.classList.add('is-active');
    document.getElementById('dpanel-bot').hidden = dtab.dataset.dtab !== 'bot';
    document.getElementById('dpanel-crm').hidden = dtab.dataset.dtab !== 'crm';
    return;
  }

  if (e.target.closest('[data-close-menu]')) {
    document.getElementById('nav-drawer').hidden = true;
  }
});

document.getElementById('budget-range').addEventListener('input', (e) => {
  state.budget = Number(e.target.value);
  renderBuilder();
});

document.getElementById('builder-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('b-name').value.trim();
  const phone = document.getElementById('b-phone').value.trim();
  const delivery = document.getElementById('b-delivery').value;
  const when = document.getElementById('b-when').value.trim();
  const consent = document.getElementById('b-consent').checked;
  const feedback = document.getElementById('b-feedback');

  if (!name || !phone || !consent) {
    feedback.textContent = 'Укажите имя, контакт и подтвердите согласие 152-ФЗ.';
    return;
  }

  const id = `BL-${Math.floor(200 + Math.random() * 700)}`;
  state.orders.unshift({
    id,
    source: 'Конструктор',
    title: `${state.mood} · ${state.flowers.join(', ') || 'На вкус флориста'}`,
    delivery: buildDeliveryLine(delivery, when),
    amount: state.budget,
    client: `${name} · ${phone}`,
    status: 'Новый',
  });
  renderCrm();
  feedback.textContent = `Заявка #${id} отправлена флористу. Пришлём фото до выезда курьера.`;
  showToast(`Заявка #${id} отправлена!`);
  e.target.reset();
  document.getElementById('b-consent').checked = true;
});

document.getElementById('modal-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!modalBouquet) return;
  const name = document.getElementById('m-name').value.trim();
  const phone = document.getElementById('m-phone').value.trim();
  const delivery = document.getElementById('m-delivery').value;
  const when = document.getElementById('m-when').value.trim();
  const consent = document.getElementById('m-consent').checked;
  const feedback = document.getElementById('m-feedback');
  if (!name || !phone || !consent) {
    feedback.textContent = 'Укажите имя, контакт и подтвердите согласие 152-ФЗ.';
    return;
  }
  feedback.textContent = '';

  const id = `BL-${Math.floor(200 + Math.random() * 700)}`;
  state.orders.unshift({
    id,
    source: 'Галерея',
    title: modalBouquet.title,
    delivery: buildDeliveryLine(delivery, when),
    amount: modalBouquet.price,
    client: `${name} · ${phone}`,
    status: 'Новый',
  });
  renderCrm();
  document.getElementById('order-modal').hidden = true;
  e.target.reset();
  document.getElementById('m-consent').checked = true;
  showToast(`Заказ #${id} на «${modalBouquet.title}» принят!`);
});

document.getElementById('bot-file').addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  state.botImage = URL.createObjectURL(file);
  showToast('Фото загружено в бот');
});

document.getElementById('bot-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('bot-title').value.trim();
  const composition = document.getElementById('bot-composition').value.trim();
  const price = Number(document.getElementById('bot-price').value) || 4500;
  if (!title) return;

  state.filter = 'all';
  state.bouquets.unshift({
    id: `bot-${Date.now()}`,
    title,
    composition: composition || 'Свежая сборка из студии',
    price,
    cat: 'peony',
    image: state.botImage,
    fromBot: true,
  });
  syncFilterUI();
  renderBouquets();
  document.getElementById('owner-drawer').hidden = true;
  document.getElementById('bouquets-row').scrollIntoView({ behavior: 'smooth' });
  showToast(`Букет «${title}» появился в галерее!`);
});

const openOwner = () => {
  document.getElementById('nav-drawer').hidden = true;
  document.getElementById('owner-drawer').hidden = false;
};

document.getElementById('owner-trigger').addEventListener('click', openOwner);
document.getElementById('menu-owner-btn').addEventListener('click', openOwner);
document.getElementById('drawer-close').addEventListener('click', () => {
  document.getElementById('owner-drawer').hidden = true;
});
document.getElementById('owner-drawer').addEventListener('click', (e) => {
  if (e.target.id === 'owner-drawer') e.target.hidden = true;
});

document.getElementById('menu-open').addEventListener('click', () => {
  document.getElementById('nav-drawer').hidden = false;
});
document.getElementById('menu-close').addEventListener('click', () => {
  document.getElementById('nav-drawer').hidden = true;
});
document.getElementById('nav-drawer').addEventListener('click', (e) => {
  if (e.target.id === 'nav-drawer') e.target.hidden = true;
});

document.getElementById('modal-close').addEventListener('click', () => {
  document.getElementById('order-modal').hidden = true;
});
document.getElementById('order-modal').addEventListener('click', (e) => {
  if (e.target.id === 'order-modal') e.target.hidden = true;
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  document.getElementById('order-modal').hidden = true;
  document.getElementById('owner-drawer').hidden = true;
  document.getElementById('nav-drawer').hidden = true;
});

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('is-visible');
        observer.unobserve(en.target);
      }
    });
  },
  { threshold: 0.1 }
);
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

renderBouquets();
renderBuilder();
renderCrm();
renderPresets();
