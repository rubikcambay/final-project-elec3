// ===== CONSTANTS & CONFIG =====
const CONFIG = {
  API_KEY: "564e05b33c9ca03cc43ad3e7b7b0c364",
  API_ENDPOINTS: {
    GEO: "https://api.openweathermap.org/geo/1.0/direct",
    WEATHER: "https://api.openweathermap.org/data/2.5/weather",
    FORECAST: "https://api.openweathermap.org/data/2.5/forecast",
  },
};

// ===== STATE MANAGEMENT =====
const STATE = {
  isCelsius: true,
  favorites: JSON.parse(localStorage.getItem("weather-favorites")) || [],
  currentPlace: null,
  currentWeather: null,
  currentForecast: null,
};

// ===== DOM ELEMENTS =====
const DOM = {
  cityInput: document.getElementById("cityInput"),
  searchBtn: document.getElementById("searchBtn"),
  statusEl: document.getElementById("status"),
  errorBox: document.getElementById("errorBox"),
  placeSelect: document.getElementById("placeSelect"),
  tempToggle: document.getElementById("tempToggle"),
  tempUnit: document.getElementById("tempUnit"),
  favBtn: document.getElementById("favBtn"),
  themeToggle: document.getElementById("themeToggle"),
  favoritesBox: document.getElementById("favoritesBox"),
  favoritesList: document.getElementById("favoritesList"),
  weatherBox: document.getElementById("weatherResult"),
  weatherElements: {
    cityName: document.getElementById("cityName"),
    country: document.getElementById("country"),
    description: document.getElementById("description"),
    temp: document.getElementById("temp"),
    feelsLike: document.getElementById("feelsLike"),
    humidity: document.getElementById("humidity"),
    wind: document.getElementById("wind"),
    pressure: document.getElementById("pressure"),
  },
  forecastBox: document.getElementById("forecastBox"),
  forecastGrid: document.getElementById("forecastGrid"),
};

// ===== UI HELPERS =====
const UI = {
  setLoading: (isLoading, msg = "") => {
    DOM.statusEl.textContent = msg;
    DOM.searchBtn.disabled = isLoading;
    DOM.cityInput.disabled = isLoading;
    DOM.placeSelect.disabled = isLoading;
  },

  showError: (message) => {
    DOM.errorBox.textContent = message;
    DOM.errorBox.classList.remove("hidden");
  },

  clearError: () => {
    DOM.errorBox.textContent = "";
    DOM.errorBox.classList.add("hidden");
  },

  hideResults: () => {
    DOM.weatherBox.classList.add("hidden");
    DOM.forecastBox.classList.add("hidden");
    DOM.forecastGrid.innerHTML = "";
  },

  hidePlaceSelect: () => {
    DOM.placeSelect.classList.add("hidden");
    DOM.placeSelect.innerHTML = "";
  },

  updateFavButton: () => {
    if (!STATE.currentPlace) {
      DOM.favBtn.classList.add("hidden");
      return;
    }

    DOM.favBtn.classList.remove("hidden");
    const key = `${STATE.currentPlace.name},${STATE.currentPlace.country}`;
    const isFavorite = STATE.favorites.some(f => f.key === key);
    
    if (isFavorite) {
      DOM.favBtn.classList.add("active");
      DOM.favBtn.textContent = "★";
    } else {
      DOM.favBtn.classList.remove("active");
      DOM.favBtn.textContent = "☆";
    }
  },
};

// ===== VALIDATION & FORMATTING =====
const Validators = {
  validateInput: (value) => {
    const city = value.trim();
    if (!city) return { ok: false, message: "Please enter a city/province name." };
    if (city.length < 2) return { ok: false, message: "Please enter at least 2 characters." };
    const allowed = /^[a-zA-ZÀ-ž\s.,'-]+$/;
    if (!allowed.test(city)) return { ok: false, message: "Please use letters and common punctuation only." };
    return { ok: true, city };
  },

  formatPlace: (p) => {
    const state = p.state ? `, ${p.state}` : "";
    return `${p.name}${state}, ${p.country}`;
  },

  formatTime: (unixSeconds) => {
    const d = new Date(unixSeconds * 1000);
    return d.toLocaleDateString(undefined, { weekday: "short" });
  },

  convertTemp: (celsius) => {
    if (STATE.isCelsius) return Math.round(celsius);
    return Math.round((celsius * 9/5) + 32);
  },
};

// ===== API CALLS =====
const API = {
  fetchJSON: async (url) => {
    const res = await fetch(url);
    if (!res.ok) {
      let extra = "";
      try {
        const data = await res.json();
        if (data?.message) extra = ` (${data.message})`;
      } catch {}
      throw new Error(`Request failed: ${res.status} ${res.statusText}${extra}`);
    }
    return res.json();
  },

  geocode: async (city) => {
    const url = `${CONFIG.API_ENDPOINTS.GEO}?q=${encodeURIComponent(city)}&limit=5&appid=${CONFIG.API_KEY}`;
    const data = await API.fetchJSON(url);
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("Location not found. Check spelling.");
    }
    return data;
  },

  getWeather: async (lat, lon) => {
    const url = `${CONFIG.API_ENDPOINTS.WEATHER}?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}&units=metric`;
    return API.fetchJSON(url);
  },

  getForecast: async (lat, lon) => {
    const url = `${CONFIG.API_ENDPOINTS.FORECAST}?lat=${lat}&lon=${lon}&appid=${CONFIG.API_KEY}&units=metric`;
    return API.fetchJSON(url);
  },
};

// ===== DISPLAY & RENDER =====
const Display = {
  populatePlaces: (places) => {
    DOM.placeSelect.innerHTML = "";
    for (const p of places) {
      const opt = document.createElement("option");
      opt.value = JSON.stringify({
        lat: p.lat,
        lon: p.lon,
        name: p.name,
        state: p.state || "",
        country: p.country || "",
      });
      opt.textContent = Validators.formatPlace(p);
      DOM.placeSelect.appendChild(opt);
    }
    DOM.placeSelect.classList.remove("hidden");
  },

  getSelectedPlace: () => JSON.parse(DOM.placeSelect.value),

  showWeather: (data, place) => {
    STATE.currentPlace = place;
    STATE.currentWeather = data;

    const city = place?.name || data.name || "Unknown";
    const state = place?.state ? `, ${place.state}` : "";
    const country = place?.country || data.sys?.country || "";
    const description = data.weather?.[0]?.description || "N/A";
    const temp = Validators.convertTemp(data.main?.temp ?? 0);
    const feelsLike = Validators.convertTemp(data.main?.feels_like ?? 0);
    const humidity = data.main?.humidity ?? 0;
    const wind = data.wind?.speed ?? 0;
    const pressure = data.main?.pressure ?? 0;

    DOM.weatherElements.cityName.textContent = `${city}${state}`;
    DOM.weatherElements.country.textContent = country ? `Country: ${country}` : "";
    DOM.weatherElements.description.textContent = description;
    DOM.weatherElements.temp.textContent = temp;
    DOM.weatherElements.feelsLike.textContent = feelsLike;
    DOM.weatherElements.humidity.textContent = humidity;
    DOM.weatherElements.wind.textContent = wind;
    DOM.weatherElements.pressure.textContent = pressure;

    UI.updateFavButton();
    DOM.weatherBox.classList.remove("hidden");
  },

  showForecast: (forecastData) => {
    STATE.currentForecast = forecastData;
    const list = forecastData.list || [];
    if (!list.length) return;

    const daily = Forecast.pickDaily(list);
    DOM.forecastGrid.innerHTML = "";

    for (const item of daily) {
      const temp = Validators.convertTemp(item.main?.temp ?? 0);
      const desc = item.weather?.[0]?.description || "N/A";
      const day = Validators.formatTime(item.dt);

      const card = document.createElement("div");
      card.className = "forecast-day";
      card.innerHTML = `
        <p class="forecast-day-name">${day}</p>
        <p class="forecast-temp">${temp}°</p>
        <p class="forecast-desc">${desc}</p>
      `;
      DOM.forecastGrid.appendChild(card);
    }

    DOM.forecastBox.classList.remove("hidden");
  },

  renderFavorites: () => {
    DOM.favoritesList.innerHTML = "";
    
    if (STATE.favorites.length === 0) {
      DOM.favoritesBox.classList.add("hidden");
      return;
    }

    DOM.favoritesBox.classList.remove("hidden");

    for (const fav of STATE.favorites) {
      const item = document.createElement("div");
      item.className = "favorite-item";
      item.innerHTML = `
        <span class="favorite-item-text">${fav.place}</span>
        <button class="favorite-remove" data-key="${fav.key}">✕</button>
      `;

      item.querySelector(".favorite-item-text").addEventListener("click", () => {
        const place = JSON.parse(fav.data);
        Display.getSelectedPlace = () => place;
        Weather.fetchForPlace(place);
      });

      item.querySelector(".favorite-remove").addEventListener("click", () => {
        Favorites.remove(fav.key);
        UI.updateFavButton();
        Display.renderFavorites();
      });

      DOM.favoritesList.appendChild(item);
    }
  },
};

// ===== FORECAST PROCESSING =====
const Forecast = {
  pickDaily: (list) => {
    const byDay = new Map();

    for (const item of list) {
      const dt = new Date(item.dt * 1000);
      const dayKey = dt.toISOString().slice(0, 10);
      if (!byDay.has(dayKey)) byDay.set(dayKey, []);
      byDay.get(dayKey).push(item);
    }

    const days = Array.from(byDay.entries()).slice(0, 5);
    const chosen = [];

    for (const [, items] of days) {
      let best = items[0];
      let bestDist = Infinity;

      for (const it of items) {
        const d = new Date(it.dt * 1000);
        const dist = Math.abs(d.getUTCHours() - 12);
        if (dist < bestDist) {
          bestDist = dist;
          best = it;
        }
      }
      chosen.push(best);
    }

    return chosen;
  },
};

// ===== FAVORITES MANAGEMENT =====
const Favorites = {
  add: (place) => {
    const key = `${place.name},${place.country}`;
    const exists = STATE.favorites.some(f => f.key === key);

    if (!exists) {
      STATE.favorites.push({
        key,
        place: Validators.formatPlace(place),
        data: JSON.stringify(place),
      });
      localStorage.setItem("weather-favorites", JSON.stringify(STATE.favorites));
      Display.renderFavorites();
    }
  },

  remove: (key) => {
    STATE.favorites = STATE.favorites.filter(f => f.key !== key);
    localStorage.setItem("weather-favorites", JSON.stringify(STATE.favorites));
  },

  toggle: (place) => {
    const key = `${place.name},${place.country}`;
    const exists = STATE.favorites.some(f => f.key === key);

    if (exists) {
      Favorites.remove(key);
    } else {
      Favorites.add(place);
    }

    UI.updateFavButton();
  },
};

// ===== SEARCH & FETCH =====
const Weather = {
  fetchForPlace: async (place) => {
    UI.hideResults();
    UI.clearError();

    try {
      UI.setLoading(true, "Loading weather...");

      const current = await API.getWeather(place.lat, place.lon);
      Display.showWeather(current, place);

      UI.setLoading(true, "Loading 5-day forecast...");
      const forecast = await API.getForecast(place.lat, place.lon);
      Display.showForecast(forecast);

      UI.setLoading(false, "");
    } catch (err) {
      console.error(err);
      UI.setLoading(false, "");
      UI.showError(err.message || "Failed to fetch weather.");
    }
  },

  search: async () => {
    UI.clearError();
    UI.hideResults();
    UI.hidePlaceSelect();

    const check = Validators.validateInput(DOM.cityInput.value);
    if (!check.ok) {
      UI.showError(check.message);
      return;
    }

    try {
      UI.setLoading(true, "Searching location...");

      const places = await API.geocode(check.city);
      Display.populatePlaces(places);

      UI.setLoading(false, "");
      await Weather.fetchForPlace(Display.getSelectedPlace());
    } catch (err) {
      console.error(err);
      UI.setLoading(false, "");
      UI.showError(err.message || "Failed to find location.");
    }
  },
};

// ===== TEMPERATURE & DISPLAY UTILS =====
const Utils = {
  toggleTemperature: () => {
    STATE.isCelsius = !STATE.isCelsius;
    DOM.tempToggle.textContent = STATE.isCelsius ? "°C" : "°F";
    DOM.tempUnit.textContent = STATE.isCelsius ? "°C" : "°F";

    if (STATE.currentWeather && STATE.currentPlace) {
      Display.showWeather(STATE.currentWeather, STATE.currentPlace);
    }

    if (STATE.currentForecast) {
      Display.showForecast(STATE.currentForecast);
    }
  },
};

// ===== INITIALIZATION =====
document.addEventListener("DOMContentLoaded", () => {
  Display.renderFavorites();
  Theme.init();
});

// ===== EVENT LISTENERS =====
DOM.searchBtn.addEventListener("click", () => Weather.search());

DOM.cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") Weather.search();
});

DOM.placeSelect.addEventListener("change", () => {
  Weather.fetchForPlace(Display.getSelectedPlace());
});

DOM.tempToggle.addEventListener("click", Utils.toggleTemperature);

DOM.favBtn.addEventListener("click", () => {
  if (STATE.currentPlace) {
    Favorites.toggle(STATE.currentPlace);
  }
});

// ===== THEME HANDLING =====
const Theme = {
  current: 'dark',
  apply: (t) => {
    Theme.current = t;
    try { document.documentElement.setAttribute('data-theme', t); } catch {}
    if (DOM.themeToggle) {
      DOM.themeToggle.textContent = t === 'dark' ? '🌙' : '☀️';
      DOM.themeToggle.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
    }
    try { localStorage.setItem('site-theme', t); } catch {}
  },
  toggle: () => {
    const next = Theme.current === 'dark' ? 'light' : 'dark';
    Theme.apply(next);
  },
  init: () => {
    let saved = null;
    try { saved = localStorage.getItem('site-theme'); } catch {}
    if (!saved) {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      saved = prefersDark ? 'dark' : 'light';
    }
    Theme.apply(saved);
    if (DOM.themeToggle) DOM.themeToggle.addEventListener('click', Theme.toggle);
  }
};
