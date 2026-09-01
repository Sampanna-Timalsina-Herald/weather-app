// Live weather lookup, calling the OpenWeatherMap API directly from the
// browser. No backend: the API key below is a client-exposed key, which is
// the accepted tradeoff for a static, serverless weather widget like this.
const API_KEY = 'b47c4825a61febc09405d85ef9ad589e';
const DEFAULT_CITY = 'Kathmandu';

const els = {
  form: document.getElementById('searchForm'),
  input: document.getElementById('cityInput'),
  locateButton: document.getElementById('locateButton'),
  status: document.getElementById('statusBox'),
  result: document.getElementById('result'),
  skeleton: document.getElementById('skeleton'),
  cityname: document.getElementById('cityname'),
  country: document.getElementById('country'),
  date: document.getElementById('date'),
  weatherCondition: document.getElementById('weatherCondition'),
  temperature: document.getElementById('temperature'),
  feelsliketemp: document.getElementById('feelsliketemp'),
  pressure: document.getElementById('pressure'),
  windspeed: document.getElementById('windspeed'),
  humidity: document.getElementById('humidity'),
  weathericon: document.getElementById('weathericon'),
};

function showStatus(message, isError = false) {
  els.status.textContent = message;
  els.status.hidden = false;
  els.status.classList.toggle('error', isError);
  requestAnimationFrame(() => els.status.classList.add('visible'));
}

function hideStatus() {
  els.status.classList.remove('visible');
  window.setTimeout(() => {
    els.status.hidden = true;
  }, 180);
}

function showSkeleton() {
  els.result.classList.remove('visible');
  els.result.hidden = true;
  els.skeleton.hidden = false;
}

function hideSkeleton() {
  els.skeleton.hidden = true;
}

function formatToday() {
  const now = new Date();
  return now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function renderWeather(data) {
  els.cityname.textContent = data.name;
  els.country.textContent = data.sys?.country ?? '';
  els.date.textContent = formatToday();
  els.weatherCondition.textContent = data.weather[0].description;
  els.temperature.textContent = `${Math.round(data.main.temp)}°C`;
  els.feelsliketemp.textContent = `Feels like ${Math.round(data.main.feels_like)}°C`;
  els.pressure.textContent = `${data.main.pressure} hPa`;
  els.humidity.textContent = `${data.main.humidity}%`;
  els.windspeed.textContent = `${data.wind.speed} m/s`;

  const iconCode = data.weather[0].icon;
  els.weathericon.src = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  els.weathericon.alt = data.weather[0].description;

  hideSkeleton();
  els.result.hidden = false;
  requestAnimationFrame(() => els.result.classList.add('visible'));
}

async function fetchWeatherByCity(city) {
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
  return fetchWeather(url);
}

async function fetchWeatherByCoords(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
  return fetchWeather(url);
}

let latestRequestId = 0;

async function fetchWeather(url) {
  const requestId = ++latestRequestId;
  hideStatus();
  showSkeleton();
  try {
    const response = await fetch(url);
    const data = await response.json();

    if (requestId !== latestRequestId) return; // a newer request has since started, discard this one

    if (String(data.cod) !== '200') {
      hideSkeleton();
      showStatus(data.message ? capitalize(data.message) : 'City not found. Try another search.', true);
      return;
    }

    renderWeather(data);
  } catch {
    if (requestId !== latestRequestId) return;
    hideSkeleton();
    showStatus('Could not reach the weather service. Check your connection and try again.', true);
  }
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const city = els.input.value.trim();
  if (!city) return;
  fetchWeatherByCity(city);
});

els.locateButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    showStatus('Geolocation is not supported in this browser.', true);
    return;
  }
  showStatus('Finding your location...');
  navigator.geolocation.getCurrentPosition(
    (position) => {
      fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
    },
    () => {
      showStatus('Location access denied. Search a city instead.', true);
    }
  );
});

fetchWeatherByCity(DEFAULT_CITY);
