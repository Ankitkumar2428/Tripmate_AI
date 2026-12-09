const WEATHER_CODES = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

/**
 * Fetch real weather data from Open-Meteo for the given coordinates and trip dates.
 * Modular and optional: gracefully returns { available: false } if network/API is unreachable.
 */
export async function getWeatherForDestination({ latitude, longitude, startDate, endDate }) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return {
      available: false,
      source: 'Open-Meteo',
      summary: 'Weather forecast unavailable (destination coordinates not resolved).',
      dailyForecast: [],
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const now = new Date();
    const daysAhead = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    let url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(
      latitude
    )}&longitude=${encodeURIComponent(
      longitude
    )}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto`;

    let forecastMode = 'upcoming_window';
    if (daysAhead >= 0 && daysAhead <= 15 && start >= new Date(now.toDateString())) {
      const startStr = start.toISOString().slice(0, 10);
      const endStr = end.toISOString().slice(0, 10);
      url += `&start_date=${startStr}&end_date=${endStr}`;
      forecastMode = 'exact_dates';
    } else {
      url += '&forecast_days=7';
      forecastMode = 'current_7day_reference';
    }

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }

    const data = await res.json();
    const daily = data?.daily;
    if (!daily || !Array.isArray(daily.time) || daily.time.length === 0) {
      return {
        available: false,
        source: 'Open-Meteo',
        summary: 'No forecast data returned by Open-Meteo.',
        dailyForecast: [],
      };
    }

    const dailyForecast = daily.time.map((date, idx) => ({
      date,
      tempMinC: Number(daily.temperature_2m_min?.[idx] ?? 0),
      tempMaxC: Number(daily.temperature_2m_max?.[idx] ?? 0),
      precipitationProb: Number(daily.precipitation_probability_max?.[idx] ?? 0),
      condition: WEATHER_CODES[daily.weather_code?.[idx]] || 'Variable conditions',
    }));

    const minTemp = Math.min(...dailyForecast.map((d) => d.tempMinC));
    const maxTemp = Math.max(...dailyForecast.map((d) => d.tempMaxC));

    const summary =
      forecastMode === 'exact_dates'
        ? `Live Open-Meteo forecast for your travel dates: ${Math.round(minTemp)}°C to ${Math.round(
            maxTemp
          )}°C.`
        : `Current 7-day Open-Meteo reference weather (trip dates are outside the 16-day live forecast window): ${Math.round(
            minTemp
          )}°C to ${Math.round(maxTemp)}°C.`;

    return {
      available: true,
      source: 'Open-Meteo',
      summary,
      temperatureMinC: minTemp,
      temperatureMaxC: maxTemp,
      dailyForecast,
    };
  } catch (error) {
    clearTimeout(timeout);
    return {
      available: false,
      source: 'Open-Meteo',
      summary: `Live weather service unavailable (${error.message}). Packing advice uses seasonal patterns.`,
      dailyForecast: [],
    };
  }
}

export default getWeatherForDestination;
