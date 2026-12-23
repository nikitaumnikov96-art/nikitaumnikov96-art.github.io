export const site = {
  name: "Никита Умников",
  shortName: "Никита",
  role: "Ведущий мероприятий",
  legalName: "Умников Никита Евгеньевич",
  domain: "nikitaumnikov.ru",
  url: "https://nikitaumnikov.ru",
  phone: "+7 (953) 333-09-72",
  phoneHref: "tel:+79533330972",
  telegram: "https://t.me/umnikovlife",
  telegramHandle: "@umnikovlife",
  vk: "https://vk.com/nikitaumnikov",
  max: "https://max.ru/join/-YBcylnApcECp9-dYdWfbApg6gTK2GZcG24G42d7EBm",
  cities: "Москва и Обнинск",
  geography: "Москва, Обнинск и Калужская область. Выезд по России и за рубеж — по договорённости.",
  priceFrom: "от 10 000 ₽",
  presentation: "/docs/nikita-umnikov-presentation.pdf",
} as const;

export type ServiceKey = "wedding" | "business" | "anniversary" | "graduation";

export interface Service {
  key: ServiceKey;
  path: string;
  navLabel: string;
  formLabel: string;
  eyebrow: string;
  title: string;
  shortTitle: string;
  description: string;
  promise: string;
  imageAlt: string;
  number: string;
  accent: "gold" | "sage" | "green" | "ivory";
}

export const services: Service[] = [
  {
    key: "wedding",
    path: "/wedding/",
    navLabel: "Свадьбы",
    formLabel: "Свадьба",
    eyebrow: "Для двоих и всех, кто вам дорог",
    title: "Ведущий на свадьбу",
    shortTitle: "Свадьбы",
    description:
      "Бережно собираю ваш день: от первой встречи гостей до финального объятия. С юмором, тактом и вниманием к деталям.",
    promise: "Ваша атмосфера. Мой опыт. Один незабываемый вечер.",
    imageAlt: "Никита Умников ведёт свадебный банкет в светлом костюме",
    number: "01",
    accent: "gold",
  },
  {
    key: "business",
    path: "/business/",
    navLabel: "Корпоративы",
    formLabel: "Корпоративное мероприятие",
    eyebrow: "Для команд, которые умеют праздновать",
    title: "Ведущий на корпоратив",
    shortTitle: "Корпоративы",
    description:
      "Корпоративы, конференции, выставки и награждения. Держу деловой тон, добавляю живую энергию и не даю вечеру провиснуть.",
    promise: "Сначала смысл. Потом настроение. На выходе — сильное впечатление.",
    imageAlt: "Никита Умников на сцене с микрофоном ведёт деловое мероприятие",
    number: "02",
    accent: "green",
  },
  {
    key: "anniversary",
    path: "/anniversary/",
    navLabel: "Юбилеи",
    formLabel: "Юбилей",
    eyebrow: "Повод, который бывает раз в жизни",
    title: "Ведущий на юбилей",
    shortTitle: "Юбилеи",
    description:
      "Тёплый семейный вечер, где взрослые и дети вовлечены в происходящее, а главный герой действительно чувствует себя главным.",
    promise: "Никаких неловких сцен. Только внимание, гордость и искренние улыбки.",
    imageAlt: "Никита Умников с праздничным тортом и воздушными шарами на юбилее",
    number: "03",
    accent: "gold",
  },
  {
    key: "graduation",
    path: "/graduation/",
    navLabel: "Выпускные",
    formLabel: "Выпускной",
    eyebrow: "Вечер, с которого начинается взрослая жизнь",
    title: "Ведущий на выпускной",
    shortTitle: "Выпускные",
    description:
      "Современный, уважительный и по-настоящему живой формат для учеников, родителей и учителей. Без кринжа и принудительных конкурсов.",
    promise: "Дайте им повод вспоминать этот вечер спустя годы.",
    imageAlt: "Никита Умников с микрофоном ведёт выпускной вечер в банкетном зале",
    number: "04",
    accent: "sage",
  },
];

export const serviceByKey = Object.fromEntries(services.map((s) => [s.key, s])) as Record<ServiceKey, Service>;

export const stats = [
  { value: "2014", label: "на сцене с этого года" },
  { value: "250+", label: "проведённых мероприятий" },
  { value: "50+", label: "компаний-клиентов" },
];

export const clients = [
  "SINTEC GROUP",
  "STADA",
  "WARPOINT",
  "ПЕРСЕЙ",
  "ДОДО ПИЦЦА",
  "FOREST HOTEL & RESORT",
  "PINE RIVER",
  "GORDEEVO PARK",
  "ФАУНА",
  "NEW DOMIK",
  "ДОМ 121",
  "БОРА-БОРОВСК",
  "IMPERIAL",
];

export const principles = [
  {
    number: "01",
    title: "Слушаю, а не угадываю",
    text: "Начинаем с вашего повода, людей и границ. Что должно случиться с гостями? Что точно не должно? Программа вырастает из ваших ответов, а не из шаблона.",
  },
  {
    number: "02",
    title: "Держу не только микрофон",
    text: "Ритм, паузы, тайминг, настроение зала, связь с площадкой и подрядчиками. Вы отдыхаете — я слежу, чтобы всё работало как один вечер.",
  },
  {
    number: "03",
    title: "Соединяю людей",
    text: "Вовлекаю тихих, берегу интровертов, нахожу язык с детьми и взрослыми. Юмор — без пошлости. Активности — без принуждения.",
  },
];

export const process = [
  {
    number: "01",
    title: "Бриф",
    text: "Знакомимся, обсуждаем повод, гостей, ваши ожидания и границы. Отвечаю на вопросы и помогаю выбрать формат.",
  },
  {
    number: "02",
    title: "Сценарий",
    text: "Собираю программу под ваш вечер. Согласуем идеи, тайминг и ключевые моменты заранее.",
  },
  {
    number: "03",
    title: "Подготовка",
    text: "Связываюсь с площадкой и подрядчиками, проверяю звук, свет и организационные детали.",
  },
  {
    number: "04",
    title: "Ваш вечер",
    text: "Веду программу от старта до финала. Вы — гость на собственном празднике.",
  },
];

export const workingTerms = [
  {
    title: "Стоимость",
    text: "Ориентир — от 10 000 ₽. Итог зависит от формата, даты, города, длительности и состава программы.",
  },
  {
    title: "Что входит",
    text: "Встреча до мероприятия, сценарий, координация подрядчиков и ведение вечера.",
  },
  {
    title: "География",
    text: "Москва и Обнинск. Выезд по России и за границу обсуждаем индивидуально.",
  },
  {
    title: "Документы",
    text: "Договор, работа как ИП или самозанятый — как удобнее вашей бухгалтерии. Закрывающие документы.",
  },
  {
    title: "Бронирование",
    text: "Предоплата от 20% или постоплата — по договорённости. Условия фиксируем письменно.",
  },
  {
    title: "Райдер",
    text: "Микрофон, вода без газа и кофе. Остальные технические детали сверяем с площадкой.",
  },
];

export const socials = [
  { label: "Telegram", href: site.telegram, icon: "tg" },
  { label: "ВКонтакте", href: site.vk, icon: "vk" },
  { label: "MAX", href: site.max, icon: "max" },
] as const;
