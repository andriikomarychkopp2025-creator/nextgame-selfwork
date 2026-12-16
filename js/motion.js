/* NextGame — «рухомий» сайт без сторонніх бібліотек:
   1) [data-reveal] — блок плавно з'являється, коли доходить до екрана (IntersectionObserver).
      Значення атрибута — напрямок: "" або "up" (знизу), "left" (зліва), "scale" (збільшення).
      [data-reveal-group] — діти з [data-reveal] з'являються по черзі (затримка 90 мс).
      Коли блок у полі зору, він отримує клас .is-inview — від нього стартують анімації всередині
      (лінія кроків, смуги «воронки», галочки).
   2) [data-count] — число «набігає» від 0 до значення, коли потрапляє на екран.
   3) .ng-lift — картка «спливає» під курсором (CSS) і трохи нахиляється за мишкою (тут).

   Без JavaScript усе видно одразу: ховаємо лише ті блоки, які ще нижче екрана, і лише після запуску
   цього скрипта. Хто вимкнув анімації в системі (prefers-reduced-motion), бачить сторінку без руху. */
(function () {
	"use strict";

	const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	const root = document.documentElement;

	// ===== 2. Лічильники =====
	function runCounter(el) {
		if (el.dataset.counted) return;
		el.dataset.counted = "1";
		const target = Number(el.dataset.count);
		if (!Number.isFinite(target) || reduceMotion) return;
		const suffix = el.dataset.countSuffix || "";
		const duration = 1200;
		const start = performance.now();
		const tick = (now) => {
			const progress = Math.min((now - start) / duration, 1);
			const eased = 1 - Math.pow(1 - progress, 3); // ease-out: спершу швидко, наприкінці повільно
			el.textContent = Math.round(target * eased).toLocaleString("uk-UA") + suffix;
			if (progress < 1) requestAnimationFrame(tick);
		};
		el.textContent = "0" + suffix;
		requestAnimationFrame(tick);
	}

	// ===== 1. Поява при прокручуванні =====
	function show(el) {
		el.classList.remove("reveal-pending");
		el.classList.add("is-inview");
		el.querySelectorAll("[data-count]").forEach(runCounter);
		if (el.matches("[data-count]")) runCounter(el);
	}

	const observer =
		"IntersectionObserver" in window && !reduceMotion
			? new IntersectionObserver(
					(entries) => {
						entries.forEach((entry) => {
							if (!entry.isIntersecting) return;
							show(entry.target);
							observer.unobserve(entry.target);
						});
					},
					{ rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
				)
			: null;

	function observe(scope) {
		const items = (scope || document).querySelectorAll("[data-reveal], [data-count]");
		if (!observer) {
			items.forEach(show);
			return;
		}
		root.classList.add("motion");
		// Затримка для дітей групи: перший — одразу, далі кожен на 90 мс пізніше
		(scope || document).querySelectorAll("[data-reveal-group]").forEach((group) => {
			[...group.children].filter((child) => child.matches("[data-reveal]")).forEach((child, i) => {
				child.style.setProperty("--reveal-delay", i * 90 + "ms");
			});
		});
		items.forEach((el) => {
			if (el.classList.contains("is-inview")) return;
			const box = el.getBoundingClientRect();
			// Що вже на екрані під час завантаження — анімуємо одразу, не ховаючи наперед
			if (box.top < window.innerHeight * 0.92 && box.bottom > 0) {
				if (el.matches("[data-reveal]")) el.classList.add("reveal-pending");
				// Подвійний кадр: браузер спершу малює прихований стан, потім запускає перехід
				requestAnimationFrame(() => requestAnimationFrame(() => show(el)));
				return;
			}
			if (el.matches("[data-reveal]")) el.classList.add("reveal-pending");
			observer.observe(el);
		});
	}

	// ===== 3. Нахил карток за мишкою =====
	// Лише для миші (на сенсорних екранах наведення немає) і без prefers-reduced-motion
	function bindTilt(scope) {
		if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
		(scope || document).querySelectorAll(".ng-lift").forEach((card) => {
			if (card.dataset.tilt) return;
			card.dataset.tilt = "1";
			card.addEventListener("pointermove", (event) => {
				const box = card.getBoundingClientRect();
				const x = (event.clientX - box.left) / box.width - 0.5; // від -0,5 до 0,5
				const y = (event.clientY - box.top) / box.height - 0.5;
				card.style.setProperty("--ry", (x * 6).toFixed(2) + "deg");
				card.style.setProperty("--rx", (-y * 6).toFixed(2) + "deg");
			});
			card.addEventListener("pointerleave", () => {
				card.style.removeProperty("--rx");
				card.style.removeProperty("--ry");
			});
		});
	}

	observe(document);
	bindTilt(document);

	// Для карток, які з'являються пізніше (js/quiz.js малює їх після завантаження data/data.json)
	window.NextGameMotion = {
		refresh(scope) {
			observe(scope);
			bindTilt(scope);
		},
	};
})();
