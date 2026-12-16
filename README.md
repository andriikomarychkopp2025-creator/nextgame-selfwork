# NextGame — сервіс підбору відеоігор

**NextGame** допомагає швидко вирішити, у що зіграти сьогодні ввечері. Користувач проходить квіз із 6 кроків: кількість гравців, жанр, вільний час, поріг входження, платформа й бюджет. Сайт рахує **Match %** для кожної гри з бази й показує три найкращі збіги з поясненням «чому саме ця гра». Якщо збігів немає, підказує, яку одну відповідь варто змінити.

Самостійна робота з дисципліни «Технології веб-розробки та дизайну» (НУ «Львівська політехніка», група ПП-26). Сайт створено поступово в ЛР №1–12, а в самостійній його доведено до фінального релізу.

- **Сайт:** https://nextgame-selfwork.vercel.app
- **Репозиторій:** https://github.com/andriikomarychkopp2025-creator/nextgame-selfwork

## Можливості

| Що | Де | Як працює |
|---|---|---|
| Квіз і Match % | `quiz-1…6.html`, `results.html`, `no-match.html`, `js/quiz.js` | жорсткі умови (гравці, платформа, кросплей, бюджет) + бали за жанр, тривалість, поріг входження й відгуки Steam |
| Каталог із 43 ігор | `catalog.html`, `js/catalog.js` | пошук без урахування регістру й діакритики, 9 груп фільтрів, сортування, сторінки по 12 |
| Вікно «Детальніше» | `js/main.js` | трейлер YouTube, оцінки Steam / Epic / PlayStation Store, кнопки магазинів |
| Калькулятор «Коли я пройду гру?» | `index.html`, `js/widget.js` | 5 параметрів → тривалість проходження й дата фіналу |
| Форма зворотного зв'язку | `contact.html`, `js/contact.js` | RegEx для імені, email і телефону, маска `+380 (XX) XXX-XX-XX`, стани полів; звернення приходять на пошту через Formspree (`fetch`) |
| Світла й темна тема | `js/theme.js`, `js/main.js` | клас `.dark` на `<html>` (Tailwind `darkMode: "class"`, варіанти `dark:`), вибір зберігається в `localStorage` |
| Бібліотеки | `js/plugins.js` | Swiper (слайдер), Fancybox (галерея), Typed.js (ефект друку), AOS (поява блоків), qrcode-generator (QR-код) |
| Аналітика | `js/analytics.js` | Vercel Web Analytics, лише на `*.vercel.app` |

## Дані: `data/data.json`

Уся база ігор (ціни, платформи, жанри, тривалість, оцінки магазинів, трейлери) лежить в одному файлі `data/data.json`. Сторінки отримують її через `fetch` з `async/await` (`js/data.js`). Файл качається один раз на сторінку, а помилку мережі чи пошкоджений JSON сайт показує зрозумілим повідомленням.

Під час збирання `scripts/build-catalog.js` генерує з того самого файлу HTML карток каталогу, слайдер і список калькулятора. Тож картки видно й без JavaScript, а пошуковики їх індексують.

## Структура

```
NextGame-selfwork/
├── index.html, how-it-works.html, catalog.html, about.html, contact.html
├── quiz-1.html … quiz-6.html, results.html, no-match.html
├── data/data.json            — база 43 ігор
├── js/                       — data, main, catalog, quiz, widget, contact, plugins, motion, theme, qr, analytics
├── css/                      — style.css (токени й теми), tailwind.input.css → tailwind.css (збірка)
├── assets/                   — логотип, іконки й hero (ШІ-генерація, ЛР №3), шрифт Inter, бібліотеки
├── scripts/build-catalog.js  — генерація карток з data.json
├── .github/workflows/deploy.yml — CI/CD
├── vercel.json               — CSP та інші заголовки безпеки, кешування
└── tailwind.config.js, package.json, lighthouserc.json, robots.txt, sitemap.xml
```

## Запуск локально

```bash
npm install
npm run build:site   # data.json → картки каталогу, потім Tailwind CSS
npm run watch:css    # під час зміни класів
```

Сторінки відкриваються через Live Server у VS Code. Через `file://` браузер не дасть `fetch` прочитати `data/data.json`.

## CI/CD

`.github/workflows/deploy.yml` (GitHub Actions):

1. **CI** на кожен push і pull request у `main`: `npm ci`, збирання й перевірка, що згенеровані файли закомічено.
2. **CD** після push у `main`: Vercel CLI (`vercel pull` → `vercel build` → `vercel deploy --prebuilt --prod`).
3. **Lighthouse CI** по живому сайту: головна, каталог, результати, контакти.

Секрети репозиторію: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`. Автодеплой Vercel із Git вимкнено у `vercel.json`, тож сайт оновлює лише workflow.

## Стек

HTML5, Tailwind CSS 3 (Tailwind CLI), JavaScript (Vanilla JS), Swiper 11, Fancybox 5, Typed.js 2, AOS 2, qrcode-generator, GitHub Actions, Vercel, Lighthouse CI. ШІ-інструменти: Grok, Gemini, NotebookLM, Leonardo AI, Kling AI, GitHub Copilot, Claude.

## Історія проєкту

| ЛР | Що додано |
|---|---|
| 1–2 | аналіз ринку й аудиторії, SEO-стратегія (Grok, Claude, NotebookLM, Gemini) |
| 3 | логотип, іконки й hero-зображення, згенеровані ШІ |
| 4 | карта сайту, wireframe і UI Kit у Figma |
| 5–6 | семантична верстка, потім Tailwind CSS, 12 сторінок, Netlify |
| 7 | трейлери YouTube, карта Google Maps |
| 8 | Git, GitHub, GitHub Pages, Netlify |
| 9 | форма зворотного зв'язку з валідацією (окремий проєкт) |
| 10 | Swiper, Fancybox, Typed.js, AOS; Vercel |
| 11 | віджет «Коли я пройду гру?», QA-план |
| 12 | аудит Lighthouse (81 → 100), GitHub Actions, CSP |
| Самостійна | сторінка «Контакти» з формою, маскою телефону й надсиланням на пошту (Formspree), `data.json` + `fetch`, тема через `dark:`, Vercel Analytics |

## Автор

Андрій Комаричко, група ПП-26
