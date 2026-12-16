/* NextGame — Vercel Web Analytics (самостійна робота).
   Скрипт /_vercel/insights/script.js віддає сам Vercel, коли в проєкті ввімкнено Analytics
   (Project → Analytics → Enable). Він рахує перегляди сторінок без cookies і без персональних даних.
   Підключаємо його лише на опублікованому сайті (*.vercel.app): на Live Server і в Lighthouse CI
   локально такого файлу немає, і запит дав би 404 у консолі.
   Файл з того самого домену, тож CSP (script-src 'self', connect-src 'self') його пропускає. */
(function () {
	"use strict";

	if (!location.hostname.endsWith(".vercel.app")) return;

	// Черга подій, поки основний скрипт вантажиться (так рекомендує документація Vercel)
	window.va = window.va || function () {
		(window.vaq = window.vaq || []).push(arguments);
	};

	const script = document.createElement("script");
	script.src = "/_vercel/insights/script.js";
	script.defer = true;
	document.head.appendChild(script);
})();
