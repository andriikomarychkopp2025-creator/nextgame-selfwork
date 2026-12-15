# NextGame

Лендинг сервісу автоматичного підбору відеоігор: користувач проходить короткий квіз і отримує гру під свій час, бюджет і платформу.

Проєкт виконано в межах лабораторних робіт №7–12 з дисципліни «Технології веб-розробки та дизайну».

## ЛР №12: аудит, оптимізація і CI/CD

Сайт: https://nextgame-lab12.vercel.app · гілка оптимізації: `performance-audit` · подробиці: `docs/LR12-audit.md`.

| Lighthouse (мобільний) | До (ЛР11, PageSpeed Insights) | Після (Lighthouse 13.8.0) |
|---|---|---|
| Performance | 81 | 100 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |

- **Продуктивність:** Tailwind CLI замість Play CDN (`npm run build:css` → `css/tailwind.css`), шрифт Inter і бібліотеки — з `assets/` (SRI збережено), Fancybox підвантажується на першу взаємодію, обкладинки у WebP, preload фону hero, без AOS на першому екрані.
- **Доступність:** посилання «Перейти до основного змісту», контраст ≥ 4,5:1, цілі для дотику 48×48 px на сенсорних екранах.
- **SEO і безпека:** canonical, Open Graph, `robots.txt`, `sitemap.xml`, JSON-LD; CSP, X-Frame-Options, COOP та інші заголовки й кешування — у `vercel.json`.
- **CI/CD:** `.github/workflows/deploy.yml` — перевірка збірки на кожен push/PR, деплой на Vercel з `main`, Lighthouse CI по живому сайту. Секрети: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
- **QR-код** з адресою сайту — на сторінці «Про нас» (`js/qr.js`, бібліотека qrcode-generator).

Розробка: `npm install`, потім `npm run watch:css` під час зміни класів у HTML.

## ЛР №11: віджет «Коли я пройду гру?»

На головній сторінці під слайдером «Популярні ігри» — калькулятор на чистому JavaScript (`js/widget.js`):
гра, години на день, дні на тиждень, «на 100%» і вже зіграні години → скільки триватиме проходження і дата фіналу.
Результат оновлюється одразу, без кнопки. Гру можна знайти пошуком за назвою чи скороченням (gta 5, відьмак, ragnarok).

- Захист від помилок на трьох рівнях: HTML5-обмеження, JS-валідація (порожнє поле, не число, діапазон), виведення лише через `textContent`.
- Помилкові поля підсвічуються класами Tailwind (`border-danger`, `ring-danger/30`), під полем — зрозумілий текст замість NaN чи Infinity.
- Код ізольовано в IIFE без глобальних змінних: кілька копій віджета працюють на одній сторінці незалежно.
- Бізнес-правила, ТЗ, QA-план і QA Log — у `docs/LR11-QA.md`.

## ЛР №10: JS-бібліотеки через CDN

На головній сторінці (`index.html`) додано:

- **Swiper.js v11** — слайдер «Популярні ігри»: 6 слайдів, нескінченна прокрутка, автоплей з паузою при наведенні, стрілки, клікабельна пагінація, брейкпоінти 1 / 2 / 3 слайди.
- **Fancybox v5** — галерея обкладинок: альбом `data-fancybox="popular-games"`, підписи `data-caption`, перехід fade і зум.
- **Typed.js** — ефект друку в заголовку Hero, а також назви ігор у підказці пошуку каталогу (`catalog.html`).
- **AOS.js** — анімація появи блоків при прокручуванні.

CSS плагінів підключено в `<head>`, JS — перед `</body>`. Ініціалізація — у `js/plugins.js`, обгорнута в `DOMContentLoaded`.

## Сторінки

- `index.html` — головна сторінка з CTA «Підібрати гру» і слайдером популярних ігор
- `how-it-works.html` — як працює підбір
- `catalog.html` — каталог ігор: пошук за назвою, фільтри й сортування (`js/catalog.js`), трейлери та оцінки гравців у Steam, Epic Games Store і PlayStation Store (`js/ratings.js`)
- `about.html` — про проєкт
- `quiz-1.html` … `quiz-6.html` — кроки квізу
- `results.html`, `no-match.html` — результати підбору

## Теми

У шапці кожної сторінки є перемикач темної (основної) і світлої теми. Кольори задано CSS-змінними в `css/style.css`, Tailwind читає їх через `js/tailwind.config.js`; вибір зберігається в `localStorage` (`js/theme.js`, `js/main.js`).

## Стек

HTML5, Tailwind CSS (Play CDN), власні стилі CSS, JavaScript (Vanilla JS), Swiper, Fancybox, Typed.js, AOS.

## Live Demo

- Vercel: https://nextgame-lab11.vercel.app
- GitHub: https://github.com/andriikomarychkopp2025-creator/nextgame-lab11

## Автор

Андрій Комаричко
