// Global Application State
const state = {
    weatherData: null,    // Caches raw weather data in metric units
    forecastData: null,   // Caches raw forecast data
    cityMeta: null,       // Caches city name, country, lat, lon, timezone name/offset
    isImperial: false,    // Metric (°C, m/s) vs Imperial (°F, mph)
    apiProvider: 'openmeteo', // 'openmeteo' or 'openweathermap'
    owmApiKey: '',        // OpenWeatherMap API Key
    recents: []           // Search history list
};

// DOM Elements
const elements = {
    unitToggle: document.getElementById('unitToggle'),
    unitToggleContainer: document.querySelector('.unit-toggle-container'),
    settingsBtn: document.getElementById('settingsBtn'),
    settingsModal: document.getElementById('settingsModal'),
    closeSettingsBtn: document.getElementById('closeSettingsBtn'),
    cancelSettings: document.getElementById('cancelSettings'),
    saveSettings: document.getElementById('saveSettings'),
    apiOptMeteo: document.getElementById('apiOptMeteo'),
    apiOptOwm: document.getElementById('apiOptOwm'),
    owmKeyGroup: document.getElementById('owmKeyGroup'),
    owmApiKey: document.getElementById('owmApiKey'),
    
    cityInput: document.getElementById('cityInput'),
    searchBtn: document.getElementById('searchBtn'),
    geoBtn: document.getElementById('geoBtn'),
    recentChips: document.getElementById('recentChips'),
    recentSearchesContainer: document.getElementById('recentSearchesContainer'),
    
    errorBanner: document.getElementById('errorBanner'),
    errorMessage: document.getElementById('errorMessage'),
    closeErrorBtn: document.getElementById('closeErrorBtn'),
    
    dashboardContent: document.getElementById('dashboardContent'),
    welcomeState: document.getElementById('welcomeState'),
    loadingOverlay: document.getElementById('loadingOverlay'),
    
    // Weather Info Fields
    cityName: document.getElementById('cityName'),
    countryCode: document.getElementById('countryCode'),
    currentDate: document.getElementById('currentDate'),
    localTime: document.getElementById('localTime'),
    currentTemp: document.getElementById('currentTemp'),
    mainWeatherIcon: document.getElementById('mainWeatherIcon'),
    weatherDesc: document.getElementById('weatherDesc'),
    
    // Details
    feelsLikeTemp: document.getElementById('feelsLikeTemp'),
    humidityVal: document.getElementById('humidityVal'),
    windSpeedVal: document.getElementById('windSpeedVal'),
    windDirection: document.getElementById('windDirection'),
    pressureVal: document.getElementById('pressureVal'),
    cloudCoverVal: document.getElementById('cloudCoverVal'),
    precipVal: document.getElementById('precipVal'),
    
    // Forecast
    forecastRow: document.getElementById('forecastRow')
};

let localTimeInterval = null;

// Initial Setup
document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    loadRecents();
    setupEventListeners();
    lucide.createIcons();
});

// --- Settings and Caching ---

function loadSettings() {
    // Load unit preference
    state.isImperial = localStorage.getItem('skyflow_imperial') === 'true';
    if (state.isImperial) {
        elements.unitToggleContainer.classList.add('imperial');
    } else {
        elements.unitToggleContainer.classList.remove('imperial');
    }
    
    // Load API settings
    state.apiProvider = localStorage.getItem('skyflow_provider') || 'openmeteo';
    state.owmApiKey = localStorage.getItem('skyflow_owm_key') || '';
    elements.owmApiKey.value = state.owmApiKey;
    
    updateAPIModalSelection(state.apiProvider);
}

function saveSettings() {
    const selectedOpt = document.querySelector('.api-option.active');
    const provider = selectedOpt ? selectedOpt.dataset.provider : 'openmeteo';
    const key = elements.owmApiKey.value.trim();
    
    if (provider === 'openweathermap' && !key) {
        alert('Please enter an OpenWeatherMap API key to use that provider.');
        return;
    }
    
    state.apiProvider = provider;
    state.owmApiKey = key;
    
    localStorage.setItem('skyflow_provider', provider);
    localStorage.setItem('skyflow_owm_key', key);
    
    closeModal();
    
    // If there is active cached city data, re-fetch it using the new API provider
    if (state.cityMeta && state.cityMeta.rawQuery) {
        fetchWeatherForCity(state.cityMeta.rawQuery);
    }
}

function loadRecents() {
    try {
        state.recents = JSON.parse(localStorage.getItem('skyflow_recents')) || [];
    } catch (e) {
        state.recents = [];
    }
    renderRecentChips();
}

function saveRecentSearch(cityName) {
    if (!cityName) return;
    // Format name cleanly (e.g. lowercase duplicate prevention)
    const formattedName = cityName.trim();
    const index = state.recents.findIndex(c => c.toLowerCase() === formattedName.toLowerCase());
    
    if (index !== -1) {
        // Move to front
        state.recents.splice(index, 1);
    }
    state.recents.unshift(formattedName);
    
    // Limit to 5 recents
    state.recents = state.recents.slice(0, 5);
    localStorage.setItem('skyflow_recents', JSON.stringify(state.recents));
    renderRecentChips();
}

function renderRecentChips() {
    if (state.recents.length === 0) {
        elements.recentSearchesContainer.style.display = 'none';
        return;
    }
    
    elements.recentSearchesContainer.style.display = 'flex';
    elements.recentChips.innerHTML = '';
    
    state.recents.forEach(city => {
        const chip = document.createElement('button');
        chip.className = 'recent-chip';
        chip.textContent = city;
        chip.addEventListener('click', () => {
            elements.cityInput.value = city;
            fetchWeatherForCity(city);
        });
        elements.recentChips.appendChild(chip);
    });
}

function updateAPIModalSelection(provider) {
    elements.apiOptMeteo.classList.remove('active');
    elements.apiOptOwm.classList.remove('active');
    
    if (provider === 'openweathermap') {
        elements.apiOptOwm.classList.add('active');
        elements.owmKeyGroup.classList.remove('hidden');
    } else {
        elements.apiOptMeteo.classList.add('active');
        elements.owmKeyGroup.classList.add('hidden');
    }
}

// --- Event Listeners Setup ---

function setupEventListeners() {
    // Search elements
    elements.searchBtn.addEventListener('click', handleSearchSubmit);
    elements.cityInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleSearchSubmit();
    });
    
    // Geolocation
    elements.geoBtn.addEventListener('click', handleGeolocation);
    
    // Unit Toggle
    elements.unitToggle.addEventListener('click', () => {
        state.isImperial = !state.isImperial;
        localStorage.setItem('skyflow_imperial', state.isImperial);
        
        if (state.isImperial) {
            elements.unitToggleContainer.classList.add('imperial');
        } else {
            elements.unitToggleContainer.classList.remove('imperial');
        }
        
        // Update DOM if data exists
        if (state.weatherData) {
            renderWeatherDOM();
        }
    });
    
    // Modal controls
    elements.settingsBtn.addEventListener('click', openModal);
    elements.closeSettingsBtn.addEventListener('click', closeModal);
    elements.cancelSettings.addEventListener('click', closeModal);
    elements.saveSettings.addEventListener('click', saveSettings);
    
    elements.apiOptMeteo.addEventListener('click', () => updateAPIModalSelection('openmeteo'));
    elements.apiOptOwm.addEventListener('click', () => updateAPIModalSelection('openweathermap'));
    
    // Error close
    elements.closeErrorBtn.addEventListener('click', () => {
        elements.errorBanner.classList.add('hidden');
    });
    
    // Popular city chips in welcome screen
    document.querySelectorAll('.popular-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const city = chip.dataset.city;
            elements.cityInput.value = city;
            fetchWeatherForCity(city);
        });
    });
    
    // Modal Overlay click to close
    elements.settingsModal.addEventListener('click', (e) => {
        if (e.target === elements.settingsModal) closeModal();
    });
}

function openModal() {
    elements.settingsModal.classList.add('active');
}

function closeModal() {
    elements.settingsModal.classList.remove('active');
    // Reset inputs
    loadSettings();
}

// --- Core Core Orchestrator ---

function showLoader(show) {
    if (show) {
        elements.loadingOverlay.classList.add('active');
    } else {
        elements.loadingOverlay.classList.remove('active');
    }
}

function showError(msg) {
    elements.errorMessage.textContent = msg;
    elements.errorBanner.classList.remove('hidden');
    elements.dashboardContent.classList.add('hidden');
}

function hideError() {
    elements.errorBanner.classList.add('hidden');
}

function handleSearchSubmit() {
    const query = elements.cityInput.value.trim();
    if (!query) {
        showError('Please enter a city name to search.');
        return;
    }
    fetchWeatherForCity(query);
}

// Main function to fetch coordinates and then weather
async function fetchWeatherForCity(query) {
    showLoader(true);
    hideError();
    
    // Check for demo simulations
    const lowerQuery = query.toLowerCase().trim();
    if (['demo-rain', 'demo-snow', 'demo-storm', 'demo-clear', 'demo-clouds'].includes(lowerQuery)) {
        setTimeout(() => {
            triggerDemoWeather(lowerQuery);
            showLoader(false);
        }, 300);
        return;
    }
    
    try {
        // 1. Geocoding coordinates lookup
        const location = await geocodeCity(query);
        location.rawQuery = query; // save raw query
        state.cityMeta = location;
        
        // 2. Weather fetching based on provider
        if (state.apiProvider === 'openweathermap') {
            await fetchOWMWeatherData(location.lat, location.lon);
        } else {
            await fetchOpenMeteoWeatherData(location.lat, location.lon);
        }
        
        // 3. Render everything to UI
        renderWeatherDOM();
        
        // Save to recents
        saveRecentSearch(location.name);
        
        // Show main elements
        elements.welcomeState.classList.add('hidden');
        elements.dashboardContent.classList.remove('hidden');
        
    } catch (err) {
        console.error('Fetch Weather Error:', err);
        showError(err.message || 'An unexpected error occurred while retrieval.');
    } finally {
        showLoader(false);
    }
}

// Geolocation Handler
function handleGeolocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser.');
        return;
    }
    
    showLoader(true);
    hideError();
    
    navigator.geolocation.getCurrentPosition(async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        try {
            // Find closest city name for these coords using reverse geocode
            const cityName = await reverseGeocode(lat, lon);
            
            state.cityMeta = {
                lat,
                lon,
                name: cityName.city || 'Your Location',
                country: cityName.countryCode || '',
                timezone: null, // calculated in weather fetch
                rawQuery: cityName.city || `${lat.toFixed(2)}, ${lon.toFixed(2)}`
            };
            
            if (state.apiProvider === 'openweathermap') {
                await fetchOWMWeatherData(lat, lon);
            } else {
                await fetchOpenMeteoWeatherData(lat, lon);
            }
            
            renderWeatherDOM();
            elements.welcomeState.classList.add('hidden');
            elements.dashboardContent.classList.remove('hidden');
            
        } catch (err) {
            console.error('Geolocation weather fetch failed:', err);
            showError('Failed to fetch weather for your current coordinates.');
        } finally {
            showLoader(false);
        }
    }, (error) => {
        showLoader(false);
        let errorMsg = 'Failed to retrieve your location.';
        if (error.code === error.PERMISSION_DENIED) {
            errorMsg = 'Location access denied. Please check your browser permissions.';
        }
        showError(errorMsg);
    });
}

// --- Geocoding API functions ---

async function geocodeCity(query) {
    if (state.apiProvider === 'openweathermap') {
        if (!state.owmApiKey) {
            throw new Error('OpenWeatherMap API Key is missing. Click settings to configure.');
        }
        const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=1&appid=${state.owmApiKey}`;
        const res = await fetch(url);
        if (!res.ok) {
            if (res.status === 401) throw new Error('Invalid OpenWeatherMap API Key.');
            throw new Error('Geocoding API network response error.');
        }
        const data = await res.json();
        if (data.length === 0) {
            throw new Error(`City "${query}" not found.`);
        }
        return {
            lat: data[0].lat,
            lon: data[0].lon,
            name: data[0].name,
            country: data[0].country,
            timezone: null // OWM doesn't return timezone name in geocoding
        };
    } else {
        // Open-Meteo Geocoding
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Geocoding service error.');
        const data = await res.json();
        if (!data.results || data.results.length === 0) {
            throw new Error(`City "${query}" not found.`);
        }
        return {
            lat: data.results[0].latitude,
            lon: data.results[0].longitude,
            name: data.results[0].name,
            country: data.results[0].country_code,
            timezone: data.results[0].timezone
        };
    }
}

async function reverseGeocode(lat, lon) {
    try {
        const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
        const res = await fetch(url);
        if (!res.ok) return { city: 'Your Location', countryCode: '' };
        const data = await res.json();
        return {
            city: data.city || data.locality || 'Your Location',
            countryCode: data.countryCode || ''
        };
    } catch (e) {
        return { city: 'Your Location', countryCode: '' };
    }
}

// --- Weather Data Retrievers ---

// Fetch using Open-Meteo
async function fetchOpenMeteoWeatherData(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Open-Meteo weather API call failed.');
    
    const data = await res.json();
    
    // Save metadata timezone name if geocoding didn't have it
    if (!state.cityMeta.timezone) {
        state.cityMeta.timezone = data.timezone;
    }
    
    // Map current metrics
    state.weatherData = {
        temp: data.current.temperature_2m,
        feelsLike: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        windSpeed: data.current.wind_speed_10m,
        windDir: data.current.wind_direction_10m,
        pressure: data.current.pressure_msl,
        cloudCover: data.current.cloud_cover,
        precipitation: data.current.precipitation,
        weatherCode: data.current.weather_code,
        isDay: data.current.is_day
    };
    
    // Map daily forecast
    state.forecastData = [];
    const daily = data.daily;
    // Skip today's index (0) and take next 5 days
    for (let i = 1; i <= 5; i++) {
        if (daily.time[i]) {
            state.forecastData.push({
                date: daily.time[i],
                tempMax: daily.temperature_2m_max[i],
                tempMin: daily.temperature_2m_min[i],
                weatherCode: daily.weather_code[i]
            });
        }
    }
}

// Fetch using OpenWeatherMap
async function fetchOWMWeatherData(lat, lon) {
    if (!state.owmApiKey) {
        throw new Error('OpenWeatherMap API Key is missing. Click settings to configure.');
    }
    
    const currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${state.owmApiKey}&units=metric`;
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${state.owmApiKey}&units=metric`;
    
    const [currentRes, forecastRes] = await Promise.all([
        fetch(currentUrl),
        fetch(forecastUrl)
    ]);
    
    if (!currentRes.ok || !forecastRes.ok) {
        if (currentRes.status === 401 || forecastRes.status === 401) {
            throw new Error('Invalid OpenWeatherMap API Key. Please verify settings.');
        }
        throw new Error('Error retrieving weather data from OpenWeatherMap.');
    }
    
    const curData = await currentRes.json();
    const foreData = await forecastRes.json();
    
    // Save metadata timezone offset
    state.cityMeta.timezoneOffset = curData.timezone; // UTC offset in seconds
    state.cityMeta.timezone = null; // flag to use offset calculation instead
    
    // Map current metrics
    state.weatherData = {
        temp: curData.main.temp,
        feelsLike: curData.main.feels_like,
        humidity: curData.main.humidity,
        windSpeed: curData.wind.speed,
        windDir: curData.wind.deg,
        pressure: curData.main.pressure,
        cloudCover: curData.clouds.all,
        precipitation: curData.rain ? (curData.rain['1h'] || curData.rain['3h'] || 0) : (curData.snow ? (curData.snow['1h'] || curData.snow['3h'] || 0) : 0),
        weatherCode: curData.weather[0].id,
        isDay: curData.weather[0].icon.endsWith('d'),
        weatherIconCode: curData.weather[0].icon
    };
    
    // Parse OWM 3-hour forecast into daily forecasts
    const forecastByDay = {};
    const todayStr = new Date().toISOString().split('T')[0];
    
    foreData.list.forEach(item => {
        const dateStr = item.dt_txt.split(' ')[0];
        if (dateStr === todayStr) return; // skip today
        
        if (!forecastByDay[dateStr]) {
            forecastByDay[dateStr] = {
                temps: [],
                weatherCodes: [],
                weatherIcons: [],
                times: []
            };
        }
        
        forecastByDay[dateStr].temps.push(item.main.temp);
        forecastByDay[dateStr].weatherCodes.push(item.weather[0].id);
        forecastByDay[dateStr].weatherIcons.push(item.weather[0].icon);
        forecastByDay[dateStr].times.push(item.dt_txt.split(' ')[1]);
    });
    
    state.forecastData = [];
    Object.keys(forecastByDay).slice(0, 5).forEach(dateStr => {
        const dayData = forecastByDay[dateStr];
        const maxTemp = Math.max(...dayData.temps);
        const minTemp = Math.min(...dayData.temps);
        
        // Find representative weather (noon interval is best)
        let noonIndex = dayData.times.findIndex(t => t.startsWith('12:'));
        if (noonIndex === -1) noonIndex = Math.floor(dayData.times.length / 2);
        
        state.forecastData.push({
            date: dateStr,
            tempMax: maxTemp,
            tempMin: minTemp,
            weatherCode: dayData.weatherCodes[noonIndex],
            weatherIconCode: dayData.weatherIcons[noonIndex]
        });
    });
}

// --- Dynamic Rendering to the DOM ---

function renderWeatherDOM() {
    if (!state.weatherData) return;
    
    const cur = state.weatherData;
    const meta = state.cityMeta;
    
    // Get mapped icons, descriptions, and backgrounds
    const weatherStyle = getMappedWeatherStyle(cur.weatherCode, cur.isDay, cur.weatherIconCode);
    
    // 1. Set dynamic body theme class
    document.body.className = weatherStyle.bodyClass;
    updateWeatherAnimation(weatherStyle.bodyClass);
    
    // 2. Header and info updates
    elements.cityName.textContent = meta.name;
    elements.countryCode.textContent = meta.country || '';
    elements.weatherDesc.textContent = weatherStyle.desc;
    
    // Render dynamic large Weather Icon
    const iconWrapper = document.querySelector('.weather-icon-wrapper');
    iconWrapper.innerHTML = `<i id="mainWeatherIcon" class="weather-icon" data-lucide="${weatherStyle.icon}"></i>`;
    
    // 3. Local Time calculation and ticker hook
    if (localTimeInterval) clearInterval(localTimeInterval);
    updateLocalTime();
    localTimeInterval = setInterval(updateLocalTime, 10000);
    
    // 4. Metric / Imperial values formatting
    const isImp = state.isImperial;
    const formattedTemp = formatTemp(cur.temp, isImp);
    const formattedFeels = formatTemp(cur.feelsLike, isImp);
    
    elements.currentTemp.textContent = formattedTemp;
    elements.feelsLikeTemp.textContent = formattedFeels;
    document.querySelector('.temp-unit').textContent = isImp ? '°F' : '°C';
    
    // Humidity
    elements.humidityVal.textContent = cur.humidity;
    
    // Wind
    const windSpeedStr = formatWindSpeed(cur.windSpeed, isImp);
    elements.windSpeedVal.innerHTML = `${windSpeedStr} <span class="wind-unit">${isImp ? 'mph' : 'm/s'}</span>`;
    elements.windDirection.textContent = getWindCompassDirection(cur.windDir);
    
    // Details
    elements.pressureVal.textContent = cur.pressure;
    elements.cloudCoverVal.textContent = cur.cloudCover;
    elements.precipVal.textContent = cur.precipitation.toFixed(1);
    
    // 5. Render Forecast Row
    renderForecastDOM();
    
    // Refresh Lucide Icons inside the DOM
    lucide.createIcons();
}

function renderForecastDOM() {
    elements.forecastRow.innerHTML = '';
    const isImp = state.isImperial;
    
    state.forecastData.forEach(item => {
        const dateObj = new Date(item.date + 'T12:00:00'); // set local noon to prevent day shift
        const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });
        const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        
        const forecastStyle = getMappedWeatherStyle(item.weatherCode, true, item.weatherIconCode);
        const maxT = formatTemp(item.tempMax, isImp);
        const minT = formatTemp(item.tempMin, isImp);
        
        const itemHtml = `
            <div class="forecast-item">
                <span class="forecast-day">${dayName}</span>
                <span class="forecast-date">${dateStr}</span>
                <i class="forecast-icon" data-lucide="${forecastStyle.icon}"></i>
                <div class="forecast-temps">
                    <span class="forecast-temp-max">${maxT}°</span>
                    <span class="forecast-temp-min">${minT}°</span>
                </div>
            </div>
        `;
        elements.forecastRow.insertAdjacentHTML('beforeend', itemHtml);
    });
}

// Clock updates
function updateLocalTime() {
    if (!state.cityMeta) return;
    
    const now = new Date();
    try {
        if (state.cityMeta.timezone) {
            // Native format using timezone identifier (e.g. Europe/Paris)
            const timeOptions = { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: state.cityMeta.timezone };
            const timeFormatter = new Intl.DateTimeFormat('en-US', timeOptions);
            elements.localTime.textContent = timeFormatter.format(now);
            
            const dateOptions = { weekday: 'long', month: 'short', day: 'numeric', timeZone: state.cityMeta.timezone };
            const dateFormatter = new Intl.DateTimeFormat('en-US', dateOptions);
            elements.currentDate.textContent = dateFormatter.format(now);
        } else {
            throw new Error('Offset fallback needed');
        }
    } catch (e) {
        // Fallback for OWM or missing timezone
        const offset = state.cityMeta.timezoneOffset !== undefined ? state.cityMeta.timezoneOffset : 0;
        
        // Calculate UTC time, then add city offset
        const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
        const cityTime = new Date(utc + (offset * 1000));
        
        const pad = (num) => String(num).padStart(2, '0');
        elements.localTime.textContent = `${pad(cityTime.getHours())}:${pad(cityTime.getMinutes())}`;
        
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        elements.currentDate.textContent = `${days[cityTime.getDay()]}, ${months[cityTime.getMonth()]} ${cityTime.getDate()}`;
    }
}

// --- Unit Converter Helpers ---

function formatTemp(celsius, toImperial) {
    if (toImperial) {
        return Math.round((celsius * 9) / 5 + 32);
    }
    return Math.round(celsius);
}

function formatWindSpeed(mPerSec, toImperial) {
    if (toImperial) {
        // m/s to mph is speed * 2.23694
        return (mPerSec * 2.23694).toFixed(1);
    }
    return mPerSec.toFixed(1);
}

function getWindCompassDirection(deg) {
    if (deg === undefined || deg === null) return '';
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(deg / 22.5) % 16;
    return directions[index];
}

// --- Weather Mapper Engine ---

function getMappedWeatherStyle(code, isDay, owmIconCode) {
    if (state.apiProvider === 'openweathermap') {
        return mapOWMToWeather(code, owmIconCode || '01d');
    } else {
        return mapWMOToWeather(code, isDay);
    }
}

// WMO code mappings (Open-Meteo)
function mapWMOToWeather(code, isDay) {
    const day = isDay ? 1 : 0;
    const weatherMap = {
        0: { icon: day ? 'sun' : 'moon', desc: 'Clear sky', bodyClass: day ? 'weather-clear-day' : 'weather-clear-night' },
        1: { icon: day ? 'cloud-sun' : 'cloud-moon', desc: 'Mainly clear', bodyClass: 'weather-cloudy' },
        2: { icon: day ? 'cloud-sun' : 'cloud-moon', desc: 'Partly cloudy', bodyClass: 'weather-cloudy' },
        3: { icon: 'cloud', desc: 'Overcast', bodyClass: 'weather-cloudy' },
        45: { icon: 'cloud-fog', desc: 'Foggy', bodyClass: 'weather-cloudy' },
        48: { icon: 'cloud-fog', desc: 'Depositing rime fog', bodyClass: 'weather-cloudy' },
        51: { icon: 'cloud-drizzle', desc: 'Light drizzle', bodyClass: 'weather-rainy' },
        53: { icon: 'cloud-drizzle', desc: 'Moderate drizzle', bodyClass: 'weather-rainy' },
        55: { icon: 'cloud-drizzle', desc: 'Dense drizzle', bodyClass: 'weather-rainy' },
        56: { icon: 'snowflake', desc: 'Light freezing drizzle', bodyClass: 'weather-snowy' },
        57: { icon: 'snowflake', desc: 'Dense freezing drizzle', bodyClass: 'weather-snowy' },
        61: { icon: 'cloud-rain', desc: 'Slight rain', bodyClass: 'weather-rainy' },
        63: { icon: 'cloud-rain', desc: 'Moderate rain', bodyClass: 'weather-rainy' },
        65: { icon: 'cloud-rain', desc: 'Heavy rain', bodyClass: 'weather-rainy' },
        66: { icon: 'snowflake', desc: 'Light freezing rain', bodyClass: 'weather-snowy' },
        67: { icon: 'snowflake', desc: 'Heavy freezing rain', bodyClass: 'weather-snowy' },
        71: { icon: 'cloud-snow', desc: 'Slight snowfall', bodyClass: 'weather-snowy' },
        73: { icon: 'cloud-snow', desc: 'Moderate snowfall', bodyClass: 'weather-snowy' },
        75: { icon: 'cloud-snow', desc: 'Heavy snowfall', bodyClass: 'weather-snowy' },
        77: { icon: 'cloud-snow', desc: 'Snow grains', bodyClass: 'weather-snowy' },
        80: { icon: 'cloud-rain', desc: 'Slight rain showers', bodyClass: 'weather-rainy' },
        81: { icon: 'cloud-rain', desc: 'Moderate rain showers', bodyClass: 'weather-rainy' },
        82: { icon: 'cloud-rain', desc: 'Violent rain showers', bodyClass: 'weather-rainy' },
        85: { icon: 'cloud-snow', desc: 'Slight snow showers', bodyClass: 'weather-snowy' },
        86: { icon: 'cloud-snow', desc: 'Heavy snow showers', bodyClass: 'weather-snowy' },
        95: { icon: 'cloud-lightning', desc: 'Thunderstorm', bodyClass: 'weather-stormy' },
        96: { icon: 'cloud-lightning', desc: 'Thunderstorm with slight hail', bodyClass: 'weather-stormy' },
        99: { icon: 'cloud-lightning', desc: 'Thunderstorm with heavy hail', bodyClass: 'weather-stormy' }
    };
    return weatherMap[code] || { icon: 'cloud-sun', desc: 'Partly cloudy', bodyClass: 'weather-cloudy' };
}

// OWM Weather condition code mappings
function mapOWMToWeather(id, iconCode) {
    const isDay = iconCode.endsWith('d');
    const day = isDay ? 1 : 0;
    
    if (id >= 200 && id < 300) {
        return { icon: 'cloud-lightning', desc: 'Thunderstorm', bodyClass: 'weather-stormy' };
    }
    if (id >= 300 && id < 400) {
        return { icon: 'cloud-drizzle', desc: 'Drizzle', bodyClass: 'weather-rainy' };
    }
    if (id >= 500 && id < 600) {
        return { icon: 'cloud-rain', desc: 'Rain', bodyClass: 'weather-rainy' };
    }
    if (id >= 600 && id < 700) {
        return { icon: 'snowflake', desc: 'Snowfall', bodyClass: 'weather-snowy' };
    }
    if (id >= 700 && id < 800) {
        return { icon: 'cloud-fog', desc: 'Fog / Mist', bodyClass: 'weather-cloudy' };
    }
    if (id === 800) {
        return { icon: day ? 'sun' : 'moon', desc: 'Clear sky', bodyClass: day ? 'weather-clear-day' : 'weather-clear-night' };
    }
    if (id === 801 || id === 802) {
        return { icon: day ? 'cloud-sun' : 'cloud-moon', desc: 'Partly cloudy', bodyClass: 'weather-cloudy' };
    }
    if (id === 803 || id === 804) {
        return { icon: 'cloud', desc: 'Overcast clouds', bodyClass: 'weather-cloudy' };
    }
    
    return { icon: 'cloud-sun', desc: 'Partly cloudy', bodyClass: 'weather-cloudy' };
}

// --- Weather Background Animation Controller ---
function updateWeatherAnimation(weatherClass) {
    const container = document.getElementById('weatherAnimationContainer');
    if (!container) return;
    
    // Clear previous animated items
    container.innerHTML = '';
    
    if (weatherClass === 'weather-rainy' || weatherClass === 'weather-stormy') {
        const dropCount = weatherClass === 'weather-stormy' ? 70 : 40;
        for (let i = 0; i < dropCount; i++) {
            const drop = document.createElement('div');
            drop.className = 'rain-drop';
            drop.style.left = `${Math.random() * 100}vw`;
            drop.style.animationDuration = `${0.5 + Math.random() * 0.7}s`;
            drop.style.animationDelay = `${Math.random() * 2}s`;
            drop.style.opacity = `${0.15 + Math.random() * 0.6}`;
            container.appendChild(drop);
        }
    } else if (weatherClass === 'weather-snowy') {
        const flakeCount = 45;
        for (let i = 0; i < flakeCount; i++) {
            const flake = document.createElement('div');
            flake.className = 'snowflake-particle';
            const size = 3 + Math.random() * 6; // sizes between 3px and 9px
            flake.style.width = `${size}px`;
            flake.style.height = `${size}px`;
            flake.style.left = `${Math.random() * 100}vw`;
            flake.style.animationDuration = `${4 + Math.random() * 6}s`;
            flake.style.animationDelay = `${Math.random() * 5}s`;
            flake.style.setProperty('--sway-width', `${20 + Math.random() * 40}px`);
            flake.style.opacity = `${0.3 + Math.random() * 0.6}`;
            container.appendChild(flake);
        }
    } else if (weatherClass === 'weather-clear-day') {
        const sunGlow = document.createElement('div');
        sunGlow.className = 'sunshine-animation';
        container.appendChild(sunGlow);
    }
}

// Simulation/Demo weather helper for animation testing
function triggerDemoWeather(type) {
    let code, desc, bodyClass, temp, isDay;
    
    if (type === 'demo-rain') {
        code = 63; // moderate rain
        desc = 'Simulation: Moderate Rain';
        bodyClass = 'weather-rainy';
        temp = 14;
        isDay = true;
    } else if (type === 'demo-snow') {
        code = 73; // moderate snow
        desc = 'Simulation: Light Snowfall';
        bodyClass = 'weather-snowy';
        temp = -2;
        isDay = true;
    } else if (type === 'demo-storm') {
        code = 95; // thunderstorm
        desc = 'Simulation: Severe Thunderstorm';
        bodyClass = 'weather-stormy';
        temp = 19;
        isDay = true;
    } else if (type === 'demo-clear') {
        code = 0; // clear sky
        desc = 'Simulation: Clear Sky';
        bodyClass = 'weather-clear-day';
        temp = 28;
        isDay = true;
    } else if (type === 'demo-clouds') {
        code = 3; // overcast
        desc = 'Simulation: Heavy Overcast Clouds';
        bodyClass = 'weather-cloudy';
        temp = 16;
        isDay = true;
    }
    
    state.cityMeta = {
        lat: 0,
        lon: 0,
        name: `Simulation Mode`,
        country: type.replace('demo-', '').toUpperCase(),
        timezone: 'UTC',
        rawQuery: type
    };
    
    state.weatherData = {
        temp: temp,
        feelsLike: temp - 2,
        humidity: 85,
        windSpeed: 6.5,
        windDir: 180,
        pressure: 1010,
        cloudCover: 90,
        precipitation: 5.0,
        weatherCode: code,
        isDay: isDay
    };
    
    state.forecastData = [
        { date: '2026-06-20', tempMax: temp + 2, tempMin: temp - 2, weatherCode: code },
        { date: '2026-06-21', tempMax: temp + 3, tempMin: temp - 1, weatherCode: code },
        { date: '2026-06-22', tempMax: temp + 1, tempMin: temp - 3, weatherCode: code },
        { date: '2026-06-23', tempMax: temp + 4, tempMin: temp - 2, weatherCode: code },
        { date: '2026-06-24', tempMax: temp + 2, tempMin: temp - 4, weatherCode: code }
    ];
    
    renderWeatherDOM();
    elements.welcomeState.classList.add('hidden');
    elements.dashboardContent.classList.remove('hidden');
}
