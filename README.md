[README (2).md](https://github.com/user-attachments/files/35688362/README.2.md)
Локально: скачайте проект и откройте index.html в браузере. Для работы кнопки копирования лучше использовать локальный сервер (например, расширение Live Server в VS Code) или GitHub Pages.

Развёртывание на GitHub Pages: Settings → Pages → Branch: main → / (root) → Save.
<h1 align="center">💱 Конвертер валют</h1>

<p align="center">
  Простой и быстрый веб-конвертер валют с актуальными курсами.<br>
  Работает прямо в браузере, без сервера и без регистрации.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/GitHub%20Pages-online-brightgreen?logo=github" alt="GitHub Pages">
  <img src="https://img.shields.io/badge/API%20key-не%20нужен-8080ff" alt="Без API-ключа">
</p>

<p align="center">
  <a href="https://akylbekovaaiturgan.github.io/CunvertPr/"><b>▶ Открыть демо</b></a>
</p>

---

## ✨ Возможности

| | |
|---|---|
| 🔁 **Двусторонняя конвертация** | можно вводить и сумму, и результат |
| 🌍 **20 валют** | включая KGS, KZT, UZS, RUB, USD, EUR |
| ⇄ **Обмен валют** | одна кнопка меняет «из» и «в» местами |
| ⚡ **Быстрые суммы** | 10 · 100 · 500 · 1000 |
| 📊 **Сравнение** | сумма сразу в USD, EUR, KGS и RUB |
| 📋 **Копирование** | кнопка «Копировать результат» |
| 💾 **Кеш на 1 час** | сохранённые курсы при ошибке сети |
| 📱 **Адаптивный дизайн** | телефоны и планшеты |

## 🛠 Технологии

- **HTML5**: структура страницы
- **CSS3**: Grid, Flexbox, переменные, media-запросы
- **JavaScript (ES6+)**: без фреймворков и библиотек
- **Браузерные API**: Fetch, `localStorage`, `Intl.NumberFormat`, Clipboard

## 📁 Структура проекта

```
project/
├── index.html   # структура страницы
├── style.css    # оформление и адаптив
└── script.js    # логика, API, кеш
```

## ⚙️ Как работает

1. При открытии страницы скрипт загружает курсы с USD в качестве базы.
2. Курсы сохраняются в `localStorage` на 1 час.
3. Любая пара считается по формуле: `сумма × rates[to] / rates[from]`.
4. При ошибке сети показываются сохранённые курсы или понятное сообщение.

## 🧩 Описание кода

### `index.html`
Карточка конвертера: заголовок, поля «Сумма» и «Результат», выбор валют, кнопка обмена, блок итога и строка с курсом.

### `style.css`
- Цвета и размеры вынесены в CSS-переменные (`--accent`, `--blue`, `--panel`).
- Раскладка на Grid и Flexbox: валюты в одной строке, быстрые суммы в 4 колонки.
- Адаптив: правила для экранов до 480px и до 340px.

### `script.js`

| Функция | Что делает |
|---|---|
| `loadRates()` | Берёт курсы из кеша или API, обрабатывает ошибки |
| `getRate(from, to)` | Считает курс пары: `rates[to] / rates[from]` |
| `render(source)` | Пересчитывает значения в обе стороны, обновляет итог, курс и сравнение |
| `parseAmount()` | Очищает ввод (пробелы, запятая → точка), отсеивает неверные значения |
| `nf()`, `digitsFor()` | Форматируют числа: больше знаков для малых сумм, без `1e+20` для больших |
| `renderQuickAmounts()` | Рисует кнопки быстрых сумм |
| `renderMultiCompare()` | Показывает сумму в USD, EUR, KGS и RUB |
| `createCopyButton()` | Копирует результат и показывает «Скопировано ✓» |
| `swapCurrencies()` | Меняет валюты местами |
| `init()` | Запускает приложение и подключает обработчики событий |

Защита от ошибок: ограничение суммы до `1e15`, отдельные сообщения при сбое сети, ошибке сервера и неверном JSON.

## 🔌 API

Используется бесплатный [ExchangeRate-API](https://www.exchangerate-api.com/docs/free), ключ не нужен:

```js
const res = await fetch("https://open.er-api.com/v6/latest/USD");
const data = await res.json();
// data.rates = { USD: 1, EUR: 0.92, KGS: 87.5, ... }
```

## 🚀 Запуск

**Локально:** скачайте проект и откройте `index.html` в браузере.
Для кнопки копирования лучше использовать Live Server (VS Code).

**GitHub Pages:** `Settings → Pages → Branch: main → / (root) → Save`

---

<p align="center">
  Сделано с 💜 · <a href="https://github.com/akylbekovaaiturgan">akylbekovaaiturgan</a>
</p>
