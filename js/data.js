/* NextGame — завантаження бази ігор (самостійна робота).
   Контент винесено в окремий файл data/data.json; сторінки отримують його через fetch + async/await.
   Користуються: каталог (js/catalog.js), вікно «Детальніше» (js/main.js), результати квізу (js/quiz.js).

   NextGameData.load() повертає один і той самий Promise на всю сторінку, тож файл качається один раз,
   хоч його просять три скрипти. Помилка мережі чи пошкоджений JSON не ламають сторінку:
   load() відхиляє Promise з людським повідомленням, а кожен скрипт показує його у своєму блоці. */

const NextGameData = (() => {
	"use strict";

	const URL = "data/data.json";
	let request = null;

	// Обкладинка: локальна (ЛР10–11) або банер зі Steam CDN
	const gameCover = (game) =>
		game.cover || `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${game.id}/header.jpg`;

	// Мінімальна перевірка структури: без цих полів картки, фільтри й квіз не працюватимуть
	const REQUIRED = ["id", "title", "platforms", "genre", "modes", "depth", "price", "ratings"];
	const isGame = (item) => item && typeof item === "object" && REQUIRED.every((key) => key in item);

	async function fetchData() {
		let response;
		try {
			response = await fetch(URL, { headers: { Accept: "application/json" } });
		} catch (error) {
			throw new Error("Немає з'єднання з сервером. Перевірте інтернет і оновіть сторінку.", { cause: error });
		}
		if (!response.ok) {
			throw new Error(`Не вдалося завантажити базу ігор (код ${response.status}). Оновіть сторінку трохи згодом.`);
		}

		let json;
		try {
			json = await response.json();
		} catch (error) {
			throw new Error("База ігор пошкоджена: файл не є коректним JSON.", { cause: error });
		}

		const games = Array.isArray(json?.games) ? json.games.filter(isGame) : [];
		if (!games.length) throw new Error("База ігор порожня.");

		return {
			meta: json.meta || {},
			games,
			byId: Object.fromEntries(games.map((game) => [String(game.id), game])),
		};
	}

	return {
		load() {
			// Якщо запит упав, наступний виклик спробує ще раз
			request ??= fetchData().catch((error) => {
				request = null;
				throw error;
			});
			return request;
		},
		gameCover,
	};
})();
