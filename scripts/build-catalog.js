/* NextGame — генерує розмітку з єдиної бази data/data.json (той самий файл сайт завантажує через fetch):
   - картки каталогу в catalog.html;
   - слайдер «Популярні ігри» на головній (12 ігор з найбільшою кількістю відгуків у Steam);
   - список ігор калькулятора «Коли я пройду гру?» на головній (усі ігри, що мають фінал);
   - вікно «Трейлер і оцінки» на сторінках результатів — копія вікна з catalog.html, щоб не було двох версій.
   Запуск: npm run build:catalog (перед npm run build:css, бо Tailwind шукає класи і в цій розмітці).
   Картки — звичайний HTML між мітками <!-- games:start --> і <!-- games:end -->: їх бачать
   пошуковики й скрінрідери навіть без JavaScript, а js/catalog.js лише фільтрує й гортає сторінки. */

const fs = require("fs");
const path = require("path");
const { games: NEXTGAME_GAMES } = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "data.json"), "utf8"));
const gameCover = (game) => game.cover || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.id}/header.jpg`;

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
	return `					<article id="game-${game.id}" data-game="${game.id}" class="ng-lift flex flex-col border border-line bg-surface transition-colors duration-200 hover:border-brand-soft${hidden}">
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

// ===== Головна сторінка =====
const INDEX = path.join(ROOT, "index.html");
const POPULAR_COUNT = 12;
const STEAM_CDN = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps";

// Вставляє розмітку між <!-- name:start --> і <!-- name:end -->, зберігаючи відступ мітки
const fillBetween = (source, name, markup, file) => {
	const startMark = `<!-- ${name}:start -->`;
	const endMark = `<!-- ${name}:end -->`;
	const a = source.indexOf(startMark);
	const b = source.indexOf(endMark);
	if (a < 0 || b < 0) throw new Error(`У ${file} немає міток ${startMark} / ${endMark}`);
	const indent = source.slice(source.lastIndexOf("\n", b) + 1, b);
	return source.slice(0, a + startMark.length) + "\n" + markup + "\n" + indent + source.slice(b);
};

// 2 660 258 → «2,7 млн», 37 771 → «38 тис.»
const formatCount = (count) =>
	count >= 1e6
		? `${(count / 1e6).toLocaleString("uk-UA", { maximumFractionDigits: 1 })} млн`
		: `${Math.round(count / 1e3).toLocaleString("uk-UA")} тис.`;

// Популярні — за кількістю відгуків у Steam (скільки людей грали й лишили відгук).
// Слайд — <div>, бо Swiper додає йому role="group", а для <article> ця роль недопустима; картка всередині — <article>
const popular = [...NEXTGAME_GAMES].sort((a, b) => b.ratings.steam.count - a.ratings.steam.count).slice(0, POPULAR_COUNT);

const slide = (game, index) => {
	const title = escapeHtml(game.title);
	const steam = game.ratings.steam;
	const imgLoading = index === 0 ? 'fetchpriority="high"' : 'loading="lazy"';
	const caption = escapeHtml(`${game.title} — ${game.genreLabel} · ${formatHours(game)} · ${formatPrice(game)}`);
	return `\t\t\t\t\t\t<div class="swiper-slide">
							<article class="ng-lift flex h-full flex-col border border-line bg-surface">
								<a href="${gameCover(game)}" data-fancybox="popular-games" data-caption="${caption}" class="group relative block overflow-hidden border-b border-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright focus-visible:outline-offset-[-3px]">
									<img src="${gameCover(game)}" alt="Обкладинка гри ${title}" width="460" height="215" ${imgLoading} decoding="async" class="ng-lift__img aspect-[460/215] w-full bg-raised object-cover">
									<span class="absolute left-3 top-3 bg-chrome/85 px-2 py-1 text-xs font-semibold leading-4 text-ink">#${index + 1}</span>
									<span class="sr-only">: відкрити в галереї</span>
								</a>
								<div class="flex flex-auto flex-col items-start gap-2 p-4">
									<h3 class="text-xl font-semibold leading-[26px] text-ink">${title}</h3>
									<p class="text-[13px] leading-[19.5px] text-muted">${escapeHtml(game.genreLabel)} · ${formatHours(game)}</p>
									<p class="text-xs leading-[15px] text-muted">${escapeHtml(game.platformLabel)}</p>
									<p class="text-xs leading-[15px] text-accent-bright">${steam.percent}% схвальних · ${formatCount(steam.count)} відгуків у Steam</p>
									<div class="mt-auto flex w-full items-center justify-between gap-3 pt-2">
										<p class="text-base font-semibold leading-[19px] text-ink">${formatPrice(game)}</p>
										<a href="catalog.html#game-${game.id}" class="inline-flex min-h-11 items-center text-sm font-semibold text-brand-soft underline underline-offset-[3px] transition-colors duration-200 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright">Детальніше<span class="sr-only"> про ${title}</span></a>
									</div>
								</div>
							</article>
						</div>`;
};

// Калькулятор: лише ігри з фіналом, за абеткою; за замовчуванням обрано «Відьмака 3»
const DEFAULT_GAME = 292030;
const finite = NEXTGAME_GAMES.filter((game) => game.hours).sort((a, b) => a.title.localeCompare(b.title, "en"));
const thumb = (game) => (game.cover ? game.cover.replace(/\.webp$/, "-thumb.webp") : `${STEAM_CDN}/${game.id}/capsule_sm_120.jpg`);

const option = (game) => {
	const title = escapeHtml(game.title);
	const selected = game.id === DEFAULT_GAME;
	return `\t\t\t\t\t\t\t\t<li role="option" data-value="${game.id}" data-title="${title}" data-hours="${game.hours}" data-cover="${gameCover(game)}" data-aliases="${escapeHtml((game.aliases || "").toLowerCase())}" aria-selected="${selected}" class="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm leading-5 text-ink aria-selected:text-brand-soft">
									<img src="${thumb(game)}" alt="" width="46" height="22" loading="lazy" decoding="async" class="h-[22px] w-[46px] shrink-0 bg-raised object-cover">
									<span class="flex-auto">${title}</span><span class="shrink-0 text-xs text-muted">~${game.hours} год</span>
								</li>`;
};

let index = fs.readFileSync(INDEX, "utf8");
index = fillBetween(index, "popular", popular.map(slide).join("\n"), "index.html");
index = fillBetween(index, "playtime", finite.map(option).join("\n"), "index.html");
const defaultGame = NEXTGAME_GAMES.find((game) => game.id === DEFAULT_GAME);
index = index
	.replace(/(<input id="pt-game"[^>]*?value=")[^"]*(")/, `$1${escapeHtml(defaultGame.title)}$2`)
	.replace(/(<img data-pt="cover" src=")[^"]*(")/, `$1${gameCover(defaultGame)}$2`);
fs.writeFileSync(INDEX, index);
console.log(`index.html: слайдер — ${popular.length}, калькулятор — ${finite.length} ігор`);

// Кількість ігор у текстах сторінок (<span data-games-total>43</span>)
for (const file of ["about.html", "how-it-works.html"]) {
	const target = path.join(ROOT, file);
	const page = fs.readFileSync(target, "utf8");
	const updated = page.replace(/(data-games-total[^>]*>)\d+/g, `$1${total}`).replace(/(data-count=")\d+("[^>]*data-games-total)/g, `$1${total}$2`);
	if (updated !== page) fs.writeFileSync(target, updated);
}

// ===== Вікно «Трейлер і оцінки» на сторінках результатів =====
const dialogFrom = html.indexOf('<dialog id="game-dialog"');
const dialogTo = html.indexOf("</dialog>", dialogFrom) + "</dialog>".length;
if (dialogFrom < 0) throw new Error("У catalog.html немає <dialog id=\"game-dialog\">");
const dialogMarkup = "\t\t" + html.slice(dialogFrom, dialogTo);
for (const file of ["results.html", "no-match.html"]) {
	const target = path.join(ROOT, file);
	const page = fs.readFileSync(target, "utf8");
	fs.writeFileSync(target, fillBetween(page, "game-dialog", dialogMarkup, file));
}
console.log("results.html, no-match.html: вікно «Трейлер і оцінки»");
