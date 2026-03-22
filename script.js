const API_KEY = '551c96997ecc0940d7bbaf5f674dc9c2';
let isCelsius = true;
let currentCoords = null;

// DOM Elements
const el = {
    appBg: document.getElementById('dynamic-bg'),
    locationName: document.getElementById('location-name'),
    tempValue: document.getElementById('temp-value'),
    tempUnit: document.getElementById('temp-unit'),
    weatherDesc: document.getElementById('weather-desc'),
    feelsLike: document.getElementById('feels-like'),
    humidity: document.getElementById('humidity'),
    iconContainer: document.getElementById('weather-icon-container'),
    forecastScroll: document.getElementById('forecast-scroll'),
    shimmer: document.getElementById('shimmer'),
    currentWeather: document.getElementById('current-weather'),
    unitC: document.getElementById('unit-c'),
    unitF: document.getElementById('unit-f'),
    searchOverlay: document.getElementById('search-overlay'),
    searchInput: document.getElementById('city-input'),
    closeSearch: document.getElementById('close-search'),
    searchTrigger: document.getElementById('search-trigger'),
    searchResults: document.getElementById('search-results'),
    parallaxLayer: document.getElementById('parallax-layer'),
    appContainer: document.getElementById('app'),
    pullIndicator: document.getElementById('pull-indicator'),
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon')
};

// SVG Assets
const SVGS = {
    clear: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><circle cx="50" cy="50" r="20" fill="currentColor"/><path d="M50 15V5m0 90v-10m35-35h10M5 50h10m25-25l-7-7m50 50l-7-7m-50 0l-7 7m50-50l-7 7" stroke-width="6" stroke-linecap="round"/></svg>`,
    clouds: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><path d="M25 65 A15 15 0 0 1 25 35 A20 20 0 0 1 65 30 A15 15 0 0 1 80 50 A15 15 0 0 1 65 80 L25 80 A15 15 0 0 1 25 65" stroke-width="6" stroke-linejoin="round"/></svg>`,
    rain: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><path d="M30 45 A20 20 0 0 1 70 45 A15 15 0 0 1 80 65 L20 65 A15 15 0 0 1 30 45" stroke-width="6" stroke-linejoin="round"/><path d="M40 75 L35 90 M60 75 L55 90 M50 75 L45 90" stroke-width="4" stroke-linecap="round"/></svg>`,
    snow: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><path d="M50 20 L50 80 M20 50 L80 50 M28 28 L72 72 M28 72 L72 28" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="6" fill="currentColor"/></svg>`,
    thunder: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><path d="M30 45 A20 20 0 0 1 70 45 A15 15 0 0 1 80 65 L20 65 A15 15 0 0 1 30 45" stroke-width="6" stroke-linejoin="round"/><path d="M55 65 L40 80 H50 L45 95" stroke-width="4" stroke-linecap="round"/></svg>`,
    mist: `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><path d="M20 40h60M20 60h60M30 80h40M30 20h40" stroke-width="6" stroke-linecap="round"/></svg>`
};

function getIconForId(id) {
    if(id >= 200 && id < 300) return SVGS.thunder;
    if(id >= 300 && id < 600) return SVGS.rain;
    if(id >= 600 && id < 700) return SVGS.snow;
    if(id >= 700 && id < 800) return SVGS.mist;
    if(id === 800) return SVGS.clear;
    return SVGS.clouds;
}

function updateBg(isDay, weatherId) {
    el.appBg.className = 'dynamic-bg'; // reset
    if(weatherId >= 200 && weatherId < 600) {
        el.appBg.classList.add('gradient-cloudy');
    } else if(weatherId >= 600 && weatherId < 700) {
        el.appBg.classList.add('gradient-cloudy');
    } else if(weatherId === 800) {
        el.appBg.classList.add(isDay ? 'gradient-day' : 'gradient-night');
    } else if(weatherId > 800) {
        el.appBg.classList.add(isDay ? 'gradient-cloudy' : 'gradient-night');
    } else {
        el.appBg.classList.add('gradient-day');
    }
}

function formatTemp(tempK) {
    if (isCelsius) return Math.round(tempK - 273.15);
    return Math.round((tempK - 273.15) * 9/5 + 32);
}

function showLoading() {
    el.currentWeather.classList.add('hidden');
    el.shimmer.classList.add('active');
}

function hideLoading() {
    el.shimmer.classList.remove('active');
    el.currentWeather.classList.remove('hidden');
}

async function fetchWeatherByCoords(lat, lon) {
    showLoading();
    try {
        const [currRes, forecastRes] = await Promise.all([
            fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}`),
            fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}`)
        ]);
        const currData = await currRes.json();
        const forecastData = await forecastRes.json();
        
        currentCoords = {lat, lon};
        renderWeather(currData, forecastData);
    } catch (e) {
        console.error(e);
        el.locationName.innerText = "Error loading";
    }
}

async function fetchWeatherByCity(city) {
    showLoading();
    try {
        const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}`);
        const data = await res.json();
        if(data.cod !== 200 && data.cod !== "200") throw new Error(data.message);
        return fetchWeatherByCoords(data.coord.lat, data.coord.lon);
    } catch (e) {
        el.searchResults.innerHTML = `<div class="search-error">${e.message || 'City not found'}</div>`;
        hideLoading();
    }
}

function renderWeather(curr, forecast) {
    // Current Weather
    el.locationName.innerText = curr.name;
    const isDay = (Date.now() / 1000) > curr.sys.sunrise && (Date.now() / 1000) < curr.sys.sunset;
    
    document.body.dataset.tempK = curr.main.temp;
    document.body.dataset.feelsK = curr.main.feels_like;
    
    updateDisplayUnits();
    
    el.weatherDesc.innerText = curr.weather[0].description;
    el.humidity.innerText = `${curr.main.humidity}%`;
    el.iconContainer.innerHTML = getIconForId(curr.weather[0].id);
    
    updateBg(isDay, curr.weather[0].id);

    // Filter Forecast to get one per day (approx 12:00 PM)
    const dailyData = forecast.list.filter(item => item.dt_txt.includes("12:00:00"));
    const renderList = dailyData.length >= 5 ? dailyData.slice(0,5) : forecast.list.filter((_, i) => i % 8 === 0).slice(0,5);

    el.forecastScroll.innerHTML = renderList.map(item => {
        const date = new Date(item.dt * 1000);
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        const icon = getIconForId(item.weather[0].id);
        const tempK = item.main.temp;
        return `
            <div class="forecast-item" data-temp="${tempK}">
                <div class="f-day">${day}</div>
                <div class="f-icon">${icon}</div>
                <div class="f-temp">${formatTemp(tempK)}°</div>
            </div>
        `;
    }).join('');

    hideLoading();
}

function updateDisplayUnits() {
    if(document.body.dataset.tempK) {
        el.tempValue.innerText = formatTemp(parseFloat(document.body.dataset.tempK));
        el.feelsLike.innerText = formatTemp(parseFloat(document.body.dataset.feelsK)) + '°';
        document.querySelectorAll('.forecast-item').forEach(item => {
            const tempK = parseFloat(item.dataset.temp);
            item.querySelector('.f-temp').innerText = formatTemp(tempK) + '°';
        });
    }
}

// Unit Toggles
el.unitC.addEventListener('click', () => {
    isCelsius = true;
    el.unitC.classList.add('active');
    el.unitF.classList.remove('active');
    updateDisplayUnits();
});
el.unitF.addEventListener('click', () => {
    isCelsius = false;
    el.unitF.classList.add('active');
    el.unitC.classList.remove('active');
    updateDisplayUnits();
});

// Search Overlay Logics
el.searchTrigger.addEventListener('click', () => {
    el.searchOverlay.classList.add('active');
    el.searchInput.focus();
    el.searchResults.innerHTML = '';
    el.searchInput.value = '';
});
el.closeSearch.addEventListener('click', () => {
    el.searchOverlay.classList.remove('active');
});
el.searchInput.addEventListener('keydown', async (e) => {
    if(e.key === 'Enter') {
        const city = el.searchInput.value.trim();
        if(city) {
            el.searchResults.innerHTML = '<div class="search-error">Searching...</div>';
            await fetchWeatherByCity(city);
            // Hide on success (if active)
            if(el.currentWeather.classList.contains('hidden') === false) {
                 el.searchOverlay.classList.remove('active');
            }
        }
    }
});

// Theme Toggle
let isLightMode = false;
el.themeToggle.addEventListener('click', () => {
    isLightMode = !isLightMode;
    if (isLightMode) {
        document.body.classList.add('light-theme');
        el.themeIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path>'; // Moon icon
    } else {
        document.body.classList.remove('light-theme');
        el.themeIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path>'; // Sun icon
    }
});

// Parallax Effects
document.addEventListener('mousemove', (e) => {
    const xAxis = (window.innerWidth / 2 - e.pageX) / 40;
    const yAxis = (window.innerHeight / 2 - e.pageY) / 40;
    el.parallaxLayer.style.transform = `rotateY(${xAxis}deg) rotateX(${yAxis}deg)`;
});

if (window.DeviceOrientationEvent) {
    window.addEventListener('deviceorientation', (e) => {
        const xAxis = e.gamma ? e.gamma / 2 : 0; 
        const yAxis = e.beta ? (e.beta - 45) / 2 : 0;
        el.parallaxLayer.style.transform = `rotateY(${xAxis}deg) rotateX(${-yAxis}deg)`;
    });
}

// Pull to Refresh
let touchStartY = 0;
el.appContainer.addEventListener('touchstart', e => {
    if(el.appContainer.scrollTop === 0) {
        touchStartY = e.touches[0].clientY;
        el.parallaxLayer.style.transition = 'none';
    }
}, {passive: true});

el.appContainer.addEventListener('touchmove', e => {
    if(el.appContainer.scrollTop === 0 && touchStartY > 0) {
        const pullDistance = e.touches[0].clientY - touchStartY;
        if(pullDistance > 0 && pullDistance < 150) {
            el.parallaxLayer.style.transform = `translateY(${pullDistance * 0.4}px)`;
            el.pullIndicator.style.opacity = Math.min(pullDistance / 100, 1);
        }
    }
}, {passive: true});

el.appContainer.addEventListener('touchend', e => {
    const pullDistance = e.changedTouches[0].clientY - touchStartY;
    el.parallaxLayer.style.transition = 'transform 0.3s ease-out';
    el.parallaxLayer.style.transform = `rotateY(0deg) rotateX(0deg) translateY(0)`;
    el.pullIndicator.style.opacity = 0;
    
    if(el.appContainer.scrollTop === 0 && pullDistance > 80) {
        if(currentCoords) {
            fetchWeatherByCoords(currentCoords.lat, currentCoords.lon);
        }
    }
    touchStartY = 0;
});

// Init GPS
function init() {
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            pos => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
            err => fetchWeatherByCity("London") // Fallback
        );
    } else {
        fetchWeatherByCity("London");
    }
}

init();
