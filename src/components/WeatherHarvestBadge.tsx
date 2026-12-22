import React, { useEffect, useState } from "react";
import { fetchRealtimeWeather, WeatherHarvestData } from "../utils/weather";

export const WeatherHarvestBadge: React.FC = () => {
  const [weather, setWeather] = useState<WeatherHarvestData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadWeatherData = (lat?: number, lon?: number) => {
      fetchRealtimeWeather(lat, lon)
        .then((data) => setWeather(data))
        .finally(() => setLoading(false));
    };

    // Try HTML5 Geolocation first, fallback to default farm location
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => loadWeatherData(pos.coords.latitude, pos.coords.longitude),
        () => loadWeatherData() // User denied or position unavailable
      );
    } else {
      loadWeatherData();
    }

    // Refresh weather data every 15 minutes
    const interval = setInterval(() => {
      loadWeatherData();
    }, 15 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium animate-pulse border border-emerald-100 dark:border-emerald-800">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        <span>Fetching live weather...</span>
      </div>
    );
  }

  const isGood = weather?.isGoodHarvestDay ?? true;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm transition-all border ${
        isGood
          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
          : "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
      }`}
      title="Live Weather & Spoilage Advisory"
    >
      <span>{weather?.icon}</span>
      <span>{weather?.advisoryText}</span>
    </div>
  );
};
