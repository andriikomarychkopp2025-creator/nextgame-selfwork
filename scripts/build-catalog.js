/* NextGame — генерує картки каталогу в catalog.html з єдиної бази js/games-data.js.
   Запуск: npm run build:catalog (перед npm run build:css, бо Tailwind шукає класи і в цих картках).
   Картки — звичайний HTML між мітками <!-- games:start --> і <!-- games:end -->: їх бачать
   пошуковики й скрінрідери навіть без JavaScript, а js/catalog.js лише фільтрує й гортає сторінки. */

const fs = require("fs");
const path = require("path");
const { NEXTGAME_GAMES, gameCover } = require("../js/games-data.js");

const ROOT = path.join(__dirname, "..");
const CATALOG = path.join(ROOT, "catalog.html");
const PAGE_SIZE = 12; // скільки карток на сторінці каталогу (те саме число в js/catalog.js)

const escapeHtml = (text) =>
	String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

// 1699 → «1 699 ₴» (вузький нерозривний пробіл, як у toLocaleString("uk-UA"))
const formatPrice = (game) => (game.free ? "Безкоштовно" : `${game.price.toLocaleString("uk-UA")} ₴`);
const formatHours = (game) => (game.hours ? `~${game.hours} год` : "без фіналу");

const card = (game, index) => {
	const title = escapeHtml(game.title);
	const hidden = index >= PAGE_SIZE ? " hidden" : ""; // до запуску JS видно першу сторінку
	return `					<article id="game-${game.id}" data-game="${game.id}" class="flex flex-col border border-line bg-surface transition-colors duration-200 hover:border-brand-soft${hidden}">
						<img src="${gameCover(game)}" alt="Обкладинка гри ${title}" width="460" height="215" loading="lazy" decoding="async" class="aspect-[460/215] w-full border-b border-line bg-raised object-cover">
						<div class="flex flex-auto flex-col items-start gap-3 p-4">
							<h3 class="text-xl font-semibold leading-[26px] text-ink">${title}</h3>
							<ul aria-label="Платформи та режим гри" class="flex flex-col items-start gap-1.5">
								<li class="border border-line bg-raised px-1.5 py-1 text-xs leading-[15px] text-muted">${escapeHtml(game.platformLabel)}</li>
								<li class="border border-line bg-raised px-1.5 py-1 text-xs leading-[15px] text-muted">${escapeHtml(game.modeLabel)}</li>
							</ul>
							<p class="text-[13px] leading-[19.5px] text-muted">${escapeHtml(game.genreLabel)} · ${formatHours(game)}</p>
							<p class="text-base font-semibold leading-[19px] text-ink">${formatPrice(game)}</p>
							<button type="button" data-game-dialog data-steam="${game.id}" aria-haspopup="dialog" class="mt-auto inline-flex min-h-12 items-center justify-center border border-line bg-page px-[18px] py-3 text-sm font-semibold leading-5 text-ink transition-colors duration-200 hover:border-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright">Детальніше<span class="sr-only"> про ${title}</span></button>
						</div>
					</article>`;
};

let html = fs.readFileSync(CATALOG, "utf8");
const start = "<!-- games:start -->";
const end = "<!-- games:end -->";
const from = html.indexOf(start);
const to = html.indexOf(end);
if (from < 0 || to < 0) throw new Error("У catalog.html немає міток <!-- games:start --> / <!-- games:end -->");

const cards = NEXTGAME_GAMES.map(card).join("\n");
html = html.slice(0, from + start.length) + "\n" + cards + "\n\t\t\t\t\t" + html.slice(to);

// Лічильники до запуску JS: «Знайдено 43», «Показано 1–12 з 43»
const total = NEXTGAME_GAMES.length;
html = html
	.replace(/(<h2 id="catalog-count"[^>]*>)[^<]*(<)/, `$1Знайдено ${total}$2`)
	.replace(/(<span id="catalog-shown"[^>]*>)[^<]*(<)/, `$1Показано 1–${Math.min(PAGE_SIZE, total)} з ${total}$2`);

fs.writeFileSync(CATALOG, html);
console.log(`catalog.html: ${total} карток`);
