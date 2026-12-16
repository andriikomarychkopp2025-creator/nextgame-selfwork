/* Дизайн-токени NextGame для Tailwind CSS.
   ЛР12: замість Play CDN (компілятор у браузері, ~124 КіБ JS) стилі збирає Tailwind CLI:
   npm run build:css → css/tailwind.css (лише класи, які справді є в HTML і JS).
   Імена кольорів стають класами: bg-surface, text-muted, border-line, bg-primary тощо.
   Самі значення лежать у CSS-змінних (css/style.css): у темній темі одні, у світлій — інші,
   тож перемикач теми міняє кольори всього сайту без зміни класів.
   <alpha-value> дозволяє прозорість: bg-chrome/80, shadow-primary/30. */
const themeColor = (name) => `rgb(var(--ng-${name}) / <alpha-value>)`;

const nextGameConfig = {
	// Самостійна: темна тема — клас .dark на <html> (js/theme.js, перемикач у шапці) → варіанти dark: у класах
	darkMode: "class",
	// Де шукати класи: усі сторінки і скрипти, що вставляють розмітку (catalog.js, quiz.js, widget.js, scripts/build-catalog.js)
	content: ["./*.html", "./js/**/*.js", "./scripts/**/*.js"],
	theme: {
		extend: {
			colors: {
				page: themeColor("page"),         // фон сторінки
				chrome: themeColor("chrome"),     // шапка і підвал
				surface: themeColor("surface"),   // картки й панелі
				raised: themeColor("raised"),     // підняті елементи, теги, поля
				line: {
					DEFAULT: themeColor("line"),  // рамки
					soft: themeColor("line-soft"), // світлі рамки іконок
				},
				track: themeColor("track"),       // неактивні поділки шкал (квіз)
				ink: themeColor("ink"),           // основний текст
				subtle: themeColor("subtle"),     // виділений текст у підказках квізу
				muted: themeColor("muted"),       // другорядний текст
				primary: {
					DEFAULT: themeColor("primary"),      // головні кнопки
					dark: themeColor("primary-dark"),    // стан active
				},
				brand: {
					DEFAULT: themeColor("brand"),        // логотип, обраний варіант
					soft: themeColor("brand-soft"),      // акцентний текст і посилання
				},
				accent: {
					DEFAULT: themeColor("accent"),       // бірюзовий акцент
					bright: themeColor("accent-bright"), // рамка фокусу, позитивні значення
				},
				danger: themeColor("danger"),
				warning: themeColor("warning"),
			},
			fontFamily: {
				sans: ["Inter", "system-ui", "sans-serif"],
			},
		},
	},
};

module.exports = nextGameConfig;
