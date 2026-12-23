# nikitaumnikov.ru — сайт Никиты Умникова

Новый сайт ведущего мероприятий на **Astro 7**: быстрый статический фронтенд, собственная дизайн-система, SEO-разметка и двухшаговая форма заявки.

## Что внутри

- 16 страниц в sitemap: главная, 4 формата, цены, кейсы, отзывы, о Никите, контакты, блог и 5 статей.
- Страница политики ПДн и кастомная 404.
- Дизайн-система бренда: глубокий зелёный `#123C36`, изумрудный `#1F6B5B`, золото `#C6A15B`, айвори `#FBF8F1`, шалфей `#E8EFE9`.
- Шрифты Manrope Variable и Oswald Variable — локально из npm, без Google Fonts.
- Все изображения — из рабочих материалов владельца; оптимизируются в WebP, `srcset`/`sizes`, `alt`, lazy-load. LCP-фото загружается eager.
- SEO: уникальные title/description, canonical, Open Graph, Twitter Card, JSON-LD (`Person`, `ProfessionalService`, `Service`, `FAQPage`, `BreadcrumbList`, `BlogPosting`), `sitemap.xml`, `robots.txt`.
- Аналитика: Яндекс Метрика `108748113` + Webvisor, только на `nikitaumnikov.ru`; события `form_start`, `form_submit`, `phone_click`, `telegram_click`, `video_open`, `gallery_open`, `presentation_download`.
- Форма: двухшаговая, с валидацией, маской телефона, honeypot, явным согласием и Telegram-fallback. Отправка идёт в действующий обработчик заявок Tilda по публичному ключу проекта; при ошибке — готовое сообщение в Telegram.
- Доступность: семантическая структура, skip-link, focus-visible, `prefers-reduced-motion`, aria-атрибуты, контраст.

## Локальный запуск

Нужны Node.js 24+ и pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:4321
pnpm check      # типы и шаблоны Astro
pnpm build      # production-сборка в dist/
pnpm preview    # локальный просмотр dist/
```

## Сборка под домен

`SITE_URL` задаёт origin для canonical, Open Graph и sitemap.

```bash
# production
SITE_URL=https://nikitaumnikov.ru pnpm build

# staging / GitHub Pages preview (noindex, robots Disallow, без Метрики)
SITE_URL=https://nikitaumnikov96-art.github.io pnpm build
```

На Windows PowerShell:

```powershell
$env:SITE_URL='https://nikitaumnikov.ru'; pnpm build
```

## Публикация

Preview и production публикуются из `dist/` в ветку `gh-pages` репозитория
[`nikitaumnikov96-art/nikitaumnikov96-art.github.io`](https://github.com/nikitaumnikov96-art/nikitaumnikov96-art.github.io).

```bash
pnpm exec gh-pages -d dist -b gh-pages --nojekyll
```

Для production в `dist/` должен быть файл `CNAME` со строкой `nikitaumnikov.ru`, а в GitHub Pages должен быть указан custom domain. После переключения DNS включите HTTPS enforcement и проверьте оба зеркала.

## Структура

```text
src/
  assets/images/      исходные фото (импортируются Astro)
  components/         Header, Footer, Gallery, BookingSection, Faq, слайдеры, карточки
  data/               услуги, отзывы, кейсы, FAQ, статьи, политика ПДн
  layouts/            BaseLayout: meta, JSON-LD, диалоги, мобильное меню, аналитика
  pages/              маршруты сайта
  styles/global.css   дизайн-система и адаптив
public/               favicon, OG-изображения, PDF-презентация, manifest
scripts/              QA-сценарии Playwright
```

## Исследования

Отчёт и семантическое ядро лежат вне репозитория, в папке проекта `research/`:

- `SEO-semantic-core-nikitaumnikov.xlsx` — 10 листов: семантика, Wordstat-ориентиры, Google research, конкуренты, контент-план, аудит до/после, KPI.
- `SEO-report.md` — краткий отчёт о работе.

## Важно

- Секреты и доступы в репозитории не хранятся.
- Политика ПДн перенесена из действующей версии владельца; текст стоит показать юристу перед финальным запуском.
- Цифры Wordstat в исследовании — публичные срезы EV.TALENT за сентябрь/ноябрь 2026. Для регулярного мониторинга нужен ключ Yandex Cloud Search API v2.
