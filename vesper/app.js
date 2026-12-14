const state = {
  mood: 'Тихая церемония',
  flowers: ['Каллы', 'Бордовые пионы'],
  budget: 6500,
  botImage: './images/card-ceremony.jpg',
  bouquets: [
    {
      id: 'v-1',
      title: 'Тихая церемония',
      price: 6400,
      image: './images/card-ceremony.jpg',
    },
    {
      id: 'v-2',
      title: 'Алая линия',
      price: 5800,
      image: './images/card-crimson.jpg',
    },
    {
      id: 'v-3',
      title: 'Белый ноктюрн',
      price: 7200,
      image: './images/card-nocturne.jpg',
    },
  ],
  orders: [
    {
      id: 'VF-204',
      source: 'Галерея',
      title: 'Тихая церемония',
      amount: 6400,
      client: 'Александра · +7 (918) 442-19-08',
      status: 'Новый',
    },
    {
      id: 'VF-203',
      source: 'На заказ',
      title: 'Алая линия · Антуриум, Каллы',
      amount: 8500,
      client: 'Дмитрий · @dmitry_stv',
      status: 'В сборке',
    },
  ],
};

const MOODS = ['Тихая церемония', 'Алая линия', 'Белый ноктюрн', 'Коллекция Ноктюрн'];
const FLOWERS = ['Каллы', 'Бордовые пионы', 'Антуриум', 'Садовые розы', 'Орхидея', 'На вкус флориста'];
const PRESETS = [
  './images/card-ceremony.jpg',
  './images/card-crimson.jpg',
  './images/card-nocturne.jpg',
  './images/hero-calla.jpg',
];
const STATUSES = ['Новый', 'В сборке', 'У курьера', 'Доставлен'];

function fmt(n) {
  return `${Number(n).toLocaleString('ru-RU')} ₽`;
}

function showToast(text) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(window.__vfToast);
  window.__vfToast = setTimeout(() => {
    el.hidden = true;
  }, 3600);
}

function buildFlutedGlass() {
  const partition = document.getElementById('fluted-partition');
  const hero = document.querySelector('.hero');
  if (!partition || !hero) return;

  const reedCount = window.innerWidth < 900 ? 22 : 28;
  const heroRect = hero.getBoundingClientRect();
  const partRect = partition.getBoundingClientRect();
  const partOffsetLeft = partRect.left - heroRect.left;
  const reedWidth = partRect.width / reedCount;

  partition.innerHTML = '';
  for (let i = 0; i < reedCount; i += 1) {
    const reed = document.createElement('span');
    reed.className = 'flute-reed';
    // Shift background slice inside each reed to create real cylindrical optical refraction
    const sliceX = -(partOffsetLeft + i * reedWidth) + 14;
    reed.style.setProperty('--hero-w', `${heroRect.width}px`);
    reed.style.setProperty('--hero-h', `${heroRect.height}px`);
    reed.style.setProperty('--reed-bg-x', `${sliceX}px`);
    partition.appendChild(reed);
  }
}

window.addEventListener('resize', buildFlutedGlass);

function renderGallery() {
  const grid = document.getElementById('gallery-grid');
  grid.innerHTML = state.bouquets
    .map(
      (b) => `
      <article class="art-card" data-bouquet-id="${b.id}">
        <div class="art-frame">
          <img src="${b.image}" alt="${b.title}" loading="lazy" decoding="async" />
          <div class="art-hover-bar">Заказать · ${fmt(b.price)}</div>
        </div>
        <h3 class="art-title">${b.title}</h3>
      </article>`
    )
    .join('');
}

function renderBuilder() {
  document.getElementById('mood-chips').innerHTML = MOODS.map(
    (m) => `<button type="button" class="chip ${state.mood === m ? 'is-active' : ''}" data-mood="${m}">${m}</button>`
  ).join('');

  document.getElementById('flower-chips').innerHTML = FLOWERS.map(
    (f) =>
      `<button type="button" class="chip ${state.flowers.includes(f) ? 'is-active' : ''}" data-flower="${f}">${f}</button>`
  ).join('');

  document.getElementById('budget-readout').textContent = fmt(state.budget);
  document.getElementById('sum-mood').textContent = state.mood;
  document.getElementById('sum-flowers').textContent = state.flowers.length
    ? state.flowers.join(', ')
    : 'На вкус флориста';
  document.getElementById('sum-budget').textContent = fmt(state.budget);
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
        <div style="color:#6C5653;font-size:12px;">${o.client}</div>
        <button type="button" class="crm-status" data-order-id="${o.id}">Статус: ${o.status} ↻</button>
      </div>`
    )
    .join('');
}

function renderBotPresets() {
  document.getElementById('bot-presets').innerHTML = PRESETS.map(
    (src) => `
      <button type="button" class="preset-btn ${state.botImage === src ? 'is-active' : ''}" data-preset="${src}">
        <img src="${src}" alt="Фото букета" />
      </button>`
  ).join('');
}

let activeModalBouquet = null;

function openOrderModal(bouquet) {
  activeModalBouquet = bouquet;
  document.getElementById('modal-img').src = bouquet.image;
  document.getElementById('modal-title').textContent = bouquet.title;
  document.getElementById('modal-price').textContent = fmt(bouquet.price);
  document.getElementById('order-modal').hidden = false;
}

document.addEventListener('click', (e) => {
  const card = e.target.closest('.art-card');
  if (card) {
    const b = state.bouquets.find((x) => x.id === card.dataset.bouquetId);
    if (b) openOrderModal(b);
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
    renderBotPresets();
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
    document.querySelectorAll('.drawer-tab').forEach((t) => t.classList.remove('is-active'));
    dtab.classList.add('is-active');
    document.getElementById('dpanel-bot').hidden = dtab.dataset.dtab !== 'bot';
    document.getElementById('dpanel-crm').hidden = dtab.dataset.dtab !== 'crm';
  }
});

document.getElementById('budget-range').addEventListener('input', (e) => {
  state.budget = Number(e.target.value);
  renderBuilder();
});

document.getElementById('commission-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('c-name').value.trim();
  const phone = document.getElementById('c-phone').value.trim();
  const consent = document.getElementById('c-consent').checked;
  const feedback = document.getElementById('c-feedback');

  if (!name || !phone || !consent) {
    feedback.textContent = 'Укажите имя, контакт и подтвердите согласие 152-ФЗ.';
    return;
  }

  const id = `VF-${Math.floor(300 + Math.random() * 600)}`;
  state.orders.unshift({
    id,
    source: 'На заказ',
    title: `${state.mood} · ${state.flowers.join(', ') || 'На вкус флориста'}`,
    amount: state.budget,
    client: `${name} · ${phone}`,
    status: 'Новый',
  });
  renderCrm();
  feedback.textContent = `Заявка #${id} отправлена флористу и появилась в мини-CRM.`;
  showToast(`Заявка #${id} принята`);
  e.target.reset();
  document.getElementById('c-consent').checked = true;
});

document.getElementById('modal-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!activeModalBouquet) return;
  const name = document.getElementById('m-name').value.trim();
  const phone = document.getElementById('m-phone').value.trim();
  if (!name || !phone || !document.getElementById('m-consent').checked) return;

  const id = `VF-${Math.floor(300 + Math.random() * 600)}`;
  state.orders.unshift({
    id,
    source: 'Галерея',
    title: activeModalBouquet.title,
    amount: activeModalBouquet.price,
    client: `${name} · ${phone}`,
    status: 'Новый',
  });
  renderCrm();
  document.getElementById('order-modal').hidden = true;
  e.target.reset();
  document.getElementById('m-consent').checked = true;
  showToast(`Заказ #${id} на «${activeModalBouquet.title}» отправлен!`);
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
  const price = Number(document.getElementById('bot-price').value) || 5500;
  if (!title) return;

  state.bouquets.unshift({
    id: `bot-${Date.now()}`,
    title,
    price,
    image: state.botImage,
  });
  renderGallery();
  document.getElementById('owner-drawer').hidden = true;
  document.getElementById('bouquets').scrollIntoView({ behavior: 'smooth' });
  showToast(`«${title}» опубликован в галерее!`);
});

document.getElementById('modal-close').addEventListener('click', () => {
  document.getElementById('order-modal').hidden = true;
});
document.getElementById('order-modal').addEventListener('click', (e) => {
  if (e.target.id === 'order-modal') e.target.hidden = true;
});

document.getElementById('owner-trigger').addEventListener('click', () => {
  document.getElementById('owner-drawer').hidden = false;
});
document.getElementById('drawer-close').addEventListener('click', () => {
  document.getElementById('owner-drawer').hidden = true;
});
document.getElementById('owner-drawer').addEventListener('click', (e) => {
  if (e.target.id === 'owner-drawer') e.target.hidden = true;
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

buildFlutedGlass();
renderGallery();
renderBuilder();
renderCrm();
renderBotPresets();
