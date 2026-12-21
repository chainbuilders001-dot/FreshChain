export interface WeatherHarvestData {
  temp: number;
  condition: string;
  isGoodHarvestDay: boolean;
  advisoryText: string;
  icon: string;
}

// Default fallback coordinates (Epe, Lagos State: 6.5841° N, 3.9834° E)
const DEFAULT_LAT = 6.5841;
const DEFAULT_LON = 3.9834;

export async function fetchRealtimeWeather(
  lat: number = DEFAULT_LAT,
  lon: number = DEFAULT_LON
): Promise<WeatherHarvestData> {
  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
    );
    
    if (!response.ok) throw new Error("Weather API request failed");
    
    const data = await response.json();
    const temp = Math.round(data.current_weather.temperature);
    const weatherCode = data.current_weather.weathercode;
    const windSpeed = data.current_weather.windspeed;

    // WMO Weather Interpretation Codes
    // 0: Clear sky, 1-3: Mainly clear/partly cloudy
    // 51-67: Rain / Drizzle, 80-82: Showers, 95-99: Thunderstorm
    const isRainyOrSevere = weatherCode >= 51 || windSpeed > 35;
    const isExcessiveHeat = temp > 36;

    let advisoryText = "Good harvest day";
    let isGood = true;
    let icon = "☀️";

    if (isRainyOrSevere) {
      advisoryText = "High spoilage risk (Rain/Storm)";
      isGood = false;
      icon = "🌧️";
    } else if (isExcessiveHeat) {
      advisoryText = "Harvest early (Heat alert)";
      isGood = false;
      icon = "🌡️";
    } else if (weatherCode >= 1 && weatherCode <= 3) {
      advisoryText = "Optimal harvest conditions";
      icon = "⛅";
    }

    return {
      temp,
      condition: advisoryText,
      isGoodHarvestDay: isGood,
      advisoryText: `${temp}°C — ${advisoryText}`,
      icon
    };
  } catch (error) {
    console.warn("Failed to fetch live weather, using cached fallback:", error);
    return {
      temp: 29,
      condition: "Good harvest day",
      isGoodHarvestDay: true,
      advisoryText: "29°C — Good harvest day",
      icon: "☀️"
    };
  }
}
