/* NextGame — каталог: пошук за назвою, фільтри й сортування (catalog.html).
   Логіка фільтрів: усередині однієї групи — «АБО» (PC або Xbox),
   між групами — «І» (PC і RPG). Фільтри застосовуються одразу при зміні. */

// ===== Дані ігор =====
// База ігор — data/data.json; її завантажує js/data.js (fetch + async/await), ключ — Steam App ID (data-game на картці).
// Самі картки в catalog.html генерує scripts/build-catalog.js з того самого data.json, тож без JS їх теж видно.
const CATALOG_PAGE_SIZE = 12; // ігор на сторінці (те саме число в scripts/build-catalog.js)

// Підсумок Steam → значення фільтра «Відгуки в Steam»
const STEAM_LEVEL = {
	"Надзвичайно схвальні": "op",
	"Дуже схвальні": "vp",
	"Здебільшого схвальні": "positive",
	"Схвальні": "positive",
};

// Тривалість у годинах → значення фільтра «Час проходження» (межі як у кроці 3 квізу)
const lengthGroup = (hours) => {
	if (!hours) return "endless"; // онлайн-матчі, пісочниці — без фіналу
	if (hours <= 10) return "short";
	if (hours <= 30) return "medium";
	if (hours <= 75) return "long";
	return "epic";
};

// Пошук без урахування регістру й діакритики: «ragnarok» знайде «Ragnarök»
const normalize = (text) =>
	text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

document.addEventListener("DOMContentLoaded", async () => {
	const grid = document.getElementById("catalog-grid");
	const filters = document.getElementById("catalog-filters");
	const searchForm = document.getElementById("catalog-search");
	if (!grid || !filters || !searchForm) return;

	const searchInput = searchForm.querySelector('input[name="q"]');
	const countHeading = document.getElementById("catalog-count");
	const statusText = document.getElementById("catalog-status");
	const chips = document.getElementById("catalog-chips");
	const emptyBox = document.getElementById("catalog-empty");
	const shownText = document.getElementById("catalog-shown");
	const results = document.getElementById("catalog-results");
	const sortMenu = document.getElementById("sort-menu");

	// Чекаємо базу ігор. Якщо вона не завантажилась, картки (готовий HTML) лишаються на сторінці,
	// а фільтри й пошук вимикаємо і пояснюємо чому
	let gamesById;
	try {
		({ byId: gamesById } = await NextGameData.load());
	} catch (error) {
		const errorBox = document.getElementById("catalog-error");
		if (errorBox) {
			errorBox.textContent = `${error.message} Поки що пошук і фільтри не працюють, але всі ігри видно нижче.`;
			errorBox.classList.remove("hidden");
		}
		filters.querySelectorAll("input, select, button").forEach((control) => { control.disabled = true; });
		searchInput.disabled = true;
		return;
	}

	const cards = [...grid.querySelectorAll("article[data-game]")];
	const originalOrder = [...cards];
	let sortMode = "relevance";

	// Назви сортувань у меню → ключ
	const SORTS = {
		"За релевантністю": "relevance",
		"Спочатку дешевші": "price-asc",
		"Спочатку дорожчі": "price-desc",
		"Найкоротші": "hours-asc",
		"Найдовші": "hours-desc",
	};

	const gameOf = (card) => gamesById[card.dataset.game];
	const steamLevel = (card) => STEAM_LEVEL[gameOf(card)?.ratings?.steam?.label] || null;
	const pagesBox = document.getElementById("catalog-pages");
	const prevButton = document.getElementById("catalog-prev");
	const nextButton = document.getElementById("catalog-next");
	let page = 1;

	// Зчитуємо стан форми: { platform: ["pc"], genre: [...], ... }
	const readFilters = () => {
		const data = new FormData(filters);
		const state = {};
		for (const [name, value] of data.entries()) {
			if (name === "priceMin" || name === "priceMax") continue;
			(state[name] ||= []).push(value);
		}
		const toNumber = (v) => {
			const digits = String(v || "").replace(/\D/g, "");
			return digits ? Number(digits) : null;
		};
		state.priceMin = toNumber(data.get("priceMin"));
		state.priceMax = toNumber(data.get("priceMax"));
		state.query = normalize(searchInput.value);
		return state;
	};

	// Чи підходить гра під усі вибрані фільтри
	const matches = (card, state) => {
		const game = gameOf(card);
		if (!game) return true;
		const anyOf = (selected, values) => !selected || selected.some((v) => values.includes(v));

		if (state.query) {
			const haystack = normalize(`${game.title} ${game.aliases}`);
			if (!state.query.split(" ").every((word) => haystack.includes(word))) return false;
		}
		if (!anyOf(state.platform, game.platforms)) return false;
		if (!anyOf(state.genre, game.genre)) return false;
		if (!anyOf(state.mode, game.play)) return false;
		if (!anyOf(state.length, [lengthGroup(game.hours)])) return false;
		if (state.crossplay && !game.crossplay) return false;
		if (!anyOf(state.sub, game.sub)) return false;
		if (state.free && game.price !== 0) return false;
		if (state.priceMin !== null && game.price < state.priceMin) return false;
		if (state.priceMax !== null && game.price > state.priceMax) return false;
		// Мова: якщо вибрано кілька пунктів — потрібні всі (і субтитри, і озвучка)
		if (state.lang && !state.lang.every((v) => game.lang.includes(v))) return false;
		if (state.steam && !state.steam.includes("any") && !state.steam.includes(steamLevel(card))) return false;
		return true;
	};

	const sortCards = () => {
		const by = {
			"price-asc": (a, b) => gameOf(a).price - gameOf(b).price,
			"price-desc": (a, b) => gameOf(b).price - gameOf(a).price,
			// ігри без фіналу — наприкінці «Найкоротших» і на початку «Найдовших»
			"hours-asc": (a, b) => (gameOf(a).hours || Infinity) - (gameOf(b).hours || Infinity),
			"hours-desc": (a, b) => (gameOf(b).hours || Infinity) - (gameOf(a).hours || Infinity),
		}[sortMode];
		const ordered = [...originalOrder];
		return by ? ordered.sort(by) : ordered; // sort стабільний: при рівних цінах лишається початковий порядок
	};

	// Підпис активного фільтра для «чипа» — текст його мітки у формі
	const labelFor = (input) => input.closest("label")?.textContent.trim() || input.value;

	const plural = (n, [one, few, many]) => {
		const mod10 = n % 10;
		const mod100 = n % 100;
		if (mod10 === 1 && mod100 !== 11) return one;
		if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
		return many;
	};

	const chipClass =
		"inline-flex min-h-8 items-center gap-1.5 border border-brand bg-raised px-2.5 py-1.5 text-[13px] leading-4 text-brand-soft transition-colors duration-200 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright";

	// Підпис поточного набору чипів: якщо він не змінився, не перемальовуємо їх.
	// Інакше подія change (наприклад, з поля ціни при втраті фокусу) замінила б чип
	// просто під курсором, і клік по ньому «губився» б.
	let chipsKey = null;

	const renderChips = (state) => {
		const items = [];
		if (state.query) items.push({ text: `«${searchInput.value.trim()}»`, clear: () => (searchInput.value = "") });
		filters.querySelectorAll("input[type=checkbox]:checked").forEach((input) => {
			items.push({ text: labelFor(input), clear: () => (input.checked = false) });
		});
		const priceMin = filters.elements.priceMin;
		const priceMax = filters.elements.priceMax;
		if (state.priceMin !== null || state.priceMax !== null) {
			const from = state.priceMin !== null ? `від ${state.priceMin}` : "";
			const to = state.priceMax !== null ? `до ${state.priceMax}` : "";
			items.push({ text: `Ціна ${[from, to].filter(Boolean).join(" ")} ₴`, clear: () => { priceMin.value = ""; priceMax.value = ""; } });
		}

		const key = items.map((item) => item.text).join("|");
		if (key === chipsKey) return;
		chipsKey = key;

		chips.replaceChildren();
		if (!items.length) {
			chips.innerHTML = '<span class="py-1.5 px-2.5 bg-raised border border-brand text-[13px] leading-4 text-brand-soft">Усі ігри</span> <span class="text-[13px] leading-4 text-muted">Фільтри не вибрано</span>';
			return;
		}
		items.forEach((item) => {
			const button = document.createElement("button");
			button.type = "button";
			button.className = chipClass;
			button.innerHTML = `<span></span><span aria-hidden="true">✕</span>`;
			button.firstChild.textContent = item.text;
			button.setAttribute("aria-label", `Прибрати фільтр: ${item.text}`);
			button.addEventListener("click", () => {
				item.clear();
				update();
				// фокус на наступний чип або на поле пошуку, щоб не загубити його з клавіатури
				(chips.querySelector("button") || searchInput).focus();
			});
			chips.append(button);
		});
	};

	// Кнопки сторінок «1 2 3 4»
	const renderPages = (pageCount) => {
		pagesBox.replaceChildren();
		for (let number = 1; number <= pageCount; number += 1) {
			const button = document.createElement("button");
			button.type = "button";
			button.textContent = number;
			button.setAttribute("aria-label", `Сторінка ${number}`);
			if (number === page) button.setAttribute("aria-current", "page");
			button.className = "inline-flex size-11 items-center justify-center border border-line text-sm leading-[17px] text-muted transition-colors duration-200 hover:text-ink aria-[current=page]:border-brand aria-[current=page]:bg-brand aria-[current=page]:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright";
			button.addEventListener("click", () => goToPage(number));
			pagesBox.append(button);
		}
		prevButton.disabled = page <= 1;
		nextButton.disabled = page >= pageCount;
	};

	const update = ({ keepPage = false } = {}) => {
		if (!keepPage) page = 1; // нові фільтри — знову з першої сторінки
		const state = readFilters();
		const found = [];
		sortCards().forEach((card) => {
			if (matches(card, state)) found.push(card);
			grid.append(card); // переставляємо в DOM у порядку сортування
		});

		const total = cards.length;
		const visible = found.length;
		const pageCount = Math.max(1, Math.ceil(visible / CATALOG_PAGE_SIZE));
		page = Math.min(page, pageCount);
		const first = (page - 1) * CATALOG_PAGE_SIZE;
		const onPage = new Set(found.slice(first, first + CATALOG_PAGE_SIZE));
		cards.forEach((card) => {
			const show = onPage.has(card);
			card.hidden = !show;
			card.classList.toggle("hidden", !show);
		});

		countHeading.textContent = `Знайдено ${visible}`;
		statusText.textContent = `Знайдено ${visible} ${plural(visible, ["гру", "гри", "ігор"])}`;
		shownText.textContent = visible ? `Показано ${first + 1}–${first + onPage.size} з ${visible}` : `Показано 0 з ${total}`;
		emptyBox.classList.toggle("hidden", visible > 0);
		emptyBox.classList.toggle("flex", visible === 0);
		grid.classList.toggle("hidden", visible === 0);
		renderPages(visible ? pageCount : 0);
		renderChips(state);
	};

	const goToPage = (number) => {
		page = number;
		update({ keepPage: true });
		results.focus({ preventScroll: true }); // скрінрідер і клавіатура — на початок списку
		results.scrollIntoView({ behavior: "smooth", block: "start" });
	};
	prevButton.addEventListener("click", () => goToPage(page - 1));
	nextButton.addEventListener("click", () => goToPage(page + 1));

	// Події: зміна фільтрів, введення в пошук, кнопки форм
	filters.addEventListener("change", () => update());
	filters.addEventListener("input", (event) => {
		if (event.target.name === "priceMin" || event.target.name === "priceMax") update();
	});
	filters.addEventListener("reset", () => setTimeout(() => update())); // після того, як браузер очистить поля
	filters.addEventListener("submit", (event) => {
		event.preventDefault(); // Enter у полі ціни не перезавантажує сторінку
		update();
	});
	searchInput.addEventListener("input", () => update());
	searchForm.addEventListener("submit", (event) => {
		event.preventDefault();
		update();
	});
	document.querySelector("[data-catalog-reset]")?.addEventListener("click", () => {
		filters.reset();
		searchInput.value = "";
		searchInput.focus();
	});

	// Сортування: меню відкриває/закриває js/main.js, тут — сам порядок карток
	sortMenu?.addEventListener("click", (event) => {
		const option = event.target.closest("button");
		if (!option) return;
		sortMode = SORTS[option.textContent.trim()] || "relevance";
		update();
	});

	update();

	// Посилання «Детальніше про гру» зі сторінки результатів квізу: catalog.html#game-<id>
	// відкриває сторінку з цією грою і саме вікно «Детальніше» (його логіка — у js/main.js)
	const target = location.hash.match(/^#game-(\d+)$/);
	if (target && gamesById[target[1]]) {
		const card = document.getElementById(`game-${target[1]}`);
		const index = sortCards().filter((item) => matches(item, readFilters())).indexOf(card);
		if (index >= 0) {
			page = Math.floor(index / CATALOG_PAGE_SIZE) + 1;
			update({ keepPage: true });
		}
		card?.querySelector("[data-game-dialog]")?.click();
	}
});
