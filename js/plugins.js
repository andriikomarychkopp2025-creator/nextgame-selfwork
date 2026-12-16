/* NextGame — ЛР №10: ініціалізація JS-плагінів (ЛР10 — CDN, з ЛР12 — локальні копії в assets/vendor/).
   Swiper (слайдер), Fancybox (галерея), Typed.js (ефект друку: заголовок Hero і пошук у каталозі), AOS (анімація при скролі).
   Увесь код чекає на DOMContentLoaded, щоб розмітка вже була в DOM. */

document.addEventListener("DOMContentLoaded", () => {
	// Користувачам, які вимкнули анімації в системі, не показуємо друк і появу при скролі
	const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	// ===== Swiper: слайдер «Популярні ігри» =====
	if (typeof Swiper !== "undefined" && document.querySelector(".popular-swiper")) {
		new Swiper(".popular-swiper", {
			loop: true,                     // після останнього слайда — знову перший
			speed: 600,                     // тривалість перегортання, мс
			spaceBetween: 24,               // відступ між картками, px
			grabCursor: true,
			keyboard: { enabled: true },    // гортання стрілками клавіатури
			autoplay: {
				delay: 3500,                // пауза між перегортаннями, мс (3,5 с — як у методичці)
				disableOnInteraction: false, // після кліку автоплей продовжується
				pauseOnMouseEnter: true,    // пауза, поки курсор над слайдером
			},
			navigation: {
				prevEl: ".popular-prev",
				nextEl: ".popular-next",
			},
			pagination: {
				el: ".popular-pagination",
				clickable: true,
			},
			// Адаптивність: скільки карток видно на різній ширині екрана
			slidesPerView: 1,
			breakpoints: {
				640: { slidesPerView: 2 },
				1024: { slidesPerView: 3 },
			},
			a11y: {
				prevSlideMessage: "Попередня гра",
				nextSlideMessage: "Наступна гра",
				paginationBulletMessage: "Перейти до гри {{index}}",
				slideLabelMessage: "{{index}} з {{slidesLength}}",
			},
		});
	}

	// ===== Fancybox: галерея обкладинок =====
	// Усі посилання з data-fancybox="popular-games" — один альбом, між ними можна гортати.
	// ЛР12: бібліотека (~43 КіБ JS + 6 КіБ CSS) потрібна лише тоді, коли відкривають обкладинку,
	// тож вона більше не вантажиться разом зі сторінкою (Lighthouse: «невикористаний JavaScript»).
	// Файли підтягуються, щойно курсор чи фокус опиняється на обкладинці, а перший клік чекає на них.
	const galleryLinks = document.querySelectorAll('[data-fancybox="popular-games"]');
	const FANCYBOX_FILES = {
		css: {
			href: "assets/vendor/fancybox/fancybox.css",
			integrity: "sha384-qlUhevqmCF5AxtnfkF0zXJClBzA6GJuX/UrLejCfE61bBGt+zo/My0AJ+ojVmUSb",
		},
		js: {
			src: "assets/vendor/fancybox/fancybox.umd.js",
			integrity: "sha384-BodKYo5iRmFaqEaP1o8AAu9hCHqLvNhSWEg12QF1IjPnl1SgsrwQMSMKUB4POJ18",
		},
	};
	let fancyboxReady = false;
	let fancyboxLoading = null;

	const bindFancybox = () => {
		Fancybox.bind('[data-fancybox="popular-games"]', {
			Carousel: {
				transition: "fade",          // ефект переходу між зображеннями
			},
			Images: {
				zoom: true,                  // зум-анімація: картинка «виростає» з обкладинки (збільшення колесом і жестами вмикає Panzoom)
			},
			Thumbs: {
				type: "classic",             // мініатюри внизу
			},
			Toolbar: {
				display: {
					left: ["infobar"],
					middle: ["zoomIn", "zoomOut", "toggle1to1"],
					right: ["slideshow", "fullscreen", "close"],
				},
			},
			l10n: {
				CLOSE: "Закрити",
				NEXT: "Далі",
				PREV: "Назад",
				ZOOMIN: "Збільшити",
				ZOOMOUT: "Зменшити",
				TOGGLE_FULLSCREEN: "На весь екран",
				TOGGLE_SLIDESHOW: "Слайдшоу",
				TOGGLE_1_TO_1: "Реальний розмір",
			},
		});
	};

	// Підключає CSS і JS Fancybox один раз (з тими самими хешами SRI, що були в ЛР11)
	const loadFancybox = () => {
		if (fancyboxLoading) return fancyboxLoading;
		fancyboxLoading = new Promise((resolve, reject) => {
			const link = document.createElement("link");
			link.rel = "stylesheet";
			link.href = FANCYBOX_FILES.css.href;
			link.integrity = FANCYBOX_FILES.css.integrity;
			link.crossOrigin = "anonymous";
			document.head.appendChild(link);

			const script = document.createElement("script");
			script.src = FANCYBOX_FILES.js.src;
			script.integrity = FANCYBOX_FILES.js.integrity;
			script.crossOrigin = "anonymous";
			script.onload = () => {
				if (typeof Fancybox === "undefined") return reject(new Error("Fancybox не завантажився"));
				bindFancybox();
				fancyboxReady = true;
				resolve();
			};
			script.onerror = () => reject(new Error("Fancybox не завантажився"));
			document.body.appendChild(script);
		});
		return fancyboxLoading;
	};

	if (galleryLinks.length > 0) {
		galleryLinks.forEach((galleryLink) => {
			// Наведення або фокус — заздалегідь починаємо завантаження, щоб клік відкрив галерею без паузи
			galleryLink.addEventListener("pointerenter", () => loadFancybox().catch(() => {}), { once: true });
			galleryLink.addEventListener("focus", () => loadFancybox().catch(() => {}), { once: true });
			galleryLink.addEventListener("click", (event) => {
				if (fancyboxReady) return; // далі клік обробляє сам Fancybox
				event.preventDefault();
				loadFancybox()
					.then(() => galleryLink.click()) // повторний клік уже відкриває галерею
					.catch(() => { window.location.href = galleryLink.href; }); // запасний варіант: просто відкрити картинку
			});
		});
	}

	// ===== Typed.js: ефект друку в заголовку Hero =====
	if (typeof Typed !== "undefined" && document.getElementById("typed-text") && !reduceMotion) {
		new Typed("#typed-text", {
			strings: ["на вечір", "для компанії", "на вихідні", "до 500 ₴"],
			typeSpeed: 60,                   // швидкість друку, мс на символ
			backSpeed: 35,                   // швидкість стирання
			backDelay: 1800,                 // пауза перед стиранням
			startDelay: 400,
			loop: true,                      // повторювати список по колу
			cursorChar: "|",
		});
	}

	// ===== Typed.js: назви ігор друкуються в підказці пошуку (catalog.html) =====
	// attr: "placeholder" — Typed.js міняє не текст елемента, а атрибут placeholder поля.
	// Назви беремо з карток каталогу, тож нова гра в каталозі сама потрапить у підказку.
	const searchInput = document.getElementById("ng-search");
	if (typeof Typed !== "undefined" && searchInput && !reduceMotion) {
		const defaultPlaceholder = searchInput.placeholder; // «Назва гри»
		const titles = Array.from(document.querySelectorAll("[data-game-dialog]"))
			.map((button) => button.closest("article")?.querySelector("h3")?.textContent.trim())
			.filter(Boolean);

		if (titles.length > 0) {
			let searchTyped = null;
			const startTyping = () => {
				searchTyped = new Typed(searchInput, {
					strings: titles,
					attr: "placeholder",       // друкувати в placeholder, а не в value
					typeSpeed: 55,
					backSpeed: 25,
					backDelay: 1600,
					startDelay: 500,
					loop: true,
					shuffle: true,             // ігри щоразу в іншому порядку
					bindInputFocusEvents: false, // фокус обробляємо самі (нижче)
				});
			};
			startTyping();

			// Поки користувач у полі — анімацію зупинено і стоїть звичайна підказка «Назва гри»,
			// щоб текст не «бігав» під курсором. Вийшов з порожнього поля — друк починається знову.
			searchInput.addEventListener("focus", () => {
				if (searchTyped) searchTyped.destroy(); // destroy скасовує всі таймери Typed.js
				searchTyped = null;
				searchInput.placeholder = defaultPlaceholder;
			});
			searchInput.addEventListener("blur", () => {
				if (searchInput.value === "" && !searchTyped) startTyping();
			});
		}
	}

	// ===== AOS: поява елементів при прокручуванні =====
	if (typeof AOS !== "undefined") {
		AOS.init({
			duration: 700,                   // тривалість анімації, мс
			offset: 60,                      // за скільки px до появи на екрані стартувати
			once: true,                      // анімувати лише один раз
			disable: reduceMotion,
		});
	} else {
		// Якщо бібліотека не завантажилась, не лишаємо елементи прихованими
		document.querySelectorAll("[data-aos]").forEach((el) => el.removeAttribute("data-aos"));
	}
});
