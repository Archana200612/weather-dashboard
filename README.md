# SkyFlow — Real-Time Weather Dashboard

SkyFlow is a modern, responsive, and feature-rich Real-Time Weather Dashboard built with vanilla HTML5, CSS3 (featuring premium glassmorphic visual styling), and modern ES6+ JavaScript..   

It displays current weather conditions, a dynamic detailed metric grid, and a 5-day forecast for any city worldwide, utilizing public REST APIs with instant caching and unit configurations.

![Weather Dashboard Demo](https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/cloud-sun.svg)

---

## 🌟 Premium Features

- **Double-Engine API Strategy**:
  - **Open-Meteo API (Default)**: Completely free, no registration, no API key needed. Runs instantly out of the box!
  - **OpenWeatherMap API**: Supported as an alternate option in the settings. Save your API key inside the local browser storage.
- **Dynamic Glow Backgrounds**: The page transitions its floating blur background colors dynamically according to the searched city's weather conditions (Sunny/Clear, Overcast/Cloudy, Rainy, Snowy, or Stormy).
- **Ticking Local Time Clock**: Uses native timezone names and mathematical offsets to compute and display the current date and local time of the searched city, automatically updating as time passes.
- **Unit Toggle System**: Switch seamlessly between **Metric** (°C, meters per second) and **Imperial** (°F, miles per hour) systems. All calculations are performed instantly in the browser without making additional API calls.
- **Recent Search History**: Saves the last 5 searched cities locally to let you check their weather in a single click.
- **Geolocation Support**: Click the location pin button to geocode your current coordinates and fetch local weather instantly.
- **Fully Responsive**: Optimized for seamless viewing on Mobile, Tablet, and Desktop viewports....

---

## 📂 Project Directory Structure

```text
weather.anti/
├── index.html       # Application layout and markup structure
├── style.css        # Premium typography, glassmorphism UI, and keyframe animations
├── script.js        # Geocoding, API calls, clock synchronizer, DOM updates, and state
└── README.md        # Project documentation and setup instructions
```

---

## ⚡ Setup & Run Instructions

SkyFlow runs entirely in the browser and does not require any build tools or external servers!

### Option 1: Double-Click (Simplest)
1. Download or clone this repository.
2. Locate `index.html` in your file explorer.
3. Double-click `index.html` to open it directly in your default web browser (Chrome, Firefox, Safari, Edge).

### Option 2: Live Server (Recommended for developers)
If you use VS Code, you can run a local server:
1. Open the project folder in VS Code.
2. Install the **Live Server** extension.
3. Click the **Go Live** button in the status bar at the bottom right.
4. The dashboard will automatically launch in your browser at `http://127.0.0.1:5500/`.

Or via command line (Python):
```bash
# Python 3
python -m http.server 8000
```
Then visit `http://localhost:8000` in your browser.
       
---

## ⚙️ OpenWeatherMap API Key Integration (Optional)

To switch the weather data engine to OpenWeatherMap:
1. Register for a free account at [openweathermap.org](https://openweathermap.org/).
2. Navigate to your API keys page and generate a free **32-character API key** (this may take up to 2-3 hours to activate).
3. Open SkyFlow in your browser.
4. Click the **Gear icon (⚙️)** in the top right header.
5. Select **OpenWeatherMap**.
6. Paste your API key in the input box and click **Save Changes**.
7. SkyFlow will now pull all weather conditions using your key. To switch back, simply reopen settings and select **Open-Meteo**.



