/* NextGame — ЛР12: QR-код з адресою сайту на сторінці «Про нас».
   Бібліотека qrcode-generator 1.4.4 (MIT, assets/vendor/qrcode/) малює код як SVG,
   тож він чіткий на будь-якому екрані й не потребує окремої картинки.
   Адресу беремо з location.origin: на продакшні це https://nextgame-selfwork.vercel.app,
   на прев'ю-деплої — адреса прев'ю, тож код завжди веде на ту версію, яку зараз відкрито. */
(function () {
	"use strict";

	const box = document.querySelector("[data-qr-code]");
	if (!box || typeof qrcode === "undefined") return; // немає блоку або бібліотека не завантажилась

	const url = location.origin + "/";
	const qr = qrcode(0, "M"); // 0 — розмір (версію) коду підбирає бібліотека; M — відновлення ~15 % пошкоджених даних
	qr.addData(url);
	qr.make();

	// Розмітку SVG генерує сама бібліотека з нашої ж адреси, тож innerHTML тут безпечний
	box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
	const svg = box.querySelector("svg");
	if (svg) svg.setAttribute("aria-hidden", "true"); // для скрінрідера опис дає role="img" на контейнері

	// Поруч із кодом — та сама адреса текстовим посиланням (якщо камера не зчитає QR)
	const link = document.querySelector("[data-qr-url]");
	if (link) {
		link.href = url;
		link.textContent = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
	}
})();
