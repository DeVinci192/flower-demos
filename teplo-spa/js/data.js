/* ==========================================================================
   Демонстрационные данные салона «Тепло» (Ставрополь)
   Все контакты, расписание и цены помечены как демо и легко меняются в одном месте.
   ========================================================================== */

export const SALON_INFO = Object.freeze({
  brand: 'Тепло',
  tagline: 'СПА и массаж в Ставрополе',
  isDemo: true,
  city: 'Ставрополь',
  address: 'ул. Мира, 280 (демо-адрес)',
  landmark: 'Вход со стороны ул. Ломоносова, бесплатная парковка во дворе',
  hours: 'Ежедневно с 10:00 до 21:00',
  phoneDisplay: '+7 (8652) 00-00-00',
  phoneHref: 'tel:+78652000000',
  telegramUsername: 'teplo_spa_stavropol_demo',
  whatsappPhone: '79620000000',
  vkUrl: 'https://vk.com/',
  yclientsUrl: 'https://yclients.com/',
  dikidiUrl: 'https://dikidi.net/',
  yandexMapsUrl: 'https://yandex.ru/maps/36/stavropol/?mode=routes&rtext=~45.044521%2C41.969083',
  twoGisUrl: 'https://2gis.ru/stavropol/geo/41.969083,45.044521'
});

export const CATEGORIES = Object.freeze([
  { id: 'all', label: 'Все процедуры' },
  { id: 'recovery', label: 'Восстановление' },
  { id: 'contour', label: 'Коррекция фигуры' },
  { id: 'spa', label: 'СПА-ритуалы' }
]);

export const PROCEDURES = Object.freeze([
  {
    id: 'back-neck',
    category: 'recovery',
    categoryLabel: 'Восстановление',
    title: 'Массаж спины и ШВЗ',
    shortDesc: 'Снимает зажимы в шее, плечах и пояснице после сидячей работы или тренировок.',
    price: 2000,
    durationMin: 60,
    durationGroup: 'short',
    image: 'assets/img/svc-back.jpg',
    imageAlt: 'Массаж спины и шейно-воротниковой зоны с тёплым маслом',
    includes: [
      'Прогрев и мягкая подготовка трапециевидной зоны',
      'Глубокая проработка спины, лопаток и шейно-воротниковой области',
      'Тёплое базовое масло без резких отдушек'
    ],
    forWhom: 'Подходит при скованности в плечах, усталости к вечеру и головных болях напряжения.'
  },
  {
    id: 'legs',
    category: 'recovery',
    categoryLabel: 'Восстановление',
    title: 'Массаж ног',
    shortDesc: 'Убирает ощущение тяжести и отёчность, восстанавливает лёгкость походки.',
    price: 2000,
    durationMin: 50,
    durationGroup: 'short',
    image: 'assets/img/svc-legs.jpg',
    imageAlt: 'Расслабляющий и лимфодренажный массаж ног в спокойном кабинете',
    includes: [
      'Мягкий лимфодренаж голеней и бёдер по направлению лимфотока',
      'Проработка стоп и голеностопа для снятия усталости',
      'Увлажняющий финиш-крем с лёгким охлаждающим эффектом'
    ],
    forWhom: 'Полезен тем, кто много времени проводит на ногах, за рулём или после перелётов.'
  },
  {
    id: 'abdomen',
    category: 'recovery',
    categoryLabel: 'Восстановление',
    title: 'Массаж живота',
    shortDesc: 'Бережная ритмичная работа с областью живота для комфорта и тонуса.',
    price: 2000,
    durationMin: 45,
    durationGroup: 'short',
    image: 'assets/img/svc-abdomen.jpg',
    imageAlt: 'Бережный оздоровительный массаж живота в тёплом свете',
    includes: [
      'Плавные круговые техники без резкого давления',
      'Работа с дыханием и расслаблением передней брюшной стенки',
      'Тёплое полотенце для комфорта во время всего сеанса'
    ],
    forWhom: 'Выбирают для мягкого тонуса кожи и снятия внутреннего напряжения в теле.'
  },
  {
    id: 'anticellulite',
    category: 'contour',
    categoryLabel: 'Коррекция фигуры',
    title: 'Антицеллюлитный массаж',
    shortDesc: 'Интенсивная проработка проблемных зон для более ровного рельефа и упругости кожи.',
    price: 3000,
    durationMin: 60,
    durationGroup: 'short',
    image: 'assets/img/svc-contour.jpg',
    imageAlt: 'Натуральные деревянные щётки, роллеры и масло для коррекции фигуры',
    includes: [
      'Ручная техника с подбором комфортной глубины нажатия',
      'Усиление микроциркуляции в зоне бёдер, ягодиц и живота',
      'Рекомендации по частоте курса (обычно 8–10 сеансов)'
    ],
    forWhom: 'Для работы с рельефом кожи и поддержания тонуса вместе с активным режимом.'
  },
  {
    id: 'lymph-drainage',
    category: 'contour',
    categoryLabel: 'Коррекция фигуры',
    title: 'Лимфодренажный массаж',
    shortDesc: 'Спокойная ритмичная техника по всему телу для вывода лишней жидкости.',
    price: 3000,
    durationMin: 60,
    durationGroup: 'short',
    image: 'assets/img/svc-lymph.jpg',
    imageAlt: 'Лимфодренажный массаж тела с натуральным тёплым маслом',
    includes: [
      'Последовательная дренажная работа от стоп до плечевого пояса',
      'Снятие вечерней отёчности и ощущения скованности',
      'Травяной чай после процедуры для поддержания водного баланса'
    ],
    forWhom: 'Хороший старт перед курсом коррекции фигуры или как регулярная перезагрузка раз в неделю.'
  },
  {
    id: 'lymph-modeling',
    category: 'contour',
    categoryLabel: 'Коррекция фигуры',
    title: 'Лимфомоделирование тела',
    shortDesc: 'Комбинация дренажных и скульптурирующих приёмов для более чёткого силуэта.',
    price: 3000,
    durationMin: 75,
    durationGroup: 'long',
    image: 'assets/img/svc-modeling.jpg',
    imageAlt: 'Инструменты и масла для лимфомоделирования тела',
    includes: [
      'Дренажная подготовка тканей без синяков и дискомфорта',
      'Скульптурирующая проработка линии талии, бёдер и рук',
      'Тонизирующее масло с экстрактом кедра и цитруса'
    ],
    forWhom: 'Когда нужен заметный визуальный тонус и ощущение лёгкости уже после первых визитов.'
  },
  {
    id: 'hot-stones',
    category: 'spa',
    categoryLabel: 'СПА-ритуалы',
    title: 'Стоун-терапия горячими камнями',
    shortDesc: 'Глубокий прогрев мышц гладкими базальтовыми камнями и медленный масляный массаж.',
    price: 3500,
    durationMin: 75,
    durationGroup: 'long',
    image: 'assets/img/svc-stones.jpg',
    imageAlt: 'Стоун-терапия горячими базальтовыми камнями вдоль спины',
    includes: [
      'Раскладка разогретых вулканических камней вдоль спины и стоп',
      'Медленный скользящий массаж камнями и руками по тёплому маслу',
      'Спокойный отдых с травяным сбором после прогрева'
    ],
    forWhom: 'Идеален в прохладную погоду, при хронической усталости и нарушенном сне.'
  },
  {
    id: 'aroma-relax',
    category: 'spa',
    categoryLabel: 'СПА-ритуалы',
    title: 'Расслабляющий аромамассаж',
    shortDesc: 'Медленный массаж всего тела от стоп до головы с выбором натурального масла.',
    price: 2800,
    durationMin: 60,
    durationGroup: 'short',
    image: 'assets/img/svc-aroma.jpg',
    imageAlt: 'Расслабляющий аромамассаж всего тела в мягком свете',
    includes: [
      'Подбор аромата перед началом: кедр, бергамот, лаванда или нейтральное масло',
      'Плавные длинные движения по всему телу без резких переходов',
      'Деликатный массаж кистей, стоп и волосистой части головы'
    ],
    forWhom: 'Чтобы переключить голову после напряжённой недели и по-настоящему выспаться.'
  },
  {
    id: 'spa-recovery',
    category: 'spa',
    categoryLabel: 'СПА-ритуалы',
    title: 'СПА-программа «Тёплое восстановление»',
    shortDesc: 'Солевой скраб, тёплое обёртывание и часовой расслабляющий массаж в одном визите.',
    price: 5400,
    durationMin: 120,
    durationGroup: 'long',
    image: 'assets/img/svc-ritual.jpg',
    imageAlt: 'Подготовка СПА-ритуала: морская соль, травяные компрессы и тёплое масло',
    includes: [
      'Деликатное очищение кожи солевым травяным скрабом (25 мин)',
      'Тёплое питательное обёртывание и массаж головы во время отдыха (35 мин)',
      'Полный расслабляющий массаж тела (60 мин) и чайная пауза'
    ],
    forWhom: 'Полноценный двухчасовой отдых для себя или готовый сценарий подарочного сертификата.'
  }
]);

export const CERTIFICATE_OPTIONS = Object.freeze([
  { id: 'nom-3000', type: 'nominal', label: '3 000 ₽', price: 3000, subtitle: 'На любой сеанс массажа или часть курса' },
  { id: 'nom-5000', type: 'nominal', label: '5 000 ₽', price: 5000, subtitle: 'Хватит на 2 сеанса спины или СПА-визит' },
  { id: 'nom-7500', type: 'nominal', label: '7 500 ₽', price: 7500, subtitle: 'СПА-программа и дополнительный уход' },
  { id: 'prog-stones', type: 'program', label: 'Стоун-терапия (75 мин)', price: 3500, subtitle: 'Готовый подарок без указания суммы' },
  { id: 'prog-spa', type: 'program', label: '«Тёплое восстановление» (120 мин)', price: 5400, subtitle: 'Скраб, обёртывание и массаж 2 часа' }
]);

const BASE_SLOTS = Object.freeze([
  ['10:30', '12:00', '14:30', '16:30', '19:00'],
  ['11:00', '13:30', '15:30', '18:00', '19:30'],
  ['10:00', '12:30', '15:00', '17:00'],
  [], // Демонстрация пустого состояния («все окна заняты — запишем в лист ожидания»)
  ['10:30', '13:00', '16:00', '18:30', '19:30']
]);

/**
 * Генерирует 5 ближайших дат от текущей локальной даты браузера.
 * Чистая функция от переданной опорной даты.
 */
export function buildUpcomingDays(referenceDate = new Date()) {
  const formatter = new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });

  return BASE_SLOTS.map((slots, offset) => {
    const date = new Date(referenceDate);
    date.setDate(date.getDate() + offset);
    const iso = date.toISOString().slice(0, 10);
    const prefix = offset === 0 ? 'Сегодня' : offset === 1 ? 'Завтра' : '';
    const formatted = formatter.format(date).replace(/\.$/, '');
    return {
      iso,
      label: prefix ? `${prefix}, ${formatted}` : formatted,
      shortLabel: prefix || formatted,
      slots
    };
  });
}

export function formatPrice(amount) {
  return `${new Intl.NumberFormat('ru-RU').format(amount)} ₽`;
}
