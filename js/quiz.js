/* NextGame — підбір ігор за відповідями квізу (results.html і no-match.html).
   Відповіді збирає js/main.js у sessionStorage («nextgame-quiz») на кроках quiz-1…quiz-6,
   ігри — з data/data.json (завантажує js/data.js через fetch + async/await).

   Як рахується Match %:
   1. Жорсткі умови — гра має їх виконати, інакше вона не підходить узагалі:
      кількість гравців (крок 1), платформа (крок 5), кросплей (крок 5), бюджет (крок 6).
   2. Бали за збіг (разом 100):
      жанр — 40, тривалість — 20, поріг входження — 20, «створена саме для такої кількості гравців» — 10,
      відгуки гравців у Steam — 10.
   «Точний збіг» — гра, що виконала всі жорсткі умови й набрала щонайменше MIN_MATCH балів.
   Якщо точних збігів немає, no-match.html підказує, яку одну відповідь змінити, щоб вони з'явились. */

(async function () {
	"use strict";

	const root = document.querySelector("[data-quiz-page]");
	if (!root || typeof NextGameData === "undefined") return;

	// База ігор: поки вона вантажиться, у заголовку видно «Підбираємо ігри…»
	let NEXTGAME_GAMES;
	try {
		({ games: NEXTGAME_GAMES } = await NextGameData.load());
	} catch (error) {
		const title = root.querySelector("[data-quiz-title], [data-nm-fix]");
		if (title) {
			title.textContent = error.message;
			title.setAttribute("role", "alert");
		}
		return;
	}
	const { gameCover } = NextGameData;
	const refreshMotion = (scope) => window.NextGameMotion?.refresh(scope);

	const PAGE = root.dataset.quizPage; // "results" або "no-match"
	const STORAGE_KEY = "nextgame-quiz";
	const MIN_MATCH = 60;

	// ===== Підписи відповідей (як на кроках квізу) =====
	const LABELS = {
		players: { solo: "Соло", duo: "Дуо", squad: "Компанія 3–5", party: "Велика компанія 6+" },
		genre: {
			action: "Екшн", rpg: "RPG", adventure: "Пригоди", shooter: "Шутери", strategy: "Стратегії", sim: "Симулятори",
			puzzle: "Головоломки", "racing-sport": "Гонки та спорт", horror: "Хорори", platformer: "Платформери",
			roguelike: "Roguelike", pvp: "PvP / онлайн-змагання", any: "Будь-який жанр",
		},
		length: { lt10: "До 10 годин", 20: "≈ 20 годин", 50: "≈ 50 годин", 100: "≈ 100 годин", gt150: "Понад 150 годин", any: "Тривалість не важлива" },
		depth: { casual: "«Сів і зіграв»", moderate: "Помірний поріг", hardcore: "Хардкор" },
		platform: { pc: "PC", playstation: "PlayStation", xbox: "Xbox", switch: "Switch", handheld: "Портативні ПК" },
		price: { free: "Безкоштовно", 500: "До 500 ₴", 1500: "До 1 500 ₴", 2500: "До 2 500 ₴", 4000: "До 4 000 ₴", any: "Ціна не важлива" },
	};
	// Жанр у реченні «Твій жанр — …»
	const GENRE_TEXT = {
		action: "екшн", rpg: "RPG", adventure: "пригоди", shooter: "шутери", strategy: "стратегії", sim: "симулятори",
		puzzle: "головоломки", "racing-sport": "гонки та спорт", horror: "хорори", platformer: "платформери",
		roguelike: "roguelike", pvp: "онлайн-змагання",
	};
	const PLAYERS_FOR = { solo: "гри наодинці", duo: "гри вдвох", squad: "компанії", party: "великої компанії" };
	const PLAYERS_CAN = { solo: "Можна грати самому", duo: "Можна грати вдвох", squad: "Підходить для компанії", party: "Підходить для великої компанії" };
	const DEPTH_ORDER = ["casual", "moderate", "hardcore"];
	const DEPTH_TEXT = { casual: "легкий поріг входження", moderate: "помірний поріг входження", hardcore: "глибока, складна система" };
	const BUDGETS = ["free", "500", "1500", "2500", "4000", "any"];
	const LENGTH_TARGET = { lt10: 7, 20: 20, 50: 50, 100: 100, gt150: 170 };

	// ===== Відповіді =====
	const readAnswers = () => {
		let saved = {};
		try {
			saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || {};
		} catch {
			saved = {};
		}
		// Останній крок відправляє форму методом GET — його відповідь є ще й в адресі
		new URLSearchParams(location.search).forEach((value, key) => {
			if (key.startsWith("ng-")) saved[key] = [value];
		});
		const list = (key) => (Array.isArray(saved[key]) ? saved[key] : []);
		const one = (key) => list(key)[0] || null;
		return {
			players: one("ng-players"),
			genres: list("ng-genre").filter((genre) => genre !== "any" || list("ng-genre").length === 1),
			length: one("ng-length"),
			depth: one("ng-depth"),
			platforms: list("ng-platform"),
			crossplay: list("ng-crossplay").includes("yes"),
			price: one("ng-price"),
		};
	};

	const saveAnswers = (answers) => {
		const data = {
			"ng-players": answers.players ? [answers.players] : [],
			"ng-genre": answers.genres,
			"ng-length": answers.length ? [answers.length] : [],
			"ng-depth": answers.depth ? [answers.depth] : [],
			"ng-platform": answers.platforms,
			"ng-crossplay": answers.crossplay ? ["yes"] : [],
			"ng-price": answers.price ? [answers.price] : [],
		};
		try {
			sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
		} catch {
			// сховище недоступне — нова відповідь діятиме лише до переходу на іншу сторінку
		}
	};

	const isEmpty = (a) => !a.players && !a.genres.length && !a.length && !a.depth && !a.platforms.length && !a.price;

	// ===== Жорсткі умови =====
	const HARD = {
		players: (game, a) => !a.players || game.modes.includes(a.players),
		platform: (game, a) => !a.platforms.length || a.platforms.some((p) => game.platforms.includes(p)),
		crossplay: (game, a) => !a.crossplay || game.crossplay,
		price: (game, a) => {
			if (!a.price || a.price === "any") return true;
			if (a.price === "free") return game.free;
			return game.free || game.price <= Number(a.price);
		},
	};
	const failedChecks = (game, a) => Object.keys(HARD).filter((key) => !HARD[key](game, a));

	// ===== Бали =====
	const wantedGenres = (a) => a.genres.filter((genre) => genre !== "any");

	const genreScore = (game, a) => {
		const wanted = wantedGenres(a);
		if (!wanted.length) return 40; // «Без різниці» або нічого не вибрано
		if (wanted.includes(game.genre[0])) return 40; // головний жанр гри
		return game.genre.some((genre) => wanted.includes(genre)) ? 32 : 0;
	};

	// 0…1: наскільки тривалість гри близька до обраної (у разах: удвічі довша — помітно гірше)
	const lengthFit = (game, a) => {
		if (!a.length || a.length === "any") return 1;
		if (!game.hours) return { lt10: 0.6, 20: 0.7, 50: 0.9, 100: 0.9, gt150: 0.9 }[a.length]; // без фіналу: грай скільки хочеш
		if (a.length === "lt10" && game.hours <= 10) return 1;
		if (a.length === "gt150" && game.hours >= 130) return 1;
		const ratio = Math.abs(Math.log(game.hours / LENGTH_TARGET[a.length]));
		return Math.max(0, 1 - ratio / Math.log(4));
	};

	const depthGap = (game, a) => (a.depth ? Math.abs(DEPTH_ORDER.indexOf(game.depth) - DEPTH_ORDER.indexOf(a.depth)) : 0);

	const ratingScore = (game) => {
		const percent = game.ratings.steam?.percent || 0;
		if (percent >= 95) return 10;
		if (percent >= 90) return 8;
		if (percent >= 85) return 7;
		if (percent >= 80) return 5;
		return 3;
	};

	const score = (game, a) => {
		const players = !a.players || game.best === a.players ? 10 : 6;
		return Math.round(genreScore(game, a) + lengthFit(game, a) * 20 + [20, 10, 0][depthGap(game, a)] + players + ratingScore(game));
	};

	// Ігри, що пройшли жорсткі умови, від найкращого збігу
	const ranked = (a) =>
		NEXTGAME_GAMES.filter((game) => failedChecks(game, a).length === 0)
			.map((game) => ({ game, match: score(game, a) }))
			.sort((x, y) => y.match - x.match || (y.game.ratings.steam?.percent || 0) - (x.game.ratings.steam?.percent || 0));

	const exactMatches = (a) => ranked(a).filter((item) => item.match >= MIN_MATCH);

	// ===== «Чому саме ця гра»: до 3 рядків, плюси й один мінус =====
	const reasons = (game, a) => {
		const plus = [];
		const minus = [];
		if (a.players) {
			plus.push(game.best === a.players ? `Створена для ${PLAYERS_FOR[a.players]}` : PLAYERS_CAN[a.players]);
		}
		const wanted = wantedGenres(a);
		const shared = game.genre.find((genre) => wanted.includes(genre));
		if (!wanted.length) plus.push(`Жанр: ${game.genreLabel.toLowerCase()}`);
		else if (shared) plus.push(`Твій жанр — ${GENRE_TEXT[shared]}`);
		else minus.push("Жанр не з твого списку");

		const platform = a.platforms.find((p) => game.platforms.includes(p));
		const where = platform ? `, є на ${LABELS.platform[platform]}` : "";
		const fit = lengthFit(game, a);
		if (!game.hours) plus.push(`Без фіналу — грай скільки хочеш${where}`);
		else if (!a.length || a.length === "any" || fit >= 0.7) {
			plus.push(a.length && a.length !== "any" ? `Вкладається в ${LABELS.length[a.length].toLowerCase()}${where}` : `≈ ${game.hours} год гри${where}`);
		} else {
			minus.push(game.hours > LENGTH_TARGET[a.length] ? `Довша, ніж ти обрав: ≈ ${game.hours} год` : `Коротша, ніж ти обрав: ≈ ${game.hours} год`);
		}

		const gap = depthGap(game, a);
		if (a.depth && gap === 0) plus.push(`Поріг входження — як ти хочеш`);
		else if (a.depth && gap > 0) {
			const harder = DEPTH_ORDER.indexOf(game.depth) > DEPTH_ORDER.indexOf(a.depth);
			minus.push(harder ? `Складніша: ${DEPTH_TEXT[game.depth]}` : `Простіша: ${DEPTH_TEXT[game.depth]}`);
		}
		if (game.free) plus.push("Безкоштовна");

		// Для «найближчих варіантів»: яку жорстку умову гра не виконує — це головний мінус
		const broken = failedChecks(game, a)[0];
		if (broken) {
			const wantedPlatforms = a.platforms.map((p) => LABELS.platform[p]).join(", ");
			minus.unshift({
				players: `Не розрахована на ${LABELS.players[a.players]?.toLowerCase()}`,
				platform: `Немає на ${wantedPlatforms}`,
				crossplay: "Без кросплею",
				price: `Дорожча за бюджет: ${priceText(game)}`,
			}[broken]);
		}

		const lines = plus.slice(0, minus.length ? 2 : 3).map((text) => ({ ok: true, text }));
		if (minus.length) lines.push({ ok: false, text: minus[0] });
		return lines;
	};

	// ===== Розмітка =====
	const escapeHtml = (text) =>
		String(text).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
	const priceText = (game) => (game.free ? "Безкоштовно" : `${game.price.toLocaleString("uk-UA")} ₴`);
	const SUBS = { gamepass: "Xbox Game Pass", psplus: "PlayStation Plus", eaplay: "EA Play" };
	const priceNote = (game) => {
		if (game.free) return "Гра безкоштовна";
		const subs = game.sub.map((key) => SUBS[key]).filter(Boolean);
		return subs.length ? `Також у ${subs.join(", ")}` : "Звичайна ціна в Steam";
	};

	// Магазини, де є гра: Steam — завжди, Epic і PlayStation Store — якщо гра там продається (data/data.json)
	const STORE_COLS = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" }; // повні назви класів — для Tailwind
	const storesOf = (game) =>
		[
			{ name: "Steam", full: "Steam", url: `https://store.steampowered.com/app/${game.id}/` },
			game.ratings.epic && { name: "Epic", full: "Epic Games Store", url: `https://store.epicgames.com/p/${game.ratings.epic.slug}` },
			game.ratings.playstation && { name: "PS Store", full: "PlayStation Store", url: `https://store.playstation.com/en-us/product/${game.ratings.playstation.id}` },
		].filter(Boolean);
	const storeButton = (store) =>
		`<a href="${store.url}" target="_blank" rel="noopener noreferrer" class="group/store inline-flex min-h-12 items-center justify-center gap-1.5 border border-brand bg-surface px-2 py-3 text-sm font-semibold leading-5 text-brand-soft transition duration-200 hover:-translate-y-0.5 hover:bg-primary hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright motion-reduce:transition-none">${store.name}<span class="sr-only"> — відкрити в ${store.full} (нова вкладка)</span><svg class="size-3.5 shrink-0 transition-transform duration-200 group-hover/store:-translate-y-0.5 group-hover/store:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg></a>`;

	const card = ({ game, match }, heading) => {
		const title = escapeHtml(game.title);
		const shops = storesOf(game);
		const lines = reasons(game, answers)
			.map(({ ok, text }) => `<li>${ok ? '<span class="text-accent-bright" aria-hidden="true">✓</span>' : '<span class="text-muted" aria-hidden="true">–</span>'} <span class="sr-only">${ok ? "Плюс: " : "Мінус: "}</span>${escapeHtml(text)}</li>`)
			.join("");
		// Обгортка [data-reveal] — поява при прокручуванні (js/motion.js), .ng-lift — картка «спливає» під курсором
		return `<div data-reveal class="flex"><article class="ng-lift flex w-full flex-col border border-line bg-surface">
			<div class="flex items-center justify-between bg-raised px-5 py-4">
				<span class="text-sm font-semibold leading-[17px] text-muted">${heading}</span>
				<span class="text-[32px] font-semibold leading-[39px] text-accent-bright"><span class="sr-only">Збіг ${match}%</span><span aria-hidden="true" data-count="${match}" data-count-suffix="%">${match}%</span></span>
			</div>
			<div class="h-1 bg-track" aria-hidden="true"><div class="match-bar__fill h-full bg-gradient-to-r from-brand to-accent-bright" style="width: ${match}%"></div></div>
			<div class="overflow-hidden border-b border-line">
				<img src="${gameCover(game)}" alt="Обкладинка гри ${title}" width="460" height="215" decoding="async" class="ng-lift__img aspect-[460/215] w-full bg-raised object-cover">
			</div>
			<div class="flex flex-auto flex-col gap-4 p-5">
				<h3 class="text-xl font-semibold leading-[26px] text-ink">${title}</h3>
				<div class="flex flex-wrap gap-1.5 text-[13px] leading-4 text-ink">
					<span class="border border-line bg-raised px-2.5 py-1.5">${escapeHtml(game.platformLabel)}</span>
					<span class="border border-line bg-raised px-2.5 py-1.5">${escapeHtml(game.modeLabel)}</span>
				</div>
				<p class="text-[13px] leading-[21px] text-muted">${escapeHtml(game.genreLabel)}<br>${game.hours ? `≈ ${game.hours} год (Main + Extras)` : "Без фіналу"} · ${DEPTH_TEXT[game.depth]}</p>
				<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
					<span class="text-lg font-semibold leading-[22px] text-ink">${priceText(game)}</span>
					<span class="text-[13px] leading-4 text-muted">${priceNote(game)}</span>
				</div>
				<div class="flex min-h-[124px] flex-col gap-2 border-t border-line pt-4">
					<h4 class="text-base font-semibold leading-[19px] text-ink">Чому саме ця гра</h4>
					<ul class="flex flex-col gap-0.5 text-sm leading-[22px] text-muted">${lines}</ul>
				</div>
				<div class="mt-auto flex flex-col gap-3">
					<div class="flex flex-col gap-2">
						<p class="text-xs font-semibold uppercase leading-4 tracking-[0.08em] text-muted">Купити в магазині</p>
						<div class="grid ${STORE_COLS[shops.length]} gap-2">${shops.map(storeButton).join("")}</div>
					</div>
					<button type="button" data-game-dialog data-steam="${game.id}" aria-haspopup="dialog" class="group inline-flex min-h-12 items-center justify-center gap-2 border border-line bg-page px-[18px] py-3 text-sm font-semibold leading-5 text-ink transition-colors duration-200 hover:border-brand-soft hover:text-brand-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright">
						<svg class="size-4 shrink-0 transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>
						Трейлер і оцінки<span class="sr-only"> гри ${title}</span>
					</button>
				</div>
			</div>
		</article></div>`;
	};

	const plural = (n, [one, few, many]) => {
		const mod10 = n % 10;
		const mod100 = n % 100;
		if (mod10 === 1 && mod100 !== 11) return one;
		if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
		return many;
	};

	// Чипи «Твої відповіді»; problem — ключ відповіді, що звужує вибір (підсвічується)
	const renderAnswers = (a, problem) => {
		const box = root.querySelector("[data-quiz-answers]");
		if (!box) return;
		const chips = [];
		const add = (key, text) => chips.push({ key, text });
		if (a.players) add("players", LABELS.players[a.players]);
		a.genres.forEach((genre) => add("genre", LABELS.genre[genre]));
		if (a.length) add("length", LABELS.length[a.length]);
		if (a.depth) add("depth", LABELS.depth[a.depth]);
		if (a.platforms.length) a.platforms.forEach((p) => add("platform", LABELS.platform[p]));
		else add("platform", "Будь-яка платформа");
		if (a.crossplay) add("crossplay", "Потрібен кросплей");
		if (a.price) add("price", LABELS.price[a.price]);
		box.innerHTML = chips
			.map(({ key, text }) => key === problem
				? `<li class="border border-danger bg-raised px-2.5 py-1.5 text-danger"><span class="sr-only">Звужує вибір: </span>${escapeHtml(text)}</li>`
				: `<li class="border border-line bg-raised px-2.5 py-1.5">${escapeHtml(text)}</li>`)
			.join("");
	};

	const answers = readAnswers();

	// Квіз ще не пройдено — показуємо запрошення замість порожньої добірки
	if (isEmpty(answers)) {
		root.querySelector("[data-quiz-empty]")?.classList.replace("hidden", "flex");
		root.querySelectorAll("[data-quiz-content]").forEach((section) => section.classList.add("hidden"));
		return;
	}

	// ===== results.html =====
	if (PAGE === "results") {
		const found = exactMatches(answers);
		if (!found.length) {
			location.replace("no-match.html");
			return;
		}
		renderAnswers(answers);
		const top = found.slice(0, 3);
		root.querySelector("[data-quiz-title]").textContent =
			top.length === 3 ? "3 найкращі збіги" : `${top.length} ${plural(top.length, ["точний збіг", "точні збіги", "точних збігів"])}`;
		root.querySelector("[data-quiz-total]").textContent =
			`Усього підходить ${found.length} ${plural(found.length, ["гра", "гри", "ігор"])} · відсортовано за Match %`;
		const cards = root.querySelector("[data-quiz-cards]");
		cards.innerHTML = top.map((item) => card(item, "Match")).join("");
		cards.setAttribute("data-reveal-group", ""); // картки з'являються по черзі
		refreshMotion(cards);
		return;
	}

	// ===== no-match.html: яку одну відповідь змінити =====
	if (PAGE === "no-match") {
		if (exactMatches(answers).length) {
			location.replace("results.html");
			return;
		}

		// Варіанти змін: кожен міняє рівно одну відповідь
		const options = [];
		const option = (key, change, text) => {
			const changed = { ...answers, ...change };
			const found = exactMatches(changed);
			if (found.length) options.push({ key, changed, found, text });
		};
		if (answers.crossplay) option("crossplay", { crossplay: false }, "Прибери вимогу кросплею");
		if (answers.price && answers.price !== "any") {
			const next = BUDGETS.slice(BUDGETS.indexOf(answers.price) + 1).find((budget) => exactMatches({ ...answers, price: budget }).length);
			if (next) option("price", { price: next }, `Зміни бюджет з «${LABELS.price[answers.price]}» на «${LABELS.price[next]}»`);
		}
		if (answers.platforms.length) {
			Object.keys(LABELS.platform)
				.filter((p) => !answers.platforms.includes(p))
				.forEach((p) => option("platform", { platforms: [...answers.platforms, p] }, `Додай платформу «${LABELS.platform[p]}»`));
		}
		if (answers.length && answers.length !== "any") {
			Object.keys(LABELS.length)
				.filter((value) => value !== answers.length)
				.forEach((value) => option("length", { length: value }, `Зміни тривалість з «${LABELS.length[answers.length]}» на «${LABELS.length[value]}»`));
		}
		if (wantedGenres(answers).length) option("genre", { genres: ["any"] }, "Познач у жанрах «Без різниці»");
		if (answers.depth) {
			DEPTH_ORDER.filter((value) => value !== answers.depth)
				.forEach((value) => option("depth", { depth: value }, `Зміни поріг входження з ${LABELS.depth[answers.depth]} на ${LABELS.depth[value]}`));
		}
		if (answers.players) {
			Object.keys(LABELS.players)
				.filter((value) => value !== answers.players)
				.forEach((value) => option("players", { players: value }, `Зміни кількість гравців з «${LABELS.players[answers.players]}» на «${LABELS.players[value]}»`));
		}

		// Найкраща підказка — та, після якої знайдені ігри найкраще відповідають ТВОЇМ відповідям
		// (середній бал трьох найкращих за початковими відповідями), а при рівності — що дає більше ігор.
		// Так «познач будь-який жанр» не переможе, якщо можна зберегти жанр і змінити, наприклад, бюджет.
		options.forEach((item) => {
			item.near = item.found
				.map(({ game }) => ({ game, match: Math.round(score(game, answers) * 0.9) }))
				.sort((x, y) => y.match - x.match)
				.slice(0, 3);
			item.quality = item.near.reduce((sum, { match }) => sum + match, 0) / item.near.length;
		});
		const best = options.reduce((top, item) => (!top || item.quality > top.quality || (item.quality === top.quality && item.found.length > top.found.length) ? item : top), null);
		renderAnswers(answers, best?.key);

		const countBox = root.querySelector("[data-nm-fix]");
		const near = root.querySelector("[data-nm-cards]");
		if (!best) {
			countBox.textContent = "Спробуй змінити кілька відповідей одразу — за поточними умовами в базі немає жодної гри.";
			root.querySelector("[data-nm-apply]").classList.add("hidden");
			root.querySelector("[data-nm-near]").classList.add("hidden");
			return;
		}
		const count = best.found.length;
		countBox.textContent = `${best.text} — і знайдеться ${count} ${plural(count, ["гра", "гри", "ігор"])}, що ${count === 1 ? "підходить" : "підходять"} за всіма іншими відповідями.`;
		const apply = root.querySelector("[data-nm-apply]");
		apply.textContent = `Показати ${count} ${plural(count, ["гру", "гри", "ігор"])}`;
		apply.addEventListener("click", (event) => {
			event.preventDefault();
			saveAnswers(best.changed);
			location.href = "results.html";
		});

		// Найближчі варіанти: ігри після цієї зміни, Match % — за твоїми початковими відповідями
		// з поправкою −10 % за одну невиконану умову
		const nearest = best.near;
		near.innerHTML = nearest.map((item) => card(item, "Близький збіг")).join("");
		near.setAttribute("data-reveal-group", "");
		refreshMotion(near);
		const low = Math.min(...nearest.map((item) => item.match));
		const high = Math.max(...nearest.map((item) => item.match));
		root.querySelector("[data-nm-range]").textContent = `Match ${low === high ? low : `${low}–${high}`}% · без одного фільтра`;
	}
})();
