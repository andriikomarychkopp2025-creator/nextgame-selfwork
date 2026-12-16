/* NextGame — спільний скрипт для всіх сторінок. */

// ===== Гамбургер-меню (до lg) =====
const menuToggle = document.getElementById("menu-toggle");
const mainMenu = document.getElementById("main-menu");

if (menuToggle && mainMenu) {
	const setMenu = (open) => {
		menuToggle.setAttribute("aria-expanded", String(open));
		menuToggle.setAttribute("aria-label", open ? "Закрити меню" : "Відкрити меню");
		mainMenu.classList.toggle("hidden", !open);
	};

	menuToggle.addEventListener("click", () => {
		setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
	});

	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
			setMenu(false);
			menuToggle.focus();
		}
	});
}

// ===== Перемикач теми: темна (основна) ↔ світла =====
// Тему на <html> (клас .dark) ставить js/theme.js у <head>; тут — кнопка в шапці та збереження вибору в localStorage.
const themeToggle = document.querySelector("[data-theme-toggle]");

if (themeToggle) {
	const themeLabel = themeToggle.querySelector("[data-theme-label]");
	const themeMeta = document.querySelector('meta[name="theme-color"]');

	const applyTheme = (theme) => {
		const isLight = theme === "light";
		// Клас .dark вмикає варіанти dark: у Tailwind і темну палітру CSS-змінних (css/style.css)
		document.documentElement.classList.toggle("dark", !isLight);

		// Текст кнопки описує дію: на яку тему перемкнеться сайт
		const label = isLight ? "Темна тема" : "Світла тема";
		themeLabel.textContent = label;
		themeToggle.title = label;
		// Колір панелі браузера на телефоні — під колір шапки
		if (themeMeta) themeMeta.content = isLight ? "#FFFFFF" : "#0E0C12";
	};

	applyTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");

	themeToggle.addEventListener("click", () => {
		const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
		applyTheme(next);
		try {
			localStorage.setItem("nextgame-theme", next);
		} catch {
			// сховище недоступне — тема діє до перезавантаження сторінки
		}
	});
}

// ===== Dropdown сортування (сторінка «Каталог») =====
const sortToggle = document.getElementById("sort-toggle");
const sortMenu = document.getElementById("sort-menu");
const sortLabel = document.getElementById("sort-label");

if (sortToggle && sortMenu && sortLabel) {
	const setSort = (open) => {
		sortToggle.setAttribute("aria-expanded", String(open));
		sortMenu.classList.toggle("hidden", !open);
	};

	sortToggle.addEventListener("click", () => {
		setSort(sortToggle.getAttribute("aria-expanded") !== "true");
	});

	// Вибір варіанта: позначаємо його і показуємо в кнопці
	sortMenu.addEventListener("click", (event) => {
		const option = event.target.closest("button");
		if (!option) return;
		sortMenu.querySelectorAll("button").forEach((button) => {
			button.setAttribute("aria-current", String(button === option));
		});
		sortLabel.textContent = option.textContent;
		setSort(false);
		sortToggle.focus();
	});

	// Клік поза меню або Escape закривають його
	document.addEventListener("click", (event) => {
		if (!sortToggle.parentElement.contains(event.target)) setSort(false);
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && sortToggle.getAttribute("aria-expanded") === "true") {
			setSort(false);
			sortToggle.focus();
		}
	});
}

// ===== Квіз: запам'ятовуємо відповіді між кроками =====
const quizForm = document.querySelector("form[data-quiz]");

if (quizForm) {
	const STORAGE_KEY = "nextgame-quiz";

	const loadAnswers = () => {
		try {
			return JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || {};
		} catch {
			return {};
		}
	};

	const saveAnswers = (answers) => {
		try {
			sessionStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
		} catch {
			// сховище недоступне — просто не запам'ятовуємо
		}
	};

	// Відновлюємо варіанти, обрані раніше
	const saved = loadAnswers();
	quizForm.querySelectorAll("input[type=radio], input[type=checkbox]").forEach((input) => {
		if (saved[input.name]) input.checked = saved[input.name].includes(input.value);
	});

	// Зберігаємо відповіді цього кроку (за кожної зміни і перед переходом далі)
	const saveStep = () => {
		const answers = loadAnswers();
		const names = new Set([...quizForm.querySelectorAll("input[name]")].map((input) => input.name));
		names.forEach((name) => {
			answers[name] = [...quizForm.querySelectorAll(`input[name="${name}"]:checked`)].map((input) => input.value);
		});
		saveAnswers(answers);
		return answers;
	};
	quizForm.addEventListener("change", saveStep);

	quizForm.addEventListener("submit", () => {
		const answers = saveStep();
		// Крок 2: якщо обрано лише PvP, крок «Тривалість» пропускаємо — у матчів немає «проходження»
		const genres = answers["ng-genre"];
		const isGenreStep = Boolean(quizForm.querySelector('input[name="ng-genre"]'));
		if (isGenreStep && genres && genres.length === 1 && genres[0] === "pvp") {
			answers["ng-length"] = ["any"];
			saveAnswers(answers);
			quizForm.action = "quiz-4.html";
		}
		// Підбір рахує js/quiz.js на results.html з цих збережених відповідей
	});
}

// ===== Вікно «Детальніше» (каталог, результати квізу): трейлер YouTube, оцінки й посилання на магазини =====
const gameDialog = document.getElementById("game-dialog");

if (gameDialog) {
	const dialogTitle = document.getElementById("game-dialog-title");
	const videoBox = gameDialog.querySelector("[data-dialog-video]");
	const steamLink = gameDialog.querySelector("[data-dialog-steam]");
	const epicLink = gameDialog.querySelector("[data-dialog-epic]");
	const playstationLink = gameDialog.querySelector("[data-dialog-playstation]");
	const dialogMeta = gameDialog.querySelector("[data-dialog-meta]");
	const dialogPrice = gameDialog.querySelector("[data-dialog-price]");
	const dialogSource = gameDialog.querySelector("[data-dialog-source]");
	const ratingsList = gameDialog.querySelector("[data-dialog-ratings]");
	const ratingsDate = gameDialog.querySelector("[data-dialog-ratings-date]");
	let lastOpener = null;

	// ===== Оцінки гравців у трьох магазинах (дані — data/data.json) =====
	// Українські форми множини: 1 відгук, 2 відгуки, 5 відгуків
	const plural = (n, [one, few, many]) => {
		const mod10 = n % 10;
		const mod100 = n % 100;
		if (mod10 === 1 && mod100 !== 11) return one;
		if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
		return many;
	};
	const formatNumber = (n) => n.toLocaleString("uk-UA");

	const ratingCard = (store, rating, link) => {
		if (!rating) {
			return `<li class="flex flex-col gap-1 border border-line bg-page p-3">
				<p class="text-xs font-semibold uppercase leading-[15px] tracking-wide text-muted">${store}</p>
				<p class="text-sm leading-5 text-muted">${link ? "Магазин ще не показує оцінку гравців" : "Немає в цьому магазині"}</p>
				${link ? `<a href="${link}" target="_blank" rel="noopener noreferrer" class="mt-auto inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-semibold leading-5 text-brand-soft transition-colors duration-200 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright">Сторінка гри<span class="sr-only"> у ${store} (відкриється в новій вкладці)</span><span aria-hidden="true">↗</span></a>` : ""}
			</li>`;
		}
		return `<li class="flex flex-col gap-1 border border-line bg-page p-3">
			<p class="text-xs font-semibold uppercase leading-[15px] tracking-wide text-muted">${store}</p>
			${rating}
			<a href="${link}" target="_blank" rel="noopener noreferrer" class="mt-auto inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-semibold leading-5 text-brand-soft transition-colors duration-200 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent-bright">
				Читати відгуки<span class="sr-only"> у ${store} (відкриється в новій вкладці)</span><span aria-hidden="true">↗</span>
			</a>
		</li>`;
	};

	const stars = (score) => `<p class="text-2xl font-bold leading-8 text-ink">${score.toLocaleString("uk-UA")} <span class="text-warning" aria-hidden="true">★</span><span class="text-sm font-normal text-muted"> з 5</span></p>`;

	const epicUrl = (epic) => `https://store.epicgames.com/p/${epic.slug}`;
	const playstationUrl = (playstation) => `https://store.playstation.com/en-us/product/${playstation.id}`;

	const renderRatings = (game) => {
		ratingsDate.textContent = "Дані магазинів станом на грудень 2026";
		const { steam, epic, playstation } = game.ratings;
		ratingsList.innerHTML = [
			ratingCard("Steam", steam && `
				<p class="text-2xl font-bold leading-8 text-ink">${steam.percent}%<span class="text-sm font-normal text-muted"> схвальних</span></p>
				<p class="text-[13px] leading-5 text-accent-bright">${steam.label}</p>
				<p class="text-xs leading-[15px] text-muted">${formatNumber(steam.count)} ${plural(steam.count, ["відгук", "відгуки", "відгуків"])} англійською</p>`,
				`https://store.steampowered.com/app/${game.id}/#app_reviews_hash`),
			ratingCard("Epic Games Store", epic?.score && `
				${stars(epic.score)}
				<p class="text-xs leading-[15px] text-muted">Оцінка гравців Epic</p>`,
				epic && epicUrl(epic)),
			ratingCard("PlayStation Store", playstation && `
				${stars(playstation.score)}
				<p class="text-xs leading-[15px] text-muted">${formatNumber(playstation.count)} ${plural(playstation.count, ["оцінка", "оцінки", "оцінок"])}</p>`,
				playstation && playstationUrl(playstation)),
		].join("");
	};

	// Вікно відкривається кнопкою «Детальніше» на картці; усі дані — з data/data.json за Steam App ID
	// (js/data.js завантажує файл один раз, тож тут await зазвичай миттєвий)
	const openGameDialog = async (button) => {
		if (typeof NextGameData === "undefined") return;
		let game;
		try {
			const { byId } = await NextGameData.load();
			game = byId[button.dataset.steam];
		} catch (error) {
			button.title = error.message; // база не завантажилась — вікно не відкриваємо, пояснюємо в підказці
			return;
		}
		if (!game) return;
		lastOpener = button;
		dialogTitle.textContent = game.title;
		dialogMeta.textContent = [game.platformLabel, game.modeLabel, game.genreLabel, game.hours ? `~${game.hours} год` : "без фіналу"].join(" · ");
		dialogPrice.textContent = game.free ? "Безкоштовно" : `${game.price.toLocaleString("uk-UA")} ₴`;
		steamLink.href = `https://store.steampowered.com/app/${game.id}/`;
		dialogSource.textContent = `Офіційний трейлер з YouTube-каналу ${game.videoSource}`;
		renderRatings(game);

		// Кнопки Epic і PlayStation Store: якщо гри в магазині немає — ховаємо кнопку
		const { epic, playstation } = game.ratings;
		epicLink.classList.toggle("hidden", !epic);
		if (epic) epicLink.href = epicUrl(epic);
		playstationLink.classList.toggle("hidden", !playstation);
		if (playstation) playstationLink.href = playstationUrl(playstation);

		// iframe створюємо лише під час відкриття, щоб сторінка каталогу не вантажила десятки плеєрів
		const frame = document.createElement("iframe");
		frame.src = `https://www.youtube-nocookie.com/embed/${game.video}`;
		frame.title = `Офіційний трейлер гри ${game.title} на YouTube`;
		frame.loading = "lazy";
		frame.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen";
		frame.referrerPolicy = "strict-origin-when-cross-origin";
		frame.className = "size-full border-0";
		videoBox.replaceChildren(frame);

		gameDialog.showModal();
	};

	// Один обробник на всю сторінку: кнопки є і в готових картках каталогу,
	// і в картках результатів, які js/quiz.js малює вже після цього скрипта
	document.addEventListener("click", (event) => {
		const button = event.target.closest("[data-game-dialog]");
		if (button) openGameDialog(button);
	});

	gameDialog.querySelectorAll("[data-dialog-close]").forEach((button) => {
		button.addEventListener("click", () => gameDialog.close());
	});

	// Клік по затемненому фону закриває вікно
	gameDialog.addEventListener("click", (event) => {
		if (event.target === gameDialog) gameDialog.close();
	});

	// Після закриття (кнопкою, фоном або Esc) прибираємо відео, щоб воно зупинилося, і повертаємо фокус
	gameDialog.addEventListener("close", () => {
		if (gameDialog.open) return; // вікно вже відкрили знову для іншої гри
		videoBox.replaceChildren();
		lastOpener?.focus();
	});
}

// ===== Hero: геймпад злегка зміщується за мишкою (лише ПК з мишкою) =====
// Записуємо зсув у CSS-змінні, а рух робить CSS (css/style.css, .hero::after).
const heroSection = document.querySelector(".hero");
if (heroSection && window.matchMedia("(pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
	heroSection.addEventListener("pointermove", (event) => {
		const rect = heroSection.getBoundingClientRect();
		const x = (event.clientX - rect.left) / rect.width - 0.5;  // від −0,5 до 0,5
		const y = (event.clientY - rect.top) / rect.height - 0.5;
		heroSection.style.setProperty("--hero-shift-x", (x * 16).toFixed(1) + "px"); // до ±8 px
		heroSection.style.setProperty("--hero-shift-y", (y * 10).toFixed(1) + "px"); // до ±5 px
	});
	heroSection.addEventListener("pointerleave", () => {
		heroSection.style.setProperty("--hero-shift-x", "0px");
		heroSection.style.setProperty("--hero-shift-y", "0px");
	});
}
