(() => {
  "use strict";

  const API_URL = "https://open.er-api.com/v6/latest/USD";
  const CACHE_KEY = "currency-converter:rates";
  const CACHE_TTL = 60 * 60 * 1000; // 1 час
  const MAX_SAFE_AMOUNT = 1e15; // защита от переполнения и экспоненциального хаоса
  const COPY_LABEL = "Копировать результат";

  const CURRENCIES = [
    "USD", "EUR", "GBP", "JPY", "CNY", "CHF", "CAD", "AUD", "NZD", "RUB",
    "KGS", "KZT", "UZS", "TRY", "AED", "INR", "KRW", "PLN", "SEK", "NOK"
  ];

  const QUICK_AMOUNTS = [10, 100, 500, 1000];
  const COMPARE_CURRENCIES = ["USD", "EUR", "KGS", "RUB"];

  const $ = (id) => document.getElementById(id);

  const el = {
    amount: $("amount"),
    result: $("result"),
    from: $("from"),
    to: $("to"),
    swap: $("swap"),
    summaryValue: $("summaryValue"),
    summaryText: $("summaryText"),
    rate: $("rate"),
    updated: $("updated"),
    quickAmounts: $("quickAmounts"),
    multiCompare: $("multiCompare"),
    copyResult: $("copyResult")
  };

  const state = {
    rates: null,
    updatedAt: null,
    errorMessage: ""
  };

  // Форматирование больших чисел без научной нотации вида 1e+20
  function formatPlainNumber(num, maxDecimals = 2) {
    if (!Number.isFinite(num)) return "";
    const fixed = num.toFixed(maxDecimals);
    return fixed.replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
  }

  const nf = (n, min = 2, max = 2) => {
    if (!Number.isFinite(n)) return "—";
    if (Math.abs(n) >= 1e12) {
      return `${formatPlainNumber(n, Math.min(max, 2)).replace(".", ",")}`;
    }
    return new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: min,
      maximumFractionDigits: max
    }).format(n);
  };

  const digitsFor = (n) => {
    if (!Number.isFinite(n) || n === 0) return 2;
    if (Math.abs(n) < 0.01) return 6;
    if (Math.abs(n) >= 1e9) return 0;
    return 2;
  };

  const toInputValue = (n) => {
    if (!Number.isFinite(n)) return "";
    return formatPlainNumber(n, digitsFor(n));
  };

  function parseAmount(rawValue) {
    if (typeof rawValue !== "string") return NaN;
    const cleaned = rawValue.replace(/\s+/g, "").replace(",", ".").trim();
    if (cleaned === "") return NaN;
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0) return NaN;
    return num;
  }

  function setError(message = "") {
    state.errorMessage = message;
    if (!el.rate) return;
    if (message) {
      el.rate.classList.add("is-error");
      el.rate.textContent = message;
    } else {
      el.rate.classList.remove("is-error");
    }
  }

  // Одна кнопка «Копировать» — под результатом
  function createCopyButton(id, targetInput) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = id;
    btn.className = "copy-btn";
    btn.textContent = COPY_LABEL;
    btn.setAttribute("aria-label", "Скопировать результат конвертации");

    const reset = (ms = 1500) => {
      clearTimeout(btn._resetTimer);
      btn._resetTimer = setTimeout(() => {
        btn.textContent = COPY_LABEL;
        btn.classList.remove("is-copied");
      }, ms);
    };

    btn.addEventListener("click", async () => {
      const text = targetInput ? targetInput.value.trim() : "";
      if (!text) return;

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const temp = document.createElement("textarea");
          temp.value = text;
          temp.style.position = "fixed";
          temp.style.opacity = "0";
          document.body.appendChild(temp);
          temp.select();
          document.execCommand("copy");
          document.body.removeChild(temp);
        }
        btn.textContent = "Скопировано ✓";
        btn.classList.add("is-copied");
      } catch {
        btn.textContent = "Ошибка копирования";
        btn.classList.remove("is-copied");
      }
      reset();
    });

    return btn;
  }

  // Валюты Из ⇄ В — в одну строку
  function groupCurrencies() {
    if (!el.from || !el.to || !el.swap || $("currencyRow")) return;
    const fromRow = el.from.closest(".row");
    const toRow = el.to.closest(".row");
    if (!fromRow) return;

    const wrap = document.createElement("div");
    wrap.id = "currencyRow";
    wrap.className = "currency-row";
    wrap.append(el.from, el.swap, el.to);
    fromRow.insertAdjacentElement("beforebegin", wrap);

    [fromRow, toRow].forEach((r) => r && r.classList.add("row--single"));
  }

  function ensureExtrasContainers() {
    groupCurrencies();

    // Быстрые суммы — отдельная строка под полем «Сумма»
    if (!el.quickAmounts && el.amount) {
      const container = document.createElement("div");
      container.id = "quickAmounts";
      container.className = "quick-amounts";
      const anchor = el.amount.closest(".row") || el.amount;
      anchor.insertAdjacentElement("afterend", container);
      el.quickAmounts = container;
    }

    // Одна кнопка «Копировать» — под результатом
    if (el.result && !el.copyResult) {
      const btn = createCopyButton("copyResult", el.result);
      const anchor = el.result.closest(".row") || el.result;
      anchor.insertAdjacentElement("afterend", btn);
      el.copyResult = btn;
    }

    if (!el.multiCompare && el.summaryText) {
      const box = document.createElement("div");
      box.id = "multiCompare";
      box.className = "multi-compare";
      el.summaryText.insertAdjacentElement("afterend", box);
      el.multiCompare = box;
    }
  }

  function renderQuickAmounts() {
    if (!el.quickAmounts || !el.amount) return;
    el.quickAmounts.innerHTML = QUICK_AMOUNTS.map(
      (num) =>
        `<button type="button" class="quick-amount-btn" data-amount="${num}">${nf(num, 0, 0)}</button>`
    ).join("");

    el.quickAmounts.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-amount]");
      if (!btn) return;
      el.amount.value = btn.dataset.amount;
      render("amount");
    });
  }

  function renderMultiCompare(amount, fromCode) {
    if (!el.multiCompare || !state.rates) return;

    if (!Number.isFinite(amount) || amount < 0) {
      el.multiCompare.innerHTML = "";
      return;
    }

    el.multiCompare.innerHTML = COMPARE_CURRENCIES.filter((code) => code !== fromCode)
      .map((code) => {
        const converted = amount * getRate(fromCode, code);
        const d = digitsFor(converted);
        const text = Number.isFinite(converted) ? nf(converted, d, d) : "Слишком много";
        return `
          <div class="compare-item">
            <strong class="compare-code">${code}</strong>
            <span class="compare-value">${text}</span>
          </div>
        `;
      })
      .join("");
  }

  function fillSelects() {
    for (const select of [el.from, el.to]) {
      if (!select) continue;
      select.innerHTML = CURRENCIES.map((c) => `<option value="${c}">${c}</option>`).join("");
    }
    if (el.from) el.from.value = "USD";
    if (el.to) el.to.value = "EUR";
  }

  const getRate = (from, to) => state.rates[to] / state.rates[from];

  function render(source = "amount") {
    if (!state.rates) return;
    const from = el.from.value;
    const to = el.to.value;
    const rate = getRate(from, to);

    if (!Number.isFinite(rate) || rate <= 0) {
      setError(`Некорректный курс для пары ${from}/${to}.`);
      return;
    }

    if (source === "result") {
      const value = parseAmount(el.result.value);
      if (!Number.isFinite(value)) {
        el.amount.value = "";
      } else if (value > MAX_SAFE_AMOUNT) {
        setError("Слишком большое число. Введите значение до 1 000 000 000 000 000.");
        el.amount.value = "";
      } else {
        setError("");
        el.amount.value = toInputValue(value / rate);
      }
    } else {
      const value = parseAmount(el.amount.value);
      if (!Number.isFinite(value)) {
        el.result.value = "";
      } else if (value > MAX_SAFE_AMOUNT) {
        setError("Слишком большое число. Введите значение до 1 000 000 000 000 000.");
        el.result.value = "";
      } else {
        setError("");
        el.result.value = toInputValue(value * rate);
      }
    }

    const amount = parseAmount(el.amount.value);
    const result = parseAmount(el.result.value);

    if (Number.isFinite(amount) && Number.isFinite(result)) {
      const d = digitsFor(result);
      el.summaryValue.textContent = nf(result, d, d);
      el.summaryText.textContent = `${nf(amount, 0, 6)} ${from} = ${nf(result, d, d)} ${to}`;
      renderMultiCompare(amount, from);
    } else {
      el.summaryValue.textContent = "—";
      el.summaryText.innerHTML = "&nbsp;";
      renderMultiCompare(NaN, from);
    }

    if (!state.errorMessage && el.rate) {
      el.rate.classList.remove("is-error");
      el.rate.textContent = `Курс: 1 ${from} = ${rate.toFixed(4)} ${to}`;
    }
  }

  function showUpdated() {
    if (!state.updatedAt || !el.updated) return;
    el.updated.textContent =
      "Последнее обновление " + new Date(state.updatedAt).toLocaleString("ru-RU");
  }

  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function loadRates() {
    const cached = readCache();
    if (cached && cached.rates && Date.now() - cached.savedAt < CACHE_TTL) {
      state.rates = cached.rates;
      state.updatedAt = cached.updatedAt;
      setError("");
      return;
    }

    try {
      const res = await fetch(API_URL);
      if (!res.ok) {
        throw new Error(`Сервер вернул статус ${res.status}. Попробуйте позже.`);
      }

      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error("Сервер вернул некорректные данные (ошибка формата JSON).");
      }

      if (!data || data.result !== "success" || !data.rates) {
        throw new Error("API вернул ошибку при получении курсов валют.");
      }

      state.rates = data.rates;
      state.updatedAt = Number(data.time_last_update_unix) * 1000 || Date.now();
      setError("");

      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            rates: state.rates,
            updatedAt: state.updatedAt,
            savedAt: Date.now()
          })
        );
      } catch {
        // Игнорируем ошибку квоты localStorage
      }
    } catch (err) {
      if (cached && cached.rates) {
        state.rates = cached.rates;
        state.updatedAt = cached.updatedAt;
        setError("Не удалось обновить курсы — показаны сохранённые данные.");
        return;
      }

      const networkMsg =
        err instanceof TypeError
          ? "Нет подключения к интернету или запрос заблокирован браузером."
          : err.message || "Не удалось загрузить курсы валют.";

      setError(networkMsg);
      throw new Error(networkMsg);
    }
  }

  function swapCurrencies() {
    [el.from.value, el.to.value] = [el.to.value, el.from.value];
    render("amount");
  }

  async function init() {
    ensureExtrasContainers();
    fillSelects();
    renderQuickAmounts();

    try {
      await loadRates();
    } catch {
      return;
    }

    el.amount.addEventListener("input", () => render("amount"));
    el.result.addEventListener("input", () => render("result"));
    el.from.addEventListener("change", () => render("amount"));
    el.to.addEventListener("change", () => render("amount"));
    el.swap.addEventListener("click", swapCurrencies);

    render("amount");
    showUpdated();
  }

  init();
})();