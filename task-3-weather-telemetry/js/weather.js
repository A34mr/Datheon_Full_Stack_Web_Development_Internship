/**
 * SkyPulse — Real-Time Weather Forecast & Climate Telemetry App (Task 3)
 * Features:
 *  - Asynchronous fetch() with async/await & try-catch error handling
 *  - Default Open-Meteo Live REST API (zero key needed) + Optional OpenWeatherMap API mode
 *  - Dynamic background gradient themes (sunny, rainy, cloudy, snowy, night)
 *  - Custom SVG weather condition icons + °C / °F instant unit conversion
 *  - 5-Day temperature & precipitation forecast rendered with Array.map()
 */

const OWM_KEY_STORAGE = "datheon_skypulse_owm_key";
const LAST_CITY_STORAGE = "datheon_skypulse_last_city";

let currentUnit = "C"; // "C" | "F"
let activeTelemetry = null;

document.addEventListener("DOMContentLoaded", () => {
  bindWeatherEvents();
  const initialCity = localStorage.getItem(LAST_CITY_STORAGE) || "Cairo";
  fetchWeatherByCity(initialCity);
});

/* --------------------------------------------------------------------------
   1. Asynchronous Weather Fetching with Try-Catch Error Handling
   -------------------------------------------------------------------------- */
async function fetchWeatherByCity(cityQuery) {
  const trimmed = cityQuery.trim();
  if (!trimmed) {
    showError("Empty Search Query", "Please enter a valid city name (for example: Cairo, London, or Tokyo).");
    return;
  }

  setLoading(true, `Fetching live weather telemetry for "${trimmed}"...`);
  hideError();

  try {
    const owmApiKey = (localStorage.getItem(OWM_KEY_STORAGE) || "").trim();

    if (owmApiKey) {
      activeTelemetry = await queryOpenWeatherMapByCity(trimmed, owmApiKey);
    } else {
      activeTelemetry = await queryOpenMeteoByCity(trimmed);
    }

    localStorage.setItem(LAST_CITY_STORAGE, trimmed);
    renderWeatherDashboard(activeTelemetry);
  } catch (error) {
    handleFetchError(error, trimmed);
  } finally {
    setLoading(false);
  }
}

async function fetchWeatherByCoords(lat, lon) {
  setLoading(true, "Fetching weather telemetry for your GPS coordinates...");
  hideError();

  try {
    const owmApiKey = (localStorage.getItem(OWM_KEY_STORAGE) || "").trim();

    if (owmApiKey) {
      activeTelemetry = await queryOpenWeatherMapByCoords(lat, lon, owmApiKey);
    } else {
      activeTelemetry = await queryOpenMeteoByCoords(lat, lon, "Current GPS Location");
    }

    renderWeatherDashboard(activeTelemetry);
  } catch (error) {
    handleFetchError(error, `${lat.toFixed(2)}, ${lon.toFixed(2)}`);
  } finally {
    setLoading(false);
  }
}

/* --------------------------------------------------------------------------
   2. Open-Meteo REST API Provider (Zero API Key Required)
   -------------------------------------------------------------------------- */
async function queryOpenMeteoByCity(city) {
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city
  )}&count=1&language=en&format=json`;

  const geoRes = await fetchWithTimeout(geoUrl, 8000);
  if (!geoRes.ok) {
    throw new Error(`Geocoding service returned HTTP ${geoRes.status}`);
  }

  const geoData = await geoRes.json();
  if (!geoData.results || geoData.results.length === 0) {
    const notFoundErr = new Error(`No global city matched "${city}".`);
    notFoundErr.code = "CITY_NOT_FOUND";
    throw notFoundErr;
  }

  const place = geoData.results[0];
  const label = [place.name, place.country].filter(Boolean).join(", ");
  return queryOpenMeteoByCoords(place.latitude, place.longitude, label);
}

async function queryOpenMeteoByCoords(lat, lon, locationLabel) {
  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
    `&timezone=auto&forecast_days=6`;

  const res = await fetchWithTimeout(forecastUrl, 8000);
  if (!res.ok) {
    throw new Error(`Telemetry service returned HTTP ${res.status}`);
  }

  const data = await res.json();
  const cur = data.current;
  const isDay = cur.is_day === 1;
  const conditionMeta = mapWmoCodeToCondition(cur.weather_code, isDay);

  // Build 5-day forecast array (skip index 0 = today, take next 5 days)
  const dates = (data.daily?.time || []).slice(1, 6);
  const maxTemps = (data.daily?.temperature_2m_max || []).slice(1, 6);
  const minTemps = (data.daily?.temperature_2m_min || []).slice(1, 6);
  const codes = (data.daily?.weather_code || []).slice(1, 6);
  const precip = (data.daily?.precipitation_probability_max || []).slice(1, 6);

  const forecast = dates.map((isoDate, idx) => {
    const dayMeta = mapWmoCodeToCondition(codes[idx] ?? 0, true);
    return {
      dateStr: isoDate,
      tempMaxC: maxTemps[idx] ?? 24,
      tempMinC: minTemps[idx] ?? 15,
      precipChance: precip[idx] ?? 0,
      label: dayMeta.label,
      iconKey: dayMeta.iconKey
    };
  });

  return {
    provider: "Open-Meteo Live REST",
    cityLabel: locationLabel,
    localTime: formatLocalTime(cur.time, data.timezone),
    tempC: cur.temperature_2m,
    feelsLikeC: cur.apparent_temperature,
    humidity: cur.relative_humidity_2m,
    windKmh: cur.wind_speed_10m,
    windDeg: cur.wind_direction_10m,
    pressureHpa: Math.round(cur.surface_pressure),
    lat,
    lon,
    isDay,
    conditionLabel: conditionMeta.label,
    iconKey: conditionMeta.iconKey,
    theme: conditionMeta.theme,
    forecast
  };
}

/* --------------------------------------------------------------------------
   3. Optional OpenWeatherMap REST API Provider
   -------------------------------------------------------------------------- */
async function queryOpenWeatherMapByCity(city, apiKey) {
  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
    city
  )}&units=metric&appid=${encodeURIComponent(apiKey)}`;

  const res = await fetchWithTimeout(currentUrl, 8000);
  if (res.status === 404) {
    const err = new Error(`OpenWeatherMap could not find "${city}".`);
    err.code = "CITY_NOT_FOUND";
    throw err;
  }
  if (res.status === 401) {
    throw new Error("Invalid OpenWeatherMap API key. Open 'API Source' to update or switch back to Open-Meteo.");
  }
  if (!res.ok) {
    throw new Error(`OpenWeatherMap returned HTTP ${res.status}`);
  }

  const curData = await res.json();
  return buildOwmTelemetry(curData, apiKey);
}

async function queryOpenWeatherMapByCoords(lat, lon, apiKey) {
  const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetchWithTimeout(currentUrl, 8000);
  if (!res.ok) throw new Error(`OpenWeatherMap returned HTTP ${res.status}`);
  const curData = await res.json();
  return buildOwmTelemetry(curData, apiKey);
}

async function buildOwmTelemetry(curData, apiKey) {
  const { lat, lon } = curData.coord;
  const fcUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(
    apiKey
  )}`;
  const fcRes = await fetchWithTimeout(fcUrl, 8000);
  const fcData = fcRes.ok ? await fcRes.json() : { list: [] };

  const nowSec = curData.dt;
  const isDay = nowSec >= curData.sys.sunrise && nowSec < curData.sys.sunset;
  const weatherId = curData.weather?.[0]?.id ?? 800;
  const meta = mapOwmIdToCondition(weatherId, isDay);

  // Group 3-hour forecast intervals by date for next 5 days
  const dailyBuckets = new Map();
  const todayKey = new Date().toISOString().split("T")[0];

  (fcData.list || []).forEach((slot) => {
    const dateKey = slot.dt_txt.split(" ")[0];
    if (dateKey === todayKey) return;
    if (!dailyBuckets.has(dateKey)) {
      dailyBuckets.set(dateKey, []);
    }
    dailyBuckets.get(dateKey).push(slot);
  });

  const forecast = Array.from(dailyBuckets.entries())
    .slice(0, 5)
    .map(([dateStr, slots]) => {
      const highs = slots.map((s) => s.main.temp_max);
      const lows = slots.map((s) => s.main.temp_min);
      const pops = slots.map((s) => Math.round((s.pop || 0) * 100));
      const midSlot = slots[Math.floor(slots.length / 2)];
      const dayMeta = mapOwmIdToCondition(midSlot.weather?.[0]?.id ?? 800, true);

      return {
        dateStr,
        tempMaxC: Math.max(...highs),
        tempMinC: Math.min(...lows),
        precipChance: Math.max(...pops),
        label: dayMeta.label,
        iconKey: dayMeta.iconKey
      };
    });

  return {
    provider: "OpenWeatherMap REST",
    cityLabel: `${curData.name}, ${curData.sys?.country || ""}`.replace(/,\s*$/, ""),
    localTime: "Live Station Observation",
    tempC: curData.main.temp,
    feelsLikeC: curData.main.feels_like,
    humidity: curData.main.humidity,
    windKmh: Math.round((curData.wind?.speed || 0) * 3.6 * 10) / 10,
    windDeg: curData.wind?.deg || 0,
    pressureHpa: curData.main.pressure,
    lat,
    lon,
    isDay,
    conditionLabel: curData.weather?.[0]?.description
      ? capitalizeWords(curData.weather[0].description)
      : meta.label,
    iconKey: meta.iconKey,
    theme: meta.theme,
    forecast
  };
}

/* --------------------------------------------------------------------------
   4. UI Rendering, Dynamic Background Gradient & Array.map() 5-Day Forecast
   -------------------------------------------------------------------------- */
function renderWeatherDashboard(telemetry) {
  if (!telemetry) return;

  // 1. Dynamically change body background gradient based on condition/daylight
  document.body.setAttribute("data-weather-theme", telemetry.theme);

  const dayNightText = telemetry.isDay ? "Daylight" : "Nighttime";
  document.getElementById("condition-theme-badge").textContent = `${dayNightText} · ${telemetry.conditionLabel}`;
  document.getElementById("active-provider-badge").textContent = telemetry.provider;

  // 2. Hero current metrics
  document.getElementById("display-city").textContent = telemetry.cityLabel;
  document.getElementById("display-localtime").textContent = `Observed · ${telemetry.localTime}`;
  document.getElementById("current-weather-icon").innerHTML = getWeatherSvgIcon(telemetry.iconKey);
  document.getElementById("display-temp").textContent = formatTemp(telemetry.tempC);
  document.getElementById("display-condition").textContent = telemetry.conditionLabel;
  document.getElementById("display-feels-like").textContent = `Feels like ${formatTemp(telemetry.feelsLikeC)}`;

  // 3. Telemetry grid metrics
  document.getElementById("metric-humidity").textContent = `${telemetry.humidity}%`;
  document.getElementById("metric-wind").textContent = formatWind(telemetry.windKmh, telemetry.windDeg);
  document.getElementById("metric-pressure").textContent = `${telemetry.pressureHpa} hPa`;
  document.getElementById("metric-coords").textContent = `${telemetry.lat.toFixed(2)}°, ${telemetry.lon.toFixed(2)}°`;

  // 4. 5-Day Forecast Cards using Array.map()
  const forecastContainer = document.getElementById("forecast-container");
  if (forecastContainer) {
    forecastContainer.innerHTML = telemetry.forecast
      .map((day) => {
        const parsedDate = new Date(`${day.dateStr}T12:00:00`);
        const weekday = parsedDate.toLocaleDateString("en-US", { weekday: "short" });
        const monthDay = parsedDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });

        return `
          <article class="forecast-card">
            <span class="fc-day">${escapeHtml(weekday)}</span>
            <span class="fc-date">${escapeHtml(monthDay)}</span>
            <div class="fc-icon" aria-hidden="true">${getWeatherSvgIcon(day.iconKey)}</div>
            <span class="fc-desc">${escapeHtml(day.label)}</span>
            <div class="fc-temps">
              <span class="fc-high" title="Daily High">${formatTemp(day.tempMaxC)}</span>
              <span class="fc-low" title="Daily Low">${formatTemp(day.tempMinC)}</span>
            </div>
            <span class="fc-rain">💧 ${day.precipChance}% precip</span>
          </article>
        `;
      })
      .join("");
  }
}

/* --------------------------------------------------------------------------
   5. Event Listeners, Geolocation & Modal Controls
   -------------------------------------------------------------------------- */
function bindWeatherEvents() {
  const form = document.getElementById("weather-search-form");
  const cityInput = document.getElementById("city-input");

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    fetchWeatherByCity(cityInput.value);
  });

  document.querySelectorAll(".city-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const city = chip.dataset.city;
      if (cityInput) cityInput.value = city;
      fetchWeatherByCity(city);
    });
  });

  document.getElementById("geo-locate-btn")?.addEventListener("click", () => {
    if (!("geolocation" in navigator)) {
      showError("Geolocation Unavailable", "Your browser does not support GPS geolocation.");
      return;
    }

    setLoading(true, "Requesting browser GPS location permission...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        setLoading(false);
        showError(
          "Location Access Denied",
          "Could not read GPS coordinates. Search any city by name above instead."
        );
      },
      { timeout: 8000 }
    );
  });

  // °C / °F Unit Switcher
  document.querySelectorAll(".unit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentUnit = btn.dataset.unit;
      document.querySelectorAll(".unit-btn").forEach((b) => b.classList.toggle("active", b === btn));
      if (activeTelemetry) renderWeatherDashboard(activeTelemetry);
    });
  });

  document.getElementById("dismiss-error-btn")?.addEventListener("click", hideError);

  // API Provider Modal
  const apiModal = document.getElementById("api-modal");
  const keyInput = document.getElementById("owm-key-input");

  document.getElementById("open-api-modal-btn")?.addEventListener("click", () => {
    if (keyInput) keyInput.value = localStorage.getItem(OWM_KEY_STORAGE) || "";
    if (apiModal) apiModal.hidden = false;
  });

  const closeApiModal = () => {
    if (apiModal) apiModal.hidden = true;
  };

  document.getElementById("close-api-modal")?.addEventListener("click", closeApiModal);
  apiModal?.addEventListener("click", (event) => {
    if (event.target === apiModal) closeApiModal();
  });

  document.getElementById("use-default-api-btn")?.addEventListener("click", () => {
    localStorage.removeItem(OWM_KEY_STORAGE);
    if (keyInput) keyInput.value = "";
    closeApiModal();
    fetchWeatherByCity(localStorage.getItem(LAST_CITY_STORAGE) || "Cairo");
  });

  document.getElementById("api-key-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const val = keyInput.value.trim();
    if (val) {
      localStorage.setItem(OWM_KEY_STORAGE, val);
    } else {
      localStorage.removeItem(OWM_KEY_STORAGE);
    }
    closeApiModal();
    fetchWeatherByCity(localStorage.getItem(LAST_CITY_STORAGE) || "Cairo");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeApiModal();
  });
}

/* --------------------------------------------------------------------------
   6. Condition Mapping, SVG Weather Icons & Helpers
   -------------------------------------------------------------------------- */
function mapWmoCodeToCondition(code, isDay) {
  if (code === 0) {
    return {
      label: isDay ? "Clear & Sunny" : "Clear Night Sky",
      iconKey: isDay ? "sun" : "moon",
      theme: isDay ? "sunny" : "night"
    };
  }
  if (code === 1 || code === 2) {
    return {
      label: "Partly Cloudy",
      iconKey: isDay ? "partly-cloudy" : "moon",
      theme: isDay ? "sunny" : "night"
    };
  }
  if (code === 3) {
    return { label: "Overcast Clouds", iconKey: "cloud", theme: isDay ? "cloudy" : "night" };
  }
  if (code === 45 || code === 48) {
    return { label: "Misty & Foggy", iconKey: "fog", theme: "cloudy" };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: "Rain Showers", iconKey: "rain", theme: "rainy" };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: "Snowfall", iconKey: "snow", theme: "snowy" };
  }
  if (code >= 95) {
    return { label: "Thunderstorm", iconKey: "storm", theme: "rainy" };
  }
  return { label: "Fair Conditions", iconKey: isDay ? "sun" : "moon", theme: isDay ? "sunny" : "night" };
}

function mapOwmIdToCondition(id, isDay) {
  if (id >= 200 && id < 300) return { label: "Thunderstorm", iconKey: "storm", theme: "rainy" };
  if (id >= 300 && id < 600) return { label: "Rainy", iconKey: "rain", theme: "rainy" };
  if (id >= 600 && id < 700) return { label: "Snowy", iconKey: "snow", theme: "snowy" };
  if (id >= 700 && id < 800) return { label: "Atmospheric Mist", iconKey: "fog", theme: "cloudy" };
  if (id === 800) {
    return {
      label: isDay ? "Sunny & Clear" : "Clear Night",
      iconKey: isDay ? "sun" : "moon",
      theme: isDay ? "sunny" : "night"
    };
  }
  if (id === 801 || id === 802) {
    return {
      label: "Scattered Clouds",
      iconKey: isDay ? "partly-cloudy" : "moon",
      theme: isDay ? "sunny" : "night"
    };
  }
  return { label: "Overcast", iconKey: "cloud", theme: isDay ? "cloudy" : "night" };
}

function getWeatherSvgIcon(key) {
  const icons = {
    sun: `<svg viewBox="0 0 64 64" fill="none"><circle cx="32" cy="32" r="14" fill="#fbbf24"/><g stroke="#fde68a" stroke-width="4" stroke-linecap="round"><line x1="32" y1="6" x2="32" y2="12"/><line x1="32" y1="52" x2="32" y2="58"/><line x1="6" y1="32" x2="12" y2="32"/><line x1="52" y1="32" x2="58" y2="32"/><line x1="13.6" y1="13.6" x2="17.8" y2="17.8"/><line x1="46.2" y1="46.2" x2="50.4" y2="50.4"/><line x1="13.6" y1="50.4" x2="17.8" y2="46.2"/><line x1="46.2" y1="17.8" x2="50.4" y2="13.6"/></g></svg>`,
    moon: `<svg viewBox="0 0 64 64" fill="none"><path d="M44 41.5A18 18 0 0 1 24.5 14a18 18 0 1 0 23.5 23.5c-1.3.4-2.6.6-4 .6Z" fill="#c7d2fe" stroke="#818cf8" stroke-width="2.5"/></svg>`,
    "partly-cloudy": `<svg viewBox="0 0 64 64" fill="none"><circle cx="24" cy="24" r="10" fill="#fbbf24"/><path d="M22 46h24a10 10 0 0 0 1-19.9A14 14 0 0 0 20.2 23 11 11 0 0 0 22 46Z" fill="#e2e8f0"/></svg>`,
    cloud: `<svg viewBox="0 0 64 64" fill="none"><path d="M18 46h29a11 11 0 0 0 1.2-21.9A15 15 0 0 0 19.5 21 12 12 0 0 0 18 46Z" fill="#cbd5e1"/></svg>`,
    rain: `<svg viewBox="0 0 64 64" fill="none"><path d="M18 40h28a10 10 0 0 0 1-19.9A14 14 0 0 0 20 17a11 11 0 0 0-2 23Z" fill="#94a3b8"/><g stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"><line x1="23" y1="46" x2="20" y2="55"/><line x1="33" y1="46" x2="30" y2="55"/><line x1="43" y1="46" x2="40" y2="55"/></g></svg>`,
    storm: `<svg viewBox="0 0 64 64" fill="none"><path d="M18 39h28a10 10 0 0 0 1-19.9A14 14 0 0 0 20 16a11 11 0 0 0-2 23Z" fill="#64748b"/><polygon points="33,38 24,50 31,50 28,60 41,46 34,46" fill="#fbbf24"/></svg>`,
    snow: `<svg viewBox="0 0 64 64" fill="none"><path d="M18 40h28a10 10 0 0 0 1-19.9A14 14 0 0 0 20 17a11 11 0 0 0-2 23Z" fill="#cbd5e1"/><g fill="#e0f2fe"><circle cx="23" cy="49" r="3"/><circle cx="33" cy="53" r="3"/><circle cx="43" cy="49" r="3"/></g></svg>`,
    fog: `<svg viewBox="0 0 64 64" fill="none"><g stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"><line x1="14" y1="24" x2="50" y2="24"/><line x1="10" y1="34" x2="54" y2="34"/><line x1="16" y1="44" x2="48" y2="44"/></g></svg>`
  };
  return icons[key] || icons.sun;
}

function setLoading(isLoading, message = "Fetching real-time telemetry...") {
  const spinner = document.getElementById("loading-spinner");
  const msgEl = document.getElementById("loading-message");
  const submitBtn = document.getElementById("search-submit-btn");

  if (msgEl) msgEl.textContent = message;
  if (spinner) spinner.hidden = !isLoading;
  if (submitBtn) submitBtn.disabled = isLoading;
}

function handleFetchError(error, queryLabel) {
  if (error?.name === "AbortError") {
    showError(
      "Network Request Timed Out",
      `Weather servers took too long while looking up "${queryLabel}". Check your internet connection and retry.`
    );
    return;
  }

  if (error?.code === "CITY_NOT_FOUND") {
    showError(
      `Unknown City: "${queryLabel}"`,
      "No matching global city was found. Check the spelling (e.g., 'Cairo', 'Paris', 'Tokyo') and search again."
    );
    return;
  }

  showError("Telemetry Error", error?.message || "Unable to retrieve weather metrics right now.");
}

function showError(title, description) {
  const banner = document.getElementById("error-banner");
  const titleEl = document.getElementById("error-title");
  const descEl = document.getElementById("error-description");
  if (!banner) return;
  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = description;
  banner.hidden = false;
}

function hideError() {
  const banner = document.getElementById("error-banner");
  if (banner) banner.hidden = true;
}

async function fetchWithTimeout(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

function formatTemp(celsius) {
  if (currentUnit === "F") {
    const f = (celsius * 9) / 5 + 32;
    return `${Math.round(f)}°F`;
  }
  return `${Math.round(celsius)}°C`;
}

function formatWind(kmh, deg = 0) {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const compass = dirs[Math.round(((deg % 360) / 45)) % 8];
  if (currentUnit === "F") {
    const mph = (kmh * 0.621371).toFixed(1);
    return `${mph} mph ${compass}`;
  }
  return `${kmh} km/h ${compass}`;
}

function formatLocalTime(isoTimeStr, timezone) {
  if (!isoTimeStr) return timezone || "UTC";
  const cleaned = isoTimeStr.replace("T", " ");
  return timezone ? `${cleaned} (${timezone})` : cleaned;
}

function capitalizeWords(str) {
  return String(str).replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
